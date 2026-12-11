// Study Space (floor 8): where students run custom study sessions. A "study" map: no attending, no beds;
// study stations (computer carrels) open the study-session menu.
// Run:  node scripts/floors/study.mjs
// Output: public/assets/maps/study-floor.tmj and public/assets/tiles/study-props.png
//
// Layout. North (rows 0-6): the Commons hallway with the elevator, a window, the pinboard and benches.
// South (rows 7-18): the Study Hall: three blocks of computer carrels in two rows, bookshelves, a study
// coordinator, reading tables and a beanbag corner.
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
  // walls
  ['study-face-lower', true],
  ['quiet-sign', true],
  // props
  ['carrel-l', true],
  ['carrel-r', true],
  ['beanbag', true],
  ['book-cart', true],
  ['study-table', true],
  ['carrel-chair', false],
  // pictures
  ...pictureTiles('pinboard', 3, 1, true),
];

const S = {
  carpet: '#5d6290', carpetDark: '#4f5480', carpetLight: '#6f74a2',
  violet: '#6a58a8', violetDark: '#4c3f80', violetLight: '#8c7cc4',
  cyan: '#4fd1d9', fabric: '#8a86a8', fabricDark: '#6d6a8c',
};

// ---- floors ----------------------------------------------------------------------------------
function carpet(d, seed) {
  d.r(0, 0, 16, 16, S.carpet);
  const rnd = rand(seed);
  for (let i = 0; i < 26; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), rnd() < 0.5 ? S.carpetDark : S.carpetLight, 0.7);
  if (seed === 2) for (const [x, y] of [[3, 3], [11, 11]]) { d.r(x, y, 2, 2, S.violetLight, 0.5); } // small pattern
}

// ---- walls -----------------------------------------------------------------------------------
function studyLower(d) {
  faceLower(d);
  d.r(0, 4, 16, 7, S.violet); d.r(0, 4, 16, 1, S.violetLight); d.r(0, 10, 16, 1, S.violetDark);
  for (const x of [3, 11]) d.r(x, 6, 2, 3, S.violetDark, 0.6);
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
  'study-face-lower': studyLower,
  'quiet-sign': quietSign,
  'carrel-l': (d) => carrel(d, true),
  'carrel-r': (d) => carrel(d, false),
  beanbag,
  'book-cart': bookCart,
  'study-table': studyTable,
  'carrel-chair': carrelChair,
  ...pictureArt('pinboard', 3, 1, pinboard, (d) => faceUpper(d)),
};

// ---------------------------------------------------------------------------------------------
// Map
// ---------------------------------------------------------------------------------------------
const f = createFloor({ id: 'study', W: 27, H: 19, tiles: TILES, art: ART, kind: 'study' });
const { F, deco, prop } = f;
f.solid();

const carpetAt = (x, y) => F((x * 5 + y * 3) % 7 === 0 ? 'study-carpet-b' : 'study-carpet');

// Commons hallway (rows 3-6) under its north wall (rows 1-2)
f.faces(1, f.W - 2, 1, 'face-upper', F('study-face-lower'));
for (let y = 3; y <= 6; y++) for (let x = 1; x <= f.W - 2; x++) f.open(x, y, x, y, carpetAt(x, y));

// Study Hall: the whole south side
const hall = { x0: 1, x1: f.W - 2, door: 9 };
f.faces(hall.x0, hall.x1, 8, 'face-upper', F('study-face-lower'));
for (let y = 10; y <= 17; y++) for (let x = hall.x0; x <= hall.x1; x++) f.open(x, y, x, y, carpetAt(x, y));
f.door(hall.door, 7, carpetAt(hall.door, 7));

f.elevator(3, 1);

// ---- Commons: windows, pinboard, quiet sign, seats -----------------------------------------
for (const x of [7, 8]) { deco(x, 1, 'window-upper'); deco(x, 2, 'window-lower'); }
picture(f, 'pinboard', 3, 1, 12, 1); // x 12-14
deco(16, 1, F('quiet-sign'));
for (const x of [19, 20]) { deco(x, 1, 'window-upper'); deco(x, 2, 'window-lower'); }
deco(23, 1, 'face-clock');
prop(1, 3, 'plant');
prop(10, 3, 'water-cooler');
prop(17, 3, 'waiting-chairs'); prop(18, 3, 'waiting-chairs');
prop(25, 3, 'plant');
prop(25, 6, F('beanbag'));
prop(1, 6, 'bins');

// ---- Study Hall: carrels in two rows, shelves, reading corner ---------------------------------
deco(2, 8, 'face-clock');
deco(hall.door + 3, 8, F('quiet-sign'));
deco(16, 8, 'face-picture');
deco(23, 8, 'face-board');
const carrels = [];
for (const y of [10, 13]) {
  for (const x of [2, 5, 12, 15, 19, 22]) {
    prop(x, y, F('carrel-l')); prop(x + 1, y, F('carrel-r'));
    carrels.push([x, y]);
  }
}
// a chair in front of each desk: you stand on it (sit down) to use the computer
for (const [x, y] of carrels) for (const dx of [0, 1]) prop(x + dx, y + 1, F('carrel-chair'));
prop(1, 10, 'shelf-upper'); prop(1, 11, 'shelf-lower');
prop(25, 10, 'shelf-upper'); prop(25, 11, 'shelf-lower');
prop(8, 16, F('study-table')); prop(10, 16, F('study-table')); prop(17, 16, F('study-table'));
prop(1, 17, F('beanbag')); prop(2, 17, F('beanbag'));
prop(25, 17, 'plant');
prop(13, 17, F('book-cart'));
prop(5, 17, 'printer');
prop(21, 17, 'shelf-lower'); prop(22, 17, 'shelf-lower');

// ---- Light, spawns, labels -------------------------------------------------------------------
f.autoShade();
f.lights(4, 3, f.W - 2, 7);
f.lights(15, 3, f.W - 2, 6);

f.start(3, 4, 'down');

f.label('Study Space', 14, 0, 8);
f.label('Elevator', 4, 0, 4);
f.label('Study Hall', hall.door - 3, 7, 5);

// study stations: every carrel (both halves)
for (const [x, y] of carrels) f.station(x, y, 'computer', { w: 2 });

// ---- People and things to look at (content/dialogue/study-world.json) -------------------------
f.person(20, 15, 'study-coordinator', { facing: 'down', wander: 2 });
f.person(6, 11, 'study-student', { facing: 'up' });
f.person(14, 4, 'study-resident', { facing: 'left', walk: [-6, 0] });
f.look(12, 1, 'pinboard', { w: 3, h: 2 });
f.look(16, 1, 'quiet-sign', { h: 2 });

f.write();
