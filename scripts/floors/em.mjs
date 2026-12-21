// Emergency Department: an open department built around a central staff station, not a corridor of rooms.
// Run:  node scripts/floors/em.mjs
// Output: public/assets/maps/em-floor.tmj and public/assets/tiles/em-props.png
//
// Layout, west -> east:
//   Front of house: elevator, registration counter, waiting area, triage nook. Behind it Fast Track (bed 10)
//     and the staff room.
//   Acute care: the staff station (Dr. Raman, the tracking board) in the middle; curtained Bays 3-8 in a
//     horseshoe around it (3 = west alcove, 4-7 = north wall, 8 = east alcove). South of it: Isolation
//     (bed 9), the medication room and the family room.
//   Resuscitation: Trauma 1 and Trauma 2 behind glass fronts, the CT alcove, and the ambulance entrance on
//     the south wall. A red line on the floor runs from the ambulance doors to both trauma bays.
// Rows: 0 cap, 1-2 north faces, 3-7 bays (front curtains on row 7), 8 cap / 9-10 glass or wall faces,
//       10-12 station wall and alcove headwalls, 16 station counter, 17-19 main corridor,
//       20 cap, 21-22 south faces, 23-27 south rooms, 28 cap with the ambulance doors.

import { createFloor } from '../lib/floor-kit.mjs';
import { C, hd, rand } from '../lib/pixels.mjs';
import { ball, clip, line, panel, softShadow, speckle, tone, vgrad } from '../lib/hd.mjs';
import { faceLowerHD, faceUpperHD, plateHD } from '../art/hospital-hd.mjs';
import { cartBody } from '../art/hospital-hd-more.mjs';
import { picture, pictureArtHD, pictureTiles } from '../lib/pictures.mjs';

// ---------------------------------------------------------------------------------------------
// The ED's own tiles (em-props.png). APPEND ONLY once the map uses them. [name, blocks?]
// ---------------------------------------------------------------------------------------------
const TILES = [
  // floors
  ['em-hall', false],
  ['em-bay', false],
  ['em-wait', false],
  ['em-trauma', false],
  ...pictureTiles('em-zone', 3, 4, false), // taped box around a trauma bed
  ['em-amb', false],
  ['em-ct-floor', false],
  ['em-decon', false],
  ['em-decon-drain', false],
  // the red line: v = up/down, h = left/right, t = where it splits, l / r = its two turns, up = arrow
  ['em-line-v', false],
  ['em-line-h', false],
  ['em-line-t', false],
  ['em-line-l', false],
  ['em-line-r', false],
  ['em-line-up', false],
  ['em-line-track', false],
  ['em-track', false],
  ['em-trauma-up', false],
  ['em-amb-v', false],
  ['em-amb-up', false],
  ['em-park-head', false],
  ['em-park-foot', false],
  ['em-exit-l', false],
  ['em-exit-m', false],
  ['em-exit-r', false],
  // wall faces
  ['em-lower', true],
  ['em-lower-rail', true],
  ['em-gas', true],
  ['em-suction', true],
  ['em-glass-upper', true],
  ['em-glass-lower', true],
  ['em-glass-end-ul', true],
  ['em-glass-end-ll', true],
  ['em-glass-end-ur', true],
  ['em-glass-end-lr', true],
  ['em-glass-head-l', false],
  ['em-glass-head-m', false],
  ['em-glass-head-r', false],
  ['em-front-glass', true],
  ...pictureTiles('em-board', 7, 2, true),
  ...pictureTiles('em-resus-wall', 3, 2, true),
  ...pictureTiles('em-sign', 3, 1, true),
  ...pictureTiles('em-gowns', 3, 2, true),
  ...pictureTiles('em-shower', 2, 2, true),
  ...pictureTiles('em-spine', 2, 2, true),
  ['em-decon-upper', true],
  ['em-decon-lower', true],
  ['em-timer', true],
  ['em-radio', true],
  ['em-iso-gauge', true],
  ['em-ct-warn', true],
  ['em-wait-screen', true],
  ['em-lightbox', true],
  // curtains
  ['em-curtain-top', true],
  ['em-curtain-mid', true],
  ['em-curtain-end', true],
  ['em-curtain-front', true],
  ['em-curtain-rail', false],
  // props
  ['em-counter', true],
  ['em-counter-pc', true],
  ['em-counter-phone', true],
  ['em-counter-l', true],
  ['em-counter-r', true],
  ['em-side-l', true],
  ['em-side-r', true],
  ['em-bed-head', true],
  ['em-bed-foot', true],
  ...pictureTiles('em-light', 2, 2, false),
  ['em-vent-upper', true],
  ['em-vent-lower', true],
  ['em-xray-ul', true],
  ['em-xray-ur', true],
  ['em-xray-ll', true],
  ['em-xray-lr', true],
  ['em-ultrasound', true],
  ['em-infuser', true],
  ['em-supply', true],
  ['em-ecg', true],
  ['em-suture', true],
  ['em-gown-cart', true],
  ['em-cot-head', true],
  ['em-cot-foot', true],
  ['em-oxygen', true],
  ...pictureTiles('em-ct', 3, 3, true),
  ['em-ct-desk', true],
  ...pictureTiles('em-meds', 2, 2, true),
  ['em-chair', true],
  ['em-bp-chair', true],
  ['em-scale', true],
  ['em-triage-desk', true],
  ['em-triage-pc', true],
  ['em-stool', true],
  ['em-tissue-table', true],
  ['em-lamp', true],
  ['em-wait-here', false],
  ['em-leaflets', true],
  ['em-hall-b', false],
  ['em-hall-c', false],
];

// ED reds, steel, station slate, curtain blue
const R = { red: '#c8443c', light: '#e07a6c', pale: '#cf8a7e', paleHi: '#dda097', paleLo: '#ba7369', dark: '#8f2e2a', deep: '#5e1f1f' };
const S = { steel: '#b8c0c9', steelDark: '#7d8794', steelLight: '#e1e6eb', steelDeep: '#525c69', ink: '#1f2633' };
const N = { top: '#e4e8ec', topHi: '#f7f9fb', topLo: '#b9c2cb', front: '#46566e', frontHi: '#5c6e88', frontLo: '#36445a', kick: '#28333f' };
const K = { base: '#86abc8', light: '#aecbe0', dark: '#5d86a8', deep: '#456a8a', mesh: '#e6eff6' };

/** Adds box() to a picture painter (which only has p, r and ellipse) so panel() works on it. */
const withBox = (P) => ({
  ...P,
  box: (x, y, w, h, c, a) => { P.r(x, y, w, 1, c, a); P.r(x, y + h - 1, w, 1, c, a); P.r(x, y, 1, h, c, a); P.r(x + w - 1, y, 1, h, c, a); },
});
/** A painter shifted by (ox, oy): draws one tile's slice of a picture that spans several tiles. */
const at = (d, ox, oy = 0) => withBox({
  p: (x, y, c, a) => d.p(x - ox, y - oy, c, a),
  r: (x, y, w, h, c, a) => d.r(x - ox, y - oy, w, h, c, a),
  ellipse: (cx, cy, rx, ry, c, a) => d.ellipse(cx - ox, cy - oy, rx, ry, c, a),
});

/** Tiny 3x5 capital letters and digits for screens. */
const FONT = {
  A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['111', '100', '100', '100', '111'], D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'], G: ['111', '100', '101', '101', '111'], I: ['1', '1', '1', '1', '1'], K: ['101', '101', '110', '101', '101'],
  M: ['10001', '11011', '10101', '10001', '10001'], N: ['1001', '1101', '1011', '1001', '1001'], O: ['111', '101', '101', '101', '111'],
  R: ['110', '101', '110', '101', '101'], S: ['111', '100', '111', '001', '111'], T: ['111', '010', '010', '010', '010'], ' ': ['0', '0', '0', '0', '0'],
  0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '011', '001', '111'],
  4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'],
  8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'], ':': ['0', '1', '0', '1', '0'],
};
function text(d, x, y, s, c, a = 1) {
  for (const ch of String(s)) {
    const g = FONT[ch];
    g.forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') d.p(x + i, y + j, c, a); }));
    x += g[0].length + 1;
  }
}
function wheel(d, x, y) {
  d.r(x, y, 4, 3, S.ink);
  d.r(x + 1, y, 2, 1, '#5b6470');
}
const ECG = [0, 0, 0, -1, 0, 0, 3, -6, 2, 0, 0, -1, -1, 0, 0, 0];
/** An ECG trace, w px wide, centred on row y. */
function trace(d, x, y, w, c = '#53e08a', shift = 0, k = 1) {
  for (let i = 0; i < w; i++) {
    const a = Math.round(ECG[(i + shift) % 16] * k);
    const b = Math.round(ECG[(i + shift + 1) % 16] * k);
    d.p(x + i, y + a, c);
    if (Math.abs(a - b) > 1) for (let j = Math.min(a, b); j < Math.max(a, b); j++) d.p(x + i, y + j, c);
  }
}

// ---- Floors -----------------------------------------------------------------------------------
/** Speckled sheet vinyl with small chips. */
function vinyl(d, base, light, dark, seed) {
  d.r(0, 0, 32, 32, base);
  speckle(d, 0, 0, 32, 32, [light], 26, seed, 0.9);
  speckle(d, 0, 0, 32, 32, [dark], 24, seed + 7, 0.8);
  const rnd = rand(seed + 13);
  for (let i = 0; i < 6; i++) d.r(Math.floor(rnd() * 29), Math.floor(rnd() * 32), 2 + Math.floor(rnd() * 2), 1, rnd() < 0.5 ? light : dark, 0.7);
}
const seam = (d, hi, lo) => {
  d.r(0, 0, 32, 1, hi, 0.8); d.r(0, 0, 1, 32, hi, 0.8);
  d.r(0, 31, 32, 1, lo); d.r(31, 0, 1, 32, lo);
};
const hallFloor = (d, seed = 121) => {
  vinyl(d, '#dcdbd8', '#e8e7e4', '#cfcdca', seed);
  d.r(0, 31, 32, 1, '#cfcdca', 0.7); d.r(31, 0, 1, 32, '#cfcdca', 0.7);
  for (let i = 0; i < 7; i++) d.r(5 + i, 20 - i, 2, 1, '#ffffff', 0.1);
};
const traumaFloor = (d) => { vinyl(d, '#c3ccd3', '#d6dde2', '#aeb9c1', 131); seam(d, '#d3dbe0', '#b1bcc4'); };
/** Vestibule: rubber flooring with raised studs, for wet boots and stretcher wheels. */
const ambFloor = (d) => {
  d.r(0, 0, 32, 32, '#8b939c');
  speckle(d, 0, 0, 32, 32, ['#838b95', '#949ca5'], 60, 141);
  for (let y = 4; y < 32; y += 8) for (let x = 4; x < 32; x += 8) { d.r(x, y, 2, 2, '#7b838d'); d.r(x, y, 1, 1, '#a3abb3'); }
};
const deconFloor = (d) => {
  for (let y = 0; y < 32; y += 8) for (let x = 0; x < 32; x += 8) {
    const c = ((x + y) / 8) % 2 ? '#a9c9d3' : '#b9d6de';
    d.r(x, y, 8, 8, c);
    d.r(x, y, 7, 1, '#d5e8ed'); d.r(x, y, 1, 7, '#d5e8ed');
    d.r(x, y + 7, 8, 1, '#86a9b5'); d.r(x + 7, y, 1, 8, '#86a9b5');
  }
};
/** Red tape on any floor. dirs: which edges it runs to (n, s, e, w); arrow: white chevrons pointing up. */
function tape(d, dirs, arrow) {
  const bar = (x, y, w, h) => d.r(x, y, w, h, C.red);
  if (dirs.includes('n')) bar(11, 0, 10, 21);
  if (dirs.includes('s')) bar(11, 11, 10, 21);
  if (dirs.includes('w')) bar(0, 11, 21, 10);
  if (dirs.includes('e')) bar(11, 11, 21, 10);
  // lit / shaded edges
  const on = (x, y) => (x >= 11 && x <= 20 && y >= 11 && y <= 20) || (dirs.includes('n') && x >= 11 && x <= 20 && y < 11) || (dirs.includes('s') && x >= 11 && x <= 20 && y > 20)
    || (dirs.includes('w') && y >= 11 && y <= 20 && x < 11) || (dirs.includes('e') && y >= 11 && y <= 20 && x > 20);
  const edge = (x, y) => (x < 0 || y < 0 || x > 31 || y > 31 ? true : on(x, y));
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    if (!on(x, y)) continue;
    if (!edge(x - 1, y) || !edge(x, y - 1)) d.p(x, y, '#e87878');
    else if (!edge(x + 1, y) || !edge(x, y + 1)) d.p(x, y, C.redDark);
  }
  const rnd = rand(161);
  for (let i = 0; i < 26; i++) { const x = Math.floor(rnd() * 32); const y = Math.floor(rnd() * 32); if (on(x, y)) d.p(x, y, i % 4 ? '#c94444' : '#f0b0b0', 0.7); }
  if (arrow) for (const y0 of [6, 18]) for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { d.p(15 - i, y0 + i + k, '#fff3ee'); d.p(16 + i, y0 + i + k, '#fff3ee'); }
}
/** The yellow-and-white taped box around a trauma bed, 96 x 128 px. */
function zoneScene(P) {
  for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < 3; tx++) traumaFloor(at(P, -tx * 32, -ty * 32));
  P.r(8, 6, 80, 116, '#dbe2e6', 0.45);
  const y = '#e0b94f';
  for (const [x, yy, w, h] of [[6, 4, 84, 4], [6, 120, 84, 4], [6, 4, 4, 120], [86, 4, 4, 120]]) P.r(x, yy, w, h, y);
  P.r(6, 4, 84, 1, '#f2d684'); P.r(6, 4, 1, 120, '#f2d684');
  P.r(6, 123, 84, 1, '#b08d33'); P.r(89, 4, 1, 120, '#b08d33');
  for (let i = 0; i < 84; i += 14) { P.r(6 + i, 5, 5, 2, '#fbeec4', 0.6); P.r(6 + i, 121, 5, 2, '#fbeec4', 0.6); }
}
/** Sliding-door track set in the floor. */
const track = (d) => {
  d.r(0, 12, 32, 6, S.steelDark); d.r(0, 12, 32, 1, S.steelLight); d.r(0, 14, 32, 1, S.steelDeep); d.r(0, 16, 32, 1, S.steelDeep); d.r(0, 17, 32, 1, '#5d6773');
};
/** Ambulance doors seen from above: mat, door track, a half-open leaf at each end. part: 0, 1, 2. */
function exitDoor(d, part) {
  const P = at(d, part * 32);
  P.r(0, 0, 96, 32, '#59616c');
  for (let x = 2; x < 96; x += 4) P.r(x, 0, 2, 32, '#4c545f');
  P.r(0, 0, 96, 2, '#0b0f1e', 0.2);
  P.r(43, 0, 10, 32, C.red); P.r(43, 0, 1, 32, '#e87878'); P.r(52, 0, 1, 32, C.redDark);
  P.r(0, 14, 96, 8, S.steel); P.r(0, 14, 96, 1, S.steelLight); P.r(0, 17, 96, 1, S.steelDeep); P.r(0, 21, 96, 1, S.steelDeep);
  for (const [x, w] of [[0, 18], [78, 18]]) {
    panel(P, x, 9, w, 10, '#c4e4f3', { outline: S.steelDeep, light: '#eaf6fb', dark: '#9fcde4' });
    P.r(x + 1, 13, w - 2, 2, C.red);
  }
  P.r(0, 26, 96, 6, '#f2ede0', 0.14); // daylight from outside
}

// ---- Walls ------------------------------------------------------------------------------------
/** Lower wall face with the ED's brick-red wainscot. */
function emLower(d) {
  faceLowerHD(d);
  d.r(0, 9, 32, 13, R.pale);
  speckle(d, 0, 12, 32, 9, [R.paleHi, R.paleLo], 18, 171, 0.6);
  d.r(0, 8, 32, 3, R.red);
  d.r(0, 8, 32, 1, R.light);
  d.r(0, 11, 32, 1, R.paleLo);
  d.r(0, 20, 32, 2, R.paleLo);
}
/** Clear bumper rail for stretchers. */
function bumper(d) {
  emLower(d);
  d.r(0, 17, 32, 2, '#000000', 0.12);
  d.r(0, 13, 32, 5, S.steel);
  d.r(0, 13, 32, 1, S.steelLight); d.r(0, 14, 32, 1, '#f3f6f8', 0.7);
  d.r(0, 17, 32, 1, S.steelDark);
  for (const x of [4, 20]) d.r(x, 15, 2, 1, S.steelDeep);
}
/** Glass wall panel: steel frame, frosted band, see-through (alpha) glass. end: 'l' / 'r' = the panel beside the opening. */
function glass(d, upper, end) {
  if (upper) {
    d.r(0, 0, 32, 7, S.steelDark); // head rail
    d.r(0, 0, 32, 2, S.steelLight); d.r(0, 2, 32, 3, S.steel); d.r(0, 6, 32, 1, S.steelDeep);
    d.r(0, 7, 32, 25, '#bfe0ee', 0.42);
    d.r(0, 7, 32, 2, '#0b0f1e', 0.14);
    for (let i = 0; i < 20; i++) d.r(24 - i, 9 + i, 4, 1, '#ffffff', 0.28);
    for (let i = 0; i < 22; i++) d.p(30 - i, 9 + i, '#ffffff', 0.28);
  } else {
    d.r(0, 0, 32, 25, '#bfe0ee', 0.42);
    // frosted band with a red stripe (so nobody walks into the glass)
    d.r(0, 3, 32, 8, '#f2f8fb', 0.75);
    d.r(0, 6, 32, 2, R.red, 0.9);
    d.r(0, 24, 32, 2, S.steelLight); d.r(0, 26, 32, 4, S.steel); d.r(0, 30, 32, 2, S.steelDeep);
  }
  // mullion on the panel's left edge
  const h0 = upper ? 7 : 0;
  const h1 = upper ? 32 : 26;
  const post = (x, w) => { d.r(x, h0, w, h1 - h0, S.steelDark); d.r(x, h0, 1, h1 - h0, S.steelLight); d.r(x + w - 1, h0, 1, h1 - h0, S.steelDeep); };
  post(0, 3);
  if (end === 'l') { post(27, 5); if (!upper) d.r(24, 1, 2, 10, S.steelDeep); } // door leaf parked at the opening, with its handle
  if (end === 'r') { post(0, 5); if (!upper) d.r(6, 1, 2, 10, S.steelDeep); }
}
/** The rail over the opening, drawn over people walking through. */
function glassHead(d, part) {
  d.r(0, 0, 32, 7, S.steelDark);
  d.r(0, 0, 32, 2, S.steelLight); d.r(0, 2, 32, 3, S.steel); d.r(0, 6, 32, 1, S.steelDeep);
  if (part === 'm') { d.r(11, 2, 10, 3, S.ink); d.r(14, 3, 4, 1, '#ff6b6b'); } // door sensor
  if (part === 'l') d.r(0, 0, 1, 7, S.steelDeep);
}

/** The patient tracking board, 7 x 2 tiles: one row per bed, chips for triage level, tests and status. */
function boardScene(P0) {
  const P = withBox(P0);
  P.r(5, 7, 217, 47, '#0b0f1e', 0.16);
  panel(P, 2, 4, 219, 47, '#2a3140', { outline: '#141822', light: '#46505f' });
  P.r(5, 7, 213, 41, '#111a26');
  P.r(5, 7, 213, 8, '#7a2a28'); P.r(5, 7, 213, 1, R.red);
  text(P, 9, 9, 'BED', '#ffe9e4'); text(P, 60, 9, 'TIME', '#ffe9e4'); text(P, 90, 9, 'TESTS', '#ffe9e4');
  text(P, 116, 9, 'BED', '#ffe9e4'); text(P, 167, 9, 'TIME', '#ffe9e4'); text(P, 197, 9, 'TESTS', '#ffe9e4');
  P.r(111, 7, 1, 41, '#3a4658');
  const esi = ['#e0524a', '#e0524a', '#e8883a', '#e9c46a', '#e8883a', '#e9c46a', '#62b06f', '#e9c46a', '#e8883a', '#62b06f'];
  const status = ['#e0524a', '#7cc4ff', '#7cc4ff', '#62b06f', '#e9c46a', '#7cc4ff', '#62b06f', '#e9c46a', '#b08ad0', '#62b06f'];
  for (let i = 0; i < 10; i++) {
    const x = i < 5 ? 5 : 112;
    const y = 16 + (i % 5) * 6;
    if (i % 2) P.r(x, y, 106, 6, '#182334');
    P.r(x + 1, y + 1, 2, 4, esi[i]);
    text(P, x + 5, y, i + 1, '#f5f7f9');
    P.r(x + 15, y + 1, [22, 17, 26, 19, 24, 15, 21, 27, 18, 23][i], 1, '#a9b8c6'); // name
    P.r(x + 15, y + 3, [14, 20, 11, 16, 13, 18, 9, 15, 20, 12][i], 1, '#6c7c8e'); // complaint
    P.r(x + 55, y + 2, 3, 2, '#dde2e7'); P.p(x + 59, y + 2, '#dde2e7'); P.r(x + 61, y + 2, 5, 2, '#dde2e7'); // time
    for (let k = 0; k < 3; k++) P.r(x + 74 + k * 5, y + 1, 4, 3, (i + k) % 3 ? '#2f7f6a' : '#3b4a5e'); // labs, ECG, imaging
    P.r(x + 92, y + 1, 11, 3, status[i]); P.r(x + 92, y + 1, 11, 1, tone(status[i], 0.3));
  }
  for (let i = 0; i < 36; i++) { P.r(40 + i, 47 - i, 5, 1, '#ffffff', 0.04); P.r(150 + i, 47 - i, 5, 1, '#ffffff', 0.04); }
}
/** Trauma head wall, 3 x 2 tiles: a big monitor on an arm between two gas and suction columns. */
function resusScene(P0) {
  const P = withBox(P0);
  P.r(45, 1, 6, 6, S.steelDeep); P.r(45, 1, 2, 6, S.steelDark);
  P.r(16, 7, 68, 36, '#0b0f1e', 0.16);
  panel(P, 14, 5, 68, 35, '#2b3140', { outline: '#141822', light: '#465062' });
  P.r(17, 8, 62, 27, '#0a1512');
  trace(P, 18, 15, 42); trace(P, 18, 21, 42, '#ff8a7a', 5, 0.35);
  for (let i = 0; i < 42; i++) { P.p(18 + i, 26 - Math.round(1.6 * Math.sin(i / 2)), '#5ccff0'); P.p(18 + i, 32 - ((i % 12) < 7 ? 2 : 0), '#f2d45c'); }
  text(P, 64, 10, '118', '#53e08a'); text(P, 64, 17, '88', '#ff8a7a'); text(P, 64, 23, '94', '#5ccff0'); text(P, 64, 29, '24', '#f2d45c');
  for (const [x, c] of [[18, '#53e08a'], [22, S.steelDark], [26, S.steelDark], [74, '#ff6b6b']]) P.r(x, 37, 2, 1, c);
  // gas columns on both sides
  for (const x of [1, 85]) {
    P.r(x + 1, 11, 10, 43, '#0b0f1e', 0.14);
    panel(P, x, 9, 10, 43, '#dfe5ea', { outline: S.steelDark, light: '#ffffff' });
    for (const [y, c] of [[15, '#3f9f5a'], [23, '#e8c547'], [31, '#f3f5f7'], [39, '#4a7fb0']]) { ball(P, x + 5, y, 2.8, 2.8, c); P.ellipse(x + 5, y, 0.9, 0.9, '#2a2f38'); }
    P.r(x + 3, 45, 4, 3, '#d94b4b');
  }
}
/** Blank wall sign, 3 tiles wide (the word on it is a map label), with a white cross. */
function signScene(P0) {
  const P = withBox(P0);
  P.r(4, 9, 90, 18, '#0b0f1e', 0.16);
  panel(P, 2, 7, 91, 18, '#8f2e2a', { outline: '#4d1717', light: '#b5463e', dark: '#7a2623' });
  P.r(5, 22, 85, 1, '#e9c46a', 0.7);
}
/** Yellow isolation gowns and blue lead aprons on hooks, 3 x 2 tiles. */
function gownsScene(P0) {
  const P = withBox(P0);
  P.r(3, 11, 90, 5, '#0b0f1e', 0.12);
  panel(P, 2, 8, 92, 6, C.woodLight, { outline: C.woodDeep, light: '#dcc09a' });
  const cloth = (x, w, h, c, collar) => {
    P.r(x + 2, 15, w, h, '#0b0f1e', 0.14);
    P.r(x + 3, 13, w - 6, 3, c); P.r(x + 1, 15, w - 2, h - 4, c); P.r(x, 19, w, h - 8, c);
    P.r(x, 19, 1, h - 8, tone(c, 0.25)); P.r(x + 1, 15, 1, 5, tone(c, 0.25));
    P.r(x + w - 2, 17, 2, h - 6, tone(c, -0.2));
    for (const k of [Math.floor(w / 3), Math.floor((2 * w) / 3)]) P.r(x + k, 20, 1, h - 10, tone(c, -0.14));
    P.r(x, 11 + h, w, 1, tone(c, -0.35));
    P.r(x + 5, 13, w - 10, 2, collar);
    P.r(x + Math.floor(w / 2) - 1, 10, 2, 4, S.steelDeep);
  };
  cloth(5, 19, 36, '#e8cf6a', '#f7ecb4'); cloth(27, 19, 36, '#e3c75c', '#f7ecb4');
  cloth(52, 17, 31, '#4f6f9a', '#e07a6c'); cloth(72, 17, 31, '#5a5f92', '#e07a6c');
  for (const x of [52, 72]) { P.r(x, 28, 17, 2, '#e9e4d6'); P.r(x + 7, 27, 3, 4, S.steelDark); }
}
/** Decontamination shower on tiled wall, 2 x 2 tiles: two shower heads, a pull handle, a hose. */
function showerScene(P0) {
  const P = withBox(P0);
  // green backing plate
  P.r(8, 6, 50, 14, '#0b0f1e', 0.12);
  panel(P, 7, 4, 50, 14, '#3f8f4f', { outline: '#245a30', light: '#62b06f' });
  // drop and person mark
  for (let i = 0; i < 4; i++) P.r(30 - Math.floor(i / 1.5), 6 + i, 1 + Math.floor(i / 1.5) * 2 + 1, 1, '#f5f7f9');
  P.ellipse(31, 11.5, 3, 2.6, '#f5f7f9'); P.r(14, 9, 8, 2, '#f5f7f9', 0.8); P.r(42, 9, 8, 2, '#f5f7f9', 0.8); P.r(14, 13, 6, 1, '#f5f7f9', 0.6); P.r(42, 13, 6, 1, '#f5f7f9', 0.6);
  // pipes and heads
  P.r(6, 22, 52, 3, S.steelDark); P.r(6, 22, 52, 1, S.steelLight);
  P.r(31, 22, 3, 36, S.steelDark); P.r(31, 22, 1, 36, S.steelLight);
  for (const cx of [11, 53]) {
    P.r(cx - 1, 24, 3, 5, S.steelDark);
    P.ellipse(cx, 31, 7, 3, S.steelDeep); P.ellipse(cx, 30.4, 6, 2.2, S.steelLight);
  }
  // red valve and triangular pull handle
  P.ellipse(32.5, 38, 4, 4, '#7a2623'); P.ellipse(32.5, 38, 3, 3, C.red); P.ellipse(32, 37, 1, 1, '#f0a0a0');
  line(P, 24, 25, 24, 40, S.steelDark); line(P, 21, 46, 24, 40, C.yellow); line(P, 27, 46, 24, 40, C.yellow); line(P, 21, 46, 27, 46, C.yellow);
  // hand-held hose
  for (let i = 0; i <= 16; i++) P.r(36 + Math.round(4 * Math.sin((i / 16) * Math.PI)), 40 + i, 2, 1, '#5b6470');
  P.r(35, 55, 4, 4, S.steel); P.r(35, 55, 4, 1, S.steelLight);
}
const deconWall = (d, upper) => {
  if (upper) faceUpperHD(d); else faceLowerHD(d);
  const h = upper ? 32 : 22;
  for (let y = 0; y < h; y += 8) for (let x = 0; x < 32; x += 8) {
    d.r(x, y, 8, 8, '#dcecf0'); d.r(x, y, 7, 1, '#f3fafb'); d.r(x, y, 1, 7, '#f3fafb'); d.r(x + 7, y, 1, 8, '#b3cfd7'); d.r(x, y + 7, 8, 1, '#b3cfd7');
  }
  if (upper) vgrad(d, 0, 0, 32, 5, '#8fa9b1', '#dcecf0', 0.5);
  else { d.r(0, 0, 32, 6, '#7fb0bf'); d.r(0, 0, 32, 1, '#a5cad5'); d.r(0, 5, 32, 1, '#5f91a1'); d.r(0, 22, 32, 10, '#8fb0bb'); d.r(0, 22, 32, 1, '#c5dbe2'); d.r(0, 30, 32, 2, '#64858f'); }
};
/** Orange spine boards and splints on a rack, 2 x 2 tiles. */
function spineScene(P0) {
  const P = withBox(P0);
  const board = (x, c) => {
    P.r(x + 2, 7, 13, 49, '#0b0f1e', 0.15);
    P.r(x + 2, 4, 9, 1, tone(c, -0.45)); P.r(x + 1, 5, 11, 1, tone(c, -0.45));
    panel(P, x, 6, 13, 47, c, { outline: tone(c, -0.45), light: tone(c, 0.3) });
    for (const y of [9, 19, 29, 39, 47]) { P.r(x + 2, y, 2, 4, tone(c, -0.4)); P.r(x + 9, y, 2, 4, tone(c, -0.4)); }
    P.r(x + 5, 8, 3, 42, tone(c, 0.18));
  };
  board(4, '#e8883a'); board(20, '#e9a53a'); board(36, '#e8883a');
  P.r(2, 17, 50, 3, S.steelDark); P.r(2, 17, 50, 1, S.steelLight); P.r(2, 43, 50, 3, S.steelDark); P.r(2, 43, 50, 1, S.steelLight);
  // cervical collars on pegs
  for (const [y, c] of [[9, '#f5f7f9'], [23, '#dfe9ef'], [37, '#f5f7f9']]) { P.ellipse(57.5, y + 5, 5.5, 5, '#5f7d8f'); P.ellipse(57.5, y + 5, 4.6, 4.1, c); P.ellipse(57.5, y + 5.5, 2.4, 2.2, '#8fa6b3'); P.r(56, y - 1, 2, 3, S.steelDeep); }
}

// ---- Curtains -----------------------------------------------------------------------------------
/** The curtain between two bays, seen end-on: its ceiling rail on the left, the pleated fabric falling away beside it. */
function curtainStrip(d, y0, y1) {
  const pleat = [K.dark, K.base, K.light, K.light, K.base, K.base, K.base, K.dark];
  for (let y = y0; y <= y1; y++) {
    const c = pleat[y & 7];
    const w = (y & 7) === 0 || (y & 7) === 7 ? 11 : 12; // soft scallops along the edge
    d.r(11 + w, y, 5, 1, '#0b0f1e', 0.12);
    d.r(10, y, w, 1, tone(c, -0.05));
    d.r(18, y, w - 8, 1, K.dark, 0.35);
    d.p(9 + w, y, K.deep);
    d.r(8, y, 1, 1, S.steelDeep); d.r(9, y, 1, 1, '#ffffff'); d.r(10, y, 1, 1, S.steelLight); d.r(11, y, 1, 1, S.steelDark);
  }
}
/** A curtain drawn across the front of a bay (fills the tile, so two join up). */
function curtainFront(d) {
  softShadow(d, 17, 30, 16, 2, 0.18);
  for (let x = 0; x < 32; x++) {
    const k = x % 8;
    const c = k < 1 ? K.deep : k < 3 ? K.base : k < 5 ? K.light : k < 7 ? K.base : K.dark;
    d.r(x, 6, 1, 22, c);
    d.r(x, 28, 1, k < 4 ? 1 : 2, K.deep);
  }
  d.r(0, 3, 32, 4, K.mesh);
  for (let x = 1; x < 32; x += 2) d.p(x, 5, '#a9c0d1');
  d.r(0, 7, 32, 1, K.dark, 0.7);
  d.r(0, 0, 32, 3, S.steelDark); d.r(0, 0, 32, 1, S.steelLight); d.r(0, 1, 32, 1, S.steel);
}

// ---- Station and desk counters --------------------------------------------------------------------
function counter(d) {
  softShadow(d, 16, 30, 17, 2);
  d.r(0, 0, 32, 13, N.top);
  speckle(d, 0, 2, 32, 9, ['#d6dce2', '#f1f4f6'], 16, 181);
  d.r(0, 0, 32, 1, N.topHi); d.r(0, 11, 32, 2, N.topLo);
  d.r(0, 13, 32, 16, N.front);
  d.r(0, 13, 32, 1, '#28333f', 0.5);
  d.r(0, 15, 32, 1, N.frontHi);
  d.r(15, 16, 1, 11, N.frontLo); d.r(16, 16, 1, 11, N.frontHi);
  d.r(0, 19, 32, 3, R.red); d.r(0, 19, 32, 1, R.light); d.r(0, 21, 32, 1, R.dark);
  d.r(0, 27, 32, 3, N.kick);
}
const monitorBack = (d, x) => {
  panel(d, x, 0, 16, 10, '#3a4350', { outline: S.ink }); d.r(x + 2, 2, 12, 6, '#4a5466'); d.r(x + 2, 2, 12, 1, '#5b6470'); d.r(x + 6, 10, 4, 2, '#3a4350');
};
/** The counter's side runs, seen from above; side 'l' or 'r' (the outer edge). */
function sideRun(d, side) {
  const l = side === 'l';
  const x = l ? 0 : 12;
  d.r(x, 0, 20, 32, N.top);
  speckle(d, x + 2, 0, 16, 32, ['#d6dce2', '#f1f4f6'], 14, 183);
  d.r(x, 0, 1, 32, N.topHi); d.r(x + 18, 0, 2, 32, N.topLo);
  d.r(x + 20, 0, 3, 32, '#0b0f1e', 0.12);
  d.r(x, 0, 20, 1, '#9aa5b1'); d.r(x, 1, 20, 1, N.topHi);
  d.r(l ? x : x + 19, 0, 1, 32, '#9aa5b1');
}

// ---- Equipment --------------------------------------------------------------------------------
function rail(d, x, y0, y1, lit) {
  const c = lit ? S.steelLight : S.steel;
  d.r(x, y0, 3, y1 - y0 + 1, tone(c, -0.35)); d.r(x + 1, y0 + 1, 1, y1 - y0 - 1, c);
  for (let y = y0 + 4; y < y1; y += 5) d.p(x + 1, y, tone(c, -0.25));
}
/** Overhead surgical light on its ceiling arm, 2 x 2 tiles, drawn over people. */
function lightScene(P0) {
  const P = withBox(P0);
  P.r(44, 0, 5, 10, S.steelDark); P.r(44, 0, 1, 10, S.steelLight); P.r(48, 0, 1, 10, S.steelDeep);
  ball(P, 46.5, 11, 5, 4, S.steel, S.steelDeep);
  for (let k = 0; k < 4; k++) line(P, 44, 10 + k, 24, 20 + k, k === 0 ? S.steelLight : k === 3 ? S.steelDeep : S.steel);
  P.ellipse(25, 35, 20, 13, '#0b0f1e', 0.16);
  P.ellipse(23, 31, 20, 13, S.steelDeep);
  P.ellipse(23, 30.4, 19, 12, S.steel);
  P.ellipse(22.4, 29.8, 17.5, 10.6, S.steelLight);
  P.ellipse(23, 30.4, 14, 8, '#c5ccd3');
  for (const [x, y] of [[23, 25], [32, 28], [32, 33], [23, 36], [14, 33], [14, 28]]) { P.ellipse(x, y, 3.6, 2.6, '#f4dfa0'); P.ellipse(x - 0.3, y - 0.3, 2.4, 1.7, '#fffbe6'); }
  P.ellipse(23, 30.5, 3, 2.2, S.steelDeep); P.ellipse(22.7, 30, 2, 1.4, S.steelLight);
}
function ventilator(d, upper) {
  const P = at(d, 0, upper ? 0 : 32);
  softShadow(P, 17, 60, 13, 3);
  P.r(7, 33, 18, 22, S.steelDeep);
  panel(P, 7, 30, 18, 24, '#d8dee4', { outline: S.steelDeep, light: '#f3f6f8' }); // body
  panel(P, 9, 34, 8, 7, '#e3f1f6', { outline: S.steelDark }); P.r(10, 38, 6, 2, '#8fc4dc'); // humidifier chamber
  P.r(19, 34, 4, 2, C.teal); P.r(19, 38, 4, 2, S.steelDark); P.r(9, 44, 14, 1, S.steelDark); P.r(9, 47, 14, 1, S.steelDark);
  P.r(5, 54, 22, 3, S.steelDark); P.r(5, 54, 22, 1, S.steelLight);
  wheel(P, 4, 57); wheel(P, 24, 57);
  // screen on top
  panel(P, 4, 12, 24, 19, '#2f3a4a', { outline: S.ink, light: '#4d5a6d' });
  P.r(6, 14, 20, 13, '#08131c');
  for (let i = 0; i < 14; i++) { P.p(7 + i, 18 - ((i % 7) < 4 ? 2 : 0), '#f2d45c'); P.p(7 + i, 22 + Math.round(1.6 * Math.sin(i / 1.2)), '#5ccff0'); P.p(7 + i, 26 - ((i % 7) < 4 ? (i % 7) / 2 : 0), '#53e08a'); }
  P.r(22, 15, 3, 2, '#f2d45c'); P.r(22, 19, 3, 2, '#5ccff0'); P.r(22, 23, 3, 2, '#53e08a');
  P.r(6, 28, 3, 1, '#53e08a'); P.r(22, 28, 3, 1, '#ff6b6b');
  // breathing circuit: two corrugated hoses on a support arm
  P.r(26, 6, 2, 30, S.steelDark); P.r(26, 6, 1, 30, S.steelLight);
  for (let i = 0; i < 26; i++) {
    const x = 25 + Math.round(4.5 * Math.sin((i / 26) * Math.PI));
    P.r(x + 1, 10 + i, 2, 1, i % 2 ? '#a9cfe0' : '#e8f4fb');
    P.r(x - 3, 9 + i, 2, 1, i % 2 ? '#8fb0d9' : '#c9daf0', i < 4 ? 1 : 0);
  }
}
/** Portable X-ray machine, 2 x 2 tiles: drive unit, column, arm and tube head. */
function xrayScene(P0) {
  const P = withBox(P0);
  softShadow(P, 35, 60, 27, 3.5, 0.25);
  // tube head on the arm (left), collimator light
  P.r(8, 5, 36, 5, S.steelDark); P.r(8, 5, 36, 1, S.steelLight); P.r(8, 6, 36, 2, S.steel);
  panel(P, 2, 2, 16, 11, '#e4e9ed', { outline: S.steelDeep, light: '#ffffff' });
  panel(P, 5, 12, 10, 7, '#4a5466', { outline: S.ink });
  for (let i = 0; i < 9; i++) P.r(6 - Math.floor(i / 3), 19 + i, 8 + Math.floor(i / 3) * 2, 1, '#ffe9a0', 0.22 - i * 0.02);
  // column
  panel(P, 38, 1, 8, 36, S.steel, { outline: S.steelDeep, light: S.steelLight }); for (let y = 6; y < 32; y += 4) P.r(43, y, 2, 1, S.steelDeep);
  // body
  panel(P, 22, 30, 38, 25, '#e4e9ed', { outline: S.steelDeep, light: '#ffffff', dark: '#c3cbd3' });
  P.r(23, 45, 36, 4, C.teal); P.r(23, 45, 36, 1, C.tealLight);
  panel(P, 47, 20, 14, 13, '#2f3a4a', { outline: S.ink }); P.r(49, 22, 10, 8, '#9fc0cc'); // console showing a chest film
  P.r(51, 23, 2, 5, '#2b3b46'); P.r(55, 23, 2, 5, '#2b3b46');
  P.r(26, 33, 9, 9, '#c3cbd3'); P.box(26, 33, 9, 9, S.steelDark); P.r(27, 34, 2, 7, '#5b6470'); P.r(30, 34, 2, 7, '#5b6470'); // detector slots
  P.r(38, 34, 7, 2, '#e9c46a');
  P.r(59, 34, 4, 2, S.steelDark); P.r(61, 34, 2, 8, S.steelDark); // push handle
  P.r(18, 52, 8, 4, S.steelDeep);
  for (const x of [28, 50]) { P.ellipse(x, 57, 5, 5, S.ink); P.ellipse(x, 57, 2.4, 2.4, S.steel); }
  P.ellipse(20, 58, 3, 3, S.ink); P.ellipse(20, 58, 1.2, 1.2, S.steelDark);
}
/** CT scanner, 3 x 3 tiles: the ring with its table sliding out toward the viewer. */
function ctScene(P0) {
  const P = withBox(P0);
  softShadow(P, 50, 66, 46, 5, 0.3);
  softShadow(P, 50, 90, 17, 3.5, 0.25);
  // gantry with rounded shoulders
  for (let y = 4; y < 66; y++) {
    const inset = y < 12 ? Math.round(10 - Math.sqrt(64 - (12 - y) * (12 - y)) * 1.1 + 1) : 3;
    const x = Math.max(3, inset);
    P.r(x, y, 96 - x * 2, 1, S.steelDeep);
    P.r(x + 1, y, 94 - x * 2, 1, y < 6 ? '#ffffff' : '#e6ebef');
    P.r(x + 1, y, 3, 1, '#ffffff'); P.r(92 - x, y, 3, 1, '#c3ccd4');
  }
  P.r(3, 58, 90, 8, '#7d8794'); P.r(3, 58, 90, 1, S.steelDeep); P.r(3, 65, 90, 1, S.ink);
  P.ellipse(48, 34, 27, 25, '#c9d2da'); P.ellipse(47.4, 33.4, 26, 24, '#f3f6f8');
  P.ellipse(48, 34, 20, 19, S.steelDeep); P.ellipse(48, 34.6, 18.6, 17.4, '#2c3646'); P.ellipse(48, 36, 15, 14, '#161e2a');
  for (let a = 0; a < 40; a++) { const t = (a / 40) * Math.PI * 2; P.p(Math.round(48 + 22.6 * Math.cos(t)), Math.round(34 + 21 * Math.sin(t)), a % 2 ? '#7cc4ff' : '#a9d8f5'); }
  P.r(47, 15, 3, 1, '#ff6b6b'); P.r(28, 34, 2, 1, '#ff6b6b'); P.r(67, 34, 2, 1, '#ff6b6b'); // laser lights
  for (const x of [8, 78]) { panel(P, x, 20, 10, 16, '#46566e', { outline: S.ink }); P.r(x + 2, 22, 6, 5, '#9fdcf0'); P.r(x + 2, 29, 2, 2, '#53e08a'); P.r(x + 6, 29, 2, 2, '#e9c46a'); P.r(x + 2, 32, 6, 2, '#ff6b6b'); }
  // table: cradle, white pad, head rest, base
  P.r(41, 78, 15, 11, '#5d6773'); P.r(41, 78, 3, 11, S.steelDark); P.r(38, 88, 21, 4, S.steelDeep); P.r(38, 88, 21, 1, S.steel);
  P.r(36, 38, 25, 44, S.steelDeep); P.r(37, 38, 23, 42, S.steel); P.r(37, 38, 1, 42, S.steelLight);
  P.r(39, 38, 19, 40, '#f5f7f9'); P.r(55, 38, 3, 40, '#d9e0e6'); P.r(39, 38, 19, 7, '#0b0f1e', 0.3);
  P.r(39, 45, 19, 3, '#0b0f1e', 0.12);
  P.r(39, 56, 19, 3, K.dark); P.r(39, 56, 19, 1, K.light); P.r(39, 68, 19, 3, K.dark); P.r(39, 68, 19, 1, K.light);
  P.r(37, 80, 23, 3, S.steelDark); P.r(37, 80, 23, 1, S.steelLight);
}
/** Automated medication cabinet, 2 x 2 tiles: screen, drawers, tall glass door. */
function medsScene(P0) {
  const P = withBox(P0);
  softShadow(P, 34, 60, 31, 3);
  panel(P, 1, 6, 62, 53, '#cfd7de', { outline: S.steelDeep, light: '#eef2f5', dark: '#aab4be' });
  P.r(2, 7, 60, 3, '#eef2f5');
  P.r(1, 56, 62, 3, S.steelDeep);
  // left: screen and small drawers
  panel(P, 5, 11, 22, 14, '#2f3a4a', { outline: S.ink }); P.r(7, 13, 18, 10, '#cfe9f5'); P.r(7, 13, 18, 2, R.red); for (const y of [17, 19, 21]) P.r(9, y, 10 - (y % 4), 1, '#5f7d8f'); P.r(21, 18, 3, 3, '#53b06f');
  P.r(5, 27, 22, 3, '#4a5466'); for (let x = 6; x < 26; x += 3) P.r(x, 28, 2, 1, '#9aa5b1'); // keyboard
  for (let y = 32; y < 55; y += 6) for (const x of [5, 16]) { panel(P, x, y, 11, 6, '#dfe5ea', { outline: S.steelDark, light: '#ffffff' }); P.r(x + 4, y + 3, 3, 1, S.steelDeep); P.p(x + 8, y + 2, y % 4 ? '#53e08a' : '#ff6b6b'); }
  // right: glass door with bottles and boxes
  panel(P, 31, 11, 28, 44, '#8fa9b8', { outline: S.steelDeep });
  P.r(33, 13, 24, 40, '#dcebf2');
  const cols = ['#e8883a', '#f5f7f9', '#4a7fb0', '#e9c46a', '#62b06f', '#d9a3a3'];
  for (let s = 0; s < 4; s++) {
    const y = 22 + s * 10;
    for (let k = 0; k < 6; k++) { const h = 4 + ((k * 3 + s) % 4); P.r(34 + k * 4, y - h, 3, h, cols[(k + s * 2) % 6]); P.r(34 + k * 4, y - h, 3, 1, k % 2 ? '#ffffff' : '#5b6470'); }
    P.r(33, y, 24, 1, S.steelDark); P.r(33, y + 1, 24, 1, '#b3c7d2');
  }
  for (let i = 0; i < 20; i++) P.r(52 - i, 15 + i * 1, 3, 1, '#ffffff', 0.3);
  P.r(33, 30, 1, 8, S.steelDeep);
}
const monitorOn = (d, x, y, w, h) => { panel(d, x, y, w, h, '#2f3a4a', { outline: S.ink, light: '#4d5a6d' }); d.r(x + 2, y + 2, w - 4, h - 4, '#0a1512'); };

const upperBase = (d, c, r) => (r === 0 ? faceUpperHD(d) : emLower(d));
const ART = {
  'em-hall': hd((d) => hallFloor(d)),
  'em-hall-b': hd((d) => hallFloor(d, 191)),
  'em-hall-c': hd((d) => hallFloor(d, 223)),
  'em-bay': hd((d) => { vinyl(d, '#d3dce4', '#e4eaef', '#bccad5', 123); seam(d, '#e4ebf0', '#bccad4'); }),
  'em-wait': hd((d) => {
    // two-tone carpet tile
    d.r(0, 0, 32, 32, '#6f6a72');
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if ((x * 3 + y) % 7 === 0) d.p(x, y, '#66616a', 0.7);
    speckle(d, 0, 0, 32, 32, ['#7b757e', '#625d66', '#8a6d70', '#77717a'], 90, 125);
    d.r(0, 31, 32, 1, '#5f5a63', 0.6); d.r(31, 0, 1, 32, '#5f5a63', 0.6);
  }),
  'em-trauma': hd(traumaFloor),
  ...pictureArtHD('em-zone', 3, 4, zoneScene),
  'em-amb': hd(ambFloor),
  'em-ct-floor': hd((d) => { vinyl(d, '#c9d6d8', '#dbe5e6', '#b3c4c7', 127); seam(d, '#dbe5e6', '#b3c3c6'); }),
  'em-decon': hd(deconFloor),
  'em-decon-drain': hd((d) => {
    deconFloor(d);
    d.ellipse(16, 16, 9, 9, '#6a8c98'); d.ellipse(16, 16, 8, 8, S.steel); d.ellipse(16, 16, 7, 7, S.steelDark);
    for (let y = 10; y < 23; y += 3) d.r(12, y, 8, 1, S.ink);
    d.r(12, 9, 6, 1, S.steelLight);
  }),
  'em-line-v': hd((d) => { hallFloor(d); tape(d, 'ns'); }),
  'em-line-h': hd((d) => { hallFloor(d); tape(d, 'ew'); }),
  'em-line-t': hd((d) => { hallFloor(d); tape(d, 'sew'); }),
  'em-line-l': hd((d) => { hallFloor(d); tape(d, 'ne'); }),
  'em-line-r': hd((d) => { hallFloor(d); tape(d, 'nw'); }),
  'em-line-up': hd((d) => { hallFloor(d); tape(d, 'ns', true); }),
  'em-line-track': hd((d) => { traumaFloor(d); track(d); tape(d, 'ns'); }),
  'em-track': hd((d) => { traumaFloor(d); track(d); }),
  'em-trauma-up': hd((d) => { traumaFloor(d); tape(d, 'ns', true); }),
  'em-amb-v': hd((d) => { ambFloor(d); tape(d, 'ns'); }),
  'em-amb-up': hd((d) => { ambFloor(d); tape(d, 'ns', true); }),
  // painted lines on either side of a parked stretcher
  'em-park-head': hd((d) => { ambFloor(d); d.r(0, 4, 32, 3, '#eef1f3', 0.8); d.r(14, 4, 3, 28, '#eef1f3', 0.8); }),
  'em-park-foot': hd((d) => { ambFloor(d); d.r(14, 0, 3, 28, '#eef1f3', 0.8); }),
  'em-exit-l': hd((d) => exitDoor(d, 0)),
  'em-exit-m': hd((d) => exitDoor(d, 1)),
  'em-exit-r': hd((d) => exitDoor(d, 2)),

  'em-lower': hd(emLower),
  'em-lower-rail': hd(bumper),
  'em-gas': hd((d) => {
    emLower(d);
    plateHD(d, 3, 0, 26, 15, '#e3e8ed', S.steelDark);
    d.r(4, 1, 24, 1, '#ffffff', 0.8);
    for (const [cx, c] of [[8.5, '#3f9f5a'], [16, '#e8c547'], [23.5, '#f3f5f7']]) { ball(d, cx, 7, 2.8, 2.8, c); d.ellipse(cx, 7, 0.9, 0.9, '#2a2f38'); d.r(Math.round(cx - 1.5), 11, 3, 1, '#5b6470'); }
  }),
  'em-suction': hd((d) => {
    emLower(d);
    panel(d, 8, 0, 16, 4, '#e3e8ed', { outline: S.steelDark });
    d.r(10, 8, 13, 13, '#0b0f1e', 0.14);
    d.r(9, 7, 13, 13, '#e8f4fb'); d.r(9, 14, 13, 6, '#d98a7e', 0.85); d.r(9, 14, 13, 1, '#efb3aa');
    d.box(9, 7, 13, 13, '#8fb5c9'); for (let y = 9; y < 19; y += 3) d.r(18, y, 3, 1, '#8fb5c9'); d.r(11, 8, 1, 11, '#ffffff', 0.7);
    panel(d, 8, 4, 15, 4, C.blue, { outline: '#1e3d5c', light: '#7fa9d9' });
    line(d, 22, 5, 26, 8, '#dcebf0'); line(d, 26, 8, 27, 16, '#dcebf0'); line(d, 27, 16, 24, 19, '#dcebf0');
  }),
  'em-glass-upper': hd((d) => glass(d, true)),
  'em-glass-lower': hd((d) => glass(d, false)),
  'em-glass-end-ul': hd((d) => glass(d, true, 'l')),
  'em-glass-end-ll': hd((d) => glass(d, false, 'l')),
  'em-glass-end-ur': hd((d) => glass(d, true, 'r')),
  'em-glass-end-lr': hd((d) => glass(d, false, 'r')),
  'em-glass-head-l': hd((d) => glassHead(d, 'l')),
  'em-glass-head-m': hd((d) => glassHead(d, 'm')),
  'em-glass-head-r': hd((d) => glassHead(d, 'r')),
  'em-front-glass': hd((d) => {
    d.r(0, 0, 32, 32, C.capDark); d.r(0, 0, 32, 1, C.cap);
    vgrad(d, 0, 8, 32, 16, '#c4e4f3', '#9fcde4');
    d.r(0, 8, 32, 2, S.steelDark); d.r(0, 8, 32, 1, S.steel); d.r(0, 22, 32, 2, S.steelDark);
    d.r(0, 13, 32, 3, R.red, 0.75);
    d.r(14, 8, 4, 16, S.steelDark); d.r(14, 8, 1, 16, S.steel);
    d.r(0, 24, 32, 8, '#0b0f1e', 0.25);
  }),
  ...pictureArtHD('em-board', 7, 2, boardScene, upperBase),
  ...pictureArtHD('em-resus-wall', 3, 2, resusScene, upperBase),
  ...pictureArtHD('em-sign', 3, 1, signScene, (d) => faceUpperHD(d)),
  ...pictureArtHD('em-gowns', 3, 2, gownsScene, upperBase),
  ...pictureArtHD('em-shower', 2, 2, showerScene, (d, c, r) => deconWall(d, r === 0)),
  ...pictureArtHD('em-spine', 2, 2, spineScene, upperBase),
  'em-decon-upper': hd((d) => deconWall(d, true)),
  'em-decon-lower': hd((d) => deconWall(d, false)),
  'em-timer': hd((d) => {
    faceUpperHD(d);
    d.r(3, 10, 28, 13, '#0b0f1e', 0.16);
    panel(d, 2, 8, 28, 13, '#232a36', { outline: '#11151c', light: '#465062' });
    d.r(4, 10, 24, 9, '#1a0d0d');
    text(d, 7, 12, '04:32', '#ff5a4a');
    d.r(7, 12, 18, 5, '#ff5a4a', 0.08);
  }),
  'em-radio': hd((d) => {
    faceUpperHD(d);
    d.r(5, 7, 24, 21, '#0b0f1e', 0.16);
    panel(d, 3, 5, 25, 21, '#3a4350', { outline: S.ink, light: '#5b6675' });
    for (let y = 8; y < 18; y += 2) d.r(6, y, 9, 1, '#1f2633'); // speaker
    d.r(17, 8, 8, 5, '#c5e8b0'); d.r(18, 10, 5, 1, '#3f6f3a');
    for (const [x, c] of [[17, '#ff6b6b'], [20, '#e9c46a'], [23, '#53e08a']]) d.r(x, 15, 2, 2, c);
    panel(d, 6, 20, 8, 4, S.steel, { outline: S.steelDeep });
    // handset on a coiled cord
    for (let i = 0; i < 9; i++) d.p(16 + i, 22 + (i % 2), '#141822');
    panel(d, 24, 18, 6, 9, '#20252e', { outline: '#0f1319' });
    d.r(9, 1, 1, 5, S.steelDeep); d.p(9, 0, '#ff6b6b');
  }),
  'em-iso-gauge': hd((d) => {
    faceUpperHD(d);
    // yellow precaution card and the room-pressure gauge
    d.r(3, 9, 13, 18, '#0b0f1e', 0.14);
    panel(d, 2, 7, 13, 18, '#e9c46a', { outline: '#8a6a22', light: '#f7e0a0' });
    d.ellipse(8.5, 12, 3, 3, '#3a3320'); d.ellipse(8.5, 12, 1.8, 1.8, '#e9c46a'); d.r(4, 17, 9, 1, '#3a3320'); d.r(4, 19, 7, 1, '#6b5a2a'); d.r(4, 21, 8, 1, '#6b5a2a');
    d.r(19, 10, 11, 12, '#0b0f1e', 0.14);
    panel(d, 18, 8, 11, 12, '#e3e8ed', { outline: S.steelDark, light: '#ffffff' });
    d.r(20, 10, 7, 4, '#0a1512'); d.r(21, 11, 2, 1, '#53e08a'); d.r(24, 11, 1, 2, '#53e08a'); d.r(26, 11, 1, 2, '#53e08a');
    d.r(20, 16, 2, 2, '#53e08a'); d.r(24, 16, 2, 2, '#5b2020');
  }),
  'em-ct-warn': hd((d) => {
    faceUpperHD(d);
    d.r(6, 7, 22, 22, '#0b0f1e', 0.14);
    panel(d, 5, 5, 22, 22, '#e9c46a', { outline: '#8a6a22', light: '#f7e0a0' });
    // radiation trefoil
    for (let y = 7; y < 25; y++) for (let x = 7; x < 25; x++) {
      const dx = x - 15.5, dy = y - 15.5, r = Math.hypot(dx, dy);
      const a = ((Math.atan2(dy, dx) * 180) / Math.PI + 360 + 30) % 120;
      if (r <= 2 || (r > 3 && r <= 8.2 && a < 60)) d.p(x, y, '#5a2a63');
    }
  }),
  'em-wait-screen': hd((d) => {
    faceUpperHD(d);
    d.r(2, 9, 29, 18, '#0b0f1e', 0.16);
    panel(d, 1, 7, 29, 18, '#2a3140', { outline: '#141822', light: '#46505f' });
    d.r(3, 9, 25, 14, '#14324a'); d.r(3, 9, 25, 4, R.red);
    d.r(5, 10, 12, 1, '#ffe9e4');
    for (const [y, w, c] of [[15, 9, '#53e08a'], [18, 13, '#e9c46a'], [21, 6, '#ff8a7a']]) { d.r(5, y, 5, 1, '#cfe3ee'); d.r(12, y, w, 1, c); }
  }),
  'em-lightbox': hd((d) => {
    faceUpperHD(d);
    d.r(3, 6, 27, 23, '#0b0f1e', 0.16);
    panel(d, 2, 4, 28, 23, S.steel, { outline: S.steelDeep, light: S.steelLight });
    for (const x of [4, 16]) { d.r(x, 6, 12, 18, '#dff1fa'); d.r(x + 1, 7, 10, 16, '#26343f'); }
    // a chest film and a forearm film
    d.ellipse(8, 14, 1.8, 5, '#0f171d'); d.ellipse(12, 14, 1.8, 5, '#0f171d'); d.r(9, 8, 2, 13, '#9fb8c4'); for (let y = 10; y < 19; y += 2) { d.r(6, y, 3, 1, '#7f98a4', 0.7); d.r(11, y, 3, 1, '#7f98a4', 0.7); } d.ellipse(10.5, 17, 2, 2, '#b3c9d3');
    d.r(20, 8, 2, 9, '#c5d6de'); d.r(23, 8, 2, 9, '#b0c4ce'); d.r(19, 17, 7, 2, '#c5d6de'); for (let x = 19; x < 26; x += 2) d.r(x, 19, 1, 3, '#b0c4ce'); d.p(24, 12, '#26343f'); d.p(23, 13, '#26343f');
  }),

  'em-curtain-top': hd((d) => {
    d.r(7, 8, 6, 4, S.steelDeep); d.r(7, 8, 6, 1, S.steelLight); // wall bracket
    curtainStrip(d, 12, 31);
  }),
  'em-curtain-mid': hd((d) => curtainStrip(d, 0, 31)),
  'em-curtain-end': hd((d) => {
    softShadow(d, 17, 27, 9, 2.5, 0.2);
    curtainStrip(d, 0, 9);
    // the near edge hangs to the floor
    for (let x = 9; x < 22; x++) { const k = (x - 9) % 6; d.r(x, 10, 1, 16, k < 1 ? K.deep : k < 3 ? K.light : k < 5 ? K.base : K.dark); d.r(x, 26, 1, k < 3 ? 1 : 2, K.deep); }
    d.r(8, 8, 14, 3, S.steelDark); d.r(8, 8, 14, 1, S.steelLight); d.r(9, 11, 13, 2, K.mesh);
    d.r(21, 11, 1, 15, K.deep);
  }),
  'em-curtain-front': hd(curtainFront),
  'em-curtain-rail': hd((d) => { // the empty ceiling rail across the rest of the bay front
    d.r(0, 0, 32, 3, S.steelDark); d.r(0, 0, 32, 1, S.steelLight); d.r(0, 1, 32, 1, S.steel);
    d.r(0, 4, 32, 1, '#0b0f1e', 0.06);
    for (let x = 4; x < 32; x += 8) d.r(x, 3, 1, 1, S.steelDeep);
  }),

  'em-counter': hd((d) => { counter(d); d.r(5, 3, 9, 6, '#ffffff'); d.r(5, 9, 9, 1, '#9aa5b1'); d.r(6, 4, 6, 1, '#8fa6b8'); d.r(6, 6, 7, 1, '#b9c6d1'); d.r(18, 5, 8, 4, C.blue); d.r(18, 5, 8, 1, '#7fa9d9'); d.r(20, 7, 4, 1, '#ffffff'); }),
  'em-counter-pc': hd((d) => { counter(d); monitorBack(d, 8); }),
  'em-counter-phone': hd((d) => { counter(d); panel(d, 5, 3, 11, 7, '#3a4350', { outline: S.ink }); d.r(6, 3, 3, 6, '#5b6675'); for (let y = 5; y < 9; y += 2) for (let x = 10; x < 15; x += 2) d.p(x, y, '#dde2e7'); d.ellipse(23, 6, 3, 3, '#8f2e2a'); d.ellipse(22.6, 5.6, 2, 2, '#5a3a26'); }),
  'em-counter-l': hd((d) => { counter(d); d.r(0, 0, 1, 13, N.topHi); d.r(0, 13, 1, 17, N.frontHi); panel(d, 4, 2, 12, 7, '#f5f7f9', { outline: '#9aa5b1' }); d.r(6, 4, 7, 1, R.red); d.r(6, 6, 5, 1, '#b9c6d1'); }),
  'em-counter-r': hd((d) => { counter(d); d.r(30, 0, 2, 13, N.topLo); d.r(30, 13, 2, 17, N.frontLo); d.ellipse(14, 6, 4, 3, '#3f8f4f'); d.ellipse(12.6, 4.8, 2, 1.6, '#62b06f'); d.r(12, 8, 5, 3, '#c9724a'); }),
  'em-side-l': hd((d) => sideRun(d, 'l')),
  'em-side-r': hd((d) => sideRun(d, 'r')),

  // trauma stretcher: same sizes as the shared bed (the patient is drawn on it), steel frame, red pads
  'em-bed-head': hd((d) => {
    panel(d, 2, 0, 28, 6, '#5b6675', { outline: S.ink, light: '#8794a5' });
    d.r(10, 2, 12, 2, R.red);
    d.r(3, 6, 26, 26, S.steelDeep); d.r(5, 6, 22, 26, '#f3f6f9'); d.r(5, 6, 1, 26, '#ffffff'); d.r(25, 6, 2, 26, '#dce3ea');
    panel(d, 7, 7, 17, 9, '#ffffff', { outline: '#b8c3ce', dark: '#e2e8ee' }); d.r(10, 11, 11, 1, '#e2e8ee');
    rail(d, 0, 11, 31, true); rail(d, 29, 11, 31, false);
  }),
  'em-bed-foot': hd((d) => {
    softShadow(d, 18, 29, 16, 3, 0.25);
    d.r(3, 0, 26, 21, S.steelDeep); d.r(5, 0, 22, 20, '#f3f6f9'); d.r(25, 0, 2, 20, '#dce3ea');
    d.r(4, 3, 24, 16, '#c9574d'); d.r(4, 3, 24, 2, '#f4f7fa'); d.r(4, 5, 24, 1, '#dd8a80'); d.r(4, 5, 2, 14, '#dd8a80'); d.r(25, 5, 3, 14, '#a83f38');
    for (const x of [12, 19]) d.r(x, 8, 1, 11, '#a83f38');
    panel(d, 2, 19, 28, 7, '#5b6675', { outline: S.ink, light: '#8794a5' }); d.r(10, 22, 12, 1, R.red);
    for (const x of [4, 25]) { d.r(x, 26, 3, 4, '#2a2f38'); d.r(x + 1, 26, 1, 1, '#5b6470'); }
    rail(d, 0, 0, 12, true); rail(d, 29, 0, 12, false);
  }),
  ...pictureArtHD('em-light', 2, 2, lightScene),
  'em-vent-upper': hd((d) => ventilator(d, true)),
  'em-vent-lower': hd((d) => ventilator(d, false)),
  'em-xray-ul': hd((d) => xrayScene(at(d, 0, 0))),
  'em-xray-ur': hd((d) => xrayScene(at(d, 32, 0))),
  'em-xray-ll': hd((d) => xrayScene(at(d, 0, 32))),
  'em-xray-lr': hd((d) => xrayScene(at(d, 32, 32))),
  'em-ultrasound': hd((d) => {
    softShadow(d, 17, 29, 11, 2.5);
    d.r(14, 16, 4, 10, S.steelDark); d.r(14, 16, 1, 10, S.steelLight);
    d.r(7, 25, 18, 3, S.steelDeep); d.r(7, 25, 18, 1, S.steel); wheel(d, 5, 27); wheel(d, 23, 27);
    panel(d, 5, 14, 22, 6, '#dfe5ea', { outline: S.steelDeep, light: '#ffffff' });
    for (let x = 8; x < 20; x += 3) d.r(x, 16, 2, 1, x % 2 ? '#7cc4ff' : S.steelDark); d.ellipse(22.5, 17, 1.6, 1.4, '#3a4350');
    panel(d, 5, 0, 20, 14, '#2f3a4a', { outline: S.ink, light: '#4d5a6d' });
    d.r(7, 2, 16, 10, '#05090d');
    for (let y = 0; y < 9; y++) for (let x = -Math.floor(y * 0.75) - 1; x <= Math.floor(y * 0.75) + 1; x++) if ((x * 7 + y * 5) % 3) d.p(15 + x, 3 + y, y > 2 && y < 6 && Math.abs(x) < 2 ? '#10161c' : '#8fa3b0'); // the sector image
    d.r(28, 12, 2, 5, '#e8edf1'); d.r(28, 17, 1, 7, '#3a4350'); d.r(27, 24, 2, 1, '#3a4350'); // probe and cable
    d.r(2, 13, 3, 5, '#7cc4ff'); d.r(2, 13, 3, 1, '#ffffff'); // gel
  }),
  'em-infuser': hd((d) => {
    softShadow(d, 17, 29, 9, 2);
    for (const [x, y] of [[8, 28], [24, 28], [12, 29], [20, 29]]) { line(d, 16, 25, x, y, S.steelDeep); d.r(x - 1, y, 2, 2, S.ink); }
    d.r(15, 1, 2, 25, S.steelDark); d.r(15, 1, 1, 25, S.steelLight); d.r(6, 1, 20, 1, S.steelDark); d.r(6, 0, 20, 1, S.steelLight);
    for (const [x, c, l] of [[5, '#a83238', '#cf6a66'], [21, '#a83238', '#cf6a66']]) { d.r(x, 3, 7, 10, tone(c, -0.35)); d.r(x + 1, 3, 5, 9, c); d.r(x + 1, 3, 1, 9, l); d.r(x + 2, 6, 3, 3, '#f5f7f9'); d.r(x + 3, 13, 1, 5, c); } // blood bags
    panel(d, 9, 14, 14, 9, '#e3e8ed', { outline: S.steelDeep, light: '#ffffff' }); d.r(11, 16, 6, 3, '#1a0d0d'); d.r(12, 17, 3, 1, '#ff6b6b'); d.r(19, 16, 2, 2, '#e8883a'); d.r(11, 20, 10, 1, R.red);
  }),
  'em-supply': hd((d) => {
    cartBody(d, '#e3bd58', '#8a6a22', '#fae6ae');
    panel(d, 6, 1, 9, 6, '#f5f7f9', { outline: '#9aa5b1' }); d.r(8, 3, 5, 1, R.red);
    panel(d, 17, 2, 8, 5, '#8fc7c2', { outline: '#4d8a84' }); d.r(26, 1, 2, 5, '#4a7fb0');
  }),
  'em-ecg': hd((d) => {
    softShadow(d, 17, 29, 12, 2.5);
    d.r(7, 14, 2, 13, S.steelDark); d.r(7, 14, 1, 13, S.steelLight); d.r(23, 14, 2, 13, S.steelDeep);
    d.r(6, 22, 20, 3, S.steel); d.r(6, 22, 20, 1, S.steelLight); d.r(6, 24, 20, 1, S.steelDeep); panel(d, 9, 18, 12, 5, C.blue, { outline: '#1e3d5c' });
    wheel(d, 5, 27); wheel(d, 23, 27);
    panel(d, 4, 7, 24, 9, '#dfe5ea', { outline: S.steelDeep, light: '#ffffff' });
    d.r(6, 9, 13, 6, '#fbe9e4'); for (let x = 6; x < 19; x += 3) d.r(x, 9, 1, 6, '#f0b8ae'); trace(d, 6, 12, 13, '#1f2633', 4, 0.5); // the paper strip
    d.r(21, 10, 2, 2, '#53b06f'); d.r(24, 10, 2, 2, '#e0524a'); d.r(21, 13, 5, 1, S.steelDark);
    panel(d, 10, 0, 14, 8, '#2f3a4a', { outline: S.ink }); d.r(12, 2, 10, 4, '#0a1512'); trace(d, 12, 4, 10, '#53e08a', 3, 0.4);
    for (const [x, c] of [[1, '#e0524a'], [2, '#53b06f'], [3, '#e9c46a']]) line(d, 5, 10 + x, x, 19 + x, c); // leads
  }),
  'em-suture': hd((d) => {
    softShadow(d, 17, 29, 12, 2.5);
    d.r(15, 12, 3, 15, S.steelDark); d.r(15, 12, 1, 15, S.steelLight); d.r(6, 26, 20, 2, S.steelDeep); wheel(d, 4, 27); wheel(d, 24, 27);
    d.r(4, 13, 26, 2, '#0b0f1e', 0.12);
    panel(d, 2, 5, 28, 9, S.steelLight, { outline: S.steelDark });
    d.r(4, 7, 24, 5, '#7aa6c8'); d.r(4, 7, 24, 1, '#a9c8e0');
    line(d, 6, 10, 11, 8, '#f5f7f9'); line(d, 6, 8, 11, 10, '#f5f7f9'); d.r(14, 8, 5, 3, '#ffffff'); d.r(14, 10, 5, 1, '#c9d3dc'); d.r(21, 8, 6, 1, '#f5f7f9'); d.r(21, 10, 4, 1, R.red);
  }),
  'em-gown-cart': hd((d) => {
    softShadow(d, 17, 29, 13, 2.5);
    panel(d, 4, 3, 24, 25, '#dfe5ea', { outline: S.steelDeep, light: '#ffffff' });
    d.r(4, 3, 24, 3, S.steelLight);
    panel(d, 6, 0, 9, 5, '#a9dcf3', { outline: '#4f8fb0' }); d.r(9, 1, 3, 1, '#ffffff'); // gloves
    panel(d, 17, 0, 9, 5, '#8fc7c2', { outline: '#4d8a84' }); d.r(20, 1, 3, 1, '#ffffff');
    for (const [y, c] of [[8, '#e9cf6a'], [15, '#e9cf6a'], [22, '#7aa6c8']]) { panel(d, 6, y, 20, 6, '#eef2f5', { outline: S.steelDark }); d.r(8, y + 1, 16, 2, c); d.r(8, y + 1, 16, 1, tone(c, 0.3)); d.r(14, y + 4, 4, 1, S.steelDeep); }
    wheel(d, 5, 27); wheel(d, 23, 27);
  }),
  // ambulance cot: yellow frame, dark mattress, orange straps
  'em-cot-head': hd((d) => {
    d.r(7, 0, 18, 3, '#d9a62f'); d.r(7, 0, 18, 1, '#f5d272'); d.r(4, 3, 24, 29, '#b8862a'); d.r(4, 3, 1, 29, '#f5d272');
    d.r(6, 4, 20, 28, '#39465a'); d.r(6, 4, 1, 28, '#566680'); d.r(24, 4, 2, 28, '#2b3547');
    d.r(9, 7, 15, 9, '#0b0f1e', 0.2); panel(d, 8, 6, 15, 8, '#f5f7f9', { outline: '#8f9dab', dark: '#dde4ea' }); d.r(11, 10, 9, 1, '#dde4ea');
    d.r(6, 18, 20, 1, '#2b3547');
    d.r(5, 22, 22, 4, '#e8883a'); d.r(5, 22, 22, 1, '#f7b77a'); d.r(5, 25, 22, 1, '#a8571f'); panel(d, 14, 21, 5, 6, S.steel, { outline: S.steelDeep });
    for (const x of [1, 28]) { d.r(x, 12, 3, 20, '#b8862a'); d.r(x + 1, 13, 1, 19, '#f5d272'); }
  }),
  'em-cot-foot': hd((d) => {
    softShadow(d, 18, 29, 15, 3, 0.28);
    d.r(4, 0, 24, 21, '#b8862a'); d.r(4, 0, 1, 21, '#f5d272');
    d.r(6, 0, 20, 19, '#39465a'); d.r(6, 0, 1, 19, '#566680'); d.r(24, 0, 2, 19, '#2b3547');
    d.r(5, 4, 22, 4, '#e8883a'); d.r(5, 4, 22, 1, '#f7b77a'); d.r(5, 7, 22, 1, '#a8571f'); panel(d, 14, 3, 5, 6, S.steel, { outline: S.steelDeep });
    panel(d, 8, 11, 16, 7, '#c9574d', { outline: '#7a2a28', light: '#dd8a80' }); d.r(9, 14, 14, 1, '#a83f38'); // folded blanket
    d.r(4, 19, 24, 3, '#d9a62f'); d.r(4, 19, 24, 1, '#f5d272');
    line(d, 7, 22, 23, 27, S.steelDark); line(d, 24, 22, 8, 27, S.steelDark); line(d, 7, 23, 23, 28, S.steelDeep); line(d, 24, 23, 8, 28, S.steelDeep);
    wheel(d, 4, 27); wheel(d, 24, 27);
    for (const x of [1, 28]) { d.r(x, 0, 3, 10, '#b8862a'); d.r(x + 1, 0, 1, 9, '#f5d272'); }
  }),
  'em-oxygen': hd((d) => {
    softShadow(d, 17, 29, 14, 2.5);
    for (const x of [4, 12, 20]) {
      d.r(x + 2, 1, 4, 4, S.steelDark); d.r(x + 1, 0, 6, 2, S.steelLight);
      d.r(x + 1, 4, 6, 1, '#1f5a32'); d.r(x, 5, 8, 21, '#1f5a32'); d.r(x + 1, 5, 6, 20, '#3f9f5a'); d.r(x + 1, 5, 2, 20, '#7cc98f'); d.r(x + 6, 5, 1, 20, '#2f7f46'); d.r(x + 1, 11, 6, 4, '#f5f7f9'); d.r(x + 2, 12, 4, 1, '#3f9f5a');
    }
    for (const y of [9, 20]) { d.r(2, y, 28, 2, S.steelDark); d.r(2, y, 28, 1, S.steelLight); }
    d.r(2, 25, 28, 3, S.steelDeep); d.r(2, 25, 28, 1, S.steel); d.r(2, 8, 2, 18, S.steelDark); d.r(28, 8, 2, 18, S.steelDeep);
  }),
  ...pictureArtHD('em-ct', 3, 3, ctScene),
  'em-ct-desk': hd((d) => {
    softShadow(d, 17, 29, 14, 2.5);
    panel(d, 1, 12, 30, 16, N.front, { outline: '#28333f', light: N.frontHi }); d.r(1, 11, 30, 5, N.top); d.r(1, 11, 30, 1, N.topHi); d.r(1, 15, 30, 1, N.topLo); d.r(1, 21, 30, 2, R.red);
    for (const x of [2, 17]) { panel(d, x, 0, 13, 11, '#2f3a4a', { outline: S.ink }); d.r(x + 2, 2, 9, 7, '#0b1016'); d.ellipse(x + 6.5, 5.5, 3.4, 3, '#8fa3b0'); d.ellipse(x + 6.5, 5.5, 2.4, 2, x === 2 ? '#4a5a66' : '#5c6d79'); d.p(x + 6, 5, '#c9d8e0'); d.r(x + 5, 11, 3, 1, S.steelDark); }
    d.r(9, 13, 12, 1, '#7d8794');
  }),
  ...pictureArtHD('em-meds', 2, 2, medsScene),
  'em-chair': hd((d) => {
    softShadow(d, 17, 29, 16, 2.5);
    d.r(0, 24, 32, 2, S.steelDark); d.r(0, 24, 32, 1, S.steel);
    for (const x of [0, 16]) {
      panel(d, x + 2, 5, 12, 11, '#b0473f', { outline: '#5e1f1f', light: '#d0746a' }); d.r(x + 5, 8, 6, 1, '#c9625a');
      panel(d, x + 1, 16, 14, 7, '#c8574d', { outline: '#5e1f1f', light: '#e08f84' });
    }
    for (const x of [3, 27]) { d.r(x, 26, 2, 3, S.steelDeep); d.r(x - 1, 29, 4, 1, S.ink); }
  }),
  'em-bp-chair': hd((d) => {
    softShadow(d, 16, 29, 14, 2.5);
    // padded chair with an arm board
    panel(d, 3, 4, 16, 14, '#46708f', { outline: '#24425a', light: '#7199b5' }); panel(d, 3, 17, 16, 8, '#5583a3', { outline: '#24425a', light: '#8ab0c9' });
    d.r(5, 25, 2, 4, S.steelDeep); d.r(15, 25, 2, 4, S.steelDeep);
    panel(d, 0, 14, 5, 5, '#24425a', { outline: '#182d3e' }); panel(d, 17, 13, 9, 5, '#5583a3', { outline: '#24425a' });
    // blood-pressure machine on a pole
    d.r(26, 10, 2, 17, S.steelDark); d.r(26, 10, 1, 17, S.steelLight); d.r(22, 27, 9, 2, S.steelDeep);
    panel(d, 21, 0, 11, 12, '#dfe5ea', { outline: S.steelDeep, light: '#ffffff' }); d.r(23, 2, 7, 6, '#0a1512'); d.r(24, 3, 4, 1, '#ff8a7a'); d.r(24, 5, 3, 1, '#53e08a'); d.r(23, 9, 2, 1, '#53b06f');
    line(d, 25, 12, 22, 14, '#3a4350'); d.r(19, 13, 5, 3, '#2f3a4a');
  }),
  'em-scale': hd((d) => {
    softShadow(d, 17, 29, 11, 2.5);
    d.r(14, 4, 4, 21, S.steelDark); d.r(14, 4, 1, 21, S.steelLight); for (let y = 8; y < 22; y += 3) d.r(17, y, 2, 1, S.steelDeep);
    panel(d, 8, 0, 16, 8, '#e3e8ed', { outline: S.steelDeep, light: '#ffffff' }); d.r(10, 2, 12, 4, '#b9d8a8'); d.r(12, 3, 2, 2, '#2f4a2a'); d.r(15, 3, 2, 2, '#2f4a2a'); d.r(18, 3, 2, 2, '#2f4a2a');
    panel(d, 6, 20, 20, 9, '#5b6675', { outline: S.ink, light: '#8794a5' }); d.r(8, 22, 16, 4, '#46505f');
  }),
  'em-triage-desk': hd((d) => { counter(d); panel(d, 6, 1, 13, 9, '#f5f7f9', { outline: '#9aa5b1' }); d.r(8, 3, 8, 1, R.red); d.r(8, 5, 9, 1, '#b9c6d1'); d.r(8, 7, 6, 1, '#b9c6d1'); d.r(23, 2, 5, 8, '#e8f4fb'); d.r(23, 2, 5, 2, C.blue); }),
  'em-triage-pc': hd((d) => { counter(d); monitorBack(d, 5); d.r(24, 4, 4, 6, C.yellow); d.r(24, 4, 4, 1, '#f7e0a0'); }),
  'em-stool': hd((d) => {
    softShadow(d, 17, 28, 9, 2.5);
    for (const [x, y] of [[8, 27], [23, 27], [12, 29], [20, 29]]) { line(d, 16, 23, x, y, S.steelDeep); d.r(x - 1, y, 2, 2, S.ink); }
    d.r(15, 16, 2, 8, S.steelDark); ball(d, 16, 14, 9, 5, '#46566e'); d.ellipse(14, 12.5, 4, 1.6, '#6c7f9a');
  }),
  'em-tissue-table': hd((d) => {
    softShadow(d, 17, 29, 13, 2.5);
    d.r(5, 16, 2, 12, C.woodDeep); d.r(25, 16, 2, 12, C.woodDeep); panel(d, 3, 9, 26, 10, C.woodLight, { outline: C.woodDeep, light: '#dcc09a' }); d.r(4, 16, 24, 2, C.wood);
    panel(d, 6, 7, 10, 6, '#a9c9d3', { outline: '#5f8794' }); d.r(9, 3, 4, 4, '#ffffff'); d.r(10, 2, 2, 2, '#ffffff'); d.r(12, 4, 1, 3, '#d5dfe5');
    d.r(19, 10, 7, 4, '#ffffff'); d.r(20, 11, 5, 1, '#e0a08f'); d.r(20, 13, 4, 1, '#9fb0bc');
  }),
  'em-lamp': hd((d) => {
    softShadow(d, 17, 29, 8, 2);
    d.ellipse(16, 12, 15, 12, '#ffe9a0', 0.13);
    d.r(15, 13, 2, 13, '#6b5440'); d.r(15, 13, 1, 13, '#a88a68'); d.ellipse(16, 27, 6, 2, '#4a3a2c'); d.ellipse(15.6, 26.5, 5, 1.4, '#8a6d4f');
    for (let y = 0; y < 12; y++) { const w = 5 + Math.floor(y / 3); d.r(16 - w, 2 + y, w * 2, 1, y > 10 ? '#d9b05f' : '#f3dc9c'); d.p(16 - w, 2 + y, '#b8934a'); d.p(15 + w, 2 + y, '#b8934a'); d.r(17 - w, 2 + y, 2, 1, '#fff4cc'); }
  }),
  'em-wait-here': hd((d) => { // "stand here" footprints and line in front of the check-in desk
    hallFloor(d);
    d.r(0, 3, 32, 4, '#e0b94f'); d.r(0, 3, 32, 1, '#f2d684'); d.r(0, 6, 32, 1, '#b08d33');
    for (const x of [11, 21]) { d.ellipse(x, 17, 3, 5, '#e0b94f'); d.ellipse(x, 25, 2.4, 2.6, '#e0b94f'); }
  }),
  'em-leaflets': hd((d) => {
    softShadow(d, 17, 29, 11, 2.5);
    d.r(7, 2, 2, 26, S.steelDark); d.r(7, 2, 1, 26, S.steelLight); d.r(24, 2, 2, 26, S.steelDeep);
    const cols = ['#4a7fb0', '#e9c46a', '#62b06f', '#f5f7f9', '#c8574d', '#8fc7c2'];
    for (let r = 0; r < 3; r++) {
      const y = 1 + r * 8;
      for (let k = 0; k < 3; k++) { const c = cols[(k + r * 2) % 6]; d.r(9 + k * 5, y, 4, 7, c); d.r(9 + k * 5, y, 4, 1, tone(c, 0.3)); d.r(10 + k * 5, y + 2, 2, 1, '#ffffff', 0.8); }
      d.r(7, y + 5, 19, 3, S.steel); d.r(7, y + 5, 19, 1, S.steelLight); d.r(7, y + 7, 19, 1, S.steelDeep);
    }
    d.r(5, 27, 23, 2, S.steelDeep);
  }),
};

// ---------------------------------------------------------------------------------------------
// Map
// ---------------------------------------------------------------------------------------------
const f = createFloor({ id: 'em', W: 57, H: 29, tiles: TILES, art: ART });
const { F, deco, prop } = f;
f.solid();
const lower = F('em-lower');
const railed = F('em-lower-rail');
const hall = F('em-hall');
const cap = 'cap';

// ---- Front of house (x 1-13) ----------------------------------------------------------------
const fast = { x0: 1, x1: 7, door: 6 };
const staff = { x0: 9, x1: 13, door: 12 };
f.room({ ...fast, y0: 1, y1: 7, floor: F('em-bay'), lower });
f.room({ ...staff, y0: 1, y1: 7, floor: 'break-floor', lower });
f.faces(1, 13, 9, 'face-upper', railed);
f.open(1, 11, 13, 27, hall);
f.put('floor', 1, 11, hall);
for (let y = 20; y <= 26; y++) for (let x = 1; x <= 7; x++) f.put('floor', x, y, F('em-wait'));
// triage nook: a short wall with the triage desk below it
f.put('walls', 9, 20, cap); for (let x = 9; x <= 13; x++) f.put('walls', x, 20, cap);
f.faces(9, 13, 21, 'face-upper', lower);
for (let y = 23; y <= 27; y++) for (let x = 9; x <= 13; x++) f.put('floor', x, y, F('em-bay'));
f.elevator(2, 9);
f.door(fast.door, 8, hall);
f.door(staff.door, 8, hall);

// ---- Acute care (x 15-37) ---------------------------------------------------------------------
f.room({ x0: 15, x1: 37, y0: 1, y1: 7, floor: F('em-bay'), lower });
f.open(15, 8, 37, 19, hall);
f.open(14, 17, 14, 19, hall);
f.open(38, 17, 38, 19, hall);
// alcove headwalls (Bay 3 west, Bay 8 east) and the station wall
for (const [a, b, fl] of [[15, 19, 'em-bay'], [33, 37, 'em-bay'], [22, 30, 'em-hall']]) {
  for (let x = a; x <= b; x++) f.put('walls', x, 10, cap);
  f.faces(a, b, 11, 'face-upper', lower);
  f.open(a, 13, b, 15, F(fl));
}
// the walls between the three areas end at the main corridor: show their fronts
for (const x of [14, 38]) f.faces(x, x, 15, 'face-upper', lower);
// south rooms
const iso = { x0: 15, x1: 21, door: 20 };
const meds = { x0: 23, x1: 28, door: 27 };
const family = { x0: 30, x1: 37, door: 36 };
f.room({ ...iso, y0: 21, y1: 27, floor: F('em-bay'), lower });
f.room({ ...meds, y0: 21, y1: 27, floor: 'supply-floor', lower });
f.room({ ...family, y0: 21, y1: 27, floor: 'carpet', lower });
for (const r of [iso, meds, family]) f.door(r.door, 20, r === family ? 'carpet' : r === meds ? 'supply-floor' : F('em-bay'));

// ---- Resuscitation (x 39-55) ------------------------------------------------------------------
const trauma = [{ x0: 39, x1: 46, bed: 1, bx: 42 }, { x0: 48, x1: 55, bed: 2, bx: 52 }];
for (const t of trauma) {
  f.room({ x0: t.x0, x1: t.x1, y0: 1, y1: 8, floor: F('em-trauma'), lower });
  // glass front (rows 9-10) with a 3-wide sliding door in line with the bed
  f.open(t.x0, 9, t.x1, 10, F('em-trauma'));
  for (let x = t.x0; x <= t.x1; x++) {
    if (Math.abs(x - t.bx) <= 1) continue;
    const end = x === t.bx - 2 ? '-end-ul' : x === t.bx + 2 ? '-end-ur' : '-upper';
    f.put('walls', x, 9, F(`em-glass${end}`));
    f.put('walls', x, 10, F(`em-glass${end.replace('-ul', '-ll').replace('-ur', '-lr').replace('upper', 'lower')}`));
  }
  f.above(t.bx - 1, 9, F('em-glass-head-l')); f.above(t.bx, 9, F('em-glass-head-m')); f.above(t.bx + 1, 9, F('em-glass-head-r'));
}
f.faces(47, 47, 9, 'face-upper', lower); // the end of the wall between the trauma bays
f.open(39, 11, 55, 19, hall);
// west: a short wall with gowns and lead aprons; east: the CT alcove
for (let x = 39; x <= 44; x++) f.put('walls', x, 13, cap);
f.faces(39, 44, 14, 'face-upper', railed);
for (let x = 50; x <= 55; x++) f.put('walls', x, 13, cap);
f.faces(50, 55, 14, 'face-upper', lower);
f.open(50, 16, 55, 18, F('em-ct-floor'));
// ambulance vestibule: decontamination corner in the west, stretcher parking in the east
f.room({ x0: 39, x1: 55, y0: 21, y1: 27, floor: F('em-amb'), lower: railed });
for (let x = 39; x <= 42; x++) {
  f.put('walls', x, 21, F('em-decon-upper')); f.put('walls', x, 22, F('em-decon-lower'));
  for (let y = 23; y <= 25; y++) f.put('floor', x, y, F('em-decon'));
}
f.put('floor', 40, 24, F('em-decon-drain'));
f.open(46, 20, 48, 22, F('em-amb'));
for (const [x, e] of [[44, ''], [45, 'l'], [49, 'r'], [50, '']]) {
  f.put('floor', x, 21, F('em-amb')); f.put('floor', x, 22, F('em-amb'));
  f.put('walls', x, 21, F(e ? `em-glass-end-u${e}` : 'em-glass-upper'));
  f.put('walls', x, 22, F(e ? `em-glass-end-l${e}` : 'em-glass-lower'));
}
for (const [x, p] of [[46, 'l'], [47, 'm'], [48, 'r']]) { f.above(x, 20, f.S('door-header')); f.above(x, 21, F(`em-glass-head-${p}`)); }
// south wall: glass front and the ambulance doors
for (const x of [43, 44, 45, 49, 50, 51]) f.put('walls', x, 28, F('em-front-glass'));
for (const [x, p] of [[46, 'l'], [47, 'm'], [48, 'r']]) { f.put('walls', x, 28, 0); f.put('floor', x, 28, F(`em-exit-${p}`)); }
f.exit(46, 28, { w: 3, to: 'campus', arrival: 'from-em' });
f.spawn('from-campus', 47, 26, 'up');

// the red line: ambulance doors -> up the hall -> both trauma bays
for (let y = 20; y <= 27; y++) f.put('floor', 47, y, F(y === 24 || y === 21 ? 'em-amb-up' : 'em-amb-v'));
for (let y = 13; y <= 19; y++) f.put('floor', 47, y, F(y === 15 || y === 18 ? 'em-line-up' : 'em-line-v'));
for (let x = 43; x <= 51; x++) f.put('floor', x, 12, F(x === 47 ? 'em-line-t' : 'em-line-h'));
f.put('floor', 42, 12, F('em-line-l')); f.put('floor', 52, 12, F('em-line-r'));
for (const t of trauma) {
  f.put('floor', t.bx, 11, F('em-line-up'));
  for (const x of [t.bx - 1, t.bx, t.bx + 1]) f.put('floor', x, 9, F('em-track'));
  f.put('floor', t.bx, 9, F('em-line-track'));
  f.put('floor', t.bx, 10, F('em-trauma-up'));
  picture(f, 'em-zone', 3, 4, t.bx - 1, 4, 'floor');
}

// ---- Wall decorations -------------------------------------------------------------------------
// Fast Track and staff room
deco(3, 1, 'face-monitor'); deco(3, 2, F('em-gas')); deco(5, 1, F('em-lightbox')); deco(7, 1, 'face-sanitizer'); deco(1, 1, 'face-clock');
deco(10, 1, 'face-board'); deco(12, 1, 'face-clock');
// front hall
deco(5, 9, F('em-wait-screen')); deco(7, 9, 'face-sign'); picture(f, 'em-sign', 3, 1, 8, 9); deco(11, 9, 'face-sanitizer'); deco(13, 9, 'face-sign');
// triage nook
picture(f, 'em-sign', 3, 1, 10, 21); deco(9, 21, 'face-sanitizer'); deco(13, 21, 'face-clock');
// bays 4-7 along the north wall
const northBays = [15, 21, 27, 33].map((x0, i) => ({ x0, no: 4 + i }));
for (const { x0, no } of northBays) {
  deco(x0 + 2, 1, 'face-monitor'); deco(x0 + 2, 2, F('em-gas'));
  deco(x0 + 3, 2, F('em-suction'));
  deco(x0 + 4, 1, no % 2 ? 'face-sanitizer' : 'face-picture');
}
deco(15, 1, 'face-clock');
// bays 3 and 8
deco(16, 11, 'face-monitor'); deco(16, 12, F('em-gas')); deco(17, 12, F('em-suction')); deco(18, 11, 'face-sanitizer');
deco(35, 11, 'face-monitor'); deco(35, 12, F('em-gas')); deco(36, 12, F('em-suction')); deco(34, 11, 'face-sanitizer');
// the station wall: tracking board, ambulance radio, clock
picture(f, 'em-board', 7, 2, 23, 11);
deco(22, 11, F('em-radio')); deco(30, 11, 'face-clock');
// isolation, medication room, family room
deco(17, 21, 'face-monitor'); deco(17, 22, F('em-gas')); deco(19, 21, F('em-iso-gauge')); deco(18, 22, F('em-suction')); deco(21, 21, 'face-sanitizer');
deco(25, 21, 'face-board'); deco(28, 21, 'face-sanitizer');
deco(31, 21, 'face-picture'); deco(33, 21, 'face-clock'); deco(37, 21, 'face-sanitizer');
// trauma bays
for (const t of trauma) {
  picture(f, 'em-resus-wall', 3, 2, t.bx - 1, 1);
  deco(t.bx - 2, 1, F('em-timer'));
}
deco(46, 1, 'face-sanitizer'); deco(55, 1, 'face-sanitizer'); deco(49, 1, F('em-lightbox')); deco(45, 1, F('em-lightbox'));
// resus hall
picture(f, 'em-gowns', 3, 2, 39, 14); deco(42, 14, 'face-sanitizer');
deco(50, 14, F('em-ct-warn')); deco(55, 14, F('em-lightbox'));
// vestibule
picture(f, 'em-shower', 2, 2, 40, 21);
picture(f, 'em-spine', 2, 2, 53, 21); deco(51, 21, F('em-radio')); deco(52, 21, 'face-sanitizer'); deco(43, 21, 'face-sign'); deco(55, 21, 'face-clock');

// ---- Furniture ----------------------------------------------------------------------------------
// Fast Track
f.bed(3, 3, { bed: 10, place: 'Fast Track' });
prop(1, 3, 'sink'); prop(2, 3, F('em-stool')); prop(4, 3, F('em-suture')); prop(7, 3, F('em-supply')); prop(1, 7, 'visitor-chair'); prop(7, 7, 'bins');
// staff room
prop(9, 2, 'fridge-upper'); prop(9, 3, 'fridge-lower'); prop(10, 3, 'coffee'); prop(11, 3, 'microwave');
prop(10, 5, 'break-table'); prop(11, 5, 'break-chair'); prop(9, 7, 'couch-l'); prop(10, 7, 'couch-r'); prop(13, 7, 'plant');
// registration
for (const [x, t] of [[8, 'em-counter-l'], [9, 'em-counter-pc'], [10, 'em-counter'], [11, 'em-counter-r']]) prop(x, 13, F(t));
prop(1, 13, 'wheelchair'); prop(1, 14, 'wheelchair'); prop(13, 15, 'plant'); prop(7, 11, F('em-leaflets'));
for (const x of [3, 4, 5]) prop(x, 14, F('em-chair'));
for (const x of [9, 10]) f.put('floor', x, 15, F('em-wait-here'));
// waiting area
for (const y of [21, 23, 25]) for (const x of [2, 3, 5, 6]) prop(x, y, F('em-chair'));
prop(1, 20, 'plant'); prop(1, 26, 'vending-upper'); prop(1, 27, 'vending-lower'); prop(2, 27, 'water-cooler'); prop(7, 27, 'bins'); prop(4, 27, 'plant');
// triage nook
prop(9, 23, F('em-scale')); prop(13, 23, F('em-bp-chair')); prop(10, 25, F('em-triage-pc')); prop(11, 25, F('em-triage-desk')); prop(13, 27, 'wheelchair');

// curtains between bays 4-7 and across part of each front
for (const x of [20, 26, 32]) {
  prop(x, 2, F('em-curtain-top'));
  for (const y of [3, 4, 5, 6]) prop(x, y, F('em-curtain-mid'));
  prop(x, 7, F('em-curtain-end'));
}
const frontCurtain = (x0, x1, y, drawn) => { for (let x = x0; x <= x1; x++) { if (drawn.includes(x)) prop(x, y, F('em-curtain-front')); else f.above(x, y, F('em-curtain-rail')); } };
frontCurtain(15, 19, 7, [15]); frontCurtain(21, 25, 7, [24, 25]); frontCurtain(27, 31, 7, [27]); frontCurtain(33, 37, 7, [36, 37]);
const kit = [
  ['bedside-table', 'em-ecg', 'visitor-chair'],
  ['sink', 'em-ultrasound', 'em-stool'],
  ['bedside-table', 'em-supply', 'visitor-chair'],
  ['sink', 'em-suture', 'em-stool'],
];
const own = (t) => (t.startsWith('em-') ? F(t) : t);
northBays.forEach(({ x0, no }, i) => {
  const [a, b, c] = kit[i];
  prop(x0, 3, a); prop(x0 + 1, 3, 'iv-pole'); prop(x0 + 3, 3, own(b)); prop(x0 + 4, 3, own(c));
  f.bed(x0 + 2, 3, { bed: no, place: `Bay ${no}` });
});
// bays 3 and 8 beside the station
prop(15, 13, 'bedside-table'); f.bed(16, 13, { bed: 3, place: 'Bay 3' }); prop(17, 13, 'iv-pole'); prop(15, 14, 'visitor-chair');
prop(37, 13, 'bedside-table'); f.bed(35, 13, { bed: 8, place: 'Bay 8' }); prop(36, 13, 'iv-pole'); prop(37, 14, 'visitor-chair');
for (const x of [19, 33]) { prop(x, 12, F('em-curtain-top')); prop(x, 13, F('em-curtain-mid')); prop(x, 14, F('em-curtain-end')); }

// central station
['em-counter-l', 'em-counter-pc', 'em-counter', 'em-counter-pc', 'em-counter-phone', 'em-counter-pc', 'em-counter', 'em-counter-pc', 'em-counter-r'].forEach((t, i) => prop(22 + i, 16, F(t)));
prop(22, 15, F('em-side-l')); prop(30, 15, F('em-side-r'));
prop(23, 15, 'office-chair'); prop(27, 15, 'office-chair'); prop(29, 15, 'office-chair');
prop(29, 13, 'printer');

// main corridor and pit
prop(21, 19, 'linen-cart'); prop(31, 19, 'wow'); prop(35, 19, 'wheelchair'); prop(15, 19, 'plant');
// isolation
f.bed(17, 23, { bed: 9, place: 'Isolation' });
prop(15, 23, 'sink'); prop(16, 23, 'bedside-table'); prop(18, 23, 'iv-pole'); prop(15, 27, 'visitor-chair'); prop(18, 27, F('em-gown-cart')); prop(21, 27, 'bins');
// medication room
picture(f, 'em-meds', 2, 2, 23, 22, 'decor');
prop(25, 22, 'supply-upper'); prop(25, 23, 'supply-lower'); prop(23, 27, 'med-cart'); prop(24, 27, F('em-supply')); prop(28, 25, 'supply-upper'); prop(28, 26, 'supply-lower');
// family room
prop(30, 23, F('em-lamp')); prop(31, 23, 'couch-l'); prop(32, 23, 'couch-r'); prop(34, 23, 'plant'); prop(30, 27, 'plant'); prop(33, 26, F('em-tissue-table')); prop(32, 26, 'visitor-chair'); prop(34, 26, 'visitor-chair'); prop(37, 27, 'water-cooler');

// trauma bays: bed in the taped box, light overhead
for (const t of trauma) {
  f.bed(t.bx, 5, { bed: t.bed, place: `Trauma ${t.bed}`, head: F('em-bed-head'), foot: F('em-bed-foot') });
  picture(f, 'em-light', 2, 2, t.bx, 3, 'above');
  prop(t.bx - 2, 3, F('em-vent-upper')); prop(t.bx - 2, 4, F('em-vent-lower'));
  prop(t.bx + 2, 4, F('em-infuser'));
  prop(t.bx - 2, 6, F('em-ultrasound'));
}
prop(39, 2, 'supply-upper'); prop(39, 3, 'supply-lower'); prop(46, 3, 'sink'); prop(46, 4, 'crash-cart'); prop(39, 8, 'bins'); prop(46, 8, F('em-stool')); prop(39, 4, F('em-supply'));
prop(48, 2, 'supply-upper'); prop(48, 3, 'supply-lower'); prop(55, 3, 'sink'); prop(55, 4, 'crash-cart'); prop(55, 8, 'bins'); prop(48, 8, F('em-stool')); prop(48, 4, F('em-supply'));

// resus hall: portable X-ray and gown cart by the short wall, CT scanner opposite
prop(39, 16, F('em-gown-cart')); prop(40, 16, F('em-supply'));
prop(43, 15, F('em-xray-ul')); prop(44, 15, F('em-xray-ur')); prop(43, 16, F('em-xray-ll')); prop(44, 16, F('em-xray-lr'));
picture(f, 'em-ct', 3, 3, 51, 15, 'decor');
prop(55, 16, F('em-ct-desk')); prop(55, 17, 'office-chair');
prop(39, 11, 'plant'); prop(55, 11, 'plant');

// vestibule: decon curtain, parked ambulance cots, oxygen, backboards
prop(43, 22, F('em-curtain-top')); prop(43, 23, F('em-curtain-mid')); prop(43, 24, F('em-curtain-end'));
prop(39, 27, 'linen-cart'); prop(40, 27, 'bins');
for (const x of [51, 53, 55]) { f.put('floor', x, 24, F('em-park-head')); f.put('floor', x, 25, F('em-park-foot')); }
for (const x of [52, 54]) {
  prop(x, 24, F('em-cot-head')); prop(x, 25, F('em-cot-foot'));
}
prop(55, 27, F('em-oxygen')); prop(54, 27, F('em-gown-cart'));

// break up the repeating vinyl pattern
for (let y = 0; y < f.H; y++) for (let x = 0; x < f.W; x++) if (f.layers.floor[y][x] === hall) f.put('floor', x, y, [hall, F('em-hall-b'), F('em-hall-c')][(x * 7 + y * 5 + ((x * y) % 4)) % 3]);

// ---- Light, spawns, labels ------------------------------------------------------------------------
f.autoShade();
f.lights(9, 17, 36); f.lights(18, 3, 45); f.lights(15, 4, 12);
for (const t of trauma) for (const [x, y] of [[t.bx - 1, 6], [t.bx + 1, 6], [t.bx, 7]]) f.put('shade', x, y, 'light');

f.start(26, 14, 'up');
f.attending(26, 13, 'down');

f.label('Fast Track', 5.8, 8, 3);
f.label('Staff', staff.door - 1.5, 8, 4);
f.label('Check-In', 9.5, 9, 3);
f.label('Triage', 11.5, 21, 3);
f.label('Elevator', 2.2, 8, 3);
for (const { x0, no } of northBays) f.label(`Bay ${no}`, x0 + 2.5, 0, 4);
f.label('Bay 3', 17, 10, 4); f.label('Bay 8', 36, 10, 4);
f.label('Staff Station', 26.5, 10, 7);
for (const t of trauma) f.label(`Trauma ${t.bed}`, t.bx + 0.5, 0, 5);
f.label('CT Scanner', 53, 13, 5);
f.label('Isolation', iso.door - 2, 20); f.label('Medications', meds.door - 2, 20); f.label('Family Room', family.door - 2.5, 20);
f.label('Decontamination', 41, 20, 5);
f.label('Ambulance Entrance', 47.5, 20, 8);

// ---- People and things to look at (content/dialogue/em-world.json) ----------------------------------
f.person(25, 15, 'charge-nurse', { facing: 'down', counter: true });
f.person(17, 9, 'em-resident', { facing: 'right', walk: [18, 0] });
f.person(9, 12, 'registration-clerk', { facing: 'down', counter: true });
f.person(10, 24, 'triage-nurse', { facing: 'down', counter: true });
f.person(4, 22, 'waiting-visitor', { facing: 'down' });
f.person(24, 18, 'ed-tech', { facing: 'right', walk: [18, 0] });
f.person(51, 25, 'paramedic', { facing: 'left' });
f.person(45, 7, 'trauma-nurse', { facing: 'left' });
f.person(32, 14, 'em-student', { facing: 'left' });

f.look(23, 12, 'tracking-board', { w: 7 });
f.look(22, 12, 'ambulance-radio');
f.look(40, 22, 'decon-shower', { w: 2 });
f.look(53, 22, 'spine-boards', { w: 2 });
f.look(51, 16, 'ct-scanner', { w: 3, h: 2 });
f.look(43, 16, 'portable-xray', { w: 2 });
f.look(41, 15, 'gowns-aprons');
f.look(46, 4, 'crash-cart'); f.look(55, 4, 'crash-cart');
f.look(23, 23, 'med-cabinet', { w: 2 });
f.look(19, 22, 'isolation-sign');
f.look(5, 10, 'wait-screen');

f.write();
