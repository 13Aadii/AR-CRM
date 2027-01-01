require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const { prisma } = require('../src/database/prisma');
const { JWT_ACCESS_SECRET } = require('../src/config/env');
const {
  PRIVATE_STORAGE_ROOT,
  resolvePrivatePath,
} = require('../src/common/storage.service');

function stubMethod(t, obj, method, fn) {
  const original = obj[method];
  obj[method] = fn;
  t.after(() => {
    obj[method] = original;
  });
}

function request(server, method, reqPath, { headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path: reqPath,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const buf = Buffer.concat(chunks);
          const text = buf.toString('utf8');
          try {
            resolve({ status: res.statusCode, headers: res.headers, body: text ? JSON.parse(text) : {}, buffer: buf });
          } catch {
            resolve({ status: res.statusCode, headers: res.headers, body: text, buffer: buf });
          }
        });
      }
    );
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

const VALID_PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF');

test('Document Storage & Security Suite', async (t) => {
  const server = app.listen(0);
  t.after(() => server.close());

  stubMethod(t, prisma.auditLog, 'create', async () => ({ id: 'audit-1' }));
  stubMethod(t, prisma.membership, 'findMany', async () => []);

  const mockUser = (id, role = 'DRIVER', orgId = 'org-A') => {
    stubMethod(t, prisma.user, 'findUnique', async () => ({
      id,
      email: `${id}@${orgId}.com`,
      name: id,
      isActive: true,
      isSuperAdmin: false,
    }));
    stubMethod(t, prisma.membership, 'findUnique', async ({ where }) => {
      if (where.userId_organizationId.organizationId === orgId) {
        return { role, organization: { id: orgId, isActive: true } };
      }
      return null;
    });
  };

  let savedDoc = null;

  await t.test('1. Valid PDF upload succeeds and stores metadata + file', async (t2) => {
    mockUser('driver-1', 'DRIVER', 'org-A');
    stubMethod(t2, prisma.complianceDocument, 'create', async ({ data }) => {
      savedDoc = { id: 'doc-1', ...data };
      return savedDoc;
    });

    const token = jwt.sign({ sub: 'driver-1' }, JWT_ACCESS_SECRET, { expiresIn: '5m' });
    const res = await request(server, 'POST', '/api/orgs/org-A/compliance/documents/upload', {
      headers: { Authorization: `Bearer ${token}` },
      body: {
        ownerType: 'DRIVER',
        docType: 'CDL',
        title: 'My CDL',
        fileName: 'cdl.pdf',
        mimeType: 'application/pdf',
        fileBase64: VALID_PDF.toString('base64'),
      },
    });
    assert.equal(res.status, 201);
    assert.ok(res.body.document.sha256);
    assert.ok(fs.existsSync(resolvePrivatePath(res.body.document.fileUrl)));
  });

  await t.test('2. Invalid MIME type is rejected (400)', async () => {
    mockUser('driver-1', 'DRIVER', 'org-A');
    const token = jwt.sign({ sub: 'driver-1' }, JWT_ACCESS_SECRET, { expiresIn: '5m' });
    const res = await request(server, 'POST', '/api/orgs/org-A/compliance/documents/upload', {
      headers: { Authorization: `Bearer ${token}` },
      body: {
        ownerType: 'DRIVER',
        docType: 'CDL',
        fileName: 'script.sh',
        mimeType: 'application/x-sh',
        fileBase64: Buffer.from('#!/bin/sh').toString('base64'),
      },
    });
    assert.equal(res.status, 400);
  });

  await t.test('3. Executable renamed as PDF is rejected (400)', async () => {
    mockUser('driver-1', 'DRIVER', 'org-A');
    const token = jwt.sign({ sub: 'driver-1' }, JWT_ACCESS_SECRET, { expiresIn: '5m' });
    const res = await request(server, 'POST', '/api/orgs/org-A/compliance/documents/upload', {
      headers: { Authorization: `Bearer ${token}` },
      body: {
        ownerType: 'DRIVER',
        docType: 'CDL',
        fileName: 'evil.pdf',
        mimeType: 'application/pdf',
        fileBase64: Buffer.from('MZ_EXECUTABLE').toString('base64'),
      },
    });
    assert.equal(res.status, 400);
  });

  await t.test('4. Oversized upload (>10 MB) is rejected (400)', async () => {
    mockUser('driver-1', 'DRIVER', 'org-A');
    const token = jwt.sign({ sub: 'driver-1' }, JWT_ACCESS_SECRET, { expiresIn: '5m' });
    const bigBuf = Buffer.concat([
      Buffer.from('%PDF-1.4\n'),
      Buffer.alloc(10 * 1024 * 1024 + 100, 0x41),
      Buffer.from('\n%%EOF'),
    ]);
    const res = await request(server, 'POST', '/api/orgs/org-A/compliance/documents/upload', {
      headers: { Authorization: `Bearer ${token}` },
      body: {
        ownerType: 'DRIVER',
        docType: 'CDL',
        fileName: 'huge.pdf',
        mimeType: 'application/pdf',
        fileBase64: bigBuf.toString('base64'),
      },
    });
    assert.equal(res.status, 400);
  });

  await t.test('5. Malicious PDF with /JavaScript is rejected (400)', async () => {
    mockUser('driver-1', 'DRIVER', 'org-A');
    const token = jwt.sign({ sub: 'driver-1' }, JWT_ACCESS_SECRET, { expiresIn: '5m' });
    const jsPdf = Buffer.from('%PDF-1.4\n<< /OpenAction << /S /JavaScript /JS (alert(1)) >> >>\n%%EOF');
    const res = await request(server, 'POST', '/api/orgs/org-A/compliance/documents/upload', {
      headers: { Authorization: `Bearer ${token}` },
      body: {
        ownerType: 'DRIVER',
        docType: 'CDL',
        fileName: 'js.pdf',
        mimeType: 'application/pdf',
        fileBase64: jsPdf.toString('base64'),
      },
    });
    assert.equal(res.status, 400);
  });

  await t.test('6. EICAR malware test file is rejected (400)', async () => {
    mockUser('driver-1', 'DRIVER', 'org-A');
    const token = jwt.sign({ sub: 'driver-1' }, JWT_ACCESS_SECRET, { expiresIn: '5m' });
    const eicar = Buffer.from(
      '%PDF-1.4\nX5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*\n%%EOF'
    );
    const res = await request(server, 'POST', '/api/orgs/org-A/compliance/documents/upload', {
      headers: { Authorization: `Bearer ${token}` },
      body: {
        ownerType: 'DRIVER',
        docType: 'CDL',
        fileName: 'eicar.pdf',
        mimeType: 'application/pdf',
        fileBase64: eicar.toString('base64'),
      },
    });
    assert.equal(res.status, 400);
  });

  await t.test('7. Path traversal in storage key is blocked (403)', () => {
    assert.throws(() => resolvePrivatePath('../../etc/passwd'), /Forbidden/);
  });

  await t.test('8. Symlink-based path traversal is blocked (403)', () => {
    const linkPath = path.join(PRIVATE_STORAGE_ROOT, 'test-symlink.pdf');
    fs.mkdirSync(PRIVATE_STORAGE_ROOT, { recursive: true });
    try {
      if (fs.existsSync(linkPath)) fs.unlinkSync(linkPath);
      fs.symlinkSync(path.resolve(__dirname, '../package.json'), linkPath);
      assert.throws(() => resolvePrivatePath('test-symlink.pdf'), /Symlink|escapes|Forbidden/);
    } catch (err) {
      // Windows without Developer Mode may throw EPERM on symlinkSync; skip gracefully
      if (err.code !== 'EPERM') throw err;
    } finally {
      if (fs.existsSync(linkPath)) fs.unlinkSync(linkPath);
    }
  });

  await t.test('9. Unauthorized download (unauthenticated -> 401)', async () => {
    const res = await request(server, 'GET', '/api/orgs/org-A/compliance/documents/doc-1/download');
    assert.equal(res.status, 401);
  });

  await t.test('10. Cross-tenant document access is blocked (403)', async () => {
    mockUser('user-b', 'CARRIER_ADMIN', 'org-B');
    const token = jwt.sign({ sub: 'user-b' }, JWT_ACCESS_SECRET, { expiresIn: '5m' });
    const res = await request(server, 'GET', '/api/orgs/org-A/compliance/documents/doc-1/download', {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 403);
  });

  await t.test('11. Unauthorized document deletion (DRIVER -> 403)', async () => {
    mockUser('driver-1', 'DRIVER', 'org-A');
    const token = jwt.sign({ sub: 'driver-1' }, JWT_ACCESS_SECRET, { expiresIn: '5m' });
    const res = await request(server, 'DELETE', '/api/orgs/org-A/compliance/documents/doc-1', {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 403);
  });

  await t.test('12. Missing document returns 404', async (t2) => {
    mockUser('admin-1', 'CARRIER_ADMIN', 'org-A');
    stubMethod(t2, prisma.complianceDocument, 'findFirst', async () => null);
    const token = jwt.sign({ sub: 'admin-1' }, JWT_ACCESS_SECRET, { expiresIn: '5m' });
    const res = await request(server, 'GET', '/api/orgs/org-A/compliance/documents/missing/download', {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 404);
  });

  await t.test('13. Checksum mismatch returns 500 and logs integrity failure', async (t2) => {
    mockUser('driver-1', 'DRIVER', 'org-A');
    stubMethod(t2, prisma.complianceDocument, 'findFirst', async () => ({
      ...savedDoc,
      sha256: '0000000000000000000000000000000000000000000000000000000000000000',
    }));
    const token = jwt.sign({ sub: 'driver-1' }, JWT_ACCESS_SECRET, { expiresIn: '5m' });
    const res = await request(server, 'GET', '/api/orgs/org-A/compliance/documents/doc-1/download', {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 500);
  });

  await t.test('14. DB failure during upload rolls back stored file (no orphan)', async (t2) => {
    mockUser('driver-1', 'DRIVER', 'org-A');
    let attemptedKey = null;
    stubMethod(t2, prisma.complianceDocument, 'create', async ({ data }) => {
      attemptedKey = data.fileUrl;
      throw new Error('Simulated DB failure');
    });
    const token = jwt.sign({ sub: 'driver-1' }, JWT_ACCESS_SECRET, { expiresIn: '5m' });
    const res = await request(server, 'POST', '/api/orgs/org-A/compliance/documents/upload', {
      headers: { Authorization: `Bearer ${token}` },
      body: {
        ownerType: 'DRIVER',
        docType: 'CDL',
        fileName: 'rollback.pdf',
        mimeType: 'application/pdf',
        fileBase64: VALID_PDF.toString('base64'),
      },
    });
    assert.equal(res.status, 500);
    assert.ok(attemptedKey);
    assert.equal(fs.existsSync(resolvePrivatePath(attemptedKey)), false);
  });

  await t.test('15. Authorized user downloads own document with security headers', async (t2) => {
    mockUser('driver-1', 'DRIVER', 'org-A');
    stubMethod(t2, prisma.complianceDocument, 'findFirst', async () => savedDoc);
    const token = jwt.sign({ sub: 'driver-1' }, JWT_ACCESS_SECRET, { expiresIn: '5m' });
    const res = await request(server, 'GET', '/api/orgs/org-A/compliance/documents/doc-1/download', {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['cache-control'], 'private, no-store');
    assert.ok(res.buffer.equals(VALID_PDF));

    // Clean up test file
    const p = resolvePrivatePath(savedDoc.fileUrl);
    if (fs.existsSync(p)) fs.unlinkSync(p);
  });
});
