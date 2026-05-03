const crypto = require('crypto');
const { CITIES, EVENT_TYPES, AGE_GROUPS } = require('../models/Event');

const CITY_KEYWORDS = {
  Nicosia: ['nicosia', 'lefkosia', 'λευκωσία'],
  Limassol: ['limassol', 'lemesos', 'λεμεσός'],
  Paphos: ['paphos', 'pafos', 'πάφος'],
  Larnaca: ['larnaca', 'larnaka', 'λάρνακα'],
  'Ayia Napa': ['ayia napa', 'agia napa', 'αγία νάπα'],
  Famagusta: ['famagusta', 'ammochostos', 'αμμόχωστος'],
};

const TYPE_KEYWORDS = {
  Festival: ['festival', 'fest', 'carnival', 'fiesta'],
  Music: ['concert', 'music', 'gig', 'dj', 'live band', 'symphony', 'opera'],
  Sport: ['sport', 'marathon', 'race', 'football', 'tennis', 'cycling', 'tournament'],
  Cultural: ['cultural', 'theatre', 'theater', 'museum', 'heritage', 'art', 'literature'],
  Food: ['food', 'wine', 'beer', 'tasting', 'gastronomy', 'culinary'],
  Adventure: ['adventure', 'zipline', 'zip line', 'climbing', 'rope', 'trampoline', 'paintball', 'karting'],
  Nature: ['zoo', 'park', 'aquarium', 'farm', 'sanctuary', 'gorge', 'birdwatch', 'nature', 'forest'],
  Family: ['family', 'kids', 'children', 'parade', 'playground', 'toddler'],
  Nightlife: ['party', 'club', 'nightlife', 'rave'],
  Exhibition: ['exhibition', 'expo', 'showcase', 'fair'],
  Workshop: ['workshop', 'class', 'seminar', 'masterclass', 'course'],
};

const AGE_KEYWORDS = {
  'Kids 0-5': ['toddler', 'preschool', 'baby', 'babies', 'ages 0', 'ages 1', 'ages 2', 'ages 3', 'ages 4', 'ages 5', '0-5', '1-5', '2-5'],
  'Kids 6-12': ['kids', 'children', 'ages 6', 'ages 7', 'ages 8', 'ages 9', 'ages 10', 'ages 11', 'ages 12', '6-12', '7-12', 'junior'],
  'Teens 13-17': ['teen', 'teens', 'teenager', 'youth', 'ages 13', 'ages 14', 'ages 15', 'ages 16', 'ages 17', '13-17'],
  '18+': ['18+', '21+', 'adults only', 'over 18', 'rave', 'club night'],
  Family: ['family', 'family-friendly', 'family friendly', 'parents', 'all the family', 'parade'],
};

function normalizeCity(text) {
  if (!text) return 'Other';
  const lower = String(text).toLowerCase();
  for (const [city, keys] of Object.entries(CITY_KEYWORDS)) {
    if (keys.some((k) => lower.includes(k))) return city;
  }
  return 'Other';
}

function inferType(text) {
  if (!text) return 'Other';
  const lower = String(text).toLowerCase();
  for (const [type, keys] of Object.entries(TYPE_KEYWORDS)) {
    if (keys.some((k) => lower.includes(k))) return type;
  }
  return 'Other';
}

function inferAgeGroup(text) {
  if (!text) return 'All Ages';
  const lower = String(text).toLowerCase();
  for (const [group, keys] of Object.entries(AGE_KEYWORDS)) {
    if (keys.some((k) => lower.includes(k))) return group;
  }
  return 'All Ages';
}

function normalizePrice(text) {
  if (!text) return { isFree: false, priceText: '' };
  const lower = String(text).toLowerCase().trim();
  if (!lower) return { isFree: false, priceText: '' };
  if (/free|δωρεάν|no charge|gratis/.test(lower)) {
    return { isFree: true, priceText: 'Free' };
  }
  const match = String(text).match(/(?:€|EUR|euro)\s?(\d+(?:[.,]\d+)?)/i);
  if (match) {
    return { isFree: false, priceText: `€${match[1].replace(',', '.')}` };
  }
  const numMatch = String(text).match(/(\d+(?:[.,]\d+)?)/);
  if (numMatch) {
    return { isFree: false, priceText: `€${numMatch[1].replace(',', '.')}` };
  }
  return { isFree: false, priceText: String(text).trim().slice(0, 60) };
}

const MONTHS = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

function parseDate(input) {
  if (!input) return null;
  if (input instanceof Date) return isNaN(input) ? null : input;

  const text = String(input).trim();
  if (!text) return null;

  if (/^\d{4}-\d{2}-\d{2}/.test(text) || /\d{4}-\d{2}-\d{2}T/.test(text)) {
    const iso = new Date(text);
    if (!isNaN(iso)) return iso;
  }

  const dmy = text.match(/(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2,4})/);
  if (dmy) {
    let [, d, m, y] = dmy;
    y = y.length === 2 ? `20${y}` : y;
    const dt = new Date(Number(y), Number(m) - 1, Number(d));
    if (!isNaN(dt)) return dt;
  }

  const monthName = text.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (monthName) {
    const [, d, mName, y] = monthName;
    const m = MONTHS[mName.toLowerCase()];
    if (m !== undefined) {
      const dt = new Date(Number(y), m, Number(d));
      if (!isNaN(dt)) return dt;
    }
  }

  const monthFirst = text.match(/([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})/);
  if (monthFirst) {
    const [, mName, d, y] = monthFirst;
    const m = MONTHS[mName.toLowerCase()];
    if (m !== undefined) {
      const dt = new Date(Number(y), m, Number(d));
      if (!isNaN(dt)) return dt;
    }
  }

  return null;
}

function makeContentHash({ title, startDate, sourceName }) {
  const dateKey = startDate instanceof Date ? startDate.toISOString().slice(0, 10) : String(startDate || '');
  const key = `${(title || '').toLowerCase().trim()}|${dateKey}|${(sourceName || '').toLowerCase()}`;
  return crypto.createHash('sha1').update(key).digest('hex');
}

function cleanText(s) {
  if (!s) return '';
  return String(s).replace(/\s+/g, ' ').trim();
}

function normalizeRaw(raw, sourceName) {
  const title = cleanText(raw.title);
  if (!title) return null;

  const startDate = raw.startDate instanceof Date ? raw.startDate : parseDate(raw.startDate);
  if (!startDate) return null;

  const description = cleanText(raw.description);
  const venue = cleanText(raw.venue);
  const city = raw.city && CITIES.includes(raw.city)
    ? raw.city
    : normalizeCity(`${venue} ${title} ${description} ${raw.cityHint || ''}`);

  const type = raw.type && EVENT_TYPES.includes(raw.type)
    ? raw.type
    : inferType(`${title} ${description} ${(raw.tags || []).join(' ')}`);

  const ageGroup = raw.ageGroup && AGE_GROUPS.includes(raw.ageGroup)
    ? raw.ageGroup
    : inferAgeGroup(`${title} ${description} ${(raw.tags || []).join(' ')}`);

  const { isFree, priceText } = normalizePrice(raw.priceText);

  const event = {
    title,
    description: description.slice(0, 2000),
    venue,
    city,
    type,
    ageGroup,
    startDate,
    endDate: raw.endDate instanceof Date ? raw.endDate : parseDate(raw.endDate),
    timeText: cleanText(raw.timeText),
    isFree,
    priceText,
    imageUrl: cleanText(raw.imageUrl),
    sourceUrl: cleanText(raw.sourceUrl),
    sourceName,
    tags: Array.isArray(raw.tags) ? raw.tags.map(cleanText).filter(Boolean) : [],
    featured: Boolean(raw.featured),
  };

  event.contentHash = makeContentHash({
    title: event.title,
    startDate: event.startDate,
    sourceName: event.sourceName,
  });

  return event;
}

function dedupe(events) {
  const seen = new Map();
  for (const ev of events) {
    if (!ev) continue;
    if (!seen.has(ev.contentHash)) {
      seen.set(ev.contentHash, ev);
    }
  }
  return Array.from(seen.values());
}

module.exports = {
  normalizeRaw,
  normalizeCity,
  inferType,
  inferAgeGroup,
  normalizePrice,
  parseDate,
  makeContentHash,
  dedupe,
  cleanText,
};
