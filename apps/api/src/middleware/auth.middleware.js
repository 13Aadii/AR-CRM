const jwt = require('jsonwebtoken');
const { prisma } = require('../database/prisma');
const { logAuditEvent } = require('../common/audit.service');
const { JWT_ACCESS_SECRET: ACCESS_SECRET } = require('../config/env');

/**
 * Verify JWT access token from HttpOnly cookie or Authorization header.
 * Attaches req.user = { id, email, name, isSuperAdmin }.
 */
async function authenticate(req, res, next) {
  try {
    const token =
      req.cookies?.accessToken ||
      (req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.slice(7)
        : null);

    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const payload = jwt.verify(token, ACCESS_SECRET);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true, isActive: true, isSuperAdmin: true },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Invalid or inactive account' });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

/**
 * Require platform-level Super Admin access.
 */
async function requireSuperAdmin(req, res, next) {
  if (!req.user?.isSuperAdmin) {
    await logAuditEvent({
      actorId: req.user?.id || null,
      actorRole: 'USER',
      action: 'ACCESS_DENIED',
      entityType: 'SUPER_ADMIN_ROUTE',
      metadata: { path: req.originalUrl, method: req.method },
      ipAddress: req.ip,
    });
    return res.status(403).json({ error: 'Forbidden: Super Admin access required' });
  }
  next();
}

/**
 * Require membership in the target organization with one of the allowed roles.
 * Derives organizationId from route param `:orgId` or header `x-organization-id`,
 * NEVER from request body, and verifies membership in the database.
 */
function requireOrgRole(allowedRoles = []) {
  return async (req, res, next) => {
    try {
      const organizationId = req.params.orgId || req.headers['x-organization-id'];
      if (!organizationId) {
        return res.status(400).json({ error: 'Organization context required' });
      }

      const membership = await prisma.membership.findUnique({
        where: {
          userId_organizationId: {
            userId: req.user.id,
            organizationId,
          },
        },
        include: {
          organization: { select: { id: true, isActive: true } },
        },
      });

      if (!membership || !membership.organization.isActive) {
        await logAuditEvent({
          organizationId,
          actorId: req.user.id,
          actorRole: 'NONE',
          action: 'ACCESS_DENIED',
          entityType: 'ORGANIZATION',
          entityId: organizationId,
          metadata: { path: req.originalUrl, method: req.method },
          ipAddress: req.ip,
        });
        return res.status(403).json({ error: 'Forbidden: No active membership in organization' });
      }

      if (allowedRoles.length > 0 && !allowedRoles.includes(membership.role)) {
        await logAuditEvent({
          organizationId,
          actorId: req.user.id,
          actorRole: membership.role,
          action: 'ACCESS_DENIED',
          entityType: 'ORGANIZATION_ROUTE',
          entityId: organizationId,
          metadata: { path: req.originalUrl, method: req.method, requiredRoles: allowedRoles },
          ipAddress: req.ip,
        });
        return res.status(403).json({ error: 'Forbidden: Insufficient role permissions' });
      }

      req.orgContext = {
        organizationId,
        role: membership.role,
      };
      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = { authenticate, requireSuperAdmin, requireOrgRole };
