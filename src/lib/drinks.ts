import type { Drink, Entry } from './records';
export type { Drink, Entry };
export const tallBottle = (d: Drink) =>
  d.ml > 400 && (d.pack ? d.pack === 'bottle' : d.brand === 'Paper Boat');
function pack(
  id: string,
  brand: string,
  name: string,
  ml: number,
  price: number,
  caffeine: number,
  sugar: number,
  colour: string,
  more: Partial<Drink> = {},
): Drink {
  return { id, brand, name, ml, price, caffeine, sugar, colour, ...more };
}
export const drinks = [
  pack('white', 'Monster', 'Ultra White', 350, 125, 105, 0, '#f2f4f3', { origin: 'India' }),
  pack('diet', 'Coca-Cola', 'Diet Coke', 330, 50, 33, 0, '#d5d8dc'),
  pack('lime', 'Paper Boat', 'Cranberry Lime', 600, 60, 0, 0, '#be1853'),
  pack('red', 'Coca-Cola', 'Coke', 300, 40, 29, 32, '#ed1226'),
  pack('black', 'Monster', 'Original', 350, 125, 105, 38, '#18191b', { origin: 'India' }),
  pack('pink', 'Monster', 'Pipeline Punch', 350, 125, 105, 30, '#ff90b0', { origin: 'India' }),
  pack('zero', 'Coca-Cola', 'Coke Zero', 300, 40, 29, 0, '#1d1a21'),
  pack('mango', 'Monster', 'Mango Loco', 500, 370, 160, 55, '#009abb', { origin: 'Import' }),
  pack('white-xl', 'Monster', 'Ultra White', 500, 360, 160, 0, '#f2f4f3', { origin: 'Import' }),
  pack('pink-xl', 'Monster', 'Pipeline Punch', 500, 370, 160, 43, '#ff90b0', { origin: 'Import' }),
  pack('apple', 'Paper Boat', 'Green Apple', 250, 20, 0, 0, '#7aa926'),
  pack('peach', 'Monster', 'Peachy Keen', 500, 360, 160, 0, '#ffba83', { origin: 'Import' }),
  pack('berry', 'Monster', 'Strawberry Dreams', 500, 360, 160, 0, '#f8a2c7', { origin: 'Import' }),
];
export function day(offset = 0, from = new Date()) {
  const d = new Date(from);
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}
export function totals(entries: Pick<Entry, 'drink' | 'price' | 'fraction'>[]) {
  return entries.reduce(
    (t, e) => ({
      count: t.count + 1,
      price: t.price + e.price,
      sugar: t.sugar + e.drink.sugar * e.fraction,
      caffeine: t.caffeine + e.drink.caffeine * e.fraction,
    }),
    { count: 0, price: 0, sugar: 0, caffeine: 0 },
  );
}
export function number(value: number) {
  return value.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}
