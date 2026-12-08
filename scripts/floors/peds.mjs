// Pediatrics floor: a colourful children's ward built around a ring hallway.
// Run:  node scripts/floors/peds.mjs
// Output: public/assets/maps/peds-floor.tmj and public/assets/tiles/peds-props.png
//
// Layout: two east-west hallways (north and south) joined at both ends, around a central block.
// North side, west -> east: Elevator | Peds workroom (Dr. Nwosu) | Playroom (open, with a wall mural) |
// Rooms 1-3 | Growth check (open corner with scales and a height chart).
// Central block: Rooms 4-6 (doors to the north hallway) | Nurses' pod (open, walk-through) |
// Rooms 7-10 (doors to the south hallway). One bed per room; Rooms 2, 5 and 8 have cribs.
// Rows: 0 cap, 1-2 north faces, 3-7 north rooms, 8 cap, 9-10 hallway wall face, 11-14 north hallway,
//       15 cap, 16-17 central faces, 18-22 central rooms, 23 cap, 24-25 south hallway wall face,
//       26-29 south hallway, 30 cap.

import { createFloor } from '../lib/floor-kit.mjs';
import { C, faceLower, faceUpper, plate, rand } from '../lib/pixels.mjs';
import { aquariumScene, picture, pictureArt, pictureTiles } from '../lib/pictures.mjs';

// ---------------------------------------------------------------------------------------------
// Pediatrics' own tiles (peds-props.png). APPEND ONLY once the map uses them. [name, blocks?]
// ---------------------------------------------------------------------------------------------
const TILES = [
  // floors
  ['peds-hall', false],
  ['peds-hall-dot-a', false],
  ['peds-hall-dot-b', false],
  ['peds-room-floor', false],
  ['play-floor-a', false],
  ['play-floor-b', false],
  ['peds-carpet', false],
  ['rug-tl', false],
  ['rug-t', false],
  ['rug-tr', false],
  ['rug-l', false],
  ['rug-c', false],
  ['rug-r', false],
  ['rug-bl', false],
  ['rug-b', false],
  ['rug-br', false],
  // wall faces
  ['peds-face-lower', true],
  ['peds-face-lower-rail', true],
  ['mural-sky', true],
  ['mural-sun', true],
  ['mural-cloud', true],
  ['mural-bird', true],
  ['mural-rainbow-l', true],
  ['mural-rainbow-r', true],
  ['mural-tree-u', true],
  ['mural-giraffe-u', true],
  ['mural-hills-a', true],
  ['mural-hills-b', true],
  ['mural-tree-l', true],
  ['mural-giraffe-l', true],
  ['mural-elephant', true],
  ['height-chart-u', true],
  ['height-chart-l', true],
  ['face-art', true],
  // props
  ['peds-bed-head', true],
  ['peds-bed-foot', true],
  ['crib-head', true],
  ['crib-foot', true],
  ['parent-sleeper', true],
  ['toy-chest', true],
  ['kid-table', true],
  ['kid-chair-a', true],
  ['kid-chair-b', true],
  ['blocks', true],
  ['beanbag', true],
  ['wagon', true],
  ['infant-scale', true],
  ['stand-scale', true],
  ['easel', true],
  ['book-bin', true],
  ['rocker', true],
  ['balloons', true],
  // freestanding aquarium (2x2: top row drawn over people, bottom row blocks)
  ...pictureTiles('fish-tank', 2, 2, true),
];

// pediatric accents (soft, same brightness family as the shared palette)
const K = {
  orange: '#e08a3c', orangeLight: '#f0ae6c', orangeDark: '#b86a2c', peach: '#f2c49a', peachLight: '#f7d8b8',
  coral: '#d9706a', coralLight: '#e8948e', coralDark: '#b0524e',
  teal: '#4fa3a0', tealLight: '#7cc4bf', tealDark: '#367c7a',
  sky: '#8cc6e6', skyLight: '#b8dcf0', skyDark: '#5f9fc6',
  lemon: '#ecd06f', lemonLight: '#f4e3a0', lemonDark: '#c9a945',
  grape: '#8f78b8', grapeLight: '#ad9bd0', grapeDark: '#6c5a94',
  leaf: '#78b86a', leafLight: '#9ccc8a', leafDark: '#56904c',
  paint: '#cfe5f0', paintLight: '#dcedf5',
};

/** Speckled vinyl with a few coloured confetti flecks. */
function vinyl(d, base, light, dark, seed, confetti = 0) {
  d.r(0, 0, 16, 16, base);
  const rnd = rand(seed);
  for (let i = 0; i < 12; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), rnd() < 0.5 ? light : dark);
  const dots = [K.orange, K.teal, K.sky, K.lemon, K.coral, K.grape];
  for (let i = 0; i < confetti; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), dots[i % dots.length], 0.55);
}

const hall = (d) => {
  vinyl(d, '#e6dfd0', '#f0eadf', '#d8cfbd', 31, 4);
  d.r(0, 15, 16, 1, '#d8cfbd', 0.6); d.r(15, 0, 1, 16, '#d8cfbd', 0.6);
};

/** A painted stepping-stone dot on the hallway floor (way-finding trail). */
function hallDot(d, fill, light, dark) {
  hall(d);
  d.ellipse(8.5, 8.5, 4, 3.2, '#000000', 0.08);
  d.ellipse(8, 8, 4, 3.2, fill);
  d.ellipse(7, 7, 1.6, 1, light);
  d.r(10, 10, 2, 1, dark, 0.7);
}

/** Soft foam play mat, one colour per tile, with interlocking tabs on the edges (playroom floor). */
function playFloor(d, c, light, dark) {
  d.r(0, 0, 16, 16, c);
  const rnd = rand(47);
  for (let i = 0; i < 8; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), light, 0.7);
  d.r(0, 0, 16, 1, light); d.r(0, 0, 1, 16, light, 0.8);
  d.r(0, 15, 16, 1, dark); d.r(15, 0, 1, 16, dark);
  d.r(6, 15, 4, 1, c); d.r(7, 14, 2, 1, dark, 0.6); // tabs
  d.r(15, 6, 1, 4, c); d.r(14, 7, 1, 2, dark, 0.6);
}

/** Rug piece: border on the given sides, star-dot pattern in the middle. */
function rug(d, { t = false, b = false, l = false, r = false }) {
  d.r(0, 0, 16, 16, '#7fb4d3');
  for (const [x, y] of [[3, 3], [11, 11]]) { d.r(x, y, 2, 2, '#a9d0e6'); d.p(x, y, '#d4e9f4'); }
  for (const [x, y] of [[11, 3], [3, 11]]) { d.p(x + 1, y, K.lemonLight); d.r(x, y + 1, 3, 1, K.lemonLight); d.p(x + 1, y + 2, K.lemonLight); }
  const band = (x, y, w, h) => d.r(x, y, w, h, K.coral);
  if (t) { band(0, 0, 16, 3); d.r(0, 0, 16, 1, K.coralLight); d.r(0, 3, 16, 1, K.lemonLight); }
  if (b) { band(0, 13, 16, 3); d.r(0, 15, 16, 1, K.coralDark); d.r(0, 12, 16, 1, K.lemonLight); }
  if (l) { band(0, 0, 3, 16); d.r(0, 0, 1, 16, K.coralLight); d.r(3, t ? 3 : 0, 1, 16 - (t ? 3 : 0) - (b ? 3 : 0), K.lemonLight); }
  if (r) { band(13, 0, 3, 16); d.r(15, 0, 1, 16, K.coralDark); d.r(12, t ? 3 : 0, 1, 16 - (t ? 3 : 0) - (b ? 3 : 0), K.lemonLight); }
  if (t) d.r(l ? 3 : 0, 3, 16 - (l ? 3 : 0) - (r ? 3 : 0), 1, K.lemonLight);
  if (b) d.r(l ? 3 : 0, 12, 16 - (l ? 3 : 0) - (r ? 3 : 0), 1, K.lemonLight);
  if (b) d.r(0, 15, 16, 1, '#000000', 0.12);
  if (r) d.r(15, 0, 1, 16, '#000000', 0.12);
}

/** Lower wall face with a warm orange wainscot and a row of little coloured squares. */
function pedsLower(d) {
  faceLower(d);
  d.r(0, 5, 16, 6, K.peach);
  d.r(0, 5, 16, 1, K.peachLight);
  d.r(0, 10, 16, 1, '#d9a070');
  [K.teal, K.lemon, K.coral, K.sky].forEach((c, i) => {
    d.r(1 + i * 4, 7, 2, 2, c); d.p(1 + i * 4, 7, '#ffffff', 0.35); d.p(2 + i * 4, 8, '#000000', 0.12);
  });
}

/** Upper wall painted as sky (playroom mural). */
function sky(d) {
  faceUpper(d);
  d.r(0, 2, 16, 14, K.paint);
  d.r(0, 2, 16, 1, '#b9d3e0');
  d.r(0, 3, 16, 1, '#c4dbe7');
  const rnd = rand(41);
  for (let i = 0; i < 4; i++) d.p(Math.floor(rnd() * 16), 5 + Math.floor(rnd() * 10), K.paintLight);
}

// rolling hills across the playroom's lower wall; period 32px so tiles a,b,a,b join up
const hillBack = (x) => 3.5 + 2.5 * Math.cos((2 * Math.PI * x) / 32);
const hillFront = (x) => 6 + 2 * Math.cos((2 * Math.PI * (x + 13)) / 32);
function hills(d, part) {
  d.r(0, 0, 16, 11, K.paint);
  for (let x = 0; x < 16; x++) {
    const gx = x + part * 16;
    const hb = Math.round(hillBack(gx));
    const hf = Math.round(hillFront(gx));
    d.r(x, hb, 1, 11 - hb, K.leafLight);
    d.p(x, hb, '#b5dba5');
    d.r(x, hf, 1, 11 - hf, K.leaf);
    d.p(x, hf, '#8cc47e');
  }
  for (const [x, y] of [[3, 9], [11, 8], [7, 10]]) d.p(x, y, K.lemonLight); // little flowers
  d.r(0, 11, 16, 1, C.baseTop);
  d.r(0, 12, 16, 3, C.base);
  d.r(0, 15, 16, 1, C.baseDark);
}

/** A bed rail seen from above: 2px wide, light outer edge on the left. */
function rail(d, x, y, h, c, light, dark) {
  d.r(x, y, 2, h, c);
  d.r(x, y, 1, h, x < 8 ? light : c);
  d.r(x + 1, y, 1, h, x < 8 ? c : dark);
}

/** A crib side seen from above: slats. */
function slats(d, x, y, h) {
  d.r(x, y, 2, h, C.woodLight);
  for (let j = y + 1; j < y + h; j += 2) d.r(x, j, 2, 1, C.woodDark, 0.55);
  d.r(x < 8 ? x : x + 1, y, 1, h, x < 8 ? '#dcc09a' : C.woodDark, 0.8);
}

/** Small cube with lit top/left and shaded right/bottom. */
function cube(d, x, y, s, c, light, dark) {
  d.r(x, y, s, s, c);
  d.r(x, y, s, 1, light); d.r(x, y, 1, s, light, 0.6);
  d.r(x + s - 1, y + 1, 1, s - 1, dark); d.r(x + 1, y + s - 1, s - 1, 1, dark);
}

/** Child's chair, seen from the front. */
function kidChair(d, c, light, dark) {
  d.shadow(8.5, 14, 4.5, 1.3);
  d.r(5, 3, 6, 6, c); d.r(5, 3, 6, 1, light); d.r(10, 4, 1, 5, dark);
  d.r(6, 5, 4, 1, light, 0.5);
  d.r(4, 9, 8, 2, light); d.r(4, 10, 8, 1, c); d.r(11, 9, 1, 2, dark);
  d.r(4, 11, 1, 3, dark); d.r(11, 11, 1, 3, dark);
  d.r(6, 11, 1, 2, dark, 0.7); d.r(9, 11, 1, 2, dark, 0.7);
}

const ART = {
  // ---- floors ----
  'peds-hall': hall,
  'peds-hall-dot-a': (d) => hallDot(d, K.orange, K.orangeLight, K.orangeDark),
  'peds-hall-dot-b': (d) => hallDot(d, K.teal, K.tealLight, K.tealDark),
  'peds-room-floor': (d) => {
    d.r(0, 0, 16, 16, '#dbe7e3');
    d.r(8, 0, 8, 8, '#d3e1dc'); d.r(0, 8, 8, 8, '#d3e1dc');
    for (const o of [0, 8]) {
      d.r(o, 0, 1, 16, '#e8f0ed', 0.8); d.r(0, o, 16, 1, '#e8f0ed', 0.8);
      d.r(o + 7, 0, 1, 16, '#c3d3cd'); d.r(0, o + 7, 16, 1, '#c3d3cd');
    }
  },
  'play-floor-a': (d) => playFloor(d, '#e8dcb4', '#f0e7c8', '#d6c89c'),
  'play-floor-b': (d) => playFloor(d, '#c4dbe2', '#d4e6eb', '#afc8d1'),
  'peds-carpet': (d) => {
    d.r(0, 0, 16, 16, '#6b6283');
    const rnd = rand(43);
    for (let i = 0; i < 40; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), rnd() < 0.5 ? '#625a79' : '#776e90');
    for (let i = 0; i < 3; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), K.orangeLight, 0.4);
    d.r(0, 15, 16, 1, '#625a79', 0.6);
  },
  'rug-tl': (d) => rug(d, { t: true, l: true }),
  'rug-t': (d) => rug(d, { t: true }),
  'rug-tr': (d) => rug(d, { t: true, r: true }),
  'rug-l': (d) => rug(d, { l: true }),
  'rug-c': (d) => rug(d, {}),
  'rug-r': (d) => rug(d, { r: true }),
  'rug-bl': (d) => rug(d, { b: true, l: true }),
  'rug-b': (d) => rug(d, { b: true }),
  'rug-br': (d) => rug(d, { b: true, r: true }),

  // ---- wall faces ----
  'peds-face-lower': pedsLower,
  'peds-face-lower-rail': (d) => {
    pedsLower(d);
    d.r(0, 5, 16, 1, '#000000', 0.12);
    d.r(0, 3, 16, 2, C.woodLight); d.r(0, 3, 16, 1, '#dcc09a');
    for (const x of [3, 12]) d.r(x, 5, 1, 2, C.woodDark);
  },
  'mural-sky': sky,
  'mural-sun': (d) => {
    sky(d);
    for (const [x, y] of [[8, 3], [8, 13], [3, 8], [13, 8], [4, 4], [12, 4], [4, 12], [12, 12]]) d.r(x, y, 1, 1, K.lemonDark);
    d.ellipse(8.5, 8.5, 3.8, 3.8, K.lemonDark);
    d.ellipse(8, 8, 3.6, 3.6, K.lemon);
    d.ellipse(7, 7, 1.6, 1.4, K.lemonLight);
  },
  'mural-cloud': (d) => {
    sky(d);
    d.ellipse(8.5, 10.5, 6, 2.2, '#b7d1df');
    d.ellipse(8, 10, 6, 2.2, '#f4f8fa');
    d.ellipse(6, 8, 3, 2.5, '#f4f8fa');
    d.ellipse(10, 7.5, 3.2, 3, '#f4f8fa');
    d.ellipse(9.5, 6.5, 1.8, 1.2, '#ffffff');
  },
  'mural-bird': (d) => {
    sky(d);
    d.ellipse(7.5, 9.5, 3.5, 2.5, K.coral);
    d.ellipse(7, 8.5, 2, 1.2, K.coralLight);
    d.ellipse(10.5, 7.5, 2, 2, K.coral);
    d.p(11, 7, '#3a3340');
    d.r(12, 8, 2, 1, K.lemonDark);
    d.r(5, 9, 4, 2, K.coralDark); d.r(5, 9, 3, 1, K.coral); // wing
    d.r(3, 9, 2, 1, K.coralDark); // tail
  },
  'mural-rainbow-l': (d) => rainbow(d, 16),
  'mural-rainbow-r': (d) => rainbow(d, 0),
  'mural-tree-u': (d) => {
    sky(d);
    d.r(7, 11, 3, 5, C.wood); d.r(7, 11, 1, 5, C.woodLight); d.r(9, 11, 1, 5, C.woodDark);
    d.ellipse(8.5, 8, 6, 4.5, K.leafDark);
    d.ellipse(8, 7.5, 5.5, 4, K.leaf);
    d.ellipse(6.5, 6, 2.5, 2, K.leafLight);
    for (const [x, y] of [[5, 9], [11, 6], [9, 10]]) d.p(x, y, K.coral);
  },
  'mural-giraffe-u': (d) => {
    sky(d);
    const body = '#e3b062', spot = '#b98745';
    d.r(7, 7, 3, 9, body); d.r(9, 7, 1, 9, '#c99a50'); // neck
    d.r(6, 4, 6, 4, body); d.r(11, 5, 2, 2, body); // head + snout
    d.r(6, 4, 6, 1, '#efc98a');
    d.p(7, 2, spot); d.p(7, 3, spot); d.p(10, 2, spot); d.p(10, 3, spot); // horns
    d.p(5, 5, body); d.p(9, 5, '#3a3340');
    for (const [x, y] of [[7, 9], [8, 12], [7, 14]]) d.r(x, y, 2, 1, spot);
  },
  'mural-hills-a': (d) => hills(d, 0),
  'mural-hills-b': (d) => hills(d, 1),
  'mural-tree-l': (d) => {
    hills(d, 0);
    d.r(7, 0, 3, 9, C.wood); d.r(7, 0, 1, 9, C.woodLight); d.r(9, 0, 1, 9, C.woodDark);
    d.r(6, 8, 5, 1, C.woodDark, 0.6);
  },
  'mural-giraffe-l': (d) => {
    hills(d, 1);
    const body = '#e3b062', spot = '#b98745';
    d.r(7, 0, 3, 3, body); d.r(9, 0, 1, 3, '#c99a50');
    d.r(4, 2, 9, 4, body); d.r(4, 2, 9, 1, '#efc98a'); d.r(12, 3, 1, 3, '#c99a50');
    for (const [x, y] of [[5, 3], [8, 4], [11, 3]]) d.r(x, y, 2, 1, spot);
    for (const x of [4, 6, 10, 12]) d.r(x, 6, 1, 4, x % 4 === 0 ? body : '#c99a50');
    d.p(3, 3, spot);
  },
  'mural-elephant': (d) => {
    hills(d, 0);
    const g = '#9fabc0', gl = '#b9c3d4', gd = '#7d8aa2';
    d.r(5, 2, 9, 5, g); d.r(5, 2, 9, 1, gl); d.r(13, 3, 1, 4, gd);
    for (const x of [5, 7, 10, 12]) d.r(x, 7, 2, 3, x < 9 ? g : gd);
    d.r(2, 1, 4, 4, g); d.r(2, 1, 4, 1, gl); // head
    d.r(4, 2, 2, 3, gd); // ear
    d.r(1, 4, 2, 4, g); d.p(1, 8, gd); // trunk
    d.p(3, 2, '#3a3340');
    d.p(14, 3, gd); // tail
  },
  'height-chart-u': (d) => {
    faceUpper(d);
    d.r(6, 4, 6, 12, '#000000', 0.12);
    const bands = [K.coral, K.orange, K.lemon, K.leaf, K.sky];
    bands.forEach((c, i) => d.r(5, 3 + i * 3 - (i ? 0 : 0), 6, 3, c));
    d.r(5, 3, 6, 13, '#ffffff', 0.12);
    d.r(5, 3, 1, 13, '#ffffff', 0.3);
    for (let y = 4; y < 16; y += 2) d.r(9, y, y % 6 === 0 ? 2 : 1, 1, '#3a3340', 0.5);
    d.ellipse(8, 2.5, 3, 1.6, K.lemonDark); d.ellipse(8, 2, 2.6, 1.2, K.lemon); // sun cap
  },
  'height-chart-l': (d) => {
    pedsLower(d);
    d.r(6, 0, 6, 11, '#000000', 0.12);
    const bands = [K.grape, K.coral, K.orange, K.lemon];
    bands.forEach((c, i) => d.r(5, i * 3, 6, 3, c));
    d.r(5, 0, 6, 11, '#ffffff', 0.12);
    d.r(5, 0, 1, 11, '#ffffff', 0.3);
    d.r(5, 9, 6, 2, C.woodLight); d.r(5, 10, 6, 1, C.woodDark);
    for (let y = 0; y < 9; y += 2) d.r(9, y, y % 6 === 0 ? 2 : 1, 1, '#3a3340', 0.5);
  },
  'face-art': (d) => {
    faceUpper(d);
    // three children's drawings pinned up (abstract shapes only)
    plate(d, 1, 4, 6, 6, '#fbf8f0', '#d7cfbd');
    d.ellipse(4, 6.5, 1.6, 1.6, K.lemon); d.r(2, 8, 4, 1, K.leaf);
    plate(d, 8, 3, 7, 5, '#fbf8f0', '#d7cfbd');
    d.r(9, 5, 3, 2, K.coral); d.p(10, 4, K.coralDark); d.r(12, 6, 2, 1, K.sky);
    plate(d, 5, 10, 6, 5, '#fbf8f0', '#d7cfbd');
    d.r(6, 12, 1, 2, K.grape); d.r(7, 11, 2, 1, K.teal); d.r(9, 12, 1, 2, K.orange);
    d.p(3, 4, K.coral); d.p(11, 3, K.teal); d.p(8, 10, K.lemonDark); // pins
  },

  // ---- props ----
  'peds-bed-head': (d) => {
    d.r(1, 0, 14, 4, K.orangeDark); // rounded wooden headboard
    d.r(2, 0, 12, 3, K.orange); d.r(2, 0, 12, 1, K.orangeLight); d.p(1, 0, '#000000', 0); d.p(14, 0, '#000000', 0);
    d.ellipse(8, 1.5, 1.4, 0.9, K.peachLight);
    d.r(2, 4, 12, 12, C.white); // mattress
    d.r(13, 4, 1, 12, C.offWhite);
    d.r(4, 4, 8, 4, '#ffffff'); d.r(4, 7, 8, 1, '#d5dbe2'); // pillow
    rail(d, 0, 7, 9, K.teal, K.tealLight, K.tealDark);
    rail(d, 14, 7, 9, K.teal, K.tealLight, K.tealDark);
  },
  'peds-bed-foot': (d) => {
    d.shadow(9, 15, 8, 1.2);
    d.r(2, 0, 12, 12, C.white);
    const quilt = [K.lemon, K.sky, K.coral, K.leafLight];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) d.r(2 + i * 4, j * 4 - 1, 4, 4, quilt[(i + j) % 4]);
    d.r(2, 0, 12, 1, '#ffffff', 0.3);
    d.r(13, 0, 1, 11, '#000000', 0.12); d.r(2, 10, 12, 1, '#000000', 0.12);
    d.r(1, 11, 14, 3, K.orangeDark); d.r(2, 11, 12, 2, K.orange); d.r(2, 11, 12, 1, K.orangeLight); // footboard
    rail(d, 0, 0, 7, K.teal, K.tealLight, K.tealDark);
    rail(d, 14, 0, 7, K.teal, K.tealLight, K.tealDark);
    d.r(2, 14, 2, 2, C.steelDark); d.r(12, 14, 2, 2, C.steelDark);
  },
  'crib-head': (d) => {
    d.r(0, 0, 16, 4, C.woodDark); d.r(1, 0, 14, 3, C.woodLight); d.r(1, 0, 14, 1, '#dcc09a');
    for (let x = 3; x < 14; x += 2) d.r(x, 1, 1, 2, C.wood);
    d.r(2, 4, 12, 12, '#f8f6f0');
    d.r(13, 4, 1, 12, C.offWhite);
    d.r(4, 4, 8, 4, '#ffffff'); d.r(4, 7, 8, 1, '#d5dbe2');
    slats(d, 0, 4, 12); slats(d, 14, 4, 12);
  },
  'crib-foot': (d) => {
    d.shadow(9, 15, 8, 1.2);
    d.r(2, 0, 12, 12, '#f8f6f0');
    d.r(2, 0, 12, 10, K.skyLight); d.r(2, 0, 12, 1, '#d4eaf6');
    for (const [x, y] of [[4, 2], [9, 3], [6, 6], [11, 7], [3, 8]]) d.p(x, y, '#ffffff');
    d.r(13, 0, 1, 10, K.sky); d.r(2, 9, 12, 1, K.sky);
    slats(d, 0, 0, 13); slats(d, 14, 0, 13);
    d.r(0, 11, 16, 3, C.woodDark); d.r(1, 11, 14, 2, C.woodLight); d.r(1, 11, 14, 1, '#dcc09a');
    for (let x = 3; x < 14; x += 2) d.r(x, 12, 1, 1, C.wood);
    d.r(1, 14, 2, 2, C.woodDeep); d.r(13, 14, 2, 2, C.woodDeep);
  },
  'parent-sleeper': (d) => {
    // fold-out chair bed for a parent, with a folded blanket and pillow
    d.shadow(9, 14.5, 7, 1.6);
    d.r(2, 1, 12, 8, K.tealDark); d.r(3, 2, 10, 6, K.teal); d.r(3, 2, 10, 1, K.tealLight);
    d.r(1, 7, 14, 5, K.teal); d.r(1, 7, 14, 1, K.tealLight); d.r(1, 11, 14, 1, K.tealDark);
    d.r(1, 6, 2, 6, K.tealDark); d.r(13, 6, 2, 6, K.tealDark); // arms
    d.r(1, 6, 2, 1, K.tealLight); d.r(13, 6, 2, 1, K.tealLight);
    d.r(4, 7, 7, 3, K.lemon); d.r(4, 7, 7, 1, K.lemonLight); d.r(4, 9, 7, 1, K.lemonDark); // folded blanket
    d.r(5, 3, 5, 3, '#ffffff'); d.r(5, 5, 5, 1, '#d5dbe2'); // pillow
    d.r(2, 12, 1, 2, C.woodDeep); d.r(13, 12, 1, 2, C.woodDeep);
  },
  'toy-chest': (d) => {
    d.shadow(9, 14.5, 7, 1.5);
    d.ellipse(5, 4, 2.2, 2.2, K.coral); d.p(4, 3, K.coralLight); // ball peeking out
    cube(d, 9, 2, 4, K.lemon, K.lemonLight, K.lemonDark);
    d.r(1, 5, 14, 3, C.woodDark); d.r(1, 5, 14, 2, C.woodLight); d.r(1, 5, 14, 1, '#dcc09a'); // open lid edge
    d.r(1, 8, 14, 6, C.wood); d.r(1, 8, 14, 1, C.woodLight); d.r(14, 8, 1, 6, C.woodDark); d.r(1, 13, 14, 1, C.woodDark);
    d.r(3, 9, 4, 3, K.sky); d.r(9, 9, 4, 3, K.leaf); // painted panels
    d.r(3, 9, 4, 1, K.skyLight); d.r(9, 9, 4, 1, K.leafLight);
  },
  'kid-table': (d) => {
    d.shadow(9, 14, 7, 1.6);
    d.r(1, 4, 14, 7, C.woodLight); d.r(1, 4, 14, 1, '#dcc09a'); d.r(1, 10, 14, 2, C.wood); d.r(1, 11, 14, 1, C.woodDark);
    d.r(3, 5, 6, 4, '#fbf8f0'); d.r(4, 6, 3, 1, K.sky); d.r(5, 7, 2, 1, K.coral); // drawing paper
    d.r(10, 6, 3, 1, K.coral); d.r(10, 7, 3, 1, K.leaf); d.r(11, 8, 3, 1, K.grape); // crayons
    d.r(2, 12, 1, 2, C.woodDark); d.r(13, 12, 1, 2, C.woodDark);
  },
  'kid-chair-a': (d) => kidChair(d, K.coral, K.coralLight, K.coralDark),
  'kid-chair-b': (d) => kidChair(d, K.teal, K.tealLight, K.tealDark),
  blocks: (d) => {
    d.shadow(8.5, 13.5, 6.5, 1.6);
    cube(d, 2, 8, 5, K.sky, K.skyLight, K.skyDark);
    cube(d, 7, 8, 5, K.coral, K.coralLight, K.coralDark);
    cube(d, 4, 3, 5, K.lemon, K.lemonLight, K.lemonDark);
    cube(d, 11, 10, 3, K.leaf, K.leafLight, K.leafDark);
  },
  beanbag: (d) => {
    d.shadow(9, 13, 6.5, 2);
    d.ellipse(8.5, 9, 6.5, 4.8, K.orangeDark);
    d.ellipse(8, 8.5, 6, 4.4, K.orange);
    d.ellipse(6.5, 7, 3, 2, K.orangeLight);
    d.r(8, 9, 4, 1, K.orangeDark, 0.6); d.r(10, 10, 2, 1, K.orangeDark, 0.5);
  },
  wagon: (d) => {
    d.shadow(9, 14, 7.5, 1.5);
    d.r(0, 9, 2, 1, C.steelDark); d.r(0, 6, 1, 4, C.steelDark); // handle
    d.ellipse(6, 4, 2, 2, K.sky); d.p(5, 3, K.skyLight);
    cube(d, 9, 2, 4, K.leaf, K.leafLight, K.leafDark);
    d.r(2, 5, 13, 7, K.coralDark); d.r(3, 5, 11, 5, K.coral); d.r(3, 5, 11, 1, K.coralLight);
    d.r(2, 10, 13, 2, K.coralDark);
    d.ellipse(5, 13, 1.8, 1.8, '#3a3f4a'); d.ellipse(12, 13, 1.8, 1.8, '#3a3f4a');
    d.p(5, 13, C.steel); d.p(12, 13, C.steel);
  },
  'infant-scale': (d) => {
    // baby scale with a curved tray on a small cart
    d.shadow(9, 14.5, 7, 1.5);
    d.r(2, 9, 12, 4, C.steel); d.r(2, 9, 12, 1, C.steelLight); d.r(13, 9, 1, 4, C.steelDark);
    d.r(3, 13, 1, 1, C.steelDark); d.r(12, 13, 1, 1, C.steelDark);
    d.r(2, 14, 2, 2, '#3a3f4a'); d.r(12, 14, 2, 2, '#3a3f4a');
    d.r(1, 3, 14, 6, '#e8f2f8'); d.r(1, 3, 14, 1, '#ffffff'); d.box(1, 3, 14, 6, K.skyDark); // tray
    d.r(3, 5, 10, 2, K.skyLight);
    d.r(5, 10, 6, 2, C.screen); d.r(6, 10, 3, 1, C.screenGlow); // display
  },
  'stand-scale': (d) => {
    d.shadow(9, 14.5, 6, 1.3);
    d.r(3, 11, 10, 4, C.steel); d.r(3, 11, 10, 1, C.steelLight); d.r(3, 14, 10, 1, C.steelDark); // platform
    d.r(4, 12, 8, 2, '#3a3f4a', 0.25);
    d.r(7, 2, 2, 9, C.steelDark); d.r(7, 2, 1, 9, C.steel); // column
    d.r(4, 1, 8, 3, C.white); d.box(4, 1, 8, 3, C.steelDark); d.r(5, 2, 4, 1, C.screenGlow); // head
  },
  easel: (d) => {
    d.shadow(9, 14.5, 5.5, 1.3);
    d.r(3, 10, 1, 5, C.woodDark); d.r(12, 10, 1, 5, C.woodDark); d.r(8, 9, 1, 5, C.wood);
    d.r(2, 1, 12, 9, '#fbf8f0'); d.box(2, 1, 12, 9, C.woodDark);
    d.ellipse(10, 4, 1.6, 1.6, K.lemon);
    d.r(3, 6, 10, 3, K.leafLight); d.r(5, 5, 4, 1, K.leafLight);
    d.r(5, 4, 2, 2, K.coral);
    d.r(2, 10, 12, 1, C.woodLight); d.r(3, 10, 3, 1, K.sky); // tray with chalk
  },
  'book-bin': (d) => {
    d.shadow(9, 14.5, 7.5, 1.3);
    d.r(1, 4, 14, 10, C.woodDark); d.r(1, 4, 14, 1, C.woodLight);
    const covers = [[K.sky, K.lemon], [K.coral, '#fbf8f0'], [K.leaf, K.coral], [K.grape, K.lemonLight]];
    covers.forEach(([c, mark], i) => {
      const x = 2 + i * 3;
      d.r(x, 2 + (i % 2), 3, 6, c); d.r(x, 2 + (i % 2), 3, 1, '#ffffff', 0.3);
      d.p(x + 1, 4 + (i % 2), mark);
    });
    d.r(1, 8, 14, 1, C.wood); d.r(2, 9, 12, 4, C.woodDeep);
    for (const [x, c] of [[3, K.teal], [5, K.orange], [7, K.sky], [10, K.lemon], [12, K.coral]]) d.r(x, 10, 2, 3, c);
    d.r(1, 13, 14, 1, C.woodDeep);
  },
  rocker: (d) => {
    // rocking animal: blocky body on a curved base
    d.shadow(9, 14.5, 7, 1.3);
    d.r(2, 13, 12, 1, C.woodDark); d.r(1, 12, 2, 1, C.woodDark); d.r(13, 12, 2, 1, C.woodDark);
    d.r(3, 9, 1, 4, C.woodDark); d.r(12, 9, 1, 4, C.woodDark);
    d.r(3, 6, 9, 4, K.peach); d.r(3, 6, 9, 1, K.peachLight); d.r(11, 7, 1, 3, '#d9a070');
    d.r(10, 2, 4, 4, K.peach); d.r(10, 2, 4, 1, K.peachLight); d.r(13, 3, 1, 3, '#d9a070'); // head
    d.r(9, 1, 2, 4, K.orangeDark); // mane
    d.p(12, 3, '#3a3340');
    d.r(1, 6, 2, 2, K.orangeDark); // tail
    d.r(6, 5, 3, 2, K.coral); // saddle
  },
  balloons: (d) => {
    d.shadow(8.5, 14.5, 2.5, 0.9);
    d.r(7, 13, 3, 2, C.steelDark); d.r(7, 13, 3, 1, C.steel);
    d.p(8, 12, '#8a8f99'); d.p(8, 11, '#8a8f99'); d.p(7, 10, '#8a8f99'); d.p(9, 10, '#8a8f99');
    d.p(6, 9, '#8a8f99'); d.p(10, 9, '#8a8f99'); d.p(8, 9, '#8a8f99');
    d.ellipse(5, 5, 2.8, 3.3, K.coral); d.p(4, 4, K.coralLight);
    d.ellipse(11, 5.5, 2.8, 3.3, K.sky); d.p(10, 4, K.skyLight);
    d.ellipse(8, 3.5, 2.8, 3.3, K.lemon); d.p(7, 2, K.lemonLight);
  },
  ...pictureArt('fish-tank', 2, 2, aquariumScene),
};

/** Half of a rainbow arc on the sky wall; cx = 16 for the left half, 0 for the right. */
function rainbow(d, cx) {
  sky(d);
  const cy = 14;
  const bands = [K.coral, K.orange, K.lemon, K.leaf, K.sky, K.grape];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const r = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
    const band = Math.floor(13 - r);
    if (band >= 0 && band < bands.length && y >= 3) d.p(x, y, bands[band]);
  }
  // little clouds where the arc meets the bottom
  const fx = cx === 16 ? 5.5 : 10.5;
  d.ellipse(fx + 0.5, 14, 4, 1.8, '#b7d1df');
  d.ellipse(fx, 13.5, 4, 1.8, '#f4f8fa');
  d.ellipse(fx - 1, 12.5, 2, 1.5, '#f4f8fa');
}

// ---------------------------------------------------------------------------------------------
// Map
// ---------------------------------------------------------------------------------------------
const f = createFloor({ id: 'peds', W: 68, H: 31, tiles: TILES, art: ART });
const { F, deco, prop } = f;
f.solid();

const HALL = F('peds-hall');
const ROOM = F('peds-room-floor');
const workroom = { x0: 6, x1: 15, door: 13 };
const play = { x0: 17, x1: 32 };
const nook = { x0: 55, x1: 66 };
const pod = { x0: 27, x1: 33 };
// rooms: north row (doors down to the north hallway), central block left (doors up to the north
// hallway) and central block right (doors down to the south hallway)
const north = [34, 41, 48].map((x0, i) => ({ x0, top: 3, faceY: 1, doorCap: 8, doorSide: 's', n: i + 1 }));
const midN = [6, 13, 20].map((x0, i) => ({ x0, top: 18, faceY: 16, doorCap: 15, doorSide: 'n', n: i + 4 }));
const midS = [35, 42, 49, 56].map((x0, i) => ({ x0, top: 18, faceY: 16, doorCap: 23, doorSide: 's', n: i + 7 }));
const rooms = [...north, ...midN, ...midS];
for (const r of rooms) { r.x1 = r.x0 + 5; r.door = r.x0 + 4; }
const cribs = new Set([2, 5, 8]);

// north row
f.room({ ...workroom, y0: 1, y1: 7, floor: F('peds-carpet'), lower: F('peds-face-lower') });
for (const r of north) f.room({ ...r, y0: 1, y1: 7, floor: ROOM, lower: F('peds-face-lower') });
// north hallway wall (the open playroom and growth corner cut through it below)
f.faces(1, 66, 9, 'face-upper', F('peds-face-lower-rail'));
f.faces(play.x0, play.x1, 1, F('mural-sky'), F('mural-hills-a'));
for (let x = play.x0; x <= play.x1; x++) for (let y = 3; y <= 10; y++) {
  f.open(x, y, x, y, F((x + y) % 2 ? 'play-floor-b' : 'play-floor-a'));
}
f.faces(nook.x0, nook.x1, 1, 'face-upper', F('peds-face-lower'));
f.open(nook.x0, 3, nook.x1, 10, HALL);
f.open(1, 11, 66, 14, HALL);

// central block and the south hallway
for (const r of [...midN, ...midS]) f.room({ ...r, y0: 16, y1: 22, floor: ROOM, lower: F('peds-face-lower') });
f.faces(5, 62, 24, 'face-upper', F('peds-face-lower-rail'));
f.open(1, 26, 66, 29, HALL);
f.open(1, 15, 4, 25, HALL); // west connector
f.open(63, 15, 66, 25, HALL); // east connector
f.open(pod.x0, 15, pod.x1, 25, HALL); // nurses' pod: open to both hallways

// trail of painted dots along both hallways
for (let x = 6; x <= 62; x += 3) {
  f.put('floor', x, 13, F((x / 3) % 2 ? 'peds-hall-dot-a' : 'peds-hall-dot-b'));
  f.put('floor', x, 28, F((x / 3) % 2 ? 'peds-hall-dot-b' : 'peds-hall-dot-a'));
}

f.door(workroom.door, 8, HALL);
for (const r of rooms) f.door(r.door, r.doorCap, r.doorSide === 'n' ? ROOM : HALL);

f.elevator(2, 9);

// ---- Wall decorations ---------------------------------------------------------------------
// workroom
deco(7, 1, 'face-board');
deco(9, 1, 'whiteboard-l'); deco(10, 1, 'whiteboard-m'); deco(11, 1, 'whiteboard-r');
deco(13, 1, 'face-clock');
deco(15, 1, F('face-art'));
// playroom mural: sky above, hills below (hill tiles alternate a/b so they join up)
for (let x = play.x0; x <= play.x1; x++) deco(x, 2, F((x - play.x0) % 2 ? 'mural-hills-b' : 'mural-hills-a'));
for (const [x, name] of [[18, 'mural-sun'], [20, 'mural-cloud'], [21, 'mural-tree-u'], [23, 'mural-rainbow-l'],
  [24, 'mural-rainbow-r'], [26, 'mural-giraffe-u'], [28, 'mural-bird'], [30, 'mural-cloud'], [31, 'mural-bird']]) deco(x, 1, F(name));
deco(21, 2, F('mural-tree-l')); deco(26, 2, F('mural-giraffe-l')); deco(29, 2, F('mural-elephant'));
// patient rooms
for (const r of rooms) {
  deco(r.x0 + 1, r.faceY, 'face-monitor'); deco(r.x0 + 1, r.faceY + 1, 'face-gas');
  if (r.faceY === 1) { deco(r.x0 + 3, 1, 'window-upper'); deco(r.x0 + 3, 2, 'window-lower'); }
  else deco(r.x0 + 3, r.faceY, r.n % 2 ? F('face-art') : 'face-picture');
  deco(r.x0 + 5, r.faceY, 'face-sanitizer');
}
// growth corner
deco(57, 1, F('height-chart-u')); deco(57, 2, F('height-chart-l'));
deco(59, 1, 'face-picture');
for (const x of [61, 62]) { deco(x, 1, 'window-upper'); deco(x, 2, 'window-lower'); }
deco(64, 1, 'face-board');
deco(66, 1, 'face-sanitizer');
// north hallway wall
deco(workroom.door - 1, 9, 'face-sign'); deco(workroom.door + 1, 9, 'face-sanitizer');
deco(7, 9, F('face-art'));
for (const r of north) { deco(r.door - 1, 9, 'face-sign'); deco(r.door + 1, 9, 'face-sanitizer'); }
deco(37, 9, 'face-clock');
// south hallway wall
for (const x of [8, 15, 22]) deco(x, 24, F('face-art'));
deco(11, 24, 'face-picture'); deco(18, 24, 'face-clock');
for (const r of midS) { deco(r.door - 1, 24, 'face-sign'); deco(r.door + 1, 24, 'face-sanitizer'); }
deco(36, 24, 'face-picture');

// ---- Furniture ----------------------------------------------------------------------------
// workroom
prop(6, 2, 'shelf-upper'); prop(6, 3, 'shelf-lower');
prop(7, 5, 'desk-monitor'); prop(8, 5, 'desk-papers');
prop(7, 6, 'office-chair'); prop(8, 6, 'office-chair');
prop(12, 4, 'desk-papers'); prop(13, 4, 'desk-monitor');
prop(12, 5, 'office-chair'); prop(13, 5, 'office-chair');
prop(15, 3, 'coffee');
prop(15, 7, 'printer');
prop(6, 7, 'plant');
prop(15, 5, F('balloons'));

// playroom
prop(17, 3, F('toy-chest'));
prop(18, 3, F('book-bin')); prop(19, 3, F('book-bin'));
prop(32, 3, F('easel'));
prop(17, 6, F('beanbag')); prop(17, 7, F('beanbag'));
/** A rug on the floor layer from (x0,y0) to (x1,y1), with its border on the outside edges. */
const rugAt = (x0, y0, x1, y1) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const v = y === y0 ? 't' : y === y1 ? 'b' : '';
    const h = x === x0 ? 'l' : x === x1 ? 'r' : '';
    f.put('floor', x, y, F(v || h ? `rug-${v}${h}` : 'rug-c'));
  }
};
rugAt(21, 5, 26, 8);
prop(22, 6, F('blocks'));
prop(25, 7, F('rocker'));
prop(29, 5, F('kid-chair-a')); prop(30, 5, F('kid-table')); prop(31, 5, F('kid-chair-b'));
prop(30, 7, F('kid-chair-a'));
prop(28, 3, 'plant');
// aquarium near the playroom's open side, where children can watch it from the hallway
picture(f, 'fish-tank', 2, 1, 30, 8, 'above');
prop(30, 9, F('fish-tank-0-1')); prop(31, 9, F('fish-tank-1-1'));
prop(32, 9, F('wagon'));

// patient rooms (one bed or crib, a parent sleeper chair, a toy)
const toys = [F('blocks'), F('book-bin'), F('rocker'), F('balloons'), F('toy-chest')];
for (const r of rooms) {
  const { x0, top } = r;
  const crib = cribs.has(r.n);
  prop(x0, top, crib ? 'bedside-table' : F('balloons'));
  prop(x0 + 2, top, 'iv-pole');
  prop(x0 + 5, top, 'sink');
  prop(x0 + 5, top + 2, F('parent-sleeper'));
  prop(x0, top + 4, toys[r.n % toys.length]);
  if (r.n % 3 === 0) prop(x0 + 3, top, 'bedside-table');
  rugAt(x0 + 2, top + 3, x0 + 4, top + 4);
  if (r.n % 2) prop(x0 + 3, top + 3, F(r.n % 4 === 1 ? 'kid-chair-a' : 'kid-chair-b'));
  f.bed(x0 + 1, top, {
    bed: r.n, place: `Room ${r.n}`,
    head: F(crib ? 'crib-head' : 'peds-bed-head'), foot: F(crib ? 'crib-foot' : 'peds-bed-foot'),
  });
}

// growth corner
prop(55, 3, 'plant');
prop(57, 3, F('stand-scale'));
prop(59, 3, F('infant-scale'));
prop(60, 3, 'sink');
prop(63, 3, 'bins');
prop(64, 3, F('wagon'));
prop(66, 3, 'wheelchair');
// a small waiting corner with toys while families wait for the scales
rugAt(58, 6, 61, 8);
prop(59, 7, F('blocks'));
prop(60, 6, F('beanbag'));
for (const x of [63, 64]) prop(x, 6, 'waiting-chairs');
prop(65, 6, F('book-bin'));
prop(66, 9, 'linen-cart');

// nurses' pod (walk through on either side)
for (let x = pod.x0 + 1; x <= pod.x1 - 1; x++) {
  const kind = x === pod.x0 + 1 || x === pod.x1 - 1 ? 'counter-side' : x === pod.x0 + 3 ? 'counter' : 'counter-computer';
  prop(x, 18, kind);
}
prop(29, 19, 'office-chair'); prop(31, 19, 'office-chair');
prop(28, 22, 'med-cart'); prop(30, 22, 'crash-cart'); prop(32, 22, 'wow');

// hallways and connectors
for (const [x, y, name] of [
  [5, 11, 'plant'], [16, 14, 'wheelchair'], [44, 14, 'wow'], [54, 14, 'linen-cart'],
  [1, 18, F('wagon')], [1, 22, 'plant'], [66, 17, 'bins'], [66, 22, 'plant'],
  [7, 26, 'waiting-chairs'], [8, 26, 'waiting-chairs'], [9, 26, 'plant'], [13, 26, 'water-cooler'],
  [16, 26, 'waiting-chairs'], [17, 26, 'waiting-chairs'], [20, 26, F('book-bin')],
  [1, 29, 'plant'], [66, 29, 'plant'], [33, 29, F('balloons')],
]) prop(x, y, name);

// ---- Light, spawns, labels ----------------------------------------------------------------
f.autoShade();
f.lights(12, 5, 66);
f.lights(27, 4, 66);

f.start(10, 5, 'up');
f.attending(10, 3, 'down');

f.label('Elevator', 3, 8, 4);
f.label('Peds Workroom', 9.5, 8, 6);
f.label('Playroom', (play.x0 + play.x1 + 1) / 2, 0, 6);
f.label('Growth Check', (nook.x0 + nook.x1 + 1) / 2, 0, 7);
for (const r of rooms) f.label(`Room ${r.n}`, r.door - 2, r.doorCap);

// ---- People who work here and things to look at (content/dialogue/peds-world.json) -------------
f.person(30, 19, 'charge-nurse', { facing: 'up', counter: true });
f.person(24, 8, 'child-life', { facing: 'down', wander: 2 });
f.person(60, 8, 'growth-nurse', { facing: 'down' });
f.person(20, 12, 'resident', { facing: 'right', walk: [25, 0] });
f.person(40, 27, 'parent', { facing: 'right', walk: [15, 0] });
f.person(11, 7, 'student', { facing: 'up' });
f.look(20, 2, 'mural', { w: 8 });
f.look(57, 3, 'height-chart');
f.person(20, 4, 'volunteer', { facing: 'left' });
f.look(30, 9, 'fish-tank', { w: 2 });
f.look(18, 3, 'book-bins', { w: 2 });

f.write();
