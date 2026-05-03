const mongoose = require('mongoose');

const CITIES = ['Nicosia', 'Limassol', 'Paphos', 'Larnaca', 'Ayia Napa', 'Famagusta', 'Other'];
const EVENT_TYPES = ['Festival', 'Music', 'Sport', 'Cultural', 'Food', 'Family', 'Nightlife', 'Exhibition', 'Workshop', 'Adventure', 'Nature', 'Other'];
const AGE_GROUPS = ['All Ages', 'Family', 'Kids 0-5', 'Kids 6-12', 'Teens 13-17', 'Adults', '18+'];

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, index: true },
    description: { type: String, default: '', trim: true },
    city: { type: String, enum: CITIES, default: 'Other', index: true },
    venue: { type: String, default: '', trim: true },
    startDate: { type: Date, required: true, index: true },
    endDate: { type: Date },
    timeText: { type: String, default: '' },
    type: { type: String, enum: EVENT_TYPES, default: 'Other', index: true },
    ageGroup: { type: String, enum: AGE_GROUPS, default: 'All Ages', index: true },
    isFree: { type: Boolean, default: false },
    priceText: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    sourceUrl: { type: String, required: true },
    sourceName: { type: String, required: true },
    tags: [{ type: String }],
    featured: { type: Boolean, default: false, index: true },
    contentHash: { type: String, required: true, unique: true, index: true },
    scrapedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

eventSchema.index({ startDate: 1, city: 1, type: 1 });
eventSchema.index({ title: 'text', description: 'text', venue: 'text' });

eventSchema.virtual('startDateFormatted').get(function () {
  if (!this.startDate) return '';
  const d = this.startDate;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
});

eventSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Event', eventSchema);
module.exports.CITIES = CITIES;
module.exports.EVENT_TYPES = EVENT_TYPES;
module.exports.AGE_GROUPS = AGE_GROUPS;
