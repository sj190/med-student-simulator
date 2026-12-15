// Surgery floor: a post-op surgical ward next to the operating rooms. The TEMPLATE floor: copy this file
// to start a new floor (see docs/FLOORS.md).
// Run:  node scripts/floors/surgery.mjs
// Output: public/assets/maps/surgery-floor.tmj and public/assets/tiles/surgery-props.png
//
// Layout, west -> east. North side: Elevator | Team room (Dr. Okoye) | OR entrance (open alcove with
// scrub sinks and the doors to OR 1 and OR 2) | Room 1 (beds 1-2) | Room 2 (beds 3-4) | OR viewing
// gallery (a big window onto an operation, 4 rows tall).
// South side: Nurses' station (open alcove) | Rooms 3-5 (beds 5-10) | Clean utility | Surgical family
// waiting (open alcove with the patient status screen).
// Rows: 0 cap, 1-2 north faces, 3-7 north rooms, 8 cap, 9-10 hallway wall face, 11-14 hallway,
//       15 cap, 16-17 south room faces, 18-22 south rooms, 23 cap.

import { createFloor } from '../lib/floor-kit.mjs';
import { C, hd, rand } from '../lib/pixels.mjs';
import { ball, line, panel, softShadow, speckle, tone, vgrad } from '../lib/hd.mjs';
import { faceLowerHD, faceUpperHD } from '../art/hospital-hd.mjs';
import { chairBack } from '../art/hospital-hd-more.mjs';
import { pictureArtHD } from '../lib/pictures.mjs';

// ---------------------------------------------------------------------------------------------
// Surgery's own tiles (surgery-props.png). APPEND ONLY once the map uses them. [name, blocks?]
// ---------------------------------------------------------------------------------------------
const TILES = [
  // floors
  ['surg-hall', false],
  ['surg-hall-stripe', false],
  ['postop-floor', false],
  ['or-floor', false],
  ['or-floor-line', false],
  ['team-carpet', false],
  // wall faces
  ['surg-face-lower', true],
  ['surg-face-lower-rail', true],
  ['or-door-ul', true],
  ['or-door-ur', true],
  ['or-door-ll', true],
  ['or-door-lr', true],
  ['or-sign', true],
  ['or-board-l', true],
  ['or-board-m', true],
  ['or-board-r', true],
  ['face-suction', true],
  // props
  ['scrub-sink', true],
  ['gurney-head', true],
  ['gurney-foot', true],
  ['vitals-monitor', true],
  ['scrubs-upper', true],
  ['scrubs-lower', true],
  ['hamper', true],
  ['ice-machine', true],
  ['instrument-cart', true],
  ['spirometer-table', true],
  // OR viewing gallery: the window is one 8x4-tile picture (gallery-c-r, c = 0..7, r = 0..3)
  ...Array.from({ length: 32 }, (_, i) => [`gallery-${i % 8}-${Math.floor(i / 8)}`, true]),
  ['gallery-floor', false],
  ['gallery-seat', true],
  ['status-screen-l', true],
  ['status-screen-r', true],
];

// surgical greens and steel
const G = { green: '#3f8f6f', light: '#6fb89a', pale: '#a9d6c2', dark: '#2c6b52', deep: '#1f4f3c' };
const S = { steel: '#b8c0c9', steelDark: '#7d8794', steelLight: '#e1e6eb', steelDeep: '#525c69', ink: '#1f2633' };

// All drawings below are full resolution (32 x 32 px per tile, see docs/ART.md).

/** A painter shifted by (ox, oy): draws one tile's slice of a picture that spans several tiles. */
function at(d, ox, oy = 0) {
  return {
    p: (x, y, c, a) => d.p(x - ox, y - oy, c, a),
    r: (x, y, w, h, c, a) => d.r(x - ox, y - oy, w, h, c, a),
    box: (x, y, w, h, c, a) => d.box(x - ox, y - oy, w, h, c, a),
    ellipse: (cx, cy, rx, ry, c, a) => d.ellipse(cx - ox, cy - oy, rx, ry, c, a),
    erase: (x, y) => d.erase(x - ox, y - oy),
  };
}

/** Adds box() to a picture painter (which only has p, r and ellipse) so panel() works on it. */
function withBox(P) {
  return {
    ...P,
    box: (x, y, w, h, c, a) => { P.r(x, y, w, 1, c, a); P.r(x, y + h - 1, w, 1, c, a); P.r(x, y, 1, h, c, a); P.r(x + w - 1, y, 1, h, c, a); },
  };
}

/** Tiny 3x5 capital letters for signs and screens. */
const FONT = {
  A: ['010', '101', '111', '101', '101'], C: ['111', '100', '100', '100', '111'], D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'], H: ['101', '101', '111', '101', '101'], I: ['1', '1', '1', '1', '1'],
  L: ['100', '100', '100', '100', '111'], N: ['1001', '1101', '1011', '1001', '1001'], O: ['111', '101', '101', '101', '111'],
  R: ['110', '101', '110', '101', '101'], S: ['111', '100', '111', '001', '111'], T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'], ' ': ['0', '0', '0', '0', '0'],
};
function text(d, x, y, s, c, a = 1) {
  for (const ch of s) {
    const g = FONT[ch];
    g.forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') d.p(x + i, y + j, c, a); }));
    x += g[0].length + 1;
  }
}

/** A small black caster. */
function wheel(d, x, y) {
  d.r(x, y, 4, 3, '#1f2633');
  d.r(x + 1, y, 2, 1, '#5b6470');
}

/** Speckled sheet vinyl (no seams), with a few longer chips. */
function vinyl(d, base, light, dark, seed) {
  d.r(0, 0, 32, 32, base);
  speckle(d, 0, 0, 32, 32, [light], 26, seed, 0.9);
  speckle(d, 0, 0, 32, 32, [dark], 26, seed + 7, 0.9);
  const rnd = rand(seed + 13);
  for (let i = 0; i < 6; i++) {
    const x = Math.floor(rnd() * 29);
    const y = Math.floor(rnd() * 32);
    d.r(x, y, 2 + Math.floor(rnd() * 2), 1, rnd() < 0.5 ? light : dark, 0.8);
  }
}

/** Low-pile carpet: a faint diagonal weave and scattered fibres. */
function carpet(d, base, weave, flecks, seed) {
  d.r(0, 0, 32, 32, base);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if ((x + y * 3) % 6 === 0) d.p(x, y, weave, 0.55);
  speckle(d, 0, 0, 32, 32, flecks, 90, seed);
}

/** Lower wall face with a sea-green wainscot (Surgery's wall colour), rows 10-21 above the baseboard. */
function surgLower(d) {
  faceLowerHD(d);
  d.r(0, 10, 32, 12, G.pale);
  speckle(d, 0, 13, 32, 8, ['#9dcdb8', '#b6dccb'], 16, 43, 0.8);
  d.r(0, 10, 32, 2, G.light); // chair-rail cap
  d.r(0, 10, 32, 1, '#8fd0b2');
  d.r(0, 12, 32, 1, '#93c6b0'); // shadow under the cap
  d.r(0, 20, 32, 2, '#8cc2aa');
  d.r(0, 21, 32, 1, '#000000', 0.08);
}

/** Steel handrail on brackets (same height as the shared hallway rail). */
function handrail(d) {
  d.r(0, 9, 32, 2, '#000000', 0.1);
  for (const x of [5, 25]) {
    d.r(x, 9, 2, 4, S.steelDeep);
    d.r(x - 1, 12, 4, 1, S.steelDark);
  }
  d.r(0, 5, 32, 4, S.steel);
  d.r(0, 5, 32, 1, S.steelDark);
  d.r(0, 6, 32, 1, S.steelLight);
  d.r(0, 8, 32, 1, S.steelDark);
  for (let x = 3; x < 32; x += 8) d.r(x, 6, 2, 1, '#ffffff', 0.8);
}

/** One leaf of the OR double doors (side 'l' or 'r'; upper or lower wall row). The leaves meet at the shared edge. */
function orDoor(d, side, upper) {
  const L = side === 'l';
  const X = (x, w = 1) => (L ? x : 32 - x - w); // mirror for the right leaf
  if (upper) faceUpperHD(d);
  else surgLower(d);
  const top = upper ? 8 : 0;
  const h = 32 - top;
  // steel frame (jamb lit on the left, shaded on the right)
  d.r(X(2, 30), top, 30, h, '#6b7682');
  d.r(X(2), top, 1, h, L ? S.steelLight : S.steelDeep);
  d.r(X(3, 2), top, 2, h, L ? S.steel : '#5d6773');
  d.r(X(5), top, 1, h, S.steelDeep);
  if (!L) d.r(30, top + 1, 2, h - 1, '#0b0f1e', 0.12); // frame shadow on the wall
  if (upper) {
    d.r(X(2, 30), 8, 30, 4, S.steel); // header
    d.r(X(2, 30), 8, 30, 1, S.steelLight);
    d.r(X(2, 30), 11, 30, 1, S.steelDeep);
  }
  // the leaf: brushed steel
  const py = upper ? 12 : 0;
  const ph = upper ? 20 : 26;
  const leaf = L ? '#a9bdc7' : '#9cb0bb';
  d.r(X(6, 26), py, 26, ph, leaf);
  for (const x of [10, 15, 21, 26]) d.r(X(x), py, 1, ph, tone(leaf, x % 2 ? 0.08 : -0.05), 0.8);
  d.r(X(6), py, 1, ph, L ? '#d4e2e8' : tone(leaf, -0.22));
  d.r(X(31), py, 1, ph, L ? '#4f5965' : '#c7d6dd'); // the seam where the leaves meet
  if (upper) {
    d.r(X(6, 26), 12, 26, 2, '#000000', 0.15); // shadow under the header
    // porthole window, with the bright OR behind it
    const cx = L ? 19 : 13;
    ball(d, cx, 22, 6, 6.5, S.steel, S.steelDeep);
    d.ellipse(cx, 22, 4.4, 4.9, '#3d5560');
    d.ellipse(cx, 22, 3.6, 4.1, '#bfe3ea');
    d.ellipse(cx - 0.6, 21, 2.4, 2, '#e8f7fa');
    d.p(cx - 2, 20, '#ffffff'); d.p(cx - 1, 19, '#ffffff');
  } else {
    // push plate near the meeting edge
    d.r(X(21, 7) + 1, 5, 7, 10, '#0b0f1e', 0.12);
    panel(d, X(21, 7), 4, 7, 10, S.steelLight, { outline: S.steelDark });
    // kick plate
    d.r(X(6, 26), 17, 26, 9, S.steel);
    d.r(X(6, 26), 17, 26, 1, S.steelLight);
    for (const y of [20, 23]) d.r(X(7, 24), y, 24, 1, '#ffffff', 0.25);
    d.r(X(6, 26), 25, 26, 1, S.steelDark);
    // threshold
    d.r(X(2, 30), 26, 30, 6, S.steel);
    d.r(X(2, 30), 26, 30, 1, S.steelLight);
    for (let x = 4; x < 30; x += 4) d.r(X(x, 2), 28, 2, 1, S.steelDark);
    d.r(X(2, 30), 31, 30, 1, S.steelDark);
  }
}

/** The OR schedule board, 96 px wide over 3 tiles (drawn in board coordinates). */
function orBoardScene(Q) {
  Q.r(5, 5, 88, 23, '#0b0f1e', 0.16); // shadow on the wall
  Q.r(4, 4, 88, 23, S.steelDark);
  Q.r(4, 4, 88, 1, S.steelLight);
  Q.r(4, 4, 1, 23, S.steelLight);
  Q.r(4, 26, 88, 1, S.steelDeep);
  Q.r(91, 4, 1, 23, S.steelDeep);
  Q.r(6, 6, 84, 19, '#1c2530');
  // header
  Q.r(6, 6, 84, 7, G.dark);
  Q.r(6, 6, 84, 1, G.green);
  text(Q, 9, 7, 'OR SCHEDULE', '#e8f4ee');
  for (const [x, c] of [[62, '#e9c46a'], [70, '#6fb89a'], [78, '#7cc4ff']]) { Q.r(x, 9, 2, 2, c); Q.r(x + 3, 9, 3, 1, '#a9d6c2'); }
  // four cases: room, procedure, surgeon, time, status chip
  const status = ['#6fb89a', '#e9c46a', '#7cc4ff', '#6fb89a'];
  for (let row = 0; row < 4; row++) {
    const y = 14 + row * 3;
    Q.r(8, y, 4, 2, '#f5f7f9'); // room
    Q.r(15, y, [16, 11, 18, 9][row], 2, '#a9b8c6'); // procedure
    Q.r(37, y, [10, 13, 8, 12][row], 2, '#dde2e7'); // surgeon
    Q.r(56, y, 3, 2, '#c9d2da'); Q.r(60, y, 3, 2, '#c9d2da'); // time
    Q.r(70, y, 18, 2, status[row]); // status
    Q.r(70, y, 2, 2, tone(status[row], 0.35));
  }
  for (const x of [13, 35, 53, 67]) Q.r(x, 13, 1, 12, '#2c3846');
  // glare on the glass
  for (let i = 0; i < 12; i++) Q.r(20 + i, 24 - i, 3, 1, '#ffffff', 0.06);
}

/** One section of a scrubs cabinet; shelves at the given rows, each with three folded stacks. */
function scrubsCabinet(d, top, shelves) {
  d.r(2, 0, 28, 32, '#5d6773');
  d.r(4, 0, 24, 32, '#454d59');
  d.r(2, 0, 1, 32, '#8e9aa6');
  d.r(29, 0, 1, 32, '#3b424e');
  if (top) {
    d.r(2, 0, 28, 4, '#8e9aa6');
    d.r(2, 0, 28, 1, '#b0bbc6');
    d.r(2, 3, 28, 1, '#3b424e');
    panel(d, 10, 0, 12, 3, '#f5f7f9', { outline: false }); // label strip
    d.r(12, 1, 8, 1, G.dark);
  }
  const piles = ['#4a9a8c', '#4a7fb0', G.green, '#7aa6c8', '#5b8fbf', '#3f8f6f'];
  const tags = ['#e9c46a', '#f5f7f9', '#d94b4b'];
  shelves.forEach((y, s) => {
    for (let k = 0; k < 3; k++) {
      const x = 5 + k * 8;
      const c = piles[(k + s * 2 + (top ? 0 : 1)) % piles.length];
      d.r(x + 1, y - 9, 7, 9, '#000000', 0.2); // shadow in the cabinet
      for (let f = 0; f < 3; f++) {
        const fy = y - 3 - f * 3;
        const fx = x + (f === 1 ? 1 : 0);
        d.r(fx, fy, 6, 3, c);
        d.r(fx, fy, 6, 1, tone(c, 0.28));
        d.r(fx + 5, fy, 1, 3, tone(c, -0.22));
        d.r(fx, fy + 2, 6, 1, tone(c, -0.14));
      }
    }
    d.r(2, y, 28, 2, S.steel);
    d.r(2, y, 28, 1, S.steelLight);
    for (let k = 0; k < 3; k++) d.r(7 + k * 8, y + 1, 2, 1, tags[k]); // size tags
  });
  if (!top) {
    d.r(2, 29, 28, 3, '#2a313d');
    d.r(2, 29, 28, 1, '#3b424e');
  }
}

/** Gurney side rail (x = left column, 3 px wide). */
function gurneyRail(d, x, y0, y1, lit) {
  const c = lit ? S.steelLight : S.steel;
  d.r(x, y0, 3, y1 - y0 + 1, tone(c, -0.35));
  d.r(x + 1, y0 + 1, 1, y1 - y0 - 1, c);
  for (let y = y0 + 4; y < y1; y += 5) d.p(x + 1, y, tone(c, -0.25));
}

/**
 * The gallery window: an operation seen through glass, 256x128 px, drawn once and cut into 8x4 tiles.
 * Left to right: anesthesia machine and anesthesiologist, the patient's head behind the drape screen,
 * surgeon and assistant at the sterile field, the scrub tech behind the instrument (mayo) stand.
 */
function galleryScene(P0) {
  const P = withBox(P0);
  const Wd = 256;
  const Ht = 128;
  // the room behind the glass: floor tiles, back wall, wall guard
  P.r(0, 0, Wd, Ht, '#a9bec7');
  speckle(P, 0, 38, Wd, 90, ['#a0b5bf', '#b3c6ce'], 220, 77);
  for (let y = 54; y < Ht; y += 18) { P.r(0, y, Wd, 1, '#98aeb8'); P.r(0, y + 1, Wd, 1, '#b7cad2'); }
  P.r(0, 0, Wd, 36, '#d6e3e8');
  P.r(0, 30, Wd, 6, '#b8c9d0');
  P.r(0, 30, Wd, 1, '#e6eef1');
  P.r(0, 36, Wd, 2, '#8ea4ae');
  // glass-front supply cabinets on the back wall
  for (const x of [10, 54, 194]) {
    panel(P, x, 6, 36, 23, '#c3cbd3', { outline: '#6b7682' });
    for (const gx of [x + 3, x + 18]) {
      P.r(gx, 9, 15, 17, '#dceaef');
      for (const sy of [14, 20]) P.r(gx, sy, 15, 1, '#9aa8b5');
      for (let i = 0; i < 4; i++) {
        P.r(gx + 1 + i * 3, 10 + (i % 2), 2, 4 - (i % 2), ['#e9c46a', '#7cc4ff', '#f5f7f9', '#d9a3a3'][(i + x) % 4]);
        P.r(gx + 2 + i * 3, 16, 2, 4, ['#8fc7c2', '#f5f7f9', '#a8d8f0', '#e9c46a'][(i + x) % 4]);
      }
      P.r(gx + 1, 9, 2, 17, '#ffffff', 0.35); // glass shine
    }
    P.r(x + 16, 15, 1, 4, '#525c69'); P.r(x + 19, 15, 1, 4, '#525c69'); // handles
  }
  // big wall monitor on a boom
  P.r(130, 0, 4, 7, '#7d8794');
  panel(P, 110, 6, 42, 23, '#20252e', { outline: '#11151c', light: '#3a4350' });
  P.r(112, 8, 38, 19, '#0b1a14');
  const ecg = [0, 0, 0, -1, 0, 0, 3, -6, 2, 0, 0, -1, -1, 0, 0, 0];
  for (let x = 113; x < 140; x++) P.p(x, 13 + ecg[(x - 113) % ecg.length], '#53e08a');
  for (let x = 113; x < 140; x++) P.p(x, 19 - Math.round(1.6 * Math.sin((x - 113) / 2)), '#5ccff0');
  for (let x = 113; x < 140; x++) P.p(x, 24 - Math.floor(((x - 113) % 9 < 4 ? (x - 113) % 9 : 8 - ((x - 113) % 9)) / 2), '#f2d45c');
  P.r(142, 10, 6, 3, '#53e08a'); P.r(142, 16, 6, 3, '#5ccff0'); P.r(142, 22, 4, 2, '#f2d45c');
  // anesthesia machine (left)
  P.ellipse(22, 101, 18, 3, '#0b0f1e', 0.18);
  panel(P, 6, 42, 32, 58, '#8e9aa6', { outline: '#4a5260', light: '#b0bbc6' });
  P.r(7, 43, 30, 3, '#c3cbd3');
  panel(P, 9, 47, 26, 17, '#2a2f38', { outline: '#11151c' }); // its screen
  P.r(11, 49, 22, 13, '#0b1510');
  for (let x = 12; x < 32; x++) P.p(x, 54 - ((x % 7) < 2 ? 3 : 0), '#53e08a');
  P.r(12, 58, 12, 1, '#5ccff0'); P.r(26, 57, 5, 3, '#f2d45c');
  for (const [x, c] of [[11, '#3f9f5a'], [15, '#e8c547'], [19, '#4a7fb0']]) { // flowmeters
    P.r(x, 67, 3, 13, '#e8f4fb'); P.r(x, 67, 3, 1, '#7d8794'); P.r(x, 79, 3, 1, '#7d8794');
    P.r(x, 72 + (x % 3), 3, 2, c);
  }
  panel(P, 25, 67, 9, 13, '#7a4fa0', { outline: '#4a2f63' }); // vaporizer
  P.r(27, 70, 5, 2, '#e3d4ee');
  P.r(9, 84, 12, 13, '#d3eef9'); P.box(9, 84, 12, 13, '#7d8794'); // bellows
  for (let y = 86; y < 96; y += 2) P.r(10, y, 10, 1, '#a9cfdd');
  P.r(24, 85, 11, 3, '#525c69'); P.r(24, 90, 11, 3, '#525c69');
  for (const x of [8, 32]) { P.r(x, 99, 4, 3, '#1f2633'); }
  // people behind the table (drawn first so the table covers their legs)
  const person = (x, y, gown, cap, skin, idleArms) => {
    const gd = tone(gown, -0.28);
    const gl = tone(gown, 0.18);
    P.r(x - 11, y + 20, 22, 2, gown);
    P.r(x - 12, y + 22, 24, 36, gown);
    P.r(x - 12, y + 22, 2, 36, gl);
    P.r(x - 10, y + 20, 20, 1, gl);
    P.r(x + 9, y + 22, 3, 36, gd);
    P.r(x - 1, y + 26, 2, 30, gd, 0.5); // gown seam / fold
    if (idleArms) {
      P.r(x - 16, y + 24, 4, 20, gown); P.r(x - 16, y + 24, 1, 20, gl); P.r(x - 16, y + 44, 4, 3, '#a9d3ea');
      P.r(x + 12, y + 24, 4, 20, gd); P.r(x + 12, y + 44, 4, 3, '#8fc0dc');
    }
    P.r(x - 3, y + 17, 6, 4, tone(skin, -0.15)); // neck
    P.ellipse(x, y + 10, 8.5, 9.5, tone(skin, -0.4));
    P.ellipse(x, y + 10, 7.5, 8.5, skin);
    P.ellipse(x + 3, y + 12, 3.5, 6, tone(skin, -0.12), 0.7);
    P.ellipse(x, y + 4, 9.5, 5.5, tone(cap, -0.35)); // bouffant cap
    P.ellipse(x, y + 4, 8.5, 4.6, cap);
    P.ellipse(x - 2.5, y + 2.5, 4, 1.8, tone(cap, 0.22));
    P.r(x - 6, y + 12, 12, 7, '#e8f4fb'); // mask
    P.r(x - 6, y + 12, 12, 1, '#ffffff');
    P.r(x - 5, y + 14, 10, 1, '#c6dce8'); P.r(x - 5, y + 16, 10, 1, '#c6dce8');
    P.r(x - 8, y + 13, 2, 1, '#c6dce8'); P.r(x + 6, y + 13, 2, 1, '#c6dce8');
    P.r(x - 4, y + 9, 2, 2, '#1f2633'); P.r(x + 2, y + 9, 2, 2, '#1f2633');
    P.p(x - 4, y + 9, '#ffffff', 0.6); P.p(x + 2, y + 9, '#ffffff', 0.6);
  };
  person(48, 30, '#4a7fb0', '#2f5f8a', '#c68642', true); // anesthesiologist
  person(100, 34, '#3f8f6f', '#2c6b52', '#e0ac69', false); // surgeon
  person(150, 34, '#3f8f6f', '#6f9cc8', '#8d5524', false); // assistant
  person(222, 30, '#3f8f6f', '#c9a24a', '#ffdbac', true); // scrub tech
  // the table: central column and base, blue drapes over the patient
  P.ellipse(130, 116, 54, 5, '#0b0f1e', 0.16);
  P.r(122, 96, 16, 16, '#5d6773'); P.r(122, 96, 3, 16, '#7d8794'); P.r(135, 96, 3, 16, '#4a5260');
  P.r(102, 110, 56, 5, '#4a5568'); P.r(102, 110, 56, 1, '#7d8794');
  P.r(44, 66, 160, 30, '#3f6f9f');
  P.r(44, 66, 160, 16, '#4f80b0'); // top of the table
  P.r(44, 66, 160, 1, '#7fa9d9');
  P.r(44, 82, 160, 1, '#2f5f8a');
  for (let x = 50; x < 204; x += 9) P.r(x, 83, 2, 13, '#36618c'); // folds hanging down the side
  for (let x = 44; x < 204; x++) P.r(x, 96, 1, (x % 9) < 5 ? 1 : 2, '#2f5a85'); // wavy hem
  P.r(44, 66, 2, 30, '#6f9fd0');
  // the patient's head on a pillow at the head end, breathing tube to the machine
  P.ellipse(56, 74, 9, 6, '#f4f7fa');
  P.ellipse(55, 72, 5.5, 5.5, '#b98a64');
  P.ellipse(55, 70, 5.5, 3.5, '#8fb5c9'); // cap
  P.r(58, 74, 6, 2, '#e8f4fb');
  for (let i = 0; i < 18; i++) P.p(58 - i, 76 - Math.round(i * 0.6) + (i % 3 === 0 ? 1 : 0), i % 2 ? '#a9cfdd' : '#d3eef9');
  // drape screen between the head and the field
  P.r(64, 50, 2, 34, '#7d8794'); P.r(64, 50, 1, 34, '#b8c0c9');
  P.r(58, 50, 18, 2, '#7d8794'); P.r(58, 50, 18, 1, '#b8c0c9');
  P.r(66, 52, 9, 30, '#5f8fc0'); P.r(66, 52, 9, 1, '#8fb5d9');
  for (const x of [68, 71]) P.r(x, 53, 1, 29, '#4f7fb0');
  // the sterile field: towels, antiseptic, a small incision, instruments
  P.r(106, 69, 44, 17, '#f4f7fa'); P.r(106, 85, 44, 1, '#c9d3dc');
  P.r(109, 71, 38, 13, '#8fb5c9'); P.r(109, 71, 38, 1, '#a9cfdd');
  P.r(118, 73, 20, 9, '#c4875a'); P.r(118, 73, 20, 1, '#d6a079');
  P.r(122, 77, 12, 1, '#8c3030');
  for (const [x, y] of [[110, 73], [141, 79], [112, 82]]) { P.r(x, y, 5, 1, '#dde2e7'); P.p(x + 5, y - 1, '#dde2e7'); P.p(x + 5, y + 1, '#dde2e7'); }
  P.ellipse(130, 78, 40, 12, '#ffffff', 0.1); // pool of light
  // gowned arms reaching onto the field, gloved hands
  const arm = (x0, y0, x1, y1, gown) => {
    for (let k = 0; k < 4; k++) line(P, x0 + k, y0, x1 + k, y1, k === 0 ? tone(gown, 0.15) : k === 3 ? tone(gown, -0.25) : gown);
    P.ellipse(x1 + 2, y1 + 1, 2.6, 2.2, '#e9dcb5');
    P.p(x1 + 1, y1, '#fff6dc');
  };
  arm(88, 58, 112, 74, '#3f8f6f'); arm(108, 58, 120, 72, '#3f8f6f');
  arm(140, 58, 136, 74, '#3f8f6f'); arm(158, 58, 146, 76, '#3f8f6f');
  // mayo stand with instruments over the foot of the table
  P.r(212, 72, 4, 34, '#7d8794'); P.r(212, 72, 1, 34, '#b8c0c9');
  P.r(204, 104, 22, 3, '#4a5568');
  P.r(197, 65, 40, 8, '#0b0f1e', 0.12);
  panel(P, 196, 62, 38, 9, '#c3cbd3', { outline: '#6b7682' });
  P.r(198, 64, 34, 5, '#8fb5c9');
  for (const x of [200, 205, 210, 215, 220, 226]) { P.r(x, 65, 1, 3, '#f5f7f9'); P.p(x, 64, '#dde2e7'); }
  P.r(224, 66, 6, 2, '#f5f7f9');
  // kick bucket on the floor
  P.ellipse(242, 110, 8, 3, '#0b0f1e', 0.15);
  P.r(234, 98, 15, 11, '#9aa5b1'); P.r(234, 98, 2, 11, '#c3cbd3'); P.r(246, 98, 3, 11, '#6b7682');
  P.ellipse(241.5, 98, 7.5, 2.5, '#6b7682'); P.ellipse(241.5, 98, 6, 1.6, '#4a5260');
  // surgical lights on ceiling arms
  for (const [x, y, r] of [[82, 18, 18], [176, 20, 16]]) {
    P.r(x - 1, 0, 3, y - 8, '#7d8794'); P.r(x - 1, 0, 1, y - 8, '#b8c0c9');
    P.ellipse(x + 2, y + 3, r, r * 0.62, '#0b0f1e', 0.15);
    P.ellipse(x, y, r, r * 0.62, '#9aa5b1');
    P.ellipse(x, y - 0.5, r - 1.5, r * 0.62 - 1.5, '#dde2e7');
    P.ellipse(x, y, r - 4, r * 0.62 - 3.5, '#f6f2e8');
    P.ellipse(x - 1, y - 0.5, r - 7, r * 0.62 - 5.5, '#fffbe0');
    P.r(x - 1, y - 1, 3, 3, '#9aa5b1'); // handle in the middle
  }
  // glass: tint, reflections, frame, mullion, sill
  P.r(0, 0, Wd, Ht, '#d3eef9', 0.16);
  for (const [x, w] of [[24, 8], [38, 3], [150, 10], [166, 3]]) for (let y = 6; y < 118; y++) P.r(x + Math.floor(y / 2), y, w, 1, '#ffffff', 0.1);
  P.r(0, 6, Wd, 3, '#0b0f1e', 0.12); // shadow under the top frame
  P.r(0, 0, Wd, 6, '#7d8794'); P.r(0, 0, Wd, 1, '#5d6773'); P.r(0, 1, Wd, 2, '#b8c0c9'); P.r(0, 5, Wd, 1, '#525c69');
  P.r(0, 0, 4, Ht, '#7d8794'); P.r(0, 0, 2, Ht, '#b8c0c9'); P.r(3, 6, 1, 112, '#525c69');
  P.r(Wd - 4, 0, 4, Ht, '#5d6773'); P.r(Wd - 4, 6, 1, 112, '#b8c0c9');
  P.r(126, 6, 4, 112, '#7d8794'); P.r(126, 6, 1, 112, '#b8c0c9'); P.r(129, 6, 1, 112, '#525c69');
  P.r(0, 118, Wd, 4, '#dde2e7'); P.r(0, 118, Wd, 1, '#ffffff'); // sill
  P.r(0, 122, Wd, 5, '#7d8794'); P.r(0, 122, Wd, 1, '#9aa5b1'); P.r(0, 127, Wd, 1, '#4a5568');
}

/** Family waiting status screen on a stand, 64 px wide over 2 tiles: each case's stage, colour coded. */
function statusScene(Q) {
  softShadow(Q, 34, 29, 13, 2.5);
  Q.r(30, 22, 4, 6, S.steelDark); Q.r(30, 22, 1, 6, S.steel); // stand
  Q.r(22, 27, 20, 2, S.steelDark); Q.r(22, 27, 20, 1, S.steel);
  wheel(Q, 21, 28); wheel(Q, 39, 28);
  panel(Q, 2, 0, 60, 23, '#20252e', { outline: '#11151c', light: '#3a4350', dark: '#15191f' });
  Q.r(4, 2, 56, 19, '#1b2433');
  Q.r(4, 2, 56, 7, G.dark);
  Q.r(4, 2, 56, 1, G.green);
  text(Q, 21, 3, 'STATUS', '#e8f4ee');
  // legend dots: pre-op, in the OR, recovery
  const stage = ['#e9c46a', G.light, '#7cc4ff'];
  stage.forEach((c, i) => Q.r(46 + i * 4, 5, 2, 2, c));
  // rows: patient number, then a 3-step progress bar
  const reached = [1, 2, 0, 1];
  for (let row = 0; row < 4; row++) {
    const y = 10 + row * 3;
    for (const x of [6, 10, 14]) Q.r(x, y, 3, 2, '#dde2e7');
    for (let s = 0; s < 3; s++) {
      const on = s <= reached[row];
      Q.r(22 + s * 12, y, 11, 2, on ? stage[s] : '#2f3b4a');
      if (on && s === reached[row]) Q.r(22 + s * 12, y, 2, 2, tone(stage[s], 0.4));
    }
  }
  for (let i = 0; i < 14; i++) Q.r(8 + i, 20 - i, 3, 1, '#ffffff', 0.05); // glare
}

const ART = {
  ...pictureArtHD('gallery', 8, 4, galleryScene),
  'gallery-floor': hd((d) => {
    carpet(d, '#3b4a5a', '#34424f', ['#34424f', '#465768', '#303d49'], 29);
    speckle(d, 0, 0, 32, 32, ['#52657a'], 14, 30, 0.8);
  }),
  'gallery-seat': hd((d) => chairBack(d, '#3f8f6f', '#2c6b52')),
  'status-screen-l': hd((d) => statusScene(at(d, 0))),
  'status-screen-r': hd((d) => statusScene(at(d, 32))),
  'surg-hall': hd((d) => {
    vinyl(d, '#d4e2dc', '#e4eee9', '#bfd1c9', 21);
    for (let i = 0; i < 7; i++) d.r(5 + i, 20 - i, 2, 1, '#ffffff', 0.07); // ceiling-light reflection
  }),
  'surg-hall-stripe': hd((d) => {
    vinyl(d, '#d4e2dc', '#e4eee9', '#bfd1c9', 21);
    // green way-finding stripe ("follow the green line to the ORs")
    d.r(0, 12, 32, 8, G.light);
    d.r(0, 12, 32, 1, '#8fd0b2');
    d.r(0, 19, 32, 1, G.green);
    speckle(d, 0, 13, 32, 6, ['#66ad8f', '#7cc2a5'], 14, 47);
  }),
  'postop-floor': hd((d) => {
    vinyl(d, '#dfe6ea', '#eef2f4', '#c9d3d9', 23);
    // one large square per tile: lit top-left edge, grout bottom-right
    d.r(0, 0, 32, 1, '#eef2f4', 0.8);
    d.r(0, 0, 1, 32, '#eef2f4', 0.8);
    d.r(0, 31, 32, 1, '#c2ccd3');
    d.r(31, 0, 1, 32, '#c2ccd3');
  }),
  'or-floor': hd((d) => {
    vinyl(d, '#cfdde3', '#e1ebef', '#b8c9d0', 25);
    d.r(0, 0, 32, 1, '#e1ebef', 0.6); // welded seam between the vinyl sheets
    d.r(0, 31, 32, 1, '#b8c9d0', 0.5);
  }),
  'or-floor-line': hd((d) => {
    vinyl(d, '#cfdde3', '#e1ebef', '#b8c9d0', 25);
    d.r(0, 0, 32, 1, '#e1ebef', 0.6);
    d.r(0, 31, 32, 1, '#b8c9d0', 0.5);
    // red line: "staff in scrubs only past this line"
    d.r(0, 12, 32, 6, C.red);
    d.r(0, 12, 32, 1, '#e87878');
    d.r(0, 17, 32, 1, C.redDark);
    speckle(d, 0, 13, 32, 4, ['#c94444', '#e06060'], 12, 53);
    speckle(d, 0, 13, 32, 4, ['#f0b0b0'], 4, 54, 0.6); // worn spots
  }),
  'team-carpet': hd((d) => carpet(d, '#4f6e66', '#46635c', ['#46635c', '#5a7b72', '#43605a', '#62857b'], 27)),
  'surg-face-lower': hd(surgLower),
  'surg-face-lower-rail': hd((d) => {
    surgLower(d);
    handrail(d);
  }),
  'or-door-ul': hd((d) => orDoor(d, 'l', true)),
  'or-door-ur': hd((d) => orDoor(d, 'r', true)),
  'or-door-ll': hd((d) => orDoor(d, 'l', false)),
  'or-door-lr': hd((d) => orDoor(d, 'r', false)),
  'or-sign': hd((d) => {
    faceUpperHD(d);
    d.ellipse(16, 16, 16, 10, '#ff5a5a', 0.07); // glow on the wall
    d.r(5, 11, 24, 13, '#0b0f1e', 0.16);
    panel(d, 4, 10, 24, 13, '#5a1f1f', { outline: '#3a1212', light: '#7a2a2a' });
    d.r(6, 12, 20, 9, C.red);
    d.r(6, 12, 20, 1, '#f08a8a');
    d.r(6, 20, 20, 1, C.redDark);
    text(d, 6, 14, 'IN USE', '#fff0f0');
    d.r(6, 13, 20, 7, '#ffffff', 0.06);
  }),
  'or-board-l': hd((d) => { faceUpperHD(d); orBoardScene(at(d, 0)); }),
  'or-board-m': hd((d) => { faceUpperHD(d); orBoardScene(at(d, 32)); }),
  'or-board-r': hd((d) => { faceUpperHD(d); orBoardScene(at(d, 64)); }),
  'face-suction': hd((d) => {
    surgLower(d);
    panel(d, 11, 0, 10, 4, '#e3e8ed', { outline: S.steelDark }); // wall outlet
    d.r(15, 1, 2, 2, '#2a2f38');
    d.r(15, 4, 2, 1, S.steelDeep);
    // canister: clear, graduated, partly filled
    d.r(11, 8, 12, 13, '#0b0f1e', 0.14);
    d.r(10, 7, 12, 13, '#e8f4fb');
    d.r(10, 13, 12, 7, '#e6d38f', 0.8);
    d.r(10, 13, 12, 1, '#f3e6b4');
    d.box(10, 7, 12, 13, '#8fb5c9');
    for (let y = 9; y < 19; y += 3) d.r(18, y, 3, 1, '#8fb5c9');
    d.r(12, 8, 1, 11, '#ffffff', 0.7);
    panel(d, 9, 4, 14, 4, C.blue, { outline: '#1e3d5c', light: '#7fa9d9' }); // lid
    // tubing looping off to the side
    line(d, 22, 5, 25, 7, '#c9dfe6');
    line(d, 25, 7, 26, 12, '#c9dfe6');
    line(d, 26, 12, 24, 17, '#c9dfe6');
    line(d, 23, 5, 26, 7, '#9fc0cc');
  }),
  'scrub-sink': hd((d) => {
    softShadow(d, 17, 30, 16, 2.5);
    // backsplash (joins the sink next to it)
    d.r(0, 5, 32, 6, S.steelDark);
    d.r(0, 5, 32, 1, S.steelLight);
    d.r(0, 6, 32, 1, S.steel);
    // counter with a deep trough
    d.r(0, 11, 32, 9, S.steelLight);
    d.r(0, 11, 32, 1, '#ffffff');
    vgrad(d, 4, 12, 24, 7, '#6b7682', '#a9b3bd');
    d.r(4, 12, 24, 1, '#525c69');
    d.r(27, 12, 1, 7, '#c9d1d9');
    d.ellipse(16, 16, 2, 1, '#525c69');
    d.r(0, 19, 32, 1, S.steelDark);
    // front panel with a knee paddle
    d.r(0, 20, 32, 8, S.steel);
    for (const y of [22, 25]) d.r(0, y, 32, 1, '#ffffff', 0.25);
    panel(d, 12, 21, 8, 3, S.steelDeep, { outline: '#3b424e' });
    d.r(0, 27, 32, 1, S.steelDeep);
    d.r(3, 28, 3, 2, S.steelDeep);
    d.r(26, 28, 3, 2, S.steelDeep);
    // gooseneck taps
    for (const x of [7, 22]) {
      d.r(x, 2, 2, 9, S.steelDeep);
      d.r(x, 2, 1, 9, S.steelLight);
      d.r(x, 1, 5, 2, S.steelDeep);
      d.r(x, 1, 5, 1, S.steelLight);
      d.r(x + 3, 3, 2, 3, S.steelDeep);
      d.p(x + 3, 6, '#a8d8f0', 0.8);
    }
    // scrub-brush dispenser with a timer
    panel(d, 13, 0, 7, 8, G.green, { outline: G.deep, light: G.light });
    d.r(14, 4, 5, 2, '#f5f7f9');
    d.r(15, 5, 3, 1, '#e9c46a');
    d.r(14, 1, 3, 2, '#0b1510');
    d.p(15, 1, '#53e08a');
  }),
  'gurney-head': hd((d) => {
    d.r(6, 0, 20, 2, S.steelDark); // push bar
    d.r(6, 0, 20, 1, S.steelLight);
    d.r(4, 2, 24, 30, S.steelDeep); // frame
    d.r(6, 3, 20, 29, '#f5f7f9'); // mattress
    d.r(6, 3, 1, 29, '#ffffff');
    d.r(24, 3, 2, 29, '#dce3ea');
    vgrad(d, 7, 3, 17, 10, '#ffffff', '#f5f7f9'); // raised head section
    d.r(6, 14, 20, 1, '#dce3ea'); // the hinge where the back rest bends
    d.r(9, 6, 15, 9, '#0b0f1e', 0.08);
    panel(d, 8, 5, 15, 8, '#ffffff', { outline: '#b8c3ce', dark: '#e2e8ee' }); // pillow
    d.r(11, 8, 9, 1, '#e2e8ee');
    d.r(12, 20, 1, 12, '#e8edf2'); // sheet crease
    gurneyRail(d, 1, 12, 31, true);
    gurneyRail(d, 28, 12, 31, false);
  }),
  'gurney-foot': hd((d) => {
    softShadow(d, 18, 29, 15, 3);
    d.r(4, 0, 24, 20, S.steelDeep);
    d.r(6, 0, 20, 19, '#f5f7f9');
    // folded green sheet
    d.r(6, 1, 20, 16, G.pale);
    d.r(6, 1, 20, 3, '#c6e6d8');
    d.r(6, 4, 20, 1, '#8cc2aa');
    d.r(6, 5, 2, 12, '#c6e6d8');
    d.r(23, 5, 3, 12, '#8cc2aa');
    for (const x of [12, 18]) d.r(x, 7, 1, 10, '#93c6b0');
    d.r(6, 16, 20, 1, '#8cc2aa');
    // foot end, undercarriage, wheels
    d.r(4, 19, 24, 3, S.steel);
    d.r(4, 19, 24, 1, S.steelLight);
    d.r(4, 21, 24, 1, S.steelDeep);
    d.r(8, 22, 16, 4, '#3b424e');
    d.r(14, 22, 4, 4, S.steelDark);
    d.r(6, 25, 20, 2, S.steelDark);
    d.r(6, 25, 20, 1, S.steel);
    wheel(d, 5, 27);
    wheel(d, 23, 27);
    gurneyRail(d, 1, 0, 15, true);
    gurneyRail(d, 28, 0, 15, false);
  }),
  'vitals-monitor': hd((d) => {
    softShadow(d, 17, 29, 9, 2);
    // five-wheel base and pole
    for (const [x, y] of [[9, 28], [23, 28], [12, 29], [20, 29]]) line(d, 16, 26, x, y, S.steelDeep);
    for (const [x, y] of [[8, 28], [23, 28], [11, 29], [20, 29]]) d.r(x, y, 2, 2, S.ink);
    d.r(15, 15, 2, 12, S.steelDark);
    d.r(15, 15, 1, 12, S.steelLight);
    // basket with a blood-pressure cuff
    panel(d, 10, 18, 12, 4, S.steelLight, { outline: S.steelDark });
    d.r(12, 18, 6, 2, C.blue);
    // the monitor
    d.r(12, 0, 8, 2, S.steelDeep); // handle
    d.r(6, 3, 22, 15, '#0b0f1e', 0.14);
    panel(d, 5, 1, 22, 15, '#3a4350', { outline: S.ink, light: '#56606f' });
    d.r(7, 3, 18, 10, '#0b1510');
    const ecg = [3, 3, 3, 2, 3, 3, 0, 6, 3, 3, 2, 3, 3];
    ecg.forEach((y, i) => { d.p(8 + i, 3 + y, '#53e08a'); if (i && Math.abs(y - ecg[i - 1]) > 1) line(d, 7 + i, 3 + ecg[i - 1], 8 + i, 3 + y, '#53e08a'); });
    for (let i = 0; i < 12; i++) d.p(8 + i, 11 - Math.round(Math.sin(i / 1.4)), '#5ccff0');
    d.r(21, 4, 3, 2, '#53e08a');
    d.r(21, 7, 3, 2, '#ff6b6b');
    d.r(21, 10, 3, 2, '#5ccff0');
    d.r(8, 14, 2, 1, '#53e08a');
    d.r(11, 14, 2, 1, S.steelDark);
    d.r(22, 14, 2, 1, '#ff6b6b');
  }),
  'scrubs-upper': hd((d) => scrubsCabinet(d, true, [15, 29])),
  'scrubs-lower': hd((d) => {
    scrubsCabinet(d, false, [12, 26]);
    d.r(30, 2, 2, 30, '#0b0f1e', 0.1);
  }),
  hamper: hd((d) => {
    softShadow(d, 17, 29, 11, 2.5);
    // frame legs and lower bar
    d.r(6, 8, 2, 20, S.steelDark); d.r(6, 8, 1, 20, S.steelLight);
    d.r(24, 8, 2, 20, S.steelDeep);
    d.r(6, 25, 20, 1, S.steelDark);
    // linen bag
    panel(d, 8, 8, 16, 17, C.blue, { outline: '#1e3d5c', light: '#6f9cc8' });
    d.r(12, 12, 1, 11, '#3d6f9f'); d.r(19, 11, 1, 12, '#3d6f9f');
    d.r(10, 25, 12, 1, '#2f5f8a');
    panel(d, 12, 15, 8, 4, '#f5f7f9', { outline: false }); // label
    d.r(13, 16, 6, 1, C.blue); d.r(13, 18, 4, 1, '#9aa5b1');
    // the open top: steel ring with the bag inside and some linen showing
    d.ellipse(16, 7, 11, 4.5, S.steelDeep);
    d.ellipse(16, 7, 10, 3.5, S.steel);
    d.ellipse(16, 7.4, 8.6, 2.6, '#244b70');
    d.ellipse(13, 7, 3.4, 1.5, '#f4f7fa');
    d.ellipse(19.5, 7.6, 2.6, 1.2, '#d3eef9');
    for (let x = 8; x < 16; x++) d.p(x, 3 + (x < 10 ? 1 : 0), S.steelLight);
    wheel(d, 4, 27);
    wheel(d, 24, 27);
  }),
  'ice-machine': hd((d) => {
    softShadow(d, 17, 30, 15, 2);
    panel(d, 2, 2, 28, 27, S.steel, { outline: S.steelDeep, light: S.steelLight, dark: '#9aa4ae' });
    d.r(3, 3, 26, 3, S.steelLight); // lid seen from above
    d.r(3, 6, 26, 1, S.steelDark);
    for (const x of [7, 13, 21, 26]) d.r(x, 7, 1, 17, '#ffffff', 0.18);
    // ice and water buttons, a little snowflake
    d.r(8, 8, 4, 2, C.blue); d.r(8, 8, 4, 1, '#7fa9d9');
    d.r(14, 8, 4, 2, '#5fb3ad'); d.r(14, 8, 4, 1, '#8fc7c2');
    for (const [x, y] of [[24, 8], [23, 9], [25, 9], [24, 10], [24, 9]]) d.p(x, y, '#4a7fb0');
    // dispenser recess with a few cubes in the tray
    panel(d, 8, 12, 16, 11, '#5d6773', { outline: '#3b424e' });
    d.r(10, 14, 12, 7, '#2a313d');
    d.r(14, 14, 4, 2, S.steelDark);
    for (const [x, y] of [[11, 18], [14, 19], [18, 18]]) { d.r(x, y, 2, 2, '#d3eef9'); d.p(x, y, '#ffffff'); }
    d.r(9, 20, 14, 2, S.steelDark);
    for (let x = 10; x < 22; x += 2) d.p(x, 20, '#3b424e');
    // kick plate with vents
    d.r(3, 24, 26, 4, '#8e9aa6');
    for (let x = 6; x < 26; x += 3) d.r(x, 25, 2, 2, '#5d6773');
  }),
  'instrument-cart': hd((d) => {
    softShadow(d, 17, 29, 13, 2.5);
    // legs
    d.r(4, 10, 2, 18, S.steelDark); d.r(4, 10, 1, 18, S.steelLight);
    d.r(26, 10, 2, 18, S.steelDeep);
    // top tray with two wrapped instrument sets (blue wrap, indicator tape)
    panel(d, 2, 8, 28, 4, S.steelLight, { outline: S.steelDark });
    const pack = (x, y, w, h) => {
      d.r(x + 1, y + 1, w, h, '#0b0f1e', 0.12);
      panel(d, x, y, w, h, '#7aa6c8', { outline: '#3f6e9e', light: '#a9c8e0' });
      d.r(x + 1, y + Math.floor(h / 2), w - 2, 1, '#f5f7f9');
      for (let i = x + 2; i < x + w - 2; i += 3) d.p(i, y + Math.floor(h / 2), '#3b424e');
    };
    pack(5, 1, 11, 8);
    pack(17, 3, 10, 6);
    // middle shelf: peel pouches and a basin
    d.r(4, 15, 9, 4, '#f5f7f9'); d.r(4, 15, 9, 1, '#a8d8f0'); d.r(5, 17, 6, 1, '#c9d3dc');
    d.ellipse(21, 17, 5, 2, S.steelDark); d.ellipse(21, 16.6, 4, 1.4, S.steelLight);
    d.r(2, 19, 28, 3, S.steel); d.r(2, 19, 28, 1, S.steelLight); d.r(2, 21, 28, 1, S.steelDark);
    // bottom shelf
    d.r(2, 25, 28, 2, S.steelDark); d.r(2, 25, 28, 1, S.steel);
    wheel(d, 3, 27);
    wheel(d, 25, 27);
  }),
  'spirometer-table': hd((d) => {
    softShadow(d, 17, 29, 11, 2);
    // small wooden table: top, front with a drawer
    panel(d, 6, 10, 20, 18, C.woodLight, { outline: '#6b5440', light: '#dcc09a' });
    d.r(7, 11, 18, 5, '#dcc09a');
    d.r(7, 16, 18, 1, C.woodDark);
    d.r(7, 21, 18, 1, C.woodDark);
    d.r(14, 23, 4, 1, S.steelDark);
    // incentive spirometer: clear body, blue piston, marks, mouthpiece tube
    d.r(10, 2, 9, 12, '#0b0f1e', 0.1);
    panel(d, 9, 1, 9, 12, '#eef7fc', { outline: '#7fa8c0', light: '#ffffff', dark: '#d3e6f0' });
    d.r(11, 3, 3, 8, '#d3eef9');
    d.r(11, 6, 3, 2, C.blue);
    d.r(11, 6, 3, 1, '#7fa9d9');
    for (let y = 3; y < 11; y += 2) d.r(15, y, 2, 1, '#7fa8c0');
    d.ellipse(15.5, 11, 1, 1, '#e9c46a');
    line(d, 9, 12, 7, 13, '#c9dfe6');
    line(d, 7, 13, 7, 15, '#c9dfe6');
    d.r(6, 15, 3, 2, '#9fc0cc');
    // cup with a straw
    panel(d, 20, 6, 5, 6, '#ffffff', { outline: '#9aa5b1' });
    d.r(21, 7, 3, 1, '#a9dcf3');
    line(d, 23, 2, 23, 6, '#e86f8a');
  }),
};

// ---------------------------------------------------------------------------------------------
// Map
// ---------------------------------------------------------------------------------------------
const f = createFloor({ id: 'surgery', W: 58, H: 24, tiles: TILES, art: ART });
const { F, deco, prop } = f;
f.solid();

const team = { x0: 6, x1: 14, door: 12 };
const orBay = { x0: 16, x1: 25 };
const north = [{ x0: 27, x1: 35, room: 1, beds: [1, 2] }, { x0: 37, x1: 46, room: 2, beds: [3, 4] }];
const station = { x0: 1, x1: 10 };
const south = [12, 22, 32].map((x0, i) => ({ x0, x1: x0 + 8, room: i + 3, beds: [5 + i * 2, 6 + i * 2] }));
const utility = { x0: 42, x1: 46, door: 44 };
for (const r of [...north, ...south]) r.door = r.x0 + 6;

f.room({ ...team, y0: 1, y1: 7, floor: F('team-carpet') });
for (const r of north) f.room({ ...r, y0: 1, y1: 7, floor: F('postop-floor'), lower: F('surg-face-lower') });
for (const r of south) f.room({ ...r, y0: 16, y1: 22, floor: F('postop-floor'), lower: F('surg-face-lower') });
f.room({ ...utility, y0: 16, y1: 22, floor: 'supply-floor', lower: F('surg-face-lower') });

// hallway with its green-wainscot north wall and the green way-finding stripe
f.faces(1, f.W - 2, 9, 'face-upper', F('surg-face-lower-rail'));
for (let x = 1; x <= f.W - 2; x++) {
  f.open(x, 11, x, 14, F('surg-hall'));
  if (x >= team.door) f.put('floor', x, 13, F('surg-hall-stripe'));
}

// OR entrance: open alcove; the OR doors and scrub sinks are on its north wall
f.faces(orBay.x0, orBay.x1, 1, 'face-upper', F('surg-face-lower'));
f.open(orBay.x0, 3, orBay.x1, 10, F('or-floor'));
for (let x = orBay.x0; x <= orBay.x1; x++) f.put('floor', x, 5, F('or-floor-line'));
// nurses' station: open alcove south of the hallway
f.open(station.x0, 15, station.x1, 22, F('surg-hall'));

f.door(team.door, 8, F('surg-hall'));
for (const r of north) f.door(r.door, 8, F('surg-hall'));
for (const r of south) f.door(r.door, 15, F('postop-floor'));
f.door(utility.door, 15, 'supply-floor');

f.elevator(2, 9);

// OR viewing gallery: the whole north wall (rows 1-4) is the window; seats look up at it
const gallery = { x0: 49, x1: 56, door: 52 };
for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) f.put('walls', gallery.x0 + c, 1 + r, F(`gallery-${c}-${r}`));
f.open(gallery.x0, 5, gallery.x1, 7, F('gallery-floor'));
f.door(gallery.door, 8, F('surg-hall'));
// surgical family waiting: open alcove south of the hallway
const famWait = { x0: 48, x1: 56 };
f.open(famWait.x0, 15, famWait.x1, 22, F('surg-hall'));

// ---- Wall decorations ---------------------------------------------------------------------
// team room
deco(7, 1, 'face-board');
deco(9, 1, F('or-board-l')); deco(10, 1, F('or-board-m')); deco(11, 1, F('or-board-r'));
deco(13, 1, 'face-clock');
// OR entrance: two sets of double doors with "in use" signs
for (const x of [18, 22]) {
  deco(x, 1, F('or-door-ul')); deco(x + 1, 1, F('or-door-ur'));
  deco(x, 2, F('or-door-ll')); deco(x + 1, 2, F('or-door-lr'));
}
deco(17, 1, F('or-sign')); deco(21, 1, F('or-sign'));
deco(25, 1, 'face-clock');
// patient rooms
const roomWalls = (r, y) => {
  deco(r.x0 + 1, y, 'face-monitor'); deco(r.x0 + 1, y + 1, 'face-gas');
  deco(r.x0 + 5, y, 'face-monitor'); deco(r.x0 + 5, y + 1, F('face-suction'));
  deco(r.x0 + 8, y, 'face-sanitizer');
};
for (const r of north) {
  roomWalls(r, 1);
  deco(r.x0 + 3, 1, 'window-upper'); deco(r.x0 + 3, 2, 'window-lower');
}
for (const r of south) { roomWalls(r, 16); deco(r.x0 + 3, 16, 'face-picture'); }
deco(utility.x0, 16, 'face-board');
// hallway wall
deco(team.door - 1, 9, 'face-sign');
for (const r of north) { deco(r.door - 1, 9, 'face-sign'); deco(r.door + 1, 9, 'face-sanitizer'); }
deco(team.door + 1, 9, 'face-sanitizer');
deco(8, 9, 'face-picture');
deco(15, 9, 'face-arrow');
deco(26, 9, 'face-clock');
deco(36, 9, 'face-picture');

// ---- Furniture ----------------------------------------------------------------------------
// team room
prop(6, 2, 'shelf-upper'); prop(6, 3, 'shelf-lower');
prop(14, 3, 'coffee');
for (const [x, kind] of [[8, 'desk-monitor'], [9, 'desk-papers'], [11, 'desk-papers'], [12, 'desk-monitor']]) prop(x, 4, kind);
for (const x of [8, 12]) prop(x, 5, 'office-chair');
prop(6, 7, 'plant');
prop(14, 7, 'printer');

// OR entrance
prop(16, 3, F('scrub-sink')); prop(17, 3, F('scrub-sink'));
prop(20, 3, F('scrub-sink')); prop(21, 3, F('scrub-sink'));
prop(24, 2, F('scrubs-upper')); prop(24, 3, F('scrubs-lower'));
prop(25, 3, F('hamper'));
prop(16, 7, F('gurney-head')); prop(16, 8, F('gurney-foot'));
prop(25, 8, F('instrument-cart'));
prop(25, 10, F('ice-machine'));

// patient rooms (two beds each, a curtain between them)
const furnish = (r, top, place) => {
  const a = r.x0;
  prop(a, top, F('spirometer-table'));
  prop(a + 2, top, 'iv-pole');
  prop(a + 3, top, 'curtain');
  prop(a + 4, top, 'bedside-table');
  prop(top === 3 ? a + 6 : a + 7, top, F('vitals-monitor')); // never in front of the door (x0+6)
  prop(a + 8, top, 'sink');
  prop(a + 1, top + 4, 'visitor-chair');
  prop(a + 4, top + 4, 'visitor-chair');
  f.bed(a + 1, top, { bed: r.beds[0], place: `Room ${place}A` });
  f.bed(a + 5, top, { bed: r.beds[1], place: `Room ${place}B` });
};
for (const r of north) furnish(r, 3, r.room);
for (const r of south) furnish(r, 18, r.room);
prop(46, 7, 'plant');

// clean utility
for (const x of [42, 43]) { prop(x, 17, 'supply-upper'); prop(x, 18, 'supply-lower'); }
prop(46, 18, F('instrument-cart'));
prop(46, 21, 'linen-cart');
prop(42, 22, 'med-cart');

// nurses' station (south alcove): counter facing the hallway, shelves behind
for (let x = 3; x <= 8; x++) prop(x, 17, x % 2 ? 'counter-computer' : 'counter');
prop(2, 17, 'counter-side'); prop(9, 17, 'counter-side');
prop(4, 18, 'office-chair'); prop(7, 18, 'office-chair');
prop(1, 21, 'shelf-upper'); prop(1, 22, 'shelf-lower');
prop(2, 22, 'printer'); prop(5, 22, 'med-cart'); prop(6, 22, 'crash-cart');
prop(10, 22, 'plant'); prop(10, 19, 'wow');

// hallway
for (const [x, y, name] of [
  [5, 11, 'plant'], [11, 14, 'wheelchair'], [20, 14, F('hamper')], [30, 14, 'wow'],
  [36, 14, 'linen-cart'], [41, 14, 'plant'], [46, 11, 'plant'],
]) prop(x, y, name);

// OR gallery seats and the family waiting area
for (const x of [50, 51, 54, 55]) prop(x, 6, F('gallery-seat'));
deco(gallery.door - 1, 9, 'face-sign'); deco(gallery.door + 1, 9, 'face-sanitizer');
prop(51, 16, F('status-screen-l')); prop(52, 16, F('status-screen-r'));
for (const y of [18, 20]) for (let x = 49; x <= 55; x++) if (x !== 52) prop(x, y, F('gallery-seat'));
prop(48, 22, 'plant'); prop(56, 22, 'water-cooler'); prop(56, 15, 'plant'); prop(48, 15, 'plant');
prop(56, 11, 'plant');

// ---- Light, spawns, labels ----------------------------------------------------------------
f.autoShade();
f.lights(12, 4, f.W - 2);

f.start(10, 6, 'up');
f.attending(10, 3, 'down');

f.label('Elevator', 3, 8, 4);
f.label('Team Room', team.door - 2, 8);
f.label('Operating Rooms', (orBay.x0 + orBay.x1 + 1) / 2, 0, 8);
for (const r of north) f.label(`Room ${r.room}`, r.door - 2, 8);
for (const r of south) f.label(`Room ${r.room}`, r.door - 2, 15);
f.label('Utility', utility.door, 15, 4);
f.label('OR Gallery', gallery.door, 0, 6);
f.label('Surgical Waiting', (famWait.x0 + famWait.x1 + 1) / 2, 23, 8);
f.label("Nurses' Station", (station.x0 + station.x1 + 1) / 2, 23, 8);

// ---- People who work here and things to look at (content/dialogue/surgery-world.json) ---------
f.person(5, 18, 'charge-nurse', { facing: 'up', counter: true });
f.person(18, 7, 'or-nurse', { facing: 'right', walk: [6, 0] });
f.person(17, 4, 'scrub-tech', { facing: 'up' });
f.person(12, 12, 'resident', { facing: 'right', walk: [20, 0] });
f.person(8, 13, 'student', { facing: 'up' });
f.person(16, 20, 'visitor', { facing: 'up' });
f.look(9, 2, 'or-board', { w: 3 });
f.look(gallery.x0, 4, 'gallery-window', { w: 8 });
f.look(51, 16, 'status-screen', { w: 2 });
f.person(53, 5, 'gallery-student', { facing: 'up' });
f.person(50, 21, 'family', { facing: 'up' });
f.person(55, 17, 'liaison', { facing: 'left', walk: [-5, 0] });
f.look(18, 2, 'or-doors', { w: 2 });
f.look(22, 2, 'or-doors', { w: 2 });

f.write();
