import { expect, test } from 'bun:test';
import { demoEntries } from '../src/lib/demo';
import { drinks, totals, day } from '../src/lib/drinks';

test('a partial can scales nutrition, not the actual price', () => {
  const drink = drinks.find((d) => d.id === 'pink-xl')!;
  const entry = { id: 'a', drink, fraction: 0.5, price: 359, date: '2026-12-26', time: '14:45' };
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

import {
  bedtimeFor,
  caffeineCurve,
  caffeineLevel,
  dayLevel,
  series,
  span,
} from '../src/lib/insights';
const entry = {
  id: 'a',
  drink: drinks[8],
  fraction: 0.5,
  price: 320,
  date: '2026-12-25',
  time: '22:00',
};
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
const habits = { halfLife: 5, bedtime: '23:30', limit: 400 };
const at = (s: string) => new Date(s).getTime();
test('the same can is fine in the morning and not at night', () => {
  const level = (time: string, mg = 105) => caffeineLevel(mg, at(`2026-12-26T${time}`), habits);
  expect(level('10:00').level).toBe('ok');
  expect(level('18:30')).toMatchObject({ left: 52.5, level: 'warn' });
  expect(level('23:30').level).toBe('high');
  expect(level('02:00').level).toBe('high');
  expect(level('08:00', 200)).toMatchObject({ sleep: 'ok', level: 'warn' });
  expect(level('08:00', 400).level).toBe('high');
});
test('bedtime is the next one, or last night while it is still night', () => {
  expect(bedtimeFor(at('2026-12-26T12:00'), '23:30')).toBe(at('2026-12-26T23:30'));
  expect(bedtimeFor(at('2026-12-26T03:00'), '23:30')).toBe(at('2026-12-25T23:30'));
  expect(bedtimeFor(at('2026-12-26T06:00'), '23:30')).toBe(at('2026-12-26T23:30'));
  expect(bedtimeFor(at('2026-12-26T22:00'), '01:00')).toBe(at('2026-12-27T01:00'));
  expect(bedtimeFor(at('2026-12-26T00:30'), '01:00')).toBe(at('2026-12-26T01:00'));
});
test('the curve can run on to bedtime without changing the figure for now', () => {
  const now = new Date('2026-12-26T03:00');
  const plain = caffeineCurve([entry], now, 5);
  const longer = caffeineCurve([entry], now, 5, at('2026-12-26T08:00'));
  expect(longer.remaining).toBe(plain.remaining);
  expect(longer.points[longer.current].label).toBe('03:00');
  expect(longer.points.at(-1)).toMatchObject({ x: 1, value: 20 });
});
test('daily intake is coloured against the limit', () => {
  expect([299, 300, 400, 401].map((mg) => dayLevel(mg, 400))).toEqual([
    'ok',
    'warn',
    'warn',
    'high',
  ]);
});
