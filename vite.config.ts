import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  ssr: { external: ['bun:sqlite'] },
  plugins: [
    sveltekit({
      adapter: adapter(),
      csp: {
        directives: {
          'default-src': ['self'],
          'script-src': ['self', 'wasm-unsafe-eval'],
          'style-src': ['self', 'unsafe-inline'],
          'img-src': ['self', 'blob:', 'data:'],
          // The phone's own Google account sheet.
          'connect-src': ['self', 'https://accounts.google.com/gsi/', 'https://accounts.google.com/o/fedcm/'],
          'object-src': ['none'],
          'base-uri': ['self'],
        },
      },
    }),
  ],
});
