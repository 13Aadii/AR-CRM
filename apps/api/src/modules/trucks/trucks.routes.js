const express = require('express');
const { z } = require('zod');
const { prisma } = require('../../database/prisma');
const { authenticate, requireOrgRole } = require('../../middleware/auth.middleware');
const { logAuditEvent } = require('../../common/audit.service');

const router = express.Router({ mergeParams: true });

router.use(authenticate);

router.get(
  '/',
  requireOrgRole(['CARRIER_ADMIN', 'COMPLIANCE_MANAGER']),
  async (req, res, next) => {
    try {
      const trucks = await prisma.truck.findMany({
        where: { organizationId: req.orgContext.organizationId },
        orderBy: { createdAt: 'desc' },
        include: {
          assignments: {
            where: { isActive: true },
            include: { driver: { select: { id: true, name: true, email: true } } },
          },
          complianceDocuments: {
            orderBy: { createdAt: 'desc' },
            select: { id: true, docType: true, expiryDate: true, status: true, notes: true },
          },
        },
      });
      return res.json({ trucks });
    } catch (err) {
      next(err);
    }
  }
);

const createTruckSchema = z.object({
  unitNumber: z.string().trim().min(1, 'Vehicle number is required.'),
  vin: z.string().trim().min(1).optional(),
  make: z.string().trim().min(1).optional(),
  model: z.string().trim().min(1).optional(),
  year: z.number().int().min(1950).max(2100).optional(),
  licensePlate: z.string().trim().min(1).optional(),
  pollutionExpiry: z.string().optional(),
  licenseExpiry: z.string().optional(),
  status: z.enum(['ACTIVE', 'MAINTENANCE', 'OUT_OF_SERVICE']).optional(),
});

router.post('/', requireOrgRole(['CARRIER_ADMIN', 'COMPLIANCE_MANAGER']), async (req, res, next) => {
  try {
    const data = createTruckSchema.parse(req.body);
    const vehicleNumber = data.unitNumber;
    const truck = await prisma.truck.create({
      data: {
        organizationId: req.orgContext.organizationId,
        unitNumber: vehicleNumber,
        vin: data.vin || `VIN-${vehicleNumber}-${Date.now().toString().slice(-4)}`,
        make: data.make || 'Commercial',
        model: data.model || 'Fleet',
        year: data.year || new Date().getFullYear(),
        licensePlate: data.licensePlate || vehicleNumber,
        status: data.status || 'ACTIVE',
      },
    });

    const docsToCreate = [];
    if (data.pollutionExpiry) {
      docsToCreate.push({
        organizationId: req.orgContext.organizationId,
        ownerType: 'TRUCK',
        truckId: truck.id,
        docType: 'INSPECTION',
        fileUrl: `vehicle-record://${truck.id}/pollution`,
        fileName: `${vehicleNumber}-pollution-certificate`,
        mimeType: 'application/pdf',
        fileSize: 0,
        status: 'PENDING',
        uploadedById: req.user.id,
        expiryDate: new Date(data.pollutionExpiry),
        notes: 'Vehicle Pollution',
      });
    }
    if (data.licenseExpiry) {
      docsToCreate.push({
        organizationId: req.orgContext.organizationId,
        ownerType: 'TRUCK',
        truckId: truck.id,
        docType: 'REGISTRATION',
        fileUrl: `vehicle-record://${truck.id}/license`,
        fileName: `${vehicleNumber}-important-license`,
        mimeType: 'application/pdf',
        fileSize: 0,
        status: 'PENDING',
        uploadedById: req.user.id,
        expiryDate: new Date(data.licenseExpiry),
        notes: 'Important License',
      });
    }
    if (docsToCreate.length > 0) {
      await prisma.complianceDocument.createMany({ data: docsToCreate });
    }

    await logAuditEvent({
      organizationId: req.orgContext.organizationId,
      actorId: req.user.id,
      actorRole: req.orgContext.role,
      action: 'TRUCK_CREATED',
      entityType: 'TRUCK',
      entityId: truck.id,
      metadata: { unitNumber: truck.unitNumber, vin: truck.vin },
      ipAddress: req.ip,
    });

    return res.status(201).json({ truck });
  } catch (err) {
    next(err);
  }
});

const updateTruckSchema = createTruckSchema.partial();

router.patch('/:truckId', requireOrgRole(['CARRIER_ADMIN']), async (req, res, next) => {
  try {
    const data = updateTruckSchema.parse(req.body);
    const existing = await prisma.truck.findFirst({
      where: { id: req.params.truckId, organizationId: req.orgContext.organizationId },
    });
    if (!existing) {
      return res.status(404).json({ error: 'Truck not found' });
    }

    const truck = await prisma.truck.update({
      where: { id: existing.id },
      data,
    });

    await logAuditEvent({
      organizationId: req.orgContext.organizationId,
      actorId: req.user.id,
      actorRole: req.orgContext.role,
      action: 'TRUCK_UPDATED',
      entityType: 'TRUCK',
      entityId: truck.id,
      metadata: data,
      ipAddress: req.ip,
    });

    return res.json({ truck });
  } catch (err) {
    next(err);
  }
});

const assignSchema = z.object({ driverId: z.string().min(1) });

router.post('/:truckId/assign', requireOrgRole(['CARRIER_ADMIN']), async (req, res, next) => {
  try {
    const { driverId } = assignSchema.parse(req.body);
    const { organizationId } = req.orgContext;

    const truck = await prisma.truck.findFirst({
      where: { id: req.params.truckId, organizationId },
    });
    if (!truck) {
      return res.status(404).json({ error: 'Truck not found' });
    }

    // Enforce tenant isolation: driver must have an active DRIVER membership in the SAME organization
    const driverMembership = await prisma.membership.findUnique({
      where: { userId_organizationId: { userId: driverId, organizationId } },
    });
    if (!driverMembership || driverMembership.role !== 'DRIVER') {
      return res.status(400).json({ error: 'Driver does not belong to this organization' });
    }

    const assignment = await prisma.$transaction(async (tx) => {
      await tx.truckAssignment.updateMany({
        where: { truckId: truck.id, isActive: true },
        data: { isActive: false, unassignedAt: new Date() },
      });

      return tx.truckAssignment.create({
        data: {
          truckId: truck.id,
          driverId,
          isActive: true,
        },
      });
    });

    await logAuditEvent({
      organizationId,
      actorId: req.user.id,
      actorRole: req.orgContext.role,
      action: 'TRUCK_ASSIGNED',
      entityType: 'TRUCK_ASSIGNMENT',
      entityId: assignment.id,
      metadata: { truckId: truck.id, driverId },
      ipAddress: req.ip,
    });

    return res.status(201).json({ assignment });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
