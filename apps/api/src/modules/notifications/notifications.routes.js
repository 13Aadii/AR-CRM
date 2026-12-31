const express = require('express');
const { z } = require('zod');
const { prisma } = require('../../database/prisma');
const { authenticate, requireOrgRole } = require('../../middleware/auth.middleware');

const router = express.Router({ mergeParams: true });

router.use(authenticate, requireOrgRole(['CARRIER_ADMIN', 'COMPLIANCE_MANAGER', 'DRIVER']));

router.get('/', async (req, res, next) => {
  try {
    const { organizationId } = req.orgContext;
    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: req.user.id, organizationId },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.notification.count({
        where: { userId: req.user.id, organizationId, isRead: false },
      }),
    ]);
    return res.json({ notifications, unreadCount });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/read', async (req, res, next) => {
  try {
    const { organizationId } = req.orgContext;
    const updated = await prisma.notification.updateMany({
      where: { id: req.params.id, userId: req.user.id, organizationId },
      data: { isRead: true },
    });
    if (updated.count === 0) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.get('/preferences', async (req, res, next) => {
  try {
    const { organizationId } = req.orgContext;
    const preference = await prisma.notificationPreference.findUnique({
      where: { userId_organizationId: { userId: req.user.id, organizationId } },
    });
    return res.json({ preference });
  } catch (err) {
    next(err);
  }
});

const prefSchema = z.object({
  docExpiry: z.boolean().optional(),
  truckExpiry: z.boolean().optional(),
  docVerification: z.boolean().optional(),
  lawUpdate: z.boolean().optional(),
  inAppEnabled: z.boolean().optional(),
  emailEnabled: z.boolean().optional(),
});

router.put('/preferences', async (req, res, next) => {
  try {
    const data = prefSchema.parse(req.body);
    const { organizationId } = req.orgContext;
    const preference = await prisma.notificationPreference.upsert({
      where: { userId_organizationId: { userId: req.user.id, organizationId } },
      update: data,
      create: {
        userId: req.user.id,
        organizationId,
        ...data,
      },
    });
    return res.json({ preference });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
