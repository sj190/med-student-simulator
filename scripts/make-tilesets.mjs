// Draws the SHARED hospital tilesets (used by every floor) and saves them as PNGs.
// Run:  node scripts/make-tilesets.mjs      (or `npm run tiles` to rebuild every tileset and map)
// Output: public/assets/tiles/hospital-structure.png  (floors, walls, doors, elevator, light/shadow overlays)
//         public/assets/tiles/hospital-props.png      (furniture and equipment, transparent background)
//
// Tiles are 32px. Redrawn tiles live in scripts/art/hospital-hd.mjs; the rest are the older 16px drawings
// below, enlarged 2x, until they are redrawn too (docs/ART.md).
// Original pixel art in a top-down style, seen slightly from the front ("3/4 view"):
// walls have a dark top ("cap") and a lit front ("face"); light comes from the top-left, so objects
// cast soft shadows down and to the right. The tile order comes from scripts/tile-catalog.mjs.
// Each floor's own special tiles live in its own sheet (scripts/floors/<floor>.mjs), not here.
// When the designer's art is ready (M6), drawn PNGs with the same tile order replace these.

import { SHEETS } from './tile-catalog.mjs';
import { propsHD, structureHD } from './art/hospital-hd.mjs';
import { propsHD2, structureHD2 } from './art/hospital-hd-more.mjs';
import {
  C, cartBody, chairBack, deskTop, faceLower, faceUpper, hallBase, plate, rand, shelf, supplyRack, writeSheet,
} from './lib/pixels.mjs';


// ---------------------------------------------------------------------------------------------
// Structure tiles
// ---------------------------------------------------------------------------------------------
const structure = {
  hall: (d) => hallBase(d),
  'hall-fleck': (d) => {
    hallBase(d);
    const rnd = rand(3);
    for (let i = 0; i < 7; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), i % 2 ? '#aeb9c3' : '#eef2f5');
  },
  'hall-stripe': (d) => {
    hallBase(d);
    // teal way-finding stripe ("follow the line to the rooms")
    d.r(0, 6, 16, 4, C.tealLight);
    d.r(0, 6, 16, 1, '#7cc6c0');
    d.r(0, 9, 16, 1, C.teal);
  },
  'room-floor': (d) => {
    // warm wood-look vinyl planks
    d.r(0, 0, 16, 16, '#d6c09a');
    for (const y of [0, 4, 8, 12]) {
      d.r(0, y, 16, 1, '#e2d0ae');
      d.r(0, y + 3, 16, 1, '#bba27b');
    }
    for (const [x, y] of [[5, 0], [12, 4], [3, 8], [10, 12]]) d.r(x, y, 1, 3, '#bba27b');
    const rnd = rand(5);
    for (let i = 0; i < 6; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), '#c9b28a');
  },
  carpet: (d) => {
    d.r(0, 0, 16, 16, '#5f7189');
    const rnd = rand(9);
    for (let i = 0; i < 40; i++) {
      d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), rnd() < 0.5 ? '#566781' : '#6c7f98');
    }
    d.r(0, 15, 16, 1, '#566781', 0.6);
  },
  'supply-floor': (d) => {
    d.r(0, 0, 16, 16, '#c4c9cc');
    d.r(0, 15, 16, 1, '#b0b6ba'); d.r(15, 0, 1, 16, '#b0b6ba');
    const rnd = rand(13);
    for (let i = 0; i < 10; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), rnd() < 0.5 ? '#b6bcc0' : '#d2d6d8');
  },
  cap: (d) => {
    d.r(0, 0, 16, 16, C.cap);
    d.r(0, 0, 16, 1, C.capTop);
    d.r(0, 15, 16, 1, C.capDark);
    const rnd = rand(17);
    for (let i = 0; i < 5; i++) d.p(Math.floor(rnd() * 16), 2 + Math.floor(rnd() * 12), '#434d5f');
  },
  'face-upper': (d) => faceUpper(d),
  'face-lower': (d) => faceLower(d),
  'face-lower-rail': (d) => {
    faceLower(d);
    d.r(0, 5, 16, 1, '#000000', 0.12);
    d.r(0, 3, 16, 2, C.steel);
    d.r(0, 3, 16, 1, C.steelLight);
    for (const x of [3, 12]) d.r(x, 5, 1, 2, C.steelDark);
  },
  'face-sign': (d) => {
    faceUpper(d);
    plate(d, 3, 5, 10, 7, C.blueDark, C.ink);
    d.r(5, 7, 6, 1, C.white);
    d.r(5, 9, 4, 1, C.skyLight);
  },
  'window-upper': (d) => {
    faceUpper(d);
    d.r(1, 4, 14, 12, C.steelLight);
    d.r(2, 5, 12, 11, C.sky);
    d.r(2, 5, 12, 3, C.skyLight);
    d.r(7, 5, 2, 11, C.steelLight); // mullion
    for (let i = 0; i < 4; i++) d.p(3 + i, 11 - i, C.white, 0.8); // glare
    d.r(1, 4, 14, 1, C.steelDark);
  },
  'window-lower': (d) => {
    faceLower(d);
    d.r(1, 0, 14, 8, C.steelLight);
    d.r(2, 0, 12, 6, C.sky);
    d.r(7, 0, 2, 6, C.steelLight);
    d.p(10, 1, C.white, 0.8); d.p(11, 0, C.white, 0.8);
    d.r(0, 6, 16, 2, C.white); // sill
    d.r(0, 8, 16, 1, '#000000', 0.15);
  },
  'door-cap': (d) => {
    d.r(0, 0, 16, 16, '#aab3bb');
    d.r(0, 0, 3, 16, C.cap); d.r(13, 0, 3, 16, C.cap);
    d.r(3, 0, 1, 16, C.capDark); d.r(12, 0, 1, 16, C.capDark);
    d.r(4, 0, 8, 16, '#000000', 0.12);
  },
  'door-upper': (d) => {
    d.r(0, 0, 16, 16, '#b3bcc4');
    d.r(3, 0, 10, 16, '#000000', 0.18);
    d.r(0, 0, 16, 3, C.woodDark); // lintel
    d.r(0, 0, 16, 1, C.woodDeep);
    d.r(0, 0, 2, 16, C.wood); d.r(14, 0, 2, 16, C.wood);
    d.r(2, 0, 1, 16, C.woodDeep); d.r(13, 0, 1, 16, C.woodDeep);
    d.r(10, 3, 3, 13, C.woodLight); // open door leaf
    d.r(10, 3, 1, 13, C.woodDark);
    d.p(11, 9, C.steelDark);
  },
  'door-lower': (d) => {
    d.r(0, 0, 16, 16, C.hall);
    d.r(3, 0, 10, 8, '#000000', 0.1);
    d.r(0, 0, 2, 16, C.wood); d.r(14, 0, 2, 16, C.wood);
    d.r(2, 0, 1, 16, C.woodDeep); d.r(13, 0, 1, 16, C.woodDeep);
    d.r(10, 0, 3, 10, C.woodLight); d.r(10, 0, 1, 10, C.woodDark);
    d.r(10, 10, 3, 1, '#000000', 0.2);
    d.r(3, 14, 10, 2, C.steel); d.r(3, 14, 10, 1, C.steelLight); // threshold
  },
  // Over-the-player parts of a doorway (see door() in scripts/lib/floor-kit.mjs): the wall top above the
  // doorway, and the wooden frame (top beam + the posts down to where a head is when standing in it)
  'door-header': (d) => {
    d.r(0, 0, 16, 16, C.cap);
    d.r(0, 0, 16, 1, C.capTop);
    d.r(0, 15, 16, 1, C.capDark);
    d.p(5, 6, '#434d5f'); d.p(11, 10, '#434d5f');
  },
  'door-lintel': (d) => {
    d.r(0, 0, 2, 12, C.wood); d.r(14, 0, 2, 12, C.wood);
    d.r(2, 0, 1, 12, C.woodDeep); d.r(13, 0, 1, 12, C.woodDeep);
    d.r(0, 0, 16, 3, C.woodDark); // beam
    d.r(0, 0, 16, 1, C.woodDeep);
  },
  'shade-top': (d) => {
    d.r(0, 0, 16, 2, '#000000', 0.2);
    d.r(0, 2, 16, 2, '#000000', 0.12);
    d.r(0, 4, 16, 2, '#000000', 0.06);
  },
  'shade-left': (d) => {
    d.r(0, 0, 2, 16, '#000000', 0.16);
    d.r(2, 0, 2, 16, '#000000', 0.07);
  },
  'shade-corner': (d) => {
    structure['shade-top'](d);
    d.r(0, 6, 2, 10, '#000000', 0.16);
    d.r(2, 6, 2, 10, '#000000', 0.07);
    d.r(0, 0, 4, 6, '#000000', 0.06);
  },
  light: (d) => {
    d.ellipse(8, 8, 8, 6, '#ffffff', 0.08);
    d.ellipse(8, 8, 5.5, 4, '#ffffff', 0.08);
  },
  'face-sanitizer': (d) => {
    faceUpper(d);
    d.r(6, 5, 5, 9, '#000000', 0.15);
    d.r(5, 4, 6, 9, C.white);
    d.box(5, 4, 6, 9, C.steelDark);
    d.r(6, 6, 4, 3, C.blue);
    d.r(7, 13, 2, 1, C.steelDark);
  },
  'face-clock': (d) => {
    faceUpper(d);
    d.ellipse(9, 9.5, 5, 5, '#000000', 0.15);
    d.ellipse(8, 8.5, 5, 5, C.ink);
    d.ellipse(8, 8.5, 4, 4, C.white);
    d.r(8, 5, 1, 4, C.ink); d.r(8, 8, 3, 1, C.ink);
    d.p(8, 8, C.red);
  },
  'face-board': (d) => {
    faceUpper(d);
    plate(d, 1, 3, 14, 11, '#b98b5a', C.woodDeep);
    d.r(3, 5, 4, 4, C.white); d.r(8, 4, 5, 3, C.yellow); d.r(9, 8, 4, 4, C.skyLight); d.r(3, 10, 4, 2, '#f2a7a7');
    for (const [x, y] of [[5, 5], [10, 4], [11, 8], [4, 10]]) d.p(x, y, C.red);
  },
  'whiteboard-l': (d) => {
    faceUpper(d);
    d.r(2, 4, 14, 10, '#000000', 0.12);
    d.r(1, 3, 15, 10, C.white);
    d.r(1, 3, 15, 1, C.steelDark); d.r(1, 12, 15, 1, C.steelDark); d.r(1, 3, 1, 10, C.steelDark);
    d.r(3, 5, 7, 1, C.blue); d.r(3, 7, 10, 1, C.blue); d.r(3, 9, 5, 1, C.red);
    d.r(1, 13, 15, 1, C.steel);
  },
  'whiteboard-m': (d) => {
    faceUpper(d);
    d.r(0, 4, 16, 10, '#000000', 0.12);
    d.r(0, 3, 16, 10, C.white);
    d.r(0, 3, 16, 1, C.steelDark); d.r(0, 12, 16, 1, C.steelDark);
    d.r(1, 5, 9, 1, C.green); d.r(1, 7, 6, 1, C.blue); d.r(9, 7, 5, 1, C.blue);
    d.r(2, 9, 2, 2, C.red); d.r(5, 9, 7, 1, C.ink);
    d.r(0, 13, 16, 1, C.steel);
    d.r(6, 13, 3, 1, C.red); d.r(10, 13, 2, 1, C.blue); // markers in the tray
  },
  'whiteboard-r': (d) => {
    faceUpper(d);
    d.r(0, 4, 15, 10, '#000000', 0.12);
    d.r(0, 3, 15, 10, C.white);
    d.r(0, 3, 15, 1, C.steelDark); d.r(0, 12, 15, 1, C.steelDark); d.r(14, 3, 1, 10, C.steelDark);
    d.r(1, 5, 8, 1, C.ink); d.r(1, 7, 11, 1, C.ink); d.r(1, 9, 6, 1, C.green);
    d.r(0, 13, 15, 1, C.steel);
  },
  'face-monitor': (d) => {
    faceUpper(d);
    d.r(7, 2, 2, 3, C.steelDark); // wall arm
    d.r(3, 5, 12, 10, '#000000', 0.15);
    d.r(2, 4, 12, 10, C.screen);
    d.r(3, 5, 10, 7, '#0f1a14');
    const wave = [3, 3, 3, 1, 5, 3, 3, 3, 2, 3];
    wave.forEach((y, i) => d.p(3 + i, 5 + y, '#44d17a'));
    d.r(4, 10, 2, 1, C.red); d.r(9, 10, 3, 1, '#57b6f0');
    d.p(12, 12, '#44d17a');
  },
  'face-gas': (d) => {
    faceLower(d);
    plate(d, 3, 1, 10, 8, C.offWhite, C.steelDark);
    d.ellipse(6, 5, 1.6, 1.6, C.green);
    d.ellipse(10, 5, 1.6, 1.6, C.yellow);
    d.r(4, 2, 8, 1, C.steel);
  },
  'face-picture': (d) => {
    faceUpper(d);
    plate(d, 2, 4, 12, 9, '#cfe8f5', C.woodDeep);
    d.r(3, 9, 10, 3, C.greenLight);
    d.r(5, 8, 5, 2, C.green);
    d.ellipse(11, 7, 1.5, 1.5, C.yellow);
  },
  'face-arrow': (d) => {
    faceUpper(d);
    plate(d, 1, 4, 14, 9, C.teal, '#1d5653');
    d.r(3, 8, 8, 1, C.white);
    d.r(9, 6, 1, 5, C.white); d.r(10, 7, 1, 3, C.white); d.p(11, 8, C.white);
    d.r(3, 6, 4, 1, C.mint);
  },
  // ---- elevator: two steel doors in a frame, floor indicator above ----
  'elevator-upper-l': (d) => elevator(d, 'l', true),
  'elevator-upper-r': (d) => elevator(d, 'r', true),
  'elevator-lower-l': (d) => elevator(d, 'l', false),
  'elevator-lower-r': (d) => elevator(d, 'r', false),
  'elevator-call': (d) => {
    faceLower(d);
    plate(d, 5, 1, 6, 9, C.steel, C.steelDark);
    d.r(6, 2, 4, 1, C.steelLight);
    d.ellipse(8, 4, 1.3, 1.3, C.yellow); d.p(7, 3, '#fff3c4');
    d.ellipse(8, 7.5, 1.3, 1.3, '#8a7a4a');
  },
  'face-elevator-sign': (d) => {
    faceUpper(d);
    plate(d, 3, 4, 10, 9, C.blueDark, C.ink);
    // up and down arrows
    for (let i = 0; i < 3; i++) { d.r(5 - i, 6 + i, 1 + i * 2, 1, C.white); d.r(8 + i, 6 + i, 5 - i * 2, 1, C.white); }
  },
  'break-floor': (d) => {
    // warm kitchen tiles
    d.r(0, 0, 16, 16, '#e6d3b3');
    d.r(0, 0, 8, 8, '#ecdcc0'); d.r(8, 8, 8, 8, '#ecdcc0');
    for (const o of [0, 8]) {
      d.r(o, 0, 1, 16, '#f4e9d4', 0.8); d.r(0, o, 16, 1, '#f4e9d4', 0.8);
      d.r(o + 7, 0, 1, 16, '#cdb690'); d.r(0, o + 7, 16, 1, '#cdb690');
    }
  },
};

/** One half of the 2x2 elevator (side 'l' or 'r'; upper or lower wall row). */
function elevator(d, side, upper) {
  const L = side === 'l';
  // x positions mirrored for the right half; light still comes from the top-left
  const X = (x, w = 1) => (L ? x : 16 - x - w);
  if (upper) faceUpper(d); else faceLower(d);
  const top = upper ? 5 : 0;
  // frame
  d.r(X(2, 14), top, 14, 16 - top, C.steelDark);
  if (upper) { d.r(X(2, 14), 5, 14, 2, '#5d6773'); d.r(X(2, 14), 5, 14, 1, C.steel); }
  d.r(X(2), top, 1, 16 - top, L ? C.steel : '#5d6773');
  // floor indicator over the doors
  if (upper) {
    d.r(X(11, 5), 1, 5, 3, C.screen);
    if (L) { d.p(14, 2, '#ffb347'); d.p(13, 2, '#ffb347', 0.5); } else { d.p(1, 2, '#ffb347', 0.5); }
  }
  // door panel
  const py = upper ? 7 : 0;
  const ph = upper ? 9 : 13;
  d.r(X(4, 12), py, 12, ph, L ? '#c3cbd3' : '#b3bcc5');
  d.r(X(5), py, 1, ph, C.steelLight, 0.8);
  d.r(X(9), py, 1, ph, '#ffffff', 0.25);
  d.r(X(15), py, 1, ph, C.steelDark); // seam where the doors meet
  if (upper) d.r(X(4, 12), 7, 12, 1, '#000000', 0.15);
  if (!upper) {
    d.r(X(2, 14), 13, 14, 3, C.steel); d.r(X(2, 14), 13, 14, 1, C.steelLight); // threshold
  }
}

const props = {
  'bed-head': (d) => {
    d.r(1, 0, 14, 3, C.steelDark); // headboard
    d.r(1, 0, 14, 1, C.steel);
    d.r(2, 3, 12, 13, C.white); // mattress
    d.r(13, 3, 1, 13, C.offWhite);
    d.r(4, 3, 8, 5, '#ffffff'); // pillow
    d.r(4, 7, 8, 1, '#d5dbe2');
    // side rails
    d.r(0, 6, 2, 10, C.steel); d.r(0, 6, 1, 10, C.steelLight); d.r(1, 15, 1, 1, C.steelDark);
    d.r(14, 6, 2, 10, C.steel); d.r(15, 6, 1, 10, C.steelDark);
  },
  'bed-foot': (d) => {
    d.shadow(9, 15, 8, 1.2);
    d.r(2, 0, 12, 12, C.white);
    d.r(2, 0, 12, 11, '#6fa8dc'); // blanket
    d.r(2, 0, 12, 1, '#8dbde6');
    d.r(13, 0, 1, 11, '#4f86b8');
    d.r(2, 10, 12, 1, '#4f86b8');
    d.r(1, 11, 14, 3, C.steelDark); // footboard
    d.r(1, 11, 14, 1, C.steel);
    d.r(6, 12, 4, 1, C.steelLight); // chart holder
    d.r(0, 0, 2, 7, C.steel); d.r(0, 0, 1, 7, C.steelLight);
    d.r(14, 0, 2, 7, C.steel); d.r(15, 0, 1, 7, C.steelDark);
    d.r(2, 14, 2, 2, C.ink); d.r(12, 14, 2, 2, C.ink);
  },
  'iv-pole': (d) => {
    d.shadow(9, 14.5, 4.5, 1.2);
    d.r(8, 1, 1, 13, C.steel); d.r(8, 1, 1, 13, C.steelLight, 0.4);
    d.r(5, 1, 7, 1, C.steelDark);
    d.r(5, 2, 4, 6, '#e8f4fb'); d.box(5, 2, 4, 6, '#8fb5c9');
    d.r(6, 4, 2, 3, '#cfe8f5');
    d.p(7, 8, '#8fb5c9'); d.p(7, 9, '#8fb5c9'); d.p(6, 10, '#8fb5c9');
    d.r(10, 8, 3, 3, C.screen); d.p(11, 9, C.screenGlow); // pump
    d.r(5, 13, 7, 1, C.steelDark);
    d.p(5, 14, C.ink); d.p(11, 14, C.ink); d.p(8, 14, C.ink);
  },
  curtain: (d) => {
    d.shadow(9, 15, 6, 1);
    d.r(1, 0, 14, 1, C.steelDark);
    d.r(3, 1, 10, 13, C.mint);
    for (const x of [4, 7, 10]) { d.r(x, 1, 1, 13, '#6fb0aa'); d.r(x + 1, 1, 1, 13, '#a8d6d2'); }
    d.r(3, 13, 10, 1, '#5d9e98');
    d.r(4, 14, 1, 1, '#5d9e98'); d.r(9, 14, 1, 1, '#5d9e98');
  },
  sink: (d) => {
    d.shadow(9, 15, 7, 1);
    d.r(1, 6, 14, 9, '#d9dee3'); d.box(1, 6, 14, 9, C.steelDark);
    d.r(7, 8, 1, 6, C.steelDark); d.p(5, 10, C.steelDark); d.p(10, 10, C.steelDark);
    d.r(1, 4, 14, 3, C.white); d.r(1, 4, 14, 1, '#ffffff');
    d.r(4, 4, 8, 2, '#aebbc6'); d.r(4, 4, 8, 1, '#8e9aa6');
    d.r(7, 1, 2, 3, C.steelDark); d.r(7, 1, 3, 1, C.steel);
    d.r(12, 1, 2, 3, C.tealLight); d.p(12, 0, C.steelDark); // soap
  },
  'visitor-chair': (d) => {
    d.shadow(9, 14.5, 6, 1.5);
    d.r(3, 2, 10, 6, C.blueDark); d.r(4, 3, 8, 4, C.blue);
    d.r(3, 8, 10, 3, C.blue); d.r(3, 10, 10, 1, C.blueDark);
    d.r(2, 6, 2, 5, C.woodDark); d.r(12, 6, 2, 5, C.woodDark); // arms
    d.r(2, 6, 2, 1, C.woodLight); d.r(12, 6, 2, 1, C.woodLight);
    d.r(3, 11, 1, 3, C.woodDeep); d.r(12, 11, 1, 3, C.woodDeep);
  },
  'bedside-table': (d) => {
    d.shadow(9, 14.5, 6, 1.4);
    d.r(3, 5, 10, 9, C.woodLight); d.box(3, 5, 10, 9, C.woodDark);
    d.r(3, 5, 10, 2, '#dcc09a');
    d.r(4, 9, 8, 1, C.woodDark); d.r(7, 11, 2, 1, C.steelDark);
    d.r(5, 2, 3, 4, '#ffffff'); d.r(5, 3, 3, 2, '#9fd3f0'); // cup of water
    d.r(9, 3, 3, 2, '#e9c46a'); // tissue box
  },
  'desk-monitor': (d) => {
    deskTop(d);
    d.r(3, 0, 10, 7, C.screen);
    d.r(4, 1, 8, 5, C.screenGlow);
    d.r(5, 2, 5, 1, '#a6ecd9'); d.r(5, 4, 3, 1, '#2d8f74');
    d.r(7, 7, 2, 1, C.screen);
    d.r(4, 9, 8, 2, C.offWhite); d.r(4, 9, 8, 1, '#ffffff'); // keyboard
    d.r(13, 9, 2, 2, C.offWhite); // mouse
  },
  'desk-papers': (d) => {
    deskTop(d);
    d.r(2, 6, 5, 6, '#ffffff'); d.r(3, 5, 5, 6, C.offWhite); d.r(4, 7, 3, 1, C.steelDark); d.r(4, 9, 2, 1, C.steelDark);
    d.r(10, 5, 3, 3, C.red); d.r(10, 5, 3, 1, '#e87878'); d.p(13, 6, C.red); // mug
    d.r(9, 9, 5, 2, C.ink); d.r(10, 9, 3, 1, '#4a5466'); // phone
  },
  'office-chair': (d) => chairBack(d, '#3d5068', '#26344a'),
  printer: (d) => {
    d.shadow(9, 15, 7, 1.2);
    d.r(2, 8, 12, 7, C.steelDark); d.box(2, 8, 12, 7, '#5d6773');
    d.r(3, 11, 10, 1, '#5d6773');
    d.r(1, 3, 14, 6, C.offWhite); d.box(1, 3, 14, 6, C.steelDark);
    d.r(3, 6, 8, 1, C.ink); d.r(4, 1, 8, 3, '#ffffff'); d.box(4, 1, 8, 3, C.steel);
    d.p(12, 5, '#44d17a');
  },
  coffee: (d) => {
    d.shadow(9, 15, 8, 1.2);
    d.r(0, 7, 16, 8, C.woodDark); d.r(0, 6, 16, 2, C.woodLight); d.r(0, 14, 16, 1, C.woodDeep);
    d.r(7, 9, 1, 5, C.woodDeep); d.p(5, 11, C.steel); d.p(9, 11, C.steel);
    d.r(2, 0, 6, 7, C.ink); d.r(3, 1, 4, 2, '#4a5466'); d.p(6, 1, C.red);
    d.r(3, 4, 3, 3, '#5a3a22'); d.r(3, 4, 3, 1, C.steelLight, 0.6); // carafe
    d.r(10, 3, 2, 3, C.red); d.r(13, 3, 2, 3, C.blue); d.r(11, 2, 3, 1, '#6b4a2f', 0.6);
  },
  'shelf-lower': (d) => shelf(d, false),
  'shelf-upper': (d) => shelf(d, true),
  'crash-cart': (d) => {
    cartBody(d, C.red, C.redDark, '#f0a0a0');
    d.r(4, 0, 8, 4, '#4a5466'); d.r(5, 1, 4, 2, C.screenGlow); d.p(10, 1, C.yellow); // defibrillator
  },
  'med-cart': (d) => {
    cartBody(d, C.blue, C.blueDark, C.skyLight);
    d.r(5, 1, 6, 2, C.offWhite); d.r(6, 0, 2, 1, C.white);
  },
  wheelchair: (d) => {
    d.shadow(8.5, 14.5, 7, 1.5);
    d.r(4, 1, 8, 6, '#2d3e50'); d.r(5, 2, 6, 4, '#3d5068'); // backrest
    d.r(3, 0, 1, 7, C.steelDark); d.r(12, 0, 1, 7, C.steelDark);
    d.r(4, 7, 8, 3, '#2d3e50');
    for (const x of [1, 12]) { d.r(x, 5, 3, 9, C.ink); d.r(x + 1, 6, 1, 7, C.steel); }
    d.r(5, 11, 2, 3, C.steelDark); d.r(9, 11, 2, 3, C.steelDark);
    d.r(4, 13, 3, 1, C.ink); d.r(9, 13, 3, 1, C.ink);
  },
  plant: (d) => {
    d.shadow(9, 14.5, 5.5, 1.5);
    d.r(5, 10, 6, 5, '#c06a42'); d.r(4, 9, 8, 2, '#d98a5f'); d.r(10, 10, 1, 5, '#9a4f2e');
    d.ellipse(8, 5, 6, 5, C.green);
    d.ellipse(5, 4, 3, 3, C.greenLight);
    d.ellipse(10.5, 6, 3, 2.5, '#2f7040');
    d.ellipse(9, 2.5, 2.5, 2, C.greenLight);
    d.p(4, 3, '#8fd49a'); d.p(9, 1, '#8fd49a');
  },
  'waiting-chairs': (d) => {
    d.shadow(8.5, 14.5, 8, 1.4);
    d.r(0, 12, 16, 1, C.steelDark);
    for (const x of [0, 8]) {
      d.r(x + 1, 3, 6, 5, '#1f6f6b'); d.r(x + 2, 4, 4, 3, C.teal);
      d.r(x + 1, 8, 6, 3, C.teal); d.r(x + 1, 10, 6, 1, '#1f6f6b');
    }
    d.r(1, 11, 1, 3, C.steelDark); d.r(14, 11, 1, 3, C.steelDark);
  },
  'linen-cart': (d) => {
    d.shadow(9, 14.5, 7, 1.5);
    d.r(2, 2, 12, 11, C.blue); d.box(2, 2, 12, 11, C.blueDark);
    d.r(3, 3, 10, 2, '#6f9cc8');
    d.r(1, 1, 14, 2, C.steel);
    d.r(2, 13, 1, 1, C.steelDark); d.r(13, 13, 1, 1, C.steelDark);
    d.r(2, 14, 2, 2, C.ink); d.r(12, 14, 2, 2, C.ink);
  },
  'supply-lower': (d) => supplyRack(d, false),
  'supply-upper': (d) => supplyRack(d, true),
  counter: (d) => {
    d.shadow(8, 15, 9, 1.2);
    d.r(0, 0, 16, 7, C.woodLight); d.r(0, 0, 16, 1, '#dcc09a'); d.r(0, 6, 16, 1, C.woodDark);
    d.r(0, 7, 16, 8, C.wood);
    d.r(0, 9, 16, 2, C.teal); d.r(0, 9, 16, 1, C.tealLight);
    d.r(0, 14, 16, 1, C.woodDeep);
    d.r(3, 2, 4, 3, '#ffffff'); d.r(4, 3, 2, 1, C.steel); // paperwork
  },
  'counter-computer': (d) => {
    d.shadow(8, 15, 9, 1.2);
    d.r(0, 0, 16, 7, C.woodLight); d.r(0, 0, 16, 1, '#dcc09a'); d.r(0, 6, 16, 1, C.woodDark);
    d.r(0, 7, 16, 8, C.wood);
    d.r(0, 9, 16, 2, C.teal); d.r(0, 9, 16, 1, C.tealLight);
    d.r(0, 14, 16, 1, C.woodDeep);
    d.r(4, 0, 8, 5, '#3a4350'); d.r(5, 1, 6, 3, '#4a5466'); d.r(7, 5, 2, 1, '#3a4350'); // back of a monitor
  },
  'counter-side': (d) => {
    d.r(3, 0, 10, 16, C.woodLight); d.r(3, 0, 1, 16, '#dcc09a'); d.r(12, 0, 1, 16, C.woodDark);
    d.r(13, 0, 2, 16, C.wood); d.r(13, 0, 1, 16, C.teal);
    d.r(14, 0, 1, 16, '#000000', 0.15);
  },
  bins: (d) => {
    d.shadow(8.5, 14.5, 7, 1.4);
    d.r(1, 6, 6, 8, '#6b7682'); d.r(1, 5, 6, 2, '#8e9aa6');
    d.r(9, 6, 6, 8, C.red); d.r(9, 5, 6, 2, '#e87878');
    d.ellipse(12, 10, 1.6, 1.6, C.yellow); d.p(12, 10, C.red);
  },
  'wet-floor': (d) => {
    d.shadow(8.5, 14.5, 4.5, 1.2);
    for (let y = 0; y < 12; y++) {
      const half = Math.floor(y / 3) + 1;
      d.r(8 - half, 2 + y, half * 2, 1, C.yellow);
    }
    d.r(7, 6, 2, 1, C.ink); d.r(7, 7, 1, 3, C.ink); d.p(8, 10, C.ink); d.p(6, 9, C.ink); // tiny slipping figure
    d.r(4, 13, 8, 1, '#b8952f');
  },
  wow: (d) => {
    d.shadow(8.5, 14.5, 5, 1.3);
    d.r(7, 6, 2, 7, C.steelDark);
    d.r(4, 13, 8, 1, C.steelDark); d.p(4, 14, C.ink); d.p(11, 14, C.ink); d.p(8, 14, C.ink);
    d.r(3, 5, 10, 2, C.offWhite); // tray
    d.r(4, 0, 8, 6, C.screen); d.r(5, 1, 6, 4, C.screenGlow); d.r(6, 2, 3, 1, '#a6ecd9');
    d.r(10, 7, 2, 3, C.steel); // scanner
  },
  // ---- break room ----
  'vending-upper': (d) => {
    d.r(1, 1, 14, 15, '#2f5f8a'); d.r(1, 1, 14, 1, '#4a7fb0'); d.r(14, 1, 1, 15, '#21476a');
    d.r(3, 3, 8, 12, '#d3eef9'); // glass front
    const can = [C.red, C.yellow, C.greenLight, C.blue, '#f08a4b'];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) d.r(4 + c * 2, 4 + r * 4, 1, 3, can[(r + c) % 5]);
    d.r(12, 4, 2, 3, C.screen); d.p(12, 5, C.screenGlow);
    d.r(12, 8, 2, 4, '#8e9aa6');
  },
  'vending-lower': (d) => {
    d.shadow(9, 15, 7.5, 1.2);
    d.r(1, 0, 14, 14, '#2f5f8a'); d.r(14, 0, 1, 14, '#21476a');
    d.r(3, 0, 8, 4, '#d3eef9'); d.r(3, 4, 8, 1, '#8e9aa6');
    d.r(3, 7, 8, 4, C.ink); d.r(4, 8, 6, 2, '#3a4350'); // pick-up slot
    d.r(1, 13, 14, 1, '#21476a');
  },
  'fridge-upper': (d) => {
    d.r(2, 1, 12, 15, C.white); d.r(2, 1, 12, 1, '#ffffff'); d.r(13, 1, 1, 15, C.offWhite);
    d.box(2, 1, 12, 15, C.steel);
    d.r(2, 9, 12, 1, C.steel); // freezer line
    d.r(11, 4, 1, 4, C.steelDark); d.r(11, 11, 1, 5, C.steelDark);
    d.r(4, 11, 3, 2, C.yellow); d.r(5, 13, 2, 2, C.red, 0.8); // notes on the door
  },
  'fridge-lower': (d) => {
    d.shadow(9, 15, 7, 1.2);
    d.r(2, 0, 12, 14, C.white); d.r(13, 0, 1, 14, C.offWhite);
    d.r(2, 0, 1, 14, C.steel); d.r(13, 0, 1, 14, C.steel); d.r(2, 13, 12, 1, C.steel);
    d.r(11, 0, 1, 5, C.steelDark);
    d.r(3, 14, 10, 1, C.steelDark);
  },
  'kitchen-counter': (d) => {
    d.shadow(8, 15, 9, 1.2);
    d.r(0, 2, 16, 5, '#e3e8ed'); d.r(0, 2, 16, 1, '#ffffff'); d.r(0, 6, 16, 1, '#b8c0c9');
    d.r(0, 7, 16, 8, C.woodLight); d.r(0, 14, 16, 1, C.woodDark);
    d.r(7, 7, 1, 7, C.woodDark); d.p(5, 10, C.steelDark); d.p(10, 10, C.steelDark);
  },
  'kitchen-sink': (d) => {
    props['kitchen-counter'](d);
    d.r(3, 3, 10, 3, '#aebbc6'); d.r(3, 3, 10, 1, '#8e9aa6');
    d.r(7, 0, 2, 3, C.steelDark); d.r(7, 0, 3, 1, C.steel);
  },
  microwave: (d) => {
    props['kitchen-counter'](d);
    d.r(2, 0, 11, 6, C.ink); d.r(2, 0, 11, 1, '#4a5466');
    d.r(3, 1, 6, 4, '#3a4350'); d.r(4, 2, 2, 1, '#6b7682');
    d.r(10, 1, 2, 1, C.screenGlow); d.r(10, 3, 2, 1, C.steel);
  },
  'break-table': (d) => {
    d.shadow(9, 14, 7, 1.8);
    d.r(7, 9, 2, 4, C.steelDark); d.r(5, 13, 6, 1, C.steelDark);
    d.ellipse(8, 6, 7, 4.5, C.woodLight);
    d.ellipse(8, 5.5, 6.5, 3.8, '#dcc09a');
    d.r(4, 4, 2, 2, '#ffffff'); d.p(4, 4, C.red); // cup
    d.r(9, 5, 4, 2, '#ffffff'); d.r(10, 5, 2, 1, C.yellow); // plate with a sandwich
  },
  'break-chair': (d) => {
    d.shadow(9, 14.5, 5, 1.4);
    d.r(4, 2, 8, 6, C.redDark); d.r(5, 3, 6, 4, C.red);
    d.r(4, 8, 8, 3, C.red); d.r(4, 10, 8, 1, C.redDark);
    d.r(4, 11, 1, 3, C.steelDark); d.r(11, 11, 1, 3, C.steelDark);
  },
  'couch-l': (d) => couch(d, true),
  'couch-r': (d) => couch(d, false),
  'water-cooler': (d) => {
    d.shadow(9, 15, 5, 1.2);
    d.ellipse(8, 3.5, 3.5, 3.5, '#9fd3f0'); d.r(5, 3, 7, 3, '#7cc4ef'); d.p(6, 2, '#ffffff');
    d.r(4, 6, 8, 9, C.white); d.box(4, 6, 8, 9, C.steel); d.r(11, 6, 1, 9, C.offWhite);
    d.r(6, 8, 1, 2, C.blue); d.r(9, 8, 1, 2, C.red);
  },
};

/** Two-tile sofa seen from the front (left or right half). */
function couch(d, left) {
  const X = (x, w = 1) => (left ? x : 16 - x - w);
  d.shadow(left ? 10 : 6, 14.5, 8, 1.5);
  d.r(X(1, 15), 2, 15, 6, '#4f6d7a'); d.r(X(2, 14), 3, 14, 4, '#5f8291'); // backrest
  d.r(X(1, 15), 8, 15, 4, '#5f8291'); d.r(X(1, 15), 11, 15, 1, '#3f5863'); // seat
  d.r(X(0, 3), 5, 3, 8, '#3f5863'); d.r(X(0, 3), 5, 3, 1, '#6f93a2'); // arm
  d.r(X(2), 12, 1, 2, C.woodDeep);
}

// ---------------------------------------------------------------------------------------------
// Full-resolution drawings (scripts/art/hospital-hd.mjs) replace the old 16px ones with the same name.
const art = {
  'hospital-structure': { ...structure, ...structureHD, ...structureHD2 },
  'hospital-props': { ...props, ...propsHD, ...propsHD2 },
};
for (const { name, tiles } of SHEETS) writeSheet(name, tiles, art[name]);
