import { defineConfig } from 'vite';

// base './' makes the build work from any URL path (needed for GitHub Pages).
export default defineConfig({
  base: './',
  server: { port: 5173 },
  // A stamp per build, added to map and tile URLs (public/assets keeps the same file names), so players
  // get the new maps right after an update instead of an old copy from the browser cache.
  define: { __BUILD__: JSON.stringify(Date.now().toString(36)) },
  // Phaser itself is ~1.4 MB; that's expected for a game engine.
  build: { chunkSizeWarningLimit: 2000 },
});
