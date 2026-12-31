import { defineConfig } from 'vitest/config';

// The game is a static page. `base: './'` keeps every asset URL relative, so the
// same build works in any folder of any host.
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 2500 },
  server: { port: 5175 },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
