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
import { hd, rand } from '../lib/pixels.mjs';
import { ball, line, panel, softShadow, speckle, tone, vgrad } from '../lib/hd.mjs';
import { faceLowerHD, faceUpperHD } from '../art/hospital-hd.mjs';
import { cartBody, chairBack } from '../art/hospital-hd-more.mjs';
import { picture, pictureArtHD, pictureTiles } from '../lib/pictures.mjs';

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
  violet: '#6a58a8', violetDark: '#4c3f80', violetLight: '#8c7cc4', violetDeep: '#352b5e',
  cyan: '#4fd1d9', fabric: '#8a86a8', fabricDark: '#6d6a8c', fabricLight: '#a9a6c4',
  wood: '#b08a62', woodLight: '#c9a77c', woodTop: '#dcc09a', woodDark: '#8a6d4f', woodDeep: '#5f4a37',
};

// ---- floors ----------------------------------------------------------------------------------
/** Low-pile carpet tile; pattern = true adds the small violet motif. */
function carpet(d, seed, pattern) {
  d.r(0, 0, 32, 32, S.carpet);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if ((x * 2 + y) % 7 === 0) d.p(x, y, S.carpetDark, 0.35);
  speckle(d, 0, 0, 32, 32, [S.carpetDark, S.carpetLight, '#565b88'], 70, seed);
  speckle(d, 0, 0, 32, 32, ['#7b80ae'], 14, seed + 1, 0.7);
  if (pattern) {
    for (const [x, y] of [[7, 7], [23, 23]]) {
      for (let dy = -3; dy <= 3; dy++) {
        const half = 3 - Math.abs(dy);
        d.r(x - half, y + dy, half * 2 + 1, 1, S.violetLight, 0.45);
      }
      d.p(x, y, '#b3a6e0', 0.8);
    }
  }
}

// ---- walls -----------------------------------------------------------------------------------
/** Lower wall face with a violet band (rows 8-21) above the baseboard. */
function studyLower(d) {
  faceLowerHD(d);
  d.r(0, 8, 32, 14, S.violet);
  speckle(d, 0, 10, 32, 10, ['#62509e', '#7363b0'], 20, 71, 0.7);
  d.r(0, 8, 32, 2, S.violetLight);
  d.r(0, 8, 32, 1, '#a99ad8');
  d.r(0, 10, 32, 1, S.violetDark);
  d.r(0, 20, 32, 2, S.violetDark);
  d.r(0, 21, 32, 1, S.violetDeep);
  // acoustic panels
  for (const x of [5, 21]) {
    d.r(x, 12, 6, 7, S.violetDark, 0.35);
    d.r(x, 12, 6, 1, S.violetDark, 0.8);
    d.r(x, 12, 1, 7, S.violetDark, 0.6);
    d.r(x, 18, 6, 1, S.violetLight, 0.6);
  }
}

function quietSign(d) {
  faceUpperHD(d);
  d.r(7, 9, 20, 19, '#0b0f1e', 0.16);
  panel(d, 6, 8, 20, 19, '#f4f1de', { outline: S.violetDark, light: '#ffffff', dark: '#ddd8c0' });
  d.r(7, 9, 18, 2, S.violet);
  // a speaker with a red slash: "please keep it quiet"
  d.r(10, 15, 3, 6, S.violetDark);
  for (let i = 0; i < 4; i++) d.r(13 + i, 14 - i, 1, 8 + i * 2, S.violetDark);
  d.r(19, 16, 1, 4, S.violetDark, 0.6);
  d.r(21, 15, 1, 6, S.violetDark, 0.4);
  line(d, 10, 24, 22, 12, '#d94b4b');
  line(d, 11, 24, 23, 12, '#d94b4b');
  line(d, 11, 25, 23, 13, '#a83a3a', 0.5);
}

// ---- props -----------------------------------------------------------------------------------
/** One half of a 2-wide study carrel: fabric privacy panel, wood desk, monitor (left) or books (right). */
function carrel(d, left) {
  const X = (x, w = 1) => (left ? x : 32 - x - w);
  softShadow(d, left ? 20 : 14, 30, 17, 2);
  // privacy panel (back), with a fabric weave
  d.r(0, 0, 32, 14, S.fabric);
  for (let y = 2; y < 12; y++) for (let x = 0; x < 32; x++) if ((x + y) % 3 === 0) d.p(x, y, S.fabricDark, 0.25);
  d.r(0, 0, 32, 2, S.fabricLight);
  d.r(0, 0, 32, 1, '#c4c1da');
  d.r(0, 12, 32, 2, S.fabricDark);
  // side panel on the outer edge
  d.r(X(0, 3), 0, 3, 27, S.fabricDark);
  d.r(left ? 0 : 31, 0, 1, 27, left ? S.fabricLight : '#55526f');
  d.r(X(0, 3), 0, 3, 1, '#c4c1da');
  // desk
  d.r(X(3, 29), 14, 29, 8, S.woodLight);
  d.r(X(3, 29), 14, 29, 1, S.woodTop);
  speckle(d, left ? 3 : 0, 15, 29, 6, [tone(S.woodLight, -0.06)], 10, left ? 3 : 4, 0.8);
  d.r(X(3, 29), 22, 29, 4, S.wood);
  d.r(X(3, 29), 22, 29, 1, tone(S.wood, 0.12));
  d.r(X(3, 29), 26, 29, 1, S.woodDark);
  d.r(X(3, 3), 27, 3, 3, S.woodDeep); // leg at the outer end
  if (left) {
    // monitor showing a study question
    panel(d, 10, 2, 20, 15, '#1f2633', { outline: '#11151c', light: '#343c4a' });
    vgrad(d, 12, 4, 16, 10, '#2d3a58', '#222b44');
    d.r(13, 5, 10, 1, S.cyan);
    for (const [y, w] of [[8, 8], [10, 11], [12, 6]]) {
      d.r(13, y, 1, 1, '#9fb3c8');
      d.r(15, y, w, 1, '#9fb3c8');
    }
    d.r(15, 10, 1, 1, '#62b06f'); // the answer ticked
    d.r(18, 17, 4, 2, '#3a4350');
    d.r(16, 19, 8, 1, '#3a4350');
    // mouse
    panel(d, 5, 18, 3, 4, '#e3e8ed', { outline: '#8e9aa6' });
  } else {
    // keyboard
    panel(d, 1, 18, 18, 4, '#e3e8ed', { outline: '#9aa5b1' });
    for (let x = 3; x < 17; x += 2) d.p(x, 19, '#b8c0c9');
    // books and a desk lamp
    for (const [x, h, c] of [[15, 11, '#d94b4b'], [18, 12, '#4a7fb0'], [21, 10, '#7a4fa0'], [24, 11, '#3f8f4f']]) {
      d.r(x, 16 - h, 3, h, c);
      d.r(x, 16 - h, 1, h, tone(c, 0.25));
      d.r(x + 2, 16 - h, 1, h, tone(c, -0.3));
      d.r(x, 18 - h, 3, 1, '#e9c46a', 0.8);
    }
    d.r(4, 6, 2, 9, '#5b6470'); // lamp arm
    d.r(3, 15, 5, 2, '#5b6470');
    d.r(3, 15, 5, 1, '#7d8794');
    ball(d, 6, 4, 4, 2.6, '#e9c46a', '#8a6d1f');
    d.ellipse(7, 12, 5, 2, '#fff6c8', 0.18); // its glow on the panel
  }
}

/** A chair at a carrel, seen from behind. You can stand on it (it doesn't block): that is sitting down. */
function carrelChair(d) {
  chairBack(d, S.violet, S.violetDark);
}

function beanbag(d) {
  softShadow(d, 18, 27, 14, 3);
  d.ellipse(16, 19, 13.5, 9.5, S.violetDeep);
  d.ellipse(16, 18.5, 12.6, 8.6, S.violetDark);
  d.ellipse(15, 17.5, 11, 7.4, S.violet);
  d.ellipse(11.5, 14, 5, 2.8, S.violetLight, 0.7);
  d.ellipse(10.5, 13, 2, 1, '#b3a6e0', 0.8);
  d.ellipse(18, 19.5, 6, 3, S.violetDark, 0.55); // dent where you sit
  d.ellipse(17, 18.5, 4, 1.6, S.violetDeep, 0.25);
  // seams
  line(d, 4, 19, 9, 24, S.violetDark, 0.7);
  line(d, 27, 15, 28, 20, S.violetDark, 0.7);
}

function bookCart(d) {
  cartBody(d, '#7a6a9a', S.violetDeep, S.violetLight);
  const colors = ['#d94b4b', '#4a7fb0', '#e9c46a', '#3f8f4f', '#f5f7f9', '#7a4fa0', '#2f7f7a', '#b8562c'];
  for (let i = 0, x = 6; x < 26; i++) {
    const w = 2 + (i % 2);
    const h = 6 + ((i * 3) % 3);
    const c = colors[i % colors.length];
    d.r(x, 7 - h, w, h, c);
    d.r(x, 7 - h, 1, h, tone(c, 0.25));
    d.r(x, 9 - h, w, 1, tone(c, -0.3));
    x += w;
  }
  d.r(6, 7, 20, 1, '#0b0f1e', 0.2);
}

function studyTable(d) {
  softShadow(d, 18, 28, 14, 3);
  d.r(14, 22, 4, 6, S.woodDeep);
  d.r(14, 22, 1, 6, S.woodDark);
  d.ellipse(16, 15, 15, 10, S.woodDeep);
  d.ellipse(16, 14.5, 14.2, 9.2, S.woodDark);
  d.ellipse(16, 14, 13.4, 8.4, S.woodLight);
  d.ellipse(13, 11.5, 7, 3.5, S.woodTop, 0.7);
  // an open review book and a pencil
  d.r(9, 11, 15, 9, '#0b0f1e', 0.12);
  panel(d, 8, 10, 8, 8, '#f5f7f9', { outline: '#9aa5b1' });
  panel(d, 15, 10, 8, 8, '#e3e8ed', { outline: '#9aa5b1' });
  d.r(15, 10, 1, 8, '#7d8794');
  for (const y of [12, 14, 16]) {
    d.r(10, y, 4, 1, '#9aa3ad');
    d.r(17, y, 4, 1, '#9aa3ad');
  }
  d.r(10, 12, 2, 1, '#4a7fb0');
  line(d, 21, 21, 27, 19, '#e9c46a');
  line(d, 21, 22, 27, 20, '#c9a24a');
  d.p(27, 19, '#f2a7a7');
  d.p(20, 22, '#1f2633');
}

// ---- pictures --------------------------------------------------------------------------------
/** Cork pinboard in the Commons (96x32 px over 3 tiles) with flashcards and notes. */
function pinboard(P) {
  P.r(4, 5, 90, 23, '#0b0f1e', 0.15);
  P.r(2, 3, 92, 24, S.woodDeep);
  P.r(2, 3, 92, 1, S.woodLight);
  P.r(2, 3, 1, 24, S.woodLight);
  P.r(3, 4, 90, 22, S.woodDark);
  P.r(5, 6, 86, 18, '#c79a62');
  const rnd = rand(91);
  for (let i = 0; i < 160; i++) P.p(5 + Math.floor(rnd() * 86), 6 + Math.floor(rnd() * 18), ['#b5884f', '#d6ab73', '#a87d47'][i % 3]);
  P.r(5, 6, 86, 1, '#a87d47', 0.7); // the frame's shadow on the cork
  P.r(5, 6, 1, 18, '#a87d47', 0.7);
  const cards = [[9, 8, 15, 12, '#ffffff', '#d94b4b'], [28, 9, 13, 10, '#fdf3c4', '#4a7fb0'], [45, 7, 17, 14, '#e4f3fa', '#3f8f4f'],
    [66, 9, 12, 10, '#fbe3ea', '#e9c46a'], [81, 7, 8, 12, '#e8f4e4', '#d94b4b']];
  for (const [x, y, w, h, paper, pin] of cards) {
    P.r(x + 1, y + 1, w, h, '#0b0f1e', 0.18);
    P.r(x, y, w, h, paper);
    P.r(x, y + h - 1, w, 1, '#000000', 0.08);
    P.r(x, y, w, 1, '#ffffff', 0.7);
    P.r(x + 2, y + 3, Math.min(6, w - 4), 1, '#4c3f80'); // a heading
    for (let k = y + 5; k < y + h - 1; k += 2) P.r(x + 2, k, w - 4 - (Math.floor(k / 2) % 2) * 2, 1, '#9aa3ad');
    const px = x + Math.floor(w / 2);
    P.ellipse(px + 0.5, y + 0.5, 1.6, 1.6, pin);
    P.p(px, y, '#ffffff');
  }
  // a little hand-drawn heart diagram on one card
  P.ellipse(51, 15, 2, 2, '#d94b4b');
  P.ellipse(55, 15, 2, 2, '#d94b4b');
  P.r(50, 16, 7, 1, '#d94b4b');
  P.r(51, 17, 5, 1, '#d94b4b');
  P.r(52, 18, 3, 1, '#d94b4b');
  P.p(53, 19, '#d94b4b');
}

const ART = {
  'study-carpet': hd((d) => carpet(d, 1, false)),
  'study-carpet-b': hd((d) => carpet(d, 2, true)),
  'study-face-lower': hd(studyLower),
  'quiet-sign': hd(quietSign),
  'carrel-l': hd((d) => carrel(d, true)),
  'carrel-r': hd((d) => carrel(d, false)),
  beanbag: hd(beanbag),
  'book-cart': hd(bookCart),
  'study-table': hd(studyTable),
  'carrel-chair': hd(carrelChair),
  ...pictureArtHD('pinboard', 3, 1, pinboard, (d) => faceUpperHD(d)),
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
f.eventSpot('elevator-door', 4, 3); // someone who comes looking for the player (content/events/)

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
