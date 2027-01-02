
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../generated/prisma/client.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isStaging = process.env.APP_ENV === 'staging';

const envFile = isStaging
  ? '../.env.staging'
  : '../.env';

dotenv.config({
  path: path.resolve(__dirname, envFile),
});

function validateEnv() {
  const emailRaw = process.env.SUPER_ADMIN_EMAIL?.trim();
  const password = process.env.SUPER_ADMIN_PASSWORD;

  if (!emailRaw || !password) {
    throw new Error(
      'Missing required environment variables: SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD.'
    );
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(emailRaw)) {
    throw new Error('Invalid SUPER_ADMIN_EMAIL format.');
  }

  if (Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error(
      'SUPER_ADMIN_PASSWORD exceeds bcrypt maximum input length of 72 bytes.'
    );
  }

  const strongPassword =
    password.length >= 12 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password);

  if (!strongPassword) {
    throw new Error(
      'SUPER_ADMIN_PASSWORD must be at least 12 characters and include uppercase, lowercase, number, and special character.'
    );
  }

  if (!process.env.DATABASE_URL) {
    throw new Error('Missing DATABASE_URL.');
  }

  let dbUrl;

  try {
    dbUrl = new URL(process.env.DATABASE_URL);
  } catch {
    throw new Error('Invalid DATABASE_URL format.');
  }

  if (dbUrl.protocol !== 'mysql:') {
    throw new Error(
      `Unsupported DATABASE_URL protocol "${dbUrl.protocol}". Expected "mysql:".`
    );
  }

  const host = dbUrl.hostname.toLowerCase();
  const port = Number(dbUrl.port || 3306);
  const database = dbUrl.pathname.replace(/^\//, '');
  const user = decodeURIComponent(dbUrl.username);
  const dbPassword = decodeURIComponent(dbUrl.password);

  if (!host || !user || !dbPassword || !database) {
    throw new Error(
      'DATABASE_URL must include host, user, password, and database.'
    );
  }

  if (isStaging) {
    if (
      host !== 'gateway01.ap-southeast-1.prod.aws.tidbcloud.com' ||
      port !== 4000 ||
      database !== 'ar_crm_staging' ||
      dbUrl.searchParams.get('sslaccept') !== 'strict'
    ) {
      throw new Error(
        'Staging database validation failed. Refusing to seed.'
      );
    }
  } else {
    if (
      !['127.0.0.1', 'localhost'].includes(host) ||
      port !== 3308 ||
      database !== 'ar_crm'
    ) {
      throw new Error(
        'Local database validation failed. Refusing to seed.'
      );
    }
  }

  return {
    email: emailRaw.toLowerCase(),
    password,
    poolConfig: {
      host,
      port,
      user,
      password: dbPassword,
      database,
      connectionLimit: 5,
      ...(isStaging ? { ssl: true } : {}),
    },
  };
}

async function main() {
  let prisma = null;

  try {
    const { email, password, poolConfig } = validateEnv();

    const adapter = new PrismaMariaDb(poolConfig, {
      database: poolConfig.database,
    });

    prisma = new PrismaClient({ adapter });

    const superAdmins = await prisma.user.findMany({
      where: { isSuperAdmin: true },
      select: {
        id: true,
        email: true,
      },
    });

    // Case D: More than one Super Admin exists.
    if (superAdmins.length > 1) {
      throw new Error(
        `Security integrity error: ${superAdmins.length} Super Admin accounts exist. Manual audit required.`
      );
    }

    // Case B: A Super Admin already exists.
    if (superAdmins.length === 1) {
      const existingEmail = superAdmins[0].email;

      console.log(`Existing Super Admin: ${existingEmail}`);
      console.log(`Configured SUPER_ADMIN_EMAIL: ${email}`);

      if (existingEmail !== email) {
        console.log(
          'Configured email differs from existing Super Admin. Existing account will not be replaced or modified.'
        );
      } else {
        console.log('Super Admin already exists. No changes made.');
      }

      return;
    }

    // Case C: The configured email belongs to an ordinary user.
    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        isSuperAdmin: true,
      },
    });

    if (existingUser && !existingUser.isSuperAdmin) {
      throw new Error(
        `Cannot bootstrap Super Admin: ${email} already belongs to an ordinary user.`
      );
    }

    // Case A: No Super Admin exists. Create exactly one.
    const passwordHash = await bcrypt.hash(password, 12);

    const created = await prisma.user.create({
      data: {
        name: 'Super Admin',
        email,
        passwordHash,
        isSuperAdmin: true,
        isActive: true,
        emailVerified: true,
      },
      select: {
        id: true,
        email: true,
      },
    });

    console.log(
      `Bootstrapped Super Admin: ${created.email} (id: ${created.id})`
    );
  } catch (err) {
    if (err.code === 'P2002') {
      const target = String(err.meta?.target || '');

      if (
        target.includes('superAdminGuard') ||
        target.includes('uniq_single_super_admin')
      ) {
        throw new Error(
          'Unique constraint violation: a Super Admin account already exists.'
        );
      }

      if (
        target.includes('email') ||
        target.includes('User_email_key')
      ) {
        throw new Error(
          'Unique constraint violation: an account with this email already exists.'
        );
      }

      throw new Error(
        'Unique constraint violation during Super Admin bootstrap.'
      );
    }

    throw err;
  } finally {
    if (prisma) {
      await prisma.$disconnect();
    }
  }
}

main().catch((err) => {
  console.error('[SuperAdmin Bootstrap Error]', err.message);
  process.exit(1);
});
