// Stands in for Google's token address, so tests run the app's real sign-in. The "code" is the
// address to sign in as. Load it with `bun --preload ./tests/fake-services.ts`.
const real = globalThis.fetch;
const keys = await crypto.subtle.generateKey(
  {
    name: 'RSASSA-PKCS1-v1_5',
    modulusLength: 2048,
    publicExponent: new Uint8Array([1, 0, 1]),
    hash: 'SHA-256',
  },
  true,
  ['sign', 'verify'],
);
/** What the browser's account sheet hands over: a token signed by our pretend Google. */
export async function googleToken(email: string, claims: object = {}) {
  const now = Math.floor(Date.now() / 1000);
  const body = `${part({ alg: 'RS256', typ: 'JWT', kid: 'test' })}.${part({
    iss: 'https://accounts.google.com',
    aud: 'id',
    sub: 'google-' + email,
    email,
    email_verified: !email.startsWith('unverified'),
    name: email.split('@')[0],
    nonce: 'nonce',
    iat: now,
    exp: now + 3600,
    ...claims,
  })}`;
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    keys.privateKey,
    Buffer.from(body),
  );
  return `${body}.${Buffer.from(signature).toString('base64url')}`;
}
const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
globalThis.fetch = Object.assign(
  async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url === 'https://vision.test/v1/chat/completions') {
      const { model, messages } = JSON.parse(String(init!.body));
      if (model === 'broken') return new Response('account secret-123', { status: 500 });
      const [image, text] = messages[0].content;
      if (!image.image_url.url.startsWith('data:image/')) throw new Error('No photo');
      const reply = text.text.includes('Read the label')
        ? { ml: 250, per: 100, caffeine: 32, sugar: 11, sodium: 40, kind: 'Energy', pack: 'can' }
        : model === 'unlisted'
          ? { matches: ['made-up'], brand: 'Red Bull', name: 'Energy Drink' }
          : { matches: ['peach', 'berry'], brand: 'Monster', name: 'Ultra Peachy Keen' };
      const content = 'Here you go:\n```json\n' + JSON.stringify(reply) + '\n```';
      return Response.json({ choices: [{ message: { content } }] });
    }
    if (url === 'https://www.googleapis.com/oauth2/v3/certs') {
      const key = await crypto.subtle.exportKey('jwk', keys.publicKey);
      return Response.json({ keys: [{ ...key, kid: 'test', alg: 'RS256', use: 'sig' }] });
    }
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
