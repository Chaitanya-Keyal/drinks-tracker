import { day, number, totals, type Entry } from './demo';
export const metrics = { count: 'Drinks', caffeine: 'Caffeine', sugar: 'Sugar', price: 'Spent' };
export type Metric = keyof typeof metrics;
export const format = (v: number, m: Metric) =>
  (m === 'price' ? '₹' : '') +
  number(v) +
  { caffeine: ' mg', sugar: ' g', price: '', count: '' }[m];
export const shortDate = (s: string) =>
  new Date(s + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
// "26 Dec 2026", "27 Nov – 26 Dec 2026", or both years when they differ.
export function span(since: string, until: string) {
  const year = (s: string) => ' ' + s.slice(0, 4);
  if (since === until) return shortDate(until) + year(until);
  return `${shortDate(since)}${since.slice(0, 4) === until.slice(0, 4) ? '' : year(since)} – ${shortDate(until)}${year(until)}`;
}
export type Point = { x: number; value: number; label: string };
const hour = 3600000;
const clock = (date: number) => new Date(date).toTimeString().slice(0, 5);

// A moving window (not local midnight). Earlier doses still affect the first point.
export function caffeineCurve(entries: Entry[], now: Date, halfLife: number) {
  const end = now.getTime(),
    start = end - 24 * hour;
  const doses = entries
    .map((e) => ({
      at: new Date(e.date + 'T' + e.time).getTime(),
      mg: e.fraction * e.drink.caffeine,
    }))
    .filter((d) => d.mg > 0 && d.at <= end)
    .sort((a, b) => a.at - b.at);
  let remaining = 0,
    intake = 0,
    last = start;
  const points: Point[] = [];
  function sample(at: number) {
    remaining *= 2 ** (-(at - last) / (hour * halfLife));
    last = at;
    points.push({ x: (at - start) / (24 * hour), label: clock(at), value: Math.round(remaining) });
  }
  for (const d of doses)
    if (d.at <= start) remaining += d.mg * 2 ** (-(start - d.at) / (hour * halfLife));
  const inside = doses.filter((d) => d.at > start);
  let i = 0;
  for (let step = 0; step <= 96; step++) {
    const at = start + (step * hour) / 4;
    while (i < inside.length && inside[i].at <= at) {
      const dose = inside[i++];
      sample(dose.at);
      remaining += dose.mg;
      intake += dose.mg;
      sample(dose.at);
    }
    sample(at);
  }
  return { points, intake, remaining: Math.round(remaining) };
}

// Date-only keys are calendar days, including across DST transitions.
export function series(entries: Entry[], since: string, until: string, metric: Metric) {
  const days = (Date.parse(until) - Date.parse(since)) / 86400000 + 1;
  if (!(days > 0)) return [];
  const hourly = days === 1;
  const step = days <= 31 ? 1 : days <= 180 ? 7 : Math.ceil(days / 24);
  const length = hourly ? 24 : Math.ceil(days / step);
  const from = new Date(since + 'T12:00');
  // Past a year, a day and month alone would be ambiguous.
  const name = (s: string) =>
    days > 366
      ? new Date(s + 'T12:00').toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
      : shortDate(s);
  const buckets = Array.from({ length }, () => [] as Entry[]);
  for (const e of entries) {
    if (e.date < since || e.date > until) continue;
    const index = hourly
      ? Number(e.time.slice(0, 2))
      : Math.floor((Date.parse(e.date) - Date.parse(since)) / 86400000 / step);
    buckets[index].push(e);
  }
  return buckets.map((bucket, i) => {
    const first = name(day(i * step, from)),
      last = name(day(Math.min(days - 1, (i + 1) * step - 1), from));
    return {
      x: i / Math.max(1, length - 1),
      label: hourly
        ? String(i).padStart(2, '0') + ':00'
        : first === last
          ? first
          : `${first} – ${last}`,
      value: totals(bucket)[metric],
    };
  });
}
