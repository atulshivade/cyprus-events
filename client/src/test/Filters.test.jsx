import { describe, test, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Filters from '../components/Filters';

const meta = {
  cities: ['Nicosia', 'Limassol', 'Paphos'],
  types: ['Festival', 'Adventure', 'Nature', 'Family'],
  ageGroups: ['All Ages', 'Family', 'Kids 0-5', 'Kids 6-12', 'Teens 13-17', 'Adults', '18+'],
};

const defaultFilters = {
  city: 'All',
  type: 'All',
  ageGroup: 'All',
  startFrom: '',
  startTo: '',
  isFree: '',
  page: 1,
};

describe('Filters', () => {
  test('renders all dropdowns including age group', () => {
    render(<Filters meta={meta} filters={defaultFilters} setFilters={() => {}} onReset={() => {}} count={5} />);
    expect(screen.getByText('City')).toBeInTheDocument();
    expect(screen.getByText('Type')).toBeInTheDocument();
    expect(screen.getByText('Age group')).toBeInTheDocument();
    expect(screen.getByText('From')).toBeInTheDocument();
    expect(screen.getByText('To')).toBeInTheDocument();
    expect(screen.getByText(/5 matching/i)).toBeInTheDocument();
  });

  test('changing city calls setFilters with patched value and resets page', () => {
    const setFilters = vi.fn();
    render(<Filters meta={meta} filters={defaultFilters} setFilters={setFilters} onReset={() => {}} />);

    const citySelect = screen.getByText('City').parentElement.querySelector('select');
    fireEvent.change(citySelect, { target: { value: 'Limassol' } });
    expect(setFilters).toHaveBeenCalledTimes(1);

    const updater = setFilters.mock.calls[0][0];
    const next = updater(defaultFilters);
    expect(next.city).toBe('Limassol');
    expect(next.page).toBe(1);
  });

  test('age group quick chip "Toddlers" sets ageGroup to Kids 0-5 and resets type', async () => {
    const setFilters = vi.fn();
    render(<Filters meta={meta} filters={{ ...defaultFilters, type: 'Music' }} setFilters={setFilters} onReset={() => {}} />);

    await userEvent.click(screen.getByRole('button', { name: /Toddlers/i }));
    expect(setFilters).toHaveBeenCalled();

    const updater = setFilters.mock.calls[0][0];
    const next = updater({ ...defaultFilters, type: 'Music' });
    expect(next.ageGroup).toBe('Kids 0-5');
    expect(next.type).toBe('All');
    expect(next.page).toBe(1);
  });

  test('Adventures quick chip sets type to Adventure', async () => {
    const setFilters = vi.fn();
    render(<Filters meta={meta} filters={defaultFilters} setFilters={setFilters} onReset={() => {}} />);

    await userEvent.click(screen.getByRole('button', { name: /Adventures/i }));
    const updater = setFilters.mock.calls[0][0];
    const next = updater(defaultFilters);
    expect(next.type).toBe('Adventure');
  });

  test('Free events checkbox toggles isFree', async () => {
    const setFilters = vi.fn();
    render(<Filters meta={meta} filters={defaultFilters} setFilters={setFilters} onReset={() => {}} />);

    await userEvent.click(screen.getByRole('checkbox'));
    const updater = setFilters.mock.calls[0][0];
    const next = updater(defaultFilters);
    expect(next.isFree).toBe('true');
  });

  test('Reset button triggers onReset', async () => {
    const onReset = vi.fn();
    render(<Filters meta={meta} filters={defaultFilters} setFilters={() => {}} onReset={onReset} />);

    await userEvent.click(screen.getByRole('button', { name: /Reset/i }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});
