// Outdoor tiles shared by the campus and any garden or courtyard (grass, paths, trees, hedges, flower
// beds, benches), drawn at full resolution (32px). A floor adds the names it uses to its TILES list and
// spreads OUTDOOR_ART into its ART.
// Trees are 2x3 tiles: trunk-l/r on the Decor layer, crown-tl/tr/bl/br on the Above layer (see tree()).

import { hd, rand } from './pixels.mjs';
import { softShadow } from './hd.mjs';

export const G = { grass: '#6fae5a', grassDark: '#5a9a48', grassLight: '#86c26c', blade: '#4f8a3f', bladeHi: '#9ad27e' };

/** Grass at full resolution: tufts of blades with lit tips. extra(rnd) adds flowers and so on. */
export function grassHD(d, seed, extra) {
  d.r(0, 0, 32, 32, G.grass);
  const rnd = rand(seed);
  for (let i = 0; i < 40; i++) d.p(Math.floor(rnd() * 32), Math.floor(rnd() * 32), rnd() < 0.5 ? G.grassDark : '#7bb864', 0.8);
  for (let i = 0; i < 22; i++) {
    const x = Math.floor(rnd() * 31);
    const y = 2 + Math.floor(rnd() * 29);
    d.p(x, y, G.blade);
    d.p(x, y - 1, G.blade);
    d.p(x + 1, y - 2, G.bladeHi);
    if (rnd() < 0.5) { d.p(x + 2, y, G.blade); d.p(x + 2, y - 1, G.grassLight); }
  }
  extra?.(rnd);
}

/** Paving stones at full resolution (size = stone height in px; rows are offset like brickwork). */
export function paversHD(d, base, line, hi, size) {
  d.r(0, 0, 32, 32, base);
  for (let y = 0; y < 32; y += size) {
    d.r(0, y + size - 1, 32, 1, line);
    d.r(0, y, 32, 1, hi, 0.6);
    const off = (y / size) % 2 ? size / 2 : 0;
    for (let x = off; x < 32 + size; x += size) {
      d.r(x - 1, y, 1, size, line);
      d.r(x, y, 1, size - 1, hi, 0.4);
    }
  }
  const rnd = rand(size * 7 + base.length);
  for (let i = 0; i < 20; i++) d.p(Math.floor(rnd() * 32), Math.floor(rnd() * 32), line, 0.35);
}

/** The old 16px paving (kept for tiles not yet redrawn). */
export function pavers(d, base, line, hi, size) {
  d.r(0, 0, 16, 16, base);
  for (let y = 0; y < 16; y += size) {
    d.r(0, y + size - 1, 16, 1, line);
    d.r(0, y, 16, 1, hi, 0.6);
    const off = (y / size) % 2 ? size / 2 : 0;
    for (let x = off; x < 16 + size; x += size) { d.r(x - 1, y, 1, size, line); d.r(x, y, 1, size - 1, hi, 0.4); }
  }
}

/** One quarter of a tree crown (part = 'tl', 'tr', 'bl', 'br'); the crown's centre is the shared corner. */
export function crown(d, part) {
  const left = part[1] === 'l';
  const top = part[0] === 't';
  const cx = left ? 32 : 0;
  const cy = top ? 32 : 0;
  d.ellipse(cx + 1, cy + 3, 30, 28, '#24572f');
  d.ellipse(cx, cy + 1, 30, 28, '#2f6f3c');
  d.ellipse(cx - 1, cy, 27.5, 25.5, '#3f8f4f');
  // leaf clusters: each a dark-rimmed blob lit from the top-left
  const rnd = rand(7);
  const blobs = [];
  for (let i = 0; i < 70; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 23;
    blobs.push([Math.cos(a) * r, Math.sin(a) * r * 0.92, 2.5 + rnd() * 2]);
  }
  blobs.sort((p, q) => p[1] - q[1]);
  for (const [bx, by, br] of blobs) {
    const x = 32 + bx - (left ? 0 : 32) - 1;
    const y = 32 + by - (top ? 0 : 32);
    const light = -bx - by; // brighter toward the top-left
    const c = light > 14 ? '#62b06f' : light > 0 ? '#4f9f5c' : light > -14 ? '#3f8f4f' : '#357a43';
    d.ellipse(x + 0.6, y + 0.8, br, br, '#2f6f3c', 0.9);
    d.ellipse(x, y, br - 0.6, br - 0.6, c);
    d.p(Math.round(x - br * 0.4), Math.round(y - br * 0.4), light > 0 ? '#86c26c' : '#4f9f5c');
  }
  d.ellipse(cx - 10, cy - 10, 9, 7, '#9ad27e', 0.18);
}

export function trunk(d, left) {
  const X = (x, w = 1) => (left ? x : 32 - x - w);
  d.ellipse(left ? 32 : 0, 17, 20, 6, '#000000', 0.2); // shade under the crown
  d.r(X(26, 6), 0, 6, 24, '#6b4a30');
  d.r(X(26, 2), 0, 2, 24, left ? '#8a6545' : '#5d3f2a');
  for (const y of [5, 11, 17]) d.r(X(27, 3), y, 3, 1, '#5d3f2a');
  d.r(X(22, 10), 22, 10, 3, '#5d3f2a'); // roots
  d.r(X(20, 4), 24, 4, 2, '#5d3f2a');
}

export function benchFront(d, left) {
  const X = (x, w = 1) => (left ? x : 32 - x - w);
  softShadow(d, left ? 20 : 12, 28, 16, 2.4);
  for (const y of [4, 10]) {
    d.r(X(2, 30), y, 30, 4, '#c9a77c');
    d.r(X(2, 30), y, 30, 1, '#dcc09a');
    d.r(X(2, 30), y + 3, 30, 1, '#8a6d4f');
  }
  d.r(X(2, 30), 16, 30, 6, '#c9a77c');
  d.r(X(2, 30), 16, 30, 1, '#dcc09a');
  d.r(X(2, 30), 21, 30, 1, '#8a6d4f');
  d.r(X(2, 4), 2, 4, 24, '#3b4455'); // cast-iron end
  d.r(X(2, 1), 2, 1, 24, left ? '#5d6773' : '#2a313d');
  d.r(X(2, 4), 24, 4, 4, '#2a313d');
}

function bed(d, flower) {
  d.r(0, 6, 32, 24, '#7a6a5c');
  d.r(0, 6, 32, 2, '#9a8a7a');
  d.r(0, 28, 32, 2, '#5a4c40');
  d.r(2, 8, 28, 20, '#5d4532');
  const rnd = rand(flower.length * 13);
  for (let i = 0; i < 30; i++) d.p(2 + Math.floor(rnd() * 28), 8 + Math.floor(rnd() * 20), '#4a3626');
  for (let i = 0; i < 12; i++) {
    const x = 5 + (i % 4) * 7 + ((Math.floor(i / 4) % 2) * 3);
    const y = 11 + Math.floor(i / 4) * 6;
    d.r(x, y + 2, 1, 4, '#3f8f4f');
    d.r(x + 1, y + 4, 2, 1, '#62b06f');
    const c = flower[i % flower.length];
    d.ellipse(x + 0.5, y + 0.5, 2.2, 2.2, c);
    d.p(x, y, '#ffffff', 0.5);
    d.p(x + 1, y + 1, '#f2c94c');
  }
}

export const OUTDOOR_ART = {
  grass: hd((d) => grassHD(d, 3)),
  'grass-b': hd((d) => grassHD(d, 9, () => {
    d.r(4, 18, 6, 2, G.grassDark, 0.8);
    d.r(20, 6, 6, 2, G.grassDark, 0.8);
  })),
  'grass-flowers': hd((d) => grassHD(d, 15, (rnd) => {
    for (let i = 0; i < 7; i++) {
      const x = 2 + Math.floor(rnd() * 27);
      const y = 2 + Math.floor(rnd() * 27);
      const c = ['#ffffff', '#f2c94c', '#e07aa0'][i % 3];
      d.p(x, y + 1, G.blade);
      for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) d.p(x + dx, y + dy - 1, c);
      d.p(x, y - 1, '#f2c94c');
    }
  })),
  path: hd((d) => paversHD(d, '#d8cdb8', '#b8ab92', '#e8dfcc', 16)),
  'trunk-l': hd((d) => trunk(d, true)),
  'trunk-r': hd((d) => trunk(d, false)),
  'crown-tl': hd((d) => crown(d, 'tl')),
  'crown-tr': hd((d) => crown(d, 'tr')),
  'crown-bl': hd((d) => crown(d, 'bl')),
  'crown-br': hd((d) => crown(d, 'br')),
  bush: hd((d) => {
    softShadow(d, 18, 28, 14, 3);
    d.ellipse(16, 16, 14, 12, '#2f6f3c');
    d.ellipse(15, 15, 12.5, 10.5, '#3f8f4f');
    const rnd = rand(31);
    for (let i = 0; i < 26; i++) {
      const x = 6 + Math.floor(rnd() * 20);
      const y = 6 + Math.floor(rnd() * 17);
      d.ellipse(x, y, 2, 2, x + y < 30 ? '#62b06f' : '#357a43');
    }
    d.ellipse(11, 10, 5, 4, '#86c26c', 0.45);
  }),
  hedge: hd((d) => {
    d.r(0, 4, 32, 24, '#2f6f3c');
    d.r(0, 4, 32, 18, '#3f8f4f');
    const rnd = rand(37);
    for (let i = 0; i < 40; i++) d.ellipse(Math.floor(rnd() * 32), 5 + Math.floor(rnd() * 16), 1.6, 1.6, rnd() < 0.5 ? '#62b06f' : '#357a43');
    d.r(0, 4, 32, 2, '#62b06f');
    d.r(0, 4, 32, 1, '#86c26c');
    d.r(0, 28, 32, 4, '#000000', 0.15);
  }),
  flowerbed: hd((d) => bed(d, ['#e07aa0', '#f2c94c', '#ffffff', '#e85d5d'])),
  'flowerbed-b': hd((d) => bed(d, ['#b39ddb', '#ffffff'])),
  'bench-l': hd((d) => benchFront(d, true)),
  'bench-r': hd((d) => benchFront(d, false)),
};

/** A tree with its trunk at (x, y) and (x+1, y); the crown covers rows y-2 and y-1 on the Above layer. */
export function tree(f, x, y) {
  f.prop(x, y, f.F('trunk-l')); f.prop(x + 1, y, f.F('trunk-r'));
  f.above(x, y - 2, f.F('crown-tl')); f.above(x + 1, y - 2, f.F('crown-tr'));
  f.above(x, y - 1, f.F('crown-bl')); f.above(x + 1, y - 1, f.F('crown-br'));
}
