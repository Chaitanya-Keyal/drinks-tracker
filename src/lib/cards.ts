import { asset } from '$app/paths';
import { number, packSize, type Drink } from './drinks';
import { shortDate } from './insights';
import { isYear, periodName, shift, type Recap } from './recap';

// Recap cards are drawn on canvas, so what's on screen is exactly the picture that's shared.
export const WIDTH = 1080,
  HEIGHT = 1350;
const EDGE = 84,
  INSIDE = WIDTH - EDGE * 2;
type Context = CanvasRenderingContext2D;
type Packs = Map<string, HTMLImageElement>;
export type Card = { name: string; text: string; draw: (c: Context, packs: Packs) => void };
type Style = { size: number; weight?: number; max?: number; right?: boolean; faint?: boolean };

const white = '#fff',
  ink = '#191e1e';
const once = (n: number) => (n === 1 ? 'once' : `${number(n)} times`);
const whole = (n: number) => number(Math.round(n));

function write(c: Context, s: string, x: number, y: number, style: Style) {
  let { size, weight = 800, max = INSIDE } = style;
  const set = () => {
    c.font = `${weight} ${size}px 'DM Sans Variable', system-ui, sans-serif`;
    c.letterSpacing = `${size * (weight > 700 ? -0.045 : -0.02)}px`;
  };
  set();
  while (c.measureText(s).width > max && size > 20) {
    size -= 2;
    set();
  }
  c.textAlign = style.right ? 'right' : 'left';
  c.globalAlpha = style.faint ? 0.72 : 1;
  c.fillText(s, x, y);
  c.globalAlpha = 1;
  return c.measureText(s).width;
}
/** Stands on `floor`, centred on `x`, `scale` px to a mm. */
function pack(c: Context, packs: Packs, d: Drink, x: number, floor: number, scale: number) {
  const [tall, wide] = packSize(d).map((mm) => mm * scale);
  const image = packs.get(d.id);
  c.save();
  c.shadowColor = '#0005';
  c.shadowBlur = 22;
  c.shadowOffsetY = 8;
  if (image) c.drawImage(image, x - wide / 2, floor - tall, wide, tall);
  else {
    c.fillStyle = '#b6bdbc';
    c.beginPath();
    c.roundRect(x - wide / 2, floor - tall, wide, tall, wide * 0.14);
    c.fill();
    c.shadowColor = 'transparent';
    c.fillStyle = d.colour;
    c.fillRect(x - wide / 2, floor - tall * 0.95, wide, tall * 0.9);
  }
  c.restore();
}
function rings(c: Context, x: number, y: number, radius: number, colour: string) {
  c.save();
  c.translate(x, y);
  c.rotate(-0.16);
  c.strokeStyle = colour;
  c.lineWidth = 9;
  for (let r = radius; r > 0; r -= 38) {
    c.beginPath();
    c.ellipse(r * 0.02, 0, r, r * 0.84, 0, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
}
export async function loadPacks(drinks: Drink[]): Promise<Packs> {
  const packs: Packs = new Map();
  await Promise.all([
    document.fonts.load("800 40px 'DM Sans Variable'"),
    ...drinks.map(async (d) => {
      const image = new Image();
      image.src = asset(`packs/${d.id}.webp` as Parameters<typeof asset>[0]);
      // Drinks you added have no photo and get a plain can.
      await image.decode().then(
        () => packs.set(d.id, image),
        () => {},
      );
    }),
  ]);
  return packs;
}
export const cardDrinks = (r: Recap) => [r.dearest.drink, ...r.top.slice(0, 5).map((t) => t.drink)];

export function cards(r: Recap, period: string): Card[] {
  const name = periodName(period);
  const [first] = r.top;
  const list: Card[] = [];
  function card(
    title: string,
    text: string,
    colours: [background: string, text: string],
    draw: Card['draw'],
  ) {
    list.push({
      name: title,
      text,
      draw(c, packs) {
        [c.fillStyle] = colours;
        c.fillRect(0, 0, WIDTH, HEIGHT);
        c.fillStyle = colours[1];
        write(c, 'Pulltab', EDGE, HEIGHT - 66, { size: 38 });
        const when = isYear(period) ? name : `${name} ${period.slice(0, 4)}`;
        write(c, when, WIDTH - EDGE, HEIGHT - 66, {
          size: 34,
          weight: 600,
          right: true,
          faint: true,
        });
        draw(c, packs);
      },
    });
  }
  const label = (c: Context, s: string) =>
    write(c, s, EDGE, 150, { size: 46, weight: 650, faint: true });

  const drinks = r.count === 1 ? 'drink' : 'drinks';
  card(
    'Overview',
    `${name}: ${r.count} ${drinks}, ${number(Number(r.litres.toFixed(1)))} litres`,
    ['#bd3a13', white],
    (c, packs) => {
      write(c, name, EDGE - 6, 225, { size: 176 });
      if (!isYear(period))
        write(c, period.slice(0, 4), EDGE, 300, { size: 54, weight: 600, faint: true });
      // Most drunk in the middle, like the podium on the stats page.
      const [a, b, d, e, f] = r.top.map((t) => t.drink);
      const row = [e, b, a, d, f].filter(Boolean);
      const sizes = row.map(packSize);
      const wide = sizes.reduce((sum, s) => sum + s[1], 0) + (row.length - 1) * 9;
      const scale = Math.min(INSIDE / wide, 500 / Math.max(...sizes.map((s) => s[0])));
      const floor = 890;
      c.fillStyle = '#ffffff3d';
      c.fillRect(0, floor, WIDTH, 12);
      let x = (WIDTH - wide * scale) / 2;
      row.forEach((drink, i) => {
        const half = (sizes[i][1] * scale) / 2;
        pack(c, packs, drink, x + half, floor, scale);
        x += half * 2 + 9 * scale;
      });
      c.fillStyle = white;
      const width = write(c, whole(r.count), EDGE - 6, 1090, { size: 200, max: INSIDE - 240 });
      write(c, drinks, EDGE + width + 18, 1090, { size: 70 });
      write(c, `${number(Number(r.litres.toFixed(1)))} litres`, EDGE, 1170, {
        size: 54,
        weight: 600,
      });
    },
  );
  card(
    'Most drunk',
    `Most drunk: ${first.drink.brand} ${first.drink.name}, ${once(first.count)}`,
    ['#ff9867', ink],
    (c, packs) => {
      label(c, 'Most drunk');
      write(c, first.drink.name, EDGE - 4, 265, { size: 124 });
      rings(c, WIDTH / 2, 680, 450, '#ffffff66');
      const [tall] = packSize(first.drink);
      pack(c, packs, first.drink, WIDTH / 2, 1010, 640 / Math.max(tall, 150));
      c.fillStyle = ink;
      write(c, once(first.count), EDGE - 4, 1150, { size: 110, max: 640 });
      write(c, '₹' + whole(first.price), WIDTH - EDGE, 1150, {
        size: 64,
        weight: 650,
        right: true,
        max: 280,
      });
    },
  );
  if (r.top.length > 2) {
    const five = r.top.slice(0, 5);
    const title = `Top ${['three', 'four', 'five'][five.length - 3]}`;
    card(
      title,
      `${title}: ${five.map((t) => `${t.drink.name} ${t.count}`).join(', ')}`,
      [ink, white],
      (c, packs) => {
        write(c, title, EDGE - 4, 210, { size: 124 });
        five.forEach((t, i) => {
          const y = 460 + i * 186;
          pack(c, packs, t.drink, EDGE + 40, y, 160 / Math.max(packSize(t.drink)[0], 168));
          c.fillStyle = white;
          write(c, t.drink.name, EDGE + 125, y - 72, { size: 54, max: 610 });
          write(c, whole(t.count), WIDTH - EDGE, y - 72, { size: 60, right: true, max: 160 });
          c.fillStyle = '#ffffff24';
          c.fillRect(EDGE + 125, y - 42, INSIDE - 125, 14);
          c.fillStyle = '#ed7244';
          c.beginPath();
          c.roundRect(
            EDGE + 125,
            y - 42,
            ((INSIDE - 125) * t.count) / five[0].count,
            14,
            [0, 7, 7, 0],
          );
          c.fill();
        });
      },
    );
  }
  if (r.price > 0) {
    const less = r.change !== undefined && Math.round(r.change) !== 0;
    const change = less
      ? `₹${whole(Math.abs(r.change!))} ${r.change! < 0 ? 'less' : 'more'} than ${periodName(shift(period, -1))}`
      : '';
    card(
      'Spent',
      [`Spent ₹${whole(r.price)}`, `₹${whole(r.price / r.count)} a drink`, change]
        .filter(Boolean)
        .join(', '),
      ['#d3e5e8', ink],
      (c, packs) => {
        label(c, 'Spent');
        write(c, '₹' + whole(r.price), EDGE - 8, 370, { size: 230 });
        write(c, `₹${whole(r.price / r.count)} a drink`, EDGE, 470, { size: 60, weight: 650 });
        if (change) write(c, change, EDGE, 545, { size: 48, weight: 600, faint: true });
        const { drink, price } = r.dearest;
        c.fillStyle = '#ffffff80';
        c.fillRect(0, 1150, WIDTH, 12);
        pack(c, packs, drink, WIDTH - EDGE - 130, 1150, 500 / Math.max(packSize(drink)[0], 150));
        c.fillStyle = ink;
        write(c, 'Biggest spend', EDGE, 890, { size: 44, weight: 600, faint: true });
        write(c, drink.name, EDGE, 965, { size: 72, max: 590 });
        write(c, '₹' + whole(price), EDGE, 1045, { size: 60, weight: 650, max: 590 });
      },
    );
  }
  if (r.caffeine > 0) {
    const peak = `${whole(r.strongest.caffeine)} mg on ${shortDate(r.strongest.date)}`;
    card(
      'Caffeine',
      `Caffeine: ${whole(r.caffeine)} mg, ${whole(r.caffeine / r.days)} mg a day, most in a day ${peak}`,
      ['#f6c445', ink],
      (c) => {
        label(c, 'Caffeine');
        const width = write(c, whole(r.caffeine), EDGE - 8, 360, { size: 220, max: INSIDE - 150 });
        write(c, 'mg', EDGE + width + 14, 360, { size: 80 });
        write(c, `${whole(r.caffeine / r.days)} mg a day`, EDGE, 460, { size: 60, weight: 650 });
        const top = Math.max(...r.bars);
        const step = INSIDE / r.bars.length;
        const floor = 1030;
        r.bars.forEach((mg, i) => {
          const tall = (mg / top) * 440;
          c.fillStyle = mg === top ? '#bd3a13' : ink;
          c.beginPath();
          c.roundRect(EDGE + i * step + 3, floor - tall, step - 6, tall, [6, 6, 0, 0]);
          c.fill();
        });
        c.fillStyle = ink;
        c.fillRect(EDGE, floor, INSIDE, 4);
        const ends = isYear(period) ? ['Jan', 'Dec'] : ['1', String(r.bars.length)];
        write(c, ends[0], EDGE, floor + 48, { size: 34, weight: 600, faint: true });
        write(c, ends[1], WIDTH - EDGE, floor + 48, {
          size: 34,
          weight: 600,
          right: true,
          faint: true,
        });
        write(c, `Most in a day: ${peak}`, EDGE, 1170, { size: 46, weight: 650 });
      },
    );
  }
  if (r.sugar + r.skipped > 0) {
    const skipped = r.skipped >= 1 ? `About ${whole(r.skipped)} g skipped with zero sugar` : '';
    card(
      'Sugar',
      [`Sugar: ${whole(r.sugar)} g`, skipped].filter(Boolean).join(', '),
      ['#ffb3c7', ink],
      (c) => {
        label(c, 'Sugar');
        const width = write(c, whole(r.sugar), EDGE - 8, 360, { size: 220, max: INSIDE - 120 });
        write(c, 'g', EDGE + width + 14, 360, { size: 80 });
        if (skipped) write(c, skipped, EDGE, 455, { size: 50, weight: 650 });
        // Cubes: filled for sugar that was drunk, outlined for what was skipped.
        const unit =
          [5, 10, 20, 50, 100, 200, 500, 1000].find((g) => (r.sugar + r.skipped) / g <= 98) ?? 2000;
        const had = Math.round(r.sugar / unit);
        const all = Math.min(98, had + Math.round(r.skipped / unit));
        const cell = INSIDE / 14;
        for (let i = 0; i < all; i++) {
          const x = EDGE + (i % 14) * cell,
            y = 560 + Math.floor(i / 14) * cell;
          c.beginPath();
          c.roundRect(x + 6, y + 6, cell - 12, cell - 12, 9);
          if (i < had) {
            c.fillStyle = white;
            c.fill();
          } else {
            c.strokeStyle = '#191e1e59';
            c.lineWidth = 3;
            c.stroke();
          }
        }
        c.fillStyle = ink;
        write(c, `One cube is ${number(unit)} g`, EDGE, 1170, {
          size: 40,
          weight: 600,
          faint: true,
        });
      },
    );
  }
  const weekday = new Date(2026, 1, 1 + r.weekday).toLocaleDateString('en-GB', { weekday: 'long' });
  const hour = `${r.hour % 12 || 12} ${r.hour < 12 ? 'am' : 'pm'}`;
  const facts: [string, string][] = [
    [
      'Busiest day',
      `${shortDate(r.busiest.date)}, ${r.busiest.count} ${r.busiest.count === 1 ? 'drink' : 'drinks'}`,
    ],
    ['Flavours', r.fresh ? `${r.flavours}, ${r.fresh} new` : String(r.flavours)],
  ];
  if (r.best) facts.push(['Top rated', r.best.name]);
  card(
    'Usual time',
    [`Usually ${weekday}s, around ${hour}`, ...facts.map((f) => f.join(': '))].join(', '),
    ['#17594d', white],
    (c) => {
      label(c, 'Usually');
      write(c, weekday + 's', EDGE - 6, 320, { size: 176 });
      write(c, `around ${hour}`, EDGE, 425, { size: 76, weight: 650 });
      facts.forEach(([what, value], i) => {
        const y = 690 + i * 185;
        c.fillStyle = '#ffffff40';
        c.fillRect(EDGE, y - 85, INSIDE, 3);
        c.fillStyle = white;
        write(c, what, EDGE, y - 22, { size: 40, weight: 600, faint: true });
        write(c, value, EDGE, y + 45, { size: 66 });
      });
    },
  );
  return list;
}
