import { expect, test } from 'bun:test';
import { drinks, totals, demoEntries, day } from '../src/lib/demo';

test('a partial can scales nutrition, not the actual price', () => {
  const drink = drinks.find((d) => d.id === 'pink-xl')!;
  const entry = { drink, fraction: 0.5, price: 359, date: '2026-12-26', time: '14:45' };
  expect(totals([entry])).toEqual({ count: 1, caffeine: 80, price: 359, sugar: 21.5 });
  expect(totals([])).toEqual({ count: 0, caffeine: 0, price: 0, sugar: 0 });
});

test('local calendar days cross the year boundary at local midnight', () => {
  const now = new Date(2026, 0, 1, 0, 15);
  expect(day(-1, now)).toBe('2025-12-31');
  const current = demoEntries(now).filter((e) => e.date === day(0, now));
  expect(current.every((e) => e.time <= '00:15')).toBe(true);
  expect(totals(current)).toEqual({ count: 3, caffeine: 138, sugar: 0, price: 235 });
});

test('the two Pipeline Punch sizes and Paper Boat flavours stay distinct', () => {
  expect(new Set(drinks.map((d) => d.id)).size).toBe(drinks.length);
  expect(drinks.filter((d) => d.name === 'Pipeline Punch').map((d) => d.ml)).toEqual([350, 500]);
  expect(drinks.find((d) => d.name === 'Cranberry Lime')).toMatchObject({ ml: 600, price: 60 });
  expect(drinks.find((d) => d.name === 'Green Apple')).toMatchObject({ ml: 250, price: 20 });
});

import { caffeineCurve, series, span } from '../src/lib/insights';
const entry = { drink: drinks[8], fraction: 0.5, price: 320, date: '2026-12-25', time: '22:00' };
test('midnight does not reset caffeine and a half can decays over five hours', () => {
  const now = new Date('2026-12-26T03:00');
  const result = caffeineCurve([entry, { ...entry, date: '2026-12-26' }], now, 5);
  expect(result.intake).toBe(80);
  expect(result.remaining).toBe(40);
  expect(result.points[0].value).toBe(0);
  expect(result.points.at(-1)?.value).toBe(40);
});
test('old caffeine still contributes without counting towards rolling intake', () => {
  const result = caffeineCurve([entry], new Date('2026-12-26T22:00'), 6);
  expect(result.intake).toBe(0);
  expect(result.remaining).toBe(5);
  expect(result.points[0].value).toBe(80);
});
test('daily, hourly and grouped totals include empty intervals and the last day', () => {
  const entries = [entry, { ...entry, date: '2026-12-26' }];
  expect(series(entries, entry.date, entry.date, 'caffeine')[22].value).toBe(80);
  expect(series(entries, '2026-12-24', '2026-12-26', 'price').map((p) => p.value)).toEqual([
    0, 320, 320,
  ]);
  expect(
    series(entries, '2026-01-01', '2026-12-26', 'count').reduce((a, p) => a + p.value, 0),
  ).toBe(2);
});
test('date ranges name one day once and show both years when they differ', () => {
  expect(span('2026-12-26', '2026-12-26')).toBe('26 Dec 2026');
  expect(span('2026-11-27', '2026-12-26')).toBe('27 Nov – 26 Dec 2026');
  expect(span('2024-05-01', '2026-12-26')).toBe('1 May 2024 – 26 Dec 2026');
});
test('an all-time range over several years keeps every drink and labels the years', () => {
  const points = series(
    [entry, { ...entry, date: '2024-05-01' }],
    '2024-05-01',
    '2026-12-26',
    'count',
  );
  expect(points.length).toBeLessThanOrEqual(31);
  expect(points.reduce((a, p) => a + p.value, 0)).toBe(2);
  expect(points[0].label).toContain('2024');
});
