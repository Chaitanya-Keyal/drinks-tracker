import type { Entry } from './drinks';
import type { Point } from './insights';

const DAY = 86400000;
export const daysBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / DAY;

/** Drinks in each hour of the day, whatever the date. */
export function byHour(entries: Entry[]): Point[] {
  const hours = new Array<number>(24).fill(0);
  for (const e of entries) hours[Number(e.time.slice(0, 2))]++;
  return hours.map((value, i) => ({
    x: i / 23,
    label: String(i).padStart(2, '0') + ':00',
    value,
  }));
}
/** How often, from the first drink in the range up to its last day. */
export function rhythm(entries: Entry[], until: string) {
  const dates = [...new Set(entries.map((e) => e.date))].sort();
  if (!dates.length) return;
  const gaps = dates.slice(1).map((d, i) => daysBetween(dates[i], d));
  const last = dates.at(-1)!;
  return {
    days: dates.length,
    of: daysBetween(dates[0], until) + 1,
    every: gaps.length ? daysBetween(dates[0], last) / gaps.length : undefined,
    // Whole days without one, including the days since the last.
    longest: Math.max(0, daysBetween(last, until), ...gaps.map((g) => g - 1)),
  };
}
