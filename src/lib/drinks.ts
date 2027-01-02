import type { Drink, Entry } from './records';
export type { Drink, Entry };
/** The same drink in another size counts as the same flavour. */
export const flavour = (d: Drink) => d.brand + '\n' + d.name;
export const kindOf = (d: Drink) => d.kind ?? drinks.find((c) => c.id === d.id)?.kind;
const bottled = (d: Drink) => (d.pack ? d.pack === 'bottle' : d.brand === 'Paper Boat');
/**
 * Height and width in mm. Every pack is drawn to this one scale, whatever its photo's
 * proportions. Can heights are published ones; widths are the visible width in straight-on
 * photos, a touch under the nominal diameter. The bottles are estimates.
 */
export function packSize(d: Drink): [tall: number, wide: number] {
  if (bottled(d)) return d.ml > 400 ? [240, 65] : [165, 54];
  if (d.pack === 'carton') return d.ml > 500 ? [195, 70] : [120, 48];
  if (d.ml >= 500) return [168, 65];
  if (d.ml >= 350) return [156.6, 56];
  if (d.ml >= 330) return [145.4, 55.5];
  return d.ml >= 300 ? [135, 55.5] : [133, 52];
}
export const tallBottle = (d: Drink) => d.ml > 400 && bottled(d);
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
const india = { kind: 'Energy', origin: 'India' } as const;
const imported = { kind: 'Energy', origin: 'Import' } as const;
const nata = { kind: 'Juice', pack: 'bottle' } as const;
const zeroSugar = { kind: 'Sparkling', calories: 0 } as const;
/**
 * Amounts are for the whole pack, from its label where a photo of one could be read.
 * `estimate` marks caffeine that isn't printed on the pack.
 */
export const drinks: Drink[] = [
  pack('white', 'Monster', 'Ultra White', 350, 125, 105, 0, '#f2f4f3', {
    ...india,
    calories: 9,
    sodium: 276,
    ingredients:
      'Carbonated water, acidity regulators (citric acid, sodium citrate), erythritol, taurine (400 mg/100 ml), citrus fruit flavours, preservatives (sorbic acid, benzoic acid), sweeteners (sucralose, acesulfame potassium), caffeine (30 mg/100 ml), vitamins (B5, B3, B6, B12), D-glucuronolactone, inositol (2 mg/100 ml)',
  }),
  pack('diet', 'Coca-Cola', 'Diet Coke', 330, 50, 33, 0, '#d5d8dc', { kind: 'Soda' }),
  pack('lime', 'Paper Boat', 'Cranberry Lime', 600, 60, 0, 0, '#be1853', {
    ...zeroSugar,
    sodium: 38,
  }),
  pack('red', 'Coca-Cola', 'Coke', 300, 40, 29, 32, '#ed1226', { kind: 'Soda' }),
  pack('black', 'Monster', 'Original', 350, 125, 105, 38, '#18191b', {
    ...india,
    calories: 168,
    sodium: 280,
    ingredients:
      'Carbonated water, sucrose, glucose, acidity regulators (citric acid, sodium citrate), mixed fruit flavours, taurine (400 mg/100 ml), preservatives (sorbic acid, benzoic acid), caffeine (30 mg/100 ml), colours (grape skin extract, riboflavin), sweetener (sucralose), vitamins (B3, B6, B12), D-glucuronolactone, inositol (2 mg/100 ml)',
  }),
  pack('pink', 'Monster', 'Pipeline Punch', 350, 125, 105, 31, '#ff90b0', {
    ...india,
    calories: 126,
    sodium: 51,
    ingredients:
      'Carbonated water, sucrose, glucose, acidity regulators (citric acid, sodium citrate), taurine (400 mg/100 ml), mixed fruit flavour, preservatives (potassium sorbate, sodium benzoate), caffeine (30 mg/100 ml), sweetener (sucralose), vitamins (B3, B2, B6, B12), inositol (2 mg/100 ml), colours (allura red, tartrazine)',
  }),
  pack('zero', 'Coca-Cola', 'Coke Zero', 300, 40, 29, 0, '#1d1a21', { kind: 'Soda' }),
  pack('mango', 'Monster', 'Mango Loco', 500, 370, 160, 55, '#009abb', imported),
  pack('white-xl', 'Monster', 'Ultra White', 500, 360, 160, 0, '#f2f4f3', imported),
  pack('pink-xl', 'Monster', 'Pipeline Punch', 500, 370, 160, 43, '#ff90b0', imported),
  pack('apple', 'Paper Boat', 'Green Apple', 250, 20, 0, 0, '#7aa926', {
    ...zeroSugar,
    sodium: 123,
  }),
  pack('peach', 'Monster', 'Peachy Keen', 500, 360, 160, 0, '#ffba83', imported),
  pack('berry', 'Monster', 'Strawberry Dreams', 500, 360, 160, 0, '#f8a2c7', imported),
  pack('lime-small', 'Paper Boat', 'Cranberry Lime', 250, 20, 0, 0, '#be1853', {
    ...zeroSugar,
    sodium: 16,
  }),
  pack('apple-large', 'Paper Boat', 'Green Apple', 600, 60, 0, 0, '#7aa926', {
    ...zeroSugar,
    sodium: 294,
    ingredients:
      'Carbonated water, sweeteners (erythritol, sucralose), acidity regulators (malic acid, sodium citrate), flavours, preservative (sodium benzoate), colours (tartrazine, brilliant blue)',
  }),
  pack('monster-lando', 'Monster', 'Lando Norris', 500, 360, 160, 0, '#c4e000', {
    ...imported,
    calories: 10,
    sodium: 272,
    ingredients:
      'Carbonated water, erythritol, citric acid, taurine (0.4%), sodium citrates, flavourings, panax ginseng root extract (0.08%), preservatives (potassium sorbate, sodium benzoate), caffeine (0.03%), sweetener (sucralose), L-carnitine L-tartrate (0.02%), vitamins (B3, B6, B2, B12), stabiliser (glycerol esters of wood rosins), guarana seed extract (0.002%), inositol',
  }),
  pack('monster-lewis', 'Monster', 'Lewis Hamilton', 500, 360, 160, 0, '#3b3f9f', {
    ...imported,
    calories: 13,
    sodium: 196,
    ingredients:
      'Carbonated water, citric acid, taurine (0.4%), sodium citrates, maltodextrin, flavourings, preservatives (potassium sorbate, sodium benzoate), sweeteners (sucralose, acesulfame K), caffeine (0.03%), vegetable oils (coconut, rapeseed), modified starch, vitamins (B3, B6, B2, B12), L-carnitine L-tartrate (0.004%), sodium chloride, inositol, colours (tartrazine, allura red)',
  }),
  pack('redbull', 'Red Bull', 'Energy Drink', 250, 125, 75, 27.5, '#1f3b86', {
    kind: 'Energy',
    calories: 113,
    sodium: 103,
    ingredients:
      'Carbonated water, sucrose, glucose, acidity regulators, taurine (400 mg/100 ml), caffeine (30 mg/100 ml), vitamins (B3, B6, B2, B12), flavours',
  }),
  pack('redbull-sf', 'Red Bull', 'Sugarfree', 250, 125, 75, 0, '#1b9ddb', {
    kind: 'Energy',
    calories: 8,
    sodium: 105,
  }),
  pack('thumsup', 'Coca-Cola', 'Thums Up', 300, 40, 25, 31, '#1665ae', {
    kind: 'Soda',
    calories: 126,
    sodium: 2,
    ingredients:
      'Carbonated water, sugar, acidity regulator (phosphoric acid), caffeine (8.3 mg/100 g), colour (caramel), cola flavours',
  }),
  pack('pepsi-black', 'Pepsi', 'Black', 250, 35, 33, 0, '#24231f', {
    kind: 'Soda',
    calories: 0,
    sodium: 15,
    ingredients:
      'Carbonated water, colour (caramel), acidity regulators (phosphoric acid, citric acid), sweeteners (sucralose, acesulfame K), preservative (sodium benzoate), caffeine (13 mg/100 g), flavours, stabiliser (436)',
  }),
  pack('nata-mango', 'Paper Boat', 'Nata Mango', 250, 40, 0, 42, '#f2a03a', {
    ...nata,
    calories: 178,
    sodium: 106,
    ingredients:
      'Water, mango pulp (20%), nata de coco 14% (coconut water, sugar), sugar, acidity regulators (citric acid, sodium citrate, calcium lactate), flavours, thickener (gellan gum), preservatives (sodium benzoate, potassium sorbate), colours (tartrazine, sunset yellow)',
  }),
  pack('nata-lychee', 'Paper Boat', 'Nata Lychee', 250, 40, 0, 38.5, '#e98fb0', {
    ...nata,
    calories: 155,
    sodium: 303,
    ingredients:
      'Water, sugar, lychee juice, nata de coco, acidity regulators, stabilisers, flavours',
  }),
  pack('nata-orange', 'Paper Boat', 'Nata Orange', 250, 40, 0, 28.8, '#f28a1c', {
    ...nata,
    calories: 133,
    sodium: 149,
    ingredients:
      'Water, sugar, nata de coco 9.5% (coconut water, sugar), orange juice concentrate (1.9%), acidity regulators (citric acid, sodium citrate, calcium lactate), flavours, gelling agent (gellan gum), iodised salt, preservatives (sodium benzoate, potassium sorbate), colour (sunset yellow)',
  }),
  pack('nata-berries', 'Paper Boat', 'Nata Mixed Berries', 250, 40, 0, 28.8, '#c92a3c', {
    ...nata,
    calories: 142,
    sodium: 165,
    ingredients:
      'Water, nata de coco 14% (coconut water, sugar), sugar, mixed fruit juice concentrate 1.2% (red grape, strawberry, blackcurrant, cranberry, cherry, raspberry, redcurrant, blueberry, pomegranate, elderberry), grape juice concentrate (1%), acidity regulators (citric acid, sodium citrate), flavours, gelling agent (gellan gum), antioxidant, preservatives (sodium benzoate, potassium sorbate), colour (allura red)',
  }),
  pack('swing', 'Paper Boat', 'Swing Mixed Fruit', 600, 40, 0, 78, '#f0713a', {
    kind: 'Juice',
    calories: 322,
    sodium: 168,
    ingredients:
      'Water, sugar, mango pulp concentrate (1.1%), apple juice concentrate (1%), orange juice concentrate (0.65%), citric acid, flavours, iodised salt, stabilisers (466, 415), preservatives (202, 242), colours (102, 124, 110), vitamin D2',
  }),
  pack('sleepy-owl', 'Sleepy Owl', 'Classic Cold Coffee', 230, 99, 41, 23, '#f4f1ee', {
    kind: 'Coffee',
    estimate: true,
    calories: 179,
    ingredients:
      'Double-toned milk, water, sugar, coffee powder, acidity regulator (340 ii), stabilisers (407, 412, 471), flavours',
  }),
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
export function number(value: number, decimals = 2) {
  return value.toLocaleString('en-IN', { maximumFractionDigits: decimals });
}
