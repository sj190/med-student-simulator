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
import { C, chairBack, faceLower, faceUpper, plate, rand } from '../lib/pixels.mjs';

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

// surgical greens
const G = { green: '#3f8f6f', light: '#6fb89a', pale: '#a9d6c2', dark: '#2c6b52', deep: '#1f4f3c' };

/** Speckled sheet vinyl. */
function vinyl(d, base, light, dark, seed) {
  d.r(0, 0, 16, 16, base);
  const rnd = rand(seed);
  for (let i = 0; i < 14; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), rnd() < 0.5 ? light : dark);
}

/** Lower wall face with a sea-green wainscot (Surgery's wall colour). */
function surgLower(d) {
  faceLower(d);
  d.r(0, 5, 16, 6, G.pale);
  d.r(0, 5, 16, 1, G.light);
  d.r(0, 10, 16, 1, '#8cc2aa');
}

/** One leaf of the OR double doors (side 'l' or 'r'; upper or lower wall row). */
function orDoor(d, side, upper) {
  const L = side === 'l';
  const X = (x, w = 1) => (L ? x : 16 - x - w);
  if (upper) faceUpper(d); else surgLower(d);
  const top = upper ? 4 : 0;
  d.r(X(1, 15), top, 15, 16 - top, C.steelDark); // frame
  if (upper) d.r(X(1, 15), 4, 15, 1, C.steel);
  const py = upper ? 6 : 0;
  const ph = upper ? 10 : 13;
  d.r(X(3, 13), py, 13, ph, '#9fb4bf');
  d.r(X(3, 13), py, 13, ph, '#ffffff', 0.08);
  d.r(X(4), py, 1, ph, '#c7d6dd'); // light edge
  d.r(X(15), py, 1, ph, '#5d6773'); // seam
  if (upper) {
    d.ellipse(L ? 9 : 7, 11, 3, 3, C.steelDark); // porthole window
    d.ellipse(L ? 9 : 7, 11, 2.2, 2.2, C.skyLight);
    d.p(L ? 8 : 6, 10, '#ffffff');
  } else {
    d.r(X(6, 5), 2, 5, 3, C.steelLight); d.r(X(6, 5), 4, 5, 1, C.steel); // push plate
    d.r(X(3, 13), 9, 13, 4, C.steel); d.r(X(3, 13), 9, 13, 1, C.steelLight); // kick plate
    d.r(X(1, 15), 13, 15, 3, C.steel); d.r(X(1, 15), 13, 15, 1, C.steelLight); // threshold
  }
}

/** OR schedule board across 3 tiles (part 0, 1, 2). */
function orBoard(d, part) {
  faceUpper(d);
  const x0 = part === 0 ? 2 : 0;
  const x1 = part === 2 ? 14 : 16;
  d.r(x0 + 1, 4, x1 - x0, 10, '#000000', 0.18);
  d.r(x0, 3, x1 - x0, 10, '#26313f');
  d.r(x0, 3, x1 - x0, 1, C.steelDark); d.r(x0, 12, x1 - x0, 1, C.steelDark);
  if (part === 0) d.r(2, 3, 1, 10, C.steelDark);
  if (part === 2) d.r(13, 3, 1, 10, C.steelDark);
  const colors = [G.light, C.yellow, '#7cc4ff', G.light];
  for (let row = 0; row < 4; row++) {
    const y = 5 + row * 2;
    const start = part === 0 ? 4 : 1;
    const len = [9, 6, 11, 4][(row + part) % 4];
    d.r(start, y, Math.min(len, x1 - start - 1), 1, colors[row]);
  }
}

/**
 * The gallery window: an operation seen through glass, 128x64 px, drawn once and cut into 8x4 tiles.
 * Painted in the floor's palette; people are simple shapes in gowns, caps and masks.
 */
function galleryScene(P) {
  const Wd = 128;
  const Ht = 64;
  // the room behind the glass
  P.r(0, 0, Wd, Ht, '#a9bec7'); // floor
  for (let y = 22; y < Ht; y += 8) P.r(0, y, Wd, 1, '#98aeb8');
  P.r(0, 0, Wd, 18, '#cfdde3'); P.r(0, 17, Wd, 2, '#b8c9d0'); // back wall
  for (const x of [6, 30, 96]) { P.r(x, 3, 18, 11, '#b8c0c9'); P.r(x, 3, 18, 1, '#dde2e7'); P.r(x + 9, 3, 1, 11, '#7d8794'); } // cabinets
  P.r(56, 3, 20, 11, '#20252e'); P.r(58, 5, 16, 7, '#1d3b33'); // big monitor
  for (let x = 58; x < 74; x++) P.p(x, 8 + Math.round(Math.sin(x * 1.3) * (x % 5 === 0 ? 2 : 0.5)), '#44d17a');
  // anesthesia machine (left)
  P.r(6, 22, 16, 26, '#7d8794'); P.r(6, 22, 16, 2, '#b8c0c9'); P.r(8, 26, 12, 8, '#20252e'); P.r(9, 27, 10, 6, '#1d3b33');
  P.r(10, 29, 8, 1, '#44d17a'); P.r(10, 31, 5, 1, '#7cc4ff'); P.r(8, 38, 12, 2, '#4a5568');
  // the table and the draped patient
  P.r(34, 48, 4, 10, '#4a5568'); P.r(86, 48, 4, 10, '#4a5568'); P.r(30, 56, 64, 3, '#5d6773'); // base
  P.r(28, 34, 72, 14, '#3f6f9f'); P.r(28, 34, 72, 3, '#5f8fc0'); P.r(28, 46, 72, 2, '#2f5f8a'); // blue drapes
  P.r(56, 37, 14, 6, '#8fb5c9'); P.r(57, 38, 12, 4, '#6fa0bf'); // sterile field
  P.r(32, 28, 3, 10, '#7d8794'); P.r(28, 27, 12, 2, '#7d8794'); // drape screen at the head end
  P.r(22, 33, 8, 8, '#e8f4fb'); // pillow / head under the drape
  // surgical lights on arms
  for (const [x, y, r] of [[52, 16, 10], [80, 18, 9]]) {
    P.r(x - 1, 0, 2, y - r + 2, '#7d8794');
    P.ellipse(x + 1, y + 2, r, r * 0.7, '#000000', 0.15);
    P.ellipse(x, y, r, r * 0.7, '#dde2e7'); P.ellipse(x, y, r - 2, r * 0.7 - 2, '#f6f2e8'); P.ellipse(x, y, r - 5, r * 0.7 - 4, '#fffbe0');
  }
  P.ellipse(63, 40, 18, 6, '#ffffff', 0.12); // pool of light on the field
  // people: [x, y, gown colour, cap colour] (x = centre, y = top of the cap)
  const person = (x, y, gown, cap, skin) => {
    P.r(x - 6, y + 9, 12, 14, gown); P.r(x - 6, y + 9, 12, 2, '#ffffff', 0.15); P.r(x - 8, y + 11, 3, 8, gown); P.r(x + 5, y + 11, 3, 8, gown);
    P.ellipse(x, y + 5, 4.5, 5, skin); P.r(x - 4, y, 9, 4, cap); P.r(x - 3, y + 6, 7, 3, '#e8f4fb'); // cap, mask
    P.p(x - 2, y + 4, '#1f2633'); P.p(x + 2, y + 4, '#1f2633');
  };
  person(14, 12, '#4a7fb0', '#2f5f8a', '#c68642'); // anesthesiologist
  person(50, 16, '#3f8f6f', '#2c6b52', '#e0ac69'); // surgeon
  person(72, 16, '#3f8f6f', '#6f9cc8', '#8d5524'); // assistant
  P.r(100, 32, 16, 4, '#b8c0c9'); P.r(100, 32, 16, 1, '#dde2e7'); P.r(107, 36, 2, 14, '#7d8794'); // instrument (mayo) stand
  for (const x of [102, 106, 110]) P.r(x, 33, 2, 1, '#7d8794');
  person(110, 14, '#3f8f6f', '#c9a24a', '#ffdbac'); // scrub tech
  // glass: tint, reflections, frame
  P.r(0, 0, Wd, Ht, '#d3eef9', 0.18);
  for (const [x, w] of [[12, 4], [19, 2], [74, 5], [82, 2]]) for (let y = 0; y < Ht; y++) P.r(x + Math.floor(y / 2), y, w, 1, '#ffffff', 0.12);
  P.r(0, 0, Wd, 3, '#7d8794'); P.r(0, 0, Wd, 1, '#b8c0c9');
  P.r(0, Ht - 4, Wd, 4, '#7d8794'); P.r(0, Ht - 4, Wd, 1, '#dde2e7'); P.r(0, Ht - 1, Wd, 1, '#4a5568'); // sill
  P.r(0, 0, 2, Ht, '#7d8794'); P.r(Wd - 2, 0, 2, Ht, '#4a5568'); P.r(63, 0, 2, Ht - 4, '#7d8794'); // mullion
}

/** Art for one tile of a picture drawn by `scene` (tile column c, row r). */
const slice = (scene, c, r) => (d) => {
  const ox = c * 16;
  const oy = r * 16;
  scene({
    p: (x, y, col, a) => d.p(x - ox, y - oy, col, a),
    r: (x, y, w, h, col, a) => d.r(x - ox, y - oy, w, h, col, a),
    ellipse: (cx, cy, rx, ry, col, a) => d.ellipse(cx - ox, cy - oy, rx, ry, col, a),
  });
};

const ART = {
  ...Object.fromEntries(Array.from({ length: 32 }, (_, i) => [`gallery-${i % 8}-${Math.floor(i / 8)}`, slice(galleryScene, i % 8, Math.floor(i / 8))])),
  'gallery-floor': (d) => {
    d.r(0, 0, 16, 16, '#3b4a5a');
    const rnd = rand(29);
    for (let i = 0; i < 30; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), rnd() < 0.5 ? '#34424f' : '#465768');
  },
  'gallery-seat': (d) => chairBack(d, '#3f8f6f', '#2c6b52'),
  'status-screen-l': (d) => statusScreen(d, true),
  'status-screen-r': (d) => statusScreen(d, false),
  'surg-hall': (d) => vinyl(d, '#d4e2dc', '#e4eee9', '#bfd1c9', 21),
  'surg-hall-stripe': (d) => {
    vinyl(d, '#d4e2dc', '#e4eee9', '#bfd1c9', 21);
    d.r(0, 6, 16, 4, G.light);
    d.r(0, 6, 16, 1, '#8fd0b2');
    d.r(0, 9, 16, 1, G.green);
  },
  'postop-floor': (d) => {
    vinyl(d, '#dfe6ea', '#eef2f4', '#c9d3d9', 23);
    d.r(0, 15, 16, 1, '#c9d3d9', 0.7); d.r(15, 0, 1, 16, '#c9d3d9', 0.7);
  },
  'or-floor': (d) => {
    vinyl(d, '#cfdde3', '#e1ebef', '#b8c9d0', 25);
    d.r(0, 0, 16, 1, '#e1ebef', 0.6);
  },
  'or-floor-line': (d) => {
    vinyl(d, '#cfdde3', '#e1ebef', '#b8c9d0', 25);
    d.r(0, 6, 16, 3, C.red); d.r(0, 6, 16, 1, '#e87878'); d.r(0, 8, 16, 1, C.redDark); // "staff only past this line"
  },
  'team-carpet': (d) => {
    d.r(0, 0, 16, 16, '#4f6e66');
    const rnd = rand(27);
    for (let i = 0; i < 40; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), rnd() < 0.5 ? '#46635c' : '#5a7b72');
  },
  'surg-face-lower': (d) => surgLower(d),
  'surg-face-lower-rail': (d) => {
    surgLower(d);
    d.r(0, 5, 16, 1, '#000000', 0.12);
    d.r(0, 3, 16, 2, C.steel); d.r(0, 3, 16, 1, C.steelLight);
    for (const x of [3, 12]) d.r(x, 5, 1, 2, C.steelDark);
  },
  'or-door-ul': (d) => orDoor(d, 'l', true),
  'or-door-ur': (d) => orDoor(d, 'r', true),
  'or-door-ll': (d) => orDoor(d, 'l', false),
  'or-door-lr': (d) => orDoor(d, 'r', false),
  'or-sign': (d) => {
    faceUpper(d);
    plate(d, 2, 5, 12, 6, '#5a1f1f', C.ink);
    d.r(3, 6, 10, 4, C.red); d.r(3, 6, 10, 1, '#f08a8a');
    for (const x of [4, 6, 8, 10]) d.r(x, 7, 1, 2, '#ffe0e0'); // lit lettering
  },
  'or-board-l': (d) => orBoard(d, 0),
  'or-board-m': (d) => orBoard(d, 1),
  'or-board-r': (d) => orBoard(d, 2),
  'face-suction': (d) => {
    surgLower(d);
    d.r(6, 0, 4, 2, C.steelDark); // wall outlet
    d.r(5, 2, 6, 7, '#e8f4fb'); d.box(5, 2, 6, 7, '#8fb5c9'); // canister
    d.r(6, 6, 4, 2, '#d9c27a', 0.8);
    d.r(5, 1, 6, 2, C.blue);
  },
  'scrub-sink': (d) => {
    d.shadow(9, 15, 8, 1);
    d.r(0, 6, 16, 8, C.steel); d.r(0, 6, 16, 1, C.steelLight); d.r(0, 13, 16, 1, C.steelDark);
    d.r(2, 7, 12, 4, '#8e9aa6'); d.r(2, 7, 12, 1, '#6b7682'); // trough
    for (const x of [4, 11]) { d.r(x, 1, 1, 6, C.steelDark); d.r(x, 1, 3, 1, C.steelDark); d.p(x + 2, 2, C.steel); } // gooseneck taps
    d.r(7, 1, 2, 4, G.green); d.r(7, 1, 2, 1, G.light); // brush dispenser
    d.r(2, 14, 2, 2, C.steelDark); d.r(12, 14, 2, 2, C.steelDark);
  },
  'gurney-head': (d) => {
    d.r(2, 1, 12, 15, C.steelDark);
    d.r(3, 2, 10, 14, '#f5f7f9'); d.r(12, 2, 1, 14, C.offWhite);
    d.r(5, 3, 6, 4, '#ffffff'); d.r(5, 6, 6, 1, '#d5dbe2'); // pillow
    d.r(1, 6, 1, 10, C.steel); d.r(14, 6, 1, 10, C.steel); // rails
  },
  'gurney-foot': (d) => {
    d.shadow(9, 15, 7.5, 1.2);
    d.r(2, 0, 12, 11, C.steelDark);
    d.r(3, 0, 10, 10, G.pale); d.r(3, 0, 10, 1, '#c6e6d8'); d.r(12, 0, 1, 10, G.light); // folded sheet
    d.r(1, 0, 1, 10, C.steel); d.r(14, 0, 1, 10, C.steel);
    d.r(4, 11, 1, 2, C.steelDark); d.r(11, 11, 1, 2, C.steelDark);
    d.r(3, 13, 3, 2, C.ink); d.r(10, 13, 3, 2, C.ink); // wheels
  },
  'vitals-monitor': (d) => {
    d.shadow(9, 14.5, 4.5, 1.2);
    d.r(7, 7, 2, 7, C.steelDark);
    d.r(4, 13, 8, 1, C.steelDark); d.p(4, 14, C.ink); d.p(11, 14, C.ink); d.p(8, 14, C.ink);
    d.r(3, 1, 10, 7, '#3a4350'); d.r(4, 2, 8, 5, C.screen);
    d.r(4, 3, 8, 1, '#44d17a', 0.4); d.p(6, 2, '#44d17a'); d.p(7, 4, '#44d17a'); d.p(10, 2, '#44d17a'); // ECG
    d.r(4, 5, 3, 1, '#7cc4ff'); d.r(9, 5, 2, 1, C.yellow);
  },
  'scrubs-upper': (d) => {
    d.r(1, 0, 14, 16, '#6b7682'); d.r(1, 0, 14, 2, '#8e9aa6');
    const piles = ['#4a9a8c', '#4a7fb0', G.green, '#7aa6c8'];
    for (const y of [3, 10]) {
      for (let k = 0; k < 3; k++) { d.r(2 + k * 4, y, 4, 5, piles[(k + y) % 4]); d.r(2 + k * 4, y, 4, 1, '#ffffff', 0.25); d.r(2 + k * 4, y + 2, 4, 1, '#000000', 0.12); }
      d.r(1, y + 5, 14, 1, C.steelDark);
    }
  },
  'scrubs-lower': (d) => {
    d.r(1, 0, 14, 15, '#6b7682');
    const piles = ['#4a7fb0', G.green, '#4a9a8c', '#7aa6c8'];
    for (const y of [2, 9]) {
      for (let k = 0; k < 3; k++) { d.r(2 + k * 4, y, 4, 5, piles[(k + y) % 4]); d.r(2 + k * 4, y, 4, 1, '#ffffff', 0.25); }
      d.r(1, y + 5, 14, 1, C.steelDark);
    }
    d.r(1, 15, 14, 1, C.ink);
  },
  hamper: (d) => {
    d.shadow(9, 14.5, 6, 1.4);
    d.r(3, 3, 10, 10, '#4a7fb0'); d.r(3, 3, 10, 2, '#6f9cc8'); d.r(12, 3, 1, 10, '#2f5f8a'); // linen bag
    d.r(2, 2, 12, 2, C.steel); d.r(2, 2, 12, 1, C.steelLight); // ring
    d.r(3, 13, 1, 1, C.steelDark); d.r(12, 13, 1, 1, C.steelDark);
    d.r(2, 14, 2, 2, C.ink); d.r(12, 14, 2, 2, C.ink);
  },
  'ice-machine': (d) => {
    d.shadow(9, 15, 7.5, 1.2);
    d.r(1, 1, 14, 14, C.steel); d.r(1, 1, 14, 1, C.steelLight); d.r(14, 1, 1, 14, C.steelDark);
    d.r(4, 4, 8, 6, '#5d6773'); d.r(5, 5, 6, 4, '#3a4350'); // dispenser
    d.p(7, 6, '#d3eef9'); d.p(8, 7, '#d3eef9');
    d.r(4, 11, 8, 2, C.steelDark);
    d.r(1, 14, 14, 1, C.steelDark);
  },
  'instrument-cart': (d) => {
    d.shadow(9, 14.5, 7, 1.6);
    d.r(2, 3, 12, 2, C.steelLight); d.r(2, 4, 12, 1, C.steel); // top shelf
    d.r(3, 0, 5, 3, '#7aa6c8'); d.r(3, 0, 5, 1, '#a9c8e0'); d.r(9, 1, 4, 2, '#7aa6c8'); // wrapped packs
    d.r(2, 5, 1, 8, C.steelDark); d.r(13, 5, 1, 8, C.steelDark);
    d.r(2, 9, 12, 2, C.steel); d.r(3, 7, 4, 2, '#7aa6c8');
    d.r(2, 13, 2, 2, C.ink); d.r(12, 13, 2, 2, C.ink);
  },
  'spirometer-table': (d) => {
    d.shadow(9, 14.5, 6, 1.4);
    d.r(3, 5, 10, 9, C.woodLight); d.box(3, 5, 10, 9, C.woodDark);
    d.r(3, 5, 10, 2, '#dcc09a');
    d.r(4, 9, 8, 1, C.woodDark); d.r(7, 11, 2, 1, C.steelDark);
    d.r(5, 0, 4, 6, '#e8f4fb'); d.box(5, 0, 4, 6, '#8fb5c9'); d.r(6, 2, 2, 2, C.blue); // incentive spirometer
    d.r(10, 3, 2, 3, '#ffffff'); // cup
  },
};

/** Family waiting status screen on a stand (2 tiles): rows of patient numbers and coloured stages. */
function statusScreen(d, left) {
  const X = (x, w = 1) => (left ? x : 16 - x - w);
  d.shadow(left ? 12 : 4, 15, 6, 1.2);
  d.r(X(14, 2), 9, 2, 6, C.steelDark); // stand
  d.r(X(1, 15), 0, 15, 10, '#20252e'); d.r(X(2, 14), 1, 14, 8, '#26313f');
  const stages = ['#e9c46a', G.light, '#7cc4ff', G.light];
  for (let row = 0; row < 4; row++) {
    const y = 2 + row * 2;
    if (left) { d.r(3, y, 3, 1, '#dde2e7'); d.r(8, y, 8, 1, stages[row]); }
    else d.r(0, y, [10, 6, 12, 8][row], 1, stages[(row + 1) % 4]);
  }
}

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
