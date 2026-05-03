const express = require('express');
const { runAllScrapers } = require('../scrapers/scraperManager');
const logger = require('../utils/logger');

const router = express.Router();

router.post('/run', async (req, res, next) => {
  try {
    logger.info('Manual scraper run triggered via API');
    const result = await runAllScrapers();
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
