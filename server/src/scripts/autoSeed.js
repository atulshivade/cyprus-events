const Event = require('../models/Event');
const { normalizeRaw } = require('../scrapers/normalizer');
const SEED = require('./seedData');
const logger = require('../utils/logger');

async function autoSeed({ force = false } = {}) {
  const existing = await Event.countDocuments({});
  if (existing > 0 && !force) {
    logger.info(`Auto-seed skipped — ${existing} events already in DB`);
    return { upserted: 0, modified: 0, matched: 0, skipped: true };
  }

  const normalized = SEED.map((raw) => normalizeRaw(raw, 'Seed Data')).filter(Boolean);
  if (!normalized.length) {
    logger.warn('Auto-seed produced no events');
    return { upserted: 0, modified: 0, matched: 0 };
  }

  const ops = normalized.map((ev) => ({
    updateOne: {
      filter: { contentHash: ev.contentHash },
      update: { $set: ev, $setOnInsert: { scrapedAt: new Date() } },
      upsert: true,
    },
  }));

  const result = await Event.bulkWrite(ops, { ordered: false });
  const summary = {
    upserted: result.upsertedCount || 0,
    modified: result.modifiedCount || 0,
    matched: result.matchedCount || 0,
  };
  logger.info(
    `Auto-seed loaded ${normalized.length} events — upserted=${summary.upserted} modified=${summary.modified}`
  );
  return summary;
}

module.exports = { autoSeed };
