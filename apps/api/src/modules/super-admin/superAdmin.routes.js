const express = require('express');
const PDFDocument = require('pdfkit');
const { z } = require('zod');
const { prisma } = require('../../database/prisma');
const { authenticate, requireSuperAdmin } = require('../../middleware/auth.middleware');
const { logAuditEvent } = require('../../common/audit.service');

const router = express.Router();

router.use(authenticate, requireSuperAdmin);

router.get('/agencies', async (_req, res, next) => {
  try {
    const agencies = await prisma.organization.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        memberships: {
          include: {
            user: {
              select: { id: true, name: true, email: true, isActive: true, emailVerified: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: {
            memberships: true,
            trucks: true,
            complianceDocuments: true,
          },
        },
      },
    });
    return res.json({ agencies });
  } catch (err) {
    next(err);
  }
});

router.get('/growth-stats', async (_req, res, next) => {
  try {
    const now = Date.now();
    const periods = [
      { key: 'last1Month', label: 'Past 1 Month', days: 30 },
      { key: 'last3Months', label: 'Past 3 Months', days: 90 },
      { key: 'last1Year', label: 'Past 1 Year', days: 365 },
    ];

    const stats = {};
    for (const p of periods) {
      const since = new Date(now - p.days * 24 * 60 * 60 * 1000);
      const [newUsers, newMemberships, newAgencies, newTrucks, newDocs] = await Promise.all([
        prisma.user.count({ where: { createdAt: { gte: since } } }),
        prisma.membership.count({ where: { createdAt: { gte: since } } }),
        prisma.organization.count({ where: { createdAt: { gte: since } } }),
        prisma.truck.count({ where: { createdAt: { gte: since } } }),
        prisma.complianceDocument.count({ where: { createdAt: { gte: since } } }),
      ]);
      stats[p.key] = {
        label: p.label,
        days: p.days,
        newUsers,
        newMemberships,
        newAgencies,
        newTrucks,
        newDocs,
      };
    }

    return res.json({ stats });
  } catch (err) {
    next(err);
  }
});

const statusSchema = z.object({ isActive: z.boolean() });

router.patch('/agencies/:id/status', async (req, res, next) => {
  try {
    const { isActive } = statusSchema.parse(req.body);
    const agency = await prisma.organization.update({
      where: { id: req.params.id },
      data: { isActive },
    });

    await logAuditEvent({
      organizationId: agency.id,
      actorId: req.user.id,
      actorRole: 'SUPER_ADMIN',
      action: 'ORGANIZATION_STATUS_CHANGED',
      entityType: 'ORGANIZATION',
      entityId: agency.id,
      metadata: { isActive },
      ipAddress: req.ip,
    });

    return res.json({ agency });
  } catch (err) {
    next(err);
  }
});

router.get('/logs', async (req, res, next) => {
  try {
    const days = Math.min(Math.max(parseInt(req.query.days || '7', 10) || 7, 1), 90);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const where = { createdAt: { gte: since } };
    if (req.query.organizationId) where.organizationId = String(req.query.organizationId);
    if (req.query.action) where.action = String(req.query.action);

    const logs = await prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: {
        actor: { select: { id: true, name: true, email: true } },
        organization: { select: { id: true, name: true, slug: true } },
      },
    });

    return res.json({ logs });
  } catch (err) {
    next(err);
  }
});

router.get('/growth-report', async (req, res, next) => {
  try {
    const days = Math.min(Math.max(parseInt(req.query.days || '7', 10) || 7, 1), 365);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const [totalAgencies, newAgencies, totalUsers, newUsers, totalTrucks, newTrucks, newDocs] =
      await Promise.all([
        prisma.organization.count(),
        prisma.organization.count({ where: { createdAt: { gte: since } } }),
        prisma.user.count(),
        prisma.user.count({ where: { createdAt: { gte: since } } }),
        prisma.truck.count(),
        prisma.truck.count({ where: { createdAt: { gte: since } } }),
        prisma.complianceDocument.count({ where: { createdAt: { gte: since } } }),
      ]);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="ar-crm-growth-report-${days}d.pdf"`
    );

    const doc = new PDFDocument({ margin: 50 });
    doc.pipe(res);

    doc.fontSize(20).text('AR-CRM Platform Growth Report', { align: 'center' });
    doc.moveDown(0.5);
    doc
      .fontSize(11)
      .fillColor('#555555')
      .text(`Period: Last ${days} day(s) (since ${since.toISOString().slice(0, 10)})`, {
        align: 'center',
      });
    doc.moveDown(1.5).fillColor('#000000');

    doc.fontSize(14).text('Platform Summary');
    doc.moveDown(0.5);
    doc.fontSize(12);
    doc.text(`• Carrier Agencies: ${totalAgencies} total (+${newAgencies} new)`);
    doc.text(`• Users: ${totalUsers} total (+${newUsers} new)`);
    doc.text(`• Trucks: ${totalTrucks} total (+${newTrucks} new)`);
    doc.text(`• Compliance Documents Uploaded (period): ${newDocs}`);

    doc.moveDown(2);
    doc.fontSize(10).fillColor('#777777').text(`Generated at ${new Date().toISOString()}`);
    doc.end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
