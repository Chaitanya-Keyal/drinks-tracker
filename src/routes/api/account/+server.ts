import { json } from '@sveltejs/kit';
import { forget } from '#lib/server/db.ts';
import { app, signedIn } from '#lib/server/index.ts';

export async function DELETE({ request }) {
  const shown = await request.json().catch(() => null);
  const { user } = (await signedIn(request)) ?? {};
  if (!user) return json({ message: 'Sign in first' }, { status: 401 });
  // Browsers always send this. It stops another site from triggering a deletion.
  if (request.headers.get('origin') !== new URL((await app()).config.origin).origin)
    return json({ message: 'Wrong origin' }, { status: 403 });
  // Only the account on screen. Another tab may have signed in as someone else since.
  if (shown?.user !== user.id) return json({ message: 'Different account' }, { status: 409 });
  forget((await app()).db, user.id);
  return json({ ok: true });
}
