const { prisma } = require('../database/prisma');

/**
 * Checks ComplianceDocuments expiring within 30 days (or already expired)
 * and creates deduplicated Notification records using dedupeKey.
 */
async function runExpiryNotificationJob() {
  const now = new Date();
  const cutoff = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const dateBucket = now.toISOString().slice(0, 10);

  const expiringDocs = await prisma.complianceDocument.findMany({
    where: {
      expiryDate: { lte: cutoff },
    },
    include: {
      driver: { select: { id: true, name: true } },
      truck: { select: { id: true, unitNumber: true } },
    },
  });

  let createdCount = 0;

  for (const doc of expiringDocs) {
    const isTruck = doc.ownerType === 'TRUCK';
    const type = isTruck ? 'TRUCK_EXPIRY' : 'DOC_EXPIRY';
    const targetLabel = isTruck
      ? `Truck ${doc.truck?.unitNumber || doc.truckId}`
      : `Driver ${doc.driver?.name || doc.driverId}`;

    // Notify Compliance Managers & Carrier Admins in the org, plus the Driver if applicable
    const memberships = await prisma.membership.findMany({
      where: {
        organizationId: doc.organizationId,
        OR: [
          { role: { in: ['CARRIER_ADMIN', 'COMPLIANCE_MANAGER'] } },
          ...(doc.driverId ? [{ userId: doc.driverId }] : []),
        ],
      },
      select: { userId: true },
    });

    for (const m of memberships) {
      const dedupeKey = `${type}:${doc.id}:${m.userId}:${dateBucket}`;
      try {
        await prisma.notification.create({
          data: {
            userId: m.userId,
            organizationId: doc.organizationId,
            type,
            title: `${doc.docType} Expiring Soon`,
            message: `${targetLabel} has a ${doc.docType} document expiring on ${doc.expiryDate.toISOString().slice(0, 10)}.`,
            dedupeKey,
            actionUrl: `/compliance/documents/${doc.id}`,
          },
        });
        createdCount++;
      } catch (err) {
        // Ignore unique constraint violation on dedupeKey (P2002)
        if (err.code !== 'P2002') {
          console.error('[ExpiryJob] Failed to create notification:', err.message);
        }
      }
    }
  }

  return { checked: expiringDocs.length, created: createdCount };
}

module.exports = { runExpiryNotificationJob };
