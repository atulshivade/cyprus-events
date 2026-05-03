const Event = require('../models/Event');
const { normalizeRaw, dedupe } = require('./normalizer');
const cyprusMail = require('./sources/cyprusMailScraper');
const visitCyprus = require('./sources/visitCyprusScraper');
const logger = require('../utils/logger');

const SOURCES = [cyprusMail, visitCyprus];

async function runSource(source) {
  const startedAt = Date.now();
  try {
    const raws = await source.scrape();
    const normalized = raws
      .map((r) => normalizeRaw(r, source.name))
      .filter(Boolean);
    return {
      source: source.name,
      raw: raws.length,
      normalized: normalized.length,
      events: normalized,
      ms: Date.now() - startedAt,
    };
  } catch (err) {
    logger.error(`Source ${source.name} threw: ${err.message}`);
    return { source: source.name, raw: 0, normalized: 0, events: [], ms: Date.now() - startedAt, error: err.message };
  }
}

async function persist(events) {
  if (!events.length) return { upserted: 0, modified: 0 };

  const ops = events.map((ev) => ({
    updateOne: {
      filter: { contentHash: ev.contentHash },
      update: { $set: ev, $setOnInsert: { scrapedAt: new Date() } },
      upsert: true,
    },
  }));

  const result = await Event.bulkWrite(ops, { ordered: false });
  return {
    upserted: result.upsertedCount || 0,
    modified: result.modifiedCount || 0,
    matched: result.matchedCount || 0,
  };
}

async function purgeExpired() {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 1);
  cutoff.setHours(0, 0, 0, 0);
  const res = await Event.deleteMany({
    $or: [
      { endDate: { $exists: true, $ne: null, $lt: cutoff } },
      { endDate: { $in: [null, undefined] }, startDate: { $lt: cutoff } },
    ],
  });
  return { deleted: res.deletedCount || 0 };
}

async function runAllScrapers() {
  const startedAt = Date.now();
  logger.info('Scraper run started');

  const perSource = await Promise.all(SOURCES.map(runSource));

  const allEvents = perSource.flatMap((r) => r.events);
  const unique = dedupe(allEvents);

  const persistResult = await persist(unique);
  const purgeResult = await purgeExpired();

  const summary = {
    startedAt: new Date(startedAt).toISOString(),
    finishedAt: new Date().toISOString(),
    durationMs: Date.now() - startedAt,
    sources: perSource.map(({ events, ...rest }) => rest),
    totalRaw: perSource.reduce((s, r) => s + r.raw, 0),
    totalNormalized: perSource.reduce((s, r) => s + r.normalized, 0),
    totalUnique: unique.length,
    persisted: persistResult,
    purged: purgeResult,
  };

  logger.info(
    `Scraper run done in ${summary.durationMs}ms — unique=${summary.totalUnique} ` +
      `upserted=${persistResult.upserted} modified=${persistResult.modified} purged=${purgeResult.deleted}`
  );

  return summary;
}

module.exports = {
  runAllScrapers,
  runSource,
  purgeExpired,
  SOURCES,
};
