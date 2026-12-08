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
import { C, cartBody, deskTop, faceLower, faceUpper, plate, rand } from '../lib/pixels.mjs';
import { picture, pictureArt, pictureTiles } from '../lib/pictures.mjs';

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

// neuro blues
const N = { blue: '#3f6fb5', light: '#6f98d0', pale: '#b4c8e6', dark: '#2c5088', deep: '#1f3a66' };

/** Speckled vinyl. */
function vinyl(d, base, light, dark, seed, n = 14) {
  d.r(0, 0, 16, 16, base);
  const rnd = rand(seed);
  for (let i = 0; i < n; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), rnd() < 0.5 ? light : dark);
}

/** Blue-grey 16px hallway tiles: light top-left edge, darker grout bottom-right. */
function neuroHall(d) {
  vinyl(d, '#d0d8e3', '#e0e6ee', '#bcc6d4', 61, 10);
  d.r(0, 0, 16, 1, '#e4e9f0', 0.8); d.r(0, 0, 1, 16, '#e4e9f0', 0.8);
  d.r(0, 15, 16, 1, '#b3bfcf'); d.r(15, 0, 1, 16, '#b3bfcf');
}

/** Lower wall face with a cool blue wainscot (Neurology's wall colour). */
function neuroLower(d) {
  faceLower(d);
  d.r(0, 5, 16, 6, N.pale);
  d.r(0, 5, 16, 1, '#cddbef');
  d.r(0, 8, 16, 1, '#9fb7dc'); // pin stripe
  d.r(0, 10, 16, 1, '#93acd3');
}

/**
 * Small brain-scan picture (abstract, no text): a grey film with a top-down brain, split by a dark
 * midline into two halves, with a pale skull rim. kind 0 = plain, 1 = with a bright spot on one side.
 */
function scanFilm(d, x, y, kind) {
  d.r(x, y, 9, 9, '#2b3341');
  d.ellipse(x + 4.5, y + 4.5, 3.6, 4.2, '#aeb8c6'); // brain
  d.ellipse(x + 4.5, y + 4.5, 2.6, 3.2, '#c3ccd8');
  d.r(x + 4, y + 1, 1, 7, '#4f5a6b'); // midline between the two halves
  d.p(x + 3, y + 4, '#5d6879'); d.p(x + 5, y + 4, '#5d6879'); // ventricles
  for (const [dx, dy] of [[2, 2], [6, 3], [2, 6], [6, 6]]) d.p(x + dx, y + dy, '#97a2b2'); // folds
  if (kind === 1) { d.p(x + 2, y + 4, '#f4f7fb'); d.p(x + 2, y + 5, '#f4f7fb'); d.p(x + 1, y + 5, '#e3e9f0'); } // bright patch
  if (kind === 2) { d.p(x + 6, y + 2, '#6f7a8b'); d.p(x + 6, y + 3, '#6f7a8b'); d.p(x + 7, y + 3, '#6f7a8b'); } // dark wedge
}

/** Backlit film viewer across 3 tiles (part 0, 1, 2). */
function lightbox(d, part) {
  faceUpper(d);
  const x0 = part === 0 ? 2 : 0;
  const x1 = part === 2 ? 14 : 16;
  d.r(x0 + 1, 4, x1 - x0, 11, '#000000', 0.18);
  d.r(x0, 3, x1 - x0, 11, C.steelDark);
  d.r(x0, 3, x1 - x0, 1, C.steel);
  d.r(x0, 4, x1 - x0, 9, '#e9f1fb'); // glowing panel
  d.r(x0, 4, x1 - x0, 2, '#ffffff', 0.5);
  if (part === 0) d.r(2, 3, 1, 11, C.steel);
  if (part === 2) d.r(13, 3, 1, 11, C.steelDark);
  // four films across the whole viewer (x in pixels from the left edge of the first tile; drawing
  // outside this tile is clipped, so each tile shows its share)
  [[4, 0], [15, 1], [26, 0], [36, 2]].forEach(([gx, kind]) => scanFilm(d, gx - part * 16, 4, kind));
  d.r(x0, 13, x1 - x0, 1, C.steelDark);
}

/** Neuro-check board (pupils, strength, level of alertness) across 2 tiles. */
function neuroBoard(d, right) {
  faceUpper(d);
  const x0 = right ? 0 : 2;
  const x1 = right ? 14 : 16;
  d.r(x0 + 1, 4, x1 - x0, 10, '#000000', 0.15);
  d.r(x0, 3, x1 - x0, 10, C.white);
  d.r(x0, 3, x1 - x0, 2, N.blue); d.r(x0, 3, x1 - x0, 1, N.light);
  d.r(x0, 12, x1 - x0, 1, C.steelDark);
  d.r(right ? 13 : 2, 3, 1, 10, C.steelDark);
  for (let row = 0; row < 3; row++) {
    const y = 6 + row * 2;
    d.r(x0, y + 1, x1 - x0, 1, '#d5dbe2');
    if (!right) {
      d.ellipse(4.5, y + 0.5, 1, 1, C.ink); d.ellipse(7.5, y + 0.5, 1, 1, C.ink); // pupils
      d.r(10, y, [5, 3, 4][row], 1, N.dark);
    } else {
      const marks = [[C.greenLight, C.greenLight, C.yellow], [C.greenLight, C.red, C.greenLight], [C.yellow, C.greenLight, C.greenLight]][row];
      marks.forEach((m, k) => d.r(1 + k * 4, y, 2, 1, m));
    }
  }
  d.r(x0, 13, x1 - x0, 1, C.steel);
  if (right) { d.r(4, 13, 3, 1, N.blue); d.r(8, 13, 2, 1, C.red); }
}

/** Multi-channel brain-wave traces on a dark screen. */
function eegTraces(d, x, y, w, rows, seed) {
  const colors = ['#7cc4ff', '#44d17a', C.yellow, '#f0a0a0', '#b9a3e3'];
  const rnd = rand(seed);
  for (let r = 0; r < rows; r++) {
    let yy = y + r * 2;
    for (let i = 0; i < w; i++) {
      const off = rnd() < 0.35 ? (rnd() < 0.5 ? -1 : 0) : 0;
      d.p(x + i, yy + off, colors[r % colors.length]);
    }
  }
}

/** Parallel bars (part 0 = left end, 1 = middle, 2 = right end). */
function bars(d, part) {
  const x0 = part === 0 ? 1 : 0;
  const x1 = part === 2 ? 15 : 16;
  d.r(x0 + 1, 6, x1 - x0, 9, '#000000', 0.12); // platform shadow
  d.r(x0, 5, x1 - x0, 9, '#d3bc94'); // low wooden platform
  d.r(x0, 5, x1 - x0, 1, '#e6d3ae');
  d.r(x0, 12, x1 - x0, 2, C.woodDark); d.r(x0, 12, x1 - x0, 1, '#b39468'); // its front edge
  if (part === 0) d.r(1, 5, 1, 9, '#e6d3ae');
  if (part === 2) d.r(14, 5, 1, 9, C.woodDark);
  // two waist-high rails, drawn higher up than the platform (3/4 view), shadows falling on it
  const rx0 = part === 0 ? 3 : 0;
  const rx1 = part === 2 ? 13 : 16;
  for (const y of [1, 7]) {
    d.r(rx0 + 1, y + 4, rx1 - rx0, 1, '#000000', 0.18);
    d.r(rx0, y, rx1 - rx0, 2, C.steel);
    d.r(rx0, y, rx1 - rx0, 1, C.steelLight);
    d.r(rx0, y + 1, rx1 - rx0, 1, C.steelDark, 0.6);
  }
  const posts = part === 0 ? [3] : part === 2 ? [12] : [];
  for (const x of posts) for (const y of [1, 7]) { d.r(x, y, 1, 5, C.steelDark); d.p(x, y, C.steelLight); }
}

/** Practice steps: two tiles, steps rise towards the middle (higher steps drawn higher up), handrail. */
function steps(d, right) {
  d.shadow(8.5, 14.5, 8, 1.2);
  for (let k = 0; k < 4; k++) {
    const x = right ? 12 - k * 4 : k * 4;
    const top = 10 - k * 2;
    d.r(x, top, 4, 14 - top, '#b39468'); // side of the block
    d.r(x, top, 4, 2, '#e6d3ae'); // tread
    d.r(x, top, 4, 1, '#f1e3c4');
    d.r(x, 13, 4, 1, C.woodDark);
    d.r(right ? x : x + 3, top, 1, 14 - top, '#000000', 0.12);
  }
  // handrail along the far side
  d.r(0, 1, 16, 2, C.steel); d.r(0, 1, 16, 1, C.steelLight);
  for (const x of right ? [4, 12] : [3, 11]) { d.r(x, 3, 1, 3 + (right ? (x === 4 ? 0 : 3) : (x === 3 ? 3 : 0)), C.steelDark); }
}

const ART = {
  // ---- floors ----
  'neuro-hall': (d) => neuroHall(d),
  'neuro-hall-stripe': (d) => {
    neuroHall(d);
    d.r(0, 6, 16, 4, N.light);
    d.r(0, 6, 16, 1, '#93b3e0');
    d.r(0, 9, 16, 1, N.blue);
  },
  'neuro-room-floor': (d) => {
    vinyl(d, '#e1e6ed', '#eef1f5', '#cbd3de', 63);
    d.r(0, 15, 16, 1, '#cbd3de', 0.7); d.r(15, 0, 1, 16, '#cbd3de', 0.7);
  },
  'reading-carpet': (d) => {
    d.r(0, 0, 16, 16, '#3c4a66');
    const rnd = rand(65);
    for (let i = 0; i < 40; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), rnd() < 0.5 ? '#35425c' : '#465573');
    d.r(0, 15, 16, 1, '#35425c', 0.6);
  },
  'rehab-floor': (d) => {
    // light maple sports floor, vertical boards
    d.r(0, 0, 16, 16, '#e0c9a0');
    for (const x of [0, 4, 8, 12]) {
      d.r(x, 0, 1, 16, '#ecdab8');
      d.r(x + 3, 0, 1, 16, '#c8ae84');
    }
    for (const [x, y] of [[1, 5], [5, 11], [9, 2], [13, 9]]) d.r(x, y, 3, 1, '#c8ae84');
    const rnd = rand(67);
    for (let i = 0; i < 5; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), '#d4bb90');
  },
  'rehab-mat': (d) => {
    d.r(0, 0, 16, 16, '#5f86c4');
    d.r(0, 0, 16, 1, '#7fa2d6'); d.r(0, 0, 1, 16, '#7fa2d6');
    d.r(0, 15, 16, 1, N.dark); d.r(15, 0, 1, 16, N.dark);
    d.r(7, 0, 1, 16, '#4f76b3', 0.6); // seam between foam pieces
    const rnd = rand(69);
    for (let i = 0; i < 8; i++) d.p(1 + Math.floor(rnd() * 14), 1 + Math.floor(rnd() * 14), '#6a90cb');
  },

  // ---- wall faces ----
  'neuro-face-lower': (d) => neuroLower(d),
  'neuro-face-lower-rail': (d) => {
    neuroLower(d);
    d.r(0, 5, 16, 1, '#000000', 0.12);
    d.r(0, 3, 16, 2, C.steel); d.r(0, 3, 16, 1, C.steelLight);
    for (const x of [3, 12]) d.r(x, 5, 1, 2, C.steelDark);
  },
  'lightbox-l': (d) => lightbox(d, 0),
  'lightbox-m': (d) => lightbox(d, 1),
  'lightbox-r': (d) => lightbox(d, 2),
  'neuro-board-l': (d) => neuroBoard(d, false),
  'neuro-board-r': (d) => neuroBoard(d, true),
  'stroke-light': (d) => {
    faceUpper(d);
    d.ellipse(8, 8, 7, 6, C.red, 0.1); // glow on the wall
    d.ellipse(8, 8, 5.5, 4.5, C.red, 0.12);
    plate(d, 4, 10, 8, 3, C.steel, C.steelDark); // base
    d.ellipse(8, 9, 3.5, 3.5, C.redDark); // dome
    d.ellipse(8, 9, 3, 3, C.red);
    d.ellipse(7, 8, 1.4, 1.4, '#f39a9a');
    d.p(6, 7, '#ffe0e0');
    d.r(4, 12, 8, 1, C.steelDark);
  },
  'face-bed-alarm': (d) => {
    neuroLower(d);
    plate(d, 4, 1, 8, 7, C.offWhite, C.steelDark); // call / bed-exit alarm panel
    d.r(5, 2, 6, 1, C.white);
    d.ellipse(7, 4.5, 1.4, 1.4, '#e8963a'); d.p(6, 4, '#ffd29a'); // call button
    d.p(10, 3, C.red); d.p(10, 5, '#44d17a'); // status lights
    d.r(9, 8, 1, 4, '#5d6773'); d.r(10, 11, 2, 1, '#5d6773'); // cord
  },
  'face-eeg-screen': (d) => {
    faceUpper(d);
    d.r(7, 2, 2, 2, C.steelDark); // wall arm
    d.r(2, 4, 13, 10, '#000000', 0.15);
    d.r(1, 3, 14, 10, '#3a4350');
    d.r(2, 4, 12, 8, '#141a22');
    eegTraces(d, 2, 5, 12, 4, 71);
    d.r(1, 12, 14, 1, '#2a313d');
  },
  'rehab-mirror': (d) => {
    faceUpper(d);
    d.r(0, 4, 16, 1, C.steelDark);
    d.r(0, 5, 16, 11, '#cfe0ea');
    d.r(0, 5, 16, 3, '#e3eef4');
    for (let i = 0; i < 5; i++) { d.p(3 + i, 13 - i, '#ffffff', 0.8); d.p(9 + i, 14 - i, '#ffffff', 0.5); } // glare
  },
  'rehab-mirror-lower': (d) => {
    faceLower(d);
    d.r(0, 0, 16, 10, '#c3d6e2');
    d.r(0, 0, 16, 2, '#cfe0ea');
    for (let i = 0; i < 4; i++) d.p(2 + i, 6 - i, '#ffffff', 0.6);
    d.r(0, 9, 16, 1, '#a9bfce');
    d.r(0, 10, 16, 1, C.steelDark);
  },

  // ---- props ----
  'stroke-bed-head': (d) => {
    d.r(1, 0, 14, 3, N.dark); // headboard
    d.r(1, 0, 14, 1, N.light);
    d.r(2, 3, 12, 13, C.white); // mattress
    d.r(13, 3, 1, 13, C.offWhite);
    d.r(4, 3, 8, 5, '#ffffff'); // pillow
    d.r(4, 7, 8, 1, '#d5dbe2');
    // padded side rails (seizure pads)
    d.r(0, 5, 2, 11, N.pale); d.r(0, 5, 1, 11, '#d6e2f2'); d.r(1, 15, 1, 1, N.light);
    d.r(14, 5, 2, 11, N.pale); d.r(15, 5, 1, 11, N.light);
  },
  'stroke-bed-foot': (d) => {
    d.shadow(9, 15, 8, 1.2);
    d.r(2, 0, 12, 12, C.white);
    d.r(2, 0, 12, 11, '#8aa9d6'); // blanket
    d.r(2, 0, 12, 1, '#a9c1e4');
    d.r(13, 0, 1, 11, '#6688bd');
    d.r(2, 10, 12, 1, '#6688bd');
    d.r(1, 11, 14, 3, N.dark); // footboard
    d.r(1, 11, 14, 1, N.light);
    d.r(5, 12, 6, 1, C.yellow); // bed-exit alarm strip
    d.r(0, 0, 2, 8, N.pale); d.r(0, 0, 1, 8, '#d6e2f2');
    d.r(14, 0, 2, 8, N.pale); d.r(15, 0, 1, 8, N.light);
    d.r(2, 14, 2, 2, C.ink); d.r(12, 14, 2, 2, C.ink);
  },
  'tele-monitor': (d) => {
    d.shadow(9, 14.5, 4.5, 1.2);
    d.r(8, 8, 1, 6, C.steelDark);
    d.r(5, 13, 7, 1, C.steelDark); d.p(5, 14, C.ink); d.p(11, 14, C.ink); d.p(8, 14, C.ink);
    d.r(2, 0, 13, 9, N.deep); d.r(2, 0, 13, 1, N.dark); // housing
    d.r(3, 1, 11, 7, C.screen);
    const ecg = [3, 3, 3, 1, 5, 3, 3, 3, 3, 2, 3];
    ecg.forEach((y, i) => d.p(3 + i, y, '#44d17a'));
    d.r(3, 5, 6, 1, '#7cc4ff', 0.8); d.p(5, 4, '#7cc4ff'); // SpO2
    d.r(10, 5, 3, 1, C.yellow); d.r(10, 7, 2, 1, '#f0a0a0');
    d.p(13, 8, '#44d17a');
  },
  'tele-desk': (d) => {
    d.shadow(8, 15, 9, 1.2);
    d.r(0, 5, 16, 3, C.woodLight); d.r(0, 5, 16, 1, '#dcc09a');
    d.r(0, 8, 16, 7, C.wood);
    d.r(0, 9, 16, 2, N.blue); d.r(0, 9, 16, 1, N.light);
    d.r(0, 14, 16, 1, C.woodDeep);
    for (const x of [1, 9]) { // two small central-monitoring screens
      d.r(x, 0, 6, 6, '#3a4350');
      d.r(x + 1, 1, 4, 4, C.screen);
      d.p(x + 1, 2, '#44d17a'); d.p(x + 2, 1, '#44d17a'); d.p(x + 3, 2, '#44d17a'); d.p(x + 4, 2, '#44d17a');
      d.r(x + 1, 4, 3, 1, '#7cc4ff');
    }
  },
  'scan-desk': (d) => {
    deskTop(d);
    for (const x of [1, 8]) { // two tall reading monitors showing brain scans
      d.r(x + 1, 1, 7, 8, '#000000', 0.15);
      d.r(x, 0, 7, 8, '#2a313d');
      d.r(x + 1, 1, 5, 6, '#141a22');
      d.ellipse(x + 3.5, 4, 2.3, 2.9, '#aeb8c6');
      d.r(x + 2, 2, 3, 4, '#c3ccd8', 0.6);
      d.r(x + 3, 2, 1, 4, '#4f5a6b'); // midline
    }
    d.r(3, 9, 8, 2, C.offWhite); d.r(3, 9, 8, 1, '#ffffff'); // keyboard
    d.r(12, 9, 2, 2, C.offWhite); // mouse
  },
  'eeg-cart': (d) => {
    cartBody(d, '#7d8794', '#5d6773', C.steelLight);
    d.r(3, 0, 10, 5, '#3a4350'); d.r(4, 1, 8, 3, '#141a22');
    eegTraces(d, 4, 1, 8, 2, 73);
    // electrode leads hanging from the headbox
    const leads = [C.red, C.yellow, '#44d17a', '#7cc4ff', '#b9a3e3'];
    leads.forEach((c, i) => d.r(4 + i * 2, 6, 1, 3 + (i % 3), c));
  },
  'eeg-recliner-head': (d) => {
    d.r(3, 1, 10, 15, '#6b5440'); // backrest
    d.r(4, 2, 8, 14, '#8a6d4f');
    d.r(4, 2, 8, 1, '#c9a77c');
    d.r(5, 2, 6, 4, '#a07d58'); // headrest
    d.r(4, 9, 8, 1, '#6b5440'); d.r(4, 10, 8, 1, '#a07d58'); // seam where the back meets the seat
    d.r(13, 2, 1, 14, '#000000', 0.15);
    d.r(1, 8, 2, 8, '#6b5440'); d.r(13, 8, 2, 8, '#6b5440'); // arms
    d.r(1, 8, 2, 1, '#a07d58'); d.r(13, 8, 2, 1, '#a07d58');
    d.r(6, 0, 4, 2, C.offWhite); d.p(7, 0, C.red); d.p(8, 1, '#44d17a'); // electrode cap on the headrest
  },
  'eeg-recliner-foot': (d) => {
    d.shadow(9, 14.5, 7, 1.4);
    d.r(3, 0, 10, 6, '#8a6d4f'); d.r(3, 5, 10, 1, '#6b5440'); // seat
    d.r(1, 0, 2, 5, '#6b5440'); d.r(13, 0, 2, 5, '#6b5440');
    d.r(4, 6, 8, 6, '#a07d58'); d.r(4, 6, 8, 1, '#c9a77c'); d.r(4, 11, 8, 1, '#6b5440'); // leg rest
    d.r(5, 12, 1, 2, C.steelDark); d.r(10, 12, 1, 2, C.steelDark);
  },
  'photic-lamp': (d) => {
    d.shadow(9, 14.5, 4.5, 1.2);
    d.r(8, 7, 1, 7, C.steelDark);
    d.r(5, 13, 7, 1, C.steelDark); d.p(5, 14, C.ink); d.p(11, 14, C.ink);
    d.ellipse(8, 4.5, 4.5, 4, '#5d6773'); // lamp housing
    d.ellipse(8, 4.5, 3.5, 3, '#eef4fb'); // strobe face
    for (const [x, y] of [[6, 3], [9, 3], [7, 5], [10, 5]]) d.p(x, y, '#c7d6dd');
    d.p(6, 2, '#ffffff');
  },
  'swallow-tray': (d) => {
    d.shadow(9, 14.5, 6, 1.3);
    d.r(3, 7, 1, 6, C.steelDark); d.r(3, 12, 9, 1, C.steelDark); // overbed table stand
    d.r(1, 3, 14, 5, '#e0d6c2'); d.r(1, 3, 14, 1, '#efe8da'); d.r(1, 7, 14, 1, '#b8ab92');
    d.r(2, 2, 6, 5, '#7aa6c8', 0.9); d.r(2, 2, 6, 1, '#a9c8e0'); // tray
    d.r(3, 1, 3, 4, '#ffffff'); d.r(3, 2, 3, 2, '#e9d9a0'); d.r(5, 0, 1, 2, C.red); // cup of thickened drink, straw
    d.ellipse(11, 4.5, 2, 1.5, '#ffffff'); d.ellipse(11, 4.5, 1.3, 0.9, '#efe0a8'); // bowl
    d.r(13, 3, 1, 4, C.steel); // spoon
  },
  'reflex-tray': (d) => {
    d.shadow(9, 14.5, 6, 1.3);
    d.r(4, 9, 1, 4, C.steelDark); d.r(11, 9, 1, 4, C.steelDark);
    d.r(3, 12, 10, 1, C.steelDark); d.p(3, 13, C.ink); d.p(12, 13, C.ink);
    d.r(2, 5, 12, 5, C.steel); d.r(2, 5, 12, 1, C.steelLight); d.r(2, 9, 12, 1, C.steelDark);
    d.r(3, 6, 6, 1, C.steelDark); d.r(8, 5, 2, 3, '#d96a5a'); d.p(8, 5, '#f09a8a'); // reflex hammer
    d.r(11, 3, 1, 4, C.steelDark); d.r(12, 3, 1, 2, C.steelDark); d.r(11, 3, 2, 1, C.steelDark); // tuning fork
    d.r(4, 8, 4, 1, C.ink); d.p(7, 8, C.yellow); // penlight
  },
  'telestroke-cart': (d) => {
    d.shadow(9, 14.5, 5, 1.3);
    d.r(7, 7, 2, 7, C.steelDark);
    d.r(4, 13, 8, 1, C.steelDark); d.p(4, 14, C.ink); d.p(11, 14, C.ink); d.p(8, 14, C.ink);
    d.r(5, 10, 6, 2, N.dark); d.r(5, 10, 6, 1, N.light); // base drawer
    d.r(2, 1, 12, 8, N.deep); d.r(2, 1, 12, 1, N.dark); // video screen
    d.r(3, 2, 10, 6, '#2c4f7c');
    d.r(3, 2, 10, 2, '#3e6696');
    d.ellipse(8, 5.5, 2, 2, '#7d9fca'); // a blurred figure on a call
    d.r(6, 7, 4, 1, '#7d9fca');
    d.r(7, 0, 2, 1, C.ink); d.p(8, 0, '#44d17a'); // camera
  },
  'bars-l': (d) => bars(d, 0),
  'bars-m': (d) => bars(d, 1),
  'bars-r': (d) => bars(d, 2),
  walker: (d) => {
    d.shadow(8.5, 14.5, 6, 1.3);
    d.r(3, 2, 10, 1, C.steelLight); // front bar
    d.r(3, 2, 1, 11, C.steel); d.r(12, 2, 1, 11, C.steel); // side frames
    d.r(4, 3, 1, 10, C.steelLight, 0.5);
    d.r(3, 6, 10, 1, C.steel, 0.8); // cross brace
    d.r(2, 10, 3, 3, '#4a5466'); d.r(11, 10, 3, 3, '#4a5466'); // hand grips
    d.r(2, 10, 3, 1, '#6b7682'); d.r(11, 10, 3, 1, '#6b7682');
    d.r(2, 1, 3, 2, C.ink); d.r(11, 1, 3, 2, C.ink); // front wheels
    d.r(3, 13, 1, 2, '#c7ced6'); d.r(12, 13, 1, 2, '#c7ced6'); // glide caps
  },
  'steps-l': (d) => steps(d, false),
  'steps-r': (d) => steps(d, true),
  'therapy-ball': (d) => {
    d.shadow(9, 14, 6, 1.6);
    d.ellipse(8, 8, 6, 6, '#3f8f6f');
    d.ellipse(8, 8, 5.3, 5.3, '#55a886');
    d.ellipse(6, 6, 2.5, 2, '#7cc4a6');
    d.p(5, 5, '#c6e8da');
    d.ellipse(10, 10.5, 3, 1.5, '#2c6b52', 0.6);
  },
  plinth: (d) => {
    d.shadow(9, 15, 8, 1.2);
    d.r(1, 1, 14, 11, N.dark); // padded top
    d.r(2, 2, 12, 9, N.blue);
    d.r(2, 2, 12, 1, N.light);
    d.r(2, 2, 4, 9, '#4e7cc0'); d.r(6, 2, 1, 9, N.dark); // head section
    d.r(1, 12, 14, 2, C.woodLight); d.r(1, 13, 14, 1, C.woodDark); // wooden frame
    d.r(2, 14, 2, 2, C.woodDeep); d.r(12, 14, 2, 2, C.woodDeep);
    d.r(9, 5, 4, 3, '#ffffff', 0.9); d.r(9, 7, 4, 1, '#d5dbe2'); // folded towel
  },
  ...pictureArt('scan-wall', 4, 2, scanWall, wallBehind),
  ...pictureArt('eeg-wall', 3, 2, eegWall, wallBehind),
};

/** The plain wall face behind a wall picture: upper face on the top row, this floor's lower face below. */
function wallBehind(d, c, r) {
  if (r === 0) faceUpper(d);
  else ART['neuro-face-lower'](d);
}

/** A dark screen with a bezel (picture px). */
function screen(P, x, y, w, h) {
  P.r(x + 1, y + 1, w, h, '#000000', 0.2);
  P.r(x, y, w, h, '#20252e'); P.r(x + 1, y + 1, w - 2, h - 2, '#0b0f14');
}

/**
 * The reading room's scan wall (64x32 px): four screens of brain images. Axial CT, axial MRI, a
 * sagittal MRI (side view) and a second CT, with a keyboard shelf below.
 */
function scanWall(P) {
  const xs = [2, 17, 32, 47];
  for (const x of xs) screen(P, x, 2, 15, 17);
  const cx = (i) => xs[i] + 7;
  // 1: CT, axial: bright skull, grey brain, dark fluid spaces
  P.ellipse(cx(0), 10.5, 5.5, 6.5, '#e8e8e8'); P.ellipse(cx(0), 10.5, 4.5, 5.5, '#80868e');
  P.r(cx(0) - 2, 9, 1, 3, '#2a2f36'); P.r(cx(0) + 1, 9, 1, 3, '#2a2f36'); P.r(cx(0), 14, 1, 1, '#2a2f36');
  // 2: MRI, axial: dark skull, brighter brain, bright fluid in the middle
  P.ellipse(cx(1), 10.5, 5.5, 6.5, '#4a4f57'); P.ellipse(cx(1), 10.5, 4.5, 5.5, '#a8aeb6');
  for (const [dx, dy] of [[-3, -3], [2, -4], [-3, 2], [3, 1], [0, 4]]) P.p(cx(1) + dx, 10 + dy, '#d6dce4');
  P.r(cx(1) - 2, 9, 1, 3, '#eef3f8'); P.r(cx(1) + 1, 9, 1, 3, '#eef3f8');
  // 3: MRI, side view: brain, cerebellum at the back, brainstem
  P.ellipse(cx(2) - 0.5, 9.5, 6, 5, '#9aa0a8'); P.ellipse(cx(2) - 0.5, 9.5, 5, 4, '#b8bec6');
  P.ellipse(cx(2) + 3, 14, 2.5, 2, '#8a9098'); P.r(cx(2), 13, 2, 4, '#8a9098');
  P.r(cx(2) - 4, 9, 6, 1, '#80868e');
  // 4: CT again, a lower slice
  P.ellipse(cx(3), 10.5, 5.5, 6, '#e8e8e8'); P.ellipse(cx(3), 10.5, 4.5, 5, '#80868e');
  P.ellipse(cx(3), 11.5, 1.5, 2, '#2a2f36');
  // labels under each screen, a long shelf with keyboards
  for (const x of xs) { P.r(x + 2, 16, 6, 1, '#7cc4ff'); P.r(x + 9, 16, 3, 1, '#5d6773'); }
  P.r(1, 21, 62, 3, C.woodLight); P.r(1, 21, 62, 1, '#e8d2ae'); P.r(1, 24, 62, 1, C.woodDark);
  for (const x of [6, 36]) { P.r(x, 21, 10, 2, '#3b4455'); P.r(x + 1, 21, 8, 1, '#5d6773'); }
  P.r(28, 21, 3, 2, '#e8e8e8'); // mouse
}

/** The EEG lab's wall screen (48x32 px): eight brain-wave traces on a wide monitor. */
function eegWall(P) {
  screen(P, 2, 2, 44, 20);
  const cols = ['#44d17a', '#44d17a', '#f2c94c', '#f2c94c', '#7cc4ff', '#7cc4ff', '#e07aa0', '#e07aa0'];
  for (let k = 0; k < 8; k++) {
    const y0 = 4.5 + k * 2;
    P.p(4, Math.round(y0), '#5d6773');
    for (let x = 6; x < 44; x++) P.p(x, Math.round(y0 + Math.sin(x * (0.9 + k * 0.17) + k) * 0.7), cols[k]);
  }
  P.r(30, 3, 1, 18, '#e85d5d', 0.8); // time marker
  P.r(2, 23, 44, 2, '#3b4455'); P.r(22, 22, 4, 2, '#3b4455'); // wall mount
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
