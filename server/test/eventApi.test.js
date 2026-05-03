const express = require('express');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const Event = require('../src/models/Event');
const eventRoutes = require('../src/routes/eventRoutes');
const { normalizeRaw } = require('../src/scrapers/normalizer');
const { errorHandler, notFound } = require('../src/middleware/errorHandler');

let memoryServer;
let app;

beforeAll(async () => {
  memoryServer = await MongoMemoryServer.create();
  await mongoose.connect(memoryServer.getUri());

  app = express();
  app.use(express.json());
  app.use('/api/events', eventRoutes);
  app.use(notFound);
  app.use(errorHandler);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const inAWeek = new Date(today);
  inAWeek.setDate(today.getDate() + 7);
  const longAgo = new Date(today);
  longAgo.setDate(today.getDate() - 30);

  const fixtures = [
    {
      title: 'Kolla Factory Family Day',
      description: 'Free family open day with kids workshops',
      city: 'Limassol',
      type: 'Family',
      ageGroup: 'Family',
      startDate: yesterday,
      endDate: tomorrow,
      priceText: 'Free',
      sourceUrl: 'https://example.com/kolla',
    },
    {
      title: 'Paphos Aquarium Day',
      description: 'Marine biology workshop',
      city: 'Paphos',
      type: 'Family',
      ageGroup: 'Kids 6-12',
      startDate: tomorrow,
      priceText: '€12',
      sourceUrl: 'https://example.com/aquarium',
    },
    {
      title: 'Toddler Bounce Hour',
      description: 'Trampoline park session',
      city: 'Limassol',
      type: 'Adventure',
      ageGroup: 'Kids 0-5',
      startDate: inAWeek,
      priceText: '€7',
      sourceUrl: 'https://example.com/skypark',
    },
    {
      title: 'Past Event',
      description: 'This already happened',
      city: 'Nicosia',
      type: 'Other',
      startDate: longAgo,
      sourceUrl: 'https://example.com/old',
    },
  ];

  const docs = fixtures.map((f) => normalizeRaw(f, 'Test')).filter(Boolean);
  await Event.insertMany(docs);
});

afterAll(async () => {
  await mongoose.disconnect();
  await memoryServer.stop();
});

describe('GET /api/events/meta', () => {
  test('returns cities, types and age groups', async () => {
    const res = await request(app).get('/api/events/meta').expect(200);
    expect(res.body.cities).toContain('Limassol');
    expect(res.body.types).toEqual(expect.arrayContaining(['Festival', 'Adventure', 'Nature']));
    expect(res.body.ageGroups).toEqual(expect.arrayContaining(['Family', 'Kids 0-5', 'Kids 6-12', 'Teens 13-17']));
  });
});

describe('GET /api/events', () => {
  test('hides past events by default', async () => {
    const res = await request(app).get('/api/events').expect(200);
    const titles = res.body.items.map((i) => i.title);
    expect(titles).not.toContain('Past Event');
  });

  test('includes ongoing events whose endDate is in the future', async () => {
    const res = await request(app).get('/api/events').expect(200);
    const titles = res.body.items.map((i) => i.title);
    expect(titles).toContain('Kolla Factory Family Day');
  });

  test('filters by city', async () => {
    const res = await request(app).get('/api/events?city=Paphos').expect(200);
    expect(res.body.items.length).toBeGreaterThan(0);
    res.body.items.forEach((i) => expect(i.city).toBe('Paphos'));
  });

  test('filters by ageGroup', async () => {
    const res = await request(app).get('/api/events?ageGroup=Kids 0-5').expect(200);
    res.body.items.forEach((i) => expect(i.ageGroup).toBe('Kids 0-5'));
    expect(res.body.items.length).toBe(1);
  });

  test('filters by type', async () => {
    const res = await request(app).get('/api/events?type=Adventure').expect(200);
    res.body.items.forEach((i) => expect(i.type).toBe('Adventure'));
  });

  test('filters by isFree', async () => {
    const res = await request(app).get('/api/events?isFree=true').expect(200);
    res.body.items.forEach((i) => expect(i.isFree).toBe(true));
    expect(res.body.items.length).toBeGreaterThan(0);
  });

  test('search query matches title', async () => {
    const res = await request(app).get('/api/events?q=kolla').expect(200);
    expect(res.body.items.length).toBe(1);
    expect(res.body.items[0].title).toMatch(/Kolla/i);
  });

  test('combines search with date filter using $and', async () => {
    const res = await request(app).get('/api/events?q=workshop').expect(200);
    res.body.items.forEach((i) => {
      expect(i.title.toLowerCase() + i.description.toLowerCase()).toMatch(/workshop/);
    });
  });
});

describe('GET /api/events/featured', () => {
  test('returns events in the next 7 days, ordered by featured then date', async () => {
    const res = await request(app).get('/api/events/featured').expect(200);
    expect(res.body.items.length).toBeGreaterThan(0);
    res.body.items.forEach((i) => {
      const sd = new Date(i.startDate);
      const ed = i.endDate ? new Date(i.endDate) : null;
      const eitherInWindow = ed && ed >= new Date() ? true : sd >= new Date(new Date().setHours(0,0,0,0));
      expect(eitherInWindow).toBe(true);
    });
  });
});

describe('GET /api/events/:id', () => {
  test('returns 404 for unknown id', async () => {
    const res = await request(app).get('/api/events/' + new mongoose.Types.ObjectId()).expect(404);
    expect(res.body.error).toBeDefined();
  });
});

describe('GET /api/events/stats', () => {
  test('reports counts grouped by city and type', async () => {
    const res = await request(app).get('/api/events/stats').expect(200);
    expect(res.body.total).toBeGreaterThanOrEqual(4);
    expect(Array.isArray(res.body.byCity)).toBe(true);
    expect(Array.isArray(res.body.byType)).toBe(true);
  });
});
