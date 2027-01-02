import { googleToken } from './fake-services';
import { beforeEach, expect, test } from 'bun:test';
import type { Database } from 'bun:sqlite';
import { drinks } from '../src/lib/drinks';
import type { Change } from '../src/lib/records';
import { createAuth, invited } from '../src/lib/server/auth';
import { readConfig } from '../src/lib/server/config';
import { forget, openDatabase, sync, usePhoto } from '../src/lib/server/db';

const env = {
  ORIGIN: 'http://localhost:3000',
  AUTH_SECRET: 'x'.repeat(32),
  GOOGLE_CLIENT_ID: 'id',
  GOOGLE_CLIENT_SECRET: 'secret',
  INVITED: 'Ann@Example.com, ben@example.com, unverified@example.com',
};
const config = readConfig(env);
let db: Database;
beforeEach(() => void (db = openDatabase(':memory:')));

const price = (id: string, data: number | null, updated: number): Change => ({
  kind: 'price',
  id,
  data,
  updated,
});
test('a second device gets what the first one saved, then only what is new', () => {
  sync(db, 'ann', 0, [price('white', 125, 1), price('red', 40, 1)]);
  const phone = sync(db, 'ann', 0, []);
  expect(phone.changes.map((c) => c.data)).toEqual([125, 40]);
  expect(sync(db, 'ann', phone.cursor, []).changes).toEqual([]);
  sync(db, 'ann', 0, [price('red', 50, 2)]);
  expect(sync(db, 'ann', phone.cursor, []).changes).toEqual([price('red', 50, 2)]);
});
test('the latest change wins whatever order they arrive in', () => {
  sync(db, 'ann', 0, [price('red', 50, 20)]);
  const late = sync(db, 'ann', 0, [price('red', 45, 10)]);
  expect(late.changes).toEqual([price('red', 50, 20)]);
  sync(db, 'ann', 0, [price('red', 45, 10), price('red', 55, 30)]);
  expect(sync(db, 'ann', 0, []).changes[0].data).toBe(55);
});
test('deleting reaches other devices and an older edit does not bring it back', () => {
  sync(db, 'ann', 0, [price('red', 50, 1)]);
  const { cursor } = sync(db, 'ann', 0, []);
  sync(db, 'ann', 0, [price('red', null, 5)]);
  sync(db, 'ann', 0, [price('red', 60, 3)]);
  expect(sync(db, 'ann', cursor, []).changes).toEqual([price('red', null, 5)]);
});
test('people never see each other’s records', () => {
  sync(db, 'ann', 0, [price('red', 50, 1)]);
  expect(sync(db, 'ben', 0, []).changes).toEqual([]);
  sync(db, 'ben', 0, [price('red', 99, 9)]);
  expect(sync(db, 'ann', 0, []).changes[0].data).toBe(50);
});
test('bad records are skipped without blocking the good ones', () => {
  const { ingredients: _, ...drink } = drinks[0];
  const entry = { id: 'e1', drink, price: 125, fraction: 1, date: '2026-12-26', time: '14:45' };
  const change = (id: string, data: unknown): Change => ({ kind: 'entry', id, data, updated: 1 });
  const result = sync(db, 'ann', 0, [
    change('e1', entry),
    change('e2', { ...entry, date: '2026-02-30' }),
    change('e3', { ...entry, price: -1 }),
    change('e4', { ...entry, drink: { ...drink, caffeine: undefined } }),
    price('red', 1e9, 1),
  ]);
  expect(result.rejected).toEqual(['entry:e2', 'entry:e3', 'entry:e4', 'price:red']);
  expect(result.changes.map((c) => c.id)).toEqual(['e1']);
});
test('a long history arrives in pages, and a stale cursor starts again', () => {
  const many = Array.from({ length: 1200 }, (_, i) => price(`d${i}`, i, 1));
  sync(db, 'ann', 0, many);
  const first = sync(db, 'ann', 0, []);
  expect([first.changes.length, first.more]).toEqual([1000, true]);
  const second = sync(db, 'ann', first.cursor, []);
  expect([second.changes.length, second.more]).toEqual([200, false]);
  // As after restoring a backup that is older than the phone.
  expect(sync(db, 'ann', 5000, [])).toMatchObject({ restored: true, cursor: 1000 });
  expect(second.restored).toBe(false);
});
test('photos stop at the daily limit and start again the next day', () => {
  const uses = (day: string) => [1, 2, 3].map(() => usePhoto(db, 'ann', 2, day));
  expect(uses('2026-12-26')).toEqual([true, true, false]);
  expect(usePhoto(db, 'ben', 2, '2026-12-26')).toBe(true);
  expect(uses('2026-12-27')).toEqual([true, true, false]);
});
test('only invited, verified addresses get in', () => {
  expect(invited(config, { email: 'ann@example.com', emailVerified: true })).toBe(true);
  expect(invited(config, { email: 'ann@example.com', emailVerified: false })).toBe(false);
  expect(invited(config, { email: 'eve@example.com', emailVerified: true })).toBe(false);
  const open = readConfig({ ...env, OPEN_SIGN_UP: 'true' });
  expect(invited(open, { email: 'eve@example.com', emailVerified: true })).toBe(true);
  expect(() => readConfig({ ...env, AUTH_SECRET: 'short' })).toThrow('32 characters');
});
async function signIn(auth: Awaited<ReturnType<typeof createAuth>>, email: string) {
  const cookies = (r: Response) =>
    r.headers
      .getSetCookie()
      .map((c) => c.split(';')[0])
      .join('; ');
  const start = await auth.handler(
    new Request(env.ORIGIN + '/api/auth/sign-in/social', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: env.ORIGIN },
      body: JSON.stringify({ provider: 'google', callbackURL: '/', errorCallbackURL: '/' }),
    }),
  );
  const google = new URL((await start.json()).url);
  expect(google.origin).toBe('https://accounts.google.com');
  const back = new URL(google.searchParams.get('redirect_uri')!);
  back.searchParams.set('state', google.searchParams.get('state')!);
  back.searchParams.set('code', email);
  const done = await auth.handler(new Request(back, { headers: { cookie: cookies(start) } }));
  return { to: done.headers.get('location'), cookie: cookies(done) };
}
test('Google sign-in lets invited people in, turns others away and keeps no tokens', async () => {
  const auth = await createAuth(db, config);
  const ann = await signIn(auth, 'ann@example.com');
  expect(ann.to).toBe('/');
  const session = await auth.api.getSession({ headers: new Headers({ cookie: ann.cookie }) });
  expect(session?.user).toMatchObject({ email: 'ann@example.com', emailVerified: true });
  expect(JSON.stringify(db.query('SELECT * FROM account').all())).not.toContain('secret');
  // Signing in again refreshes the account, which must not start keeping tokens.
  await signIn(auth, 'ann@example.com');
  expect(JSON.stringify(db.query('SELECT * FROM account').all())).not.toMatch(/secret|eyJ/);
  for (const email of ['eve@example.com', 'unverified@example.com']) {
    const { to } = await signIn(auth, email);
    expect(to).toContain('error=not_invited');
  }
  expect(db.query('SELECT email FROM user').all()).toEqual([{ email: 'ann@example.com' }]);
});
test('the browser’s account sheet follows the same rules', async () => {
  const auth = await createAuth(db, config);
  const send = async (email: string, claims = {}, nonce = 'nonce') => {
    const idToken = { token: await googleToken(email, claims), nonce };
    return auth.handler(
      new Request(env.ORIGIN + '/api/auth/sign-in/social', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: env.ORIGIN },
        body: JSON.stringify({ provider: 'google', idToken }),
      }),
    );
  };
  const ann = await send('ann@example.com');
  expect(ann.status).toBe(200);
  const cookie = ann.headers.getSetCookie().map((c) => c.split(';')[0]);
  const session = await auth.api.getSession({ headers: new Headers({ cookie: cookie.join('; ') }) });
  expect(session?.user).toMatchObject({ email: 'ann@example.com', emailVerified: true });
  // The same person as through Google's own page, and still no tokens kept.
  await signIn(auth, 'ann@example.com');
  expect(JSON.stringify(db.query('SELECT * FROM account').all())).not.toMatch(/secret|eyJ/);
  for (const email of ['eve@example.com', 'unverified@example.com']) {
    const turnedAway = await send(email);
    expect(turnedAway.ok).toBe(false);
    expect(await turnedAway.text()).toContain('not_invited');
  }
  for (const bad of [
    await send('ann@example.com', { aud: 'another-app' }),
    await send('ann@example.com', { iss: 'https://evil.example' }),
    await send('ann@example.com', { exp: 1, iat: 1 }),
    await send('ann@example.com', {}, 'mismatched'),
  ])
    expect(bad.status).toBe(401);
  expect(db.query('SELECT email FROM user').all()).toEqual([{ email: 'ann@example.com' }]);
});
test('deleting an account leaves nothing behind', async () => {
  const auth = await createAuth(db, config);
  const { cookie } = await signIn(auth, 'ann@example.com');
  const headers = new Headers({ cookie });
  const { user } = (await auth.api.getSession({ headers }))!;
  sync(db, user.id, 0, [price('red', 50, 1)]);
  usePhoto(db, user.id, 2, '2026-12-26');
  forget(db, user.id);
  for (const table of ['user', 'session', 'account', 'records', 'photos'])
    expect(db.query(`SELECT * FROM ${table}`).all()).toEqual([]);
  expect(await auth.api.getSession({ headers })).toBeNull();
});
test('a session in use is renewed in the browser as well as on the server', async () => {
  // Never whatever this computer's own settings point to.
  for (const name in process.env) if (name.endsWith('_FILE')) delete process.env[name];
  Object.assign(process.env, env, { DATABASE: ':memory:', OPEN_SIGN_UP: '' });
  const { app, signedIn } = await import('../src/lib/server/index');
  const { auth, db } = await app();
  const { cookie } = await signIn(auth, 'ann@example.com');
  const request = new Request(env.ORIGIN, { headers: { cookie } });
  expect((await signedIn(request))?.cookies.getSetCookie()).toEqual([]);
  const soon = new Date(Date.now() + 10 * 86400000).toISOString();
  db.run('UPDATE session SET expiresAt = ?', [soon]);
  const renewed = await signedIn(request);
  expect(renewed?.user.email).toBe('ann@example.com');
  expect(renewed?.cookies.getSetCookie().join()).toContain('session_token=');
  // Off the invite list means out at once.
  db.run("UPDATE user SET email = 'eve@example.com'");
  expect(await signedIn(request)).toBeUndefined();
});
