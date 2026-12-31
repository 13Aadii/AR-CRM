import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

// Pure role-routing logic mirrored from AuthContext.getDashboardPath
function getDashboardPath(user, memberships = []) {
  if (!user) return '/login';
  if (user.isSuperAdmin) return '/dashboard/super-admin';
  const role = memberships[0]?.role;
  switch (role) {
    case 'CARRIER_ADMIN':
      return '/dashboard/carrier-admin';
    case 'COMPLIANCE_MANAGER':
      return '/dashboard/compliance';
    case 'DRIVER':
      return '/dashboard/driver';
    default:
      return '/dashboard';
  }
}

describe('Frontend role-based dashboard routing', () => {
  it('redirects unauthenticated users to /login', () => {
    assert.equal(getDashboardPath(null, []), '/login');
  });

  it('routes Super Admin to /dashboard/super-admin', () => {
    assert.equal(getDashboardPath({ isSuperAdmin: true }, []), '/dashboard/super-admin');
  });

  it('routes CARRIER_ADMIN, COMPLIANCE_MANAGER, and DRIVER to their respective dashboards', () => {
    assert.equal(getDashboardPath({ isSuperAdmin: false }, [{ role: 'CARRIER_ADMIN' }]), '/dashboard/carrier-admin');
    assert.equal(getDashboardPath({ isSuperAdmin: false }, [{ role: 'COMPLIANCE_MANAGER' }]), '/dashboard/compliance');
    assert.equal(getDashboardPath({ isSuperAdmin: false }, [{ role: 'DRIVER' }]), '/dashboard/driver');
  });
});
