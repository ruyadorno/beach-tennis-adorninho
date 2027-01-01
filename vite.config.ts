import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** Writes `sw.js`, the worker that keeps the game for playing with no network, with the list of all the build's files in it. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const still = readdirSync('public', { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile())
        .map((f) => `${f.parentPath}/${f.name}`.replaceAll('\\', '/').replace(/^public\//, ''));
      const hash = createHash('sha256');
      for (const f of still) hash.update(f).update(readFileSync(`public/${f}`));
      for (const [name, f] of Object.entries(bundle)) hash.update(name).update(f.type === 'chunk' ? f.code : f.source);
      const files = ['./', ...new Set([...still, ...Object.keys(bundle).filter((n) => n !== 'index.html')])].filter((f) => !/\.(txt|map)$/.test(f) && !f.startsWith('assets/share/key-art-'));
      const source = readFileSync('src/ui/sw.js', 'utf8').replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace('__FILES__', JSON.stringify(files));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

// The game is a static page. `base: './'` keeps every asset URL relative, so the
// same build works in any folder of any host.
export default defineConfig({
  base: './',
  plugins: [offline()],
  build: { target: 'es2022', chunkSizeWarningLimit: 2500 },
  // The drawing tools keep thousands of frames there, and none of them is the page's.
  server: { port: 5175, watch: { ignored: ['**/tools/**'] } },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
