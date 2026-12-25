import { building } from '$app/env';
import { app } from '#lib/server/index.ts';
import type { Handle, ServerInit } from '@sveltejs/kit/hooks';

// Fail at start-up, not on someone's first visit, when a setting is missing.
export const init: ServerInit = async () => {
  if (!building) await app();
};
export const handle: Handle = async ({ event, resolve }) => {
  if (!building && event.url.pathname.startsWith('/api/auth/'))
    return (await app()).auth.handler(event.request);
  const response = await resolve(event);
  if (event.url.pathname.startsWith('/api/')) response.headers.set('cache-control', 'no-store');
  return response;
};
