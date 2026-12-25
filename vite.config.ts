import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// The design preview should also open directly on a phone without a server.
export default defineConfig({
  build: { assetsInlineLimit: Infinity },
  plugins: [
    sveltekit({
      adapter: adapter(),
      output: { bundleStrategy: 'inline' },
    }),
  ],
});
