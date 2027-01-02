import { assets, immutable, prerendered } from '$app/manifest';
import { version } from '$app/env';
import { self } from '$app/service-worker';

// Keeps the whole app on the phone, so it opens and logs without a connection.
const cache = `pulltab-${version}`;
const files = new Set(
  [...immutable, ...assets, ...prerendered]
    // Only for browsers without their own barcode reader. Too big to give everyone.
    .filter(({ path }) => !path.endsWith('.wasm'))
    .map(({ path }) => new URL(path, self.registration.scope).pathname),
);
files.add('/');

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(cache)
      .then((c) => c.addAll([...files]))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== cache).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  if (request.mode === 'navigate') event.respondWith(page(request));
  else if (files.has(url.pathname))
    event.respondWith(caches.match(url.pathname).then((hit) => hit ?? fetch(request)));
});
// The newest page when the network answers quickly, otherwise the saved one.
async function page(request: Request) {
  const saved = (await caches.match(new URL(request.url).pathname)) ?? (await caches.match('/'));
  try {
    return await fetch(request, saved ? { signal: AbortSignal.timeout(3000) } : {});
  } catch (error) {
    if (saved) return saved;
    throw error;
  }
}
