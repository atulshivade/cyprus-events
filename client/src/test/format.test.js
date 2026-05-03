import { describe, test, expect } from 'vitest';
import { formatDate, formatDayMonth, formatRange, googleSearchUrl, fallbackImage } from '../utils/format';

describe('formatDate', () => {
  test('produces dd/mm/yyyy', () => {
    expect(formatDate('2026-05-02T11:00:00Z')).toMatch(/^0[1-3]\/05\/2026$/);
  });

  test('handles null/invalid', () => {
    expect(formatDate(null)).toBe('');
    expect(formatDate('garbage')).toBe('');
  });

  test('handles a Date object', () => {
    const d = new Date(2026, 4, 2);
    expect(formatDate(d)).toBe('02/05/2026');
  });
});

describe('formatDayMonth', () => {
  test('returns padded day and uppercase month abbr', () => {
    const d = new Date(2026, 4, 2);
    const out = formatDayMonth(d);
    expect(out.day).toBe('02');
    expect(out.month).toBe('MAY');
  });

  test('falls back gracefully for null', () => {
    expect(formatDayMonth(null)).toEqual({ day: '', month: '' });
  });
});

describe('formatRange', () => {
  test('returns single date when no end', () => {
    expect(formatRange(new Date(2026, 4, 2))).toBe('02/05/2026');
  });

  test('returns range when start and end differ', () => {
    expect(formatRange(new Date(2026, 4, 2), new Date(2026, 4, 3))).toBe('02/05/2026 → 03/05/2026');
  });

  test('collapses range when start equals end', () => {
    expect(formatRange(new Date(2026, 4, 2), new Date(2026, 4, 2))).toBe('02/05/2026');
  });
});

describe('googleSearchUrl', () => {
  test('builds an encoded Google search URL from event fields', () => {
    const url = googleSearchUrl({
      title: 'Kolla Factory',
      venue: 'Industrial Area',
      city: 'Limassol',
    });
    expect(url).toMatch(/^https:\/\/www\.google\.com\/search\?q=/);
    expect(decodeURIComponent(url)).toContain('Kolla Factory');
    expect(decodeURIComponent(url)).toContain('Limassol');
    expect(decodeURIComponent(url)).toContain('cyprus event');
  });

  test('handles missing fields', () => {
    const url = googleSearchUrl({ title: 'X' });
    expect(decodeURIComponent(url)).toContain('X');
  });

  test('handles undefined event', () => {
    expect(googleSearchUrl()).toMatch(/^https:\/\/www\.google\.com\/search\?q=/);
  });
});

describe('fallbackImage', () => {
  test('returns a Cyprus-themed Unsplash URL', () => {
    expect(fallbackImage('zoo')).toContain('unsplash.com');
    expect(fallbackImage('zoo')).toContain('zoo');
  });
});
