import { expect, test } from 'bun:test';
import { drinks, type Entry } from '../src/lib/drinks';
import { byHour, rhythm } from '../src/lib/patterns';
import { bounds, recap, shift } from '../src/lib/recap';

let id = 0;
const log = (drink: string, date: string, time = '16:00', fraction = 1): Entry => {
  const d = drinks.find((x) => x.id === drink)!;
  return { id: String(++id), drink: d, price: d.price, fraction, date, time };
};
const today = new Date('2026-12-26T18:00');

test('periods cross year ends and leap days', () => {
  expect(bounds('2028-02')).toEqual(['2028-02-01', '2028-02-29']);
  expect([shift('2026-01', -1), shift('2026-12', 1), shift('2026', -1)]).toEqual([
    '2025-12',
    '2027-01',
    '2025',
  ]);
});
test('a month adds up, and partial cans count as partial', () => {
  const all = [
    log('white', '2026-11-20'),
    log('white', '2026-11-21'),
    log('red', '2026-11-21', '16:30'),
    log('redbull', '2026-11-30', '09:00', 0.5),
    log('red', '2026-10-31'),
  ];
  const r = recap(all, '2026-11', today, { white: 5 })!;
  expect(r).toMatchObject({ count: 4, price: 415, caffeine: 276.5, days: 30, hour: 16 });
  expect(r.litres).toBeCloseTo(1.125);
  expect(r.sugar).toBeCloseTo(45.75);
  // Two 350 ml cans at 11 g per 100 ml.
  expect(r.skipped).toBeCloseTo(77);
  expect(r.top[0]).toMatchObject({ count: 2, price: 250 });
  expect(r.busiest).toMatchObject({ date: '2026-11-21', count: 2 });
  expect(r).toMatchObject({ flavours: 3, fresh: 2, change: 375 });
  expect(r.best?.id).toBe('white');
  expect(r.bars.length).toBe(30);
  expect(r.bars[20]).toBe(134);
});
test('an unfinished month averages over the days so far and is not compared', () => {
  const r = recap([log('white', '2026-12-17'), log('red', '2026-11-02')], '2026-12', today)!;
  expect(r).toMatchObject({ days: 26, change: undefined, best: undefined });
  expect(recap([log('white', '2026-12-17')], '2026-12', today)!.days).toBe(10);
  expect(recap([], '2026-12', today)).toBeUndefined();
});
test('sizes of one flavour count together', () => {
  const all = [
    log('white', '2026-12-01'),
    log('white-xl', '2026-12-02'),
    log('white-xl', '2026-12-03'),
  ];
  const r = recap([...all, log('red', '2026-12-03')], '2026-12', today)!;
  expect(r.top.length).toBe(2);
  expect(r.top[0]).toMatchObject({ count: 3, price: 845, drink: { id: 'white-xl' } });
});
test('a year has twelve bars', () => {
  const r = recap([log('white', '2026-01-31'), log('white', '2026-12-01')], '2026', today)!;
  expect(r.bars).toEqual([105, ...Array(10).fill(0), 105]);
});
test('rhythm counts whole days off, up to the end of the range', () => {
  const all = [
    log('white', '2026-12-01', '23:59'),
    log('red', '2026-12-05'),
    log('red', '2026-12-05'),
  ];
  expect(rhythm(all, '2026-12-07')).toEqual({ days: 2, of: 7, every: 4, longest: 3 });
  expect(rhythm(all, '2026-12-20')!.longest).toBe(15);
  expect(rhythm([], '2026-12-20')).toBeUndefined();
  expect(byHour(all).map((p) => p.value)[23]).toBe(1);
});
test('every listed drink has a photo in the app and sensible figures', async () => {
  for (const d of drinks) {
    expect(await Bun.file(`static/packs/${d.id}.webp`).exists()).toBe(true);
    expect(d.kind).toBeDefined();
    if (d.calories && !['Coffee'].includes(d.kind!))
      expect(d.calories).toBeGreaterThan(d.sugar * 3);
  }
});
