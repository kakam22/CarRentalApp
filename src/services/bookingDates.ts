// FR-1.1: the customer picks a pickup date and how many days to rent.
// Dates are handled as local calendar days in YYYY-MM-DD (what the backend expects).
// toISOString() is not used: it works in UTC, which shows yesterday's date
// just after midnight in Denmark.

export const MAX_DAYS_AHEAD = 90; // pickup at most 90 days from today
export const MIN_RENTAL_DAYS = 1;
export const MAX_RENTAL_DAYS = 30;

const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Adds whole calendar days to a YYYY-MM-DD date */
export function addDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  return toISODate(new Date(y, m - 1, d + days));
}

/** "2026-12-21" -> "Mon 21 Dec 2026" */
export function formatDisplayDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()];
  const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1];
  return `${weekday} ${d} ${month} ${y}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
