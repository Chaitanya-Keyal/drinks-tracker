import * as z from 'zod';
import type { Drink } from '../records';
import type { Config } from './config';

export const Photo = z.object({
  mode: z.enum(['pack', 'label']),
  image: z
    .string()
    .max(500_000)
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/),
});

type Listed = Pick<Drink, 'id' | 'brand' | 'name' | 'ml'>;
const packPrompt = (drinks: Listed[]) => `Identify the packaged drink in the photo.

Known drinks, as "id: name":
${drinks.map((d) => `${d.id}: ${d.brand} ${d.name} ${d.ml} ml`).join('\n')}

Reply with only this JSON:
{"matches": [ids from the list, best first, at most 3, empty if this exact flavour isn't listed], "brand": string or null, "name": string or null}

The flavour must match exactly. A similar colour or the same brand isn't enough: read the words on the pack. If the brand has several sizes of that flavour, list each size, most likely first. Monster 350 ml cans are slim and tall; 500 ml cans are wider.`;

const labelPrompt = `Read the label on this packaged drink.

Reply with only this JSON, using null for anything you can't read. Don't guess numbers.
{"brand": string, "name": the flavour or variant without the brand, "ml": volume of one pack, "per": the ml the nutrition numbers below are for (usually 100, or the pack size), "caffeine": mg, "sugar": g of total sugars, "calories": kcal, "sodium": mg, "ingredients": string in English, "kind": "Energy" | "Soda" | "Sparkling" | "Juice" | "Coffee" | "Other", "pack": "can" | "bottle" | "carton", "colour": main pack colour as "#rrggbb"}

Caffeine may be printed as a percentage: 0.03% is 30 mg per 100 ml. Convert kJ to kcal by dividing by 4.184. If only salt is given, sodium is salt divided by 2.5.`;

const figure = z.number().min(0).max(100_000).nullish().catch(null);
const words = (max: number) =>
  z
    .string()
    .trim()
    .transform((s) => s.slice(0, max))
    .nullish()
    .catch(null);
const Pack = z.object({
  matches: z.array(z.string()).catch([]),
  brand: words(60),
  name: words(80),
});
const Label = z.object({
  brand: words(60),
  name: words(80),
  ml: figure,
  per: figure,
  caffeine: figure,
  sugar: figure,
  calories: figure,
  sodium: figure,
  ingredients: words(2000),
  kind: z.enum(['Energy', 'Soda', 'Sparkling', 'Juice', 'Coffee', 'Other']).nullish().catch(null),
  pack: z.enum(['can', 'bottle', 'carton']).nullish().catch(null),
  colour: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .nullish()
    .catch(null),
});
const known = <T extends object>(o: T) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined));

export function readPack(reply: unknown, drinks: Listed[]) {
  const { matches, ...seen } = Pack.parse(reply);
  // Only ids it was given, in case it makes one up.
  const ids = new Set(drinks.map((d) => d.id));
  return {
    matches: [...new Set(matches)].filter((id) => ids.has(id)).slice(0, 3),
    seen: known(seen),
  };
}
export function readLabel(reply: unknown): Partial<Drink> {
  const { per, caffeine, sugar, calories, sodium, ...rest } = Label.parse(reply);
  // Labels usually give numbers per 100 ml. The app counts the whole pack.
  const scale = rest.ml && per ? rest.ml / per : undefined;
  const whole = (n: number | null | undefined, digits = 0) =>
    n === 0 ? 0 : n && scale ? Number((n * scale).toFixed(digits)) : undefined;
  return known({
    ...rest,
    caffeine: whole(caffeine),
    sugar: whole(sugar, 1),
    calories: whole(calories),
    sodium: whole(sodium),
  });
}

/**
 * Asks each model in turn until one answers with JSON. Labels only go to the first: in tests
 * the faster backup got packs right but made up numbers. Small print takes longer to read.
 */
export async function ask(
  vision: NonNullable<Config['vision']>,
  { mode, image }: z.infer<typeof Photo>,
  drinks: Listed[],
): Promise<{ matches: string[]; seen: Partial<Drink> }> {
  const label = mode === 'label';
  for (const model of label ? vision.models.slice(0, 1) : vision.models) {
    try {
      const response = await fetch(vision.url.replace(/\/$/, '') + '/chat/completions', {
        method: 'POST',
        signal: AbortSignal.timeout(label ? 80_000 : 25_000),
        headers: {
          'content-type': 'application/json',
          ...(vision.key && { authorization: `Bearer ${vision.key}` }),
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: 'user',
              content: [
                { type: 'image_url', image_url: { url: image } },
                { type: 'text', text: mode === 'pack' ? packPrompt(drinks) : labelPrompt },
              ],
            },
          ],
        }),
      });
      // Not the reply's text: a provider's errors can include account details.
      if (!response.ok) throw new Error(`status ${response.status}`);
      const text: string = (await response.json()).choices[0].message.content;
      const reply = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
      return mode === 'pack' ? readPack(reply, drinks) : { matches: [], seen: readLabel(reply) };
    } catch (error) {
      console.warn(
        `Photo model ${model} failed: ${error instanceof Error ? error.message : error}`,
      );
    }
  }
  throw new Error('No photo model answered');
}
