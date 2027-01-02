const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const {
  generateChallenge,
  verifyChallenge,
  verifyCaptchaToken,
  _clearChallengesForTest,
} = require('../src/common/captcha.service');
const app = require('../src/app');

function solveQuestion(question) {
  const m = question.match(/^(\d+)\s*([+\-*])\s*(\d+)\s*=\s*\?$/);
  assert.ok(m, `Unexpected question format: ${question}`);
  const a = Number(m[1]);
  const op = m[2];
  const b = Number(m[3]);
  if (op === '+') return String(a + b);
  if (op === '-') return String(a - b);
  return String(a * b);
}

function request(server, method, path, body = null) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path,
        method,
        headers: payload
          ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
          : {},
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

describe('Server-generated maths CAPTCHA', () => {
  beforeEach(() => {
    _clearChallengesForTest();
  });

  it('generates valid arithmetic challenge without exposing answer', () => {
    const ch = generateChallenge();
    assert.ok(ch.challengeId);
    assert.match(ch.question, /^\d+\s*[+\-*]\s*\d+\s*=\s*\?$/);
    assert.equal(ch.expiresInSeconds, 120);
    assert.equal(ch.answer, undefined);
  });

  it('verifies correct answer and prevents reuse', () => {
    const ch = generateChallenge();
    const ans = solveQuestion(ch.question);
    assert.equal(verifyChallenge(ch.challengeId, ans).valid, true);
    // Reuse must fail
    assert.equal(verifyChallenge(ch.challengeId, ans).valid, false);
  });

  it('rejects incorrect answer and invalidates after 3 attempts', () => {
    const ch = generateChallenge();
    assert.equal(verifyChallenge(ch.challengeId, '99999').valid, false);
    assert.equal(verifyChallenge(ch.challengeId, '99999').valid, false);
    const third = verifyChallenge(ch.challengeId, '99999');
    assert.equal(third.valid, false);
    // Even correct answer fails after max attempts
    const ans = solveQuestion(ch.question);
    assert.equal(verifyChallenge(ch.challengeId, ans).valid, false);
  });

  it('rejects invalid challengeId and non-numeric/empty input', () => {
    assert.equal(verifyChallenge('non-existent', '5').valid, false);
    assert.equal(verifyCaptchaToken('').valid, false);
    assert.equal(verifyCaptchaToken('bad-token').valid, false);
    const ch = generateChallenge();
    assert.equal(verifyChallenge(ch.challengeId, '').valid, false);
    assert.equal(verifyChallenge(ch.challengeId, 'abc').valid, false);
  });

  it('GET /api/auth/captcha returns challenge and login rejects invalid CAPTCHA', async () => {
    const server = app.listen(0);
    try {
      const capRes = await request(server, 'GET', '/api/auth/captcha');
      assert.equal(capRes.status, 200);
      assert.ok(capRes.body.challengeId);
      assert.ok(capRes.body.question);

      const badLogin = await request(server, 'POST', '/api/auth/login', {
        email: 'user@example.com',
        password: 'Password1!',
        captchaToken: `${capRes.body.challengeId}:99999`,
      });
      assert.equal(badLogin.status, 400);
    } finally {
      server.close();
    }
  });
});
