const { prisma } = require('../database/prisma');

/**
 * Append-only audit & security event logger.
 * Never logs passwords, tokens, or sensitive document contents.
 */
async function logAuditEvent({
  organizationId = null,
  actorId = null,
  actorRole = null,
  action,
  entityType,
  entityId = null,
  metadata = null,
  ipAddress = null,
}) {
  try {
    await prisma.auditLog.create({
      data: {
        organizationId,
        actorId,
        actorRole,
        action,
        entityType,
        entityId,
        metadata,
        ipAddress,
      },
    });
  } catch (err) {
    // Log to stderr so audit failures are visible without crashing non-critical flows
    console.error('[AuditLog] Failed to write audit event:', action, err.message);
  }
}

module.exports = { logAuditEvent };
