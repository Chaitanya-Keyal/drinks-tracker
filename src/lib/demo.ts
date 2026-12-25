// Illustrative data for the design review, not a verified nutrition catalogue.
export type Drink = {
  id: string;
  brand: string;
  name: string;
  ml: number;
  price: number;
  caffeine: number;
  sugar: number;
  colour: string;
  ink: string;
};
function pack(
  id: string,
  brand: string,
  name: string,
  ml: number,
  price: number,
  caffeine: number,
  sugar: number,
  colour: string,
  ink = 'white',
): Drink {
  return { id, brand, name, ml, price, caffeine, sugar, colour, ink };
}
export const drinks = [
  pack('white', 'Monster', 'Ultra White', 350, 125, 105, 0, '#f2f4f3', '#22272a'),
  pack('diet', 'Coca-Cola', 'Diet Coke', 300, 40, 30, 0, '#d5d8dc', '#d40e26'),
  pack('lime', 'Paper Boat', 'Cranberry Lime', 600, 60, 0, 0, '#be1853'),
  pack('red', 'Coca-Cola', 'Coke', 300, 40, 29, 32, '#ed1226'),
  pack('black', 'Monster', 'Original', 350, 125, 105, 38, '#18191b', '#a4ea31'),
  pack('pink', 'Monster', 'Pipeline Punch', 350, 125, 105, 30, '#ff90b0', '#82213f'),
  pack('zero', 'Coca-Cola', 'Coke Zero', 300, 40, 29, 0, '#1d1a21', '#ff3241'),
  pack('mango', 'Monster', 'Mango Loco', 500, 370, 160, 55, '#009abb', '#ffcb50'),
  pack('white-xl', 'Monster', 'Ultra White', 500, 360, 160, 0, '#f2f4f3', '#22272a'),
  pack('pink-xl', 'Monster', 'Pipeline Punch', 500, 370, 160, 43, '#ff90b0', '#82213f'),
  pack('apple', 'Paper Boat', 'Green Apple', 250, 20, 0, 0, '#7aa926'),
  pack('peach', 'Monster', 'Peachy Keen', 500, 360, 160, 0, '#ffba83', '#883420'),
  pack('berry', 'Monster', 'Strawberry Dreams', 500, 360, 160, 0, '#f8a2c7', '#811441'),
];
export type Entry = { drink: Drink; price: number; fraction: number; date: string; time: string };
export function day(offset = 0, from = new Date()) {
  const d = new Date(from);
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}
export function demoEntries(today: Date): Entry[] {
  const sample = (index: number, days: number, time: string) => {
    const drink = drinks[index];
    return { drink, date: day(-days, today), time, fraction: 1, price: drink.price };
  };
  // Keep the example timeline behind the next tap, even early in the morning.
  const elapsed = today.getHours() * 60 + today.getMinutes();
  const entries = [2, 0, 1].map((index, i) => {
    const minutes = Math.max(0, elapsed - [15, 145, 295][i]);
    return sample(
      index,
      0,
      `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`,
    );
  });
  for (let n = 1; n < 90; n++) {
    for (let j = 0; j < [2, 1, 3, 2, 4, 1, 0, 2][n % 8]; j++) {
      entries.push(
        sample([1, 2, 0, 5, 1, 6, 0, 7, 8, 1, 4, 3, 0][(n * 3 + j) % 13], n, `${10 + j * 3}:15`),
      );
    }
  }
  return entries;
}
export function totals(entries: Entry[]) {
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
