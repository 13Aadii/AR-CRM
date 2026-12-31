const express = require('express');
const { z } = require('zod');
const { prisma } = require('../../database/prisma');
const { authenticate, requireOrgRole } = require('../../middleware/auth.middleware');
const crypto = require('crypto');
const { logAuditEvent } = require('../../common/audit.service');
const {
  savePrivateDocument,
  readPrivateDocument,
  getSignedDownloadUrl,
  deletePrivateDocument,
} = require('../../common/storage.service');
const { STORAGE_PROVIDER } = require('../../config/env');

const router = express.Router({ mergeParams: true });

router.use(authenticate);

const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const uploadDocSchema = z.object({
  ownerType: z.enum(['DRIVER', 'TRUCK']).default('DRIVER'),
  driverId: z.string().optional().nullable(),
  truckId: z.string().optional().nullable(),
  docType: z.enum(['CDL', 'MEDICAL_CARD', 'INSURANCE', 'REGISTRATION', 'INSPECTION', 'OTHER']),
  title: z.string().trim().min(1).max(120).optional(),
  fileName: z.string().min(1),
  mimeType: z.enum(['application/pdf', 'image/jpeg', 'image/png']),
  fileBase64: z.string().min(1),
  expiryDate: z.string().datetime().optional().nullable(),
  notes: z.string().optional().nullable(),
});

router.post(
  '/documents/upload',
  requireOrgRole(['CARRIER_ADMIN', 'COMPLIANCE_MANAGER', 'DRIVER']),
  async (req, res, next) => {
    try {
      const data = uploadDocSchema.parse(req.body);
      const { organizationId, role } = req.orgContext;
      const targetDriverId = data.ownerType === 'DRIVER' ? data.driverId || req.user.id : null;

      if (data.ownerType === 'DRIVER' && role === 'DRIVER' && targetDriverId !== req.user.id) {
        return res.status(403).json({ error: 'Drivers can only upload their own documents' });
      }
      if (data.ownerType === 'TRUCK' && role === 'DRIVER') {
        return res.status(403).json({ error: 'Drivers cannot upload truck documents' });
      }

      const rawBase64 = data.fileBase64.includes(',') ? data.fileBase64.split(',')[1] : data.fileBase64;
      const buffer = Buffer.from(rawBase64, 'base64');

      let stored;
      try {
        stored = await savePrivateDocument({
          organizationId,
          ownerId: targetDriverId || data.truckId || req.user.id,
          fileName: data.fileName,
          mimeType: data.mimeType,
          buffer,
        });
      } catch (scanErr) {
        await logAuditEvent({
          organizationId,
          actorId: req.user.id,
          actorRole: role,
          action: 'DOCUMENT_SCAN_FAILED',
          entityType: 'COMPLIANCE_DOCUMENT',
          metadata: { docType: data.docType, reason: scanErr.message },
          ipAddress: req.ip,
        });
        return res.status(scanErr.statusCode || 400).json({ error: scanErr.message });
      }

      let document;
      try {
        document = await prisma.complianceDocument.create({
          data: {
            organizationId,
            ownerType: data.ownerType,
            driverId: targetDriverId,
            truckId: data.ownerType === 'TRUCK' ? data.truckId : null,
            docType: data.docType,
            fileUrl: stored.storageKey,
            fileName: stored.safeName,
            mimeType: data.mimeType,
            fileSize: stored.size,
            sha256: stored.sha256,
            storageProvider: stored.storageProvider,
            scanStatus: stored.scanStatus,
            uploadedById: req.user.id,
            expiryDate: data.expiryDate ? new Date(data.expiryDate) : null,
            notes: data.title ? `${data.title}${data.notes ? ` — ${data.notes}` : ''}` : data.notes || null,
          },
        });
      } catch (dbErr) {
        await deletePrivateDocument(stored.storageKey).catch(() => {});
        throw dbErr;
      }

      await logAuditEvent({
        organizationId,
        actorId: req.user.id,
        actorRole: role,
        action: 'DOCUMENT_UPLOADED',
        entityType: 'COMPLIANCE_DOCUMENT',
        entityId: document.id,
        metadata: { docType: data.docType, fileName: stored.safeName, size: stored.size, sha256: stored.sha256 },
        ipAddress: req.ip,
      });

      // Notify Compliance Managers when a Driver uploads a document
      if (role === 'DRIVER') {
        const managers = await prisma.membership.findMany({
          where: { organizationId, role: 'COMPLIANCE_MANAGER' },
          select: { userId: true },
        });
        if (managers.length > 0) {
          await prisma.notification.createMany({
            skipDuplicates: true,
            data: managers.map((m) => ({
              organizationId,
              userId: m.userId,
              type: 'DOC_VERIFICATION_NEEDED',
              title: 'New Driver Document Uploaded',
              message: `${req.user.name || req.user.email} uploaded a ${data.docType} document for review.`,
              dedupeKey: `doc-upload-${document.id}-${m.userId}`,
            })),
          });
        }
      }

      return res.status(201).json({ document });
    } catch (err) {
      if (err.statusCode === 400) {
        return res.status(400).json({ error: err.message });
      }
      next(err);
    }
  }
);

router.get(
  '/documents/:docId/download',
  requireOrgRole(['CARRIER_ADMIN', 'COMPLIANCE_MANAGER', 'DRIVER']),
  async (req, res, next) => {
    try {
      const { organizationId, role } = req.orgContext;
      const doc = await prisma.complianceDocument.findFirst({
        where: { id: req.params.docId, organizationId },
      });
      if (!doc) {
        return res.status(404).json({ error: 'Document not found' });
      }
      if (role === 'DRIVER' && doc.driverId !== req.user.id) {
        await logAuditEvent({
          organizationId,
          actorId: req.user.id,
          actorRole: role,
          action: 'DOCUMENT_ACCESS_DENIED',
          entityType: 'COMPLIANCE_DOCUMENT',
          entityId: doc.id,
          ipAddress: req.ip,
        });
        return res.status(403).json({ error: 'Forbidden: Drivers can only download their own documents' });
      }

      if (STORAGE_PROVIDER === 's3') {
        const signedUrl = await getSignedDownloadUrl(doc.fileUrl, doc.fileName);
        await logAuditEvent({
          organizationId,
          actorId: req.user.id,
          actorRole: role,
          action: 'DOCUMENT_DOWNLOADED',
          entityType: 'COMPLIANCE_DOCUMENT',
          entityId: doc.id,
          ipAddress: req.ip,
        });
        return res.json({ url: signedUrl, expiresIn: 60 });
      }

      let fileBuffer;
      try {
        fileBuffer = await readPrivateDocument(doc.fileUrl);
      } catch (readErr) {
        if (readErr.statusCode === 403) {
          return res.status(403).json({ error: readErr.message });
        }
        return res.status(404).json({ error: 'Stored document file not found' });
      }

      if (doc.sha256) {
        const actualHash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
        if (actualHash !== doc.sha256) {
          await logAuditEvent({
            organizationId,
            actorId: req.user.id,
            actorRole: role,
            action: 'DOCUMENT_INTEGRITY_FAILED',
            entityType: 'COMPLIANCE_DOCUMENT',
            entityId: doc.id,
            ipAddress: req.ip,
          });
          return res.status(500).json({ error: 'Document integrity verification failed' });
        }
      }

      await logAuditEvent({
        organizationId,
        actorId: req.user.id,
        actorRole: role,
        action: 'DOCUMENT_DOWNLOADED',
        entityType: 'COMPLIANCE_DOCUMENT',
        entityId: doc.id,
        ipAddress: req.ip,
      });

      res.setHeader('Content-Type', doc.mimeType || 'application/octet-stream');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('Content-Disposition', `attachment; filename="${doc.fileName}"`);
      return res.send(fileBuffer);
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/documents/:docId',
  requireOrgRole(['CARRIER_ADMIN', 'COMPLIANCE_MANAGER']),
  async (req, res, next) => {
    try {
      const { organizationId, role } = req.orgContext;
      const doc = await prisma.complianceDocument.findFirst({
        where: { id: req.params.docId, organizationId },
      });
      if (!doc) {
        return res.status(404).json({ error: 'Document not found' });
      }

      await deletePrivateDocument(doc.fileUrl);
      await prisma.complianceDocument.delete({ where: { id: doc.id } });

      await logAuditEvent({
        organizationId,
        actorId: req.user.id,
        actorRole: role,
        action: 'DOCUMENT_DELETED',
        entityType: 'COMPLIANCE_DOCUMENT',
        entityId: doc.id,
        ipAddress: req.ip,
      });

      return res.json({ deleted: true });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/documents',
  requireOrgRole(['CARRIER_ADMIN', 'COMPLIANCE_MANAGER', 'DRIVER']),
  async (req, res, next) => {
    try {
      const { organizationId, role } = req.orgContext;
      const where = { organizationId };

      // Drivers can only view their own documents; Carrier Admins only see Compliance-approved (VERIFIED) documents
      if (role === 'DRIVER') {
        where.driverId = req.user.id;
      } else if (role === 'CARRIER_ADMIN') {
        where.status = 'VERIFIED';
      } else if (req.query.status) {
        where.status = String(req.query.status);
      }

      const documents = await prisma.complianceDocument.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
          driver: { select: { id: true, name: true, email: true } },
          truck: { select: { id: true, unitNumber: true, vin: true } },
          verifiedBy: { select: { id: true, name: true } },
        },
      });
      return res.json({ documents });
    } catch (err) {
      next(err);
    }
  }
);

const createDocSchema = z.object({
  ownerType: z.enum(['DRIVER', 'TRUCK']),
  driverId: z.string().optional().nullable(),
  truckId: z.string().optional().nullable(),
  docType: z.enum(['CDL', 'MEDICAL_CARD', 'INSURANCE', 'REGISTRATION', 'INSPECTION', 'OTHER']),
  fileUrl: z.string().min(1),
  fileName: z.string().min(1),
  mimeType: z.enum(['application/pdf', 'image/jpeg', 'image/png']),
  fileSize: z.number().int().positive().max(MAX_FILE_SIZE_BYTES),
  expiryDate: z.string().datetime().optional().nullable(),
  notes: z.string().optional().nullable(),
});

router.post(
  '/documents',
  requireOrgRole(['CARRIER_ADMIN', 'COMPLIANCE_MANAGER', 'DRIVER']),
  async (req, res, next) => {
    try {
      const data = createDocSchema.parse(req.body);
      const { organizationId, role } = req.orgContext;

      if (!ALLOWED_MIME_TYPES.includes(data.mimeType)) {
        return res.status(400).json({ error: 'Unsupported file type' });
      }

      // Enforce single-owner rule
      if (data.ownerType === 'DRIVER') {
        if (!data.driverId || data.truckId) {
          return res.status(400).json({ error: 'DRIVER document requires driverId and no truckId' });
        }
        if (role === 'DRIVER' && data.driverId !== req.user.id) {
          return res.status(403).json({ error: 'Drivers can only upload their own documents' });
        }
        const member = await prisma.membership.findUnique({
          where: { userId_organizationId: { userId: data.driverId, organizationId } },
        });
        if (!member) {
          return res.status(400).json({ error: 'Driver does not belong to this organization' });
        }
      } else {
        if (role === 'DRIVER') {
          return res.status(403).json({ error: 'Drivers cannot upload truck documents' });
        }
        if (!data.truckId || data.driverId) {
          return res.status(400).json({ error: 'TRUCK document requires truckId and no driverId' });
        }
        const truck = await prisma.truck.findFirst({
          where: { id: data.truckId, organizationId },
        });
        if (!truck) {
          return res.status(400).json({ error: 'Truck does not belong to this organization' });
        }
      }

      const document = await prisma.complianceDocument.create({
        data: {
          organizationId,
          ownerType: data.ownerType,
          driverId: data.ownerType === 'DRIVER' ? data.driverId : null,
          truckId: data.ownerType === 'TRUCK' ? data.truckId : null,
          docType: data.docType,
          fileUrl: data.fileUrl,
          fileName: data.fileName,
          mimeType: data.mimeType,
          fileSize: data.fileSize,
          expiryDate: data.expiryDate ? new Date(data.expiryDate) : null,
          notes: data.notes || null,
        },
      });

      await logAuditEvent({
        organizationId,
        actorId: req.user.id,
        actorRole: role,
        action: 'DOCUMENT_UPLOADED',
        entityType: 'COMPLIANCE_DOCUMENT',
        entityId: document.id,
        metadata: { ownerType: data.ownerType, docType: data.docType },
        ipAddress: req.ip,
      });

      return res.status(201).json({ document });
    } catch (err) {
      next(err);
    }
  }
);

const verifySchema = z.object({
  status: z.enum(['VERIFIED', 'REJECTED']),
  notes: z.string().optional().nullable(),
  expiryDate: z.string().optional().nullable(),
});

router.patch(
  '/documents/:docId/verify',
  requireOrgRole(['CARRIER_ADMIN', 'COMPLIANCE_MANAGER']),
  async (req, res, next) => {
    try {
      const { status, notes, expiryDate } = verifySchema.parse(req.body);
      const { organizationId, role } = req.orgContext;

      const existing = await prisma.complianceDocument.findFirst({
        where: { id: req.params.docId, organizationId },
      });
      if (!existing) {
        return res.status(404).json({ error: 'Document not found' });
      }

      if (status === 'VERIFIED' && !expiryDate && !existing.expiryDate) {
        return res.status(400).json({ error: 'Expiration date is required before accepting a document.' });
      }

      const document = await prisma.complianceDocument.update({
        where: { id: existing.id },
        data: {
          status,
          notes: notes ?? existing.notes,
          expiryDate: expiryDate ? new Date(expiryDate) : existing.expiryDate,
          verifiedById: req.user.id,
          verifiedAt: new Date(),
        },
      });

      await logAuditEvent({
        organizationId,
        actorId: req.user.id,
        actorRole: role,
        action: status === 'VERIFIED' ? 'DOCUMENT_VERIFIED' : 'DOCUMENT_REJECTED',
        entityType: 'COMPLIANCE_DOCUMENT',
        entityId: document.id,
        metadata: { status },
        ipAddress: req.ip,
      });

      return res.json({ document });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/expiring',
  requireOrgRole(['CARRIER_ADMIN', 'COMPLIANCE_MANAGER']),
  async (req, res, next) => {
    try {
      const days = Math.min(Math.max(parseInt(req.query.days || '30', 10) || 30, 1), 365);
      const cutoff = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

      const documents = await prisma.complianceDocument.findMany({
        where: {
          organizationId: req.orgContext.organizationId,
          expiryDate: { lte: cutoff },
        },
        orderBy: { expiryDate: 'asc' },
        include: {
          driver: { select: { id: true, name: true, email: true } },
          truck: { select: { id: true, unitNumber: true, vin: true } },
        },
      });

      return res.json({ documents });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/laws',
  requireOrgRole(['CARRIER_ADMIN', 'COMPLIANCE_MANAGER', 'DRIVER']),
  async (req, res, next) => {
    try {
      const laws = await prisma.lawUpdate.findMany({
        where: {
          OR: [{ organizationId: null }, { organizationId: req.orgContext.organizationId }],
        },
        orderBy: { effectiveDate: 'desc' },
        include: {
          acknowledgements: {
            where: { userId: req.user.id },
            select: { acknowledgedAt: true },
          },
        },
      });
      return res.json({ laws });
    } catch (err) {
      next(err);
    }
  }
);

const createLawSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  effectiveDate: z.string().datetime(),
});

router.post(
  '/laws',
  requireOrgRole(['CARRIER_ADMIN', 'COMPLIANCE_MANAGER']),
  async (req, res, next) => {
    try {
      const data = createLawSchema.parse(req.body);
      const law = await prisma.lawUpdate.create({
        data: {
          organizationId: req.orgContext.organizationId,
          title: data.title,
          description: data.description,
          effectiveDate: new Date(data.effectiveDate),
        },
      });

      await logAuditEvent({
        organizationId: req.orgContext.organizationId,
        actorId: req.user.id,
        actorRole: req.orgContext.role,
        action: 'LAW_UPDATE_CREATED',
        entityType: 'LAW_UPDATE',
        entityId: law.id,
        metadata: { title: law.title },
        ipAddress: req.ip,
      });

      return res.status(201).json({ law });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/laws/:lawId/acknowledge',
  requireOrgRole(['CARRIER_ADMIN', 'COMPLIANCE_MANAGER', 'DRIVER']),
  async (req, res, next) => {
    try {
      const law = await prisma.lawUpdate.findFirst({
        where: {
          id: req.params.lawId,
          OR: [{ organizationId: null }, { organizationId: req.orgContext.organizationId }],
        },
      });
      if (!law) {
        return res.status(404).json({ error: 'Law update not found' });
      }

      const acknowledgement = await prisma.lawAcknowledgement.upsert({
        where: {
          lawUpdateId_userId: { lawUpdateId: law.id, userId: req.user.id },
        },
        update: {},
        create: {
          lawUpdateId: law.id,
          userId: req.user.id,
        },
      });

      return res.status(201).json({ acknowledgement });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
