require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const { prisma } = require('../src/database/prisma');
const { JWT_ACCESS_SECRET } = require('../src/config/env');

function request(server, method, path, { headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, headers: res.headers, body: data ? JSON.parse(data) : {} });
          } catch {
            resolve({ status: res.statusCode, headers: res.headers, body: data });
          }
        });
      }
    );
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

function stubMethod(t, obj, method, fn) {
  const original = obj[method];
  obj[method] = fn;
  t.after(() => {
    obj[method] = original;
  });
}

test('Security & RBAC boundary checks', async (t) => {
  const server = app.listen(0);
  t.after(() => server.close());

  // Stub auditLog.create so tests don't require a live DB connection
  stubMethod(t, prisma.auditLog, 'create', async () => ({ id: 'audit-mock' }));

  await t.test('rejects unauthenticated access to Super Admin routes', async () => {
    const res = await request(server, 'GET', '/api/super-admin/agencies');
    assert.equal(res.status, 401);
  });

  await t.test('rejects unauthenticated access to organization trucks', async () => {
    const res = await request(server, 'GET', '/api/orgs/org-1/trucks');
    assert.equal(res.status, 401);
  });

  await t.test('rejects unauthenticated access to compliance documents', async () => {
    const res = await request(server, 'GET', '/api/orgs/org-1/compliance/documents');
    assert.equal(res.status, 401);
  });

  await t.test('rejects unauthenticated access to notifications', async () => {
    const res = await request(server, 'GET', '/api/orgs/org-1/notifications');
    assert.equal(res.status, 401);
  });

  await t.test('rejects cross-tenant access (Org A user -> Org B routes)', async (t2) => {
    stubMethod(t2, prisma.user, 'findUnique', async () => ({
      id: 'user-a',
      email: 'a@orga.com',
      name: 'User A',
      isActive: true,
      isSuperAdmin: false,
    }));
    stubMethod(t2, prisma.membership, 'findUnique', async ({ where }) => {
      if (where.userId_organizationId.organizationId === 'org-A') {
        return { role: 'CARRIER_ADMIN', organization: { id: 'org-A', isActive: true } };
      }
      return null;
    });

    const token = jwt.sign({ sub: 'user-a' }, JWT_ACCESS_SECRET, { expiresIn: '5m' });
    const headers = { Authorization: `Bearer ${token}` };

    for (const path of [
      '/api/orgs/org-B/trucks',
      '/api/orgs/org-B/members',
      '/api/orgs/org-B/logs',
      '/api/orgs/org-B/compliance/documents',
    ]) {
      const res = await request(server, 'GET', path, { headers });
      assert.equal(res.status, 403, `Expected 403 for ${path}`);
    }
  });

  await t.test('enforces RBAC: DRIVER cannot create trucks', async (t2) => {
    stubMethod(t2, prisma.user, 'findUnique', async () => ({
      id: 'user-role',
      email: 'role@orga.com',
      name: 'Role User',
      isActive: true,
      isSuperAdmin: false,
    }));

    const token = jwt.sign({ sub: 'user-role' }, JWT_ACCESS_SECRET, { expiresIn: '5m' });
    const headers = { Authorization: `Bearer ${token}` };

    for (const role of ['DRIVER']) {
      stubMethod(t2, prisma.membership, 'findUnique', async () => ({
        role,
        organization: { id: 'org-A', isActive: true },
      }));
      const res = await request(server, 'POST', '/api/orgs/org-A/trucks', {
        headers,
        body: { unitNumber: '101', vin: '123456', make: 'Volvo', model: 'VNL', year: 2023, licensePlate: 'ABC' },
      });
      assert.equal(res.status, 403, `Expected 403 for ${role} creating truck`);
    }
  });

  await t.test('enforces RBAC: non-super-admin cannot access /api/super-admin/agencies', async (t2) => {
    stubMethod(t2, prisma.user, 'findUnique', async () => ({
      id: 'user-normal',
      email: 'normal@orga.com',
      name: 'Normal User',
      isActive: true,
      isSuperAdmin: false,
    }));

    const token = jwt.sign({ sub: 'user-normal' }, JWT_ACCESS_SECRET, { expiresIn: '5m' });
    const res = await request(server, 'GET', '/api/super-admin/agencies', {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 403);
  });

  await t.test('audit logs cannot be deleted via API', async (t2) => {
    stubMethod(t2, prisma.user, 'findUnique', async () => ({
      id: 'user-a',
      email: 'a@orga.com',
      name: 'User A',
      isActive: true,
      isSuperAdmin: false,
    }));
    const token = jwt.sign({ sub: 'user-a' }, JWT_ACCESS_SECRET, { expiresIn: '5m' });
    const res = await request(server, 'DELETE', '/api/orgs/org-A/logs', {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 404);
  });

  await t.test('rejects disguised executable uploaded as PDF (magic-byte check)', async (t2) => {
    stubMethod(t2, prisma.user, 'findUnique', async () => ({
      id: 'driver-1',
      email: 'driver@orga.com',
      name: 'Driver 1',
      isActive: true,
      isSuperAdmin: false,
    }));
    stubMethod(t2, prisma.membership, 'findUnique', async () => ({
      role: 'DRIVER',
      organization: { id: 'org-A', isActive: true },
    }));

    const token = jwt.sign({ sub: 'driver-1' }, JWT_ACCESS_SECRET, { expiresIn: '5m' });
    const fakePdfBase64 = Buffer.from('MZ_FAKE_EXE_PAYLOAD').toString('base64');

    const res = await request(server, 'POST', '/api/orgs/org-A/compliance/documents/upload', {
      headers: { Authorization: `Bearer ${token}` },
      body: {
        ownerType: 'DRIVER',
        docType: 'CDL',
        fileName: 'malware.pdf',
        mimeType: 'application/pdf',
        fileBase64: fakePdfBase64,
      },
    });
    assert.equal(res.status, 400);
  });

  await t.test('rejects PDF containing embedded JavaScript (threat scan)', async (t2) => {
    stubMethod(t2, prisma.user, 'findUnique', async () => ({
      id: 'driver-1',
      email: 'driver@orga.com',
      name: 'Driver 1',
      isActive: true,
      isSuperAdmin: false,
    }));
    stubMethod(t2, prisma.membership, 'findUnique', async () => ({
      role: 'DRIVER',
      organization: { id: 'org-A', isActive: true },
    }));

    const token = jwt.sign({ sub: 'driver-1' }, JWT_ACCESS_SECRET, { expiresIn: '5m' });
    const jsPdfBase64 = Buffer.from('%PDF-1.4\n1 0 obj\n<< /OpenAction << /S /JavaScript /JS (app.alert(1)) >> >>\nendobj').toString('base64');

    const res = await request(server, 'POST', '/api/orgs/org-A/compliance/documents/upload', {
      headers: { Authorization: `Bearer ${token}` },
      body: {
        ownerType: 'DRIVER',
        docType: 'CDL',
        fileName: 'scripted.pdf',
        mimeType: 'application/pdf',
        fileBase64: jsPdfBase64,
      },
    });
    assert.equal(res.status, 400);
  });

  await t.test('rejects registration without Terms & Privacy consent (400)', async () => {
    const res = await request(server, 'POST', '/api/auth/register', {
      body: {
        name: 'Test User',
        email: 'consent@test.com',
        password: 'StrongPassword1!',
        userType: 'CARRIER_ADMIN',
        agencyName: 'Test Agency',
      },
    });
    assert.equal(res.status, 400);
  });

  await t.test('rejects unauthenticated marketing consent withdrawal (401)', async () => {
    const res = await request(server, 'PATCH', '/api/auth/consents/marketing', {
      body: { accepted: false },
    });
    assert.equal(res.status, 401);
  });

  await t.test('sets Cache-Control: private, no-store on /api/* responses', async () => {
    const endpoints = [
      { method: 'POST', path: '/api/auth/login', body: {} },
      { method: 'GET', path: '/api/super-admin/agencies' },
      { method: 'GET', path: '/api/orgs/org-1/compliance/documents' },
      { method: 'GET', path: '/api/orgs/org-1/audit-logs' },
    ];
    for (const ep of endpoints) {
      const res = await request(server, ep.method, ep.path, { body: ep.body });
      assert.equal(
        res.headers['cache-control'],
        'private, no-store',
        `Expected private, no-store on ${ep.method} ${ep.path}`
      );
    }
  });
});
