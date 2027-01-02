import * as z from 'zod';
// Everything a person saves is a small record with a kind and an id. The phone and the server
// keep the same records, and the latest change to one wins.
const text = (max: number) => z.string().trim().min(1).max(max);
const amount = (max: number) => z.number().min(0).max(max);
export const Drink = z.object({
  id: text(80),
  brand: text(60),
  name: text(80),
  ml: z.number().min(1).max(5000),
  price: amount(99999),
  caffeine: amount(2000),
  sugar: amount(1000),
  colour: z.string().regex(/^#[0-9a-f]{6}$/i),
  kind: z.enum(['Energy', 'Soda', 'Sparkling', 'Juice', 'Coffee', 'Other']).optional(),
  pack: z.enum(['can', 'bottle', 'carton']).optional(),
  origin: z.enum(['India', 'Import']).optional(),
  calories: amount(5000).optional(),
  sodium: amount(5000).optional(),
  ingredients: z.string().max(2000).optional(),
  /** The label doesn't print the caffeine, so it's the brand's figure or a typical one. */
  estimate: z.boolean().optional(),
});
export type Drink = z.infer<typeof Drink>;
export const Entry = z.object({
  id: text(80),
  // A copy, so changing a drink later doesn't rewrite what was logged.
  drink: Drink.omit({ ingredients: true }),
  price: amount(99999),
  fraction: z.number().gt(0).max(1),
  date: z.iso.date(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
});
export type Entry = z.infer<typeof Entry>;
export const Habits = z.object({
  halfLife: z.number().min(2).max(8),
  bedtime: Entry.shape.time,
  limit: z.number().min(50).max(1000),
});
export type Habits = z.infer<typeof Habits>;

export const kinds = {
  entry: Entry,
  drink: Drink,
  price: amount(99999),
  rating: z.int().min(1).max(5),
  barcode: text(80),
  favourites: z.array(text(80)).max(200),
  habits: Habits,
};
export type Kind = keyof typeof kinds;
export type Data = { [K in Kind]: z.infer<(typeof kinds)[K]> };
export const Change = z.object({
  kind: z.enum(Object.keys(kinds) as [Kind, ...Kind[]]),
  id: text(80),
  /** Null once deleted, so other devices hear about it. */
  data: z.unknown(),
  updated: z.int().positive(),
});
export type Change = z.infer<typeof Change>;
export const Push = z.object({
  /** Whose records the device holds, so one person's can't land in another's account. */
  user: z.string().optional(),
  since: z.int().min(0),
  changes: z.array(Change).max(500),
});
export type User = { id: string; name: string; email: string };
export type Pull = { user: User; cursor: number; more: boolean; changes: Change[] } & {
  /** Changes the server wouldn't take, as kind:id. */
  rejected: string[];
  /** The device has seen more than the server now holds. */
  restored: boolean;
};
