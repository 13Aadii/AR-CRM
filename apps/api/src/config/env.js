const isProd = process.env.NODE_ENV === 'production';

const REQUIRED_IN_PROD = [
  'DATABASE_URL',
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
  'CORS_ORIGIN',
  'AWS_REGION',
  'AWS_S3_BUCKET',
  'AWS_ACCESS_KEY_ID',
  'AWS_SECRET_ACCESS_KEY',
];

function validateEnv() {
  if (isProd) {
    if ((process.env.STORAGE_PROVIDER || 'local') !== 's3') {
      throw new Error('Production requires STORAGE_PROVIDER=s3 (ephemeral local storage is not permitted).');
    }
    const missing = REQUIRED_IN_PROD.filter((key) => !process.env[key]);
    if (missing.length > 0) {
      throw new Error(`Missing required production environment variables: ${missing.join(', ')}`);
    }
    if (process.env.JWT_ACCESS_SECRET.length < 32 || process.env.JWT_REFRESH_SECRET.length < 32) {
      throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be at least 32 characters in production.');
    }
  }
}

const JWT_ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET || (isProd ? '' : 'dev-access-secret-local-only');
const JWT_REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET || (isProd ? '' : 'dev-refresh-secret-local-only');

const STORAGE_PROVIDER = process.env.STORAGE_PROVIDER || 'local';
const MAX_FILE_SIZE_MB = Number(process.env.MAX_FILE_SIZE_MB || 10);

module.exports = {
  isProd,
  validateEnv,
  JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET,
  STORAGE_PROVIDER,
  MAX_FILE_SIZE_MB,
};
