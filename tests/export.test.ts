import { expect, test } from 'bun:test';
import { drinks } from '../src/lib/drinks';
import { csv } from '../src/lib/export';

test('spreadsheet export scales to what was drunk and can’t smuggle in a formula', () => {
  const drink = { ...drinks[0], name: '=HYPERLINK("x")', brand: 'A, B' };
  const text = csv([
    { id: 'a', drink, price: 125, fraction: 0.5, date: '2026-12-26', time: '14:45' },
  ]);
  expect(text.split('\r\n')[1]).toBe(
    '2026-12-26,14:45,"A, B","\'=HYPERLINK(""x"")",175,52.5,0,125',
  );
});
