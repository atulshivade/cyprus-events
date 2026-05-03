const cron = require('node-cron');
const { runAllScrapers, purgeExpired } = require('../scrapers/scraperManager');
const logger = require('../utils/logger');

function startScheduler() {
  const expr = process.env.SCRAPER_CRON || '0 2 * * *';

  if (!cron.validate(expr)) {
    logger.error(`Invalid cron expression: ${expr}. Scheduler not started.`);
    return;
  }

  cron.schedule(
    expr,
    async () => {
      logger.info(`Scheduled scrape triggered (${expr})`);
      try {
        await runAllScrapers();
      } catch (err) {
        logger.error('Scheduled scrape failed', err.message);
      }
    },
    { timezone: 'Asia/Nicosia' }
  );

  cron.schedule(
    '15 3 * * *',
    async () => {
      try {
        const r = await purgeExpired();
        logger.info(`Daily purge: removed ${r.deleted} expired events`);
      } catch (err) {
        logger.error('Daily purge failed', err.message);
      }
    },
    { timezone: 'Asia/Nicosia' }
  );

  logger.info(`Scheduler started — scraping cron "${expr}" (Asia/Nicosia)`);
}

module.exports = { startScheduler };
