const express = require('express');
const { prisma } = require('../../database/prisma');
const { authenticate, requireOrgRole } = require('../../middleware/auth.middleware');

const router = express.Router({ mergeParams: true });

router.use(authenticate);

router.get(
  '/members',
  requireOrgRole(['CARRIER_ADMIN', 'COMPLIANCE_MANAGER']),
  async (req, res, next) => {
    try {
      const members = await prisma.membership.findMany({
        where: { organizationId: req.orgContext.organizationId },
        include: {
          user: { select: { id: true, name: true, email: true, isActive: true } },
        },
        orderBy: { createdAt: 'desc' },
      });
      return res.json({ members });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/logs',
  requireOrgRole(['CARRIER_ADMIN', 'COMPLIANCE_MANAGER']),
  async (req, res, next) => {
    try {
      const logs = await prisma.auditLog.findMany({
        where: { organizationId: req.orgContext.organizationId },
        orderBy: { createdAt: 'desc' },
        take: 200,
        include: {
          actor: { select: { id: true, name: true, email: true } },
        },
      });
      return res.json({ logs });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
