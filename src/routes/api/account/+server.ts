import { json } from '@sveltejs/kit';
import { forget } from '#lib/server/db.ts';
import { app, signedIn } from '#lib/server/index.ts';

export async function DELETE({ request }) {
  const { user } = (await signedIn(request)) ?? {};
  if (!user) return json({ message: 'Sign in first' }, { status: 401 });
  // Browsers always send this. It stops another site from triggering a deletion.
  if (request.headers.get('origin') !== new URL((await app()).config.origin).origin)
    return json({ message: 'Wrong origin' }, { status: 403 });
  forget((await app()).db, user.id);
  return json({ ok: true });
}
