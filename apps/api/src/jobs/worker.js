require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const { validateEnv } = require('../config/env');
const { logger } = require('../common/logger');
const { runExpiryNotificationJob } = require('./expiryNotifications.job');

validateEnv();

async function run() {
  logger.info('Starting expiry notification worker');
  try {
    await runExpiryNotificationJob();
    logger.info('Expiry notification worker completed successfully');
    process.exit(0);
  } catch (err) {
    logger.error('Expiry notification worker failed', {
      error: err.message,
      stack: err.stack,
    });
    process.exit(1);
  }
}

run();
