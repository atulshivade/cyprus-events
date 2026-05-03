import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EventList from '../components/EventList';

const sampleEvent = (id, title) => ({
  _id: id,
  title,
  description: 'desc',
  city: 'Limassol',
  type: 'Family',
  ageGroup: 'Family',
  startDate: new Date(2026, 4, 2).toISOString(),
  isFree: true,
  priceText: 'Free',
  imageUrl: '',
  sourceUrl: 'https://example.com',
  sourceName: 'X',
});

describe('EventList', () => {
  test('shows skeletons while loading', () => {
    const { container } = render(
      <EventList events={[]} loading={true} page={1} pages={1} onPageChange={() => {}} />
    );
    expect(container.querySelectorAll('.animate-pulse').length).toBeGreaterThan(0);
  });

  test('shows empty state when no events', () => {
    render(<EventList events={[]} loading={false} page={1} pages={1} onPageChange={() => {}} />);
    expect(screen.getByText(/No events match/i)).toBeInTheDocument();
  });

  test('shows error when error prop set', () => {
    render(<EventList events={[]} loading={false} page={1} pages={1} onPageChange={() => {}} error="boom" />);
    expect(screen.getByText(/Failed to load events: boom/i)).toBeInTheDocument();
  });

  test('renders one card per event', () => {
    const events = [sampleEvent('1', 'A'), sampleEvent('2', 'B'), sampleEvent('3', 'C')];
    render(<EventList events={events} loading={false} page={1} pages={1} onPageChange={() => {}} />);
    expect(screen.getByText('A')).toBeInTheDocument();
    expect(screen.getByText('B')).toBeInTheDocument();
    expect(screen.getByText('C')).toBeInTheDocument();
  });

  test('pagination Previous disabled on page 1', async () => {
    const onPage = vi.fn();
    render(<EventList events={[sampleEvent('1','A')]} loading={false} page={1} pages={3} onPageChange={onPage} />);
    const prev = screen.getByRole('button', { name: /Previous/i });
    expect(prev).toBeDisabled();
  });

  test('pagination Next calls onPageChange', async () => {
    const onPage = vi.fn();
    render(<EventList events={[sampleEvent('1','A')]} loading={false} page={1} pages={3} onPageChange={onPage} />);
    await userEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(onPage).toHaveBeenCalledWith(2);
  });
});
