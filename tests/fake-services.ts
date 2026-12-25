// Stands in for Google's token address, so tests run the app's real sign-in. The "code" is the
// address to sign in as. Load it with `bun --preload ./tests/fake-google.ts`.
const real = globalThis.fetch;
const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
globalThis.fetch = Object.assign(
  async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    if (!url.startsWith('https://oauth2.googleapis.com/token')) return real(input, init);
    const body = String(init?.body ?? (input instanceof Request ? await input.text() : ''));
    const email = new URLSearchParams(body).get('code')!;
    const now = Math.floor(Date.now() / 1000);
    const claims = {
      iss: 'https://accounts.google.com',
      aud: 'id',
      sub: 'google-' + email,
      email,
      email_verified: !email.startsWith('unverified'),
      name: email.split('@')[0],
      iat: now,
      exp: now + 3600,
    };
    return Response.json({
      access_token: 'secret-access',
      refresh_token: 'secret-refresh',
      id_token: `${part({ alg: 'RS256', typ: 'JWT' })}.${part(claims)}.c2lnbmF0dXJl`,
      token_type: 'Bearer',
      expires_in: 3600,
    });
  },
  { preconnect: real.preconnect },
);
