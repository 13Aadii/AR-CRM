const express = require('express');
const { prisma } = require('../../database/prisma');
const { authenticate, requireOrgRole } = require('../../middleware/auth.middleware');

const router = express.Router({ mergeParams: true });

router.use(authenticate);

router.get('/me', requireOrgRole(['DRIVER']), async (req, res, next) => {
  try {
    const { organizationId } = req.orgContext;

    const [assignments, documents, laws] = await Promise.all([
      prisma.truckAssignment.findMany({
        where: {
          driverId: req.user.id,
          isActive: true,
          truck: { organizationId },
        },
        include: { truck: true },
      }),
      prisma.complianceDocument.findMany({
        where: { organizationId, driverId: req.user.id },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.lawUpdate.findMany({
        where: {
          OR: [{ organizationId: null }, { organizationId }],
          acknowledgements: { none: { userId: req.user.id } },
        },
        orderBy: { effectiveDate: 'desc' },
      }),
    ]);

    return res.json({
      assignedTrucks: assignments.map((a) => a.truck),
      documents,
      pendingLawUpdates: laws,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
