import './fake-services';
import { expect, spyOn, test } from 'bun:test';
import { drinks } from '../src/lib/drinks';
import { ask, Photo, readLabel, readPack } from '../src/lib/server/photo';

const image = 'data:image/jpeg;base64,AAAA';
const vision = (...models: string[]) => ({ url: 'https://vision.test/v1/', key: 'k', models });

test('label numbers become whole-pack numbers, and unread ones stay empty', () => {
  const label = { ml: 350, per: 100, caffeine: 30, sugar: 0, calories: null, sodium: 78.9 };
  expect(readLabel({ ...label, name: ' Ultra ', colour: 'white', kind: 'Beer' })).toEqual({
    ml: 350,
    name: 'Ultra',
    caffeine: 105,
    sugar: 0,
    sodium: 276,
  });
  // Without knowing what the numbers are for, a guess would be worse than nothing.
  expect(readLabel({ ml: 350, caffeine: 30 })).toEqual({ ml: 350 });
});
test('only drinks from the list can match', () => {
  const reply = { matches: ['peach', 'made-up', 'peach', 'berry'], brand: 'Monster', name: null };
  expect(readPack(reply, drinks)).toEqual({
    matches: ['peach', 'berry'],
    seen: { brand: 'Monster' },
  });
});
test('a backup model answers when the first fails, without logging the provider’s reply', async () => {
  const warn = spyOn(console, 'warn').mockImplementation(() => {});
  const found = await ask(vision('broken', 'good'), { mode: 'pack', image }, drinks);
  expect(found.matches).toEqual(['peach', 'berry']);
  expect(JSON.stringify(warn.mock.calls)).not.toContain('secret');
  expect(ask(vision('broken'), { mode: 'pack', image }, drinks)).rejects.toThrow();
  // A label is never read by the backup.
  expect(ask(vision('broken', 'good'), { mode: 'label', image }, drinks)).rejects.toThrow();
  warn.mockRestore();
});
test('only reasonably sized pictures are accepted', () => {
  const ok = (value: string) => Photo.safeParse({ mode: 'pack', image: value }).success;
  expect([ok(image), ok('https://example.com/a.jpg'), ok('data:text/html;base64,AAAA')]).toEqual([
    true,
    false,
    false,
  ]);
  expect(ok(image + 'A'.repeat(500_000))).toBe(false);
});
