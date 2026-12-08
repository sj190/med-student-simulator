// OB/GYN floor: a labor & delivery unit with its postpartum (mother-baby) rooms. Built from the Surgery
// template (see docs/FLOORS.md).
// Run:  node scripts/floors/obgyn.mjs
// Output: public/assets/maps/obgyn-floor.tmj and public/assets/tiles/obgyn-props.png
//
// Layout, west -> east. The elevator opens into a lobby at the west end, which runs into the hallway.
// North side: Lobby (elevator) | OB workroom (Dr. Varga) | Nursery (window onto the hallway) |
//             L&D 1-4 (single labor rooms, beds 1-4).
// Hallway:    a nurses' station island in the middle.
// South side: Triage (beds 5-6) | Lactation room | Postpartum 1-4 (beds 7-10) | Supply | Family lounge.
// Rows: 0 cap, 1-2 north faces, 3-8 north rooms, 9 cap, 10-11 hallway wall face, 12-16 hallway,
//       17 cap, 18-19 south room faces, 20-24 south rooms, 25 cap.

import { createFloor } from '../lib/floor-kit.mjs';
import { C, faceLower, faceUpper, plate, rand } from '../lib/pixels.mjs';
import { picture, pictureArt, pictureTiles } from '../lib/pictures.mjs';

// ---------------------------------------------------------------------------------------------
// OB/GYN's own tiles (obgyn-props.png). APPEND ONLY once the map uses them. [name, blocks?]
// ---------------------------------------------------------------------------------------------
const TILES = [
  // floors
  ['ob-hall', false],
  ['ob-hall-stripe', false],
  ['ldr-floor', false],
  ['pp-floor', false],
  ['nursery-floor', false],
  ['ob-carpet', false],
  // wall faces
  ['ob-face-lower', true],
  ['ob-face-lower-rail', true],
  ['ob-face-gas', true],
  ['nursery-win-upper', true],
  ['nursery-win-lower', true],
  ['fhr-board-l', true],
  ['fhr-board-m', true],
  ['fhr-board-r', true],
  ['face-babyboard', true],
  // props
  ['birth-bed-head', true],
  ['birth-bed-foot', true],
  ['pp-bed-head', true],
  ['pp-bed-foot', true],
  ['fetal-monitor', true],
  ['infant-warmer', true],
  ['bassinet', true],
  ['isolette', true],
  ['birth-ball', true],
  ['recliner', true],
  ['glider', true],
  ['breast-pump', true],
  ['delivery-table', true],
  ['baby-scale', true],
  ['ultrasound-cart', true],
  ['ob-curtain', true],
  // the nursery window seen from the hallway: one 4x2-tile picture
  ...pictureTiles('nursery-glass', 4, 2, true),
];

// rose accents (the floor colour) and warm neutrals
const R = { rose: '#b5577a', light: '#d47f9d', pale: '#efc3d1', blush: '#f7dfe6', dark: '#8c3f5c', deep: '#6a2e45' };
const P = { peach: '#f1d2bd', peachLight: '#f8e3d5', peachDark: '#dcb59c' };
const CASE = '#ece7e9'; // light equipment casing
const CASE_DARK = '#c9c1c5';

/** Speckled vinyl with soft tile seams (light top-left edge, darker bottom-right grout). */
function tiles(d, base, light, dark, seed, size = 16) {
  d.r(0, 0, 16, 16, base);
  const rnd = rand(seed);
  for (let i = 0; i < 12; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), rnd() < 0.5 ? light : dark, 0.8);
  for (let o = 0; o < 16; o += size) {
    d.r(o, 0, 1, 16, light, 0.6); d.r(0, o, 16, 1, light, 0.6);
    d.r(o + size - 1, 0, 1, 16, dark, 0.7); d.r(0, o + size - 1, 16, 1, dark, 0.7);
  }
}

/** Lower wall face with a rose wainscot (OB/GYN's wall colour). */
function obLower(d) {
  faceLower(d);
  d.r(0, 5, 16, 6, '#e8b9c8');
  d.r(0, 5, 16, 1, R.blush);
  d.r(0, 6, 16, 1, '#f0cdd8', 0.6);
  d.r(0, 10, 16, 1, '#d39aae');
}

/** Central fetal monitoring board across 3 tiles (part 0, 1, 2): two rows of strip tracings. */
function fhrBoard(d, part) {
  faceUpper(d);
  const x0 = part === 0 ? 2 : 0;
  const x1 = part === 2 ? 14 : 16;
  d.r(x0 + 1, 4, x1 - x0, 10, '#000000', 0.18);
  d.r(x0, 3, x1 - x0, 10, '#2a2f3a');
  d.r(x0, 3, x1 - x0, 1, '#4a5260'); d.r(x0, 12, x1 - x0, 1, '#1c2029');
  if (part === 0) d.r(2, 3, 1, 10, '#4a5260');
  if (part === 2) d.r(13, 3, 1, 10, '#1c2029');
  // two monitored patients per board width: heart-rate trace (rose) over contraction trace (teal)
  for (const [y, c, amp] of [[5, '#f08fb0', 1], [7, C.screenGlow, 1], [9, '#f08fb0', 1], [11, C.screenGlow, 0]]) {
    for (let x = x0 + 1; x < x1 - 1; x++) {
      const t = x + part * 16;
      const dy = amp ? (Math.sin(t * 0.9) > 0.6 ? -1 : 0) : 0;
      const bump = c === C.screenGlow && t % 11 < 3 ? -1 : 0;
      d.p(x, y + dy + bump, c);
    }
  }
  if (part === 1) d.r(0, 8, 16, 1, '#3a4150'); // divider between the two strips
}

/** One pane of the nursery window seen from the hallway. */
function nurseryWindow(d, upper) {
  const frame = '#f3eef0';
  const frameDark = '#cfc4c9';
  const glass = '#d7ebf2';
  if (upper) {
    faceUpper(d);
    d.r(0, 4, 16, 12, frame);
    d.r(1, 5, 14, 11, glass);
    d.r(1, 5, 14, 3, '#f7dfe6', 0.5); // warm pink room light behind the glass
    d.r(1, 5, 14, 1, frameDark); // shadow under the top frame
    for (const k of [0, 1]) { d.r(3 + k * 6, 13 - k, 1, 3, '#ffffff', 0.6); d.r(4 + k * 6, 12 - k, 1, 2, '#ffffff', 0.4); } // glare
  } else {
    faceLower(d);
    d.r(0, 5, 16, 6, '#e8b9c8'); d.r(0, 10, 16, 1, '#d39aae'); // wainscot under the sill
    d.r(0, 0, 16, 7, frame);
    d.r(1, 0, 14, 5, glass);
    // two bassinets seen through the glass: clear tubs with a pink and a blue blanket
    for (const [x, c] of [[2, '#f3b7c9'], [9, '#a8d0ea']]) {
      d.r(x, 1, 5, 4, '#eef7fa'); d.box(x, 1, 5, 4, '#a9cfdd');
      d.r(x + 1, 2, 3, 2, c); d.r(x + 1, 2, 3, 1, '#ffffff', 0.35);
    }
    d.r(1, 0, 14, 1, '#ffffff', 0.25);
    d.r(0, 5, 16, 2, frame); d.r(0, 5, 16, 1, '#ffffff'); d.r(0, 7, 16, 1, frameDark); // sill
  }
  d.r(0, upper ? 4 : 0, 1, upper ? 12 : 5, frame); d.r(15, upper ? 4 : 0, 1, upper ? 12 : 5, frameDark); // mullions
}

/** Small rolling stand: pole + 5-point base with wheels. */
function stand(d, top = 8) {
  d.shadow(9, 14.5, 4.5, 1.2);
  d.r(7, top, 2, 13 - top, C.steelDark); d.r(7, top, 1, 13 - top, C.steel);
  d.r(4, 13, 8, 1, C.steelDark);
  d.p(4, 14, C.ink); d.p(11, 14, C.ink); d.p(8, 14, C.ink);
}

const ART = {
  'ob-hall': (d) => tiles(d, '#e7ddd3', '#f2ebe4', '#d4c7ba', 31),
  'ob-hall-stripe': (d) => {
    tiles(d, '#e7ddd3', '#f2ebe4', '#d4c7ba', 31);
    d.r(0, 6, 16, 4, R.light);
    d.r(0, 6, 16, 1, '#e7a3bb');
    d.r(0, 9, 16, 1, R.rose);
  },
  'ldr-floor': (d) => {
    // warm wood-look plank vinyl
    d.r(0, 0, 16, 16, '#d9bf9f');
    const rnd = rand(33);
    for (let row = 0; row < 4; row++) {
      const y = row * 4;
      d.r(0, y, 16, 1, '#e6d0b4');
      d.r(0, y + 3, 16, 1, '#c3a47f');
      const seam = (row * 7 + 3) % 16;
      d.r(seam, y, 1, 4, '#bb9b76');
      for (let i = 0; i < 3; i++) d.r(Math.floor(rnd() * 14), y + 1 + Math.floor(rnd() * 2), 2, 1, '#cfb291');
    }
  },
  'pp-floor': (d) => {
    tiles(d, P.peachLight, '#fcefe6', '#e6cdbb', 35, 8);
    d.r(8, 0, 8, 8, P.peach, 0.35); d.r(0, 8, 8, 8, P.peach, 0.35);
  },
  'nursery-floor': (d) => {
    tiles(d, '#eef0e4', '#f8f9f1', '#d8dccb', 37, 8);
    d.r(0, 0, 8, 8, '#f6e6ec', 0.6); d.r(8, 8, 8, 8, '#f6e6ec', 0.6); // pale pink and cream checker
  },
  'ob-carpet': (d) => {
    d.r(0, 0, 16, 16, '#7d5566');
    const rnd = rand(39);
    for (let i = 0; i < 40; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), rnd() < 0.5 ? '#6e4a5a' : '#8c6374');
  },
  'ob-face-lower': (d) => obLower(d),
  'ob-face-lower-rail': (d) => {
    obLower(d);
    d.r(0, 5, 16, 1, '#000000', 0.12);
    d.r(0, 3, 16, 2, C.wood); d.r(0, 3, 16, 1, C.woodLight); // wooden handrail
    for (const x of [3, 12]) d.r(x, 5, 1, 2, C.woodDark);
  },
  'ob-face-gas': (d) => {
    obLower(d);
    plate(d, 3, 1, 10, 4, '#e3e8ed', C.steelDark);
    d.ellipse(5.5, 3, 1.3, 1.3, C.green); // oxygen
    d.ellipse(8.5, 3, 1.3, 1.3, C.yellow); // air
    d.ellipse(11.5, 3, 1.3, 1.3, C.steelDark); // suction
    d.p(5, 2, '#ffffff', 0.5); d.p(8, 2, '#ffffff', 0.5);
  },
  'nursery-win-upper': (d) => nurseryWindow(d, true),
  'nursery-win-lower': (d) => nurseryWindow(d, false),
  'fhr-board-l': (d) => fhrBoard(d, 0),
  'fhr-board-m': (d) => fhrBoard(d, 1),
  'fhr-board-r': (d) => fhrBoard(d, 2),
  'face-babyboard': (d) => {
    faceUpper(d);
    plate(d, 2, 4, 12, 9, '#c99e6e', C.woodDark);
    d.r(3, 5, 10, 1, '#d8b385');
    const cards = [[3, 6, '#f6c6d4'], [7, 6, '#bcdcf2'], [10, 7, '#f6e2a6'], [4, 9, '#cde8c9'], [8, 10, '#f6c6d4']];
    for (const [x, y, c] of cards) {
      d.r(x + 1, y + 1, 3, 2, '#000000', 0.15);
      d.r(x, y, 3, 2, c);
      d.p(x + 1, y, R.rose);
    }
  },

  'birth-bed-head': (d) => {
    d.r(2, 0, 12, 3, R.dark); d.r(2, 0, 12, 1, R.light); d.r(13, 0, 1, 3, R.deep); // headboard
    d.r(2, 3, 12, 13, '#f4f0f2'); d.r(13, 3, 1, 13, '#ddd3d8'); // mattress
    d.r(4, 3, 8, 5, '#ffffff'); d.r(4, 7, 8, 1, '#dcd3d8'); // pillow
    d.r(0, 6, 2, 10, C.steel); d.r(0, 6, 1, 10, C.steelLight);
    d.r(14, 6, 2, 10, C.steel); d.r(15, 6, 1, 10, C.steelDark);
    d.r(14, 9, 2, 3, R.rose); d.p(14, 10, R.blush); // bed controls on the rail
  },
  'birth-bed-foot': (d) => {
    d.shadow(9, 15, 7.5, 1.2);
    d.r(2, 0, 12, 8, R.pale); d.r(2, 0, 12, 1, R.blush); d.r(13, 0, 1, 8, R.light); // blanket
    d.r(2, 7, 12, 1, R.light);
    d.r(3, 8, 10, 3, '#e6e0e3'); d.r(3, 10, 10, 1, CASE_DARK); // lowered foot section
    // leg supports on both sides
    d.r(0, 3, 2, 6, C.steel); d.r(0, 3, 1, 6, C.steelLight);
    d.r(14, 3, 2, 6, C.steel); d.r(15, 3, 1, 6, C.steelDark);
    d.r(0, 9, 3, 2, R.rose); d.r(0, 9, 3, 1, R.light);
    d.r(13, 9, 3, 2, R.dark); d.r(13, 9, 3, 1, R.rose);
    d.r(4, 11, 8, 2, C.steelDark); d.r(4, 11, 8, 1, C.steel); // base
    d.r(3, 13, 2, 2, C.ink); d.r(11, 13, 2, 2, C.ink);
  },
  'pp-bed-head': (d) => {
    d.r(1, 0, 14, 3, C.wood); d.r(1, 0, 14, 1, C.woodLight); d.r(14, 0, 1, 3, C.woodDark); // wooden headboard
    d.r(2, 3, 12, 13, C.white); d.r(13, 3, 1, 13, C.offWhite);
    d.r(4, 3, 8, 5, '#ffffff'); d.r(4, 7, 8, 1, '#d5dbe2');
    d.r(0, 6, 2, 10, C.steel); d.r(0, 6, 1, 10, C.steelLight);
    d.r(14, 6, 2, 10, C.steel); d.r(15, 6, 1, 10, C.steelDark);
  },
  'pp-bed-foot': (d) => {
    d.shadow(9, 15, 8, 1.2);
    d.r(2, 0, 12, 11, '#efbfa3'); d.r(2, 0, 12, 1, '#f8d6c2'); d.r(13, 0, 1, 11, '#d79f82'); // peach quilt
    for (const y of [3, 7]) d.r(2, y, 12, 1, '#e0ab8f');
    for (const x of [6, 10]) d.r(x, 0, 1, 10, '#e0ab8f');
    d.r(2, 10, 12, 1, '#d79f82');
    d.r(1, 11, 14, 3, C.wood); d.r(1, 11, 14, 1, C.woodLight); d.r(1, 13, 14, 1, C.woodDark); // footboard
    d.r(0, 0, 2, 7, C.steel); d.r(0, 0, 1, 7, C.steelLight);
    d.r(14, 0, 2, 7, C.steel); d.r(15, 0, 1, 7, C.steelDark);
    d.r(2, 14, 2, 2, C.ink); d.r(12, 14, 2, 2, C.ink);
  },
  'fetal-monitor': (d) => {
    stand(d, 8);
    d.r(2, 1, 12, 7, CASE); d.r(2, 1, 12, 1, '#ffffff'); d.r(13, 1, 1, 7, CASE_DARK); d.r(2, 7, 12, 1, CASE_DARK);
    d.r(3, 2, 6, 4, C.screen);
    d.p(3, 3, '#f08fb0'); d.p(4, 2, '#f08fb0'); d.p(5, 3, '#f08fb0'); d.p(6, 3, '#f08fb0'); d.p(7, 2, '#f08fb0'); d.p(8, 3, '#f08fb0'); // heart-rate trace
    d.r(3, 5, 6, 1, C.screenGlow, 0.5); d.p(5, 4, C.screenGlow); d.p(6, 4, C.screenGlow); // contraction trace
    d.r(10, 2, 3, 9, '#fbfaf3'); // paper strip feeding out
    for (const y of [3, 5, 7, 9]) d.r(10, y, 3, 1, '#f3b3c3');
    d.r(12, 2, 1, 9, '#e4e0d4');
    // two belt transducers hanging on their cables
    d.p(4, 8, C.steelDark); d.p(4, 9, C.steelDark);
    d.ellipse(4, 11, 1.8, 1.5, '#f3b7c9'); d.p(3, 10, '#ffffff', 0.6);
    d.p(11, 11, C.steelDark);
    d.ellipse(11, 12.5, 1.8, 1.4, '#a8d0ea');
  },
  'infant-warmer': (d) => {
    d.shadow(9, 14.5, 6.5, 1.4);
    d.r(12, 2, 2, 11, C.steel); d.r(12, 2, 1, 11, C.steelLight); d.r(13, 2, 1, 11, C.steelDark); // column
    d.r(1, 0, 14, 3, '#5d6773'); d.r(1, 0, 14, 1, '#7d8794'); d.r(14, 0, 1, 3, '#454d59'); // overhead heater hood
    d.r(2, 3, 9, 1, '#ff9a4d'); d.r(3, 3, 7, 1, '#ffc27a'); // glowing element
    d.r(2, 4, 9, 3, '#ffb86b', 0.18); // warm light falling on the bed
    d.r(1, 7, 11, 5, '#f6f2f4'); d.box(1, 7, 11, 5, '#b9d6e2'); d.r(1, 7, 11, 1, '#d9ecf3'); // clear sides + mattress
    d.r(3, 9, 6, 2, '#a8d0ea'); d.r(3, 9, 6, 1, '#c6e2f3'); // folded blanket
    d.r(2, 12, 11, 2, CASE); d.r(2, 13, 11, 1, CASE_DARK); // cabinet
    d.r(9, 12, 2, 1, C.screen); d.p(9, 12, C.screenGlow);
    d.r(2, 14, 2, 2, C.ink); d.r(11, 14, 2, 2, C.ink);
  },
  bassinet: (d) => {
    d.shadow(9, 14.5, 6, 1.4);
    d.r(3, 9, 1, 4, C.steelDark); d.r(12, 9, 1, 4, C.steelDark); // legs
    d.r(4, 10, 8, 3, CASE); d.r(4, 10, 8, 1, '#ffffff'); d.r(4, 12, 8, 1, CASE_DARK); d.r(7, 11, 2, 1, C.steelDark); // drawer
    d.r(2, 2, 12, 8, '#e3f1f6'); d.box(2, 2, 12, 8, '#9cc4d3'); d.r(3, 2, 10, 1, '#ffffff', 0.8); // clear tub
    d.r(4, 4, 8, 4, '#f6f2f4');
    d.r(5, 5, 6, 3, '#f3b7c9'); d.r(5, 5, 6, 1, '#f9d3de'); // pink blanket
    d.r(13, 3, 1, 6, '#7fa9bb');
    d.r(3, 13, 2, 2, C.ink); d.r(11, 13, 2, 2, C.ink);
  },
  isolette: (d) => {
    d.shadow(9, 14.5, 7, 1.5);
    d.r(2, 9, 12, 4, CASE); d.r(2, 9, 12, 1, '#ffffff'); d.r(13, 9, 1, 4, CASE_DARK); d.r(2, 12, 12, 1, CASE_DARK); // base
    d.r(9, 10, 3, 1, C.screen); d.p(9, 10, C.screenGlow);
    d.r(2, 2, 12, 7, '#d6ebf2'); d.r(3, 1, 10, 1, '#d6ebf2'); // clear hood
    d.box(2, 2, 12, 7, '#9cc4d3'); d.r(3, 1, 10, 1, '#9cc4d3');
    d.r(3, 2, 9, 1, '#ffffff', 0.7);
    d.r(4, 6, 8, 2, '#f6f2f4'); d.r(5, 6, 5, 2, '#a8d0ea'); // mattress + blanket
    d.ellipse(5, 4.5, 1.4, 1.4, '#9cc4d3'); d.ellipse(11, 4.5, 1.4, 1.4, '#9cc4d3'); // hand ports
    d.ellipse(5, 4.5, 0.8, 0.8, '#eef7fa'); d.ellipse(11, 4.5, 0.8, 0.8, '#eef7fa');
    d.r(3, 13, 2, 2, C.ink); d.r(11, 13, 2, 2, C.ink);
  },
  'birth-ball': (d) => {
    d.shadow(9, 13.5, 6.5, 1.6);
    const body = '#a77bb8', light = '#c69bd4', dark = '#7f5a92';
    d.ellipse(5, 9, 4, 4.5, body); d.ellipse(11, 9, 4, 4.5, body); d.r(5, 6, 6, 7, body); // peanut ball
    d.r(7, 5, 2, 1, body); d.r(7, 13, 2, 1, dark);
    d.ellipse(11.5, 10, 3, 3.2, dark, 0.45);
    d.ellipse(4, 7.5, 1.8, 1.6, light); d.p(3, 7, '#e3cdea');
    d.ellipse(10, 7.5, 1.4, 1.2, light, 0.7);
  },
  recliner: (d) => {
    d.shadow(9, 14.5, 7, 1.5);
    const body = '#8a5a6c', light = '#a87a8b', dark = '#6a4252';
    d.r(3, 1, 10, 8, body); d.r(3, 1, 10, 1, light); d.r(4, 2, 2, 6, light, 0.5); // back
    d.r(1, 6, 3, 7, light); d.r(1, 6, 3, 1, '#c095a5'); d.r(12, 6, 3, 7, dark); d.r(12, 6, 3, 1, body); // arms
    d.r(4, 8, 8, 4, body); d.r(4, 8, 8, 1, light); // seat cushion
    d.r(3, 12, 10, 2, dark); // front
    d.r(3, 14, 1, 1, C.woodDeep); d.r(12, 14, 1, 1, C.woodDeep);
  },
  glider: (d) => {
    d.shadow(9, 14.5, 6.5, 1.4);
    d.r(3, 1, 10, 8, C.woodLight); d.r(3, 1, 10, 1, '#dcc09a'); d.r(12, 1, 1, 8, C.woodDark); // frame
    d.r(4, 2, 8, 6, R.pale); d.r(4, 2, 8, 1, R.blush); d.r(11, 2, 1, 6, '#d9a3b6'); // back cushion
    d.r(2, 7, 2, 5, C.wood); d.r(2, 7, 2, 1, C.woodLight); d.r(12, 7, 2, 5, C.woodDark); // arms
    d.r(4, 8, 8, 3, R.pale); d.r(4, 8, 8, 1, R.blush); d.r(4, 10, 8, 1, '#d9a3b6'); // seat
    d.r(3, 11, 10, 1, C.woodDark);
    d.r(2, 13, 12, 1, C.woodDark); d.p(1, 12, C.woodDark); d.p(14, 12, C.woodDark); // curved runners
    d.r(4, 12, 1, 1, C.wood); d.r(11, 12, 1, 1, C.wood);
  },
  'breast-pump': (d) => {
    stand(d, 9);
    d.r(3, 2, 10, 6, '#f6f2f4'); d.r(3, 2, 10, 1, '#ffffff'); d.r(12, 2, 1, 6, CASE_DARK); d.r(3, 7, 10, 1, CASE_DARK); // pump unit
    d.ellipse(6, 5, 1.6, 1.6, R.rose); d.p(5, 4, R.blush); // dial
    d.r(9, 3, 3, 2, '#bfe3d8'); d.r(9, 6, 3, 1, R.light);
    d.r(3, 9, 10, 2, C.steelLight); d.r(3, 10, 10, 1, C.steel); // basket
    for (const x of [4, 10]) { d.r(x, 8, 2, 3, '#fff8e6'); d.r(x, 7, 2, 1, C.yellow); } // collection bottles
    d.p(5, 1, '#c9dfe6'); d.p(10, 1, '#c9dfe6'); d.r(5, 0, 6, 1, '#c9dfe6'); // tubing
  },
  'delivery-table': (d) => {
    d.shadow(9, 14.5, 7, 1.6);
    d.r(1, 3, 14, 7, '#5d8fc0'); d.r(1, 3, 14, 1, '#86afd8'); d.r(14, 3, 1, 7, '#3f6e9e'); d.r(1, 9, 14, 1, '#3f6e9e'); // sterile drape
    d.r(2, 4, 4, 3, C.steelLight); d.r(2, 6, 4, 1, C.steel); // basin
    d.r(7, 4, 6, 1, C.steelLight); d.r(7, 6, 5, 1, C.steelLight); d.p(12, 6, C.steelDark); // instruments
    d.r(3, 0, 4, 3, '#f4f0f2'); d.r(3, 0, 4, 1, '#ffffff'); d.r(9, 1, 4, 2, '#7aa6c8'); d.r(9, 1, 4, 1, '#a9c8e0'); // packs
    d.r(2, 10, 1, 3, C.steelDark); d.r(13, 10, 1, 3, C.steelDark);
    d.r(2, 13, 2, 2, C.ink); d.r(12, 13, 2, 2, C.ink);
  },
  'baby-scale': (d) => {
    d.shadow(9, 15, 7, 1.2);
    d.r(1, 6, 14, 9, CASE); d.r(1, 6, 14, 1, '#ffffff'); d.r(14, 6, 1, 9, CASE_DARK); d.r(1, 14, 14, 1, CASE_DARK); // cabinet
    d.r(2, 9, 12, 1, CASE_DARK); d.r(7, 11, 2, 1, C.steelDark); // drawer
    d.r(2, 2, 12, 4, '#e3f1f6'); d.box(2, 2, 12, 4, '#9cc4d3'); d.r(3, 2, 10, 1, '#ffffff'); // weighing tray
    d.r(3, 4, 6, 1, '#f3b7c9'); // little blanket
    d.r(10, 6, 4, 2, C.screen); d.p(11, 6, C.screenGlow); d.p(12, 6, C.screenGlow); // display
  },
  'ultrasound-cart': (d) => {
    d.shadow(9, 14.5, 6.5, 1.5);
    d.r(3, 0, 10, 6, '#3a4350'); d.r(3, 0, 10, 1, '#56606f');
    d.r(4, 1, 8, 4, C.screen);
    for (let i = 0; i < 3; i++) d.r(8 - i - 1, 2 + i, 2 + i * 2, 1, '#8e9aa6', 0.8); // fan-shaped scan image
    d.p(8, 3, '#c9d2da');
    d.r(2, 6, 12, 3, CASE); d.r(2, 6, 12, 1, '#ffffff'); d.r(2, 8, 12, 1, CASE_DARK); // console
    for (const x of [4, 6, 8]) d.p(x, 7, C.steelDark);
    d.ellipse(11, 7, 1.2, 0.9, '#8e9aa6');
    d.r(13, 6, 2, 3, R.rose); d.p(13, 6, R.light); // probe holder
    d.r(6, 9, 4, 3, CASE_DARK); d.r(6, 9, 1, 3, CASE);
    d.r(3, 12, 10, 1, C.steelDark);
    d.r(3, 13, 2, 2, C.ink); d.r(11, 13, 2, 2, C.ink);
  },
  'ob-curtain': (d) => {
    d.shadow(9, 15, 6, 1);
    d.r(1, 0, 14, 1, C.steelDark);
    d.r(3, 1, 10, 13, R.pale);
    for (const x of [4, 7, 10]) { d.r(x, 1, 1, 13, '#d9a3b6'); d.r(x + 1, 1, 1, 13, R.blush); }
    d.r(3, 13, 10, 1, '#c98aa1');
    d.r(4, 14, 1, 1, '#c98aa1'); d.r(9, 14, 1, 1, '#c98aa1');
  },
  ...pictureArt('nursery-glass', 4, 2, nurseryScene),
};

/**
 * The nursery seen through its hallway window (64x32 px): a row of bassinets, each baby swaddled in a
 * striped blanket with a knit cap and a name card on the end of the bassinet.
 */
function nurseryScene(P) {
  P.r(0, 0, 64, 32, '#efe3e5'); // floor
  P.r(0, 0, 64, 9, '#f8eef0'); P.r(0, 8, 64, 2, '#e8b4c0'); P.r(0, 10, 64, 1, '#d9a3b6'); // back wall, rose rail
  P.r(4, 2, 10, 5, '#ffffff'); P.r(4, 2, 10, 1, '#e8b4c0'); P.r(6, 4, 6, 1, '#c98aa1'); // baby board
  P.ellipse(52, 4, 3, 3, '#ffffff'); P.ellipse(52, 4, 2, 2, '#f8eef0'); P.p(52, 3, '#4a5568'); P.p(53, 4, '#4a5568'); // clock
  const caps = ['#f2a7bd', '#9fc8ec', '#f2d675', '#b8e0b0'];
  const stripes = ['#e88aa5', '#7cb0de', '#e88aa5', '#7cb0de'];
  const skins = ['#f1c27d', '#8d5524', '#ffdbac', '#c68642'];
  [8, 24, 40, 56].forEach((x, i) => {
    P.ellipse(x + 1, 29, 7, 1.5, '#000000', 0.12);
    P.r(x - 5, 23, 1, 6, '#9aa3ad'); P.r(x + 4, 23, 1, 6, '#9aa3ad'); P.r(x - 5, 27, 10, 1, '#9aa3ad'); // cart
    P.r(x - 6, 13, 12, 10, '#e4f3fa'); P.r(x - 6, 13, 12, 1, '#ffffff'); // clear bassinet
    P.r(x - 6, 22, 12, 1, '#9fc4d4'); P.r(x - 6, 13, 1, 10, '#b9d8e4'); P.r(x + 5, 13, 1, 10, '#9fc4d4');
    P.ellipse(x, 18.5, 4, 3, '#ffffff'); // swaddle
    for (const dy of [-1, 1]) P.r(x - 3, 18 + dy, 7, 1, stripes[i], 0.9);
    P.ellipse(x, 14.8, 2.4, 2.2, skins[i]); // face
    P.r(x - 2, 12, 5, 2, caps[i]); P.p(x, 11, caps[i]); // knit cap
    P.p(x - 1, 15, '#3b2a20'); P.p(x + 1, 15, '#3b2a20');
    P.r(x - 3, 23, 6, 3, '#ffffff'); P.r(x - 3, 23, 6, 1, caps[i]); P.r(x - 2, 25, 4, 1, '#9aa3ad'); // name card
  });
  // glass: tint, reflections, frame and sill
  P.r(0, 0, 64, 32, '#d3eef9', 0.16);
  for (const [x, w] of [[6, 3], [11, 1], [38, 4], [44, 1]]) for (let y = 0; y < 32; y++) P.r(x + Math.floor(y / 2), y, w, 1, '#ffffff', 0.14);
  P.r(0, 0, 64, 2, '#c98aa1'); P.r(0, 0, 64, 1, '#e8b4c0');
  P.r(0, 0, 1, 32, '#c98aa1'); P.r(63, 0, 1, 32, '#a8768a'); P.r(31, 0, 2, 29, '#c98aa1');
  P.r(0, 29, 64, 3, '#c98aa1'); P.r(0, 29, 64, 1, '#e8b4c0'); P.r(0, 31, 64, 1, '#a8768a');
}

// ---------------------------------------------------------------------------------------------
// Map
// ---------------------------------------------------------------------------------------------
const f = createFloor({ id: 'obgyn', W: 64, H: 26, tiles: TILES, art: ART });
const { F, deco, prop } = f;
f.solid();

const lobby = { x0: 1, x1: 8 };
const work = { x0: 10, x1: 18, door: 12 };
const nursery = { x0: 20, x1: 26, door: 25 };
const ldr = [28, 37, 46, 55].map((x0, i) => ({ x0, x1: x0 + 7, door: x0 + 5, n: i + 1, bed: i + 1 }));
const triage = { x0: 1, x1: 11, door: 9 };
const lact = { x0: 13, x1: 18, door: 15 };
const pp = [20, 28, 36, 44].map((x0, i) => ({ x0, x1: x0 + 6, door: x0 + 4, n: i + 1, bed: i + 7 }));
const supply = { x0: 52, x1: 56, door: 54 };
const lounge = { x0: 58, x1: 62, door: 60 };
const HALL = F('ob-hall');

// north rooms (faces rows 1-2, floor rows 3-8)
f.room({ ...work, y0: 1, y1: 8, floor: F('ob-carpet') });
f.room({ ...nursery, y0: 1, y1: 8, floor: F('nursery-floor'), lower: F('ob-face-lower') });
for (const r of ldr) f.room({ ...r, y0: 1, y1: 8, floor: F('ldr-floor'), lower: F('ob-face-lower') });
// south rooms (faces rows 18-19, floor rows 20-24)
f.room({ ...triage, y0: 18, y1: 24, floor: F('pp-floor'), lower: F('ob-face-lower') });
f.room({ ...lact, y0: 18, y1: 24, floor: F('pp-floor'), lower: F('ob-face-lower') });
for (const r of pp) f.room({ ...r, y0: 18, y1: 24, floor: F('pp-floor'), lower: F('ob-face-lower') });
f.room({ ...supply, y0: 18, y1: 24, floor: 'supply-floor', lower: F('ob-face-lower') });
f.room({ ...lounge, y0: 18, y1: 24, floor: 'carpet', lower: F('ob-face-lower') });

// elevator lobby: open alcove at the west end, running into the hallway
f.faces(lobby.x0, lobby.x1, 1, 'face-upper', F('ob-face-lower'));
f.open(lobby.x0, 3, lobby.x1, 11, HALL);
// hallway with its rose-wainscot north wall and the rose way-finding stripe
f.faces(lobby.x1 + 1, f.W - 2, 10, 'face-upper', F('ob-face-lower-rail'));
f.open(1, 12, f.W - 2, 16, HALL);
for (let x = work.door; x <= f.W - 2; x++) f.put('floor', x, 16, F('ob-hall-stripe'));

f.door(work.door, 9, HALL);
f.door(nursery.door, 9, HALL);
for (const r of ldr) f.door(r.door, 9, HALL);
for (const r of [triage, lact, ...pp]) f.door(r.door, 17, F('pp-floor'));
f.door(supply.door, 17, 'supply-floor');
f.door(lounge.door, 17, 'carpet');

f.elevator(3, 1);

// ---- Wall decorations ---------------------------------------------------------------------
// lobby
deco(1, 1, 'face-picture');
deco(7, 1, 'face-clock');
// workroom: central fetal monitoring board, whiteboard, clock
deco(11, 1, 'face-board');
deco(14, 1, F('fhr-board-l')); deco(15, 1, F('fhr-board-m')); deco(16, 1, F('fhr-board-r'));
deco(18, 1, 'face-clock');
// nursery
deco(21, 1, F('face-babyboard'));
deco(23, 1, 'face-clock');
deco(26, 1, 'face-sanitizer');
// labor rooms
for (const r of ldr) {
  deco(r.x0 + 3, 1, 'face-monitor'); deco(r.x0 + 3, 2, F('ob-face-gas'));
  deco(r.x0 + 1, 1, 'face-picture');
  deco(r.x0 + 5, 1, 'window-upper'); deco(r.x0 + 5, 2, 'window-lower');
  deco(r.x0 + 7, 1, 'face-sanitizer');
}
// triage
for (const x of [2, 6]) { deco(x, 18, 'face-monitor'); deco(x, 19, F('ob-face-gas')); }
deco(11, 18, 'face-sanitizer');
// lactation
deco(14, 18, 'face-picture');
deco(17, 18, 'face-sanitizer');
// postpartum rooms
for (const r of pp) {
  deco(r.x0 + 1, 18, 'face-picture');
  deco(r.x0 + 2, 19, F('ob-face-gas'));
  deco(r.x0 + 6, 18, 'face-sanitizer');
}
deco(supply.x0, 18, 'face-board');
deco(lounge.x0 + 3, 18, 'face-picture');
// hallway wall
deco(work.door - 1, 10, 'face-sign'); deco(work.door + 1, 10, 'face-sanitizer');
picture(f, 'nursery-glass', 4, 2, nursery.x0, 10); // the nursery window (x 20-23)
deco(nursery.door - 1, 10, 'face-sign');
deco(16, 10, F('face-babyboard'));
for (const r of ldr) {
  deco(r.door - 1, 10, 'face-sign'); deco(r.door + 1, 10, 'face-sanitizer');
  deco(r.x0 + 1, 10, 'face-picture');
}
deco(36, 10, 'face-clock');
deco(9, 10, 'face-arrow');

// ---- Furniture ----------------------------------------------------------------------------
// lobby
prop(1, 3, 'plant');
prop(6, 3, 'waiting-chairs'); prop(7, 3, 'waiting-chairs');
prop(8, 3, 'water-cooler');
prop(1, 7, 'waiting-chairs'); prop(1, 8, 'waiting-chairs');
// check-in desk for patients arriving in labor
prop(5, 7, 'counter-side'); prop(6, 7, 'counter-computer'); prop(7, 7, 'counter-side');
prop(6, 8, 'office-chair');
prop(8, 8, 'plant');
prop(1, 10, 'waiting-chairs'); prop(1, 11, 'waiting-chairs');
prop(8, 11, 'plant');

// OB workroom: desks under the monitoring board, the attending stands in the gap
prop(10, 2, 'shelf-upper'); prop(10, 3, 'shelf-lower');
for (const [x, kind] of [[13, 'desk-monitor'], [14, 'desk-papers'], [16, 'desk-papers'], [17, 'desk-monitor']]) prop(x, 4, kind);
for (const x of [13, 17]) prop(x, 5, 'office-chair');
prop(18, 7, 'coffee');
prop(18, 8, 'printer');
prop(10, 8, 'plant');
prop(16, 8, 'bins');

// nursery
for (const x of [20, 21, 22]) prop(x, 3, F('bassinet'));
prop(24, 3, F('isolette'));
prop(26, 3, F('infant-warmer'));
for (const x of [20, 21]) prop(x, 6, F('bassinet'));
prop(26, 6, F('baby-scale'));
prop(20, 8, 'sink');
prop(23, 8, F('glider'));

// labor rooms: birthing bed against the north wall, warmer for the baby, fetal monitor beside the bed
ldr.forEach((r, i) => {
  const a = r.x0;
  prop(a, 3, F('delivery-table'));
  prop(a + 1, 3, F('infant-warmer'));
  prop(a + 2, 3, 'iv-pole');
  prop(a + 4, 3, F('fetal-monitor'));
  prop(a + 7, 3, 'sink');
  prop(a + 7, 5, F('bassinet'));
  prop(a, 6, F('birth-ball'));
  prop(a + 1, 8, F('recliner'));
  prop(a + 7, 8, i % 2 ? 'plant' : 'visitor-chair');
  f.bed(a + 3, 3, { bed: r.bed, place: `L&D ${r.n}`, head: F('birth-bed-head'), foot: F('birth-bed-foot') });
});

// triage: two curtained bays
prop(1, 20, F('fetal-monitor'));
f.bed(2, 20, { bed: 5, place: 'Triage 1' });
prop(3, 20, 'iv-pole');
prop(4, 20, F('ob-curtain')); prop(4, 21, F('ob-curtain'));
prop(5, 20, F('fetal-monitor'));
f.bed(6, 20, { bed: 6, place: 'Triage 2' });
prop(7, 20, F('ultrasound-cart'));
prop(10, 20, 'sink');
prop(11, 20, 'bins');
prop(1, 24, 'visitor-chair'); prop(5, 24, 'visitor-chair');
prop(8, 24, 'linen-cart');
prop(11, 24, 'wow');

// lactation room
prop(13, 20, F('glider'));
prop(14, 20, F('breast-pump'));
prop(17, 19, 'fridge-upper'); prop(17, 20, 'fridge-lower');
prop(18, 20, 'sink');
prop(13, 24, 'plant');
prop(17, 24, F('glider')); prop(18, 24, F('breast-pump'));

// postpartum (mother-baby) rooms
pp.forEach((r, i) => {
  const a = r.x0;
  prop(a, 20, F('recliner'));
  prop(a + 1, 20, 'iv-pole');
  prop(a + 3, 20, F('bassinet'));
  prop(a + 5, 20, 'bedside-table');
  prop(a + 6, 20, 'sink');
  prop(a, 24, 'visitor-chair');
  prop(a + 6, 24, i % 2 ? F('breast-pump') : 'plant');
  f.bed(a + 2, 20, { bed: r.bed, place: `Postpartum ${r.n}`, head: F('pp-bed-head'), foot: F('pp-bed-foot') });
});

// supply
for (const x of [52, 53, 55]) { prop(x, 19, 'supply-upper'); prop(x, 20, 'supply-lower'); }
prop(56, 22, 'linen-cart');
prop(52, 24, F('delivery-table'));
prop(56, 24, 'med-cart');

// family lounge
prop(58, 20, 'waiting-chairs');
prop(62, 19, 'vending-upper'); prop(62, 20, 'vending-lower');
prop(58, 24, 'couch-l'); prop(59, 24, 'couch-r');
prop(62, 24, 'plant');

// hallway: nurses' station island in the middle, a few carts along the walls
prop(28, 14, 'counter-side');
for (let x = 29; x <= 34; x++) prop(x, 14, x % 2 ? 'counter-computer' : 'counter');
prop(35, 14, 'counter-side');
prop(30, 15, 'office-chair'); prop(33, 15, 'office-chair');
for (const [x, y, name] of [
  [10, 16, 'wheelchair'], [19, 12, 'plant'], [27, 12, F('fetal-monitor')], [38, 16, 'crash-cart'],
  [45, 12, 'wow'], [50, 16, 'linen-cart'], [62, 12, 'plant'], [62, 16, 'wheelchair'],
]) prop(x, y, name);

// ---- Light, spawns, labels ----------------------------------------------------------------
f.autoShade();
f.lights(13, 4, f.W - 2);
f.lights(5, 4, 4);

f.start(15, 6, 'up');
f.attending(15, 3, 'down');

f.label('Elevator', 4, 0, 4);
f.label('OB Workroom', 16, 9, 6);
f.label('Nursery', 22.5, 9, 5);
for (const r of ldr) f.label(`L&D ${r.n}`, r.x0 + 2.5, 9, 5);
f.label('Triage', 5, 17, 5);
f.label('Lactation', 17.5, 17, 3);
for (const r of pp) f.label(`Postpartum ${r.n}`, r.x0 + 2, 17, 4);
f.label('Supply', 52.5, 17, 3);
f.label('Lounge', 58.5, 17, 3);

// ---- People who work here and things to look at (content/dialogue/obgyn-world.json) ------------
f.person(31, 15, 'charge-nurse', { facing: 'up', counter: true });
f.person(22, 7, 'nursery-nurse', { facing: 'down', wander: 1 });
f.person(41, 6, 'midwife', { facing: 'left' });
f.person(14, 16, 'resident', { facing: 'right', walk: [11, 0] });
f.person(50, 13, 'partner', { facing: 'right', walk: [8, 0] });
f.person(15, 22, 'lactation', { facing: 'down' });
f.person(6, 22, 'triage-nurse', { facing: 'up' });
f.look(nursery.x0, 11, 'nursery-window', { w: 4 });
f.person(21, 12, 'grandparent', { facing: 'up' });
f.person(50, 6, 'ld-nurse', { facing: 'down', wander: 1 });
f.look(ldr[0].x0 + 1, 3, 'infant-warmer');
f.look(14, 2, 'fhr-board', { w: 3 });

f.write();
