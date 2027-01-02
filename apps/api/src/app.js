const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const authRoutes = require('./modules/auth/auth.routes');
const superAdminRoutes = require('./modules/super-admin/superAdmin.routes');
const trucksRoutes = require('./modules/trucks/trucks.routes');
const agencyRoutes = require('./modules/agency/agency.routes');
const complianceRoutes = require('./modules/compliance/compliance.routes');
const driverRoutes = require('./modules/driver/driver.routes');
const notificationsRoutes = require('./modules/notifications/notifications.routes');
const { errorHandler } = require('./middleware/error.middleware');
const { z } = require('zod');
const { sendContactEmail } = require('./common/mail.service');
const { prisma } = require('./database/prisma');

const app = express();
app.set('trust proxy', 1);

app.use(helmet());
const VERCEL_PREVIEW_RE = /^https:\/\/ar-crm(-staging)?-[a-z0-9-]+-aditya-raj20\.vercel\.app$/;

function isAllowedOrigin(origin) {
  if (!origin) return true;
  const configured = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  if (configured.includes(origin)) return true;
  if (VERCEL_PREVIEW_RE.test(origin)) return true;
  return false;
}

const corsOptions = {
  origin(origin, callback) {
    if (isAllowedOrigin(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-organization-id'],
};

app.use(cors(corsOptions));
app.use(express.json({ limit: '15mb' }));
app.use(cookieParser());

app.get('/', (_req, res) => res.json({ service: 'ar-crm-api', status: 'ok' }));
app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.get('/health/ready', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    return res.status(200).json({
      status: 'ok',
      checks: {
        database: 'connected',
      },
    });
  } catch (error) {
    console.error('Database readiness check failed:', error.message);

    return res.status(503).json({
      status: 'error',
      checks: {
        database: 'unavailable',
      },
    });
  }
});
const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  topic: z.string().trim().min(2).max(100),
  message: z.string().trim().min(5).max(3000),
});

app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'private, no-store');
  next();
});

app.post('/api/contact', async (req, res, next) => {
  try {
    const data = contactSchema.parse(req.body);
    await sendContactEmail(data);
    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

const cookieConsentSchema = z.object({
  sessionId: z.string().trim().min(4).max(120),
  policyVersion: z.string().trim().min(1).max(20).default('1.0'),
  categories: z.object({
    necessary: z.literal(true),
    preferences: z.boolean(),
    analytics: z.boolean(),
    marketing: z.boolean(),
  }),
});

app.post('/api/cookie-consent', async (req, res, next) => {
  try {
    const data = cookieConsentSchema.parse(req.body);
    const anyOptional = data.categories.preferences || data.categories.analytics || data.categories.marketing;
    const record = await prisma.consentRecord.create({
      data: {
        userId: data.sessionId,
        policyType: `COOKIE:${JSON.stringify(data.categories)}`,
        policyVersion: data.policyVersion,
        accepted: anyOptional,
        source: 'COOKIE_BANNER',
        ipAddress: req.ip || null,
      },
    });
    return res.status(201).json({ ok: true, id: record.id });
  } catch (err) {
    next(err);
  }
});
app.use('/api/auth', authRoutes);
app.use('/api/super-admin', superAdminRoutes);
app.use('/api/orgs/:orgId/trucks', trucksRoutes);
app.use('/api/orgs/:orgId/compliance', complianceRoutes);
app.use('/api/orgs/:orgId/driver', driverRoutes);
app.use('/api/orgs/:orgId/notifications', notificationsRoutes);
app.use('/api/orgs/:orgId', agencyRoutes);

app.use(errorHandler);

module.exports = app;
