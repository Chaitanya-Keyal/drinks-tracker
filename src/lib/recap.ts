import { day, flavour, kindOf, totals, type Drink, type Entry } from './drinks';
import { daysBetween } from './patterns';

/** A period is a month, '2026-12', or a year, '2026'. */
export const isYear = (period: string) => period.length === 4;
export function bounds(period: string): [since: string, until: string] {
  if (isYear(period)) return [`${period}-01-01`, `${period}-12-31`];
  const [year, month] = period.split('-').map(Number);
  return [`${period}-01`, `${period}-${new Date(year, month, 0).getDate()}`];
}
export function shift(period: string, by: number) {
  if (isYear(period)) return String(Number(period) + by);
  const [year, month] = period.split('-').map(Number);
  return day(0, new Date(year, month - 1 + by, 1)).slice(0, 7);
}
export const periodName = (period: string) =>
  isYear(period)
    ? period
    : new Date(period + '-15T12:00').toLocaleDateString('en-GB', { month: 'long' });

// What the regular version would have had, in g per 100 ml, from the labels of Monster
// Original and Coke. Only energy drinks and colas have an obvious regular version.
const regular = { Energy: 11, Soda: 10.6 } as Record<string, number>;
const most = <T, K>(list: T[], key: (item: T) => K) =>
  [...Map.groupBy(list, key)].sort((a, b) => b[1].length - a[1].length)[0]?.[0];

export function recap(
  all: Entry[],
  period: string,
  today: Date,
  ratings: Record<string, number> = {},
) {
  const [since, end] = bounds(period);
  const now = day(0, today);
  const done = end < now;
  const until = done ? end : now;
  const entries = all.filter((e) => e.date >= since && e.date <= until);
  if (!entries.length) return;
  const sums = totals(entries);
  const first = all.reduce((d, e) => (e.date < d ? e.date : d), now);
  // Averages start when logging did, not on days before the app was in use.
  const days = daysBetween(first > since ? first : since, until) + 1;
  const top = [...Map.groupBy(entries, (e) => flavour(e.drink)).values()]
    .map((group) => {
      // Shown as the size that was drunk most.
      const id = most(group, (e) => e.drink.id);
      return { drink: group.find((e) => e.drink.id === id)!.drink, ...totals(group) };
    })
    .sort((a, b) => b.count - a.count || b.price - a.price);
  const byDate = [...Map.groupBy(entries, (e) => e.date)].map(([date, group]) => ({
    date,
    ...totals(group),
  }));
  const highest = (key: 'count' | 'caffeine') => byDate.reduce((a, b) => (b[key] > a[key] ? b : a));
  const length = isYear(period) ? 12 : Number(end.slice(8));
  const bars = Array.from({ length }, (_, i) => {
    const part = `${period}-${String(i + 1).padStart(2, '0')}`;
    return totals(entries.filter((e) => e.date.startsWith(part))).caffeine;
  });
  const [past, pastEnd] = bounds(shift(period, -1));
  const earlier = all.filter((e) => e.date >= past && e.date <= pastEnd);
  const before = new Set(all.filter((e) => e.date < since).map((e) => flavour(e.drink)));
  const flavours = new Set(entries.map((e) => flavour(e.drink)));
  const best = Math.max(0, ...top.map((t) => ratings[t.drink.id] ?? 0));
  return {
    ...sums,
    litres: entries.reduce((sum, e) => sum + (e.drink.ml * e.fraction) / 1000, 0),
    days,
    top,
    dearest: top.reduce((a, b) => (b.price > a.price ? b : a)),
    skipped: entries.reduce(
      (sum, { drink: d, fraction }) =>
        sum + (d.sugar === 0 ? ((regular[kindOf(d) ?? ''] ?? 0) * d.ml * fraction) / 100 : 0),
      0,
    ),
    bars,
    strongest: highest('caffeine'),
    busiest: highest('count'),
    weekday: most(entries, (e) => new Date(e.date + 'T12:00').getDay())!,
    hour: Number(most(entries, (e) => e.time.slice(0, 2))),
    flavours: flavours.size,
    fresh: before.size ? [...flavours].filter((f) => !before.has(f)).length : 0,
    best:
      best >= 4
        ? top.find((t) => ratings[t.drink.id] === best)!.drink
        : (undefined as Drink | undefined),
    // Part of a month against a whole one would always look like less.
    change: done && earlier.length ? sums.price - totals(earlier).price : undefined,
  };
}
export type Recap = NonNullable<ReturnType<typeof recap>>;
