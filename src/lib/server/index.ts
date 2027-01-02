import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createAuth, invited } from './auth';
import { readConfig } from './config';
import { openDatabase } from './db';

async function start() {
  const config = readConfig(process.env);
  mkdirSync(dirname(config.database), { recursive: true });
  const db = openDatabase(config.database);
  return { config, db, auth: await createAuth(db, config) };
}
let started: ReturnType<typeof start> | undefined;
/** Opens the database on first use, so building the app needs no settings. */
export const app = () => (started ??= start());

export async function signedIn(request: Request) {
  const { auth, config } = await app();
  const { response: session, headers } = await auth.api.getSession({
    headers: request.headers,
    returnHeaders: true,
  });
  // Checked every time, so taking someone off the list takes effect at once.
  if (!session || !invited(config, session.user)) return;
  const { id, name, email } = session.user;
  // A session is renewed as it's used. The browser only hears about it through these cookies.
  return { user: { id, name, email }, cookies: headers };
}
