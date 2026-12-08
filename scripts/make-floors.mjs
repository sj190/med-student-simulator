// Rebuilds every tileset and floor map: the shared tilesets first, then each scripts/floors/<floor>.mjs.
// Run:  npm run maps
// Each floor script also checks its map (10 beds, elevator, everything reachable) and prints problems.

import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';

const run = (file) => execFileSync(process.execPath, [file], { stdio: 'inherit' });
run('scripts/make-tilesets.mjs');
for (const f of readdirSync('scripts/floors').filter((n) => n.endsWith('.mjs')).sort()) run(`scripts/floors/${f}`);
