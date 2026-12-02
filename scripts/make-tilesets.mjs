// Draws the placeholder hospital tilesets and saves them as PNGs (no external packages or assets).
// Run:  node scripts/make-tilesets.mjs
// Output: public/assets/tiles/hospital-structure.png  (floors, walls, doors, light/shadow overlays)
//         public/assets/tiles/hospital-props.png      (furniture and equipment, transparent background)
//
// Original placeholder pixel art in a 16px top-down style, seen slightly from the front ("3/4 view"):
// walls have a dark top ("cap") and a lit front ("face"); light comes from the top-left, so objects
// cast soft shadows down and to the right. The tile order comes from scripts/tile-catalog.mjs.
// When the designer's art is ready (M6), drawn PNGs with the same tile order replace these.

import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { COLUMNS, SHEETS, TILE as T } from './tile-catalog.mjs';

const OUT_DIR = 'public/assets/tiles';

// ---------------------------------------------------------------------------------------------
// Pixel canvas with alpha blending
// ---------------------------------------------------------------------------------------------
function makeSheet(count) {
  const rows = Math.ceil(count / COLUMNS);
  const W = COLUMNS * T;
  const H = rows * T;
  const px = new Float32Array(W * H * 4); // r,g,b in 0..255, a in 0..1
  const blend = (x, y, rgb, a) => {
    if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
    const i = (y * W + x) * 4;
    const da = px[i + 3];
    const oa = a + da * (1 - a);
    for (let k = 0; k < 3; k++) px[i + k] = (rgb[k] * a + px[i + k] * da * (1 - a)) / (oa || 1);
    px[i + 3] = oa;
  };
  return { W, H, px, blend };
}

const rgbCache = new Map();
function rgb(hex) {
  if (!rgbCache.has(hex)) {
    const n = parseInt(hex.slice(1), 16);
    rgbCache.set(hex, [(n >> 16) & 255, (n >> 8) & 255, n & 255]);
  }
  return rgbCache.get(hex);
}

/** Drawing tools in tile-local coordinates (0..15). */
function painter(sheet, n) {
  const ox = (n % COLUMNS) * T;
  const oy = Math.floor(n / COLUMNS) * T;
  const inTile = (x, y) => x >= 0 && y >= 0 && x < T && y < T;
  const d = {
    p(x, y, c, a = 1) {
      if (inTile(x, y)) sheet.blend(ox + x, oy + y, rgb(c), a);
    },
    r(x, y, w, h, c, a = 1) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d.p(x + i, y + j, c, a);
    },
    /** 1px outline of a rectangle */
    box(x, y, w, h, c, a = 1) {
      d.r(x, y, w, 1, c, a); d.r(x, y + h - 1, w, 1, c, a);
      d.r(x, y, 1, h, c, a); d.r(x + w - 1, y, 1, h, c, a);
    },
    ellipse(cx, cy, rx, ry, c, a = 1) {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
          const dx = (x + 0.5 - cx) / rx;
          const dy = (y + 0.5 - cy) / ry;
          if (dx * dx + dy * dy <= 1) d.p(x, y, c, a);
        }
    },
    /** soft drop shadow on the floor, slightly right of centre (light from top-left) */
    shadow(cx = 8.5, cy = 14, rx = 6.5, ry = 2) {
      d.ellipse(cx, cy, rx, ry, '#000000', 0.18);
      d.ellipse(cx, cy, rx - 1.5, ry - 0.6, '#000000', 0.12);
    },
  };
  return d;
}

// Deterministic "random" so the PNG is identical every run.
function rand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---------------------------------------------------------------------------------------------
// Palette
// ---------------------------------------------------------------------------------------------
const C = {
  ink: '#1f2633',
  capTop: '#4a5568', cap: '#3b4455', capDark: '#2a313d',
  wall: '#ece6d8', wallShade: '#d7cfbd', wallLight: '#f6f2e8',
  base: '#7f735f', baseTop: '#9a8d76', baseDark: '#5d5444',
  hall: '#d3dbe2', hallLine: '#bcc6cf', hallHi: '#e3e9ee',
  wood: '#b08a62', woodLight: '#c9a77c', woodDark: '#8a6d4f', woodDeep: '#6b5440',
  steel: '#b8c0c9', steelDark: '#7d8794', steelLight: '#dde2e7',
  white: '#f5f7f9', offWhite: '#e3e8ed',
  teal: '#2f7f7a', tealLight: '#5fb3ad', mint: '#8fc7c2',
  blue: '#4a7fb0', blueDark: '#2f5f8a', sky: '#a8d8f0', skyLight: '#d3eef9',
  red: '#d94b4b', redDark: '#a83a3a', yellow: '#e9c46a', green: '#3f8f4f', greenLight: '#62b06f',
  screen: '#20252e', screenGlow: '#4fc3a1',
};

// ---------------------------------------------------------------------------------------------
// Shared pieces
// ---------------------------------------------------------------------------------------------
function hallBase(d) {
  d.r(0, 0, 16, 16, C.hall);
  d.r(8, 0, 8, 8, '#cdd6de'); d.r(0, 8, 8, 8, '#cdd6de'); // subtle checker
  // 8px linoleum squares: light top-left edge, darker bottom-right grout
  for (const o of [0, 8]) {
    d.r(o, 0, 1, 16, C.hallHi, 0.7); d.r(0, o, 16, 1, C.hallHi, 0.7);
    d.r(o + 7, 0, 1, 16, C.hallLine); d.r(0, o + 7, 16, 1, C.hallLine);
  }
}

function faceUpper(d) {
  d.r(0, 0, 16, 16, C.wall);
  d.r(0, 0, 16, 2, C.wallShade); // shadow under the cap
  d.r(0, 2, 16, 1, C.wallShade, 0.5);
  const rnd = rand(7);
  for (let i = 0; i < 6; i++) d.p(Math.floor(rnd() * 16), 3 + Math.floor(rnd() * 12), C.wallShade, 0.6);
}

function faceLower(d) {
  d.r(0, 0, 16, 16, C.wall);
  const rnd = rand(11);
  for (let i = 0; i < 5; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 10), C.wallShade, 0.6);
  d.r(0, 11, 16, 1, C.baseTop);
  d.r(0, 12, 16, 3, C.base);
  d.r(0, 15, 16, 1, C.baseDark);
}

function plate(d, x, y, w, h, fill, edge) {
  d.r(x + 1, y + 1, w, h, '#000000', 0.18); // shadow on the wall
  d.r(x, y, w, h, fill);
  d.box(x, y, w, h, edge);
}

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
};

// ---------------------------------------------------------------------------------------------
// Prop tiles (transparent background, drop shadows included)
// ---------------------------------------------------------------------------------------------
function cartBody(d, body, dark, light) {
  d.shadow(9, 14.5, 7, 1.8);
  d.r(2, 4, 12, 10, body);
  d.box(2, 4, 12, 10, dark);
  d.r(2, 3, 12, 2, C.steelDark); d.r(2, 3, 12, 1, C.steel); // top
  for (const y of [7, 10]) { d.r(3, y, 10, 1, dark); d.r(7, y - 2, 2, 1, light); }
  d.r(7, 11, 2, 1, light);
  d.r(3, 14, 2, 2, C.ink); d.r(11, 14, 2, 2, C.ink); // wheels
}

function deskTop(d) {
  d.shadow(9, 15, 8, 1.4);
  d.r(0, 5, 16, 8, C.woodLight);
  d.r(0, 5, 16, 1, '#dcc09a');
  d.r(0, 12, 16, 3, C.wood); // front edge
  d.r(0, 14, 16, 1, C.woodDark);
}

function shelf(d, top) {
  d.r(1, 0, 14, 16, C.woodDeep);
  if (top) d.r(1, 0, 14, 2, C.woodDark);
  const colors = [C.red, C.blue, C.yellow, C.green, '#7a4fa0', C.white, C.teal];
  for (const y of top ? [3, 10] : [2, 9]) {
    for (let x = 2; x < 14; x += 2) d.r(x, y, 2, 6, colors[(x + y) % colors.length]);
    d.r(2, y, 12, 1, '#000000', 0.2);
    d.r(1, y + 6, 14, 1, C.woodDark);
  }
  if (!top) d.r(1, 15, 14, 1, C.ink);
}

function supplyRack(d, top) {
  d.r(1, 0, 1, 16, C.steelDark); d.r(14, 0, 1, 16, C.steelDark);
  const box = [C.yellow, C.white, C.mint, '#d9a3a3', C.sky];
  for (const y of top ? [4, 11] : [3, 10]) {
    d.r(2, y, 12, 1, C.steel);
    d.r(3, y - 3, 4, 3, box[y % 5]); d.r(8, y - 3, 5, 3, box[(y + 2) % 5]);
    d.r(3, y - 3, 4, 1, '#ffffff', 0.4); d.r(8, y - 3, 5, 1, '#ffffff', 0.4);
  }
  if (!top) d.r(1, 15, 14, 1, C.ink);
}

function chairBack(d, body, dark) {
  d.shadow(8.5, 14.5, 5, 1.5);
  d.r(5, 12, 6, 1, C.ink); d.r(4, 13, 2, 1, C.ink); d.r(10, 13, 2, 1, C.ink); // star base
  d.r(7, 10, 2, 3, C.steelDark);
  d.r(3, 8, 10, 3, dark); // seat
  d.r(4, 1, 8, 8, body); // backrest
  d.box(4, 1, 8, 8, dark);
  d.r(5, 2, 2, 5, '#ffffff', 0.15);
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
};

// ---------------------------------------------------------------------------------------------
// PNG writer
// ---------------------------------------------------------------------------------------------
const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePng({ W, H, px }) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc((W * 4 + 1) * H);
  for (let y = 0; y < H; y++) {
    const row = y * (W * 4 + 1);
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const o = row + 1 + x * 4;
      raw[o] = Math.round(px[i]); raw[o + 1] = Math.round(px[i + 1]); raw[o + 2] = Math.round(px[i + 2]);
      raw[o + 3] = Math.round(px[i + 3] * 255);
    }
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** Enlarged copy for checking the art by eye (set PREVIEW_DIR to a folder to get one). */
function scale(sheet, k) {
  const W = sheet.W * k, H = sheet.H * k;
  const px = new Float32Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const s = (Math.floor(y / k) * sheet.W + Math.floor(x / k)) * 4;
    const t = (y * W + x) * 4;
    // dark checkerboard behind transparent pixels so they are visible in the preview
    const bg = ((Math.floor(x / 8) + Math.floor(y / 8)) % 2) ? 70 : 90;
    const a = sheet.px[s + 3];
    for (let c = 0; c < 3; c++) px[t + c] = sheet.px[s + c] * a + bg * (1 - a);
    px[t + 3] = 1;
  }
  return { W, H, px };
}

// ---------------------------------------------------------------------------------------------
mkdirSync(OUT_DIR, { recursive: true });
const art = { 'hospital-structure': structure, 'hospital-props': props };
for (const { name, tiles } of SHEETS) {
  const sheet = makeSheet(tiles.length);
  tiles.forEach(([tileName], n) => {
    const draw = art[name][tileName];
    if (!draw) throw new Error(`No drawing for tile "${tileName}" in ${name}`);
    draw(painter(sheet, n));
  });
  writeFileSync(`${OUT_DIR}/${name}.png`, encodePng(sheet));
  if (process.env.PREVIEW_DIR) writeFileSync(`${process.env.PREVIEW_DIR}/${name}-x4.png`, encodePng(scale(sheet, 4)));
  console.log(`Wrote ${OUT_DIR}/${name}.png (${sheet.W}x${sheet.H}, ${tiles.length} tiles)`);
}
