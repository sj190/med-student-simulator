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
// All tiles are drawn at full resolution (32 x 32 px; see docs/ART.md).

import { createFloor } from '../lib/floor-kit.mjs';
import { C, hd, rand } from '../lib/pixels.mjs';
import { clip, line, panel, softShadow, speckle, tone, vgrad } from '../lib/hd.mjs';
import { faceLowerHD, faceUpperHD, plateHD } from '../art/hospital-hd.mjs';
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

// ---------------------------------------------------------------------------------------------
// Art: every drawing is full resolution (hd: 32 x 32 px per tile; see docs/ART.md)
// ---------------------------------------------------------------------------------------------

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
const WD = { wood: '#b08a62', light: '#c9a77c', top: '#dcc09a', dark: '#8a6d4f', deep: '#5f4a37' };
const SHADE = '#0b0f1e';

/** Light birch planks, 8 px wide boards with staggered ends (day room, group room, patient rooms). */
function planks(d) {
  const tones = [BIRCH.base, '#dfcaa3', '#e7d4b1', '#dbc59e', '#e5d1ad'];
  const seams = [[12], [26], [4, 22], [18]];
  const rnd = rand(41);
  for (let row = 0; row < 4; row++) {
    const y = row * 8;
    const cuts = [0, ...seams[row], 32];
    for (let i = 0; i < cuts.length - 1; i++) {
      const x0 = cuts[i];
      const x1 = cuts[i + 1];
      const c = tones[(row * 2 + i * 3) % tones.length];
      d.r(x0, y, x1 - x0, 8, c);
      d.r(x0, y, x1 - x0, 1, tone(c, 0.12));
      d.r(x0, y + 7, x1 - x0, 1, tone(c, -0.1));
      for (let g = 0; g < 2; g++) {
        const gy = y + 2 + Math.floor(rnd() * 4);
        const gx = x0 + Math.floor(rnd() * Math.max(1, x1 - x0 - 6));
        d.r(gx, gy, Math.min(4 + Math.floor(rnd() * 7), x1 - gx), 1, tone(c, -0.06), 0.8);
      }
      if (x0 > 0) { d.r(x0, y + 1, 1, 6, tone(c, -0.14)); d.r(x0 + 1, y + 1, 1, 6, BIRCH.light, 0.6); }
    }
  }
  speckle(d, 0, 0, 32, 32, ['#d8c39c', '#efe2c8'], 12, 43, 0.7);
}

/** Calm-blue vinyl squares, four per tile (hallway, lobby, station). */
function hallTile(d, fleck) {
  for (const [qx, qy] of [[0, 0], [16, 0], [0, 16], [16, 16]]) {
    d.r(qx, qy, 16, 16, (qx + qy) % 32 ? '#c6d5e4' : '#cbd9e7');
    d.r(qx, qy, 16, 1, '#dce6f0');
    d.r(qx, qy, 1, 16, '#dce6f0');
    d.r(qx, qy + 15, 16, 1, '#b5c6d8');
    d.r(qx + 15, qy, 1, 16, '#b5c6d8');
  }
  speckle(d, 1, 1, 30, 30, ['#d7e2ed', '#bfcedd'], 26, fleck ? 43 : 31, 0.9);
  for (let i = 0; i < 6; i++) d.r(6 + i, 22 - i, 2, 1, '#ffffff', 0.07); // ceiling-light sheen
  if (fleck) {
    for (const [x, y] of [[8, 10], [22, 6], [16, 20], [6, 25], [25, 24], [12, 4]]) {
      d.r(x, y, 2, 1, V.light);
      d.p(x, y + 1, V.groove);
    }
  }
}

/** One piece of a lavender area rug laid on the birch floor; n/s/w/e = which edges this piece has. */
function rug(d, n, s, w, e) {
  planks(d);
  const field = '#cdbbe2';
  const border = '#9a7fbf';
  const borderLight = '#b39ad3';
  const stripe = '#ece4f5';
  const dot = '#b9a3d6';
  const x0 = w ? 3 : 0;
  const x1 = e ? 29 : 32;
  const y0 = n ? 2 : 0;
  const y1 = s ? 29 : 32;
  d.r(x0, y0, x1 - x0, y1 - y0, field);
  speckle(d, x0, y0, x1 - x0, y1 - y0, ['#c6b2dd', '#d4c4e7'], 30, 47 + (n ? 1 : 0) + (w ? 2 : 0), 0.8);
  // small diamonds on a diagonal grid (continues across the pieces)
  for (const [px, py] of [[8, 24], [24, 8]]) {
    for (let k = -2; k <= 2; k++) d.r(px - (2 - Math.abs(k)), py + k, 1 + 2 * (2 - Math.abs(k)), 1, dot);
    d.p(px, py, stripe);
  }
  const ix0 = w ? 9 : 0;
  const ix1 = e ? 23 : 32;
  const iy0 = n ? 8 : 0;
  const iy1 = s ? 23 : 32;
  if (n) d.r(ix0, 8, ix1 - ix0, 1, stripe);
  if (s) d.r(ix0, 22, ix1 - ix0, 1, stripe);
  if (w) d.r(9, iy0, 1, iy1 - iy0, stripe);
  if (e) d.r(22, iy0, 1, iy1 - iy0, stripe);
  if (n) { d.r(x0, 2, x1 - x0, 4, border); d.r(x0, 2, x1 - x0, 1, borderLight); d.r(x0, 5, x1 - x0, 1, tone(border, -0.15)); }
  if (s) { d.r(x0, 25, x1 - x0, 4, border); d.r(x0, 25, x1 - x0, 1, borderLight); d.r(x0, 29, x1 - x0, 1, SHADE, 0.12); }
  if (w) { d.r(3, y0, 4, y1 - y0, border); d.r(3, y0, 1, y1 - y0, borderLight); d.r(6, y0, 1, y1 - y0, tone(border, -0.15)); }
  if (e) { d.r(25, y0, 4, y1 - y0, border); d.r(25, y0, 1, y1 - y0, borderLight); d.r(29, y0 + 1, 1, y1 - y0, SHADE, 0.12); }
  // fringe on the short ends
  if (w) for (let y = y0 + 1; y < y1 - 1; y += 2) d.r(0, y, 3, 1, stripe, 0.9);
  if (e) for (let y = y0 + 1; y < y1 - 1; y += 2) d.r(29, y, 3, 1, stripe, 0.9);
}

/** Lower wall face with a wooden chair rail and a soft lavender beadboard wainscot. */
function psychLower(d) {
  faceLowerHD(d);
  d.r(0, 10, 32, 11, V.pale);
  for (const x of [6, 14, 22, 30]) { d.r(x, 10, 1, 11, V.groove); d.r(x + 1, 10, 1, 11, V.paler); }
  d.r(0, 6, 32, 1, '#e8d2ad'); // chair rail
  d.r(0, 7, 32, 2, WD.light);
  d.r(0, 9, 32, 1, WD.dark);
  d.r(0, 10, 32, 1, SHADE, 0.12);
  d.r(0, 19, 32, 1, V.paler);
  d.r(0, 20, 32, 1, V.groove);
}

/** A framed picture on the upper wall face (behind clear acrylic). draw(v) paints inside x 8..23, y 12..21. */
function picture(d, draw) {
  faceUpperHD(d);
  plateHD(d, 4, 8, 24, 18, WD.light, WD.deep);
  d.r(6, 10, 20, 14, '#f2eee6'); // mat
  d.r(6, 10, 20, 1, '#d8d2c6');
  d.r(6, 10, 1, 14, '#d8d2c6');
  draw(clip(d, 8, 12, 23, 21));
  d.box(7, 11, 18, 12, '#cfc8ba');
  for (let i = 0; i < 6; i++) d.p(9 + i, 20 - i, '#ffffff', 0.45); // acrylic glare
  for (let i = 0; i < 3; i++) d.p(13 + i, 20 - i, '#ffffff', 0.3);
}

/** Rolling hills painted across a 2-tile mural (gx = x across both tiles). */
function mural(d, left) {
  faceUpperHD(d);
  const off = left ? 0 : 32;
  const x0 = left ? 3 : 0;
  const x1 = left ? 32 : 29;
  for (let x = x0; x < x1; x++) {
    const gx = x + off;
    vgrad(d, x, 8, 1, 20, '#e6f0f6', '#cfe2ee');
    const far = 16 + Math.round(3 * Math.sin(gx * 0.16));
    d.r(x, far, 1, 28 - far, '#bcaedb'); // distant lavender hills
    d.p(x, far, '#cfc3e6');
    const near = 20 + Math.round(3.2 * Math.sin(gx * 0.11 + 2));
    d.r(x, near, 1, 28 - near, SAGE.base);
    d.r(x, near, 1, 1, SAGE.light);
    if (near + 4 < 28) d.r(x, near + 4, 1, 28 - near - 4, tone(SAGE.base, -0.06));
  }
  if (left) {
    d.ellipse(12, 13, 4.5, 4.5, '#f5dc9a', 0.35);
    d.ellipse(12, 13, 3, 3, '#f5dc9a');
    d.ellipse(11.4, 12.4, 1.4, 1.4, '#fbeec4');
    for (const [x, y] of [[22, 12], [25, 11]]) { d.p(x, y, '#8a7aa8'); d.p(x + 1, y - 1, '#8a7aa8'); d.p(x + 2, y, '#8a7aa8'); } // birds
  } else {
    d.ellipse(10, 11, 5, 1.6, '#ffffff');
    d.ellipse(12, 10, 3, 1.6, '#ffffff');
    d.ellipse(22, 14, 3.5, 1.2, '#ffffff', 0.85);
  }
  d.r(x0, 27, x1 - x0, 1, SHADE, 0.08);
  d.r(x0, 28, x1 - x0, 1, SHADE, 0.05);
}

/** Wall TV (2 tiles) inside a clear protective case. */
function tv(d, left) {
  faceUpperHD(d);
  const X = (x, w = 1) => (left ? x : 32 - x - w);
  d.r(left ? 6 : 0, 8, left ? 26 : 30, 21, SHADE, 0.15); // shadow on the wall
  d.r(X(4, 28), 6, 28, 21, '#c9d1da'); // the clear case
  d.r(X(4, 28), 6, 28, 1, C.steelLight);
  d.r(X(4, 1), 6, 1, 21, left ? C.steelLight : C.steelDark);
  d.r(X(4, 28), 26, 28, 1, C.steelDark);
  d.r(X(6, 26), 8, 26, 17, '#2b2f3a'); // bezel
  d.r(X(6, 26), 8, 26, 1, '#454b59');
  // a calm nature programme: sky, distant hills, a lake
  const sx0 = left ? 8 : 0;
  const sx1 = left ? 32 : 24;
  for (let x = sx0; x < sx1; x++) {
    const gx = x + (left ? 0 : 32);
    vgrad(d, x, 10, 1, 8, '#b5d2e8', '#7ea6c9');
    const h = 15 + Math.round(1.8 * Math.sin(gx * 0.2));
    d.r(x, h, 1, 19 - h, '#5d8f76');
    d.p(x, h, '#79a88f');
    d.r(x, 19, 1, 4, '#6a98bd');
    d.p(x, 19, '#93b9d6');
  }
  if (left) { d.ellipse(14, 13, 2, 2, '#f5dc9a'); d.p(13, 12, '#fff4cf'); }
  else { d.r(4, 21, 6, 1, '#a9cbe3'); d.r(14, 20, 4, 1, '#a9cbe3'); }
  for (let i = 0; i < 7; i++) d.p((left ? 10 : 4) + i, 21 - i * 2, '#ffffff', 0.3); // glare on the case
  if (!left) { d.r(20, 24, 2, 1, '#e85d5d'); } // power light
}

/** Low platform bed, foot end, with a quilt in colour q. */
function bedFoot(d, q) {
  softShadow(d, 18, 29, 15, 2.5);
  d.r(2, 0, 2, 22, WD.light); // frame sides
  d.r(2, 0, 1, 22, WD.top);
  d.r(28, 0, 2, 22, WD.wood);
  d.r(29, 0, 1, 22, WD.dark);
  d.r(4, 0, 24, 20, q.base);
  d.r(4, 0, 24, 2, C.white); // folded-down sheet
  d.r(4, 2, 24, 1, '#d5dbe2');
  d.r(4, 3, 24, 1, q.light);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) if ((i + j) % 2) d.r(4 + i * 8, 4 + j * 8, 8, 8, '#ffffff', 0.13); // patchwork
  for (const x of [11, 19]) d.r(x, 4, 1, 16, q.dark, 0.35); // stitching
  d.r(4, 11, 24, 1, q.dark, 0.35);
  d.r(5, 4, 1, 15, q.light, 0.7);
  d.r(26, 3, 2, 17, q.dark);
  d.r(4, 18, 24, 2, q.dark);
  // low footboard and plinth (no wheels)
  panel(d, 2, 20, 28, 6, WD.light, { outline: WD.deep, light: WD.top });
  d.r(4, 26, 24, 2, WD.dark);
  d.r(4, 27, 24, 1, WD.deep);
}

/** Simple wooden chair with a sage cushion. dir: s = facing down (front), n = facing up (back), e / w. */
function chair(d, dir) {
  softShadow(d, 17, 29, 10, 2.5);
  const wo = WD.deep;
  if (dir === 's') {
    panel(d, 8, 3, 16, 13, WD.wood, { outline: wo, light: WD.light }); // back
    d.r(10, 5, 12, 9, SAGE.base);
    d.r(10, 5, 12, 1, SAGE.light);
    d.r(10, 13, 12, 1, SAGE.dark);
    panel(d, 7, 15, 18, 7, SAGE.base, { outline: tone(SAGE.dark, -0.3), light: SAGE.light, dark: SAGE.dark }); // seat
    d.r(7, 22, 18, 2, WD.wood);
    d.r(7, 23, 18, 1, wo);
    for (const x of [8, 22]) { d.r(x, 24, 2, 5, wo); d.p(x, 24, WD.dark); }
  } else if (dir === 'n') {
    panel(d, 8, 7, 16, 6, SAGE.base, { outline: tone(SAGE.dark, -0.3), light: SAGE.light, dark: SAGE.dark }); // seat, seen past the back
    panel(d, 8, 11, 16, 13, WD.wood, { outline: wo, light: WD.light });
    for (const y of [15, 19]) { d.r(10, y, 12, 1, WD.dark); d.r(10, y + 1, 12, 1, WD.light, 0.5); }
    for (const x of [8, 22]) { d.r(x, 24, 2, 5, wo); d.p(x, 24, WD.dark); }
  } else {
    const E = dir === 'e';
    const X = (x, w = 1) => (E ? x : 32 - x - w);
    // back post and back cushion, seat, legs
    d.r(X(7, 4), 3, 4, 21, WD.wood);
    d.r(X(7, 1), 3, 1, 21, E ? WD.light : wo);
    d.r(X(10, 1), 3, 1, 21, E ? wo : WD.light);
    d.r(X(7, 4), 3, 4, 1, WD.top);
    d.r(X(11, 3), 6, 3, 10, SAGE.base);
    d.r(X(11, 1), 6, 1, 10, E ? SAGE.light : SAGE.dark);
    panel(d, X(9, 17), 16, 17, 6, SAGE.base, { outline: tone(SAGE.dark, -0.3), light: SAGE.light, dark: SAGE.dark });
    d.r(X(7, 19), 22, 19, 2, WD.wood);
    d.r(X(7, 19), 23, 19, 1, wo);
    for (const x of [8, 23]) d.r(X(x, 2), 24, 2, 5, wo);
  }
}

/** Plum sofa seen from behind (it faces the TV), left or right half. */
function sofaBack(d, left) {
  const X = (x, w = 1) => (left ? x : 32 - x - w);
  softShadow(d, left ? 20 : 12, 29, 16, 2.5);
  d.r(X(2, 30), 8, 30, 6, PLUM.light); // seat cushions beyond the back
  d.r(X(2, 30), 8, 30, 1, '#b195c9');
  d.r(X(31), 8, 1, 6, PLUM.base);
  // arm
  d.r(X(0, 6), 4, 6, 10, PLUM.base);
  d.r(X(0, 6), 4, 6, 2, '#b195c9');
  d.r(X(0, 1), 4, 1, 20, left ? '#b195c9' : PLUM.dark);
  // backrest, with buttons
  d.r(X(0, 32), 12, 32, 12, PLUM.base);
  d.r(X(0, 32), 12, 32, 2, PLUM.light);
  d.r(X(0, 32), 14, 32, 1, '#b195c9', 0.5);
  d.r(X(0, 32), 22, 32, 2, PLUM.dark);
  d.r(X(0, 1), 12, 1, 12, left ? PLUM.light : PLUM.dark);
  for (const x of [10, 22]) { d.p(X(x), 18, PLUM.dark); d.p(X(x), 17, PLUM.light, 0.6); }
  for (let x = 2; x < 31; x += 3) d.p(X(x), 23, tone(PLUM.dark, -0.2));
  d.r(X(2, 2), 24, 2, 4, WD.deep); // foot
}

/** Upholstered armchair seen from the side, facing east or west. */
function armchair(d, east) {
  const X = (x, w = 1) => (east ? x : 32 - x - w);
  softShadow(d, 17, 29, 12, 2.5);
  // back
  d.r(X(4, 8), 4, 8, 18, DUSK.base);
  d.r(X(6, 4), 2, 4, 2, DUSK.base);
  d.r(X(4, 1), 4, 1, 18, east ? DUSK.light : DUSK.dark);
  d.r(X(5, 6), 4, 6, 1, DUSK.light);
  // seat cushion, then the near arm in front of it
  d.r(X(12, 14), 10, 14, 4, DUSK.light);
  d.r(X(12, 14), 10, 14, 1, '#b3cfdb');
  d.r(X(8, 18), 12, 18, 10, DUSK.base);
  d.r(X(8, 18), 12, 18, 2, DUSK.light);
  d.r(X(8, 1), 12, 1, 10, east ? DUSK.light : DUSK.dark);
  d.r(X(25, 1), 13, 1, 9, DUSK.dark);
  d.r(X(10, 12), 16, 12, 1, DUSK.dark, 0.5); // piping
  d.r(X(4, 22), 22, 22, 2, DUSK.dark);
  d.r(X(6, 2), 24, 2, 4, WD.deep);
  d.r(X(23, 2), 24, 2, 4, WD.deep);
}

/** Low wooden TV console (2 tiles). */
function tvConsole(d, left) {
  const X = (x, w = 1) => (left ? x : 32 - x - w);
  softShadow(d, left ? 20 : 12, 29, 16, 2.5);
  d.r(X(2, 30), 12, 30, 4, WD.top); // top
  d.r(X(2, 30), 12, 30, 1, '#ead5b2');
  d.r(X(2, 30), 16, 30, 11, WD.light); // front
  d.r(X(2, 30), 16, 30, 1, WD.wood);
  d.r(X(2, 1), 12, 1, 15, left ? WD.top : WD.dark);
  d.r(X(16), 17, 1, 9, WD.wood); // door seam
  d.r(X(17), 17, 1, 9, WD.top, 0.5);
  d.r(X(31), 17, 1, 9, WD.wood);
  for (const x of [10, 21]) d.r(X(x, 4), 22, 4, 1, WD.deep); // recessed pulls
  d.r(X(2, 30), 26, 30, 2, WD.dark);
  d.r(X(2, 30), 27, 30, 1, WD.deep);
  if (left) { // board game boxes
    d.r(9, 11, 16, 2, SHADE, 0.15);
    panel(d, 8, 6, 16, 5, '#4a7fb0', { outline: '#2f5578', light: '#6f9cc8' });
    d.r(10, 8, 6, 1, '#d3e2f0');
    panel(d, 10, 2, 13, 5, '#d98f6a', { outline: '#a05a3d', light: '#eaa988' });
    d.r(12, 4, 4, 1, '#fff4e6');
  } else { // a stack of books
    d.r(9, 11, 14, 2, SHADE, 0.15);
    for (const [y, x, w, c] of [[8, 8, 14, SAGE.base], [5, 9, 12, '#e3b778'], [2, 10, 11, V.light]]) {
      d.r(x, y, w, 3, c);
      d.r(x, y, w, 1, tone(c, 0.25));
      d.r(x + w - 2, y + 1, 2, 2, '#f5f0e6');
    }
  }
}

/** A row of books standing on a shelf whose board is at y (they fill x 5..x1). */
function books(d, y, x1, seed) {
  const cols = ['#a58bc7', '#8fb79a', '#8aa9cf', '#e3b778', '#d99a9a', '#efe9dc', '#7a9fb0', '#c3aede'];
  const rnd = rand(seed);
  let x = 5;
  let i = 0;
  while (x < x1) {
    const w = 2 + Math.floor(rnd() * 2);
    const h = 7 + Math.floor(rnd() * 3);
    const c = cols[(i * 3 + seed) % cols.length];
    if (x + w > x1) break;
    if (rnd() < 0.12 && x + 4 < x1) { // one leaning over
      for (let k = 0; k < h - 1; k++) d.r(x + Math.floor(k / 3), y - 1 - k, w, 1, c);
      x += w + 3;
    } else {
      d.r(x, y - h, w, h, c);
      d.r(x, y - h, 1, h, tone(c, 0.2));
      d.r(x, y - h + 2, w, 1, tone(c, -0.25));
      x += w;
    }
    i++;
  }
}

/** Bookcase in light wood with soft-coloured books (upper / lower tile). */
function bookcase(d, top) {
  const side = (y0, y1) => {
    d.r(2, y0, 3, y1 - y0, WD.light);
    d.r(2, y0, 1, y1 - y0, WD.deep);
    d.r(3, y0, 1, y1 - y0, WD.top);
    d.r(27, y0, 3, y1 - y0, WD.wood);
    d.r(29, y0, 1, y1 - y0, WD.deep);
  };
  const board = (y) => {
    d.r(5, y, 22, 2, WD.light);
    d.r(5, y, 22, 1, WD.top);
    d.r(5, y + 2, 22, 1, SHADE, 0.2);
  };
  if (top) {
    panel(d, 1, 3, 30, 4, WD.light, { outline: WD.deep, light: WD.top }); // crown
    d.r(5, 7, 22, 25, '#a3825c'); // back panel
    d.r(5, 7, 22, 2, SHADE, 0.2);
    side(7, 32);
    books(d, 18, 20, 3);
    // a small plant on the top shelf
    d.r(21, 14, 5, 4, '#c06a42');
    d.r(21, 14, 5, 1, '#d98a5f');
    d.ellipse(23.5, 11.5, 3.2, 2.6, '#3f8f4f');
    d.ellipse(22.8, 10.8, 1.8, 1.4, '#62b06f');
    board(18);
    books(d, 31, 27, 7);
  } else {
    d.r(5, 0, 22, 26, '#a3825c');
    side(0, 28);
    board(0);
    books(d, 12, 27, 11);
    board(12);
    // fabric bins
    panel(d, 6, 16, 10, 9, SAGE.base, { outline: SAGE.dark, light: SAGE.light });
    panel(d, 17, 16, 10, 9, V.light, { outline: V.dark, light: V.pale });
    d.r(9, 18, 4, 1, SAGE.dark);
    d.r(20, 18, 4, 1, V.dark);
    d.r(2, 25, 28, 3, WD.dark); // plinth
    d.r(2, 25, 28, 1, WD.wood);
    d.r(3, 28, 28, 2, SHADE, 0.15);
  }
}

function beanBag(d, col) {
  softShadow(d, 18, 27, 13, 3.5);
  d.ellipse(17, 18, 13, 9.5, tone(col.dark, -0.25));
  d.ellipse(16.5, 17.5, 12, 8.6, col.dark);
  d.ellipse(16, 16.5, 11.4, 7.8, col.base);
  d.ellipse(12.5, 13.5, 6, 3.8, col.light);
  d.ellipse(11, 12.5, 2.5, 1.4, '#ffffff', 0.35);
  d.ellipse(19, 18, 5, 2.8, col.dark, 0.45); // where someone sat
  line(d, 7, 18, 12, 21, col.dark, 0.5); // seams
  line(d, 22, 11, 26, 15, col.dark, 0.5);
}

/** Station counter with a glass partition above it. kind: plain | pass (speaking holes + slot) | end. */
function glassCounter(d, kind) {
  const end = kind === 'end';
  const gx1 = end ? 26 : 32;
  softShadow(d, 16, 30, 17, 2);
  // glass
  if (kind === 'pass') {
    d.r(0, 0, 32, 14, '#bcdcee', 0.6);
    d.r(0, 14, 10, 2, '#bcdcee', 0.6);
    d.r(22, 14, 10, 2, '#bcdcee', 0.6);
    d.r(10, 14, 12, 2, C.steelDark); // pass-through slot
    d.r(10, 14, 12, 1, '#525c69');
    for (let y = 4; y <= 10; y += 2) for (let x = 13; x <= 19; x += 2) if (Math.hypot(x - 16, y - 7) < 4) d.p(x, y, C.steelDark); // speaking holes
    d.ellipse(16, 7, 4.5, 4.5, C.steelDark, 0.25);
  } else d.r(0, 0, gx1, 16, '#bcdcee', 0.6);
  for (let i = 0; i < 6; i++) d.p(3 + i, 9 - i, '#ffffff', 0.6); // glare (continues from the pane above)
  d.r(end ? 26 : 30, 0, end ? 4 : 2, 16, C.steelDark); // post
  d.r(end ? 26 : 30, 0, 1, 16, C.steelLight);
  // counter: wooden top, lavender beadboard front
  const cx1 = end ? 30 : 32;
  d.r(0, 16, cx1, 4, WD.light);
  d.r(0, 16, cx1, 1, WD.top);
  d.r(0, 19, cx1, 1, WD.dark);
  d.r(0, 20, cx1, 9, V.pale);
  d.r(0, 20, cx1, 1, SHADE, 0.12);
  for (const x of [6, 14, 22, 30]) if (x < cx1) { d.r(x, 21, 1, 7, V.groove); d.r(x + 1, 21, 1, 7, V.paler); }
  d.r(0, 28, cx1, 2, V.dark);
  if (end) { d.r(28, 16, 2, 14, V.groove); d.r(29, 16, 1, 14, V.dark); }
}

/** Upper part of the station's glass window, standing on the counter below it. */
function glassPane(d, end) {
  const gx1 = end ? 26 : 32;
  d.r(0, 10, gx1, 22, '#bcdcee', 0.6);
  d.r(0, 10, gx1, 3, '#d3eef9', 0.5);
  d.r(0, 6, gx1, 2, C.steelLight); // top frame
  d.r(0, 8, gx1, 2, C.steel);
  d.r(0, 9, gx1, 1, C.steelDark);
  for (let i = 0; i < 12; i++) d.p(9 + i, 31 - i, '#ffffff', 0.6); // glare
  for (let i = 0; i < 6; i++) d.p(17 + i, 31 - i, '#ffffff', 0.35);
  d.r(end ? 26 : 30, 6, end ? 4 : 2, 26, C.steelDark); // post
  d.r(end ? 26 : 30, 6, 1, 26, C.steelLight);
  if (end) d.r(26, 6, 4, 2, C.steel);
}

/** Long conference table in the team room (part l, m, r). */
function confTable(d, part) {
  const x0 = part === 'l' ? 4 : 0;
  const x1 = part === 'r' ? 28 : 32;
  d.r(x0 + 2, 26, x1 - x0, 4, SHADE, 0.14);
  d.r(x0, 8, x1 - x0, 14, WD.light);
  d.r(x0, 8, x1 - x0, 1, WD.top);
  for (const [gx, gy, w] of [[3, 12, 9], [17, 17, 10], [24, 11, 6]]) if (gx >= x0 && gx + w <= x1) d.r(gx, gy, w, 1, tone(WD.light, -0.06), 0.8);
  d.r(x0, 22, x1 - x0, 4, WD.wood);
  d.r(x0, 22, x1 - x0, 1, tone(WD.wood, 0.15));
  d.r(x0, 25, x1 - x0, 1, WD.dark);
  if (part === 'l') { d.r(4, 8, 1, 18, WD.deep); d.r(6, 26, 2, 4, WD.deep); }
  if (part === 'r') { d.r(27, 8, 1, 18, WD.deep); d.r(24, 26, 2, 4, WD.deep); }
  if (part === 'l') {
    d.r(9, 11, 10, 8, SHADE, 0.1); // notes and a cup
    panel(d, 8, 10, 10, 8, C.white, { outline: '#b8c0c9' });
    for (const [y, w] of [[12, 6], [14, 5], [16, 4]]) d.r(10, y, w, 1, '#9aa5b1');
    panel(d, 21, 11, 5, 6, '#ffffff', { outline: '#9aa5b1' });
    d.r(22, 12, 3, 2, V.light);
  }
  if (part === 'm') { // laptop
    panel(d, 8, 9, 15, 8, '#5d6773', { outline: '#2a313d' });
    vgrad(d, 10, 11, 11, 5, '#a9cfe0', '#8fb5c9');
    d.r(6, 17, 19, 3, C.steelDark);
    d.r(6, 17, 19, 1, C.steel);
  }
  if (part === 'r') { // a folder and a mug
    panel(d, 5, 10, 10, 8, V.purple, { outline: V.dark, light: V.light });
    d.r(7, 14, 6, 1, V.paler);
    panel(d, 18, 11, 6, 6, '#8aa9cf', { outline: '#5a7aa0' });
    d.r(24, 12, 2, 3, '#6886ad');
    d.r(19, 12, 4, 1, '#5a3a22');
  }
}

/** Visitor lockers (2 columns per tile), upper / lower tile. */
function lockers(d, top) {
  const body = '#b9b4cc';
  const door = '#cbc6dc';
  const y0 = top ? 4 : 0;
  const y1 = top ? 32 : 26;
  d.r(2, y0, 28, y1 - y0, body);
  if (top) { d.r(2, 4, 28, 2, '#e0dcea'); d.r(2, 6, 28, 2, '#9d97b5'); d.box(2, 4, 28, 28, '#7d7795'); }
  else { d.r(2, 0, 1, 26, '#7d7795'); d.r(29, 0, 1, 26, '#7d7795'); }
  for (const x of [4, 17]) {
    const dy0 = top ? 9 : 0;
    const dy1 = top ? 32 : 22;
    d.r(x, dy0, 11, dy1 - dy0, door);
    d.r(x, dy0, 1, dy1 - dy0, '#e3dfee'); // lit left edge
    d.r(x + 10, dy0, 1, dy1 - dy0, '#9d97b5');
    if (top) {
      d.r(x, dy0, 11, 1, '#e3dfee');
      for (const y of [12, 15, 18]) { d.r(x + 3, y, 5, 1, '#8d87a6'); d.r(x + 3, y + 1, 5, 1, '#e3dfee', 0.7); } // vents
      d.r(x + 3, 24, 5, 3, '#f5f7f9'); // number tag
      d.r(x + 4, 25, 3, 1, '#7d7795');
    } else {
      d.r(x + 7, 5, 2, 4, '#6a6480'); // key lock
      d.p(x + 7, 5, C.yellow);
      d.r(x + 1, 21, 9, 1, '#9d97b5');
    }
  }
  d.r(28, y0, 1, y1 - y0, '#8d87a6');
  if (!top) {
    d.r(2, 22, 28, 4, '#8d87a6');
    d.r(2, 22, 28, 1, '#a9a3c0');
    d.r(4, 26, 28, 3, SHADE, 0.15);
  }
}

/** The garden's walls: the building's outside wall (warm stucco) with ivy climbing it. */
function gardenWall(d, upper) {
  const gy = upper ? 0 : 32; // y measured across both wall rows
  d.r(0, 0, 32, 32, '#e6dccb');
  speckle(d, 0, 0, 32, 32, ['#ddd2bf', '#efe7d8'], 40, upper ? 61 : 67, 0.9);
  for (let y = upper ? 8 : 0; y < 32; y += 12) { d.r(0, y, 32, 1, '#d4c8b3'); d.r(0, y + 1, 32, 1, '#f2ebdf', 0.8); }
  if (!upper) {
    d.r(0, 24, 32, 8, '#b8a98f'); // stone footing
    d.r(0, 24, 32, 1, '#cfc2aa');
    d.r(0, 31, 32, 1, '#9a8b72');
    for (const x of [10, 26]) d.r(x, 25, 1, 6, '#9a8b72');
  } else vgrad(d, 0, 0, 32, 6, '#c9bda8', '#e6dccb'); // shadow under the wall top
  // three ivy vines winding up the wall, with leaves lit from the top-left
  for (const [x0, start] of [[5, 10], [18, 4], [27, 14]]) {
    for (let y = 0; y < (upper ? 32 : 26); y++) {
      const g = y + gy;
      if (g < start) continue;
      const x = x0 + Math.round(2 * Math.sin(g * 0.22 + x0));
      d.p(x, y, '#2f6f3c');
      const h = (g * 7 + x0 * 13) % 9;
      if (h === 0 || h === 4) {
        const lx = x + (h === 0 ? -3 : 1);
        d.ellipse(lx + 1.5, y + 1, 2, 1.6, '#357a43');
        d.ellipse(lx + 1, y + 0.6, 1.4, 1, (g + x0) % 3 ? '#4f9f5c' : '#62b06f');
        d.p(lx + 1, y, '#86c26c');
      }
    }
  }
}

/** A wooden raised bed: herbs, or tomatoes on stakes. */
function raisedBed(d, tomatoes) {
  softShadow(d, 17, 29, 17, 2);
  d.r(0, 12, 32, 16, '#8a6545');
  d.r(0, 12, 32, 2, '#a57d58');
  d.r(0, 12, 32, 1, '#c09a70');
  for (const y of [19, 23]) { d.r(0, y, 32, 1, '#6b4a30'); d.r(0, y + 1, 32, 1, '#a57d58', 0.6); }
  d.r(0, 27, 32, 1, '#5d3f2a');
  d.r(2, 14, 28, 5, '#5d4532'); // soil
  speckle(d, 2, 14, 28, 5, ['#4a3626', '#6e5440'], 18, tomatoes ? 71 : 73);
  if (tomatoes) {
    for (const x of [6, 16, 26]) {
      d.r(x, 0, 2, 17, '#c9a77c');
      d.r(x, 0, 1, 17, '#e0c49a');
      d.ellipse(x + 1, 8, 5, 6.5, '#2f6f3c');
      d.ellipse(x + 0.5, 7.5, 4, 5.5, '#3f8f4f');
      d.ellipse(x - 0.5, 5.5, 2, 2.5, '#62b06f');
      for (const [tx, ty] of [[2, 10], [-2, 6], [3, 4]]) {
        d.ellipse(x + tx + 1, ty, 1.7, 1.7, '#c84444');
        d.ellipse(x + tx + 0.6, ty - 0.4, 1.1, 1.1, '#e85d5d');
        d.p(x + tx, ty - 1, '#ffb0a0');
      }
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const x = 4 + i * 6;
      const c = ['#3f8f4f', '#62b06f', '#86c26c'][i % 3];
      d.ellipse(x + 0.5, 12, 4, 4.5, tone(c, -0.3));
      d.ellipse(x, 11.5, 3.4, 3.8, c);
      d.ellipse(x - 1, 10, 1.6, 1.6, tone(c, 0.25));
      d.p(x, 8, '#b3d3bb');
    }
  }
}

const ART = {
  'psych-hall': hd((d) => hallTile(d, false)),
  'psych-hall-fleck': hd((d) => hallTile(d, true)),
  'psych-wood': hd(planks),
  'psych-carpet': hd((d) => {
    d.r(0, 0, 32, 32, '#8f88ad');
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if ((x + y * 3) % 6 === 0) d.p(x, y, '#857ea3', 0.55);
    speckle(d, 0, 0, 32, 32, ['#857ea3', '#9b94b8', '#8a83a8'], 90, 47);
    speckle(d, 0, 0, 32, 32, ['#a9a2c4'], 16, 49, 0.8);
  }),
  'comfort-mat': hd((d) => {
    // padded floor mats, 16 px squares
    for (const [qx, qy] of [[0, 0], [16, 0], [0, 16], [16, 16]]) {
      d.r(qx, qy, 16, 16, '#cfe1d5');
      d.r(qx, qy, 16, 2, '#e2eee6');
      d.r(qx, qy, 2, 16, '#e2eee6');
      d.r(qx + 14, qy, 2, 16, '#abc6b4');
      d.r(qx, qy + 14, 16, 2, '#abc6b4');
      d.r(qx + 15, qy, 1, 16, '#97b4a1');
      d.r(qx, qy + 15, 16, 1, '#97b4a1');
      d.r(qx + 4, qy + 4, 6, 1, '#ffffff', 0.3); // padding sheen
      d.r(qx + 4, qy + 5, 3, 1, '#ffffff', 0.15);
    }
    speckle(d, 0, 0, 32, 32, ['#c4d9cb', '#d8e8dd'], 20, 51, 0.8);
  }),
  'rug-nw': hd((d) => rug(d, true, false, true, false)),
  'rug-n': hd((d) => rug(d, true, false, false, false)),
  'rug-ne': hd((d) => rug(d, true, false, false, true)),
  'rug-w': hd((d) => rug(d, false, false, true, false)),
  'rug-c': hd((d) => rug(d, false, false, false, false)),
  'rug-e': hd((d) => rug(d, false, false, false, true)),
  'rug-sw': hd((d) => rug(d, false, true, true, false)),
  'rug-s': hd((d) => rug(d, false, true, false, false)),
  'rug-se': hd((d) => rug(d, false, true, false, true)),
  'psych-face-lower': hd(psychLower),
  'face-keypad': hd((d) => {
    psychLower(d);
    plateHD(d, 10, 1, 13, 19, C.steelLight, C.steelDark);
    d.r(12, 3, 9, 3, '#3a4350'); // display and lock light
    d.r(13, 4, 4, 1, '#7fc0a0', 0.7);
    d.r(19, 4, 1, 1, '#44d17a');
    for (const y of [8, 11, 14]) for (const x of [12, 15, 18]) {
      d.r(x, y, 2, 2, C.steel);
      d.p(x, y, '#ffffff', 0.8);
      d.p(x + 1, y + 1, C.steelDark);
    }
  }),
  'safe-window-upper': hd((d) => {
    faceUpperHD(d);
    d.r(3, 9, 27, 23, SHADE, 0.1);
    panel(d, 2, 7, 28, 25, '#f2f0f5', { outline: '#a9a3ba', light: '#ffffff', dark: '#d6d1e0' });
    vgrad(d, 5, 10, 22, 22, C.skyLight, C.sky);
    d.ellipse(11, 16, 4, 1.4, '#ffffff', 0.9);
    d.ellipse(13, 15, 2.4, 1.4, '#ffffff', 0.9);
    d.ellipse(22, 22, 3, 1, '#ffffff', 0.7);
    for (let y = 12; y < 32; y += 4) d.r(5, y, 22, 1, '#ffffff', 0.16); // security mesh
    for (let x = 7; x < 27; x += 4) d.r(x, 10, 1, 22, '#ffffff', 0.16);
    d.r(5, 10, 22, 1, SHADE, 0.12);
    for (let i = 0; i < 8; i++) d.p(8 + i, 26 - i, C.white, 0.6);
  }),
  'safe-window-lower': hd((d) => {
    psychLower(d);
    d.r(3, 0, 27, 14, SHADE, 0.1);
    d.r(2, 0, 28, 12, '#f2f0f5');
    d.r(2, 0, 1, 12, '#a9a3ba');
    d.r(29, 0, 1, 12, '#a9a3ba');
    d.r(3, 0, 1, 12, '#ffffff');
    d.r(28, 0, 1, 12, '#d6d1e0');
    d.r(5, 0, 22, 12, C.sky);
    for (let x = 5; x < 27; x++) { // treetops outside
      const h = 4 + Math.round(2 * Math.sin(x * 0.7) + Math.sin(x * 1.9));
      d.r(x, 12 - h, 1, h, x % 5 ? '#7fb08a' : '#6a9c76');
      d.p(x, 12 - h, '#a3cdaa');
    }
    for (let y = 0; y < 12; y += 4) d.r(5, y, 22, 1, '#ffffff', 0.16);
    for (let x = 7; x < 27; x += 4) d.r(x, 0, 1, 12, '#ffffff', 0.16);
    // sill
    d.r(0, 12, 32, 4, C.white);
    d.r(0, 12, 32, 1, '#ffffff');
    d.r(0, 15, 32, 1, '#d6d1e0');
    d.r(0, 16, 32, 2, SHADE, 0.14);
  }),
  'tv-l': hd((d) => tv(d, true)),
  'tv-r': hd((d) => tv(d, false)),
  'art-landscape': hd((d) => picture(d, (v) => {
    vgrad(v, 8, 12, 16, 6, '#f6d6b8', '#efb7b0');
    v.ellipse(19, 16, 2.4, 2.4, '#fbe7a8');
    for (let x = 8; x < 24; x++) {
      const h = 17 + Math.round(1.6 * Math.sin(x * 0.45));
      v.r(x, h, 1, 22 - h, '#9a84c0');
      v.p(x, h, '#b39fd6');
    }
    v.r(8, 20, 16, 2, '#7a68a3');
  })),
  'art-abstract': hd((d) => picture(d, (v) => {
    v.r(8, 12, 16, 10, '#f7f3ea');
    v.ellipse(12, 15.5, 4, 4, V.light);
    v.ellipse(11, 14.5, 2, 2, '#c9b0e3');
    v.r(16, 13, 6, 7, TEAL.base);
    v.r(16, 13, 6, 1, TEAL.light);
    v.r(8, 20, 10, 1, '#e3b778');
    v.r(19, 12, 4, 2, '#e88f8f');
  })),
  'art-flowers': hd((d) => picture(d, (v) => {
    v.r(8, 12, 16, 10, '#e8eef2');
    v.r(13, 17, 6, 5, '#8aa9cf'); // vase
    v.r(13, 17, 6, 1, '#adc5e3');
    v.r(13, 17, 1, 5, '#adc5e3');
    v.r(15, 13, 1, 4, SAGE.dark);
    line(v, 12, 14, 14, 17, SAGE.dark);
    line(v, 20, 14, 17, 17, SAGE.dark);
    for (const [x, y, c] of [[11, 13, V.light], [16, 12, '#f2d27a'], [20, 13, '#e8a3b8']]) {
      v.ellipse(x, y, 1.8, 1.8, c);
      v.p(x, y, '#fff4cf');
    }
  })),
  'mural-l': hd((d) => mural(d, true)),
  'mural-r': hd((d) => mural(d, false)),
  'face-schedule': hd((d) => {
    faceUpperHD(d);
    plateHD(d, 4, 6, 24, 22, '#f5f7f9', V.dark);
    d.r(5, 7, 22, 4, V.light); // header
    for (const x of [7, 11, 15, 19]) d.r(x, 8, 3, 2, '#ffffff');
    const blocks = [SAGE.base, '#8aa9cf', '#e3b778', V.light, '#e8a3b8'];
    for (let r = 0; r < 4; r++) {
      d.r(6, 13 + r * 3, 2, 2, '#9aa5b1'); // times
      for (let c = 0; c < 3; c++) {
        if ((r * 3 + c) % 4 === 3) continue;
        const b = blocks[(r * 3 + c) % blocks.length];
        d.r(10 + c * 6, 13 + r * 3, 5, 2, b);
        d.r(10 + c * 6, 13 + r * 3, 5, 1, tone(b, 0.2));
      }
    }
  }),
  'psych-bed-head': hd((d) => {
    // rounded birch headboard
    d.r(5, 0, 22, 1, WD.top);
    panel(d, 2, 1, 28, 6, WD.light, { outline: WD.deep, light: WD.top });
    d.r(6, 3, 20, 1, WD.wood, 0.6);
    d.erase(2, 1); d.erase(29, 1);
    // frame sides, mattress and a soft pillow (rows 7-16)
    d.r(2, 7, 2, 25, WD.light);
    d.r(2, 7, 1, 25, WD.top);
    d.r(28, 7, 2, 25, WD.wood);
    d.r(29, 7, 1, 25, WD.dark);
    d.r(4, 7, 24, 25, C.white);
    d.r(4, 7, 1, 25, '#ffffff');
    d.r(26, 7, 2, 25, C.offWhite);
    d.r(8, 9, 17, 9, SHADE, 0.08);
    panel(d, 7, 8, 17, 9, '#ffffff', { outline: '#c3ccd6', dark: '#e2e8ee' });
    d.r(10, 12, 11, 1, '#e8ecf0');
    d.r(4, 7, 24, 1, SHADE, 0.12);
  }),
  'psych-bed-foot-a': hd((d) => bedFoot(d, QUILTS.a)),
  'psych-bed-foot-b': hd((d) => bedFoot(d, QUILTS.b)),
  'psych-bed-foot-c': hd((d) => bedFoot(d, QUILTS.c)),
  nightstand: hd((d) => {
    softShadow(d, 18, 29, 11, 2.5);
    panel(d, 6, 12, 20, 16, WD.light, { outline: WD.deep, light: WD.top }); // body
    d.r(7, 12, 18, 4, WD.top);
    d.r(7, 16, 18, 1, WD.dark);
    d.r(7, 21, 18, 1, WD.wood);
    d.r(13, 24, 6, 1, WD.deep); // recessed pull
    d.r(8, 11, 16, 1, '#ead5b2');
    // a book and a paper cup of water
    d.r(9, 11, 10, 2, SHADE, 0.15);
    panel(d, 8, 5, 10, 6, V.purple, { outline: V.dark, light: V.light });
    d.r(9, 9, 8, 1, C.white);
    panel(d, 20, 5, 5, 7, '#ffffff', { outline: '#b8c0c9' });
    d.r(21, 6, 3, 2, '#9fd3f0');
  }),
  'wardrobe-upper': hd((d) => {
    panel(d, 1, 3, 30, 4, WD.top, { outline: WD.deep, light: '#ead5b2' }); // crown
    d.r(2, 7, 28, 25, WD.light);
    d.r(2, 7, 1, 25, WD.deep);
    d.r(29, 7, 1, 25, WD.deep);
    d.r(28, 7, 1, 25, WD.wood);
    d.r(3, 7, 1, 25, WD.top);
    d.r(2, 7, 28, 1, SHADE, 0.15);
    d.r(15, 9, 2, 23, WD.wood); // the doors meet
    d.r(16, 9, 1, 23, WD.dark);
    for (const x of [5, 18]) { d.box(x, 10, 9, 22, tone(WD.light, -0.12)); d.r(x + 1, 11, 7, 1, WD.top); }
  }),
  'wardrobe-lower': hd((d) => {
    d.r(2, 0, 28, 25, WD.light);
    d.r(2, 0, 1, 25, WD.deep);
    d.r(29, 0, 1, 25, WD.deep);
    d.r(28, 0, 1, 25, WD.wood);
    d.r(3, 0, 1, 25, WD.top);
    d.r(15, 0, 2, 23, WD.wood);
    d.r(16, 0, 1, 23, WD.dark);
    for (const x of [5, 18]) { d.r(x, 0, 1, 20, tone(WD.light, -0.12)); d.r(x + 8, 0, 1, 20, tone(WD.light, -0.12)); d.r(x, 20, 9, 1, tone(WD.light, -0.12)); }
    d.r(12, 3, 2, 6, WD.deep); // recessed pulls, no handles
    d.r(18, 3, 2, 6, WD.deep);
    d.r(2, 23, 28, 2, WD.wood);
    d.r(2, 25, 28, 3, WD.dark);
    d.r(2, 27, 28, 1, WD.deep);
    d.r(4, 28, 28, 2, SHADE, 0.15);
  }),
  'room-desk': hd((d) => {
    softShadow(d, 18, 29, 14, 2);
    d.r(2, 10, 28, 12, WD.light); // wall-mounted top, no legs
    d.r(2, 10, 28, 1, WD.top);
    d.r(2, 10, 1, 12, WD.top);
    d.r(2, 22, 28, 4, WD.wood);
    d.r(2, 22, 28, 1, tone(WD.wood, 0.15));
    d.r(2, 25, 28, 1, WD.dark);
    d.r(29, 10, 1, 16, WD.dark);
    // a notebook and crayons
    d.r(7, 13, 11, 8, SHADE, 0.1);
    panel(d, 6, 12, 11, 8, C.white, { outline: '#b8c0c9' });
    d.r(6, 12, 2, 8, V.purple);
    for (const y of [14, 16, 18]) d.r(10, y, 5, 1, '#c9cfe0');
    for (const [y, c] of [[13, '#e3b778'], [15, '#e88f8f'], [17, '#8aa9cf']]) { d.r(20, y, 6, 1, c); d.p(26, y, tone(c, -0.3)); }
  }),
  'chair-s': hd((d) => chair(d, 's')),
  'chair-n': hd((d) => chair(d, 'n')),
  'chair-e': hd((d) => chair(d, 'e')),
  'chair-w': hd((d) => chair(d, 'w')),
  'sofa-back-l': hd((d) => sofaBack(d, true)),
  'sofa-back-r': hd((d) => sofaBack(d, false)),
  'armchair-e': hd((d) => armchair(d, true)),
  'armchair-w': hd((d) => armchair(d, false)),
  'tv-console-l': hd((d) => tvConsole(d, true)),
  'tv-console-r': hd((d) => tvConsole(d, false)),
  'game-table': hd((d) => {
    softShadow(d, 18, 28, 13, 3);
    d.r(14, 20, 4, 7, WD.dark); // pedestal and foot
    d.r(14, 20, 1, 7, WD.wood);
    d.r(10, 26, 12, 2, WD.deep);
    d.ellipse(16, 13, 14, 10, WD.deep);
    d.ellipse(16, 12.5, 13, 9, WD.wood);
    d.ellipse(15.5, 12, 12.4, 8.2, WD.light);
    d.r(8, 6, 16, 12, '#efe6d6'); // game board
    d.box(8, 6, 16, 12, '#b8a98f');
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) if ((i + j) % 2) d.r(8 + i * 4, 6 + j * 4, 4, 4, '#8a6fa8');
    d.r(8, 18, 16, 1, SHADE, 0.12);
    for (const [x, y, c] of [[10, 8, C.red], [18, 12, C.red], [14, 16, '#ffffff'], [22, 8, '#ffffff']]) { // pieces
      d.r(x, y, 2, 2, c);
      d.p(x, y, tone(c, 0.3));
      d.p(x + 1, y + 1, tone(c, -0.35));
    }
  }),
  'puzzle-table': hd((d) => {
    softShadow(d, 18, 29, 15, 2.5);
    d.r(2, 8, 28, 14, WD.light);
    d.r(2, 8, 28, 1, WD.top);
    d.r(2, 22, 28, 4, WD.wood);
    d.r(2, 25, 28, 1, WD.dark);
    d.r(29, 8, 1, 18, WD.dark);
    for (const x of [4, 26]) d.r(x, 26, 2, 4, WD.deep);
    // a half-finished jigsaw: sky and a meadow, with a gap
    d.r(6, 10, 15, 6, '#9cc3e0');
    d.r(6, 16, 15, 4, '#7fb08a');
    d.r(6, 10, 15, 1, '#c3dcee');
    for (let x = 9; x < 21; x += 4) d.r(x, 10, 1, 10, '#000000', 0.06);
    d.r(6, 14, 15, 1, '#000000', 0.06);
    d.r(14, 12, 4, 4, WD.light); // the missing piece
    d.p(16, 11, WD.light);
    d.r(14, 12, 4, 1, '#000000', 0.1);
    // loose pieces
    for (const [x, y, c] of [[23, 10, '#7fb08a'], [25, 15, '#9cc3e0'], [22, 18, '#e3b778']]) {
      d.r(x, y, 3, 3, c);
      d.p(x + 3, y + 1, c);
      d.p(x, y, tone(c, 0.25));
    }
  }),
  'bookcase-upper': hd((d) => bookcase(d, true)),
  'bookcase-lower': hd((d) => bookcase(d, false)),
  'bean-bag-a': hd((d) => beanBag(d, { base: V.purple, light: V.light, dark: V.dark })),
  'bean-bag-b': hd((d) => beanBag(d, TEAL)),
  'blanket-basket': hd((d) => {
    softShadow(d, 18, 29, 13, 2.5);
    // folded blankets
    for (const [y, c, l] of [[5, '#efe9dc', '#ffffff'], [9, V.light, V.pale], [13, SAGE.base, SAGE.light]]) {
      d.r(6, y, 20, 4, c);
      d.r(6, y, 20, 1, l);
      d.r(6, y + 3, 20, 1, tone(c, -0.2));
      d.r(25, y, 1, 4, tone(c, -0.15));
    }
    // woven basket
    d.r(4, 16, 24, 12, '#c9a77c');
    for (let y = 18; y < 27; y += 2) for (let x = 4 + ((y / 2) % 2); x < 28; x += 2) d.p(x, y, '#a8875f');
    for (let y = 17; y < 27; y += 2) for (let x = 5 - ((y + 1) / 2) % 2; x < 28; x += 4) d.p(x, y, '#dcc09a', 0.6);
    d.r(3, 15, 26, 2, WD.top);
    d.r(3, 15, 26, 1, '#ead5b2');
    d.r(27, 16, 1, 12, '#a8875f');
    d.r(4, 27, 24, 1, '#8a6d4f');
  }),
  aquarium: hd((d) => {
    softShadow(d, 18, 30, 14, 2);
    panel(d, 2, 20, 28, 10, WD.light, { outline: WD.deep, light: WD.top }); // stand
    d.r(15, 22, 1, 6, WD.dark);
    // tank: water, gravel, plants, fish
    d.r(2, 2, 28, 18, '#c9d4de');
    vgrad(d, 4, 4, 24, 14, '#a8d8f0', '#5fa3cc');
    d.r(4, 16, 24, 2, '#d9c49a');
    speckle(d, 4, 16, 24, 2, ['#bfa878', '#ecdcb5'], 12, 53);
    for (const [x, h, c] of [[6, 9, C.green], [8, 6, C.greenLight], [24, 10, '#357a43'], [22, 6, C.greenLight]]) {
      for (let y = 0; y < h; y++) d.p(x + (Math.floor(y / 2) % 2), 16 - y, c);
    }
    const fish = (x, y, body, fin, right) => {
      d.ellipse(x, y, 2.2, 1.3, body);
      d.r(right ? x - 4 : x + 2, y - 1, 2, 3, fin);
      d.p(right ? x + 1 : x - 1, y - 1, '#1f2633');
    };
    fish(11, 8, '#f08a3c', '#f5a768', true);
    fish(19, 12, C.yellow, '#f2d27a', false);
    for (const [x, y] of [[15, 6], [16, 9], [15, 12]]) d.p(x, y, '#e6f6fd');
    for (let i = 0; i < 6; i++) d.p(6 + i, 14 - i * 2, '#ffffff', 0.45);
    d.box(2, 2, 28, 18, '#7d8794');
    d.r(1, 0, 30, 3, C.steelDark); // lid
    d.r(1, 0, 30, 1, C.steel);
    d.r(28, 3, 1, 16, '#9fb0bf');
  }),
  easel: hd((d) => {
    softShadow(d, 17, 29, 10, 2.5);
    d.r(16, 0, 2, 4, WD.wood);
    line(d, 16, 18, 17, 26, WD.dark); // back leg
    d.r(16, 18, 2, 8, WD.dark);
    line(d, 11, 18, 7, 29, WD.wood); // front legs
    line(d, 12, 18, 8, 29, WD.light);
    line(d, 21, 18, 25, 29, WD.dark);
    line(d, 22, 18, 26, 29, WD.wood);
    // canvas with a painting in progress
    panel(d, 6, 2, 20, 17, '#f6f1e7', { outline: '#bfb6a4', dark: '#ddd6c8' });
    d.r(8, 4, 16, 6, '#9cc3e0');
    d.r(8, 10, 16, 6, '#7fb08a');
    d.r(8, 10, 16, 1, '#a3cdaa');
    d.ellipse(19, 7, 2.2, 2, '#f5dc9a');
    d.r(10, 12, 5, 2, '#e8a3b8');
    d.r(9, 15, 4, 1, '#f6f1e7');
    panel(d, 4, 18, 24, 3, WD.wood, { outline: WD.deep, light: WD.top }); // ledge
    d.r(8, 17, 4, 1, '#e88f8f');
    d.r(13, 17, 3, 1, '#8aa9cf');
  }),
  'glass-counter': hd((d) => glassCounter(d, 'plain')),
  'glass-counter-pass': hd((d) => glassCounter(d, 'pass')),
  'glass-counter-end': hd((d) => glassCounter(d, 'end')),
  'conf-table-l': hd((d) => confTable(d, 'l')),
  'conf-table-m': hd((d) => confTable(d, 'm')),
  'conf-table-r': hd((d) => confTable(d, 'r')),
  'lockers-upper': hd((d) => lockers(d, true)),
  'lockers-lower': hd((d) => lockers(d, false)),
  'glass-pane': hd((d) => glassPane(d, false)),
  'glass-pane-end': hd((d) => glassPane(d, true)),
  ...OUTDOOR_ART,
  'vine-upper': hd((d) => gardenWall(d, true)),
  'vine-lower': hd((d) => gardenWall(d, false)),
  'garden-sign': hd((d) => {
    softShadow(d, 18, 29, 8, 2);
    d.r(14, 16, 4, 13, WD.dark);
    d.r(14, 16, 1, 13, WD.wood);
    panel(d, 3, 2, 26, 15, '#8a6545', { outline: '#4a3322', light: '#a57d58' });
    d.r(5, 4, 22, 11, '#c9a77c');
    d.r(5, 4, 22, 1, '#dcc09a');
    for (const [y, w] of [[6, 16], [9, 18], [12, 10]]) d.r(7, y, w, 2, '#6b4a30'); // carved letters
    d.ellipse(24, 12.5, 1.6, 1.6, '#62b06f'); // a little leaf
    d.p(23, 12, '#86c26c');
  }),
  'raised-bed': hd((d) => raisedBed(d, false)),
  'raised-bed-b': hd((d) => raisedBed(d, true)),
  'bird-bath': hd((d) => {
    softShadow(d, 18, 29, 10, 2.5);
    d.r(12, 17, 8, 10, '#9aa3ad'); // pedestal
    d.r(12, 17, 2, 10, '#b8c0c9');
    d.r(18, 17, 2, 10, '#7d8794');
    panel(d, 8, 25, 16, 4, '#9aa3ad', { outline: '#5d6773', light: '#b8c0c9' });
    d.ellipse(16, 12, 14, 7, '#5d6773'); // bowl
    d.ellipse(16, 11.5, 13, 6, '#b8c0c9');
    d.ellipse(15.5, 11, 12.4, 5.2, '#d5dbe1');
    d.ellipse(16, 11.4, 10, 3.8, '#7d8794');
    d.ellipse(16, 11.8, 9.4, 3.2, '#5fb0d8');
    d.ellipse(13, 11, 3, 1.1, '#d3eef9');
    d.ellipse(16, 15.5, 11, 2.4, '#9aa3ad', 0.5);
    // a small bird on the rim
    d.ellipse(23, 5, 3, 2, '#8a5a3a');
    d.ellipse(22.5, 4.6, 2, 1.2, '#a8754f');
    d.ellipse(25.5, 3.5, 1.6, 1.5, '#8a5a3a');
    d.p(26, 3, '#1f2633');
    d.r(27, 4, 2, 1, '#e9a53a');
    d.r(19, 5, 2, 1, '#6b4429');
    d.r(23, 7, 1, 2, '#6b4429');
  }),
  'garden-door': hd((d) => {
    // the threshold of the glass garden doors, seen from above
    d.r(0, 0, 32, 32, '#9aa3ad');
    d.r(0, 0, 32, 2, '#b8c0c9');
    d.r(0, 30, 32, 2, '#7d8794');
    panel(d, 3, 4, 26, 24, '#5d6773', { outline: '#3b4455' });
    for (let y = 7; y < 26; y += 3) { d.r(5, y, 22, 1, '#3b4455'); d.r(5, y + 1, 22, 1, '#7d8794', 0.6); } // grating
    d.r(0, 0, 3, 32, '#c9d4de');
    d.r(29, 0, 3, 32, '#7d8794');
  }),
};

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
