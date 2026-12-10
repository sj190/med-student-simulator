// Study Space (floor 8): where students run custom study sessions. A "study" map: no attending, no beds;
// study stations (computer carrels and VR simulator pods) open the study-session menu.
// Run:  node scripts/floors/study.mjs
// Output: public/assets/maps/study-floor.tmj and public/assets/tiles/study-props.png
//
// Layout. North (rows 0-6): the Commons hallway with the elevator, a window, the pinboard and benches.
// South (rows 7-18): Study Hall (west: rows of computer carrels, bookshelves, a reading corner) and
// the VR Sim Lab (east: three simulator pods, a wall screen, the sim tech's console, server racks).
// Rows: 0 cap, 1-2 hallway north face, 3-6 hallway, 7 cap, 8-9 room faces, 10-17 rooms, 18 cap.

import { createFloor } from '../lib/floor-kit.mjs';
import { C, cartBody, chairBack, faceLower, faceUpper, plate, rand } from '../lib/pixels.mjs';
import { picture, pictureArt, pictureTiles } from '../lib/pictures.mjs';

// ---------------------------------------------------------------------------------------------
// Study Space tiles (study-props.png). APPEND ONLY once the map uses them. [name, blocks?]
// ---------------------------------------------------------------------------------------------
const TILES = [
  // floors
  ['study-carpet', false],
  ['study-carpet-b', false],
  ['sim-floor', false],
  ['sim-floor-glow', false],
  // walls
  ['study-face-lower', true],
  ['sim-face-upper', true],
  ['sim-face-lower', true],
  ['quiet-sign', true],
  // props
  ['carrel-l', true],
  ['carrel-r', true],
  ['vr-pod-top', true],
  ['vr-pod-bottom', true],
  ['sim-console', true],
  ['server-top', true],
  ['server-bottom', true],
  ['headset-shelf', true],
  ['beanbag', true],
  ['book-cart', true],
  ['study-table', true],
  ['carrel-chair', false],
  // pictures
  ...pictureTiles('sim-screen', 4, 2, true),
  ...pictureTiles('pinboard', 3, 1, true),
];

const S = {
  carpet: '#5d6290', carpetDark: '#4f5480', carpetLight: '#6f74a2',
  violet: '#6a58a8', violetDark: '#4c3f80', violetLight: '#8c7cc4',
  sim: '#2b3242', simLine: '#36405a', simWall: '#3a4256', simWallDark: '#2c3344', simWallLight: '#4a5368',
  cyan: '#4fd1d9', cyanDark: '#2a8f9a', fabric: '#8a86a8', fabricDark: '#6d6a8c',
};

// ---- floors ----------------------------------------------------------------------------------
function carpet(d, seed) {
  d.r(0, 0, 16, 16, S.carpet);
  const rnd = rand(seed);
  for (let i = 0; i < 26; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), rnd() < 0.5 ? S.carpetDark : S.carpetLight, 0.7);
  if (seed === 2) for (const [x, y] of [[3, 3], [11, 11]]) { d.r(x, y, 2, 2, S.violetLight, 0.5); } // small pattern
}

function simFloor(d, glow) {
  d.r(0, 0, 16, 16, S.sim);
  d.r(0, 0, 16, 1, S.simLine); d.r(0, 0, 1, 16, S.simLine);
  d.r(8, 0, 1, 16, S.simLine, 0.6); d.r(0, 8, 16, 1, S.simLine, 0.6);
  d.r(1, 1, 15, 1, '#ffffff', 0.04);
  if (glow) { d.r(0, 7, 16, 2, S.cyan, 0.35); d.r(0, 8, 16, 1, S.cyan, 0.6); }
}

// ---- walls -----------------------------------------------------------------------------------
function studyLower(d) {
  faceLower(d);
  d.r(0, 4, 16, 7, S.violet); d.r(0, 4, 16, 1, S.violetLight); d.r(0, 10, 16, 1, S.violetDark);
  for (const x of [3, 11]) d.r(x, 6, 2, 3, S.violetDark, 0.6);
}

function simUpper(d) {
  d.r(0, 0, 16, 16, S.simWall);
  d.r(0, 0, 16, 2, S.simWallDark); // shadow under the cap
  d.r(0, 4, 16, 1, S.simWallLight); d.r(0, 12, 16, 1, S.simWallDark);
  d.r(0, 4, 1, 9, S.simWallLight); d.r(15, 4, 1, 9, S.simWallDark);
}

function simLower(d) {
  d.r(0, 0, 16, 16, S.simWall);
  d.r(0, 0, 1, 9, S.simWallLight); d.r(15, 0, 1, 9, S.simWallDark); d.r(0, 8, 16, 1, S.simWallDark);
  d.r(0, 9, 16, 2, S.cyan, 0.75); d.r(0, 9, 16, 1, '#bff3f5', 0.8); // LED strip
  d.r(0, 11, 16, 1, S.simWallLight);
  d.r(0, 12, 16, 3, S.simWallDark);
  d.r(0, 15, 16, 1, C.ink);
}

function quietSign(d) {
  faceUpper(d);
  plate(d, 3, 4, 10, 9, '#f4f1de', S.violetDark);
  // speaker with a slash: "please keep it quiet"
  d.r(5, 7, 2, 3, S.violetDark); d.r(7, 6, 1, 5, S.violetDark); d.r(8, 5, 1, 7, S.violetDark);
  for (let i = 0; i < 6; i++) d.p(5 + i, 11 - i, C.red);
  for (let i = 0; i < 6; i++) d.p(6 + i, 11 - i, C.red, 0.6);
}

// ---- props -----------------------------------------------------------------------------------
/** One half of a 2-wide study carrel: fabric privacy panel, wood desk, monitor (left) or books (right). */
function carrel(d, left) {
  const X = (x, w = 1) => (left ? x : 16 - x - w);
  d.shadow(8.5, 15, 8, 1.2);
  // privacy panel (back and outer side)
  d.r(0, 0, 16, 7, S.fabric); d.r(0, 0, 16, 1, '#a9a6c4'); d.r(0, 6, 16, 1, S.fabricDark);
  for (let x = 1; x < 16; x += 3) d.r(x, 2, 1, 3, S.fabricDark, 0.35);
  d.r(X(0), 0, 1, 13, S.fabricDark); d.r(X(1), 1, 1, 11, '#a9a6c4', left ? 0.8 : 0.3);
  // desk
  d.r(0, 7, 16, 4, C.woodLight); d.r(0, 7, 16, 1, '#dcc09a');
  d.r(0, 11, 16, 3, C.wood); d.r(0, 13, 16, 1, C.woodDark);
  if (left) {
    // monitor showing a study question
    d.r(5, 2, 10, 7, C.ink); d.r(6, 3, 8, 5, '#26314a');
    d.r(7, 4, 5, 1, S.cyan); d.r(7, 6, 4, 1, '#9fb3c8'); d.r(12, 6, 1, 1, C.greenLight);
    d.r(9, 9, 2, 1, C.steelDark);
    d.r(3, 9, 2, 1, C.steelDark); // mouse
  } else {
    d.r(1, 9, 10, 1, '#e3e8ed'); d.r(1, 9, 10, 1, '#000000', 0.08); // keyboard
    // books and a small lamp
    for (const [x, c] of [[8, C.red], [10, C.blue], [12, '#7a4fa0']]) { d.r(x, 2, 2, 5, c); d.r(x, 2, 2, 1, '#ffffff', 0.25); }
    d.r(2, 2, 4, 2, C.yellow); d.r(3, 4, 1, 3, C.steelDark); d.r(2, 6, 3, 1, C.steelDark); // desk lamp
  }
}

/** A chair at a carrel, seen from behind. You can stand on it (it doesn't block): that is sitting down. */
function carrelChair(d) {
  chairBack(d, S.violet, S.violetDark);
}

function vrPodTop(d) {
  // headset arm arching over the seat; the headset hangs at the bottom of the tile
  d.r(3, 1, 10, 2, C.steelDark); d.r(3, 1, 10, 1, C.steelLight);
  d.r(3, 1, 2, 15, C.steelDark); d.r(3, 1, 1, 15, C.steel);
  d.r(11, 1, 2, 15, C.steelDark); d.r(11, 1, 1, 15, C.steel);
  d.r(7, 3, 2, 6, C.steelDark);
  d.r(5, 9, 6, 4, C.ink); d.r(5, 9, 6, 1, '#4a5368'); d.r(6, 11, 4, 1, S.cyan); // the headset
  d.r(4, 10, 1, 2, '#3b4455'); d.r(11, 10, 1, 2, '#3b4455');
  d.p(12, 2, C.greenLight); d.p(4, 2, S.cyan);
}

function vrPodBottom(d) {
  // glowing round platform and a reclining seat
  d.ellipse(8, 11, 7.5, 4, S.cyanDark, 0.8);
  d.ellipse(8, 11, 6.5, 3.2, S.sim);
  d.ellipse(8, 11, 7.5, 4, S.cyan, 0.25);
  d.r(3, 0, 2, 9, C.steelDark); d.r(11, 0, 2, 9, C.steelDark); // arm legs reach the floor
  d.r(3, 0, 1, 9, C.steel); d.r(11, 0, 1, 9, C.steel);
  d.r(5, 1, 6, 5, S.violet); d.r(5, 1, 6, 1, S.violetLight); // backrest
  d.r(5, 6, 6, 4, S.violetDark); d.r(6, 6, 4, 1, S.violetLight, 0.6); // seat
  d.r(5, 10, 6, 2, '#3b4455');
}

function simConsole(d) {
  d.shadow(9, 15, 8, 1.2);
  d.r(0, 7, 16, 3, '#55606f'); d.r(0, 7, 16, 1, '#6d7888'); // desk top
  d.r(0, 10, 16, 4, S.simWallDark); d.r(0, 13, 16, 1, C.ink);
  for (const x of [1, 9]) { d.r(x, 1, 6, 6, C.ink); d.r(x + 1, 2, 4, 4, '#1c2a33'); }
  // ECG trace on the left screen, bars on the right one
  for (const [x, y] of [[2, 4], [3, 4], [4, 2], [4, 5], [5, 4]]) d.p(x, y, C.greenLight);
  for (const [x, h] of [[10, 2], [11, 3], [12, 1], [13, 4]]) d.r(x, 6 - h, 1, h, S.cyan);
  d.r(4, 8, 8, 1, '#e3e8ed', 0.8); // keyboard
  d.p(14, 11, C.greenLight); d.p(14, 12, C.yellow);
}

function server(d, top) {
  d.r(2, 0, 12, 16, '#22262f'); d.r(2, 0, 1, 16, '#3b4455'); d.r(13, 0, 1, 16, '#15181e');
  if (top) d.r(2, 0, 12, 2, '#3b4455');
  for (let y = top ? 3 : 1; y < (top ? 16 : 13); y += 3) {
    d.r(3, y, 10, 2, '#2c313c'); d.r(3, y, 10, 1, '#3b4455');
    d.p(11, y + 1, (y * 7) % 3 ? C.greenLight : S.cyan); d.p(9, y + 1, (y * 5) % 4 ? S.cyanDark : C.yellow);
  }
  if (!top) { d.r(2, 14, 12, 2, C.ink); d.shadow(9, 15.5, 7, 0.8); }
}

function headsetShelf(d) {
  d.shadow(9, 15, 7, 1.2);
  d.r(1, 3, 14, 11, C.woodDeep); d.r(1, 3, 14, 1, C.woodDark);
  for (const y of [4, 9]) {
    d.r(2, y + 4, 12, 1, C.woodDark);
    for (const x of [2, 8]) { d.r(x, y + 1, 5, 3, C.ink); d.r(x + 1, y + 2, 3, 1, S.cyan); }
  }
  d.r(1, 13, 14, 1, C.ink);
}

function beanbag(d) {
  d.shadow(8.5, 13.5, 7, 2);
  d.ellipse(8, 10, 6.5, 4.5, S.violetDark);
  d.ellipse(7.5, 9, 5.5, 3.8, S.violet);
  d.ellipse(6, 7.5, 2.5, 1.5, S.violetLight, 0.7);
  d.ellipse(9, 10, 3, 1.5, S.violetDark, 0.5); // dent where you sit
}

function bookCart(d) {
  cartBody(d, '#7a6a9a', S.violetDark, S.violetLight);
  const colors = [C.red, C.blue, C.yellow, C.green, C.white, '#7a4fa0', C.teal];
  for (let x = 3; x < 13; x += 2) d.r(x, 0, 2, 3, colors[x % colors.length]);
}

function studyTable(d) {
  d.shadow(8.5, 14, 7.5, 2);
  d.ellipse(8, 8, 7.5, 5, C.woodDark);
  d.ellipse(8, 7.5, 7, 4.5, C.woodLight);
  d.ellipse(6, 6, 3, 1.5, '#dcc09a', 0.6);
  d.r(7, 12, 2, 2, C.woodDeep);
  // an open review book and a pencil
  d.r(4, 5, 4, 4, '#f5f7f9'); d.r(8, 5, 4, 4, '#e3e8ed'); d.r(8, 5, 1, 4, C.steelDark, 0.5);
  for (const y of [6, 7]) { d.r(5, y, 2, 1, '#9aa3ad'); d.r(9, y, 2, 1, '#9aa3ad'); }
  d.r(11, 9, 3, 1, C.yellow);
}

// ---- pictures --------------------------------------------------------------------------------
/** The VR lab's wall screen (64x32 px): a glowing wireframe patient and a monitor trace. */
function simScreen(P) {
  P.r(1, 2, 62, 28, '#000000', 0.2);
  P.r(0, 1, 62, 27, '#1a1f2a'); P.r(1, 2, 60, 25, '#0f2a33');
  for (let y = 4; y < 26; y += 4) P.r(2, y, 58, 1, '#14404a', 0.8); // scan lines
  // wireframe figure (head, body, arms, legs)
  const c = '#6fe3ea';
  P.ellipse(17, 7, 3, 3, c, 0.9); P.ellipse(17, 7, 2, 2, '#0f2a33');
  P.r(16, 10, 3, 9, c, 0.85); P.r(13, 11, 9, 1, c, 0.85);
  P.r(12, 11, 1, 7, c, 0.8); P.r(22, 11, 1, 7, c, 0.8);
  P.r(15, 19, 1, 7, c, 0.8); P.r(19, 19, 1, 7, c, 0.8);
  P.ellipse(17, 13, 1, 1, C.red, 0.9); // a highlighted spot
  // vitals panel: ECG trace and a few bars
  const trace = [[30, 9], [31, 9], [32, 9], [33, 8], [34, 9], [35, 9], [36, 4], [37, 12], [38, 9], [39, 9], [40, 9], [41, 8], [42, 9],
    [43, 9], [44, 9], [45, 4], [46, 12], [47, 9], [48, 9], [49, 9], [50, 8], [51, 9], [52, 9], [53, 9], [54, 4], [55, 12], [56, 9], [57, 9]];
  for (const [x, y] of trace) P.r(x, y, 1, 1, C.greenLight);
  for (const [x, w, col] of [[30, 14, C.yellow], [30, 22, S.cyan], [30, 9, '#e07aa0']]) P.r(x, 16 + (col === C.yellow ? 0 : col === S.cyan ? 3 : 6), w, 2, col, 0.85);
  P.r(46, 16, 11, 9, '#14404a'); P.r(47, 17, 9, 1, S.cyan); P.r(47, 20, 6, 1, '#9fb3c8'); P.r(47, 23, 7, 1, '#9fb3c8');
  // frame
  P.r(0, 1, 62, 1, '#4a5368'); P.r(0, 1, 1, 27, '#4a5368'); P.r(61, 1, 1, 27, '#15181e'); P.r(0, 27, 62, 1, '#15181e');
  P.r(58, 25, 2, 1, C.greenLight);
}

/** Cork pinboard in the Commons (48x16 px) with flashcards and notes. */
function pinboard(P) {
  P.r(2, 2, 45, 12, '#000000', 0.15);
  P.r(1, 1, 46, 12, C.woodDark); P.r(2, 2, 44, 10, '#c79a62');
  const rnd = rand(91);
  for (let i = 0; i < 40; i++) P.r(2 + Math.floor(rnd() * 44), 2 + Math.floor(rnd() * 10), 1, 1, '#b5884f');
  const cards = [[4, 3, 8, 6, '#ffffff'], [14, 4, 7, 5, '#fdf3c4'], [23, 3, 9, 7, '#e4f3fa'], [34, 4, 6, 5, '#fbe3ea'], [41, 3, 4, 6, '#e8f4e4']];
  for (const [x, y, w, h, paper] of cards) {
    P.r(x + 1, y + 1, w, h, '#000000', 0.15);
    P.r(x, y, w, h, paper);
    for (let k = y + 2; k < y + h - 1; k += 2) P.r(x + 1, k, w - 2, 1, '#9aa3ad');
    P.r(x + Math.floor(w / 2), y, 1, 1, C.red); // pin
  }
}

const ART = {
  'study-carpet': (d) => carpet(d, 1),
  'study-carpet-b': (d) => carpet(d, 2),
  'sim-floor': (d) => simFloor(d, false),
  'sim-floor-glow': (d) => simFloor(d, true),
  'study-face-lower': studyLower,
  'sim-face-upper': simUpper,
  'sim-face-lower': simLower,
  'quiet-sign': quietSign,
  'carrel-l': (d) => carrel(d, true),
  'carrel-r': (d) => carrel(d, false),
  'vr-pod-top': vrPodTop,
  'vr-pod-bottom': vrPodBottom,
  'sim-console': simConsole,
  'server-top': (d) => server(d, true),
  'server-bottom': (d) => server(d, false),
  'headset-shelf': headsetShelf,
  beanbag,
  'book-cart': bookCart,
  'study-table': studyTable,
  'carrel-chair': carrelChair,
  ...pictureArt('sim-screen', 4, 2, simScreen, (d, c, r) => (r === 0 ? simUpper(d) : simLower(d))),
  ...pictureArt('pinboard', 3, 1, pinboard, (d) => faceUpper(d)),
};

// ---------------------------------------------------------------------------------------------
// Map
// ---------------------------------------------------------------------------------------------
const f = createFloor({ id: 'study', W: 34, H: 19, tiles: TILES, art: ART, kind: 'study' });
const { F, deco, prop } = f;
f.solid();

const carpetAt = (x, y) => F((x * 5 + y * 3) % 7 === 0 ? 'study-carpet-b' : 'study-carpet');

// Commons hallway (rows 3-6) under its north wall (rows 1-2)
f.faces(1, f.W - 2, 1, 'face-upper', F('study-face-lower'));
for (let y = 3; y <= 6; y++) for (let x = 1; x <= f.W - 2; x++) f.open(x, y, x, y, carpetAt(x, y));

// Study Hall (west) and VR Sim Lab (east)
const hall = { x0: 1, x1: 17, door: 9 };
const lab = { x0: 19, x1: 32, door: 21 };
f.faces(hall.x0, hall.x1, 8, 'face-upper', F('study-face-lower'));
for (let y = 10; y <= 17; y++) for (let x = hall.x0; x <= hall.x1; x++) f.open(x, y, x, y, carpetAt(x, y));
f.faces(lab.x0, lab.x1, 8, F('sim-face-upper'), F('sim-face-lower'));
f.open(lab.x0, 10, lab.x1, 17, F('sim-floor'));
f.door(hall.door, 7, carpetAt(hall.door, 7));
f.door(lab.door, 7, F('sim-floor'));

f.elevator(3, 1);

// ---- Commons: window, pinboard, quiet sign, benches ------------------------------------------
for (const x of [8, 9]) { deco(x, 1, 'window-upper'); deco(x, 2, 'window-lower'); }
picture(f, 'pinboard', 3, 1, 13, 1); // x 13-15
deco(17, 1, F('quiet-sign'));
for (const x of [22, 23]) { deco(x, 1, 'window-upper'); deco(x, 2, 'window-lower'); }
deco(26, 1, 'face-clock');
deco(29, 1, 'face-picture');
prop(1, 3, 'plant');
prop(11, 3, 'water-cooler');
prop(19, 3, 'waiting-chairs'); prop(20, 3, 'waiting-chairs');
prop(25, 3, 'plant');
prop(32, 3, 'plant');
prop(32, 6, F('beanbag'));
prop(1, 6, 'bins');

// ---- Study Hall: carrels in two rows, shelves, reading corner ---------------------------------
deco(2, 8, 'face-clock');
deco(hall.door + 3, 8, F('quiet-sign'));
deco(16, 8, 'face-picture');
const carrels = [];
for (const y of [10, 13]) {
  for (const x of [2, 5, 12, 15]) {
    prop(x, y, F('carrel-l')); prop(x + 1, y, F('carrel-r'));
    carrels.push([x, y]);
  }
}
// a chair in front of each desk: you stand on it (sit down) to use the computer
for (const [x, y] of carrels) for (const dx of [0, 1]) prop(x + dx, y + 1, F('carrel-chair'));
prop(1, 10, 'shelf-upper'); prop(1, 11, 'shelf-lower');
prop(17, 10, 'shelf-upper'); prop(17, 11, 'shelf-lower');
prop(8, 16, F('study-table')); prop(10, 16, F('study-table'));
prop(1, 17, F('beanbag')); prop(2, 17, F('beanbag'));
prop(17, 17, 'plant');
prop(13, 17, F('book-cart'));
prop(5, 17, 'printer');

// ---- VR Sim Lab: pods, wall screen, console, racks --------------------------------------------
picture(f, 'sim-screen', 4, 2, 25, 8); // x 25-28, rows 8-9
const pods = [24, 27, 30];
for (const x of pods) {
  prop(x, 12, F('vr-pod-top')); prop(x, 13, F('vr-pod-bottom'));
  f.put('floor', x, 14, F('sim-floor-glow'));
}
prop(32, 10, F('server-top')); prop(32, 11, F('server-bottom'));
prop(19, 10, F('headset-shelf'));
prop(19, 17, F('sim-console')); prop(20, 17, F('sim-console'));
prop(32, 17, 'plant');

// ---- Light, spawns, labels -------------------------------------------------------------------
f.autoShade();
f.lights(4, 3, f.W - 2, 7);
f.lights(15, 3, 16, 6);

f.start(3, 4, 'down');

f.label('Study Space', 17, 0, 8);
f.label('Elevator', 4, 0, 4);
f.label('Study Hall', hall.door - 3, 7, 5);
f.label('VR Sim Lab', lab.door + 4, 7, 5);

// study stations: every carrel (both halves) and every VR pod (both tiles)
for (const [x, y] of carrels) f.station(x, y, 'computer', { w: 2 });
for (const x of pods) f.station(x, 12, 'vr', { h: 2 });

// ---- People and things to look at (content/dialogue/study-world.json) -------------------------
f.person(21, 16, 'sim-tech', { facing: 'down', wander: 1 });
f.person(6, 11, 'study-student', { facing: 'up' });
f.person(14, 4, 'study-resident', { facing: 'left', walk: [-6, 0] });
f.look(13, 1, 'pinboard', { w: 3, h: 2 });
f.look(17, 1, 'quiet-sign', { h: 2 });
f.look(25, 9, 'sim-screen', { w: 4 });
f.look(19, 10, 'headset-shelf');

f.write();
