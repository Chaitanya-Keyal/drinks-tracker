import { json } from '@sveltejs/kit';
import { Push, type Pull } from '#lib/records.ts';
import { sync } from '#lib/server/db.ts';
import { app, signedIn } from '#lib/server/index.ts';

export async function POST({ request }) {
  const user = await signedIn(request);
  if (!user) return json({ message: 'Sign in first' }, { status: 401 });
  const body = Push.safeParse(await request.json().catch(() => null));
  if (!body.success) return json({ message: 'Unreadable changes' }, { status: 400 });
  if (body.data.user && body.data.user !== user.id)
    return json({ message: 'Different account' }, { status: 409 });
  const { rejected, ...result } = sync(
    (await app()).db,
    user.id,
    body.data.since,
    body.data.changes,
  );
  if (rejected) console.warn(`Skipped ${rejected} invalid changes`);
  return json({ user, ...result } satisfies Pull);
}
