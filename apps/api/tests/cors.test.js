const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../src/app');

function request(server, method, path, headers = {}) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path,
        method,
        headers,
      },
      (res) => {
        res.resume();
        res.on('end', () => {
          resolve({ status: res.statusCode, headers: res.headers });
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

describe('CORS origin validation & preflight', () => {
  it('allows configured staging origin and Vercel preview origin', async () => {
    const prev = process.env.CORS_ORIGIN;
    process.env.CORS_ORIGIN = 'https://ar-crm-staging.vercel.app';
    const server = app.listen(0);
    try {
      const stagingRes = await request(server, 'OPTIONS', '/api/auth/captcha', {
        Origin: 'https://ar-crm-staging.vercel.app',
        'Access-Control-Request-Method': 'GET',
      });
      assert.equal(stagingRes.headers['access-control-allow-origin'], 'https://ar-crm-staging.vercel.app');
      assert.equal(stagingRes.headers['access-control-allow-credentials'], 'true');

      const previewRes = await request(server, 'OPTIONS', '/api/auth/me', {
        Origin: 'https://ar-crm-staging-gmm94kjdy-aditya-raj20.vercel.app',
        'Access-Control-Request-Method': 'GET',
      });
      assert.equal(
        previewRes.headers['access-control-allow-origin'],
        'https://ar-crm-staging-gmm94kjdy-aditya-raj20.vercel.app'
      );
      assert.equal(previewRes.headers['access-control-allow-credentials'], 'true');
    } finally {
      server.close();
      if (prev !== undefined) process.env.CORS_ORIGIN = prev;
      else delete process.env.CORS_ORIGIN;
    }
  });

  it('rejects unauthorized external and unrelated vercel.app origins', async () => {
    const prev = process.env.CORS_ORIGIN;
    process.env.CORS_ORIGIN = 'https://ar-crm-staging.vercel.app';
    const server = app.listen(0);
    try {
      const evilRes = await request(server, 'OPTIONS', '/api/cookie-consent', {
        Origin: 'https://evil-site.com',
        'Access-Control-Request-Method': 'POST',
      });
      assert.equal(evilRes.headers['access-control-allow-origin'], undefined);

      const otherVercelRes = await request(server, 'OPTIONS', '/api/auth/captcha', {
        Origin: 'https://other-project-12345.vercel.app',
        'Access-Control-Request-Method': 'GET',
      });
      assert.equal(otherVercelRes.headers['access-control-allow-origin'], undefined);
    } finally {
      server.close();
      if (prev !== undefined) process.env.CORS_ORIGIN = prev;
      else delete process.env.CORS_ORIGIN;
    }
  });
});
