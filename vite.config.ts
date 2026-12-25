import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// The design preview should also open directly on a phone without a server.
export default defineConfig({
  build: { assetsInlineLimit: Infinity },
  plugins: [
    {
      // The preview server keeps one etag for its whole life, so after a rebuild a reload
      // would still show the old page. Always send the current one.
      name: 'fresh-preview',
      configurePreviewServer(server) {
        server.middlewares.use((req, _res, next) => {
          const { headers } = req as unknown as { headers: Record<string, unknown> };
          delete headers['if-none-match'];
          next();
        });
      },
    },
    sveltekit({
      adapter: adapter(),
      output: { bundleStrategy: 'inline' },
    }),
  ],
});
