// Neurology floor: a stroke / neuro unit. Built from the Surgery template (see docs/FLOORS.md).
// Run:  node scripts/floors/neuro.mjs
// Output: public/assets/maps/neuro-floor.tmj and public/assets/tiles/neuro-props.png
//
// Layout, west -> east. North side: Reading room (Dr. Liu; the elevator is in the hallway wall just
// outside it) | Stroke Unit (one open ward, Bays 1-4 = beds 1-4, a central monitoring desk) | EEG lab |
// Rehab gym (open alcove: parallel bars, practice steps, mat).
// South side: Nurses' station (open alcove) | Rooms 1-6 (single rooms, beds 5-10, mirrored in pairs) |
// Supply room.
// Rows: 0 cap, 1-2 north faces, 3-8 north rooms, 9 cap, 10-11 hallway wall face, 12-16 hallway,
//       17 cap, 18-19 south room faces, 20-24 south rooms, 25 cap.

import { createFloor } from '../lib/floor-kit.mjs';
import { C, hd, rand } from '../lib/pixels.mjs';
import { ball, clip, line, panel, softShadow, speckle, tone, vgrad } from '../lib/hd.mjs';
import { faceLowerHD, faceUpperHD, plateHD } from '../art/hospital-hd.mjs';
import { cartBody, deskTop } from '../art/hospital-hd-more.mjs';
import { picture, pictureArtHD, pictureTiles } from '../lib/pictures.mjs';

// ---------------------------------------------------------------------------------------------
// Neurology's own tiles (neuro-props.png). APPEND ONLY once the map uses them. [name, blocks?]
// ---------------------------------------------------------------------------------------------
const TILES = [
  // floors
  ['neuro-hall', false],
  ['neuro-hall-stripe', false],
  ['neuro-room-floor', false],
  ['reading-carpet', false],
  ['rehab-floor', false],
  ['rehab-mat', false],
  // wall faces
  ['neuro-face-lower', true],
  ['neuro-face-lower-rail', true],
  ['lightbox-l', true],
  ['lightbox-m', true],
  ['lightbox-r', true],
  ['neuro-board-l', true],
  ['neuro-board-r', true],
  ['stroke-light', true],
  ['face-bed-alarm', true],
  ['face-eeg-screen', true],
  ['rehab-mirror', true],
  ['rehab-mirror-lower', true],
  // props
  ['stroke-bed-head', true],
  ['stroke-bed-foot', true],
  ['tele-monitor', true],
  ['tele-desk', true],
  ['scan-desk', true],
  ['eeg-cart', true],
  ['eeg-recliner-head', true],
  ['eeg-recliner-foot', true],
  ['photic-lamp', true],
  ['swallow-tray', true],
  ['reflex-tray', true],
  ['telestroke-cart', true],
  ['bars-l', true],
  ['bars-m', true],
  ['bars-r', true],
  ['walker', true],
  ['steps-l', true],
  ['steps-r', true],
  ['therapy-ball', true],
  ['plinth', true],
  // wall pictures: the reading room's scan wall (4x2) and the EEG lab's wall screen (3x2)
  ...pictureTiles('scan-wall', 4, 2, true),
  ...pictureTiles('eeg-wall', 3, 2, true),
];

/// neuro blues
const N = { blue: '#3f6fb5', light: '#6f98d0', pale: '#b4c8e6', dark: '#2c5088', deep: '#1f3a66' };
const LEATHER = { base: '#8a6d4f', dark: '#6b5440', light: '#a07d58', top: '#c9a77c', line: '#4d3b2b' };

// All drawings below are full resolution: 32 x 32 px per tile, wrapped in hd() (see docs/ART.md).

/** Speckled vinyl, one square per tile: lit top-left edge, darker grout bottom-right. */
function vinyl(d, base, light, dark, grout, seed, n = 30) {
  d.r(0, 0, 32, 32, base);
  speckle(d, 1, 1, 30, 30, [light, dark], n, seed);
  d.r(0, 0, 32, 1, light, 0.8); d.r(0, 0, 1, 32, light, 0.8);
  d.r(0, 31, 32, 1, grout); d.r(31, 0, 1, 32, grout);
}

/** Blue-grey hallway tile with a faint ceiling-light reflection. */
function neuroHall(d) {
  vinyl(d, '#d0d8e3', '#e0e6ee', '#bcc6d4', '#b3bfcf', 61, 28);
  for (let i = 0; i < 7; i++) d.r(5 + i, 20 - i, 2, 1, '#ffffff', 0.07);
}

/** Lower wall face with a cool blue wainscot (Neurology's wall colour). */
function neuroLower(d) {
  faceLowerHD(d);
  d.r(0, 10, 32, 12, N.pale);
  speckle(d, 0, 12, 32, 8, ['#c2d3ec', '#a9bfe0'], 12, 35, 0.7);
  d.r(0, 10, 32, 2, '#cddbef');
  d.r(0, 10, 32, 1, '#dfe8f5');
  d.r(0, 16, 32, 1, '#9fb7dc'); // pin stripe
  d.r(0, 17, 32, 1, '#c6d6ee');
  d.r(0, 20, 32, 2, '#93acd3');
}

/**
 * Small brain-scan film (18 x 16, abstract, no text): a grey film with a top-down brain split by a dark
 * midline, a pale skull rim and the fluid spaces. kind 0 = plain, 1 = a bright patch on one side,
 * 2 = a dark wedge on the other.
 */
function scanFilm(d, x, y, kind) {
  d.r(x, y, 18, 16, '#2b3341');
  d.r(x, y, 18, 1, '#3a4456');
  d.ellipse(x + 9, y + 8, 7.2, 7.6, '#dfe5ec'); // skull
  d.ellipse(x + 9, y + 8, 6.2, 6.6, '#aeb8c6'); // brain
  d.ellipse(x + 9, y + 8, 4.6, 5, '#c3ccd8');
  d.r(x + 9, y + 2, 1, 12, '#4f5a6b'); // midline between the two halves
  for (let dy = -2; dy <= 2; dy++) { // ventricles: a small butterfly either side of the midline
    const off = 1 + Math.round(Math.abs(dy) * 0.5);
    d.r(x + 7 - off, y + 8 + dy, 2, 1, '#5d6879');
    d.r(x + 10 + off, y + 8 + dy, 2, 1, '#5d6879');
  }
  for (const [dx, dy] of [[4, 4], [13, 5], [4, 11], [13, 11], [6, 13], [12, 3]]) d.p(x + dx, y + dy, '#97a2b2'); // folds
  if (kind === 1) { d.ellipse(x + 5, y + 9, 1.6, 2.2, '#f4f7fb'); d.p(x + 4, y + 10, '#e3e9f0'); }
  if (kind === 2) { d.r(x + 12, y + 3, 3, 2, '#6f7a8b'); d.r(x + 12, y + 5, 2, 2, '#6f7a8b'); d.p(x + 14, y + 5, '#6f7a8b'); }
}

/** Backlit film viewer across 3 tiles (part 0, 1, 2). */
function lightbox(d, part) {
  faceUpperHD(d);
  const x0 = part === 0 ? 4 : 0;
  const x1 = part === 2 ? 28 : 32;
  const w = x1 - x0;
  d.r(x0 + 2, 8, w, 22, '#0b0f1e', 0.15);
  d.r(x0, 6, w, 22, C.steelDark);
  d.r(x0, 6, w, 1, C.steel);
  vgrad(d, x0, 8, w, 18, '#f7fbff', '#e2ecf8'); // glowing panel
  if (part === 0) { d.r(4, 6, 2, 22, C.steelDark); d.r(4, 7, 1, 20, C.steel); }
  if (part === 2) d.r(26, 6, 2, 22, C.steelDark);
  // four films across the whole viewer (x in pixels from the left edge of the first tile; drawing
  // outside this tile is clipped, so each tile shows its share)
  [[8, 0], [30, 1], [52, 0], [72, 2]].forEach(([gx, kind]) => {
    scanFilm(d, gx - part * 32, 9, kind);
    d.r(gx - part * 32 + 7, 8, 4, 2, C.steelDark); // clip
  });
  d.r(x0, 26, w, 2, C.steelDark);
  d.r(x0, 26, w, 1, '#5d6773');
  if (part === 2) { d.r(22, 26, 2, 1, '#44d17a'); } // power light
}

/** Neuro-check board (pupils, strength, level of alertness) across 2 tiles. */
function neuroBoard(d, right) {
  faceUpperHD(d);
  const x0 = right ? 0 : 4;
  const x1 = right ? 28 : 32;
  const w = x1 - x0;
  d.r(x0 + 2, 8, w, 20, '#0b0f1e', 0.14);
  d.r(x0, 6, w, 20, C.white);
  d.r(x0, 6, w, 4, N.blue); d.r(x0, 6, w, 1, N.light); d.r(x0, 9, w, 1, N.dark);
  d.r(right ? 2 : 8, 7, right ? 10 : 18, 1, '#dbe6f5'); // header label
  d.r(right ? 27 : 4, 6, 1, 20, C.steelDark);
  for (let row = 0; row < 3; row++) {
    const y = 12 + row * 4;
    d.r(x0 + (right ? 0 : 1), y + 3, w - 1, 1, '#d5dbe2');
    if (!right) {
      // pupils, left and right eye: one row shows a larger pupil on one side
      const sizes = [[1.6, 1.6], [1.6, 2.4], [1.1, 1.1]][row];
      [8.5, 14.5].forEach((cx, k) => {
        d.ellipse(cx, y + 1.5, 2.6, 2.1, '#c7d0da');
        d.ellipse(cx, y + 1.5, sizes[k], sizes[k] * 0.85, C.ink);
      });
      d.r(19, y + 1, [10, 6, 8][row], 2, N.dark);
    } else {
      const marks = [[C.greenLight, C.greenLight, C.yellow], [C.greenLight, C.red, C.greenLight], [C.yellow, C.greenLight, C.greenLight]][row];
      marks.forEach((m, k) => { d.r(2 + k * 8, y + 1, 5, 2, m); d.r(2 + k * 8, y + 1, 5, 1, tone(m, 0.2)); });
    }
  }
  d.r(x0, 25, w, 1, C.steelDark);
  d.r(x0, 26, w, 2, C.steel); d.r(x0, 26, w, 1, C.steelLight); // marker tray
  d.r(x0, 28, w, 1, '#0b0f1e', 0.1);
  if (right) { d.r(6, 26, 6, 1, N.blue); d.r(15, 26, 4, 1, C.red); }
}

/** Brain-wave traces on a dark screen: rows lines 3px apart, each a wiggle with the odd spike. */
function eegTraces(d, x, y, w, rows, seed) {
  const colors = ['#7cc4ff', '#44d17a', C.yellow, '#f0a0a0', '#b9a3e3'];
  const rnd = rand(seed);
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < w; i++) {
      const spike = rnd() < 0.08 ? -2 : 0;
      d.p(x + i, y + r * 3 + Math.round(Math.sin(i * (0.9 + r * 0.3) + r) * 0.6) + spike, colors[r % colors.length]);
    }
  }
}

/** A bed rail with seizure pads seen from above: 4px wide, soft blue, quilted. */
function padRail(d, x, y0, y1, left) {
  const h = y1 - y0 + 1;
  d.r(x, y0, 4, h, '#7f9fd0');
  d.r(x + 1, y0, 2, h, N.pale);
  d.r(left ? x + 1 : x + 2, y0, 1, h, left ? '#d6e2f2' : '#9fb7dc');
  for (let y = y0 + 3; y < y1; y += 6) d.r(x + 1, y, 2, 1, '#9fb7dc');
}

/** Parallel bars (part 0 = left end, 1 = middle, 2 = right end). */
function bars(d, part) {
  const x0 = part === 0 ? 2 : 0;
  const x1 = part === 2 ? 30 : 32;
  const w = x1 - x0;
  d.r(x0 + 2, 12, w, 18, '#0b0f1e', 0.12); // platform shadow
  d.r(x0, 10, w, 18, '#d3bc94'); // low wooden platform
  d.r(x0, 10, w, 1, '#e6d3ae');
  for (const y of [14, 19]) d.r(x0, y, w, 1, '#c8ae84', 0.6);
  d.r(x0, 24, w, 4, C.woodDark); d.r(x0, 24, w, 1, '#b39468'); d.r(x0, 27, w, 1, C.woodDeep); // its front edge
  if (part === 0) d.r(2, 10, 1, 18, '#e6d3ae');
  if (part === 2) d.r(29, 10, 1, 18, C.woodDeep);
  // two waist-high rails, drawn higher up than the platform (3/4 view), shadows falling on it
  const rx0 = part === 0 ? 6 : 0;
  const rx1 = part === 2 ? 26 : 32;
  for (const y of [2, 14]) {
    d.r(rx0 + 2, y + 8, rx1 - rx0, 2, '#0b0f1e', 0.16);
    d.r(rx0, y, rx1 - rx0, 4, C.steel);
    d.r(rx0, y, rx1 - rx0, 1, C.steelLight);
    d.r(rx0, y + 1, rx1 - rx0, 1, '#f2f5f8', 0.8);
    d.r(rx0, y + 3, rx1 - rx0, 1, C.steelDark);
  }
  const posts = part === 0 ? [6] : part === 2 ? [24] : [];
  for (const x of posts) for (const y of [2, 14]) {
    d.r(x, y, 2, 10, C.steelDark); d.r(x, y, 1, 10, C.steel);
    d.r(x - 1, y + 9, 4, 2, '#525c69');
  }
}

/** Practice steps: two tiles, steps rise towards the middle (higher steps drawn higher up), handrail. */
function steps(d, right) {
  softShadow(d, 16, 29, 16, 2.5);
  for (let k = 0; k < 4; k++) {
    const x = right ? 24 - k * 8 : k * 8;
    const top = 20 - k * 4;
    d.r(x, top, 8, 28 - top, '#b39468'); // front of the block
    for (let y = top + 7; y < 27; y += 4) d.r(x, y, 8, 1, '#a68859', 0.6);
    d.r(x, top, 8, 4, '#e6d3ae'); // tread
    d.r(x, top, 8, 1, '#f1e3c4');
    d.r(x + 1, top + 2, 6, 1, '#7d8794', 0.5); // non-slip strip
    d.r(x, top + 4, 8, 1, C.woodDark);
    d.r(x, 27, 8, 1, C.woodDeep);
    d.r(right ? x : x + 7, top, 1, 28 - top, '#0b0f1e', 0.14);
  }
  // handrail along the far side, on posts that reach down to the treads
  const posts = right ? [[9, 12], [25, 20]] : [[6, 20], [22, 12]];
  for (const [x, foot] of posts) { d.r(x, 5, 2, foot - 5, C.steelDark); d.r(x, 5, 1, foot - 5, C.steel); }
  d.r(0, 2, 32, 3, C.steel); d.r(0, 2, 32, 1, C.steelLight); d.r(0, 4, 32, 1, C.steelDark);
}

/** Pole stand with a five-wheel base (monitors and lamps). */
function poleStand(d, top) {
  softShadow(d, 17, 29, 9, 2);
  for (const [x, y] of [[9, 29], [23, 29], [13, 30], [20, 30]]) line(d, 16, 27, x, y, '#525c69');
  for (const [x, y] of [[8, 29], [23, 29], [12, 30], [20, 30]]) d.r(x, y, 2, 1, C.ink);
  d.r(15, top, 2, 27 - top, C.steelDark); d.r(15, top, 1, 27 - top, C.steel);
}

const ART = {
  // ---- floors ----
  'neuro-hall': hd(neuroHall),
  'neuro-hall-stripe': hd((d) => {
    neuroHall(d);
    d.r(0, 12, 32, 8, N.light);
    speckle(d, 0, 13, 32, 6, ['#6690c9', '#7ba2d6'], 14, 63);
    d.r(0, 12, 32, 1, '#93b3e0');
    d.r(0, 19, 32, 1, N.blue);
  }),
  'neuro-room-floor': hd((d) => vinyl(d, '#e1e6ed', '#eef1f5', '#cbd3de', '#cbd3de', 63)),
  'reading-carpet': hd((d) => {
    d.r(0, 0, 32, 32, '#3c4a66');
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if ((x + y * 3) % 6 === 0) d.p(x, y, '#35425c', 0.6);
    speckle(d, 0, 0, 32, 32, ['#35425c', '#465573', '#313d55'], 90, 65);
    speckle(d, 0, 0, 32, 32, ['#52627f'], 14, 66, 0.8);
  }),
  'rehab-floor': hd((d) => {
    // light maple sports floor, vertical boards
    d.r(0, 0, 32, 32, '#e0c9a0');
    const rnd = rand(67);
    for (const x of [0, 8, 16, 24]) {
      for (let g = 0; g < 3; g++) d.r(x + 2 + Math.floor(rnd() * 4), Math.floor(rnd() * 24), 1, 5 + Math.floor(rnd() * 6), '#d4bb90', 0.8);
      d.r(x, 0, 1, 32, '#ecdab8');
      d.r(x + 7, 0, 1, 32, '#c8ae84');
    }
    for (const [x, y] of [[0, 10], [8, 23], [16, 4], [24, 17]]) { d.r(x + 1, y, 6, 1, '#c8ae84'); d.r(x + 1, y + 1, 6, 1, '#ecdab8', 0.6); }
    speckle(d, 0, 0, 32, 32, ['#d4bb90', '#e8d4ae'], 18, 68);
  }),
  'rehab-mat': hd((d) => {
    d.r(0, 0, 32, 32, '#5f86c4');
    speckle(d, 2, 2, 28, 28, ['#6a90cb', '#5880bd'], 30, 69);
    d.r(0, 0, 32, 1, '#8fb0e0'); d.r(0, 1, 32, 1, '#7fa2d6');
    d.r(0, 0, 1, 32, '#8fb0e0'); d.r(1, 1, 1, 31, '#7fa2d6');
    d.r(0, 30, 32, 2, N.dark); d.r(30, 0, 2, 32, N.dark);
    d.r(15, 2, 1, 28, '#4f76b3', 0.7); d.r(16, 2, 1, 28, '#7fa2d6', 0.4); // seam between foam pieces
  }),

  // ---- wall faces ----
  'neuro-face-lower': hd(neuroLower),
  'neuro-face-lower-rail': hd((d) => {
    neuroLower(d);
    // steel handrail on brackets
    d.r(0, 10, 32, 2, '#0b0f1e', 0.1);
    for (const x of [6, 24]) { d.r(x, 9, 2, 5, '#525c69'); d.r(x - 1, 13, 4, 1, C.steelDark); }
    d.r(0, 5, 32, 4, C.steel);
    d.r(0, 5, 32, 1, C.steelDark);
    d.r(0, 6, 32, 1, C.steelLight);
    d.r(0, 8, 32, 1, C.steelDark);
    for (let x = 3; x < 32; x += 8) d.r(x, 6, 2, 1, '#ffffff', 0.8);
  }),
  'lightbox-l': hd((d) => lightbox(d, 0)),
  'lightbox-m': hd((d) => lightbox(d, 1)),
  'lightbox-r': hd((d) => lightbox(d, 2)),
  'neuro-board-l': hd((d) => neuroBoard(d, false)),
  'neuro-board-r': hd((d) => neuroBoard(d, true)),
  'stroke-light': hd((d) => {
    faceUpperHD(d);
    d.ellipse(16, 17, 14, 12, C.red, 0.08); // glow on the wall
    d.ellipse(16, 17, 11, 9, C.red, 0.1);
    plateHD(d, 7, 19, 18, 7, C.steel, C.steelDark); // base
    ball(d, 16, 17, 7, 7, C.red, C.redDark); // dome
    d.ellipse(13.5, 14, 2.4, 2, '#f39a9a');
    d.r(12, 12, 2, 1, '#ffe0e0');
    d.r(8, 22, 16, 3, C.steel); d.r(8, 22, 16, 1, C.steelLight); d.r(8, 24, 16, 1, C.steelDark);
    d.r(20, 23, 2, 1, '#44d17a');
  }),
  'face-bed-alarm': hd((d) => {
    neuroLower(d);
    plateHD(d, 8, 2, 16, 14, C.offWhite, C.steelDark); // call / bed-exit alarm panel
    d.r(9, 3, 14, 1, C.white);
    ball(d, 13.5, 8.5, 2.8, 2.8, '#e8963a'); // call button
    d.r(19, 5, 2, 2, C.red); d.r(19, 10, 2, 2, '#44d17a'); // status lights
    d.r(10, 13, 7, 1, C.steelDark, 0.6);
    d.r(18, 16, 2, 6, '#5d6773'); d.r(18, 20, 5, 2, '#5d6773'); d.r(22, 19, 2, 3, '#3b4455'); // cord
  }),
  'face-eeg-screen': hd((d) => {
    faceUpperHD(d);
    d.r(14, 3, 4, 4, C.steelDark); d.r(14, 3, 1, 4, C.steel); // wall arm
    d.r(4, 8, 28, 20, '#0b0f1e', 0.15);
    panel(d, 2, 6, 28, 20, '#3a4350', { outline: '#1f2633', light: '#4a5466' });
    d.r(4, 8, 24, 15, '#141a22');
    eegTraces(d, 5, 10, 22, 4, 71);
    d.r(19, 9, 1, 13, '#e85d5d', 0.6); // time marker
    d.r(5, 24, 3, 1, '#44d17a'); d.r(23, 24, 4, 1, '#5d6773');
  }),
  'rehab-mirror': hd((d) => {
    faceUpperHD(d);
    d.r(0, 8, 32, 2, C.steelDark); d.r(0, 8, 32, 1, C.steel);
    vgrad(d, 0, 10, 32, 22, '#e3eef4', '#c9dbe6');
    for (let i = 0; i < 10; i++) { d.p(5 + i, 28 - i, '#ffffff', 0.7); d.p(6 + i, 28 - i, '#ffffff', 0.4); } // glare
    for (let i = 0; i < 8; i++) d.p(19 + i, 30 - i, '#ffffff', 0.45);
  }),
  'rehab-mirror-lower': hd((d) => {
    faceLowerHD(d);
    vgrad(d, 0, 0, 32, 19, '#c9dbe6', '#b9cfdc');
    d.r(0, 12, 32, 7, '#d9c7a4', 0.35); // the maple floor reflected
    for (let i = 0; i < 8; i++) d.p(3 + i, 13 - i, '#ffffff', 0.55);
    d.r(0, 18, 32, 1, '#a9bfce');
    d.r(0, 19, 32, 3, C.steelDark); d.r(0, 19, 32, 1, C.steel);
  }),

  // ---- props ----
  'stroke-bed-head': hd((d) => {
    d.r(4, 6, 24, 26, '#9aa5b1'); // mattress
    d.r(5, 6, 22, 26, C.white);
    d.r(5, 6, 1, 26, '#ffffff');
    d.r(25, 6, 2, 26, '#dce3ea');
    panel(d, 2, 0, 28, 7, N.dark, { outline: N.deep, light: N.light }); // headboard
    d.r(12, 3, 8, 1, N.pale);
    // pillow (rows 7-16: the game draws the patient's head here)
    d.r(8, 8, 17, 9, '#0b0f1e', 0.08);
    panel(d, 7, 7, 17, 9, '#ffffff', { outline: '#b8c3ce', dark: '#e2e8ee' });
    d.r(10, 11, 11, 1, '#e2e8ee');
    d.r(7, 16, 17, 1, '#d5dce4');
    // padded side rails (seizure pads)
    padRail(d, 0, 10, 31, true);
    padRail(d, 28, 10, 31, false);
  }),
  'stroke-bed-foot': hd((d) => {
    softShadow(d, 18, 29, 16, 3, 0.25);
    d.r(4, 0, 24, 21, '#9aa5b1');
    d.r(5, 0, 22, 21, C.white);
    d.r(3, 1, 26, 20, '#6688bd'); // blanket, folded back at the top
    d.r(4, 1, 24, 19, '#8aa9d6');
    d.r(4, 1, 24, 3, '#f4f7fa');
    d.r(4, 4, 24, 1, '#c9d3dc');
    d.r(4, 5, 2, 15, '#a9c1e4');
    d.r(25, 5, 3, 15, '#7394c8');
    for (const x of [12, 19]) d.r(x, 8, 1, 12, '#7898c9');
    panel(d, 2, 20, 28, 7, N.dark, { outline: N.deep, light: N.light }); // footboard
    d.r(10, 22, 12, 3, C.yellow); d.r(10, 22, 12, 1, '#f6dc8f'); // bed-exit alarm strip
    d.r(24, 23, 2, 1, '#44d17a');
    for (const x of [4, 25]) { d.r(x, 27, 3, 3, C.ink); d.p(x + 1, 27, '#5b6470'); }
    padRail(d, 0, 0, 15, true);
    padRail(d, 28, 0, 15, false);
  }),
  'tele-monitor': hd((d) => {
    poleStand(d, 16);
    panel(d, 3, 0, 27, 17, N.deep, { outline: '#14284a', light: N.dark }); // housing
    d.r(5, 2, 23, 13, C.screen);
    const ecg = [4, 4, 4, 3, 4, 4, 0, 7, 4, 4, 3, 4, 4, 4, 0, 7, 4];
    ecg.forEach((y, i) => {
      d.p(6 + i, 3 + y, '#44d17a');
      if (i > 0 && Math.abs(y - ecg[i - 1]) > 1) line(d, 5 + i, 3 + ecg[i - 1], 6 + i, 3 + y, '#44d17a');
    });
    for (let i = 0; i < 15; i++) d.p(6 + i, 12 - Math.round(1.2 * Math.sin(i / 1.4)), '#7cc4ff'); // SpO2
    d.r(23, 3, 4, 2, '#44d17a'); d.r(23, 7, 4, 2, '#7cc4ff'); d.r(23, 11, 3, 1, C.yellow); d.r(23, 13, 3, 1, '#f0a0a0');
    d.r(26, 15, 2, 1, '#44d17a');
  }),
  'tele-desk': hd((d) => {
    softShadow(d, 16, 30, 17, 2);
    d.r(0, 4, 32, 10, C.woodLight); d.r(0, 4, 32, 2, '#dcc09a'); d.r(0, 12, 32, 2, C.woodDark); // top
    d.r(0, 14, 32, 15, C.wood); // front, with a blue band
    d.r(0, 18, 32, 4, N.blue); d.r(0, 18, 32, 1, N.light); d.r(0, 21, 32, 1, N.deep);
    d.r(0, 28, 32, 2, C.woodDeep);
    for (const x of [2, 17]) { // two small central-monitoring screens
      d.r(x + 5, 9, 3, 3, '#3a4350');
      panel(d, x, 0, 13, 10, '#3a4350', { outline: '#1f2633', light: '#4a5466' });
      d.r(x + 2, 2, 9, 6, C.screen);
      [1, 1, 0, 2, 1, 1, 1, 0, 1].forEach((dy, i) => d.p(x + 2 + i, 3 + dy, '#44d17a'));
      d.r(x + 2, 6, 5, 1, '#7cc4ff');
      d.r(x + 8, 6, 2, 1, C.yellow);
    }
    panel(d, 9, 10, 14, 3, C.offWhite, { outline: '#9aa5b1' }); // keyboard
  }),
  'scan-desk': hd((d) => {
    deskTop(d);
    for (const x of [2, 17]) { // two tall reading monitors showing brain scans
      d.r(x + 2, 2, 13, 16, '#0b0f1e', 0.15);
      d.r(x + 5, 16, 3, 3, '#2a313d');
      panel(d, x, 0, 13, 17, '#2a313d', { outline: '#141a22', light: '#3b4455' });
      d.r(x + 2, 2, 9, 13, '#0b0f14');
      d.ellipse(x + 6.5, 8.5, 4, 5, '#dfe5ec');
      d.ellipse(x + 6.5, 8.5, 3.2, 4.2, '#aeb8c6');
      d.r(x + 6, 5, 1, 8, '#4f5a6b'); // midline
      d.r(x + 5, 8, 1, 2, '#5d6879'); d.r(x + 7, 8, 1, 2, '#5d6879');
    }
    panel(d, 6, 19, 16, 4, C.offWhite, { outline: '#9aa5b1' }); // keyboard
    for (let x = 8; x < 20; x += 2) d.p(x, 20, '#b8c0c9');
    panel(d, 24, 19, 4, 5, C.offWhite, { outline: '#9aa5b1' }); // mouse
  }),
  'eeg-cart': hd((d) => {
    cartBody(d, '#7d8794', '#5d6773', C.steelLight);
    panel(d, 6, 0, 20, 10, '#3a4350', { outline: '#1f2633', light: '#4a5466' });
    d.r(8, 2, 16, 6, '#141a22');
    eegTraces(d, 9, 3, 14, 2, 73);
    panel(d, 7, 10, 18, 4, '#4a5466', { outline: '#2e3642' }); // headbox
    // electrode leads hanging from the headbox
    [C.red, C.yellow, '#44d17a', '#7cc4ff', '#b9a3e3'].forEach((c, i) => {
      const x = 9 + i * 3, len = 6 + (i % 3) * 3;
      d.p(x, 12, '#1f2633');
      d.r(x, 13, 1, len, c);
      d.r(x, 13 + len, 2, 2, tone(c, -0.2));
    });
  }),
  'eeg-recliner-head': hd((d) => {
    const L = LEATHER;
    // backrest (continues into the seat on eeg-recliner-foot)
    d.r(6, 2, 20, 30, L.base); d.r(6, 2, 20, 1, L.line); d.r(6, 2, 1, 30, L.line); d.r(25, 2, 1, 30, L.line);
    d.r(7, 3, 1, 29, L.light); d.r(24, 3, 1, 29, L.dark);
    d.r(26, 4, 1, 14, '#0b0f1e', 0.15);
    panel(d, 10, 3, 12, 8, L.light, { outline: L.line, light: L.top }); // headrest
    for (const y of [12, 16]) d.r(8, y, 16, 1, L.dark, 0.6); // stitching
    d.r(7, 20, 18, 1, L.line); d.r(7, 21, 18, 1, L.light); // where the back meets the seat
    for (const x of [2, 25]) { // arms
      d.r(x, 16, 5, 16, L.dark); d.r(x, 16, 5, 1, L.line); d.r(x, 16, 1, 16, L.line); d.r(x + 4, 16, 1, 16, L.line);
      d.r(x + 1, 17, 3, 2, L.light);
    }
    // electrode cap waiting on the headrest
    d.ellipse(16, 3, 5, 3, C.offWhite); d.ellipse(15, 2, 2.5, 1.2, '#ffffff');
    for (const [x, y, c] of [[13, 2, C.red], [16, 1, '#44d17a'], [19, 2, C.yellow], [15, 4, '#7cc4ff'], [18, 4, '#b9a3e3']]) d.p(x, y, c);
  }),
  'eeg-recliner-foot': hd((d) => {
    const L = LEATHER;
    softShadow(d, 18, 29, 14, 2.5);
    for (const x of [10, 20]) d.r(x, 24, 2, 4, C.steelDark);
    d.r(6, 0, 20, 12, L.base); d.r(6, 0, 1, 12, L.line); d.r(25, 0, 1, 12, L.line); d.r(6, 11, 20, 1, L.line); // seat
    d.r(7, 0, 1, 11, L.light); d.r(24, 0, 1, 11, L.dark);
    for (const x of [2, 25]) { // arms
      d.r(x, 0, 5, 11, L.dark); d.r(x, 0, 1, 11, L.line); d.r(x + 4, 0, 1, 11, L.line); d.r(x, 10, 5, 1, L.line);
    }
    panel(d, 8, 12, 16, 12, L.light, { outline: L.line, light: L.top }); // leg rest
    d.r(9, 17, 14, 1, L.dark, 0.6);
  }),
  'photic-lamp': hd((d) => {
    poleStand(d, 14);
    d.r(12, 15, 8, 2, C.steelDark); // bracket
    d.ellipse(16, 8.5, 10, 8, '#3b4350'); // lamp housing
    d.ellipse(16, 8.5, 9, 7, '#5d6773');
    d.ellipse(16, 8.5, 7, 5.4, '#c7d6dd'); // strobe face
    d.ellipse(15.5, 8, 6.4, 4.8, '#eef4fb');
    for (let y = 5; y <= 12; y += 3) for (let x = 11; x <= 21; x += 3) d.p(x, y, '#c7d6dd');
    d.r(11, 5, 3, 1, '#ffffff');
  }),
  'swallow-tray': hd((d) => {
    softShadow(d, 18, 29, 13, 2.5);
    d.r(6, 14, 2, 12, C.steelDark); d.r(6, 14, 1, 12, C.steel); // overbed table stand
    d.r(5, 25, 20, 2, C.steelDark); d.r(5, 25, 20, 1, C.steel);
    for (const x of [5, 22]) d.r(x, 27, 3, 2, C.ink);
    panel(d, 2, 6, 28, 9, '#e0d6c2', { outline: '#9c8f76', light: '#efe8da', dark: '#c8bba2' });
    d.r(2, 14, 28, 2, '#b8ab92');
    panel(d, 4, 4, 13, 9, '#7aa6c8', { outline: '#4f7ea3', light: '#a9c8e0' }); // tray
    // cup of thickened drink with a straw
    line(d, 9, 4, 12, 0, C.red);
    panel(d, 6, 2, 6, 8, '#ffffff', { outline: '#9aa5b1' });
    d.r(7, 3, 4, 3, '#e9d9a0');
    // bowl and spoon
    d.ellipse(22, 9.5, 4.5, 3, '#9aa5b1');
    d.ellipse(22, 9.2, 4, 2.5, '#ffffff');
    d.ellipse(22, 9.5, 2.6, 1.5, '#efe0a8');
    d.r(27, 7, 1, 6, C.steelDark); d.ellipse(27.5, 6.5, 1.2, 1.6, C.steelLight);
  }),
  'reflex-tray': hd((d) => {
    softShadow(d, 18, 29, 12, 2.5);
    for (const x of [7, 23]) d.r(x, 19, 2, 7, C.steelDark);
    d.r(7, 24, 18, 1, C.steelDark);
    for (const x of [6, 22]) d.r(x, 26, 3, 2, C.ink);
    panel(d, 4, 9, 24, 11, C.steel, { outline: C.steelDark, light: C.steelLight });
    d.r(5, 18, 22, 1, '#0b0f1e', 0.1);
    // reflex hammer
    d.r(6, 13, 11, 2, '#7d8794'); d.r(6, 13, 11, 1, C.steelLight);
    d.r(16, 10, 4, 7, '#d96a5a'); d.r(16, 10, 4, 1, '#f09a8a'); d.r(19, 11, 1, 6, '#b5503f');
    // tuning fork
    for (const x of [22, 25]) { d.r(x, 10, 1, 5, C.steelDark); d.p(x, 10, C.steelLight); }
    d.r(22, 15, 4, 1, C.steelDark); d.r(23, 16, 2, 3, C.steelDark);
    // penlight
    d.r(7, 16, 8, 2, C.ink); d.r(15, 16, 2, 2, C.yellow); d.r(9, 16, 2, 1, C.steel);
  }),
  'telestroke-cart': hd((d) => {
    softShadow(d, 17, 29, 10, 2.5);
    d.r(14, 16, 4, 11, C.steelDark); d.r(14, 16, 1, 11, C.steel); // pole
    d.r(8, 26, 16, 2, C.steelDark); d.r(8, 26, 16, 1, C.steel);
    for (const x of [7, 15, 22]) d.r(x, 28, 3, 2, C.ink);
    panel(d, 10, 19, 12, 5, N.dark, { outline: N.deep, light: N.light }); // base drawer
    d.r(14, 21, 4, 1, N.pale);
    panel(d, 3, 2, 26, 16, N.deep, { outline: '#14284a', light: N.dark }); // video screen
    vgrad(d, 5, 4, 22, 12, '#4673a8', '#2c4f7c');
    const v = clip(d, 5, 4, 26, 15);
    v.ellipse(15, 10, 3, 3.2, '#7d9fca'); // the doctor on the call
    v.ellipse(15, 16, 6, 3, '#7d9fca');
    d.r(21, 11, 5, 4, '#5a7fae'); d.r(22, 12, 3, 2, '#3e6696'); // self view
    d.r(14, 0, 4, 2, C.ink); d.p(15, 1, '#5d6773'); d.p(17, 0, '#44d17a'); // camera
  }),
  'bars-l': hd((d) => bars(d, 0)),
  'bars-m': hd((d) => bars(d, 1)),
  'bars-r': hd((d) => bars(d, 2)),
  walker: hd((d) => {
    softShadow(d, 17, 29, 12, 2.5);
    for (const x of [4, 22]) { d.r(x, 2, 6, 4, C.ink); d.r(x + 2, 3, 2, 2, '#5d6773'); } // front wheels
    d.r(6, 4, 2, 22, C.steel); d.r(6, 4, 1, 22, C.steelLight); // side frames
    d.r(24, 4, 2, 22, C.steel); d.r(25, 4, 1, 22, C.steelDark);
    d.r(6, 4, 20, 2, C.steelLight); d.r(6, 5, 20, 1, C.steel); // front bar
    d.r(8, 12, 16, 2, C.steel, 0.9); d.r(8, 13, 16, 1, C.steelDark, 0.7); // cross brace
    for (const x of [4, 22]) panel(d, x, 19, 6, 6, '#4a5466', { outline: '#2e3642', light: '#6b7682' }); // hand grips
    for (const x of [6, 24]) d.r(x, 26, 2, 3, '#c7ced6'); // glide caps
  }),
  'steps-l': hd((d) => steps(d, false)),
  'steps-r': hd((d) => steps(d, true)),
  'therapy-ball': hd((d) => {
    softShadow(d, 18, 28, 12, 3);
    ball(d, 16, 16, 12, 12, '#55a886', '#2c6b52');
    d.ellipse(20, 21, 6, 3, '#2c6b52', 0.35);
    d.ellipse(11, 11, 4, 3, '#9fd7bf');
    d.r(9, 9, 3, 1, '#e0f4ea');
  }),
  plinth: hd((d) => {
    softShadow(d, 18, 29, 16, 2.5);
    for (const x of [4, 25]) d.r(x, 26, 3, 4, C.woodDeep);
    d.r(2, 22, 28, 5, C.woodLight); d.r(2, 22, 28, 1, '#dcc09a'); d.r(2, 26, 28, 1, C.woodDark); // wooden frame
    panel(d, 2, 2, 28, 21, N.blue, { outline: N.deep, light: N.light, dark: N.dark }); // padded top
    d.r(4, 4, 8, 17, '#4e7cc0'); d.r(12, 4, 1, 17, N.dark); // head section
    d.r(18, 10, 9, 6, '#0b0f1e', 0.12);
    panel(d, 17, 9, 9, 6, '#ffffff', { outline: '#b8c3ce', dark: '#e2e8ee' }); // folded towel
    d.r(18, 12, 7, 1, '#d5dbe2');
  }),
  ...pictureArtHD('scan-wall', 4, 2, scanWall, wallBehind),
  ...pictureArtHD('eeg-wall', 3, 2, eegWall, wallBehind),
};

/** The plain wall face behind a wall picture: upper face on the top row, this floor's lower face below. */
function wallBehind(d, c, r) {
  if (r === 0) faceUpperHD(d);
  else neuroLower(d);
}

/** A dark screen with a bezel (picture px). */
function screen(P, x, y, w, h) {
  P.r(x + 2, y + 2, w, h, '#000000', 0.2);
  P.r(x, y, w, h, '#20252e');
  P.r(x + 1, y, w - 2, 1, '#3a4350');
  P.r(x + 2, y + 2, w - 4, h - 4, '#0b0f14');
  P.r(x + w - 4, y + h - 1, 2, 1, '#44d17a');
}

/**
 * The reading room's scan wall (128x64 px): four screens of brain images. Axial CT, axial MRI, a
 * sagittal MRI (side view) and a second CT, with a keyboard shelf below.
 */
function scanWall(P) {
  const xs = [4, 34, 64, 94];
  for (const x of xs) screen(P, x, 4, 30, 34);
  const cx = (i) => xs[i] + 15;
  const cy = 19;
  // 1: CT, axial: bright skull, grey brain, dark fluid spaces
  P.ellipse(cx(0), cy, 10.5, 12, '#e8e8e8'); P.ellipse(cx(0), cy, 9, 10.5, '#80868e');
  P.ellipse(cx(0), cy, 6, 7.5, '#8c929a');
  P.r(cx(0) - 1, cy - 9, 1, 18, '#747a82');
  ventricles(P, cx(0), cy, '#2a2f36');
  P.r(cx(0) - 1, cy + 6, 1, 2, '#2a2f36');
  for (const [dx, dy] of [[-7, -6], [5, -8], [-8, 3], [7, 4], [-3, 9], [3, -10], [8, -2]]) P.r(cx(0) + dx, cy + dy, 2, 1, '#6f757d'); // folds
  // 2: MRI, axial: dark skull, brighter brain, bright fluid in the middle and around the folds
  P.ellipse(cx(1), cy, 10.5, 12, '#4a4f57'); P.ellipse(cx(1), cy, 9, 10.5, '#a8aeb6');
  for (const [dx, dy] of [[-6, -6], [4, -8], [-6, 4], [6, 2], [0, 8], [-3, -9], [7, -3], [-7, -1]]) P.r(cx(1) + dx, cy + dy, 2, 1, '#d6dce4');
  P.r(cx(1) - 1, cy - 9, 1, 18, '#8a9098');
  ventricles(P, cx(1), cy, '#eef3f8');
  // 3: MRI, side view: brain, cerebellum at the back, brainstem
  P.ellipse(cx(2) - 1, cy - 2, 12, 9.5, '#7a8088');
  P.ellipse(cx(2) - 1, cy - 2, 11, 8.5, '#9aa0a8'); P.ellipse(cx(2) - 1, cy - 2, 9, 6.5, '#b8bec6');
  for (const [dx, dy] of [[-7, -4], [-3, -7], [2, -7], [6, -4], [-8, 1]]) P.r(cx(2) + dx, cy + dy, 2, 1, '#8a9098');
  P.r(cx(2) - 7, cy - 1, 11, 2, '#d0d6de'); // corpus callosum
  P.ellipse(cx(2) + 6, cy + 8, 5, 4, '#8a9098'); // cerebellum
  for (const dy of [-2, 0, 2]) P.r(cx(2) + 3, cy + 8 + dy, 6, 1, '#737981');
  P.r(cx(2), cy + 5, 4, 10, '#8a9098'); P.r(cx(2), cy + 5, 1, 10, '#a3a9b1'); // brainstem
  // 4: CT again, a lower slice
  P.ellipse(cx(3), cy, 10.5, 11, '#e8e8e8'); P.ellipse(cx(3), cy, 9, 9.5, '#80868e');
  P.ellipse(cx(3), cy + 2, 3, 4, '#2a2f36');
  P.r(cx(3) - 8, cy - 2, 3, 3, '#6f757d'); P.r(cx(3) + 6, cy - 2, 3, 3, '#6f757d');
  // labels under each image, a long shelf with keyboards
  for (const x of xs) { P.r(x + 4, 32, 12, 2, '#7cc4ff'); P.r(x + 18, 32, 6, 2, '#5d6773'); }
  P.r(2, 42, 124, 6, C.woodLight); P.r(2, 42, 124, 1, '#e8d2ae'); P.r(2, 47, 124, 2, C.woodDark);
  P.r(3, 49, 124, 1, '#000000', 0.15);
  for (const x of [10, 116]) P.r(x, 49, 3, 4, C.steelDark);
  for (const x of [12, 72]) {
    P.r(x, 42, 20, 4, '#3b4455'); P.r(x + 1, 42, 18, 1, '#5d6773');
    for (let k = x + 2; k < x + 18; k += 2) P.p(k, 44, '#7d8794');
  }
  P.r(56, 42, 5, 4, '#e8e8e8'); P.r(56, 42, 5, 1, '#ffffff');
}

/** The lateral ventricles on an axial slice: two curved spaces either side of the midline (at cx - 1). */
function ventricles(P, cx, cy, col) {
  for (let dy = -5; dy <= 5; dy++) {
    const off = 1 + Math.round(Math.abs(dy) * 0.45);
    const w = Math.abs(dy) === 5 ? 1 : 2;
    P.r(cx - 1 - off - w, cy + dy, w, 1, col);
    P.r(cx + off, cy + dy, w, 1, col);
  }
}

/** The EEG lab's wall screen (96x64 px): eight brain-wave traces on a wide monitor. */
function eegWall(P) {
  screen(P, 4, 4, 88, 40);
  for (let x = 16; x < 88; x += 12) P.r(x, 6, 1, 36, '#1a2430'); // grid
  const cols = ['#44d17a', '#44d17a', '#f2c94c', '#f2c94c', '#7cc4ff', '#7cc4ff', '#e07aa0', '#e07aa0'];
  for (let k = 0; k < 8; k++) {
    const y0 = 9 + k * 4.4;
    P.r(7, Math.round(y0), 4, 1, '#5d6773');
    for (let x = 12; x < 88; x++) {
      const amp = 0.8 + (x > 64 && k >= 2 && k <= 5 ? 0.9 : 0);
      P.p(x, Math.round(y0 + Math.sin(x * (0.45 + k * 0.09) + k) * amp), cols[k]);
    }
  }
  P.r(60, 6, 1, 36, '#e85d5d', 0.8); // time marker
  P.r(4, 46, 88, 3, '#3b4455'); P.r(4, 46, 88, 1, '#5d6773'); P.r(44, 44, 8, 4, '#3b4455'); // wall mount
}

// ---------------------------------------------------------------------------------------------
// Map
// ---------------------------------------------------------------------------------------------
const f = createFloor({ id: 'neuro', W: 58, H: 26, tiles: TILES, art: ART });
const { F, deco, prop } = f;
f.solid();

const reading = { x0: 1, x1: 10, door: 8 };
const stroke = { x0: 12, x1: 33, doors: [16, 29] };
const eeg = { x0: 35, x1: 42, door: 38 };
const rehab = { x0: 44, x1: 56 };
const station = { x0: 1, x1: 9 };
// single rooms, mirrored in pairs: even rooms have the bed on the left and the door on the right
const rooms = [0, 1, 2, 3, 4, 5].map((i) => {
  const x0 = 11 + i * 7;
  const m = i % 2 === 1;
  const X = (k) => (m ? x0 + 5 - k : x0 + k);
  return { i, x0, x1: x0 + 5, X, door: X(4), bed: 5 + i, room: i + 1 };
});
const supply = { x0: 53, x1: 56, door: 55 };

const roomFloor = F('neuro-room-floor');
const hall = F('neuro-hall');
const lower = F('neuro-face-lower');

f.room({ ...reading, y0: 1, y1: 8, floor: F('reading-carpet'), lower });
f.room({ ...stroke, y0: 1, y1: 8, floor: roomFloor, lower });
f.room({ ...eeg, y0: 1, y1: 8, floor: roomFloor, lower });
for (const r of rooms) f.room({ ...r, y0: 18, y1: 24, floor: roomFloor, lower });
f.room({ ...supply, y0: 18, y1: 24, floor: 'supply-floor', lower });

// hallway with its blue-wainscot north wall and the blue way-finding stripe
f.faces(1, f.W - 2, 10, 'face-upper', F('neuro-face-lower-rail'));
for (let x = 1; x <= f.W - 2; x++) {
  f.open(x, 12, x, 16, hall);
  if (x >= reading.door) f.put('floor', x, 14, F('neuro-hall-stripe'));
}

// rehab gym: open alcove off the east end of the hallway
f.faces(rehab.x0, rehab.x1, 1, 'face-upper', lower);
f.open(rehab.x0, 3, rehab.x1, 11, F('rehab-floor'));
f.fill('floor', 44, 6, 46, 8, F('rehab-mat'));
// nurses' station: open alcove south of the hallway
f.open(station.x0, 17, station.x1, 24, hall);

f.door(reading.door, 9, hall);
for (const x of stroke.doors) f.door(x, 9, hall);
f.door(eeg.door, 9, hall);
for (const r of rooms) f.door(r.door, 17, roomFloor);
f.door(supply.door, 17, 'supply-floor');

f.elevator(2, 10);

// ---- Wall decorations ---------------------------------------------------------------------
// reading room: film lightbox, clock
picture(f, 'scan-wall', 4, 2, 3, 1); // the scan wall (x 3-6)
deco(8, 1, 'face-board');
deco(10, 1, 'face-clock');
// stroke unit: monitor + gas + bed alarm at every bay, windows, the stroke alert light, neuro board
for (const [bx, side] of [[14, -1], [19, -1], [26, 1], [31, 1]]) {
  deco(bx, 1, 'face-monitor'); deco(bx, 2, 'face-gas');
  deco(bx + side, 2, F('face-bed-alarm'));
}
for (const x of [16, 29]) { deco(x, 1, 'window-upper'); deco(x, 2, 'window-lower'); }
deco(21, 1, 'face-clock');
deco(22, 1, F('neuro-board-l')); deco(23, 1, F('neuro-board-r'));
deco(24, 1, F('stroke-light'));
deco(12, 1, 'face-sanitizer'); deco(33, 1, 'face-sanitizer');
// EEG lab
deco(36, 1, F('face-eeg-screen'));
deco(38, 1, 'face-board');
picture(f, 'eeg-wall', 3, 2, 39, 1); // the EEG wall screen (x 39-41)
deco(42, 1, 'face-sanitizer');
// rehab gym: wall mirror behind the parallel bars
deco(45, 1, 'face-clock');
for (let x = 47; x <= 52; x++) { deco(x, 1, F('rehab-mirror')); deco(x, 2, F('rehab-mirror-lower')); }
deco(53, 1, 'face-board');
deco(55, 1, 'window-upper'); deco(55, 2, 'window-lower');
// single rooms
for (const r of rooms) {
  const { X } = r;
  deco(X(1), 18, 'face-monitor'); deco(X(1), 19, 'face-gas');
  deco(X(2), 19, F('face-bed-alarm'));
  deco(X(3), 18, 'face-picture');
  deco(X(5), 18, 'face-sanitizer');
}
deco(supply.x0, 18, 'face-board');
// hallway wall
deco(5, 10, F('neuro-board-l')); deco(6, 10, F('neuro-board-r'));
deco(reading.door - 1, 10, 'face-sign'); deco(reading.door + 1, 10, 'face-sanitizer');
deco(12, 10, 'face-picture');
for (const x of stroke.doors) { deco(x - 1, 10, 'face-sign'); deco(x + 1, 10, 'face-sanitizer'); }
deco(22, 10, F('stroke-light'));
deco(24, 10, 'face-clock');
deco(eeg.door - 1, 10, 'face-sign'); deco(eeg.door + 1, 10, 'face-sanitizer');
deco(33, 10, 'face-picture');
deco(41, 10, 'face-arrow');

// ---- Furniture ----------------------------------------------------------------------------
// reading room (dim, carpeted): scan desks along the wall either side of the lightbox, where the
// attending stands; a row of seats for teaching at the back
prop(1, 2, 'shelf-upper'); prop(1, 3, 'shelf-lower');
prop(2, 3, F('scan-desk')); prop(3, 3, F('scan-desk'));
prop(7, 3, F('scan-desk')); prop(8, 3, 'desk-papers'); prop(9, 3, 'desk-monitor');
prop(3, 4, 'office-chair'); prop(7, 4, 'office-chair'); prop(9, 4, 'office-chair');
prop(10, 3, 'coffee');
for (const x of [3, 4, 6, 7]) prop(x, 7, 'visitor-chair');
prop(10, 8, 'printer');
prop(1, 8, 'plant');

// stroke unit: four bays [iv, monitor, BED, table] with curtains, central monitoring desk
const bay = (bx, mirror, bed) => {
  const s = mirror ? 1 : -1; // side the monitor stands on
  prop(bx + 2 * s, 3, 'iv-pole');
  prop(bx + s, 3, F('tele-monitor'));
  prop(bx - s, 3, 'bedside-table');
  f.bed(bx, 3, { bed, place: `Bay ${bed}`, head: F('stroke-bed-head'), foot: F('stroke-bed-foot') });
};
bay(14, false, 1); bay(19, false, 2); bay(26, true, 3); bay(31, true, 4);
for (const x of [16, 29]) { prop(x, 3, 'curtain'); prop(x, 4, 'curtain'); }
prop(15, 4, F('swallow-tray'));
prop(20, 4, F('reflex-tray'));
prop(25, 4, F('swallow-tray'));
prop(22, 3, 'sink');
prop(22, 5, F('tele-desk')); prop(23, 5, F('tele-desk'));
prop(22, 6, 'office-chair'); prop(23, 6, 'office-chair');
for (const x of [13, 18, 27, 32]) prop(x, 6, 'visitor-chair');
prop(12, 8, F('telestroke-cart'));
prop(20, 8, 'wheelchair');
prop(25, 8, 'wow');
prop(33, 8, 'crash-cart');

// EEG lab: recliner with the EEG cart and photic lamp beside it, a review desk
prop(36, 3, F('eeg-cart'));
prop(37, 3, F('eeg-recliner-head')); prop(37, 4, F('eeg-recliner-foot'));
prop(38, 3, F('photic-lamp'));
prop(41, 3, 'desk-monitor'); prop(41, 4, 'office-chair');
prop(42, 3, 'sink');
prop(35, 6, F('reflex-tray'));
prop(39, 6, 'visitor-chair');
prop(35, 8, 'plant');
prop(42, 8, 'bins');

// rehab gym
prop(44, 3, 'plant');
prop(45, 3, F('plinth')); prop(46, 3, F('plinth'));
prop(48, 4, F('bars-l')); prop(49, 4, F('bars-m')); prop(50, 4, F('bars-m')); prop(51, 4, F('bars-r'));
prop(53, 3, F('steps-l')); prop(54, 3, F('steps-r'));
prop(45, 7, F('therapy-ball'));
prop(49, 7, F('walker')); prop(51, 7, F('walker'));
prop(56, 3, 'plant');
prop(56, 6, 'wheelchair'); prop(56, 9, 'linen-cart');

// single rooms: [iv, BED, monitor, table, door, sink], swallow tray at the bed, chair at the back
const extras = ['plant', F('walker'), 'wheelchair', F('reflex-tray'), 'plant', F('walker')];
for (const r of rooms) {
  const { X } = r;
  prop(X(0), 20, 'iv-pole');
  prop(X(2), 20, F('tele-monitor'));
  prop(X(3), 20, 'bedside-table');
  prop(X(5), 20, 'sink');
  prop(X(0), 21, F('swallow-tray'));
  prop(X(3), 24, 'visitor-chair');
  prop(X(5), 24, extras[r.i]);
  f.bed(X(1), 20, { bed: r.bed, place: `Room ${r.room}` });
}

// supply room
for (const x of [53, 54]) { prop(x, 19, 'supply-upper'); prop(x, 20, 'supply-lower'); }
prop(56, 20, 'linen-cart');
prop(56, 23, 'med-cart');
prop(53, 24, F('swallow-tray'));

// nurses' station (south alcove): counter facing the hallway with telemetry screens, shelves behind
prop(2, 18, 'counter-side'); prop(8, 18, 'counter-side');
for (const [x, t] of [[3, 'counter-computer'], [4, F('tele-desk')], [5, 'counter'], [6, F('tele-desk')], [7, 'counter-computer']]) prop(x, 18, t);
prop(4, 19, 'office-chair'); prop(6, 19, 'office-chair');
prop(1, 23, 'shelf-upper'); prop(1, 24, 'shelf-lower');
prop(2, 24, 'printer'); prop(4, 24, 'med-cart'); prop(5, 24, 'crash-cart');
prop(7, 24, F('telestroke-cart'));
prop(9, 24, 'plant'); prop(9, 20, 'wow');

// hallway
for (const [x, y, name] of [
  [11, 12, 'plant'], [13, 12, 'waiting-chairs'], [14, 12, 'waiting-chairs'], [20, 16, 'wheelchair'], [26, 12, F('telestroke-cart')], [34, 12, 'plant'],
  [37, 16, 'linen-cart'], [45, 16, F('walker')], [52, 16, 'plant'],
]) prop(x, y, name);

// ---- Light, spawns, labels ----------------------------------------------------------------
f.autoShade();
f.lights(13, 4, f.W - 2);

f.start(5, 6, 'up');
f.attending(5, 4, 'down');

f.label('Elevator', 3, 9, 3.5);
f.label('Reading Room', 7.5, 9, 5);
f.label('Stroke Unit', (stroke.x0 + stroke.x1 + 1) / 2, 9, 6);
f.label('EEG Lab', 40.5, 9, 4);
f.label('Rehab Gym', (rehab.x0 + rehab.x1 + 1) / 2, 0, 6);
for (const r of rooms) f.label(`Room ${r.room}`, r.x0 + 3, 17, 4);
f.label('Supply', (supply.x0 + supply.x1 + 1) / 2, 17, 3.5);
f.label("Nurses' Station", (station.x0 + station.x1 + 1) / 2, 25, 8);

// ---- People who work here and things to look at (content/dialogue/neuro-world.json) ------------
f.person(3, 19, 'charge-nurse', { facing: 'up', counter: true });
f.person(22, 7, 'stroke-nurse', { facing: 'right', walk: [6, 0] });
f.person(38, 5, 'eeg-tech', { facing: 'left' });
f.person(50, 8, 'physio', { facing: 'down', wander: 2 });
f.person(47, 13, 'rehab-patient', { facing: 'right', walk: [6, 0] });
f.person(20, 14, 'resident', { facing: 'right', walk: [16, 0] });
f.person(8, 6, 'student', { facing: 'up' });
f.look(36, 3, 'eeg-machine');
f.look(22, 2, 'stroke-board', { w: 2 });
f.person(6, 3, 'neuroradiologist', { facing: 'up' });
f.look(3, 2, 'scan-wall', { w: 4 });
f.look(39, 2, 'eeg-wall', { w: 3 });

f.write();
