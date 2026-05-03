const Event = require('../models/Event');
const { CITIES, EVENT_TYPES, AGE_GROUPS } = require('../models/Event');

function parseDateRange(query) {
  const range = {};
  if (query.startFrom) {
    const d = new Date(query.startFrom);
    if (!isNaN(d)) range.$gte = d;
  }
  if (query.startTo) {
    const d = new Date(query.startTo);
    if (!isNaN(d)) {
      d.setHours(23, 59, 59, 999);
      range.$lte = d;
    }
  }
  return Object.keys(range).length ? range : null;
}

function buildFilter(query) {
  const filter = {};
  const andClauses = [];
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const dateRange = parseDateRange(query);
  if (dateRange) {
    filter.startDate = dateRange;
  } else if (query.includePast !== 'true') {
    andClauses.push({
      $or: [
        { startDate: { $gte: now } },
        { endDate: { $gte: now } },
      ],
    });
  }

  if (query.city && query.city !== 'All') filter.city = query.city;
  if (query.type && query.type !== 'All') filter.type = query.type;
  if (query.ageGroup && query.ageGroup !== 'All') filter.ageGroup = query.ageGroup;
  if (query.isFree === 'true') filter.isFree = true;

  if (query.q) {
    andClauses.push({
      $or: [
        { title: { $regex: query.q, $options: 'i' } },
        { description: { $regex: query.q, $options: 'i' } },
        { venue: { $regex: query.q, $options: 'i' } },
        { tags: { $regex: query.q, $options: 'i' } },
      ],
    });
  }

  if (andClauses.length) filter.$and = andClauses;

  return filter;
}

exports.listEvents = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 24, 100);
    const filter = buildFilter(req.query);

    const [items, total] = await Promise.all([
      Event.find(filter)
        .sort({ startDate: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean({ virtuals: true }),
      Event.countDocuments(filter),
    ]);

    res.json({
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
      items,
    });
  } catch (err) {
    next(err);
  }
};

exports.featuredEvents = async (req, res, next) => {
  try {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const weekFromNow = new Date(now);
    weekFromNow.setDate(now.getDate() + 7);

    const items = await Event.find({
      $and: [
        {
          $or: [
            { startDate: { $gte: now, $lte: weekFromNow } },
            { endDate: { $gte: now, $lte: weekFromNow } },
          ],
        },
      ],
    })
      .sort({ featured: -1, startDate: 1 })
      .limit(8)
      .lean({ virtuals: true });

    res.json({ items });
  } catch (err) {
    next(err);
  }
};

exports.getEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id).lean({ virtuals: true });
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    res.json(event);
  } catch (err) {
    next(err);
  }
};

exports.getMeta = async (req, res) => {
  res.json({ cities: CITIES, types: EVENT_TYPES, ageGroups: AGE_GROUPS });
};

exports.getStats = async (req, res, next) => {
  try {
    const now = new Date();
    const [total, upcoming, byCity, byType] = await Promise.all([
      Event.countDocuments({}),
      Event.countDocuments({ startDate: { $gte: now } }),
      Event.aggregate([
        { $match: { startDate: { $gte: now } } },
        { $group: { _id: '$city', count: { $sum: 1 } } },
      ]),
      Event.aggregate([
        { $match: { startDate: { $gte: now } } },
        { $group: { _id: '$type', count: { $sum: 1 } } },
      ]),
    ]);
    res.json({ total, upcoming, byCity, byType });
  } catch (err) {
    next(err);
  }
};
