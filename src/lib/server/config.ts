import { readFileSync } from 'node:fs';
type Env = Record<string, string | undefined>;

/** Reads settings from the environment. Any of them can come from a file instead: NAME_FILE. */
export function readConfig(env: Env) {
  const get = (name: string) =>
    env[name + '_FILE'] ? readFileSync(env[name + '_FILE']!, 'utf8').trim() : (env[name] ?? '');
  const need = (name: string) => {
    const value = get(name);
    if (!value) throw new Error(`Set ${name}. See .env.example.`);
    return value;
  };
  const secret = need('AUTH_SECRET');
  if (secret.length < 32) throw new Error('AUTH_SECRET needs at least 32 characters.');
  return {
    origin: need('ORIGIN'),
    database: get('DATABASE') || 'data/pulltab.db',
    secret,
    googleId: need('GOOGLE_CLIENT_ID'),
    googleSecret: need('GOOGLE_CLIENT_SECRET'),
    invited: get('INVITED')
      .toLowerCase()
      .split(/[\s,]+/)
      .filter(Boolean),
    open: get('OPEN_SIGN_UP') === 'true',
    ipHeader: get('ADDRESS_HEADER'),
    vision: get('VISION_URL')
      ? {
          url: need('VISION_URL'),
          key: get('VISION_KEY'),
          models: need('VISION_MODEL').split(/[\s,]+/),
        }
      : undefined,
    photoLimit: Number(get('PHOTO_LIMIT') || 40),
  };
}
export type Config = ReturnType<typeof readConfig>;
