import { addDays, clamp, formatDisplayDate, toISODate } from '../bookingDates';

describe('booking dates (FR-1.1)', () => {
  it('uses the local calendar day, not UTC', () => {
    expect(toISODate(new Date(2026, 11, 21, 0, 30))).toBe('2026-12-21');
  });

  it.each([
    ['2026-12-21', 3, '2026-12-24'],
    ['2026-12-30', 3, '2027-01-02'],
    ['2028-02-28', 1, '2028-02-29'],
    ['2026-03-28', 2, '2026-03-30'],
  ])('%s + %i days = %s', (start, days, expected) => {
    expect(addDays(start, days)).toBe(expected);
  });

  it('shows dates in a readable form', () => {
    expect(formatDisplayDate('2026-12-21')).toBe('Mon 21 Dec 2026');
  });

  it('keeps values within limits', () => {
    expect(clamp(0, 1, 30)).toBe(1);
    expect(clamp(31, 1, 30)).toBe(30);
    expect(clamp(5, 1, 30)).toBe(5);
  });
});
