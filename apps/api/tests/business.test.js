const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../src/app');
const { errorHandler } = require('../src/middleware/error.middleware');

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

describe('Core API business logic & validation', () => {
  it('GET /health returns 200 ok', async () => {
    const server = app.listen(0);
    try {
      const res = await request(server, 'GET', '/health');
      assert.equal(res.status, 200);
      assert.equal(res.body.status, 'ok');
    } finally {
      server.close();
    }
  });

  it('POST /api/contact rejects invalid payload with 400', async () => {
    const server = app.listen(0);
    try {
      const res = await request(server, 'POST', '/api/contact', {
        name: 'A',
        email: 'not-an-email',
        topic: '',
        message: 'hi',
      });
      assert.equal(res.status, 400);
      assert.ok(res.body.error);
    } finally {
      server.close();
    }
  });

  it('POST /api/cookie-consent rejects necessary: false with 400', async () => {
    const server = app.listen(0);
    try {
      const res = await request(server, 'POST', '/api/cookie-consent', {
        sessionId: 'sess_12345',
        categories: {
          necessary: false,
          preferences: false,
          analytics: false,
          marketing: false,
        },
      });
      assert.equal(res.status, 400);
    } finally {
      server.close();
    }
  });

  it('errorHandler maps P2002 to 409 and hides 500 internal details', () => {
    const makeRes = () => {
      const out = { statusCode: 200, jsonBody: null };
      return {
        status(code) {
          out.statusCode = code;
          return this;
        },
        json(body) {
          out.jsonBody = body;
          return out;
        },
      };
    };

    const p2002 = errorHandler({ code: 'P2002', message: 'Unique constraint' }, { method: 'POST', originalUrl: '/test' }, makeRes());
    assert.equal(p2002.statusCode, 409);

    const internal = errorHandler(new Error('DB password leaked'), { method: 'GET', originalUrl: '/test' }, makeRes());
    assert.equal(internal.statusCode, 500);
    assert.equal(internal.jsonBody.error, 'Internal server error');
  });
});
