const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const net = require('net');
const { STORAGE_PROVIDER, MAX_FILE_SIZE_MB, isProd } = require('../config/env');

const PRIVATE_STORAGE_ROOT = path.resolve(
  process.env.PRIVATE_STORAGE_ROOT || path.resolve(__dirname, '../../storage')
);
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

const ALLOWED_EXTENSIONS = {
  'application/pdf': ['.pdf'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
};

const SIGNATURES = {
  'application/pdf': [0x25, 0x50, 0x44, 0x46, 0x2d], // %PDF-
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
};

function hasValidExtension(fileName, mimeType) {
  const ext = path.extname(String(fileName || '')).toLowerCase();
  const allowed = ALLOWED_EXTENSIONS[mimeType];
  return Boolean(allowed && allowed.includes(ext));
}

function hasValidSignature(buffer, mimeType) {
  const sig = SIGNATURES[mimeType];
  if (!sig || !Buffer.isBuffer(buffer) || buffer.length < sig.length) return false;
  return sig.every((byte, idx) => buffer[idx] === byte);
}

function validatePdfStructure(buffer) {
  const text = buffer.toString('latin1');
  if (!text.startsWith('%PDF-') || !text.includes('%%EOF')) {
    const err = new Error('Invalid PDF structure (missing header or EOF trailer)');
    err.statusCode = 400;
    throw err;
  }
  if (/\/(JavaScript|JS|Launch|OpenAction|AA|EmbeddedFile)\b/i.test(text)) {
    const err = new Error('PDF rejected: active scripts, launch actions, or embedded files are not permitted');
    err.statusCode = 400;
    throw err;
  }
}

async function scanWithClamAv(buffer) {
  const host = process.env.MALWARE_SCANNER_HOST;
  const port = Number(process.env.MALWARE_SCANNER_PORT || 3310);

  if (!host) {
    if (isProd) {
      const err = new Error('Malware scanner is not configured in production');
      err.statusCode = 503;
      throw err;
    }
    return 'SKIPPED_DEV';
  }

  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host, port, timeout: 10000 }, () => {
      socket.write('zINSTREAM\0');
      const chunkLen = Buffer.alloc(4);
      chunkLen.writeUInt32BE(buffer.length, 0);
      socket.write(chunkLen);
      socket.write(buffer);
      const end = Buffer.alloc(4);
      end.writeUInt32BE(0, 0);
      socket.write(end);
    });

    let response = '';
    socket.on('data', (d) => (response += d.toString('utf8')));
    socket.on('end', () => {
      if (response.includes('FOUND')) {
        const err = new Error('Malware detected by ClamAV');
        err.statusCode = 400;
        return reject(err);
      }
      if (response.includes('OK')) return resolve('CLEAN');
      const err = new Error('Unexpected ClamAV response');
      err.statusCode = 503;
      return reject(err);
    });
    socket.on('error', () => {
      const err = new Error('Malware scanner unavailable');
      err.statusCode = 503;
      reject(err);
    });
    socket.on('timeout', () => {
      socket.destroy();
      const err = new Error('Malware scanner timed out');
      err.statusCode = 503;
      reject(err);
    });
  });
}

async function scanBufferForThreats(buffer, mimeType) {
  const textSample = buffer.toString('latin1');
  if (textSample.includes('X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*')) {
    const err = new Error('File rejected by security scan (malware signature detected)');
    err.statusCode = 400;
    throw err;
  }
  if (mimeType === 'application/pdf') {
    validatePdfStructure(buffer);
  }
  return scanWithClamAv(buffer);
}

function sanitizeFileName(name) {
  return path.basename(String(name || 'document')).replace(/[^a-zA-Z0-9._-]/g, '_');
}

function resolvePrivatePath(storageKey) {
  const rawKey = String(storageKey || '');
  if (!rawKey || rawKey.includes('\0') || rawKey.includes('..')) {
    const err = new Error('Forbidden: Invalid storage path');
    err.statusCode = 403;
    throw err;
  }
  const fullPath = path.resolve(PRIVATE_STORAGE_ROOT, rawKey);
  if (!fullPath.startsWith(PRIVATE_STORAGE_ROOT + path.sep)) {
    const err = new Error('Forbidden: Invalid storage path');
    err.statusCode = 403;
    throw err;
  }
  if (fs.existsSync(fullPath)) {
    const stat = fs.lstatSync(fullPath);
    if (stat.isSymbolicLink()) {
      const err = new Error('Forbidden: Symlink traversal detected');
      err.statusCode = 403;
      throw err;
    }
    const real = fs.realpathSync(fullPath);
    if (!real.startsWith(PRIVATE_STORAGE_ROOT + path.sep)) {
      const err = new Error('Forbidden: Path escapes private storage root');
      err.statusCode = 403;
      throw err;
    }
  }
  return fullPath;
}

async function getS3Client() {
  const { S3Client } = require('@aws-sdk/client-s3');
  return new S3Client({
    region: process.env.AWS_REGION,
    endpoint: process.env.S3_ENDPOINT || undefined,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
  });
}

async function savePrivateDocument({ organizationId, ownerId, fileName, mimeType, buffer }) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    const err = new Error('Empty file buffer');
    err.statusCode = 400;
    throw err;
  }
  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    const err = new Error(`File exceeds ${MAX_FILE_SIZE_MB} MB limit`);
    err.statusCode = 400;
    throw err;
  }
  if (!hasValidExtension(fileName, mimeType)) {
    const err = new Error('Invalid file extension for declared MIME type');
    err.statusCode = 400;
    throw err;
  }
  if (!hasValidSignature(buffer, mimeType)) {
    const err = new Error('Invalid file signature for declared MIME type');
    err.statusCode = 400;
    throw err;
  }

  const scanStatus = await scanBufferForThreats(buffer, mimeType);
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  const safeName = sanitizeFileName(fileName);
  const key = `orgs/${organizationId}/${ownerId || 'general'}/${crypto.randomUUID()}-${safeName}`;

  if (STORAGE_PROVIDER === 's3') {
    const { PutObjectCommand } = require('@aws-sdk/client-s3');
    const s3 = await getS3Client();
    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
        ServerSideEncryption: 'AES256',
      })
    );
  } else {
    const fullPath = resolvePrivatePath(key);
    await fs.promises.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.promises.writeFile(fullPath, buffer);
  }

  return {
    storageKey: key,
    size: buffer.length,
    safeName,
    sha256,
    scanStatus,
    storageProvider: STORAGE_PROVIDER,
  };
}

async function readPrivateDocument(storageKey) {
  if (STORAGE_PROVIDER === 's3') {
    const { GetObjectCommand } = require('@aws-sdk/client-s3');
    const s3 = await getS3Client();
    const res = await s3.send(
      new GetObjectCommand({ Bucket: process.env.AWS_S3_BUCKET, Key: storageKey })
    );
    const chunks = [];
    for await (const chunk of res.Body) chunks.push(chunk);
    return Buffer.concat(chunks);
  }
  const fullPath = resolvePrivatePath(storageKey);
  return fs.promises.readFile(fullPath);
}

async function getSignedDownloadUrl(storageKey, fileName) {
  const { GetObjectCommand } = require('@aws-sdk/client-s3');
  const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
  const s3 = await getS3Client();
  const cmd = new GetObjectCommand({
    Bucket: process.env.AWS_S3_BUCKET,
    Key: storageKey,
    ResponseContentDisposition: `attachment; filename="${sanitizeFileName(fileName)}"`,
  });
  return getSignedUrl(s3, cmd, { expiresIn: 60 });
}

async function deletePrivateDocument(storageKey) {
  if (!storageKey) return;
  if (STORAGE_PROVIDER === 's3') {
    const { DeleteObjectCommand } = require('@aws-sdk/client-s3');
    const s3 = await getS3Client();
    await s3.send(
      new DeleteObjectCommand({ Bucket: process.env.AWS_S3_BUCKET, Key: storageKey })
    );
    return;
  }
  const fullPath = resolvePrivatePath(storageKey);
  if (fs.existsSync(fullPath)) {
    await fs.promises.unlink(fullPath);
  }
}

module.exports = {
  PRIVATE_STORAGE_ROOT,
  MAX_FILE_SIZE_BYTES,
  hasValidExtension,
  hasValidSignature,
  scanBufferForThreats,
  savePrivateDocument,
  readPrivateDocument,
  getSignedDownloadUrl,
  deletePrivateDocument,
  resolvePrivatePath,
};
