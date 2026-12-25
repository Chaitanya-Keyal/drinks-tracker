import { app } from '#lib/server/index.ts';
export async function GET() {
  (await app()).db.query('SELECT 1').get();
  return new Response('ok');
}
