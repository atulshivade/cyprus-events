#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SEED = require('../../server/src/scripts/seedData');

const CITIES = ['Nicosia', 'Limassol', 'Paphos', 'Larnaca', 'Ayia Napa', 'Famagusta', 'Other'];

function inferCity(text) {
  const map = {
    Nicosia: ['nicosia', 'lefkosia'],
    Limassol: ['limassol', 'lemesos'],
    Paphos: ['paphos', 'pafos'],
    Larnaca: ['larnaca'],
    'Ayia Napa': ['ayia napa', 'agia napa'],
    Famagusta: ['famagusta', 'ammochostos'],
  };
  const lower = String(text || '').toLowerCase();
  for (const [city, keys] of Object.entries(map)) {
    if (keys.some((k) => lower.includes(k))) return city;
  }
  return 'Other';
}

function makeHash(title, startDate, sourceName) {
  const dateKey = startDate instanceof Date ? startDate.toISOString().slice(0, 10) : '';
  const key = `${(title || '').toLowerCase().trim()}|${dateKey}|${(sourceName || '').toLowerCase()}`;
  return crypto.createHash('sha1').update(key).digest('hex');
}

const normalized = SEED
  .filter((e) => e && e.title && e.startDate)
  .map((e, idx) => {
    const city = e.city && CITIES.includes(e.city) ? e.city : inferCity(`${e.venue || ''} ${e.title} ${e.description || ''}`);
    const isFree = /free/i.test(e.priceText || '');
    return {
      _id: makeHash(e.title, e.startDate, 'Seed Data') || String(idx),
      title: e.title,
      description: e.description || '',
      venue: e.venue || '',
      city,
      type: e.type || 'Other',
      ageGroup: e.ageGroup || 'All Ages',
      startDate: e.startDate.toISOString(),
      endDate: e.endDate ? e.endDate.toISOString() : null,
      timeText: e.timeText || '',
      isFree,
      priceText: e.priceText || '',
      imageUrl: e.imageUrl || '',
      sourceUrl: e.sourceUrl || '',
      sourceName: 'Seed Data',
      tags: e.tags || [],
      featured: Boolean(e.featured),
    };
  });

const outDir = path.join(__dirname, '..', 'public');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'events.json');
fs.writeFileSync(outPath, JSON.stringify(normalized, null, 2));

console.log(`Wrote ${normalized.length} events to ${outPath}`);
