require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const connectDB = require('./config/db');
const eventRoutes = require('./routes/eventRoutes');
const scraperRoutes = require('./routes/scraperRoutes');
const { startScheduler } = require('./scheduler/cronJobs');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const { autoSeed } = require('./scripts/autoSeed');
const logger = require('./utils/logger');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || '*',
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.use(
  '/api',
  rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'cyprus-happenings-api',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/events', eventRoutes);
app.use('/api/scrapers', scraperRoutes);

app.use(notFound);
app.use(errorHandler);

(async () => {
  try {
    await connectDB();

    if (process.env.AUTO_SEED !== 'false') {
      await autoSeed();
    }

    if (process.env.ENABLE_SCHEDULER === 'true') {
      startScheduler();
    }

    app.listen(PORT, () => {
      logger.info(`Cyprus Happenings API listening on port ${PORT}`);
    });
  } catch (err) {
    logger.error('Fatal startup error', err);
    process.exit(1);
  }
})();

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection', reason);
});
