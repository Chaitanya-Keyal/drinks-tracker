import type { Database } from 'bun:sqlite';
import { betterAuth } from 'better-auth';
import { getMigrations } from 'better-auth/db/migration';
import type { Config } from './config';

/** Invite-only unless it's opened up. Addresses count only once Google has verified them. */
export const invited = (config: Config, user: { email?: string; emailVerified?: boolean }) =>
  !!user.emailVerified &&
  (config.open || config.invited.includes((user.email ?? '').trim().toLowerCase()));

export async function createAuth(db: Database, config: Config) {
  const auth = betterAuth({
    appName: 'PullTab',
    database: db,
    baseURL: config.origin,
    secret: config.secret,
    telemetry: { enabled: false },
    socialProviders: {
      google: {
        clientId: config.googleId,
        clientSecret: config.googleSecret,
        prompt: 'select_account',
      },
    },
    session: { expiresIn: 60 * 60 * 24 * 90, updateAge: 60 * 60 * 24 },
    user: {
      validateUserInfo: ({ user }) =>
        invited(config, user) ? undefined : { error: 'not_invited' },
    },
    // Keep the name and address only. The app never calls Google on anyone's behalf.
    databaseHooks: {
      account: {
        create: {
          before: async (account) => ({
            data: { ...account, accessToken: null, refreshToken: null, idToken: null },
          }),
        },
        update: {
          before: async (account) => ({
            data: { ...account, accessToken: null, refreshToken: null, idToken: null },
          }),
        },
      },
    },
    onAPIError: { errorURL: '/' },
    advanced: { ipAddress: { ipAddressHeaders: config.ipHeader ? [config.ipHeader] : [] } },
  });
  await (await getMigrations(auth.options)).runMigrations();
  return auth;
}
