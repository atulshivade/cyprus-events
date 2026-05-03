import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import EventCard from '../components/EventCard';

const baseEvent = {
  _id: '1',
  title: 'Kolla Factory Family Day',
  description: 'Free family open day at the Kolla Factory.',
  venue: 'Kolla Factory, Industrial Area',
  city: 'Limassol',
  type: 'Family',
  ageGroup: 'Family',
  startDate: new Date(2026, 4, 2).toISOString(),
  endDate: new Date(2026, 4, 3).toISOString(),
  timeText: '11:00 - 20:00',
  isFree: true,
  priceText: 'Free',
  imageUrl: 'https://example.com/img.jpg',
  sourceUrl: 'https://example.com/source',
  sourceName: 'Test Source',
};

describe('EventCard', () => {
  test('renders title, venue and dates', () => {
    render(<EventCard event={baseEvent} />);
    expect(screen.getByText('Kolla Factory Family Day')).toBeInTheDocument();
    expect(screen.getByText(/Kolla Factory, Industrial Area, Limassol/)).toBeInTheDocument();
    expect(screen.getByText(/02\/05\/2026/)).toBeInTheDocument();
  });

  test('shows Free chip when isFree is true', () => {
    render(<EventCard event={baseEvent} />);
    expect(screen.getByText('Free')).toBeInTheDocument();
  });

  test('shows priceText chip when not free', () => {
    render(<EventCard event={{ ...baseEvent, isFree: false, priceText: '€25' }} />);
    expect(screen.getByText('€25')).toBeInTheDocument();
  });

  test('shows age group badge', () => {
    render(<EventCard event={{ ...baseEvent, ageGroup: 'Kids 6-12' }} />);
    expect(screen.getByText('Kids 6-12')).toBeInTheDocument();
  });

  test('shows Featured badge when featured', () => {
    render(<EventCard event={{ ...baseEvent, featured: true }} />);
    expect(screen.getByText(/Featured/i)).toBeInTheDocument();
  });

  test('renders View source link when sourceUrl provided', () => {
    render(<EventCard event={baseEvent} />);
    const link = screen.getByRole('link', { name: /View source/i });
    expect(link).toHaveAttribute('href', 'https://example.com/source');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  test('always renders Search fallback link', () => {
    render(<EventCard event={baseEvent} />);
    const search = screen.getByRole('link', { name: /Search/i });
    expect(search.getAttribute('href')).toMatch(/^https:\/\/www\.google\.com\/search/);
    expect(decodeURIComponent(search.getAttribute('href'))).toContain('Kolla Factory Family Day');
  });

  test('hides View source link when no sourceUrl', () => {
    render(<EventCard event={{ ...baseEvent, sourceUrl: '' }} />);
    expect(screen.queryByRole('link', { name: /View source/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Search/i })).toBeInTheDocument();
  });
});
