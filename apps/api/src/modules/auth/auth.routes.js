const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const { prisma } = require('../../database/prisma');
const { authenticate } = require('../../middleware/auth.middleware');
const { logAuditEvent } = require('../../common/audit.service');
const { sendOtpEmail } = require('../../common/mail.service');
const { JWT_ACCESS_SECRET: ACCESS_SECRET } = require('../../config/env');

const router = express.Router();

const ACCESS_TTL = '15m';
const REFRESH_TTL_DAYS = 7;

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts, please try again later.' },
});

function hashToken(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}


function setAuthCookies(res, accessToken, refreshToken) {
    const isProd = process.env.NODE_ENV === 'production';

    const cookieOptions = {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? 'none' : 'lax',
    };

    res.cookie('accessToken', accessToken, {
        ...cookieOptions,
        maxAge: 15 * 60 * 1000,
    });

    res.cookie('refreshToken', refreshToken, {
        ...cookieOptions,
        path: '/api/auth',
        maxAge: REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
    });
}


const loginSchema = z.object({
  email: z.string({ required_error: 'Email is required.' }).email('Please enter a valid email address.'),
  password: z.string({ required_error: 'Password is required.' }).min(1, 'Password is required.'),
  captchaToken: z
    .string({ required_error: 'Please complete the security verification.' })
    .min(1, 'Please complete the security verification.'),
});

const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .max(128, 'Password must be at most 128 characters long.')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter.')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter.')
  .regex(/[0-9]/, 'Password must include at least one number.')
  .regex(/[^A-Za-z0-9]/, 'Password must include at least one symbol (e.g. !@#$%^&*).');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(100),
  email: z.string().trim().email('Please enter a valid email address.'),
  password: strongPasswordSchema,
  userType: z.enum(['CARRIER_ADMIN', 'COMPLIANCE_MANAGER', 'DRIVER']).default('CARRIER_ADMIN'),
  agencyName: z.string().trim().min(2, 'Agency name must be at least 2 characters.').max(120).optional(),
  agencyCode: z.string().trim().min(4, 'Carrier Agency Code is required.').max(40).optional(),
  extraAgencyCodes: z.array(z.string().trim().min(4).max(40)).optional(),
  acceptedTerms: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the Terms & Conditions.' }),
  }),
  acknowledgedPrivacy: z.literal(true, {
    errorMap: () => ({ message: 'You must acknowledge the Privacy Policy.' }),
  }),
  marketingConsent: z.boolean().optional().default(false),
  captchaToken: z
    .string({ required_error: 'Please complete the security verification.' })
    .min(1, 'Please complete the security verification.'),
});

const verifyOtpSchema = z.object({
  email: z.string().trim().email(),
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits'),
});

const resendOtpSchema = z.object({
  email: z.string().trim().email(),
});

function generateJoinCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(7);
  let code = '';
  for (let i = 0; i < 7; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return code;
}

function generateOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

// --- Cloudflare Turnstile & Login Attempt Tracking ---
const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
const failedLoginAttempts = new Map(); // email -> { count, lockedUntil }

async function verifyTurnstileToken(token, remoteIp) {
  const secret =
    process.env.TURNSTILE_SECRET_KEY ||
    (process.env.NODE_ENV !== 'production' ? '1x0000000000000000000000000000000AA' : '');

  if (!secret || !token) {
    return false;
  }

  try {
    const body = new URLSearchParams({
      secret,
      response: token,
    });
    if (remoteIp) {
      body.append('remoteip', remoteIp);
    }

    const res = await fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    const data = await res.json();
    return Boolean(data?.success);
  } catch {
    return false;
  }
}

const lastOtpSentAt = new Map();

async function issueAndSendOtp(user) {
  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.$transaction([
    prisma.emailOtp.deleteMany({ where: { userId: user.id } }),
    prisma.emailOtp.create({
      data: {
        userId: user.id,
        otpHash: hashToken(otp),
        expiresAt,
      },
    }),
  ]);

  try {
    await sendOtpEmail({ to: user.email, name: user.name, otp });
    lastOtpSentAt.set(user.id, Date.now());
    return { emailSent: true };
  } catch (err) {
    return { emailSent: false, deliveryErrorCode: err?.code || 'SMTP_ERROR' };
  }
}

router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const parsed = registerSchema.parse(req.body);
    if (!(await verifyTurnstileToken(parsed.captchaToken, req.ip))) {
      return res.status(400).json({ error: 'Security verification failed. Please try again.' });
    }
    const email = parsed.email.toLowerCase();

    if (parsed.userType === 'CARRIER_ADMIN' && !parsed.agencyName) {
      return res.status(400).json({ error: 'Carrier Agency Name is required.' });
    }
    if (
      (parsed.userType === 'DRIVER' || parsed.userType === 'COMPLIANCE_MANAGER') &&
      !parsed.agencyCode
    ) {
      return res.status(400).json({ error: 'Carrier Agency Code is required.' });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing && existing.emailVerified) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(parsed.password, 12);

    const user = await prisma.$transaction(async (tx) => {
      let targetUser;
      if (existing) {
        targetUser = await tx.user.update({
          where: { id: existing.id },
          data: { name: parsed.name, passwordHash },
        });
      } else {
        targetUser = await tx.user.create({
          data: {
            name: parsed.name,
            email,
            passwordHash,
            emailVerified: false,
            isActive: true,
          },
        });

        if (parsed.userType === 'CARRIER_ADMIN' && parsed.agencyName) {
          const baseSlug = parsed.agencyName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '') || 'agency';
          const slug = `${baseSlug}-${crypto.randomBytes(3).toString('hex')}`;
          const joinCode = generateJoinCode();
          const org = await tx.organization.create({
            data: { name: parsed.agencyName, slug, joinCode },
          });
          await tx.membership.create({
            data: {
              userId: targetUser.id,
              organizationId: org.id,
              role: 'CARRIER_ADMIN',
            },
          });
        } else if (
          (parsed.userType === 'DRIVER' || parsed.userType === 'COMPLIANCE_MANAGER') &&
          parsed.agencyCode
        ) {
          const allCodes = [
            parsed.agencyCode,
            ...(parsed.extraAgencyCodes || []),
          ]
            .map((c) => c.trim().toUpperCase())
            .filter((c, idx, arr) => c && arr.indexOf(c) === idx);

          for (const code of allCodes) {
            const org = await tx.organization.findUnique({
              where: { joinCode: code },
            });
            if (!org || !org.isActive) {
              const err = new Error(`Invalid or inactive Carrier Agency Code: ${code}`);
              err.statusCode = 400;
              throw err;
            }
            await tx.membership.create({
              data: {
                userId: targetUser.id,
                organizationId: org.id,
                role: parsed.userType,
              },
            });
          }
        }
      }

      const consentRows = [
        {
          userId: targetUser.id,
          policyType: 'TERMS',
          policyVersion: '1.0',
          accepted: true,
          source: 'REGISTER',
          ipAddress: req.ip || null,
        },
        {
          userId: targetUser.id,
          policyType: 'PRIVACY',
          policyVersion: '1.0',
          accepted: true,
          source: 'REGISTER',
          ipAddress: req.ip || null,
        },
      ];
      if (parsed.marketingConsent) {
        consentRows.push({
          userId: targetUser.id,
          policyType: 'MARKETING',
          policyVersion: '1.0',
          accepted: true,
          source: 'REGISTER',
          ipAddress: req.ip || null,
        });
      }
      await tx.consentRecord.createMany({ data: consentRows });

      return targetUser;
    });

    const otpResult = await issueAndSendOtp(user);

    await logAuditEvent({
      actorId: user.id,
      actorRole: 'USER',
      action: 'USER_CREATED',
      entityType: 'USER',
      entityId: user.id,
      metadata: { email, userType: parsed.userType, emailSent: otpResult.emailSent },
      ipAddress: req.ip,
    });

    return res.status(201).json({
      accountCreated: true,
      emailSent: otpResult.emailSent,
      verificationPending: true,
      canRetryEmail: true,
      cooldownSeconds: otpResult.emailSent ? 60 : 0,
      retryAfterSeconds: otpResult.emailSent ? 60 : 0,
      email,
      message: otpResult.emailSent
        ? 'Verification OTP sent to your email.'
        : 'Account created, but we could not deliver the verification email. Please retry sending the code.',
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Invalid registration data.' });
    }
    next(err);
  }
});

router.post('/verify-otp', authLimiter, async (req, res, next) => {
  try {
    const { email, otp } = verifyOtpSchema.parse(req.body);
    const normalizedEmail = email.toLowerCase();

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user) {
      return res.status(404).json({ error: 'Account not found.' });
    }
    if (user.emailVerified) {
      return res.json({ message: 'Email is already verified.' });
    }

    const record = await prisma.emailOtp.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });

    if (!record) {
      return res.status(400).json({ error: 'No verification code found. Please request a new one.' });
    }
    if (record.expiresAt < new Date()) {
      await prisma.emailOtp.deleteMany({ where: { userId: user.id } });
      return res.status(400).json({ error: 'Verification code expired. Please request a new one.' });
    }
    if (record.attempts >= 5) {
      await prisma.emailOtp.deleteMany({ where: { userId: user.id } });
      return res.status(429).json({ error: 'Too many invalid attempts. Please request a new code.' });
    }

    if (record.otpHash !== hashToken(otp)) {
      await prisma.emailOtp.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      return res.status(400).json({ error: 'Invalid verification code.' });
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { emailVerified: true },
      }),
      prisma.emailOtp.deleteMany({ where: { userId: user.id } }),
    ]);

    return res.json({ message: 'Email verified successfully. You can now log in.' });
  } catch (err) {
    next(err);
  }
});

router.post('/resend-otp', authLimiter, async (req, res, next) => {
  try {
    const { email } = resendOtpSchema.parse(req.body);
    const normalizedEmail = email.toLowerCase();

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user) {
      return res.status(404).json({ error: 'Account not found.' });
    }
    if (user.emailVerified) {
      return res.status(400).json({ error: 'Email is already verified.' });
    }

    const lastSent = lastOtpSentAt.get(user.id);
    if (lastSent) {
      const elapsedMs = Date.now() - lastSent;
      const remainingSec = Math.ceil((60000 - elapsedMs) / 1000);
      if (remainingSec > 0) {
        return res.status(429).json({
          error: `Please wait ${remainingSec}s before requesting another verification code.`,
          retryAfterSeconds: remainingSec,
        });
      }
    }

    const otpResult = await issueAndSendOtp(user);
    if (!otpResult.emailSent) {
      return res.status(503).json({
        emailSent: false,
        verificationPending: true,
        canRetryEmail: true,
        retryAfterSeconds: 0,
        error: 'We could not deliver the verification email right now. Please try again.',
      });
    }
    return res.json({
      emailSent: true,
      cooldownSeconds: 60,
      retryAfterSeconds: 60,
      message: 'A new verification code has been sent to your email.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const { email, password, captchaToken } = loginSchema.parse(req.body);
    const normalizedEmail = email.toLowerCase();

    const attemptRecord = failedLoginAttempts.get(normalizedEmail);
    if (attemptRecord && attemptRecord.lockedUntil && attemptRecord.lockedUntil > Date.now()) {
      const minutesLeft = Math.ceil((attemptRecord.lockedUntil - Date.now()) / 60000);
      return res.status(429).json({
        error: `Too many failed login attempts. Account is temporarily locked for ${minutesLeft} minute${minutesLeft === 1 ? '' : 's'}.`,
        remainingAttempts: 0,
        locked: true,
      });
    }

    if (!(await verifyTurnstileToken(captchaToken, req.ip))) {
      return res.status(400).json({ error: 'Security verification failed. Please try again.' });
    }

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

    if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) {
      const prevCount = attemptRecord && (!attemptRecord.lockedUntil || attemptRecord.lockedUntil <= Date.now())
        ? attemptRecord.count
        : 0;
      const newCount = prevCount + 1;
      const remainingAttempts = Math.max(0, MAX_LOGIN_ATTEMPTS - newCount);

      if (remainingAttempts === 0) {
        failedLoginAttempts.set(normalizedEmail, {
          count: newCount,
          lockedUntil: Date.now() + LOCKOUT_DURATION_MS,
        });
      } else {
        failedLoginAttempts.set(normalizedEmail, {
          count: newCount,
          lockedUntil: null,
        });
      }

      await logAuditEvent({
        actorId: user?.id || null,
        actorRole: 'USER',
        action: 'LOGIN_FAILED',
        entityType: 'USER',
        entityId: user?.id || null,
        metadata: { email: normalizedEmail, attempt: newCount, remainingAttempts },
        ipAddress: req.ip,
      });

      if (remainingAttempts === 0) {
        return res.status(429).json({
          error: 'Too many failed login attempts (5/5). Your login is temporarily locked for 15 minutes.',
          remainingAttempts: 0,
          locked: true,
        });
      }

      return res.status(401).json({
        error: `Invalid email or password. ${remainingAttempts} attempt${remainingAttempts === 1 ? '' : 's'} remaining before temporary lockout.`,
        remainingAttempts,
      });
    }

    failedLoginAttempts.delete(normalizedEmail);

    if (!user.emailVerified && !user.isSuperAdmin) {
      return res.status(403).json({
        error: 'Please verify your email with the OTP sent to your inbox before logging in.',
      });
    }

    const accessToken = jwt.sign({ sub: user.id }, ACCESS_SECRET, { expiresIn: ACCESS_TTL });
    const rawRefresh = crypto.randomBytes(48).toString('hex');
    const expiresAt = new Date(Date.now() + REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000);

    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(rawRefresh),
        expiresAt,
        deviceInfo: req.headers['user-agent'] || null,
        ipAddress: req.ip,
      },
    });

    await logAuditEvent({
      actorId: user.id,
      actorRole: user.isSuperAdmin ? 'SUPER_ADMIN' : 'USER',
      action: 'LOGIN_SUCCESS',
      entityType: 'USER',
      entityId: user.id,
      ipAddress: req.ip,
    });

    setAuthCookies(res, accessToken, rawRefresh);
    return res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        isSuperAdmin: user.isSuperAdmin,
      },
    });
  } catch (err) {
    next(err);
  }
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
});

const resetPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits'),
  newPassword: strongPasswordSchema,
});

router.post('/forgot-password', authLimiter, async (req, res, next) => {
  try {
    const { email } = forgotPasswordSchema.parse(req.body);
    const normalized = email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: normalized } });

    if (user && user.isActive) {
      await issueAndSendOtp(user);
      await logAuditEvent({
        actorId: user.id,
        actorRole: user.isSuperAdmin ? 'SUPER_ADMIN' : 'USER',
        action: 'PASSWORD_RESET',
        entityType: 'USER',
        entityId: user.id,
        metadata: { stage: 'OTP_SENT' },
        ipAddress: req.ip,
      });
    }

    return res.json({
      message: 'If an account with that email exists, a 6-digit OTP has been sent.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', authLimiter, async (req, res, next) => {
  try {
    const { email, otp, newPassword } = resetPasswordSchema.parse(req.body);
    const normalized = email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: normalized } });

    if (!user || !user.isActive) {
      return res.status(400).json({ error: 'Invalid or expired OTP.' });
    }

    const record = await prisma.emailOtp.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });

    if (!record || record.expiresAt < new Date() || record.otpHash !== hashToken(otp)) {
      return res.status(400).json({ error: 'Invalid or expired OTP.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { passwordHash },
      }),
      prisma.emailOtp.deleteMany({ where: { userId: user.id } }),
    ]);

    await logAuditEvent({
      actorId: user.id,
      actorRole: user.isSuperAdmin ? 'SUPER_ADMIN' : 'USER',
      action: 'PASSWORD_RESET',
      entityType: 'USER',
      entityId: user.id,
      metadata: { stage: 'COMPLETED' },
      ipAddress: req.ip,
    });

    return res.json({ message: 'Password reset successful. You can now sign in.' });
  } catch (err) {
    next(err);
  }
});

const updateProfileOtpSchema = z.object({
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits'),
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100).optional(),
  newPassword: strongPasswordSchema.optional(),
});

router.post('/request-update-otp', authenticate, authLimiter, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user || !user.isActive) {
      return res.status(404).json({ error: 'User not found.' });
    }
    await issueAndSendOtp(user);
    return res.json({ message: `A 6-digit verification OTP has been sent to ${user.email}.` });
  } catch (err) {
    next(err);
  }
});

router.post('/verify-and-update-profile', authenticate, authLimiter, async (req, res, next) => {
  try {
    const { otp, name, newPassword } = updateProfileOtpSchema.parse(req.body);
    if (!name && !newPassword) {
      return res.status(400).json({ error: 'Provide a new name or new password to update.' });
    }

    const record = await prisma.emailOtp.findFirst({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });

    if (!record || record.expiresAt < new Date() || record.otpHash !== hashToken(otp)) {
      return res.status(400).json({ error: 'Invalid or expired OTP.' });
    }

    const data = {};
    if (name) data.name = name;
    if (newPassword) data.passwordHash = await bcrypt.hash(newPassword, 12);

    const [updatedUser] = await prisma.$transaction([
      prisma.user.update({
        where: { id: req.user.id },
        data,
        select: { id: true, name: true, email: true, isSuperAdmin: true },
      }),
      prisma.emailOtp.deleteMany({ where: { userId: req.user.id } }),
    ]);

    await logAuditEvent({
      actorId: req.user.id,
      actorRole: req.user.isSuperAdmin ? 'SUPER_ADMIN' : 'USER',
      action: newPassword ? 'PASSWORD_CHANGED' : 'USER_UPDATED',
      entityType: 'USER',
      entityId: req.user.id,
      ipAddress: req.ip,
    });

    return res.json({ user: updatedUser, message: 'Account updated successfully.' });
  } catch (err) {
    next(err);
  }
});

router.get('/consents', authenticate, async (req, res, next) => {
  try {
    const consents = await prisma.consentRecord.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ consents });
  } catch (err) {
    next(err);
  }
});

router.patch('/consents/marketing', authenticate, async (req, res, next) => {
  try {
    const { accepted } = z.object({ accepted: z.boolean() }).parse(req.body);
    const record = await prisma.consentRecord.create({
      data: {
        userId: req.user.id,
        policyType: 'MARKETING',
        policyVersion: '1.0',
        accepted,
        source: 'SETTINGS',
        ipAddress: req.ip || null,
        withdrawnAt: accepted ? null : new Date(),
      },
    });
    return res.json({ consent: record });
  } catch (err) {
    next(err);
  }
});

router.post('/refresh', authLimiter, async (req, res, next) => {
  try {
    const rawRefresh = req.cookies?.refreshToken;
    if (!rawRefresh) {
      return res.status(401).json({ error: 'Refresh token required' });
    }

    const tokenHash = hashToken(rawRefresh);
    const existing = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!existing) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    // Reuse detection: if token was already revoked, revoke all user sessions
    if (existing.revokedAt) {
      await prisma.refreshToken.updateMany({
        where: { userId: existing.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await logAuditEvent({
        actorId: existing.userId,
        actorRole: existing.user.isSuperAdmin ? 'SUPER_ADMIN' : 'USER',
        action: 'REFRESH_TOKEN_REUSE_DETECTED',
        entityType: 'REFRESH_TOKEN',
        entityId: existing.id,
        ipAddress: req.ip,
      });
      return res.status(401).json({ error: 'Session compromised; please log in again' });
    }

    if (existing.expiresAt < new Date() || !existing.user.isActive) {
      return res.status(401).json({ error: 'Refresh token expired or account inactive' });
    }

    // Rotate refresh token
    const newRawRefresh = crypto.randomBytes(48).toString('hex');
    const newExpiresAt = new Date(Date.now() + REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000);

    await prisma.$transaction([
      prisma.refreshToken.update({
        where: { id: existing.id },
        data: { revokedAt: new Date() },
      }),
      prisma.refreshToken.create({
        data: {
          userId: existing.userId,
          tokenHash: hashToken(newRawRefresh),
          expiresAt: newExpiresAt,
          deviceInfo: req.headers['user-agent'] || null,
          ipAddress: req.ip,
        },
      }),
    ]);

    const accessToken = jwt.sign({ sub: existing.userId }, ACCESS_SECRET, { expiresIn: ACCESS_TTL });
    setAuthCookies(res, accessToken, newRawRefresh);
    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', authenticate, async (req, res, next) => {
  try {
    const rawRefresh = req.cookies?.refreshToken;
    if (rawRefresh) {
      await prisma.refreshToken.updateMany({
        where: { tokenHash: hashToken(rawRefresh), revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    await logAuditEvent({
      actorId: req.user.id,
      actorRole: req.user.isSuperAdmin ? 'SUPER_ADMIN' : 'USER',
      action: 'LOGOUT',
      entityType: 'USER',
      entityId: req.user.id,
      ipAddress: req.ip,
    });

    res.clearCookie('accessToken');
    res.clearCookie('refreshToken', { path: '/api/auth' });
    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const memberships = await prisma.membership.findMany({
      where: { userId: req.user.id },
      include: {
        organization: { select: { id: true, name: true, slug: true, joinCode: true, isActive: true } },
      },
    });
    const safeMemberships = memberships.map((m) => ({
      ...m,
      organization:
        m.role === 'CARRIER_ADMIN'
          ? m.organization
          : { ...m.organization, joinCode: undefined },
    }));
    return res.json({ user: req.user, memberships: safeMemberships });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
