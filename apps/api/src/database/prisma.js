const path = require('node:path');
const dotenv = require('dotenv');
const { PrismaClient } = require('../../generated/prisma/client.ts');
const { PrismaMariaDb } = require('@prisma/adapter-mariadb');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function createPoolConfig(databaseUrl) {
  if (!databaseUrl) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('DATABASE_URL is required in production.');
    }

    return {
      host: 'localhost',
      port: 3306,
      user: 'root',
      password: '',
      database: 'arcrm',
      connectionLimit: 5,
    };
  }

  let url;
  try {
    url = new URL(databaseUrl);
  } catch {
    throw new Error('DATABASE_URL must be a valid MariaDB/MySQL URL.');
  }

  if (url.protocol !== 'mysql:') {
    throw new Error(`Unsupported DATABASE_URL protocol "${url.protocol}". Expected "mysql:".`);
  }

  const database = url.pathname.replace(/^\//, '');
  if (!url.hostname || !url.username || !database) {
    throw new Error('DATABASE_URL must include host, user, and database.');
  }

  const options = {};
  const numericOptions = new Set([
    'connectionLimit',
    'connectTimeout',
    'acquireTimeout',
    'initializationTimeout',
    'idleTimeout',
  ]);

  url.searchParams.forEach((value, key) => {
    if (key === 'ssl') {
      options.ssl = value === 'true';
    } else if (key === 'sslaccept') {
      if (value !== 'strict') {
        throw new Error('Only sslaccept=strict is supported.');
      }
      options.ssl = true;
    } else if (numericOptions.has(key)) {
      options[key] = Number(value);
    } else {
      options[key] = value;
    }
  });

  return {
    ...options,
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database,
    connectionLimit: 5,
    ...Object.fromEntries(Object.entries(options).filter(([key]) => key === 'ssl' || numericOptions.has(key))),
  };
}

const poolConfig = createPoolConfig(process.env.DATABASE_URL);
const adapter = new PrismaMariaDb(poolConfig, { database: poolConfig.database });
const prisma = new PrismaClient({ adapter });

module.exports = { prisma };
