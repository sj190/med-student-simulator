import { defineConfig } from 'vite';

// base './' makes the build work from any URL path (needed for GitHub Pages).
export default defineConfig({
  base: './',
  server: { port: 5173 },
  // Phaser itself is ~1.4 MB; that's expected for a game engine.
  build: { chunkSizeWarningLimit: 2000 },
});
