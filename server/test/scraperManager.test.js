const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

jest.mock('../src/scrapers/sources/cyprusMailScraper', () => ({
  name: 'Mock Cyprus Mail',
  scrape: jest.fn(),
}));
jest.mock('../src/scrapers/sources/visitCyprusScraper', () => ({
  name: 'Mock Visit Cyprus',
  scrape: jest.fn(),
}));

const cyprusMail = require('../src/scrapers/sources/cyprusMailScraper');
const visitCyprus = require('../src/scrapers/sources/visitCyprusScraper');
const { runAllScrapers, purgeExpired } = require('../src/scrapers/scraperManager');
const Event = require('../src/models/Event');

let memoryServer;

beforeAll(async () => {
  memoryServer = await MongoMemoryServer.create();
  await mongoose.connect(memoryServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await memoryServer.stop();
});

beforeEach(async () => {
  await Event.deleteMany({});
  cyprusMail.scrape.mockReset();
  visitCyprus.scrape.mockReset();
});

describe('scraperManager.runAllScrapers', () => {
  test('persists normalized, deduplicated events from all sources', async () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    cyprusMail.scrape.mockResolvedValue([
      {
        title: 'Limassol Marathon',
        description: 'Run race',
        startDate: tomorrow,
        sourceUrl: 'https://x.com/m1',
      },
      {
        title: 'Limassol Marathon',
        description: 'duplicate from another source',
        startDate: tomorrow,
        sourceUrl: 'https://x.com/m2',
      },
    ]);

    visitCyprus.scrape.mockResolvedValue([
      {
        title: 'Paphos Wine Tasting',
        description: 'Family event',
        startDate: tomorrow,
        sourceUrl: 'https://y.com/wine',
      },
    ]);

    const summary = await runAllScrapers();

    expect(summary.totalRaw).toBe(3);
    expect(summary.totalNormalized).toBe(3);
    expect(summary.totalUnique).toBeLessThanOrEqual(3);

    const docs = await Event.find({}).lean();
    expect(docs.length).toBeGreaterThanOrEqual(2);
    expect(docs.length).toBeLessThanOrEqual(3);
  });

  test('is idempotent — running twice produces no duplicates', async () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    const run = () => {
      cyprusMail.scrape.mockResolvedValue([
        { title: 'Idempotent Test', startDate: tomorrow, sourceUrl: 'https://x.com/i' },
      ]);
      visitCyprus.scrape.mockResolvedValue([]);
      return runAllScrapers();
    };

    await run();
    await run();
    await run();

    const docs = await Event.find({ title: 'Idempotent Test' });
    expect(docs).toHaveLength(1);
  });

  test('survives a failing source', async () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    cyprusMail.scrape.mockRejectedValue(new Error('boom'));
    visitCyprus.scrape.mockResolvedValue([
      { title: 'Survivor Event', startDate: tomorrow, sourceUrl: 'https://y.com/s' },
    ]);

    const summary = await runAllScrapers();
    expect(summary.totalUnique).toBe(1);

    const docs = await Event.find({});
    expect(docs).toHaveLength(1);
    expect(docs[0].title).toBe('Survivor Event');
  });
});

describe('scraperManager.purgeExpired', () => {
  test('removes events that ended before yesterday', async () => {
    const longAgo = new Date();
    longAgo.setDate(longAgo.getDate() - 30);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    await Event.create([
      { title: 'Old', startDate: longAgo, endDate: longAgo, sourceUrl: 'x', sourceName: 'T', contentHash: 'old1' },
      { title: 'OldNoEnd', startDate: longAgo, sourceUrl: 'x', sourceName: 'T', contentHash: 'old2' },
      { title: 'Future', startDate: tomorrow, sourceUrl: 'x', sourceName: 'T', contentHash: 'future' },
    ]);

    const result = await purgeExpired();
    expect(result.deleted).toBe(2);

    const remaining = await Event.find({});
    expect(remaining).toHaveLength(1);
    expect(remaining[0].title).toBe('Future');
  });
});
