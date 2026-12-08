// Psychiatry floor: a locked inpatient psychiatric unit. Calm colours, soft furniture, safety-minded rooms
// (low platform beds, no IV poles or cords). See docs/FLOORS.md.
// Run:  node scripts/floors/psych.mjs
// Output: public/assets/maps/psych-floor.tmj and public/assets/tiles/psych-props.png
//
// Layout, west -> east. North side: Elevator lobby (outside the locked unit door) | Treatment team room
// (Dr. Cole) | Day room (wide opening onto the hallway) | Group room (circle of chairs) | Rooms 1-3.
// South side: Comfort room | Rooms 4-5 | Nurses' station (behind a glass counter) | Rooms 6-10.
// All patient rooms are singles. East end: the Quiet Garden, a walled courtyard through glass doors at the
// end of the hallway (grass, a path loop, raised beds, a bird bath, trees and benches).
// Rows: 0 cap, 1-2 north faces, 3-8 north rooms, 9 cap, 10-11 hallway wall face, 12-15 hallway,
//       16 cap, 17-18 south room faces, 19-23 south rooms, 24 cap.

import { createFloor } from '../lib/floor-kit.mjs';
import { C, faceLower, faceUpper, plate, rand } from '../lib/pixels.mjs';
import { OUTDOOR_ART, tree } from '../lib/outdoor-art.mjs';

// ---------------------------------------------------------------------------------------------
// Psychiatry's own tiles (psych-props.png). APPEND ONLY once the map uses them. [name, blocks?]
// ---------------------------------------------------------------------------------------------
const TILES = [
  // floors
  ['psych-hall', false],
  ['psych-hall-fleck', false],
  ['psych-wood', false],
  ['psych-carpet', false],
  ['comfort-mat', false],
  ['rug-nw', false], ['rug-n', false], ['rug-ne', false],
  ['rug-w', false], ['rug-c', false], ['rug-e', false],
  ['rug-sw', false], ['rug-s', false], ['rug-se', false],
  // wall faces
  ['psych-face-lower', true],
  ['face-keypad', true],
  ['safe-window-upper', true],
  ['safe-window-lower', true],
  ['tv-l', true], ['tv-r', true],
  ['art-landscape', true],
  ['art-abstract', true],
  ['art-flowers', true],
  ['mural-l', true], ['mural-r', true],
  ['face-schedule', true],
  // props
  ['psych-bed-head', true],
  ['psych-bed-foot-a', true], ['psych-bed-foot-b', true], ['psych-bed-foot-c', true],
  ['nightstand', true],
  ['wardrobe-upper', true], ['wardrobe-lower', true],
  ['room-desk', true],
  ['chair-s', true], ['chair-n', true], ['chair-e', true], ['chair-w', true],
  ['sofa-back-l', true], ['sofa-back-r', true],
  ['armchair-e', true], ['armchair-w', true],
  ['tv-console-l', true], ['tv-console-r', true],
  ['game-table', true],
  ['puzzle-table', true],
  ['bookcase-upper', true], ['bookcase-lower', true],
  ['bean-bag-a', true], ['bean-bag-b', true],
  ['blanket-basket', true],
  ['aquarium', true],
  ['easel', true],
  ['glass-counter', true], ['glass-counter-pass', true], ['glass-counter-end', true],
  ['conf-table-l', true], ['conf-table-m', true], ['conf-table-r', true],
  ['lockers-upper', true], ['lockers-lower', true],
  ['glass-pane', true], ['glass-pane-end', true],
  // quiet garden (shared outdoor tiles + its own)
  ['grass', false], ['grass-b', false], ['grass-flowers', false], ['path', false],
  ['trunk-l', true], ['trunk-r', true], ['crown-tl', false], ['crown-tr', false], ['crown-bl', false], ['crown-br', false],
  ['bush', true], ['flowerbed', true], ['flowerbed-b', true], ['bench-l', true], ['bench-r', true],
  ['vine-upper', true], ['vine-lower', true],
  ['garden-sign', true],
  ['raised-bed', true], ['raised-bed-b', true],
  ['bird-bath', true],
  ['garden-door', false],
];

// soft lavender (the floor's accent), sage, plum, birch wood
const V = { purple: '#8a5fb0', light: '#b08fd0', pale: '#dccfec', paler: '#ece4f5', groove: '#c6b3de', dark: '#6a4590' };
const SAGE = { base: '#8fb79a', light: '#b3d3bb', dark: '#6c957a' };
const PLUM = { base: '#7a5a96', light: '#9877b3', dark: '#5c4275' };
const TEAL = { base: '#5fa3a0', light: '#86c2bf', dark: '#437f7c' };
const DUSK = { base: '#6f97a8', light: '#93b7c6', dark: '#517586' };
const BIRCH = { base: '#e3cfaa', light: '#eedfc2', dark: '#cbb38a' };
const QUILTS = {
  a: { base: '#a58bc7', light: '#c3aede', dark: '#7f65a3' },
  b: { base: '#8fb79a', light: '#b3d3bb', dark: '#6c957a' },
  c: { base: '#8aa9cf', light: '#adc5e3', dark: '#6886ad' },
};
const WOOD_TOP = '#dcc09a';

/** Light birch planks (day room, group room, patient rooms). */
function planks(d) {
  d.r(0, 0, 16, 16, BIRCH.base);
  for (const y of [0, 4, 8, 12]) { d.r(0, y, 16, 1, BIRCH.light); d.r(0, y + 3, 16, 1, BIRCH.dark); }
  for (const [x, y] of [[6, 0], [13, 4], [2, 8], [9, 12]]) { d.r(x, y, 1, 3, BIRCH.dark); d.p(x + 1, y + 1, BIRCH.light); }
  const rnd = rand(41);
  for (let i = 0; i < 6; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), '#d8c39c');
}

/** Calm-blue vinyl squares (hallway, lobby, station). */
function hallTile(d, fleck) {
  d.r(0, 0, 16, 16, '#cbd9e7');
  d.r(0, 0, 16, 1, '#dce6f0'); d.r(0, 0, 1, 16, '#dce6f0');
  d.r(0, 15, 16, 1, '#b5c6d8'); d.r(15, 0, 1, 16, '#b5c6d8');
  const rnd = rand(fleck ? 43 : 31);
  for (let i = 0; i < 10; i++) d.p(1 + Math.floor(rnd() * 14), 1 + Math.floor(rnd() * 14), rnd() < 0.5 ? '#d7e2ed' : '#bfcedd');
  if (fleck) for (const [x, y] of [[4, 5], [11, 3], [8, 10], [3, 12], [12, 12]]) d.p(x, y, V.light);
}

/** One piece of a lavender area rug laid on the birch floor; n/s/w/e = which edges this piece has. */
function rug(d, n, s, w, e) {
  planks(d);
  const field = '#cdbbe2', border = '#9a7fbf', borderLight = '#b39ad3', stripe = '#ece4f5', dot = '#b9a3d6';
  const x0 = w ? 1 : 0, x1 = e ? 15 : 16, y0 = n ? 1 : 0, y1 = s ? 15 : 16;
  d.r(x0, y0, x1 - x0, y1 - y0, field);
  for (const [px, py] of [[4, 4], [12, 12], [12, 4], [4, 12]]) {
    if ((px + py) % 16 !== 0) continue; // diamonds on a diagonal grid
    d.p(px, py - 1, dot); d.p(px - 1, py, dot); d.p(px + 1, py, dot); d.p(px, py + 1, dot);
  }
  const ix0 = w ? 3 : 0, ix1 = e ? 13 : 16, iy0 = n ? 3 : 0, iy1 = s ? 13 : 16;
  if (n) d.r(ix0, 3, ix1 - ix0, 1, stripe);
  if (s) d.r(ix0, 12, ix1 - ix0, 1, stripe);
  if (w) d.r(3, iy0, 1, iy1 - iy0, stripe);
  if (e) d.r(12, iy0, 1, iy1 - iy0, stripe);
  if (n) { d.r(x0, 1, x1 - x0, 2, border); d.r(x0, 1, x1 - x0, 1, borderLight); }
  if (s) { d.r(x0, 13, x1 - x0, 2, border); d.r(x0, 15, x1 - x0, 1, '#000000', 0.12); }
  if (w) { d.r(1, y0, 2, y1 - y0, border); d.r(1, y0, 1, y1 - y0, borderLight); }
  if (e) { d.r(13, y0, 2, y1 - y0, border); d.r(15, y0 + 1, 1, y1 - y0, '#000000', 0.12); }
  // rounded corners
  if (n && w) d.p(1, 1, BIRCH.base);
  if (n && e) d.p(14, 1, BIRCH.base);
  if (s && w) d.p(1, 14, BIRCH.base);
  if (s && e) d.p(14, 14, BIRCH.base);
}

/** Lower wall face with a wooden chair rail and a soft lavender beadboard wainscot. */
function psychLower(d) {
  faceLower(d);
  d.r(0, 5, 16, 6, V.pale);
  for (const x of [3, 7, 11, 15]) { d.r(x, 5, 1, 6, V.groove); d.r(x - 3, 5, 1, 6, V.paler, 0.8); }
  d.r(0, 3, 16, 1, '#dcc09a'); d.r(0, 4, 16, 1, C.wood); // chair rail
  d.r(0, 5, 16, 1, '#000000', 0.1);
  d.r(0, 10, 16, 1, V.groove);
}

/** Framed picture on the upper wall face (behind clear acrylic). */
function picture(d, draw) {
  faceUpper(d);
  plate(d, 2, 4, 12, 9, '#f2eee6', C.woodDark);
  draw();
  for (let i = 0; i < 3; i++) d.p(4 + i, 7 - i, '#ffffff', 0.5); // acrylic glare
}

/** Rolling hills across a 2-tile mural (gx = x across both tiles). */
function mural(d, left) {
  faceUpper(d);
  const off = left ? 0 : 16;
  const x0 = left ? 1 : 0, x1 = left ? 16 : 15;
  for (let x = x0; x < x1; x++) {
    const gx = x + off;
    d.r(x, 4, 1, 10, '#d6e7f2'); // sky
    d.r(x, 4, 1, 2, '#e6f0f6');
    const far = 8 + Math.round(1.5 * Math.sin(gx * 0.32));
    d.r(x, far, 1, 14 - far, '#bcaedb'); // distant lavender hills
    const near = 10 + Math.round(1.6 * Math.sin(gx * 0.22 + 2));
    d.r(x, near, 1, 14 - near, SAGE.base);
    d.p(x, near, SAGE.light);
  }
  if (left) { d.ellipse(6, 6.5, 1.8, 1.8, '#f5dc9a'); d.p(5, 6, '#fbeec4'); }
  else { d.r(4, 5, 4, 1, '#ffffff'); d.r(3, 6, 6, 1, '#ffffff'); d.r(10, 7, 3, 1, '#ffffff', 0.8); }
  d.r(x0, 14, x1 - x0, 1, '#000000', 0.08);
}

/** Wall TV (2 tiles) inside a clear protective case. */
function tv(d, left) {
  faceUpper(d);
  const ex = left ? 2 : 0; // enclosure x start
  d.r(left ? 3 : 0, 4, 14, 11, '#000000', 0.15); // shadow on the wall
  d.r(ex, 3, 14, 11, '#c9d1da');
  d.r(ex, 3, 14, 1, C.steelLight);
  const sx = left ? 3 : 0, sw = 13;
  d.r(sx, 4, sw, 9, '#2b2f3a'); // bezel
  const ix = left ? 4 : 0, iw = 12;
  d.r(ix, 5, iw, 7, '#7ea6c9'); // calm nature programme: sky, water, hills
  d.r(ix, 5, iw, 2, '#9fc0dc');
  for (let x = ix; x < ix + iw; x++) {
    const gx = x + (left ? 0 : 16);
    const h = 9 + Math.round(Math.sin(gx * 0.4));
    d.r(x, h, 1, 12 - h, '#5d8f76');
  }
  d.r(ix, 11, iw, 1, '#4d7f69');
  if (left) d.ellipse(7, 6.5, 1.2, 1.2, '#f5dc9a');
  if (!left) d.r(13, 3, 1, 11, C.steelDark); // case edge
  for (let i = 0; i < 4; i++) d.p((left ? 5 : 3) + i, 10 - i, '#ffffff', 0.35); // glare
}

/** Low platform bed, foot end, with a quilt in colour q. */
function bedFoot(d, q) {
  d.shadow(9, 14.5, 7.5, 1.3);
  d.r(1, 0, 1, 11, C.woodLight); d.r(14, 0, 1, 11, C.wood); // frame sides
  d.r(2, 0, 12, 10, q.base);
  d.r(2, 0, 12, 1, C.white); d.r(2, 1, 12, 1, q.light); // folded-down sheet
  for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) if ((i + j) % 2) d.r(2 + i * 4, 2 + j * 4, 4, 4, '#ffffff', 0.13); // patchwork
  d.r(13, 1, 1, 9, q.dark); d.r(2, 9, 12, 1, q.dark);
  d.r(1, 10, 14, 3, C.woodLight); d.r(1, 10, 14, 1, WOOD_TOP); d.r(14, 10, 1, 3, C.wood); // low footboard
  d.r(1, 12, 14, 1, C.wood);
  d.r(2, 13, 12, 1, C.woodDark); // plinth (no wheels)
}

/** Simple wooden chair with a sage cushion. dir: s = facing down (front), n = facing up (back), e / w. */
function chair(d, dir) {
  d.shadow(8.5, 14.5, 5, 1.4);
  if (dir === 's') {
    d.r(4, 2, 8, 6, C.wood); d.r(4, 2, 8, 1, C.woodLight);
    d.r(5, 3, 6, 4, SAGE.base); d.r(5, 3, 6, 1, SAGE.light);
    d.r(4, 8, 8, 3, SAGE.base); d.r(4, 8, 8, 1, SAGE.light); d.r(4, 10, 8, 1, SAGE.dark);
    d.r(4, 11, 8, 1, C.wood);
    d.r(4, 12, 1, 2, C.woodDark); d.r(11, 12, 1, 2, C.woodDark);
  } else if (dir === 'n') {
    d.r(4, 4, 8, 3, SAGE.base); d.r(4, 4, 8, 1, SAGE.light); // seat, seen past the back
    d.r(4, 6, 8, 6, C.wood); d.r(4, 6, 8, 1, C.woodLight); d.r(11, 6, 1, 6, C.woodDark);
    d.r(5, 8, 6, 1, C.woodDark, 0.5);
    d.r(4, 12, 1, 2, C.woodDark); d.r(11, 12, 1, 2, C.woodDark);
  } else {
    const E = dir === 'e';
    const X = (x, w = 1) => (E ? x : 16 - x - w);
    d.r(X(4, 2), 2, 2, 10, C.wood); d.r(X(4), 2, 1, 10, E ? C.woodLight : C.woodDark); // back post
    d.r(X(6), 3, 1, 5, SAGE.base);
    d.r(X(5, 8), 8, 8, 3, SAGE.base); d.r(X(5, 8), 8, 8, 1, SAGE.light); d.r(X(5, 8), 10, 8, 1, SAGE.dark);
    d.r(X(4, 9), 11, 9, 1, C.wood);
    d.r(X(4), 12, 1, 2, C.woodDark); d.r(X(12), 12, 1, 2, C.woodDark);
  }
}

/** Plum sofa seen from behind (it faces the TV), left or right half. */
function sofaBack(d, left) {
  const X = (x, w = 1) => (left ? x : 16 - x - w);
  d.shadow(left ? 10 : 6, 14.5, 8, 1.5);
  d.r(X(1, 15), 4, 15, 3, PLUM.light); // seat cushions beyond the back
  d.r(X(15), 4, 1, 3, PLUM.base);
  d.r(X(0, 3), 2, 3, 5, PLUM.base); d.r(X(0, 3), 2, 3, 1, '#b195c9'); // arm
  d.r(X(0, 16), 6, 16, 6, PLUM.base); d.r(X(0, 16), 6, 16, 1, PLUM.light); // backrest
  d.r(X(0, 16), 11, 16, 1, PLUM.dark);
  if (left) d.r(0, 2, 1, 10, PLUM.light); else d.r(15, 2, 1, 10, PLUM.dark);
  d.r(X(1), 12, 1, 2, C.woodDeep);
}

/** Upholstered armchair seen from the side, facing east or west. */
function armchair(d, east) {
  const X = (x, w = 1) => (east ? x : 16 - x - w);
  d.shadow(8.5, 14.5, 6, 1.5);
  d.r(X(2, 4), 2, 4, 9, DUSK.base); d.r(X(3, 2), 1, 2, 1, DUSK.base); // back
  d.r(X(2), 2, 1, 9, east ? DUSK.light : DUSK.dark);
  d.r(X(6, 7), 5, 7, 2, DUSK.light); // seat cushion top
  d.r(X(4, 9), 6, 9, 5, DUSK.base); d.r(X(4, 9), 6, 9, 1, DUSK.light); // near arm
  d.r(X(12), 7, 1, 4, DUSK.dark);
  d.r(X(2, 11), 11, 11, 1, DUSK.dark);
  d.r(X(3), 12, 1, 2, C.woodDeep); d.r(X(12), 12, 1, 2, C.woodDeep);
}

/** Low wooden TV console (2 tiles). */
function tvConsole(d, left) {
  const X = (x, w = 1) => (left ? x : 16 - x - w);
  d.shadow(left ? 10 : 6, 14.5, 8, 1.3);
  d.r(X(1, 15), 7, 15, 7, C.woodLight);
  d.r(X(1, 15), 6, 15, 2, WOOD_TOP);
  d.r(X(1, 15), 9, 15, 1, C.wood, 0.6);
  d.r(X(8), 9, 1, 4, C.wood); // door seam
  d.r(X(5, 2), 11, 2, 1, C.woodDeep); d.r(X(10, 2), 11, 2, 1, C.woodDeep); // recessed pulls
  d.r(X(1, 15), 13, 15, 1, C.woodDark);
  if (!left) d.r(14, 6, 1, 8, C.wood);
  if (left) { // board game boxes
    d.r(4, 3, 8, 2, '#4a7fb0'); d.r(4, 3, 8, 1, '#6f9cc8');
    d.r(5, 1, 7, 2, '#d98f6a'); d.r(5, 1, 7, 1, '#eaa988');
    d.r(5, 5, 6, 1, '#000000', 0.15);
  } else { // a stack of books
    d.r(4, 3, 6, 1, SAGE.base); d.r(5, 2, 5, 1, V.light); d.r(4, 4, 7, 1, '#e3b778'); d.r(4, 5, 7, 1, '#000000', 0.12);
  }
}

/** Bookcase in light wood with soft-coloured books (upper / lower tile). */
function bookcase(d, top) {
  const books = ['#a58bc7', '#8fb79a', '#8aa9cf', '#e3b778', '#d99a9a', '#efe9dc', '#7a9fb0'];
  if (top) { d.r(2, 1, 12, 1, WOOD_TOP); d.r(1, 2, 14, 14, C.woodLight); d.r(1, 2, 14, 1, WOOD_TOP); }
  else d.r(1, 0, 14, 14, C.woodLight);
  d.r(14, top ? 2 : 0, 1, top ? 14 : 14, C.wood);
  const shelves = top ? [4, 11] : [1];
  for (const y of shelves) {
    d.r(2, y, 12, 6, C.wood); // back panel
    let x = 2, k = y;
    while (x < (top && y === 4 ? 10 : 13)) {
      const w = 1 + (k % 2), h = 4 + (k % 3 === 0 ? 1 : 0);
      d.r(x, y + 6 - h, w, h, books[k % books.length]);
      d.r(x, y + 6 - h, w, 1, '#ffffff', 0.25);
      x += w; k += 3;
    }
    d.r(2, y + 6, 12, 1, C.woodDark); // shelf board
  }
  if (top) { // small plant on the top shelf
    d.r(11, 8, 2, 2, '#c06a42'); d.ellipse(12, 6.5, 1.8, 1.6, C.greenLight); d.p(11, 6, '#8fd49a');
  } else { // fabric bins
    d.r(2, 8, 5, 4, SAGE.base); d.r(2, 8, 5, 1, SAGE.light);
    d.r(8, 8, 5, 4, V.light); d.r(8, 8, 5, 1, V.pale);
    d.r(2, 12, 12, 1, C.woodDark);
    d.r(1, 14, 14, 1, C.woodDark); d.r(2, 15, 13, 1, '#000000', 0.15);
  }
}

function beanBag(d, col) {
  d.shadow(9, 13.5, 6.5, 1.8);
  d.ellipse(8.5, 9, 6.5, 4.8, col.dark);
  d.ellipse(8, 8.5, 6, 4.3, col.base);
  d.ellipse(6.5, 7, 3.2, 2.2, col.light);
  d.ellipse(9.5, 9, 2.5, 1.4, col.dark, 0.45); // where someone sat
  d.p(5, 6, '#ffffff', 0.4);
}

/** Station counter with a glass partition above it. kind: plain | pass (speaking hole + slot) | end. */
function glassCounter(d, kind) {
  const end = kind === 'end';
  const gx1 = end ? 13 : 16;
  d.shadow(8, 15, 9, 1.2);
  // glass
  if (kind === 'pass') {
    d.r(0, 0, 16, 7, '#bcdcee', 0.6);
    d.r(0, 7, 5, 1, '#bcdcee', 0.6); d.r(11, 7, 5, 1, '#bcdcee', 0.6);
    d.r(5, 7, 6, 1, C.steelDark); // pass-through slot
    for (const [x, y] of [[7, 3], [9, 3], [8, 4], [7, 5], [9, 5]]) d.p(x, y, C.steelDark); // speaking holes
  } else d.r(0, 0, gx1, 8, '#bcdcee', 0.6);
  for (let i = 0; i < 3; i++) d.p(2 + i, 4 - i, '#ffffff', 0.6); // glare (continues from the pane above)
  d.r(end ? 13 : 15, 0, end ? 2 : 1, 8, C.steelDark); // post
  // counter
  const cx1 = end ? 15 : 16;
  d.r(0, 8, cx1, 2, C.woodLight); d.r(0, 8, cx1, 1, WOOD_TOP);
  d.r(0, 10, cx1, 5, V.pale); d.r(0, 10, cx1, 1, '#000000', 0.12);
  for (const x of [3, 7, 11, 15]) if (x < cx1) d.r(x, 11, 1, 4, V.groove);
  d.r(0, 14, cx1, 1, V.dark);
  if (end) d.r(14, 8, 1, 7, V.groove);
}

/** Upper part of the station's glass window, standing on the counter below it. */
function glassPane(d, end) {
  const gx1 = end ? 13 : 16;
  d.r(0, 5, gx1, 11, '#bcdcee', 0.6);
  d.r(0, 5, gx1, 2, '#d3eef9', 0.5);
  d.r(0, 3, gx1, 1, C.steelLight); d.r(0, 4, gx1, 1, C.steel); // top frame
  for (let i = 0; i < 6; i++) d.p(5 + i, 15 - i, '#ffffff', 0.6); // glare
  for (let i = 0; i < 3; i++) d.p(9 + i, 15 - i, '#ffffff', 0.35);
  d.r(end ? 13 : 15, 3, end ? 2 : 1, 13, C.steelDark); // post
  if (end) d.r(13, 3, 2, 1, C.steel);
}

/** Long conference table in the team room (part l, m, r). */
function confTable(d, part) {
  const x0 = part === 'l' ? 2 : 0, x1 = part === 'r' ? 14 : 16;
  d.r(x0 + 1, 13, x1 - x0, 2, '#000000', 0.15);
  d.r(x0, 4, x1 - x0, 7, C.woodLight); d.r(x0, 4, x1 - x0, 1, WOOD_TOP);
  d.r(x0, 11, x1 - x0, 2, C.wood); d.r(x0, 12, x1 - x0, 1, C.woodDark);
  if (part === 'l') d.r(3, 13, 1, 2, C.woodDeep);
  if (part === 'r') { d.r(13, 4, 1, 9, C.wood); d.r(12, 13, 1, 2, C.woodDeep); }
  if (part === 'l') { d.r(4, 5, 5, 4, C.white); d.r(5, 6, 3, 1, '#c9cfe0'); d.r(5, 8, 2, 1, '#c9cfe0'); d.r(10, 6, 2, 3, '#ffffff'); d.r(10, 6, 2, 1, V.light); }
  if (part === 'm') { d.r(4, 5, 7, 4, '#5d6773'); d.r(5, 6, 5, 2, '#8fb5c9'); d.r(3, 9, 9, 1, C.steelDark); } // laptop
  if (part === 'r') { d.r(3, 5, 5, 4, V.purple); d.r(3, 5, 5, 1, V.light); d.r(9, 6, 3, 2, '#8aa9cf'); d.p(10, 5, C.white); }
}

/** Visitor lockers (2 columns per tile), upper / lower tile. */
function lockers(d, top) {
  const y0 = top ? 2 : 0, y1 = top ? 16 : 13;
  d.r(1, y0, 14, y1 - y0, '#b9b4cc');
  if (top) { d.r(1, 2, 14, 1, '#d6d2e3'); d.r(1, 3, 14, 1, '#9d97b5'); }
  for (const x of [1, 8]) {
    const dy0 = top ? 4 : 0, dy1 = top ? 16 : 12;
    d.r(x + 1, dy0, 5, dy1 - dy0, '#cbc6dc'); d.r(x + 1, dy0, 1, dy1 - dy0, '#dedaea'); // door, lit left edge
    d.r(x + 5, dy0, 1, dy1 - dy0, '#9d97b5');
    if (top) for (const y of [5, 7]) d.r(x + 2, y, 3, 1, '#9d97b5'); // vents
    else { d.r(x + 4, 3, 1, 2, '#6a6480'); d.p(x + 4, 3, C.yellow); } // key lock
    if (!top) d.r(x + 1, 11, 5, 1, '#9d97b5');
  }
  d.r(14, y0, 1, y1 - y0, '#8d87a6');
  if (!top) { d.r(1, 12, 14, 2, '#8d87a6'); d.r(2, 14, 14, 1, '#000000', 0.15); }
}

const ART = {
  'psych-hall': (d) => hallTile(d, false),
  'psych-hall-fleck': (d) => hallTile(d, true),
  'psych-wood': (d) => planks(d),
  'psych-carpet': (d) => {
    d.r(0, 0, 16, 16, '#8f88ad');
    const rnd = rand(47);
    for (let i = 0; i < 40; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), rnd() < 0.5 ? '#857ea3' : '#9b94b8');
    d.r(0, 15, 16, 1, '#857ea3', 0.6);
  },
  'comfort-mat': (d) => {
    d.r(0, 0, 16, 16, '#cfe1d5');
    for (const o of [0, 8]) {
      d.r(o, 0, 1, 16, '#e2eee6'); d.r(0, o, 16, 1, '#e2eee6');
      d.r(o + 7, 0, 1, 16, '#abc6b4'); d.r(0, o + 7, 16, 1, '#abc6b4');
    }
    for (const [x, y] of [[2, 2], [10, 2], [2, 10], [10, 10]]) d.r(x, y, 2, 1, '#ffffff', 0.35); // padding sheen
  },
  'rug-nw': (d) => rug(d, true, false, true, false),
  'rug-n': (d) => rug(d, true, false, false, false),
  'rug-ne': (d) => rug(d, true, false, false, true),
  'rug-w': (d) => rug(d, false, false, true, false),
  'rug-c': (d) => rug(d, false, false, false, false),
  'rug-e': (d) => rug(d, false, false, false, true),
  'rug-sw': (d) => rug(d, false, true, true, false),
  'rug-s': (d) => rug(d, false, true, false, false),
  'rug-se': (d) => rug(d, false, true, false, true),
  'psych-face-lower': (d) => psychLower(d),
  'face-keypad': (d) => {
    psychLower(d);
    plate(d, 5, 0, 7, 9, C.steelLight, C.steelDark);
    d.r(6, 1, 5, 1, '#3a4350'); d.p(10, 1, '#44d17a'); // display + lock light
    for (const y of [3, 5, 7]) for (const x of [6, 8, 10]) d.p(x, y, C.steel);
  },
  'safe-window-upper': (d) => {
    faceUpper(d);
    d.r(1, 4, 14, 12, '#f2f0f5'); d.r(1, 4, 14, 1, '#c9c4d4');
    d.r(2, 5, 12, 11, C.sky); d.r(2, 5, 12, 3, C.skyLight);
    for (let y = 6; y < 16; y += 2) d.r(2, y, 12, 1, '#ffffff', 0.12); // security mesh
    for (let x = 3; x < 14; x += 2) d.r(x, 5, 1, 11, '#ffffff', 0.12);
    for (let i = 0; i < 4; i++) d.p(4 + i, 11 - i, C.white, 0.7);
    d.r(14, 5, 1, 11, '#d6d1e0');
  },
  'safe-window-lower': (d) => {
    psychLower(d);
    d.r(1, 0, 14, 8, '#f2f0f5');
    d.r(2, 0, 12, 6, C.sky);
    for (let x = 2; x < 14; x++) d.r(x, 3 + ((x * 5) % 3 === 0 ? 0 : 1), 1, 3, x % 4 ? '#7fb08a' : '#6a9c76'); // treetops
    for (let y = 0; y < 6; y += 2) d.r(2, y, 12, 1, '#ffffff', 0.12);
    for (let x = 3; x < 14; x += 2) d.r(x, 0, 1, 6, '#ffffff', 0.12);
    d.r(14, 0, 1, 6, '#d6d1e0');
    d.r(0, 6, 16, 2, C.white); d.r(0, 6, 16, 1, '#ffffff');
    d.r(0, 8, 16, 1, '#000000', 0.15);
  },
  'tv-l': (d) => tv(d, true),
  'tv-r': (d) => tv(d, false),
  'art-landscape': (d) => picture(d, () => {
    d.r(3, 5, 10, 3, '#f6d6b8'); d.r(3, 7, 10, 2, '#efb7b0');
    d.ellipse(10, 7.5, 1.5, 1.5, '#fbe7a8');
    for (let x = 3; x < 13; x++) { const h = 9 + Math.round(Math.sin(x * 0.7)); d.r(x, h, 1, 12 - h, '#9a84c0'); }
    d.r(3, 11, 10, 1, '#7a68a3');
  }),
  'art-abstract': (d) => picture(d, () => {
    d.ellipse(6, 7.5, 2.5, 2.5, V.light);
    d.r(8, 6, 4, 5, TEAL.base); d.r(8, 6, 4, 1, TEAL.light);
    d.r(3, 10, 6, 1, '#e3b778'); d.r(10, 5, 2, 1, '#e88f8f');
  }),
  'art-flowers': (d) => picture(d, () => {
    d.r(3, 5, 10, 7, '#e8eef2');
    d.r(7, 9, 3, 3, '#8aa9cf'); d.r(7, 9, 3, 1, '#adc5e3'); // vase
    d.r(8, 6, 1, 3, SAGE.dark); d.p(6, 7, SAGE.dark); d.p(10, 7, SAGE.dark);
    d.r(5, 5, 2, 2, V.light); d.r(8, 4, 2, 2, '#f2d27a'); d.r(10, 5, 2, 2, '#e8a3b8'); d.p(6, 5, V.paler);
  }),
  'mural-l': (d) => mural(d, true),
  'mural-r': (d) => mural(d, false),
  'face-schedule': (d) => {
    faceUpper(d);
    plate(d, 2, 3, 12, 11, '#f5f7f9', V.dark);
    d.r(3, 4, 10, 2, V.light);
    const blocks = [SAGE.base, '#8aa9cf', '#e3b778', V.light, '#e8a3b8'];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      if ((r * 3 + c) % 4 === 3) continue;
      d.r(3 + c * 3 + (c ? 1 : 0), 7 + r * 2, 2, 1, blocks[(r * 3 + c) % blocks.length]);
    }
  },
  'psych-bed-head': (d) => {
    d.r(2, 0, 12, 1, WOOD_TOP); d.r(1, 1, 14, 3, C.woodLight); d.r(1, 1, 14, 1, WOOD_TOP); // rounded headboard
    d.r(14, 1, 1, 3, C.wood); d.r(1, 3, 14, 1, C.wood);
    d.r(1, 4, 1, 12, C.woodLight); d.r(14, 4, 1, 12, C.wood); // frame sides
    d.r(2, 4, 12, 12, C.white); d.r(13, 4, 1, 12, C.offWhite);
    d.r(4, 5, 8, 4, '#ffffff'); d.r(4, 8, 8, 1, '#d5dbe2'); d.r(11, 5, 1, 3, '#e6eaee'); // soft pillow
  },
  'psych-bed-foot-a': (d) => bedFoot(d, QUILTS.a),
  'psych-bed-foot-b': (d) => bedFoot(d, QUILTS.b),
  'psych-bed-foot-c': (d) => bedFoot(d, QUILTS.c),
  nightstand: (d) => {
    d.shadow(9, 14.5, 5.5, 1.3);
    d.r(3, 6, 10, 8, C.woodLight); d.r(4, 5, 8, 1, WOOD_TOP); d.r(3, 6, 10, 2, WOOD_TOP);
    d.r(12, 6, 1, 8, C.wood); d.r(4, 9, 8, 1, C.wood); d.r(7, 11, 2, 1, C.woodDeep);
    d.r(3, 13, 10, 1, C.woodDark);
    d.r(4, 3, 5, 3, V.purple); d.r(4, 3, 5, 1, V.light); d.r(4, 5, 5, 1, C.white); // book
    d.r(10, 3, 2, 3, '#ffffff'); d.r(10, 3, 2, 1, '#9fd3f0'); // paper cup of water
  },
  'wardrobe-upper': (d) => {
    d.r(2, 2, 12, 1, WOOD_TOP); d.r(1, 3, 14, 13, C.woodLight); d.r(1, 3, 14, 1, WOOD_TOP);
    d.r(14, 3, 1, 13, C.wood); d.r(8, 5, 1, 11, C.wood);
    d.r(2, 5, 1, 11, '#ffffff', 0.18); d.r(9, 5, 1, 11, '#ffffff', 0.18);
  },
  'wardrobe-lower': (d) => {
    d.r(1, 0, 14, 13, C.woodLight); d.r(14, 0, 1, 13, C.wood); d.r(8, 0, 1, 12, C.wood);
    d.r(2, 0, 1, 12, '#ffffff', 0.18); d.r(9, 0, 1, 12, '#ffffff', 0.18);
    d.r(6, 2, 1, 3, C.woodDeep); d.r(10, 2, 1, 3, C.woodDeep); // recessed pulls, no handles
    d.r(1, 12, 14, 1, C.wood); d.r(1, 13, 14, 2, C.woodDark);
    d.r(2, 15, 14, 1, '#000000', 0.15);
  },
  'room-desk': (d) => {
    d.shadow(9, 14.5, 7, 1.2);
    d.r(2, 5, 12, 1, WOOD_TOP); d.r(1, 6, 14, 5, C.woodLight); d.r(1, 6, 14, 1, WOOD_TOP);
    d.r(1, 11, 14, 2, C.wood); d.r(1, 12, 14, 1, C.woodDark); d.r(14, 6, 1, 6, C.wood); // wall-mounted, no legs
    d.r(3, 6, 5, 4, C.white); d.r(3, 6, 1, 4, V.purple); d.r(5, 7, 2, 1, '#c9cfe0'); d.r(5, 9, 2, 1, '#c9cfe0'); // notebook
    d.r(10, 7, 3, 1, '#e3b778'); d.r(10, 8, 3, 1, '#e88f8f'); d.r(10, 9, 3, 1, '#8aa9cf'); // crayons
  },
  'chair-s': (d) => chair(d, 's'),
  'chair-n': (d) => chair(d, 'n'),
  'chair-e': (d) => chair(d, 'e'),
  'chair-w': (d) => chair(d, 'w'),
  'sofa-back-l': (d) => sofaBack(d, true),
  'sofa-back-r': (d) => sofaBack(d, false),
  'armchair-e': (d) => armchair(d, true),
  'armchair-w': (d) => armchair(d, false),
  'tv-console-l': (d) => tvConsole(d, true),
  'tv-console-r': (d) => tvConsole(d, false),
  'game-table': (d) => {
    d.shadow(9, 14, 7, 1.8);
    d.r(7, 10, 2, 3, C.woodDark); d.r(5, 13, 6, 1, C.woodDark);
    d.ellipse(8, 6.5, 7, 5, C.wood);
    d.ellipse(8, 6, 6.5, 4.5, C.woodLight);
    d.r(4, 3, 8, 6, '#efe6d6'); // game board
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) if ((i + j) % 2) d.r(4 + i * 2, 3 + j * 2, 2, 2, '#8a6fa8');
    d.r(4, 9, 8, 1, '#000000', 0.12);
    d.p(5, 4, C.red); d.p(9, 6, C.red); d.p(7, 8, '#ffffff'); d.p(11, 4, '#ffffff'); // pieces
  },
  'puzzle-table': (d) => {
    d.shadow(9, 14.5, 7.5, 1.5);
    d.r(1, 4, 14, 7, C.woodLight); d.r(1, 4, 14, 1, WOOD_TOP);
    d.r(1, 11, 14, 2, C.wood); d.r(14, 4, 1, 9, C.wood);
    d.r(2, 13, 1, 2, C.woodDeep); d.r(13, 13, 1, 2, C.woodDeep);
    d.r(3, 5, 7, 3, '#9cc3e0'); d.r(3, 8, 7, 2, '#7fb08a'); // half-finished jigsaw
    d.r(7, 6, 2, 2, C.woodLight); d.r(3, 5, 1, 5, '#000000', 0.06);
    d.r(11, 5, 2, 2, '#7fb08a'); d.p(12, 8, '#9cc3e0'); d.r(11, 9, 2, 1, '#e3b778'); // loose pieces
  },
  'bookcase-upper': (d) => bookcase(d, true),
  'bookcase-lower': (d) => bookcase(d, false),
  'bean-bag-a': (d) => beanBag(d, { base: V.purple, light: V.light, dark: V.dark }),
  'bean-bag-b': (d) => beanBag(d, TEAL),
  'blanket-basket': (d) => {
    d.shadow(9, 14.5, 6.5, 1.4);
    d.r(3, 3, 10, 2, '#efe9dc'); d.r(3, 3, 10, 1, '#ffffff'); // folded blankets
    d.r(3, 5, 10, 2, V.light); d.r(3, 5, 10, 1, V.pale);
    d.r(3, 7, 10, 2, SAGE.base); d.r(3, 7, 10, 1, SAGE.light);
    d.r(2, 8, 12, 6, '#c9a77c'); d.r(2, 8, 12, 1, WOOD_TOP); // woven basket
    for (let y = 9; y < 14; y += 2) for (let x = 2 + (y % 4 === 1 ? 0 : 1); x < 14; x += 2) d.p(x, y, '#a8875f');
    d.r(13, 8, 1, 6, '#a8875f'); d.r(2, 13, 12, 1, '#8a6d4f');
  },
  aquarium: (d) => {
    d.shadow(9, 15, 7, 1.2);
    d.r(1, 10, 14, 5, C.woodLight); d.r(1, 10, 14, 1, WOOD_TOP); d.r(14, 10, 1, 5, C.wood); d.r(1, 14, 14, 1, C.woodDark); // stand
    d.r(1, 1, 14, 9, '#c9d4de'); // glass box
    d.r(2, 2, 12, 7, '#6fb3d6'); d.r(2, 2, 12, 2, '#a8d8f0');
    d.r(2, 8, 12, 1, '#d9c49a'); // gravel
    for (const [x, h] of [[3, 4], [4, 3], [12, 5], [11, 3]]) d.r(x, 8 - h, 1, h, C.green);
    d.r(5, 4, 2, 1, '#f08a3c'); d.p(4, 4, '#f5a768'); // fish
    d.r(9, 6, 2, 1, C.yellow); d.p(11, 6, '#f2d27a');
    d.r(1, 0, 14, 1, C.steelDark); d.r(1, 0, 14, 1, C.steel, 0.5); // lid
    d.r(14, 1, 1, 9, '#9fb0bf');
    for (let i = 0; i < 3; i++) d.p(3 + i, 6 - i, '#ffffff', 0.5);
  },
  easel: (d) => {
    d.shadow(8.5, 14.5, 5.5, 1.3);
    d.r(8, 0, 1, 2, C.wood);
    d.r(8, 9, 1, 4, C.woodDark); // back leg
    d.r(4, 10, 1, 5, C.wood); d.r(11, 10, 1, 5, C.woodDark); // front legs
    d.r(3, 1, 10, 8, '#f6f1e7'); d.r(12, 1, 1, 8, '#ddd6c8'); // canvas
    d.r(4, 2, 8, 3, '#9cc3e0'); d.r(4, 5, 8, 3, '#7fb08a');
    d.ellipse(9, 3.5, 1.4, 1.2, '#f5dc9a'); d.r(5, 6, 3, 1, '#e8a3b8');
    d.r(2, 9, 12, 1, C.wood); d.r(2, 9, 12, 1, WOOD_TOP, 0.4); // ledge
  },
  'glass-counter': (d) => glassCounter(d, 'plain'),
  'glass-counter-pass': (d) => glassCounter(d, 'pass'),
  'glass-counter-end': (d) => glassCounter(d, 'end'),
  'conf-table-l': (d) => confTable(d, 'l'),
  'conf-table-m': (d) => confTable(d, 'm'),
  'conf-table-r': (d) => confTable(d, 'r'),
  'lockers-upper': (d) => lockers(d, true),
  'lockers-lower': (d) => lockers(d, false),
  'glass-pane': (d) => glassPane(d, false),
  'glass-pane-end': (d) => glassPane(d, true),
  ...OUTDOOR_ART,
  'vine-upper': (d) => gardenWall(d, true),
  'vine-lower': (d) => gardenWall(d, false),
  'garden-sign': (d) => {
    d.shadow(9, 14.5, 4, 1);
    d.r(7, 8, 2, 7, C.woodDark);
    d.r(2, 1, 12, 8, C.woodDark); d.r(3, 2, 10, 6, '#c9a77c');
    for (const y of [3, 5]) d.r(4, y, 8, 1, '#6b4a30');
    d.r(4, 7, 5, 1, '#6b4a30');
  },
  'raised-bed': (d) => raisedBed(d, false),
  'raised-bed-b': (d) => raisedBed(d, true),
  'bird-bath': (d) => {
    d.shadow(9, 14.5, 5, 1.3);
    d.r(6, 9, 4, 5, '#9aa3ad'); d.r(6, 9, 1, 5, '#b8c0c9'); d.r(4, 13, 8, 2, '#7d8794');
    d.ellipse(8, 6, 7, 3.5, '#7d8794'); d.ellipse(8, 5.5, 6.5, 3, '#b8c0c9');
    d.ellipse(8, 5.5, 5, 2, '#5fb0d8'); d.ellipse(6.5, 5, 1.5, 0.7, '#d3eef9');
    d.r(10, 2, 2, 2, '#8a5a3a'); d.p(12, 2, '#e9a53a'); d.p(10, 1, '#8a5a3a'); // a small bird on the rim
  },
  'garden-door': (d) => {
    d.r(0, 0, 16, 16, '#9aa3ad'); d.r(0, 0, 16, 1, '#b8c0c9');
    d.r(2, 2, 12, 12, '#5d6773'); d.r(3, 3, 10, 10, '#6b7480');
    for (let y = 4; y < 13; y += 2) d.r(3, y, 10, 1, '#5d6773');
  },
};

/** The garden's walls: the building's outside wall (warm stucco) with ivy climbing it. */
function gardenWall(d, upper) {
  d.r(0, 0, 16, 16, '#e6dccb');
  for (let y = upper ? 4 : 0; y < 16; y += 6) d.r(0, y, 16, 1, '#d4c8b3');
  if (!upper) { d.r(0, 12, 16, 4, '#b8a98f'); d.r(0, 12, 16, 1, '#cfc2aa'); }
  const rnd = rand(upper ? 61 : 67);
  for (const x0 of [2, 9, 13]) {
    let x = x0;
    for (let y = upper ? 3 + Math.floor(rnd() * 4) : 0; y < (upper ? 16 : 12); y++) {
      d.p(x, y, '#357a43');
      if (rnd() < 0.55) d.r(x + (rnd() < 0.5 ? -1 : 1), y, 2, 2, rnd() < 0.5 ? '#3f8f4f' : '#62b06f');
      if (rnd() < 0.25) x += rnd() < 0.5 ? -1 : 1;
    }
  }
}

/** A wooden raised bed: herbs, or tomatoes on stakes. */
function raisedBed(d, tomatoes) {
  d.shadow(9, 14.5, 7.5, 1.2);
  d.r(0, 6, 16, 8, '#8a6545'); d.r(0, 6, 16, 1, '#a57d58'); d.r(0, 13, 16, 1, '#5d3f2a');
  d.r(1, 7, 14, 3, '#5d4532');
  if (tomatoes) {
    for (const x of [3, 8, 13]) {
      d.r(x, 0, 1, 8, '#c9a77c');
      d.ellipse(x, 4, 2.5, 3.5, '#3f8f4f'); d.ellipse(x - 0.5, 3.5, 1.5, 2, '#62b06f');
      d.ellipse(x + 1, 5, 1, 1, '#e85d5d'); d.ellipse(x - 1, 3, 1, 1, '#e85d5d');
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const x = 2 + i * 3;
      d.ellipse(x, 6, 2, 2.5, ['#3f8f4f', '#62b06f', '#86c26c'][i % 3]);
      d.p(x, 4, '#b3d3bb');
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Map
// ---------------------------------------------------------------------------------------------
const HALL_END = 60; // the hallway's last column; the garden lies east of the wall at x = 61
const f = createFloor({ id: 'psych', W: 76, H: 25, tiles: TILES, art: ART });
const { F, deco, prop } = f;
f.solid();

const LOWER = F('psych-face-lower');
const WOOD = F('psych-wood');
const HALL = F('psych-hall');

const lobby = { x0: 1, x1: 6, door: 4 };
const team = { x0: 8, x1: 15, door: 13 };
const day = { x0: 17, x1: 32, open0: 21, open1: 28 };
const group = { x0: 34, x1: 42, door: 38 };
const north = [44, 50, 56].map((x0, i) => ({ x0, x1: x0 + 4, door: x0 + 2, room: i + 1, flip: i === 1 }));
const comfort = { x0: 1, x1: 6, door: 4 };
const station = { x0: 20, x1: 29 };
const south = [8, 14, 31, 37, 43, 49, 55].map((x0, i) => ({ x0, x1: x0 + 4, door: x0 + 2, room: i + 4, flip: i % 2 === 0 }));

f.room({ ...lobby, y0: 1, y1: 8, floor: HALL, lower: LOWER });
f.room({ ...team, y0: 1, y1: 8, floor: F('psych-carpet'), lower: LOWER });
f.room({ ...day, y0: 1, y1: 8, floor: WOOD, lower: LOWER });
f.room({ ...group, y0: 1, y1: 8, floor: WOOD, lower: LOWER });
for (const r of north) f.room({ ...r, y0: 1, y1: 8, floor: WOOD, lower: LOWER });
f.room({ ...comfort, y0: 17, y1: 23, floor: F('comfort-mat'), lower: LOWER });
for (const r of south) f.room({ ...r, y0: 17, y1: 23, floor: WOOD, lower: LOWER });

// hallway: calm-blue vinyl with a few lavender-flecked tiles
f.faces(1, HALL_END, 10, 'face-upper', LOWER);
for (let x = 1; x <= HALL_END; x++) {
  for (let y = 12; y <= 15; y++) f.open(x, y, x, y, (x * 5 + y * 11) % 13 === 0 ? F('psych-hall-fleck') : HALL);
}
// day room: wide opening onto the hallway
f.open(day.open0, 9, day.open1, 11, WOOD);
// nurses' station: open alcove behind a glass counter
f.open(station.x0, 16, station.x1, 23, HALL);

f.door(lobby.door, 9, HALL); // the locked unit door (keypad on the hallway side)
f.door(team.door, 9, HALL);
f.door(group.door, 9, HALL);
for (const r of north) f.door(r.door, 9, HALL);
f.door(comfort.door, 16, F('comfort-mat'));
for (const r of south) f.door(r.door, 16, WOOD);

// elevator in the lobby's north wall, right next to the team room
f.elevator(2, 1);

// rugs (floor layer, on the birch planks)
function rugArea(x0, y0, x1, y1) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const v = y === y0 ? 'n' : y === y1 ? 's' : '';
    const h = x === x0 ? 'w' : x === x1 ? 'e' : '';
    f.put('floor', x, y, F(v || h ? `rug-${v}${h}` : 'rug-c'));
  }
}
rugArea(21, 4, 26, 7); // day room sitting area
rugArea(37, 5, 39, 6); // group room circle

// ---- Wall decorations ---------------------------------------------------------------------
// lobby
deco(5, 1, F('art-landscape'));
deco(6, 1, 'face-clock');
// team room
deco(9, 1, 'whiteboard-l'); deco(10, 1, 'whiteboard-m'); deco(11, 1, 'whiteboard-r');
deco(13, 1, 'face-clock');
deco(14, 1, F('safe-window-upper')); deco(14, 2, F('safe-window-lower'));
// day room
deco(18, 1, F('art-flowers'));
deco(19, 1, F('safe-window-upper')); deco(19, 2, F('safe-window-lower'));
deco(20, 1, F('art-abstract'));
deco(23, 1, F('tv-l')); deco(24, 1, F('tv-r'));
deco(27, 1, F('art-landscape'));
deco(29, 1, F('safe-window-upper')); deco(29, 2, F('safe-window-lower'));
deco(30, 1, F('safe-window-upper')); deco(30, 2, F('safe-window-lower'));
deco(32, 1, 'face-clock');
// group room
deco(35, 1, F('face-schedule'));
deco(37, 1, 'whiteboard-l'); deco(38, 1, 'whiteboard-m'); deco(39, 1, 'whiteboard-r');
deco(41, 1, F('safe-window-upper')); deco(41, 2, F('safe-window-lower'));
// comfort room: a calm mural
deco(2, 17, F('mural-l')); deco(3, 17, F('mural-r'));
deco(5, 17, F('art-flowers'));
// hallway wall
deco(lobby.door + 1, 11, F('face-keypad'));
deco(lobby.door - 1, 10, 'face-sign');
deco(team.door - 1, 10, 'face-sign');
deco(9, 10, F('art-abstract'));
deco(16, 10, F('art-flowers'));
deco(18, 10, 'face-clock');
deco(31, 10, F('art-landscape'));
deco(group.door - 1, 10, 'face-sign');
deco(35, 10, F('face-schedule'));
deco(41, 10, F('art-abstract'));
for (const r of north) deco(r.door - 1, 10, 'face-sign');
deco(48, 10, F('art-flowers'));
deco(54, 10, F('art-landscape'));
deco(60, 10, 'face-clock');

// ---- Furniture ----------------------------------------------------------------------------
// lobby (outside the locked door)
for (const x of [5, 6]) { prop(x, 2, F('lockers-upper')); prop(x, 3, F('lockers-lower')); } // visitors leave their bags here
prop(5, 6, 'waiting-chairs'); prop(6, 6, 'waiting-chairs'); prop(1, 3, 'plant');
prop(1, 8, 'plant'); prop(6, 8, 'water-cooler');

// treatment team room
prop(8, 2, F('bookcase-upper')); prop(8, 3, F('bookcase-lower'));
prop(9, 5, F('conf-table-l')); prop(10, 5, F('conf-table-m')); prop(11, 5, F('conf-table-r'));
prop(9, 4, F('chair-s')); prop(10, 4, F('chair-s'));
for (const x of [9, 10, 11]) prop(x, 6, F('chair-n'));
prop(14, 3, 'desk-monitor'); prop(14, 4, 'office-chair');
prop(15, 3, 'coffee');
prop(15, 7, 'printer');
prop(8, 8, 'plant');

// day room
prop(17, 2, F('bookcase-upper')); prop(17, 3, F('bookcase-lower'));
prop(18, 2, F('bookcase-upper')); prop(18, 3, F('bookcase-lower'));
prop(23, 3, F('tv-console-l')); prop(24, 3, F('tv-console-r'));
prop(23, 6, F('sofa-back-l')); prop(24, 6, F('sofa-back-r'));
prop(21, 5, F('armchair-e')); prop(26, 5, F('armchair-w'));
// board games
prop(19, 6, F('game-table'));
prop(18, 6, F('chair-e')); prop(20, 6, F('chair-w')); prop(19, 5, F('chair-s')); prop(19, 7, F('chair-n'));
// jigsaw puzzle
prop(30, 5, F('puzzle-table'));
prop(29, 5, F('chair-e')); prop(31, 5, F('chair-w')); prop(30, 6, F('chair-n'));
prop(32, 3, F('aquarium'));
prop(31, 8, F('easel'));
prop(17, 8, 'plant'); prop(32, 8, 'plant'); prop(28, 3, 'plant');

// group room: a circle of chairs on a rug
for (const x of [37, 38, 39]) prop(x, 4, F('chair-s'));
for (const y of [5, 6]) { prop(36, y, F('chair-e')); prop(40, y, F('chair-w')); }
prop(37, 7, F('chair-n')); prop(39, 7, F('chair-n'));
prop(34, 2, F('bookcase-upper')); prop(34, 3, F('bookcase-lower'));
prop(42, 3, 'plant');
prop(34, 8, F('blanket-basket'));
prop(42, 8, 'plant');

// patient rooms: single rooms with a low bed, nightstand, built-in wardrobe and desk
const quilts = ['a', 'b', 'c'];
const furnish = (r, top, faceRow, art) => {
  const a = r.x0;
  const bx = r.flip ? a + 4 : a; // bed against the west wall, or the east wall when flipped
  const nx = r.flip ? a + 3 : a + 1;
  const wx = r.flip ? a : a + 4; // wardrobe in the opposite corner
  const dx = r.flip ? a : a + 4; // desk on the wardrobe's side
  const cx = r.flip ? a + 1 : a + 3;
  f.bed(bx, top, {
    bed: r.room, place: `Room ${r.room}`,
    head: F('psych-bed-head'), foot: F(`psych-bed-foot-${quilts[r.room % 3]}`),
  });
  prop(nx, top, F('nightstand'));
  prop(wx, top - 1, F('wardrobe-upper')); prop(wx, top, F('wardrobe-lower'));
  prop(dx, top + 3, F('room-desk')); prop(cx, top + 3, F(r.flip ? 'chair-w' : 'chair-e'));
  deco(bx, faceRow, F(art));
  const rx = r.flip ? a + 2 : a + 1;
  rugArea(rx, top + 1, rx + 1, top + 2); // bedside rug
};
const arts = ['art-landscape', 'art-flowers', 'art-abstract'];
for (const r of north) {
  furnish(r, 3, 1, arts[r.room % 3]);
  deco(r.x0 + 2, 1, F('safe-window-upper')); deco(r.x0 + 2, 2, F('safe-window-lower'));
}
for (const r of south) furnish(r, 19, 17, arts[r.room % 3]);

// comfort room: bean bags, blankets, soft mats
prop(1, 19, F('blanket-basket'));
prop(2, 21, F('bean-bag-a'));
prop(5, 22, F('bean-bag-b'));
prop(6, 20, F('bean-bag-a'));
prop(1, 23, 'plant');

// nurses' station: glass counter facing the hallway, entrance at the east end
for (let x = station.x0; x <= station.x1 - 2; x++) {
  prop(x, 16, F('glass-pane'));
  prop(x, 17, F(x === 24 ? 'glass-counter-pass' : 'glass-counter'));
}
prop(station.x1 - 1, 16, F('glass-pane-end')); prop(station.x1 - 1, 17, F('glass-counter-end'));
prop(21, 18, 'office-chair'); prop(25, 18, 'office-chair');
prop(20, 22, 'shelf-upper'); prop(20, 23, 'shelf-lower');
prop(21, 23, 'printer');
prop(24, 22, 'desk-monitor'); prop(25, 22, 'desk-papers'); prop(24, 23, 'office-chair');
prop(27, 23, 'med-cart'); prop(28, 23, 'crash-cart');
prop(27, 19, 'desk-monitor'); prop(27, 20, 'office-chair');
prop(29, 23, 'water-cooler');
prop(29, 20, 'plant');

// hallway (kept clear: plants only at the ends and between doors)
for (const [x, y, name] of [
  [1, 12, 'plant'], [7, 15, 'plant'], [19, 12, 'plant'], [30, 12, 'plant'],
  [42, 15, 'linen-cart'], [60, 12, 'plant'], [60, 15, 'plant'],
]) prop(x, y, name);

// ---- Quiet garden: a walled courtyard east of the hallway --------------------------------------
const garden = { x0: 62, x1: 74, y0: 1, y1: 23 };
f.room({ ...garden, floor: F('grass'), upper: F('vine-upper'), lower: F('vine-lower') });
for (let y = 3; y <= garden.y1; y++) for (let x = garden.x0; x <= garden.x1; x++) {
  const n = (x * 7 + y * 13) % 17;
  f.put('floor', x, y, F(n === 0 ? 'grass-flowers' : n % 5 === 0 ? 'grass-b' : 'grass'));
}
// glass doors through the end wall of the hallway
for (const y of [13, 14]) f.open(61, y, 61, y, F('garden-door'));
deco(HALL_END, 10, 'face-sign');
const pave = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) f.put('floor', x, y, F('path')); };
pave(62, 13, 65, 14); // in from the doors
pave(65, 7, 71, 7); pave(65, 19, 71, 19); pave(65, 7, 65, 19); pave(71, 7, 71, 19); // the loop
pave(66, 13, 70, 13); pave(67, 12, 69, 14); // the middle, around the bird bath
prop(68, 13, F('bird-bath'));
// raised beds along the north wall, flower beds along the south wall
for (const x of [63, 64, 65, 66]) prop(x, 3, F('raised-bed'));
for (const x of [70, 71, 72, 73]) prop(x, 3, F('raised-bed-b'));
for (let x = 63; x <= 73; x++) if (x !== 68) prop(x, 23, F(x % 2 ? 'flowerbed' : 'flowerbed-b'));
tree(f, 62, 9); tree(f, 73, 9); tree(f, 62, 18); tree(f, 73, 17);
const bench = (x, y) => { prop(x, y, F('bench-l')); prop(x + 1, y, F('bench-r')); };
bench(67, 10); bench(67, 16); bench(73, 13);
for (const [x, y] of [[74, 5], [62, 21], [74, 21], [68, 5]]) prop(x, y, F('bush'));
prop(62, 11, F('garden-sign'));

// ---- Light, spawns, labels ----------------------------------------------------------------
f.autoShade();
f.lights(13, 3, HALL_END);

f.start(12, 7, 'up');
f.attending(12, 4, 'down');

f.label('Elevator', 4, 0, 6);
f.label('Team Room', 12, 0, 7);
f.label('Day Room', 25, 0, 8);
f.label('Group Room', 38.5, 0, 7);
for (const r of north) f.label(`Room ${r.room}`, r.x0 + 2.5, 0, 5);
f.label('Comfort Room', 4, 24, 6);
for (const r of south) f.label(`Room ${r.room}`, r.x0 + 2.5, 24, 5);
f.label("Nurses' Station", (station.x0 + station.x1 + 1) / 2, 24, 8);
f.label('Quiet Garden', (garden.x0 + garden.x1 + 1) / 2, 0, 8);

// ---- People who work here and things to look at (content/dialogue/psych-world.json) ------------
f.person(23, 18, 'charge-nurse', { facing: 'up', counter: true });
f.person(24, 7, 'rec-therapist', { facing: 'down', wander: 2 });
f.person(35, 5, 'group-leader', { facing: 'right' });
f.person(35, 13, 'tech', { facing: 'right', walk: [20, 0] });
f.person(8, 13, 'resident', { facing: 'down', walk: [0, 2] });
f.person(13, 6, 'student', { facing: 'up' });
f.look(37, 2, 'group-board', { w: 3 });
f.person(66, 5, 'gardener', { facing: 'up', wander: 1 });
f.person(71, 9, 'garden-visitor', { facing: 'down', walk: [0, 8] });
f.look(63, 3, 'herb-beds', { w: 4 });
f.look(70, 3, 'tomato-beds', { w: 4 });
f.look(68, 13, 'bird-bath');
f.look(62, 11, 'garden-sign');

f.write();
