require('dotenv').config();
const connectDB = require('../config/db');
const { runAllScrapers } = require('../scrapers/scraperManager');
const mongoose = require('mongoose');
const logger = require('../utils/logger');

(async () => {
  try {
    await connectDB();
    const summary = await runAllScrapers();
    logger.info('Run summary:', JSON.stringify(summary, null, 2));
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    logger.error('Scrape script failed', err);
    process.exit(1);
  }
})();
