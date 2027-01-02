const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const crypto = require('node:crypto');
const { sendOtpEmail, setTransporterFactory, verifySmtpConnection } = require('../src/common/mail.service');
const { generateChallenge } = require('../src/common/captcha.service');
const { prisma } = require('../src/database/prisma');
const app = require('../src/app');

function makeValidCaptchaToken() {
  const ch = generateChallenge();
  const m = ch.question.match(/^(\d+)\s*([+\-*])\s*(\d+)\s*=\s*\?$/);
  const a = Number(m[1]);
  const b = Number(m[3]);
  const ans = m[2] === '+' ? a + b : m[2] === '-' ? a - b : a * b;
  return `${ch.challengeId}:${ans}`;
}

function request(server, method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path,
        method,
        headers: {
          ...(payload
            ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
            : {}),
          ...headers,
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(data || '{}') });
          } catch {
            resolve({ status: res.statusCode, body: data });
          }
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

describe('SMTP reliability & Render proxy configuration', () => {
  afterEach(() => {
    setTransporterFactory(null);
  });

  it('delivers OTP email when SMTP transporter accepts message', async () => {
    setTransporterFactory(() => ({
      sendMail: async () => ({ accepted: ['user@example.com'], messageId: 'msg-1' }),
    }));
    const result = await sendOtpEmail({ to: 'user@example.com', name: 'Test', otp: '123456' });
    assert.equal(result.mocked, false);
    assert.equal(result.accepted, true);
  });

  it('propagates SMTP authentication failure (EAUTH)', async () => {
    setTransporterFactory(() => ({
      sendMail: async () => {
        const err = new Error('Invalid login: 535-5.7.8 Username and Password not accepted');
        err.code = 'EAUTH';
        err.responseCode = 535;
        throw err;
      },
    }));
    await assert.rejects(
      () => sendOtpEmail({ to: 'user@example.com', name: 'Test', otp: '123456' }),
      (err) => err.code === 'EAUTH'
    );
  });

  it('propagates SMTP connection timeout (ETIMEDOUT)', async () => {
    setTransporterFactory(() => ({
      sendMail: async () => {
        const err = new Error('Connection timeout');
        err.code = 'ETIMEDOUT';
        throw err;
      },
    }));
    await assert.rejects(
      () => sendOtpEmail({ to: 'user@example.com', name: 'Test', otp: '123456' }),
      (err) => err.code === 'ETIMEDOUT'
    );
  });

  it('fails explicitly in production when SMTP is missing', async () => {
    const prevEnv = process.env.NODE_ENV;
    const prevHost = process.env.SMTP_HOST;
    process.env.NODE_ENV = 'production';
    delete process.env.SMTP_HOST;
    try {
      await assert.rejects(
        () => sendOtpEmail({ to: 'user@example.com', name: 'Test', otp: '123456' }),
        (err) => err.code === 'SMTP_NOT_CONFIGURED'
      );
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevHost !== undefined) process.env.SMTP_HOST = prevHost;
    }
  });

  it('verifySmtpConnection returns ok: true when transporter verifies', async () => {
    setTransporterFactory(() => ({ verify: async () => true }));
    const res = await verifySmtpConnection();
    assert.equal(res.ok, true);
  });

  it('handles X-Forwarded-For behind Render proxy without ERR_ERL_UNEXPECTED_X_FORWARDED_FOR', async () => {
    assert.equal(app.get('trust proxy'), 1);
    const server = app.listen(0);
    try {
      const res = await request(server, 'POST', '/api/auth/resend-otp', { email: 'bad' }, {
        'X-Forwarded-For': '203.0.113.10',
      });
      assert.equal(res.status, 400);
    } finally {
      server.close();
    }
  });
});

function stubMethod(t, obj, key, impl) {
  const original = obj[key];
  obj[key] = impl;
  t.after(() => {
    obj[key] = original;
  });
}

describe('Registration recovery, resend cooldown & OTP verification', () => {
  afterEach(() => {
    setTransporterFactory(null);
  });

  it('allows immediate resend after SMTP failure, then enforces 60s cooldown after success', async (t) => {
    const email = `retry-${Date.now()}@example.com`;
    const userId = 'user-retry-1';
    let otpHashStored = null;

    stubMethod(t, prisma.user, 'findUnique', async ({ where }) => {
      if (where.email === email) {
        return otpHashStored ? { id: userId, email, name: 'Test User', emailVerified: false } : null;
      }
      return null;
    });
    stubMethod(t, prisma, '$transaction', async (fnOrArr) => {
      if (typeof fnOrArr === 'function') {
        const tx = {
          user: { create: async () => ({ id: userId, email, name: 'Test User', emailVerified: false }) },
          organization: { create: async () => ({ id: 'org-1' }) },
          membership: { create: async () => ({ id: 'mem-1' }) },
          consentRecord: { createMany: async () => ({ count: 2 }) },
        };
        return fnOrArr(tx);
      }
      return [];
    });
    stubMethod(t, prisma.emailOtp, 'deleteMany', async () => ({ count: 1 }));
    stubMethod(t, prisma.emailOtp, 'create', async ({ data }) => {
      otpHashStored = data.otpHash;
      return { id: 'otp-1', ...data };
    });
    stubMethod(t, prisma.auditLog, 'create', async () => ({ id: 'audit-1' }));

    // 1. Register while SMTP fails
    setTransporterFactory(() => ({
      sendMail: async () => {
        const err = new Error('SMTP down');
        err.code = 'ECONNREFUSED';
        throw err;
      },
    }));

    const server = app.listen(0);
    try {
      const regRes = await request(server, 'POST', '/api/auth/register', {
        name: 'Test User',
        email,
        password: 'Password1!',
        userType: 'CARRIER_ADMIN',
        agencyName: 'Test Carrier',
        acceptedTerms: true,
        acknowledgedPrivacy: true,
        captchaToken: makeValidCaptchaToken(),
      });
      assert.equal(regRes.status, 201);
      assert.equal(regRes.body.accountCreated, true);
      assert.equal(regRes.body.emailSent, false);
      assert.equal(regRes.body.cooldownSeconds, 0);

      // 2. Immediate resend succeeds when SMTP recovers
      setTransporterFactory(() => ({
        sendMail: async () => ({ accepted: [email], messageId: 'msg-2' }),
      }));
      const resend1 = await request(server, 'POST', '/api/auth/resend-otp', { email });
      assert.equal(resend1.status, 200);
      assert.equal(resend1.body.emailSent, true);
      assert.equal(resend1.body.retryAfterSeconds, 60);

      // 3. Second resend within 60s is blocked with 429
      const resend2 = await request(server, 'POST', '/api/auth/resend-otp', { email });
      assert.equal(resend2.status, 429);
      assert.ok(resend2.body.retryAfterSeconds > 0);
    } finally {
      server.close();
    }
  });

  it('rejects duplicate registration for already verified user with 409', async (t) => {
    stubMethod(t, prisma.user, 'findUnique', async () => ({
      id: 'user-verified',
      email: 'verified@example.com',
      emailVerified: true,
    }));
    const server = app.listen(0);
    try {
      const res = await request(server, 'POST', '/api/auth/register', {
        name: 'Test User',
        email: 'verified@example.com',
        password: 'Password1!',
        userType: 'CARRIER_ADMIN',
        agencyName: 'Test Carrier',
        acceptedTerms: true,
        acknowledgedPrivacy: true,
        captchaToken: makeValidCaptchaToken(),
      });
      assert.equal(res.status, 409);
    } finally {
      server.close();
    }
  });

  it('enforces OTP expiry, attempt limits, invalid code, and successful verification', async (t) => {
    const email = 'verify@example.com';
    const validOtp = '654321';
    const validHash = crypto.createHash('sha256').update(validOtp).digest('hex');
    let currentRecord = null;

    stubMethod(t, prisma.user, 'findUnique', async () => ({
      id: 'user-v1',
      email,
      emailVerified: false,
    }));
    stubMethod(t, prisma.emailOtp, 'findFirst', async () => currentRecord);
    stubMethod(t, prisma.emailOtp, 'deleteMany', async () => ({ count: 1 }));
    stubMethod(t, prisma.emailOtp, 'update', async () => ({ ...currentRecord, attempts: currentRecord.attempts + 1 }));
    stubMethod(t, prisma, '$transaction', async () => []);
    stubMethod(t, prisma.user, 'update', async () => ({ id: 'user-v1', emailVerified: true }));

    const server = app.listen(0);
    try {
      // Expired OTP
      currentRecord = { id: 'o1', otpHash: validHash, attempts: 0, expiresAt: new Date(Date.now() - 1000) };
      const expRes = await request(server, 'POST', '/api/auth/verify-otp', { email, otp: validOtp });
      assert.equal(expRes.status, 400);

      // Max attempts exhausted
      currentRecord = { id: 'o2', otpHash: validHash, attempts: 5, expiresAt: new Date(Date.now() + 60000) };
      const maxRes = await request(server, 'POST', '/api/auth/verify-otp', { email, otp: validOtp });
      assert.equal(maxRes.status, 429);

      // Incorrect OTP
      currentRecord = { id: 'o3', otpHash: validHash, attempts: 0, expiresAt: new Date(Date.now() + 60000) };
      const badRes = await request(server, 'POST', '/api/auth/verify-otp', { email, otp: '000000' });
      assert.equal(badRes.status, 400);

      // Valid OTP
      const okRes = await request(server, 'POST', '/api/auth/verify-otp', { email, otp: validOtp });
      assert.equal(okRes.status, 200);
    } finally {
      server.close();
    }
  });
});
