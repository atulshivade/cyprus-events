const CITIES = ['Nicosia', 'Limassol', 'Paphos', 'Larnaca', 'Ayia Napa', 'Famagusta', 'Other'];
const EVENT_TYPES = ['Festival', 'Music', 'Sport', 'Cultural', 'Food', 'Family', 'Nightlife', 'Exhibition', 'Workshop', 'Adventure', 'Nature', 'Other'];
const AGE_GROUPS = ['All Ages', 'Family', 'Kids 0-5', 'Kids 6-12', 'Teens 13-17', 'Adults', '18+'];

let cache = null;

async function loadAll() {
  if (cache) return cache;
  const base = import.meta.env.BASE_URL || '/';
  const res = await fetch(`${base}events.json`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Static events.json fetch failed: HTTP ${res.status}`);
  const data = await res.json();
  cache = data.map((ev) => ({
    ...ev,
    startDate: ev.startDate ? new Date(ev.startDate).toISOString() : null,
    endDate: ev.endDate ? new Date(ev.endDate).toISOString() : null,
  }));
  return cache;
}

function applyFilters(items, params) {
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  let out = items.filter((ev) => {
    if (params.includePast === 'true') return true;
    if (params.startFrom || params.startTo) return true;
    const sd = ev.startDate ? new Date(ev.startDate) : null;
    const ed = ev.endDate ? new Date(ev.endDate) : null;
    return (sd && sd >= now) || (ed && ed >= now);
  });

  if (params.startFrom) {
    const from = new Date(params.startFrom);
    if (!isNaN(from)) out = out.filter((ev) => new Date(ev.startDate) >= from);
  }
  if (params.startTo) {
    const to = new Date(params.startTo);
    to.setHours(23, 59, 59, 999);
    if (!isNaN(to)) out = out.filter((ev) => new Date(ev.startDate) <= to);
  }

  if (params.city && params.city !== 'All') out = out.filter((ev) => ev.city === params.city);
  if (params.type && params.type !== 'All') out = out.filter((ev) => ev.type === params.type);
  if (params.ageGroup && params.ageGroup !== 'All') out = out.filter((ev) => ev.ageGroup === params.ageGroup);
  if (params.isFree === 'true') out = out.filter((ev) => ev.isFree === true);

  if (params.q) {
    const q = String(params.q).toLowerCase();
    out = out.filter((ev) =>
      [ev.title, ev.description, ev.venue, (ev.tags || []).join(' ')]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(q))
    );
  }

  out.sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
  return out;
}

export async function fetchEvents(params = {}) {
  const all = await loadAll();
  const filtered = applyFilters(all, params);
  const page = Math.max(parseInt(params.page) || 1, 1);
  const limit = Math.min(parseInt(params.limit) || 24, 100);
  const items = filtered.slice((page - 1) * limit, page * limit);
  return {
    page,
    limit,
    total: filtered.length,
    pages: Math.ceil(filtered.length / limit) || 1,
    items,
  };
}

export async function fetchFeatured() {
  const all = await loadAll();
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const weekFromNow = new Date(now);
  weekFromNow.setDate(now.getDate() + 7);

  return all
    .filter((ev) => {
      const sd = ev.startDate ? new Date(ev.startDate) : null;
      const ed = ev.endDate ? new Date(ev.endDate) : null;
      const inWindowStart = sd && sd >= now && sd <= weekFromNow;
      const inWindowEnd = ed && ed >= now && ed <= weekFromNow;
      return inWindowStart || inWindowEnd;
    })
    .sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || new Date(a.startDate) - new Date(b.startDate))
    .slice(0, 8);
}

export async function fetchMeta() {
  return { cities: CITIES, types: EVENT_TYPES, ageGroups: AGE_GROUPS };
}

export async function fetchStats() {
  const all = await loadAll();
  const now = new Date();
  const upcoming = all.filter((ev) => {
    const sd = ev.startDate ? new Date(ev.startDate) : null;
    const ed = ev.endDate ? new Date(ev.endDate) : null;
    return (sd && sd >= now) || (ed && ed >= now);
  });
  const groupCount = (key) => {
    const map = new Map();
    upcoming.forEach((ev) => map.set(ev[key], (map.get(ev[key]) || 0) + 1));
    return Array.from(map.entries()).map(([k, count]) => ({ _id: k, count }));
  };
  return {
    total: all.length,
    upcoming: upcoming.length,
    byCity: groupCount('city'),
    byType: groupCount('type'),
  };
}
