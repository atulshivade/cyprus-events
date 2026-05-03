const {
  normalizeRaw,
  normalizeCity,
  inferType,
  inferAgeGroup,
  normalizePrice,
  parseDate,
  makeContentHash,
  dedupe,
  cleanText,
} = require('../src/scrapers/normalizer');

describe('normalizer.cleanText', () => {
  test('collapses whitespace and trims', () => {
    expect(cleanText('  hello   world  \n\n  ')).toBe('hello world');
  });
  test('handles empty / nullish', () => {
    expect(cleanText(null)).toBe('');
    expect(cleanText(undefined)).toBe('');
    expect(cleanText('')).toBe('');
  });
});

describe('normalizer.normalizeCity', () => {
  test.each([
    ['Limassol Wine Festival, Limassol', 'Limassol'],
    ['Concert in Lefkosia', 'Nicosia'],
    ['Boat tour around Pafos', 'Paphos'],
    ['Λάρνακα marathon', 'Larnaca'],
    ['Ayia Napa beach party', 'Ayia Napa'],
    ['Ammochostos memorial', 'Famagusta'],
    ['', 'Other'],
    ['Random text', 'Other'],
  ])('%s -> %s', (input, expected) => {
    expect(normalizeCity(input)).toBe(expected);
  });
});

describe('normalizer.inferType', () => {
  test.each([
    ['Cyprus Wine Festival', 'Festival'],
    ['Symphony orchestra concert', 'Music'],
    ['Marathon and 10k race', 'Sport'],
    ['Open-air theatre night', 'Cultural'],
    ['Food and wine tasting', 'Food'],
    ['Zipline adventure park', 'Adventure'],
    ['Visit the zoo and aquarium', 'Nature'],
    ['Family kids playground', 'Family'],
    ['Workshop for beginners', 'Workshop'],
    ['Random text with no clue', 'Other'],
  ])('%s -> %s', (input, expected) => {
    expect(inferType(input)).toBe(expected);
  });
});

describe('normalizer.inferAgeGroup', () => {
  test.each([
    ['Toddler bounce hour', 'Kids 0-5'],
    ['Family bike day for kids', 'Kids 6-12'],
    ['Teen kayak adventure', 'Teens 13-17'],
    ['Adults only rave 18+', '18+'],
    ['Family friendly day', 'Family'],
    ['Generic event description', 'All Ages'],
    ['', 'All Ages'],
  ])('%s -> %s', (input, expected) => {
    expect(inferAgeGroup(input)).toBe(expected);
  });
});

describe('normalizer.normalizePrice', () => {
  test('detects free entry in English and Greek', () => {
    expect(normalizePrice('Free entry')).toEqual({ isFree: true, priceText: 'Free' });
    expect(normalizePrice('δωρεάν')).toEqual({ isFree: true, priceText: 'Free' });
    expect(normalizePrice('No charge')).toEqual({ isFree: true, priceText: 'Free' });
  });

  test('extracts EUR amounts', () => {
    expect(normalizePrice('€25')).toEqual({ isFree: false, priceText: '€25' });
    expect(normalizePrice('Tickets from EUR 12.50')).toEqual({ isFree: false, priceText: '€12.50' });
    expect(normalizePrice('€16,50')).toEqual({ isFree: false, priceText: '€16.50' });
  });

  test('falls back to bare number', () => {
    expect(normalizePrice('20 per person')).toEqual({ isFree: false, priceText: '€20' });
  });

  test('handles empty/null', () => {
    expect(normalizePrice('')).toEqual({ isFree: false, priceText: '' });
    expect(normalizePrice(null)).toEqual({ isFree: false, priceText: '' });
  });
});

describe('normalizer.parseDate', () => {
  test('parses ISO datetime', () => {
    const d = parseDate('2026-05-02T11:00:00.000Z');
    expect(d).toBeInstanceOf(Date);
    expect(d.getUTCFullYear()).toBe(2026);
  });

  test('parses dd/mm/yyyy', () => {
    const d = parseDate('02/05/2026');
    expect(d.getDate()).toBe(2);
    expect(d.getMonth()).toBe(4);
    expect(d.getFullYear()).toBe(2026);
  });

  test('parses 2-digit year', () => {
    const d = parseDate('02/05/26');
    expect(d.getFullYear()).toBe(2026);
  });

  test('parses "2 May 2026"', () => {
    const d = parseDate('2 May 2026');
    expect(d.getDate()).toBe(2);
    expect(d.getMonth()).toBe(4);
  });

  test('parses "May 2, 2026"', () => {
    const d = parseDate('May 2, 2026');
    expect(d.getDate()).toBe(2);
    expect(d.getMonth()).toBe(4);
  });

  test('returns null for garbage', () => {
    expect(parseDate('not a date')).toBeNull();
    expect(parseDate('')).toBeNull();
    expect(parseDate(null)).toBeNull();
  });

  test('passes Date through unchanged', () => {
    const d = new Date(2026, 0, 1);
    expect(parseDate(d)).toBe(d);
  });
});

describe('normalizer.makeContentHash', () => {
  test('is deterministic for same inputs', () => {
    const a = makeContentHash({ title: 'Test', startDate: new Date('2026-05-02'), sourceName: 'X' });
    const b = makeContentHash({ title: 'Test', startDate: new Date('2026-05-02'), sourceName: 'X' });
    expect(a).toBe(b);
  });

  test('is case-insensitive on title', () => {
    const a = makeContentHash({ title: 'Hello', startDate: new Date('2026-05-02'), sourceName: 'X' });
    const b = makeContentHash({ title: 'HELLO', startDate: new Date('2026-05-02'), sourceName: 'X' });
    expect(a).toBe(b);
  });

  test('differs for different dates', () => {
    const a = makeContentHash({ title: 'Test', startDate: new Date('2026-05-02'), sourceName: 'X' });
    const b = makeContentHash({ title: 'Test', startDate: new Date('2026-05-03'), sourceName: 'X' });
    expect(a).not.toBe(b);
  });
});

describe('normalizer.normalizeRaw', () => {
  const baseRaw = () => ({
    title: '  Limassol Wine Festival  ',
    description: 'Cypriot wine and food at the Municipal Gardens.',
    venue: 'Municipal Gardens',
    startDate: new Date('2026-05-02T18:00:00Z'),
    priceText: '€5',
    sourceUrl: 'https://example.com',
    tags: ['wine', 'festival'],
  });

  test('returns null without title', () => {
    expect(normalizeRaw({ title: '', startDate: new Date() }, 'X')).toBeNull();
    expect(normalizeRaw({ title: null, startDate: new Date() }, 'X')).toBeNull();
  });

  test('returns null without parseable startDate', () => {
    expect(normalizeRaw({ title: 'X', startDate: 'not a date' }, 'X')).toBeNull();
  });

  test('produces a fully normalized event', () => {
    const ev = normalizeRaw(baseRaw(), 'Cyprus Mail');
    expect(ev.title).toBe('Limassol Wine Festival');
    expect(ev.city).toBe('Limassol');
    expect(ev.type).toBe('Festival');
    expect(ev.ageGroup).toBe('All Ages');
    expect(ev.isFree).toBe(false);
    expect(ev.priceText).toBe('€5');
    expect(ev.sourceName).toBe('Cyprus Mail');
    expect(ev.contentHash).toMatch(/^[a-f0-9]{40}$/);
  });

  test('respects explicit ageGroup over inference', () => {
    const ev = normalizeRaw({ ...baseRaw(), ageGroup: 'Kids 6-12' }, 'X');
    expect(ev.ageGroup).toBe('Kids 6-12');
  });

  test('infers ageGroup from text when not provided', () => {
    const ev = normalizeRaw({ ...baseRaw(), title: 'Toddler Splash Hour' }, 'X');
    expect(ev.ageGroup).toBe('Kids 0-5');
  });
});

describe('normalizer.dedupe', () => {
  test('drops duplicates by contentHash', () => {
    const a = { contentHash: 'h1', title: 'A' };
    const b = { contentHash: 'h2', title: 'B' };
    const c = { contentHash: 'h1', title: 'A again' };
    const out = dedupe([a, b, c, null]);
    expect(out).toHaveLength(2);
    expect(out.map((x) => x.title)).toEqual(['A', 'B']);
  });
});
