import { day, drinks, type Entry } from './drinks';
// Sample history for trying the app without an account.
export function demoEntries(today: Date): Entry[] {
  let id = 0;
  const sample = (index: number, days: number, time: string) => {
    const drink = drinks[index];
    return {
      id: `demo-${++id}`,
      drink,
      date: day(-days, today),
      time,
      fraction: 1,
      price: drink.price,
    };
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
  // A repeatable irregular sample, so changing the range doesn't regenerate history.
  let seed = 11;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  }
  for (let n = 1; n < 90; n++) {
    for (let j = 0, count = Math.round(random() * 4); j < count; j++) {
      entries.push(
        sample(
          [1, 2, 0, 5, 1, 6, 0, 7, 8, 1, 4, 3, 0][Math.floor(random() * 13)],
          n,
          `${10 + j * 3}:15`,
        ),
      );
    }
  }
  return entries;
}
