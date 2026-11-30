const LOCALE = 'es-AR';
export const APP_TIME_ZONE = 'America/Argentina/Buenos_Aires';
const MONTHS_PER_YEAR = 12;
const ISO_DATE_LENGTH = 10;

const isoDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: APP_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const monthLongFormatter = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric', timeZone: 'UTC' });
const monthShortFormatter = new Intl.DateTimeFormat(LOCALE, { month: 'short', timeZone: 'UTC' });
const dayFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function parseMonthKey(monthKey: string): { year: number; month: number } {
  const [year, month] = monthKey.split('-').map(Number);
  return { year: year ?? 1970, month: month ?? 1 };
}

function toMonthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

function monthKeyToUtcDate(monthKey: string): Date {
  const { year, month } = parseMonthKey(monthKey);
  return new Date(Date.UTC(year, month - 1, 1));
}

export function todayIsoDate(now: Date = new Date()): string {
  return isoDateFormatter.format(now);
}

export function currentMonthKey(now: Date = new Date()): string {
  return todayIsoDate(now).slice(0, 7);
}

export function shiftMonthKey(monthKey: string, offset: number): string {
  const { year, month } = parseMonthKey(monthKey);
  const absoluteMonth = year * MONTHS_PER_YEAR + (month - 1) + offset;
  return toMonthKey(Math.floor(absoluteMonth / MONTHS_PER_YEAR), (absoluteMonth % MONTHS_PER_YEAR) + 1);
}

export function lastMonthKeys(endMonthKey: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => shiftMonthKey(endMonthKey, index - count + 1));
}

export function isMonthKey(value: string | undefined): value is string {
  return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function formatMonthLong(monthKey: string): string {
  return capitalize(monthLongFormatter.format(monthKeyToUtcDate(monthKey)));
}

export function formatMonthShort(monthKey: string): string {
  return capitalize(monthShortFormatter.format(monthKeyToUtcDate(monthKey)).replace('.', ''));
}

export function toDateInputValue(isoDateTime: string): string {
  return isoDateTime.slice(0, ISO_DATE_LENGTH);
}

export function formatDay(isoDateTime: string): string {
  return dayFormatter.format(new Date(`${toDateInputValue(isoDateTime)}T00:00:00Z`)).replace(/\./g, '');
}
