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
  expect(totals(current)).toEqual({ count: 3, caffeine: 135, sugar: 0, price: 225 });
});

test('the two Pipeline Punch sizes and Paper Boat flavours stay distinct', () => {
  expect(new Set(drinks.map((d) => d.id)).size).toBe(drinks.length);
  expect(drinks.filter((d) => d.name === 'Pipeline Punch').map((d) => d.ml)).toEqual([350, 500]);
  expect(drinks.find((d) => d.name === 'Cranberry Lime')).toMatchObject({ ml: 600, price: 60 });
  expect(drinks.find((d) => d.name === 'Green Apple')).toMatchObject({ ml: 250, price: 20 });
});
