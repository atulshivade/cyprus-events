export function formatDate(value) {
  if (!value) return '';
  const d = new Date(value);
  if (isNaN(d)) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function formatDayMonth(value) {
  if (!value) return { day: '', month: '' };
  const d = new Date(value);
  if (isNaN(d)) return { day: '', month: '' };
  return {
    day: String(d.getDate()).padStart(2, '0'),
    month: d.toLocaleString('en-GB', { month: 'short' }).toUpperCase(),
  };
}

export function formatRange(start, end) {
  const a = formatDate(start);
  if (!end) return a;
  const b = formatDate(end);
  if (!b || a === b) return a;
  return `${a} → ${b}`;
}

export function fallbackImage(seed = 'cyprus') {
  return `https://source.unsplash.com/1200x800/?${encodeURIComponent(seed)},cyprus,mediterranean`;
}

export function googleSearchUrl(event) {
  const parts = [event?.title, event?.venue, event?.city, 'cyprus event'].filter(Boolean);
  const q = encodeURIComponent(parts.join(' '));
  return `https://www.google.com/search?q=${q}`;
}
