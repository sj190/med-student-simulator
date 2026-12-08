// Outdoor tiles shared by the campus and any garden or courtyard (grass, paths, trees, hedges, flower
// beds, benches). A floor adds the names it uses to its TILES list and spreads OUTDOOR_ART into its ART.
// Trees are 2x3 tiles: trunk-l/r on the Decor layer, crown-tl/tr/bl/br on the Above layer (see tree()).

import { C, rand } from './pixels.mjs';

export const G = { grass: '#6fae5a', grassDark: '#5a9a48', grassLight: '#86c26c', blade: '#4f8a3f' };

export function grass(d, seed, extra) {
  d.r(0, 0, 16, 16, G.grass);
  const rnd = rand(seed);
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(rnd() * 16);
    const y = Math.floor(rnd() * 16);
    d.p(x, y, rnd() < 0.5 ? G.grassDark : G.grassLight);
    if (rnd() < 0.3) d.p(x, y - 1, G.blade);
  }
  extra?.(rnd);
}

export function pavers(d, base, line, hi, size) {
  d.r(0, 0, 16, 16, base);
  for (let y = 0; y < 16; y += size) {
    d.r(0, y + size - 1, 16, 1, line);
    d.r(0, y, 16, 1, hi, 0.6);
    const off = (y / size) % 2 ? size / 2 : 0;
    for (let x = off; x < 16 + size; x += size) { d.r(x - 1, y, 1, size, line); d.r(x, y, 1, size - 1, hi, 0.4); }
  }
}

export function crown(d, part) {
  const left = part[1] === 'l';
  const top = part[0] === 't';
  const cx = left ? 16 : 0;
  const cy = top ? 16 : 0;
  const rnd = rand(part.charCodeAt(0) * 11 + part.charCodeAt(1) * 3);
  d.ellipse(cx, cy + 1, 15, 14, '#2f6f3c');
  d.ellipse(cx - 1, cy, 13.5, 12.5, '#3f8f4f');
  for (let i = 0; i < 90; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 12;
    const x = Math.round(cx - 1 + Math.cos(a) * r);
    const y = Math.round(cy + Math.sin(a) * r * 0.9);
    d.r(x, y, 2, 2, ['#3f8f4f', '#4f9f5c', '#62b06f', '#357a43'][Math.floor(rnd() * 4)], 0.95);
  }
  d.ellipse(cx - 5, cy - 5, 5, 4, '#86c26c', 0.35);
}

export function trunk(d, left) {
  const X = (x, w = 1) => (left ? x : 16 - x - w);
  d.ellipse(left ? 16 : 0, 9, 10, 3, '#000000', 0.2); // shade under the crown
  d.r(X(13, 3), 0, 3, 12, '#6b4a30'); d.r(X(13), 0, 1, 12, '#7f5a3b');
  d.r(X(11, 5), 11, 5, 2, '#5d3f2a'); // roots
}

export function benchFront(d, left) {
  const X = (x, w = 1) => (left ? x : 16 - x - w);
  d.shadow(left ? 10 : 6, 14, 8, 1.3);
  d.r(X(1, 15), 2, 15, 2, C.woodLight); d.r(X(1, 15), 5, 15, 2, C.woodLight); // backrest slats
  d.r(X(1, 15), 3, 15, 1, C.woodDark); d.r(X(1, 15), 6, 15, 1, C.woodDark);
  d.r(X(1, 15), 8, 15, 3, '#c9a77c'); d.r(X(1, 15), 10, 15, 1, C.woodDark); // seat
  d.r(X(1, 2), 1, 2, 12, '#3b4455'); d.r(X(1, 2), 12, 2, 2, '#2a313d'); // cast-iron end
}

export const OUTDOOR_ART = {
  grass: (d) => grass(d, 3),
  'grass-b': (d) => grass(d, 9, () => { d.r(2, 9, 3, 1, G.grassDark); d.r(10, 3, 3, 1, G.grassDark); }),
  'grass-flowers': (d) => grass(d, 15, (rnd) => {
    for (let i = 0; i < 6; i++) { const x = 1 + Math.floor(rnd() * 14); const y = 1 + Math.floor(rnd() * 14); d.p(x, y, ['#ffffff', '#f2c94c', '#e07aa0'][i % 3]); }
  }),
  path: (d) => pavers(d, '#d8cdb8', '#b8ab92', '#e8dfcc', 8),
  'trunk-l': (d) => trunk(d, true),
  'trunk-r': (d) => trunk(d, false),
  'crown-tl': (d) => crown(d, 'tl'),
  'crown-tr': (d) => crown(d, 'tr'),
  'crown-bl': (d) => crown(d, 'bl'),
  'crown-br': (d) => crown(d, 'br'),
  bush: (d) => {
    d.shadow(9, 14, 7, 1.6);
    d.ellipse(8, 8, 7, 6, '#2f6f3c'); d.ellipse(7.5, 7.5, 6, 5, '#3f8f4f');
    const rnd = rand(31);
    for (let i = 0; i < 20; i++) d.p(3 + Math.floor(rnd() * 10), 3 + Math.floor(rnd() * 9), '#62b06f');
    d.ellipse(6, 5, 2.5, 2, '#86c26c', 0.5);
  },
  hedge: (d) => {
    d.r(0, 2, 16, 12, '#2f6f3c'); d.r(0, 2, 16, 9, '#3f8f4f');
    const rnd = rand(37);
    for (let i = 0; i < 26; i++) d.p(Math.floor(rnd() * 16), 2 + Math.floor(rnd() * 9), rnd() < 0.5 ? '#62b06f' : '#357a43');
    d.r(0, 2, 16, 1, '#62b06f'); d.r(0, 14, 16, 2, '#000000', 0.15);
  },
  flowerbed: (d) => {
    d.r(0, 3, 16, 12, '#7a6a5c'); d.r(0, 3, 16, 1, '#9a8a7a'); d.r(1, 4, 14, 10, '#5d4532');
    const cols = ['#e07aa0', '#f2c94c', '#ffffff', '#e85d5d'];
    for (let i = 0; i < 12; i++) { const x = 2 + (i % 4) * 3.5; const y = 5 + Math.floor(i / 4) * 3; d.r(Math.round(x), y + 1, 1, 2, '#3f8f4f'); d.ellipse(x + 0.5, y + 0.5, 1.2, 1.2, cols[i % 4]); }
  },
  'flowerbed-b': (d) => {
    d.r(0, 3, 16, 12, '#7a6a5c'); d.r(0, 3, 16, 1, '#9a8a7a'); d.r(1, 4, 14, 10, '#5d4532');
    for (let i = 0; i < 12; i++) { const x = 2 + (i % 4) * 3.5; const y = 5 + Math.floor(i / 4) * 3; d.r(Math.round(x), y + 1, 1, 2, '#3f8f4f'); d.ellipse(x + 0.5, y + 0.5, 1.2, 1.2, ['#b39ddb', '#ffffff'][i % 2]); }
  },
  'bench-l': (d) => benchFront(d, true),
  'bench-r': (d) => benchFront(d, false),
};

/** A tree with its trunk at (x, y) and (x+1, y); the crown covers rows y-2 and y-1 on the Above layer. */
export function tree(f, x, y) {
  f.prop(x, y, f.F('trunk-l')); f.prop(x + 1, y, f.F('trunk-r'));
  f.above(x, y - 2, f.F('crown-tl')); f.above(x + 1, y - 2, f.F('crown-tr'));
  f.above(x, y - 1, f.F('crown-bl')); f.above(x + 1, y - 1, f.F('crown-br'));
}
