import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';

// The commit this build was made from (attached to feedback reports); empty outside a git checkout.
let commit = '';
try {
  commit = execSync('git rev-parse --short HEAD').toString().trim();
} catch {
  /* not a git checkout */
}

// base './' makes the build work from any URL path (needed for GitHub Pages).
export default defineConfig({
  base: './',
  server: { port: 5173 },
  // A stamp per build, added to map and tile URLs (public/assets keeps the same file names), so players
  // get the new maps right after an update instead of an old copy from the browser cache.
  define: { __BUILD__: JSON.stringify(Date.now().toString(36)), __COMMIT__: JSON.stringify(commit) },
  // Phaser itself is ~1.4 MB; that's expected for a game engine.
  build: { chunkSizeWarningLimit: 2000 },
});
