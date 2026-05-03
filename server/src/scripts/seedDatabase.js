require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { autoSeed } = require('./autoSeed');
const logger = require('../utils/logger');

(async () => {
  try {
    await connectDB();
    const result = await autoSeed({ force: true });
    logger.info(`Seed complete — upserted=${result.upserted} modified=${result.modified}`);
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    logger.error('Seed failed', err);
    process.exit(1);
  }
})();
