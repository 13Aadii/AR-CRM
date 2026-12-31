require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { validateEnv } = require('./config/env');
validateEnv();
const app = require('./app');
const { logger } = require('./common/logger');
const { runExpiryNotificationJob } = require('./jobs/expiryNotifications.job');

const PORT = process.env.PORT || 4000;
const ENABLE_IN_PROCESS_JOBS = process.env.ENABLE_IN_PROCESS_JOBS !== 'false';

app.listen(PORT, () => {
  logger.info('AR-CRM API listening', { port: PORT, inProcessJobs: ENABLE_IN_PROCESS_JOBS });

  if (ENABLE_IN_PROCESS_JOBS) {
    // Run expiry notification check once on startup and then every 24 hours
    runExpiryNotificationJob().catch((err) =>
      logger.error('ExpiryJob initial run failed', { error: err.message })
    );
    setInterval(() => {
      runExpiryNotificationJob().catch((err) =>
        logger.error('ExpiryJob scheduled run failed', { error: err.message })
      );
    }, 24 * 60 * 60 * 1000);
  }
});
