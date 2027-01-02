import { json } from '@sveltejs/kit';
import { drinks } from '#lib/drinks.ts';
import { ownDrinks, usePhoto } from '#lib/server/db.ts';
import { app, signedIn } from '#lib/server/index.ts';
import { ask, Photo } from '#lib/server/photo.ts';

export async function POST({ request }) {
  const { user } = (await signedIn(request)) ?? {};
  if (!user) return json({ message: 'Sign in to search by photo.' }, { status: 401 });
  const { db, config } = await app();
  if (!config.vision) return json({ message: 'Photo search isn’t set up.' }, { status: 503 });
  const photo = Photo.safeParse(await request.json().catch(() => null));
  if (!photo.success) return json({ message: 'That photo couldn’t be read.' }, { status: 400 });
  if (!usePhoto(db, user.id, config.photoLimit, new Date().toISOString().slice(0, 10)))
    return json({ message: 'That’s all the photos for today.' }, { status: 429 });
  try {
    return json(await ask(config.vision, photo.data, [...drinks, ...ownDrinks(db, user.id)]));
  } catch {
    return json({ message: 'Couldn’t check the photo. Try again.' }, { status: 502 });
  }
}
