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
import { C, hd, rand } from '../lib/pixels.mjs';
import { ball, line, panel, softShadow, speckle, tone, vgrad } from '../lib/hd.mjs';
import { faceLowerHD, faceUpperHD } from '../art/hospital-hd.mjs';
import { picture, pictureArtHD, pictureTiles } from '../lib/pictures.mjs';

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
const S = { steel: '#b8c0c9', steelDark: '#7d8794', steelLight: '#e1e6eb', steelDeep: '#525c69', ink: '#1f2633' };
const CASE = '#ece7e9'; // light equipment casing
const CASE_DARK = '#c9c1c5';
const SCREEN = '#20252e';
const GLOW = '#4fc3a1'; // teal screen trace
const FHR = '#f08fb0'; // pink heart-rate trace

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
function withBox(Pt) {
  return {
    ...Pt,
    box: (x, y, w, h, c, a) => { Pt.r(x, y, w, 1, c, a); Pt.r(x, y + h - 1, w, 1, c, a); Pt.r(x, y, 1, h, c, a); Pt.r(x + w - 1, y, 1, h, c, a); },
  };
}

/** Tiny 3x5 digits for screens and labels. */
const DIGITS = {
  1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '011', '001', '111'], 4: ['101', '101', '111', '001', '001'],
};
function digit(d, x, y, n, c) {
  DIGITS[n].forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') d.p(x + i, y + j, c); }));
}

/** A small black caster. */
function wheel(d, x, y) {
  d.r(x, y, 4, 3, S.ink);
  d.r(x + 1, y, 2, 1, '#5b6470');
}

/** Speckled vinyl in square tiles of the given size: lit top-left edge, darker grout bottom-right. */
function tiles(d, base, light, dark, seed, size = 32) {
  d.r(0, 0, 32, 32, base);
  speckle(d, 0, 0, 32, 32, [light], 22, seed, 0.85);
  speckle(d, 0, 0, 32, 32, [dark], 22, seed + 5, 0.85);
  for (let o = 0; o < 32; o += size) {
    d.r(o, 0, 1, 32, light, 0.7); d.r(0, o, 32, 1, light, 0.7);
    d.r(o + size - 1, 0, 1, 32, dark, 0.8); d.r(0, o + size - 1, 32, 1, dark, 0.8);
  }
}

/** Lower wall face with a rose wainscot (OB/GYN's wall colour), rows 10-21 above the baseboard. */
function obLower(d) {
  faceLowerHD(d);
  d.r(0, 10, 32, 12, '#e8b9c8');
  speckle(d, 0, 13, 32, 8, ['#e0aebf', '#f0c9d5'], 16, 45, 0.8);
  d.r(0, 10, 32, 2, '#f0cdd8'); // chair-rail cap
  d.r(0, 10, 32, 1, R.blush);
  d.r(0, 12, 32, 1, '#dca6b8'); // shadow under the cap
  d.r(0, 20, 32, 2, '#d39aae');
  d.r(0, 21, 32, 1, '#000000', 0.08);
}

/** Wooden handrail on brackets (same height as the shared hallway rail). */
function woodRail(d) {
  d.r(0, 9, 32, 2, '#000000', 0.1);
  for (const x of [5, 25]) {
    d.r(x, 9, 2, 4, C.woodDeep);
    d.r(x - 1, 12, 4, 1, C.woodDark);
  }
  d.r(0, 5, 32, 4, C.wood);
  d.r(0, 5, 32, 1, C.woodDark);
  d.r(0, 6, 32, 1, C.woodLight);
  d.r(0, 8, 32, 1, C.woodDark);
  for (let x = 2; x < 32; x += 9) d.r(x, 7, 4, 1, tone(C.wood, -0.08), 0.8); // grain
}

/** Small rolling stand: pole from row `top` down to a five-wheel base. */
function stand(d, top) {
  softShadow(d, 17, 29, 9, 2);
  for (const [x, y] of [[9, 28], [23, 28], [12, 29], [20, 29]]) line(d, 16, 26, x, y, S.steelDeep);
  for (const [x, y] of [[8, 28], [23, 28], [11, 29], [20, 29]]) d.r(x, y, 2, 2, S.ink);
  d.r(15, top, 2, 27 - top, S.steelDark);
  d.r(15, top, 1, 27 - top, S.steelLight);
}

/** A heart-rate trace with a little beat-to-beat wiggle and one bump up (an acceleration). */
function fhrTrace(d, x0, x1, y, c, seed) {
  const rnd = rand(seed);
  for (let x = x0; x < x1; x++) {
    const t = x - x0;
    const acc = t > 10 && t < 16 ? -2 : t === 10 || t === 16 ? -1 : 0;
    d.p(x, y + acc + (rnd() < 0.3 ? -1 : 0), c);
  }
}
/** A contraction trace: flat with smooth humps. */
function tocoTrace(d, x0, x1, y, c, phase) {
  for (let x = x0; x < x1; x++) {
    const t = (x - x0 + phase) % 22;
    d.p(x, y - (t > 4 && t < 14 ? Math.round(2.4 * Math.sin(((t - 4) / 10) * Math.PI)) : 0), c);
  }
}

/** Central fetal monitoring board, 96 px wide over 3 tiles: four labor rooms' strips. */
function fhrScene(Q) {
  Q.r(5, 5, 88, 23, '#0b0f1e', 0.16);
  panel(Q, 4, 4, 88, 23, '#4a5260', { outline: '#1c2029', light: '#6b7482' });
  Q.r(6, 6, 84, 19, '#1c2029');
  for (const [px, py, n] of [[6, 6, 1], [49, 6, 2], [6, 16, 3], [49, 16, 4]]) {
    Q.r(px, py, 41, 9, '#222833');
    for (let x = px + 8; x < px + 41; x += 4) Q.r(x, py, 1, 9, '#2a303c'); // strip-paper grid
    Q.r(px, py + 4, 41, 1, '#2a303c');
    Q.r(px + 1, py + 1, 5, 7, R.dark);
    digit(Q, px + 2, py + 2, n, '#ffe6ee');
    fhrTrace(Q, px + 8, px + 40, py + 3, FHR, 60 + n * 7);
    tocoTrace(Q, px + 8, px + 40, py + 8, GLOW, n * 6);
  }
  Q.r(47, 6, 2, 19, '#4a5260'); // divider
  Q.r(6, 15, 84, 1, '#4a5260');
  for (let i = 0; i < 12; i++) Q.r(24 + i, 24 - i, 3, 1, '#ffffff', 0.05); // glare
}

/** One pane of the nursery window (a single tile; the long hallway window is nursery-glass). */
function nurseryWindow(d, upper) {
  const frame = '#f3eef0';
  const frameDark = '#cfc4c9';
  const glass = '#d7ebf2';
  if (upper) {
    faceUpperHD(d);
    d.r(1, 9, 31, 23, '#0b0f1e', 0.1);
    d.r(0, 8, 32, 24, frame);
    d.r(0, 8, 32, 1, '#ffffff');
    vgrad(d, 3, 11, 26, 21, '#f4e1e8', glass); // warm pink room light behind the glass
    d.r(3, 11, 26, 2, frameDark); // shadow under the top frame
    for (const k of [0, 1]) { line(d, 6 + k * 12, 29, 12 + k * 12, 17, '#ffffff', 0.5); line(d, 8 + k * 12, 29, 12 + k * 12, 21, '#ffffff', 0.3); }
  } else {
    obLower(d);
    d.r(0, 0, 32, 14, frame);
    vgrad(d, 3, 0, 26, 10, glass, '#e6f2f6');
    // two bassinets seen through the glass: clear tubs with a pink and a blue blanket
    for (const [x, c] of [[4, '#f3b7c9'], [17, '#a8d0ea']]) {
      d.r(x, 2, 11, 7, '#eef7fa');
      d.box(x, 2, 11, 7, '#a9cfdd');
      d.r(x + 2, 4, 7, 3, c);
      d.r(x + 2, 4, 7, 1, '#ffffff', 0.4);
    }
    d.r(3, 0, 26, 1, '#ffffff', 0.25);
    d.r(0, 10, 32, 4, frame); // sill
    d.r(0, 10, 32, 1, '#ffffff');
    d.r(0, 13, 32, 1, frameDark);
    d.r(0, 14, 32, 1, '#0b0f1e', 0.12);
  }
  const y0 = upper ? 8 : 0;
  const h = upper ? 24 : 10;
  d.r(0, y0, 3, h, frame); d.r(0, y0, 1, h, '#ffffff'); // side frames
  d.r(29, y0, 3, h, frame); d.r(29, y0, 1, h, frameDark); d.r(31, y0, 1, h, frameDark);
}

/** The bed rails (3 px wide). */
function bedRail(d, x, y0, y1, lit) {
  const c = lit ? S.steelLight : S.steel;
  d.r(x, y0, 3, y1 - y0 + 1, tone(c, -0.35));
  d.r(x + 1, y0 + 1, 1, y1 - y0 - 1, c);
  for (let y = y0 + 4; y < y1; y += 5) d.p(x + 1, y, tone(c, -0.25));
}

/** Mattress, sheet and pillow of a bed's head tile (the pillow is rows 7-16, where the game draws the patient's head). */
function bedHeadBody(d, sheet, sheetShade) {
  d.r(4, 6, 24, 26, '#9aa5b1');
  d.r(5, 6, 22, 26, sheet);
  d.r(5, 6, 1, 26, '#ffffff');
  d.r(25, 6, 2, 26, sheetShade);
  d.r(8, 8, 17, 9, '#0b0f1e', 0.08);
  panel(d, 7, 7, 17, 9, '#ffffff', { outline: '#b8c3ce', dark: '#e2e8ee' });
  d.r(10, 11, 11, 1, '#e2e8ee');
  d.r(7, 16, 17, 1, '#d5dce4');
}

/** The nursery seen through its hallway window (128x64 px over 4x2 tiles, on the wall face). */
function nurseryScene(P0) {
  const Q = withBox(P0);
  // window frame and glass area
  // window frame: from under the wall top down to just above the baseboard
  Q.r(3, 4, 124, 50, '#0b0f1e', 0.1);
  Q.r(2, 3, 124, 47, '#f3eef0');
  Q.r(2, 3, 124, 1, '#ffffff');
  Q.r(2, 3, 1, 47, '#ffffff');
  Q.r(125, 3, 1, 47, '#cfc4c9');
  // the room: back wall with a rose rail, a checked floor
  Q.r(5, 6, 118, 42, '#efe3e5');
  for (let y = 22; y < 48; y += 7) for (let x = 5; x < 123; x += 7) if (((x - 5) / 7 + (y - 22) / 7) % 2 === 0) Q.r(x, y, 7, 7, '#f6e6ec');
  Q.r(5, 6, 118, 14, '#f8eef0');
  Q.r(5, 18, 118, 3, '#e8b4c0');
  Q.r(5, 18, 118, 1, '#f3cdd8');
  Q.r(5, 21, 118, 1, '#d9a3b6');
  Q.r(5, 22, 118, 1, '#0b0f1e', 0.06);
  // a welcome board and a clock on the back wall
  panel(Q, 10, 8, 22, 8, '#ffffff', { outline: '#e8b4c0' });
  Q.r(12, 10, 9, 1, '#c98aa1'); Q.r(12, 13, 14, 1, '#9fc8ec');
  for (const [x, c] of [[25, '#f2a7bd'], [28, '#9fc8ec']]) Q.ellipse(x, 10.5, 1.3, 1.3, c);
  Q.ellipse(100, 12, 4, 4, '#c98aa1'); Q.ellipse(100, 12, 3.2, 3.2, '#ffffff');
  Q.r(100, 9, 1, 3, '#4a5568'); Q.r(100, 12, 3, 1, '#4a5568');
  // four bassinets, each baby swaddled in a striped blanket with a knit cap and a name card
  const caps = ['#f2a7bd', '#9fc8ec', '#f2d675', '#b8e0b0'];
  const stripes = ['#e88aa5', '#7cb0de', '#e88aa5', '#7cb0de'];
  const skins = ['#f1c27d', '#8d5524', '#ffdbac', '#c68642'];
  [20, 47, 81, 108].forEach((x, i) => {
    Q.ellipse(x + 2, 46, 13, 2, '#000000', 0.1);
    Q.r(x - 10, 36, 2, 10, '#9aa3ad'); Q.r(x + 8, 36, 2, 10, '#7d8794'); // cart legs
    Q.r(x - 10, 42, 20, 2, '#9aa3ad'); Q.r(x - 10, 42, 20, 1, '#c3cbd3'); // lower shelf
    // clear tub
    Q.r(x - 12, 22, 24, 15, '#e4f3fa');
    Q.r(x - 12, 22, 24, 1, '#ffffff');
    Q.r(x - 12, 22, 1, 15, '#c6e2ee');
    Q.r(x + 11, 22, 1, 15, '#9fc4d4');
    Q.r(x - 12, 36, 24, 1, '#9fc4d4');
    Q.r(x - 10, 25, 20, 9, '#f6f2f4'); // mattress
    // baby: swaddle, face, cap
    Q.ellipse(x + 2, 29.5, 8.5, 4.6, tone(stripes[i], 0.55));
    Q.ellipse(x + 1.6, 29, 7.8, 4, '#ffffff');
    for (const dy of [-2, 1]) Q.r(x - 3, 29 + dy, 12, 1, stripes[i], 0.9);
    Q.ellipse(x - 5, 28.5, 4.4, 4, tone(skins[i], -0.25));
    Q.ellipse(x - 5, 28.5, 3.7, 3.3, skins[i]);
    Q.ellipse(x - 6.6, 27, 3.4, 2.8, caps[i]); // knit cap
    Q.r(x - 10, 26, 2, 1, tone(caps[i], 0.3));
    Q.p(x - 3, 27, '#3b2a20'); Q.p(x - 3, 30, '#3b2a20'); // closed eyes (lying sideways)
    Q.p(x - 2, 28, tone(skins[i], -0.2));
    Q.p(x - 4, 29, tone(skins[i], 0.25));
    // name card on the end of the tub
    Q.r(x + 3, 32, 8, 4, '#ffffff');
    Q.r(x + 3, 32, 8, 1, caps[i]);
    Q.r(x + 4, 34, 5, 1, '#9aa3ad');
  });
  // glass: tint, reflections, centre mullion, sill
  Q.r(5, 6, 118, 42, '#d3eef9', 0.14);
  Q.r(5, 6, 118, 2, '#0b0f1e', 0.1);
  for (const [x, w] of [[10, 5], [18, 2], [74, 6], [83, 2]]) for (let y = 6; y < 48; y++) Q.r(x + Math.floor((y - 6) / 2), y, w, 1, '#ffffff', 0.13);
  Q.r(62, 6, 4, 42, '#f3eef0'); Q.r(62, 6, 1, 42, '#ffffff'); Q.r(65, 6, 1, 42, '#cfc4c9');
  Q.r(0, 48, 128, 4, '#f3eef0'); // sill, a little wider than the window
  Q.r(0, 48, 128, 1, '#ffffff');
  Q.r(0, 51, 128, 1, '#cfc4c9');
  Q.r(0, 52, 128, 1, '#0b0f1e', 0.14);
}

const ART = {
  'ob-hall': hd((d) => {
    tiles(d, '#e7ddd3', '#f2ebe4', '#d4c7ba', 31);
    for (let i = 0; i < 7; i++) d.r(5 + i, 20 - i, 2, 1, '#ffffff', 0.08); // ceiling-light reflection
  }),
  'ob-hall-stripe': hd((d) => {
    tiles(d, '#e7ddd3', '#f2ebe4', '#d4c7ba', 31);
    // rose way-finding stripe
    d.r(0, 12, 32, 8, R.light);
    d.r(0, 12, 32, 1, '#e7a3bb');
    d.r(0, 19, 32, 1, R.rose);
    speckle(d, 0, 13, 32, 6, ['#cb7394', '#dc8ea9'], 14, 49);
  }),
  'ldr-floor': hd((d) => {
    // warm wood-look plank vinyl, 8px planks, ends staggered row by row
    const tonesW = ['#d9bf9f', '#d3b795', '#dec6a8', '#d0b290', '#d6bb9a'];
    const seams = [[13], [27], [6, 21], [17]];
    const rnd = rand(33);
    for (let row = 0; row < 4; row++) {
      const y = row * 8;
      const cuts = [0, ...seams[row], 32];
      for (let i = 0; i < cuts.length - 1; i++) {
        const x0 = cuts[i], x1 = cuts[i + 1];
        const c = tonesW[(row * 3 + i * 2) % tonesW.length];
        d.r(x0, y, x1 - x0, 8, c);
        d.r(x0, y, x1 - x0, 1, tone(c, 0.18));
        d.r(x0, y + 7, x1 - x0, 1, tone(c, -0.2));
        for (let g = 0; g < 2; g++) {
          const gy = y + 2 + Math.floor(rnd() * 4);
          const gx = x0 + Math.floor(rnd() * Math.max(1, x1 - x0 - 5));
          d.r(gx, gy, Math.min(4 + Math.floor(rnd() * 7), x1 - gx), 1, tone(c, -0.08), 0.8);
        }
        if (x0 > 0) d.r(x0, y + 1, 1, 6, tone(c, -0.24));
      }
    }
    speckle(d, 0, 0, 32, 32, ['#c8aa86', '#e6d0b4'], 12, 34, 0.7);
  }),
  'pp-floor': hd((d) => {
    tiles(d, P.peachLight, '#fcefe6', '#e6cdbb', 35, 16);
    d.r(16, 0, 16, 16, P.peach, 0.35); d.r(0, 16, 16, 16, P.peach, 0.35);
  }),
  'nursery-floor': hd((d) => {
    tiles(d, '#eef0e4', '#f8f9f1', '#d8dccb', 37, 16);
    d.r(1, 1, 14, 14, '#f6e6ec', 0.6); d.r(17, 17, 14, 14, '#f6e6ec', 0.6); // pale pink and cream checker
  }),
  'ob-carpet': hd((d) => {
    d.r(0, 0, 32, 32, '#7d5566');
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if ((x + y * 3) % 6 === 0) d.p(x, y, '#724c5c', 0.55);
    speckle(d, 0, 0, 32, 32, ['#6e4a5a', '#8c6374', '#76505f'], 90, 39);
    speckle(d, 0, 0, 32, 32, ['#9a7182'], 16, 40, 0.8);
  }),
  'ob-face-lower': hd(obLower),
  'ob-face-lower-rail': hd((d) => {
    obLower(d);
    woodRail(d);
  }),
  'ob-face-gas': hd((d) => {
    obLower(d);
    // small gas panel above the wainscot: oxygen (green), air (yellow), suction (grey)
    d.r(6, 2, 22, 8, '#0b0f1e', 0.14);
    panel(d, 5, 1, 22, 8, '#e3e8ed', { outline: S.steelDark });
    for (const [cx, c] of [[10, '#3f9f5a'], [16, '#e8c547'], [22, '#9aa5b1']]) {
      ball(d, cx, 4.5, 2.2, 2.2, c);
      d.p(cx - 1, 4, '#2a2f38');
    }
  }),
  'nursery-win-upper': hd((d) => nurseryWindow(d, true)),
  'nursery-win-lower': hd((d) => nurseryWindow(d, false)),
  'fhr-board-l': hd((d) => { faceUpperHD(d); fhrScene(at(d, 0)); }),
  'fhr-board-m': hd((d) => { faceUpperHD(d); fhrScene(at(d, 32)); }),
  'fhr-board-r': hd((d) => { faceUpperHD(d); fhrScene(at(d, 64)); }),
  'face-babyboard': hd((d) => {
    faceUpperHD(d);
    // cork board of birth announcements
    d.r(5, 8, 24, 19, '#0b0f1e', 0.15);
    panel(d, 4, 7, 24, 19, '#c99e6e', { outline: C.woodDeep, light: '#d8b385' });
    speckle(d, 6, 9, 20, 15, ['#b88c5e', '#d9b386'], 40, 73);
    d.r(8, 7, 16, 3, R.rose); d.r(8, 7, 16, 1, R.light); // rose banner
    for (let x = 10; x < 23; x += 3) d.p(x, 8, '#ffe6ee');
    const card = (x, y, c, skin) => {
      d.r(x + 1, y + 1, 7, 6, '#000000', 0.15);
      d.r(x, y, 7, 6, c);
      d.r(x, y, 7, 1, tone(c, 0.3));
      d.ellipse(x + 2.5, y + 3.5, 1.6, 1.6, skin); // a tiny baby photo
      d.r(x + 5, y + 2, 1, 1, R.rose); d.r(x + 5, y + 4, 1, 1, tone(c, -0.3));
      d.p(x + 3, y, '#d94b4b'); // pin
    };
    card(6, 11, '#f6c6d4', '#f1c27d');
    card(15, 12, '#bcdcf2', '#8d5524');
    card(8, 18, '#f6e2a6', '#ffdbac');
    card(18, 19, '#cde8c9', '#c68642');
  }),

  'birth-bed-head': hd((d) => {
    // rose headboard, mattress, pillow, rails with the bed controls
    panel(d, 2, 0, 28, 7, R.dark, { outline: R.deep, light: R.light });
    d.r(11, 3, 10, 1, R.pale);
    bedHeadBody(d, '#f4f0f2', '#ddd3d8');
    bedRail(d, 0, 12, 31, true);
    bedRail(d, 29, 12, 31, false);
    panel(d, 28, 17, 4, 7, R.rose, { outline: R.deep, light: R.light }); // control pad
    d.p(29, 19, R.blush); d.p(29, 21, R.blush);
  }),
  'birth-bed-foot': hd((d) => {
    softShadow(d, 18, 29, 15, 3);
    // mattress under a rose blanket, folded back at the top
    d.r(4, 0, 24, 16, '#9aa5b1');
    d.r(5, 0, 22, 16, '#f4f0f2');
    d.r(4, 1, 24, 14, R.pale);
    d.r(4, 1, 24, 3, R.blush);
    d.r(4, 4, 24, 1, R.light);
    d.r(4, 5, 2, 10, '#f8d9e3');
    d.r(25, 5, 3, 10, '#dda3b8');
    for (const x of [12, 19]) d.r(x, 7, 1, 8, '#e0a9bc');
    d.r(4, 15, 24, 1, R.light);
    // the lowered foot section
    panel(d, 6, 16, 20, 6, '#e6e0e3', { outline: CASE_DARK });
    // leg supports on both sides (left lit, right shaded)
    d.r(1, 5, 3, 13, S.steel); d.r(1, 5, 1, 13, S.steelLight); d.r(3, 5, 1, 13, S.steelDark);
    d.r(28, 5, 3, 13, S.steel); d.r(30, 5, 1, 13, S.steelDeep);
    panel(d, 0, 17, 7, 4, R.rose, { outline: R.deep, light: R.light });
    panel(d, 25, 17, 7, 4, R.dark, { outline: R.deep, light: R.rose });
    // base and wheels
    d.r(8, 22, 16, 4, S.steelDark);
    d.r(8, 22, 16, 1, S.steel);
    d.r(14, 22, 4, 4, S.steelDeep);
    wheel(d, 6, 26);
    wheel(d, 22, 26);
  }),
  'pp-bed-head': hd((d) => {
    // wooden headboard: a homier bed for the postpartum rooms
    panel(d, 2, 0, 28, 7, C.wood, { outline: C.woodDeep, light: C.woodLight });
    d.r(4, 3, 24, 1, tone(C.wood, -0.1));
    for (const x of [9, 22]) d.r(x, 1, 1, 5, C.woodDark, 0.6);
    bedHeadBody(d, C.white, C.offWhite);
    bedRail(d, 0, 12, 31, true);
    bedRail(d, 29, 12, 31, false);
  }),
  'pp-bed-foot': hd((d) => {
    softShadow(d, 18, 29, 16, 3);
    d.r(4, 0, 24, 21, '#9aa5b1');
    d.r(5, 0, 22, 21, C.white);
    // peach quilt with stitched squares
    d.r(3, 1, 26, 20, '#d79f82');
    d.r(4, 1, 24, 19, '#efbfa3');
    d.r(4, 1, 24, 3, '#f4f7fa'); // sheet folded over the top
    d.r(4, 4, 24, 1, '#e0ab8f');
    for (const y of [9, 14]) d.r(4, y, 24, 1, '#e0ab8f');
    for (const x of [12, 20]) d.r(x, 5, 1, 15, '#e0ab8f');
    for (const [x, y] of [[8, 7], [16, 12], [24, 7], [8, 17], [24, 17]]) d.p(x, y, '#f8d6c2');
    d.r(4, 5, 2, 15, '#f8d6c2');
    d.r(25, 5, 3, 15, '#d79f82');
    // wooden footboard
    panel(d, 2, 20, 28, 7, C.wood, { outline: C.woodDeep, light: C.woodLight });
    d.r(4, 23, 24, 1, tone(C.wood, -0.1));
    wheel(d, 4, 27);
    wheel(d, 24, 27);
    bedRail(d, 0, 0, 13, true);
    bedRail(d, 29, 0, 13, false);
  }),
  'fetal-monitor': hd((d) => {
    stand(d, 16);
    // two belt transducers hanging on their cables
    line(d, 9, 14, 8, 20, S.steelDark);
    line(d, 23, 14, 24, 22, S.steelDark);
    ball(d, 8, 22, 3, 2.6, '#f3b7c9');
    ball(d, 24, 24, 3, 2.6, '#a8d0ea');
    // the monitor: screen with both traces, paper strip feeding out on the right
    d.r(4, 2, 25, 14, '#0b0f1e', 0.12);
    panel(d, 3, 1, 25, 14, CASE, { outline: CASE_DARK, light: '#ffffff', dark: '#dcd5d8' });
    d.r(5, 3, 13, 9, SCREEN);
    fhrTrace(d, 6, 17, 5, FHR, 91);
    tocoTrace(d, 6, 17, 10, GLOW, 3);
    d.r(5, 13, 3, 1, FHR); d.r(9, 13, 3, 1, GLOW);
    d.r(20, 3, 6, 16, '#fbfaf3'); // paper strip
    d.r(20, 3, 6, 1, '#e4e0d4');
    for (const y of [6, 10, 14, 18]) d.r(20, y, 6, 1, '#f3b3c3');
    line(d, 21, 5, 24, 9, '#7a4f60');
    line(d, 24, 9, 22, 14, '#7a4f60');
    d.r(25, 3, 1, 16, '#e4e0d4');
  }),
  'infant-warmer': hd((d) => {
    softShadow(d, 17, 29, 13, 2.5);
    // column on the right
    d.r(24, 4, 4, 22, S.steel); d.r(24, 4, 1, 22, S.steelLight); d.r(27, 4, 1, 22, S.steelDark);
    // overhead heater hood with a glowing element
    panel(d, 2, 0, 28, 6, '#5d6773', { outline: '#3b424e', light: '#7d8794' });
    d.r(4, 6, 18, 1, '#ff9a4d');
    d.r(6, 6, 14, 1, '#ffc27a');
    for (let i = 0; i < 6; i++) d.r(4 - Math.floor(i / 2), 7 + i, 18 + Math.floor(i / 2) * 2, 1, '#ffb86b', 0.12 - i * 0.012); // warm light
    // the bed: clear sides, mattress, folded blanket
    d.r(2, 14, 22, 9, '#f6f2f4');
    d.r(2, 13, 22, 3, '#d9ecf3');
    d.box(2, 13, 22, 10, '#9cc4d3');
    d.r(3, 14, 20, 1, '#ffffff', 0.7);
    d.r(6, 17, 12, 4, '#a8d0ea');
    d.r(6, 17, 12, 1, '#c6e2f3');
    d.r(6, 20, 12, 1, '#7fb0d0');
    // cabinet with a little display
    panel(d, 3, 23, 22, 4, CASE, { outline: CASE_DARK, light: '#ffffff' });
    d.r(17, 24, 5, 2, SCREEN); d.r(18, 24, 2, 1, GLOW);
    wheel(d, 3, 27);
    wheel(d, 21, 27);
  }),
  bassinet: hd((d) => {
    softShadow(d, 17, 29, 12, 2.5);
    d.r(6, 18, 2, 9, S.steelDark); d.r(24, 18, 2, 9, S.steelDeep); // legs
    panel(d, 8, 20, 16, 6, CASE, { outline: CASE_DARK, light: '#ffffff' }); // drawer
    d.r(14, 22, 4, 1, S.steelDark);
    // clear tub with a mattress and a folded pink blanket
    d.r(4, 3, 24, 16, '#e3f1f6');
    d.box(4, 3, 24, 16, '#9cc4d3');
    d.r(5, 4, 22, 1, '#ffffff', 0.8);
    d.r(5, 4, 1, 14, '#ffffff', 0.6);
    d.r(7, 7, 18, 9, '#f6f2f4');
    d.r(9, 9, 14, 6, '#f3b7c9');
    d.r(9, 9, 14, 1, '#f9d3de');
    d.r(9, 12, 14, 1, '#e79db3');
    d.r(26, 5, 1, 13, '#7fa9bb');
    wheel(d, 5, 26);
    wheel(d, 23, 26);
  }),
  isolette: hd((d) => {
    softShadow(d, 17, 29, 14, 2.5);
    // base cabinet with a display
    panel(d, 3, 18, 26, 8, CASE, { outline: CASE_DARK, light: '#ffffff' });
    d.r(19, 20, 7, 3, SCREEN); d.r(20, 21, 3, 1, GLOW); d.p(24, 21, FHR);
    d.r(6, 21, 8, 1, CASE_DARK);
    // clear hood, rounded on top
    d.r(4, 4, 24, 14, '#d6ebf2');
    d.r(6, 2, 20, 2, '#d6ebf2');
    d.r(4, 4, 1, 14, '#9cc4d3'); d.r(27, 4, 1, 14, '#9cc4d3');
    d.r(6, 2, 20, 1, '#9cc4d3'); d.p(5, 3, '#9cc4d3'); d.p(26, 3, '#9cc4d3');
    d.r(4, 17, 24, 1, '#9cc4d3');
    d.r(6, 3, 18, 1, '#ffffff', 0.8);
    d.r(5, 4, 1, 12, '#ffffff', 0.6);
    // mattress and blanket inside
    d.r(7, 12, 18, 5, '#f6f2f4');
    d.r(9, 12, 11, 4, '#a8d0ea');
    d.r(9, 12, 11, 1, '#c6e2f3');
    // round hand ports
    for (const cx of [10, 22]) {
      d.ellipse(cx, 8, 3, 3, '#9cc4d3');
      d.ellipse(cx, 8, 2.2, 2.2, '#eef7fa');
      d.p(cx - 1, 7, '#ffffff');
    }
    wheel(d, 5, 26);
    wheel(d, 23, 26);
  }),
  'birth-ball': hd((d) => {
    softShadow(d, 17, 27, 14, 3);
    // peanut ball: two lobes and a waist, shaded from the top-left
    const body = '#a77bb8';
    const outline = '#5f3f70';
    d.ellipse(10, 17, 8.5, 9, outline); d.ellipse(22, 17, 8.5, 9, outline); d.r(10, 10, 12, 15, outline);
    d.ellipse(10, 17, 7.5, 8, body); d.ellipse(22, 17, 7.5, 8, body); d.r(10, 11, 12, 13, body);
    d.r(14, 9, 4, 1, outline); d.r(14, 10, 4, 1, body); d.r(14, 24, 4, 1, '#7f5a92');
    d.ellipse(23, 19, 6, 6, '#7f5a92', 0.45);
    d.ellipse(11, 20, 5, 5, '#7f5a92', 0.25);
    d.ellipse(8, 13, 3.4, 2.6, '#c69bd4');
    d.ellipse(7.5, 12.5, 1.4, 1, '#e3cdea');
    d.ellipse(20, 13, 2.8, 2, '#c69bd4', 0.7);
    d.r(16, 11, 1, 13, '#8f68a2'); // seam at the waist
  }),
  recliner: hd((d) => {
    softShadow(d, 17, 29, 14, 2.5);
    const body = '#8a5a6c', light = '#a87a8b', dark = '#6a4252', outline = '#4a2c38';
    panel(d, 6, 2, 20, 16, body, { outline, light }); // back
    d.r(9, 5, 14, 1, dark, 0.6); d.r(9, 10, 14, 1, dark, 0.6);
    panel(d, 6, 15, 20, 9, body, { outline, light }); // seat cushion
    d.r(7, 23, 18, 3, dark); // front
    d.r(7, 26, 18, 1, outline);
    panel(d, 2, 11, 6, 15, light, { outline, light: '#c095a5' }); // arms
    panel(d, 24, 11, 6, 15, dark, { outline, light: body });
    d.r(4, 26, 2, 3, C.woodDeep); d.r(26, 26, 2, 3, C.woodDeep);
    d.r(28, 17, 1, 3, S.steelDark); // recline lever
  }),
  glider: hd((d) => {
    softShadow(d, 17, 29, 13, 2.5);
    // wooden frame with rose cushions on curved runners
    panel(d, 6, 1, 20, 16, C.woodLight, { outline: C.woodDeep, light: '#dcc09a' });
    panel(d, 8, 3, 16, 12, R.pale, { outline: '#c98aa1', light: R.blush });
    d.r(15, 5, 2, 8, '#e0a9bc', 0.7); // button tufting
    panel(d, 8, 15, 16, 7, R.pale, { outline: '#c98aa1', light: R.blush });
    panel(d, 3, 13, 5, 11, C.wood, { outline: C.woodDeep, light: C.woodLight }); // arms
    panel(d, 24, 13, 5, 11, C.woodDark, { outline: C.woodDeep, light: C.wood });
    d.r(7, 22, 18, 2, C.woodDark);
    for (const x of [8, 22]) d.r(x, 24, 2, 3, C.wood);
    d.r(4, 27, 24, 2, C.woodDark); // runners
    d.r(4, 27, 24, 1, C.wood);
    d.p(3, 26, C.woodDark); d.p(2, 25, C.woodDark); d.p(28, 26, C.woodDark); d.p(29, 25, C.woodDark);
  }),
  'breast-pump': hd((d) => {
    stand(d, 15);
    // tubing over the top
    line(d, 10, 3, 12, 0, '#c9dfe6'); line(d, 12, 0, 20, 0, '#c9dfe6'); line(d, 20, 0, 22, 3, '#c9dfe6');
    // pump unit: dial, settings, a small display
    d.r(6, 4, 21, 12, '#0b0f1e', 0.1);
    panel(d, 5, 3, 21, 12, '#f6f2f4', { outline: CASE_DARK, light: '#ffffff' });
    ball(d, 11, 9, 3.4, 3.4, R.rose, R.deep);
    d.p(10, 7, R.blush);
    d.r(17, 5, 6, 3, '#bfe3d8'); d.r(18, 6, 3, 1, '#3f8f7a');
    for (const x of [17, 20]) d.r(x, 10, 2, 2, R.light);
    // basket with two collection bottles
    panel(d, 6, 18, 20, 5, S.steelLight, { outline: S.steelDark });
    for (const x of [9, 19]) {
      d.r(x, 13, 4, 7, '#fff8e6'); d.box(x, 13, 4, 7, '#d8cfb4');
      d.r(x, 12, 4, 2, C.yellow);
      d.r(x + 1, 16, 2, 3, '#f8eecf');
    }
  }),
  'delivery-table': hd((d) => {
    softShadow(d, 17, 29, 14, 2.5);
    // legs
    d.r(4, 19, 2, 8, S.steelDark); d.r(4, 19, 1, 8, S.steelLight);
    d.r(26, 19, 2, 8, S.steelDeep);
    d.r(4, 24, 24, 1, S.steelDark);
    // sterile drape over the top, with a basin and instruments laid out
    panel(d, 2, 6, 28, 14, '#5d8fc0', { outline: '#2f5a85', light: '#86afd8', dark: '#3f6e9e' });
    d.r(3, 18, 26, 1, '#3f6e9e');
    d.ellipse(9, 12, 5, 3.4, S.steelDark); d.ellipse(9, 11.6, 4.2, 2.6, S.steelLight); d.ellipse(9, 12, 2.4, 1.4, '#c9d2da'); // basin
    for (const [x, y, w] of [[16, 9, 10], [16, 12, 8], [17, 15, 9]]) { d.r(x, y, w, 1, S.steelLight); d.p(x + w, y, S.steelDark); }
    d.r(24, 11, 3, 3, '#f5f7f9'); // gauze
    // wrapped packs on top
    panel(d, 5, 0, 9, 7, '#f4f0f2', { outline: '#b8b0b4', light: '#ffffff' });
    d.r(6, 3, 7, 1, R.light);
    panel(d, 17, 2, 9, 5, '#7aa6c8', { outline: '#3f6e9e', light: '#a9c8e0' });
    d.r(18, 4, 7, 1, '#f5f7f9');
    wheel(d, 3, 27);
    wheel(d, 25, 27);
  }),
  'baby-scale': hd((d) => {
    softShadow(d, 17, 30, 15, 2);
    // cabinet with drawers
    panel(d, 2, 12, 28, 18, CASE, { outline: CASE_DARK, light: '#ffffff', dark: '#dcd5d8' });
    d.r(3, 19, 26, 1, CASE_DARK);
    d.r(3, 24, 26, 1, CASE_DARK);
    for (const y of [21, 26]) d.r(14, y, 4, 1, S.steelDark);
    // display
    panel(d, 20, 13, 9, 5, SCREEN, { outline: '#11151c' });
    for (const x of [21, 23, 25]) d.r(x, 14, 1, 3, GLOW);
    d.r(27, 16, 1, 1, GLOW);
    // curved clear weighing tray with a little blanket
    d.r(3, 3, 26, 9, '#e3f1f6');
    d.box(3, 3, 26, 9, '#9cc4d3');
    d.r(4, 4, 24, 1, '#ffffff');
    d.r(4, 9, 24, 2, '#c6e2ee');
    d.r(7, 6, 12, 3, '#f3b7c9');
    d.r(7, 6, 12, 1, '#f9d3de');
  }),
  'ultrasound-cart': hd((d) => {
    softShadow(d, 17, 29, 12, 2.5);
    // monitor with a fan-shaped scan
    d.r(14, 11, 4, 3, S.steelDeep);
    panel(d, 6, 0, 20, 12, '#3a4350', { outline: S.ink, light: '#56606f' });
    d.r(8, 2, 16, 8, SCREEN);
    for (let i = 0; i < 6; i++) d.r(16 - i - 1, 3 + i, 2 + i * 2, 1, i % 2 ? '#7d8794' : '#9aa5b1', 0.85);
    d.ellipse(16, 7, 1.6, 1, '#20252e'); // a dark (fluid) area in the image
    d.p(16, 3, '#dde2e7');
    // console: keys, trackball, probe holder
    panel(d, 3, 14, 26, 6, CASE, { outline: CASE_DARK, light: '#ffffff' });
    for (const x of [6, 9, 12]) d.r(x, 16, 2, 1, S.steelDark);
    for (const x of [6, 9]) d.r(x, 18, 2, 1, S.steelDark);
    ball(d, 18, 17, 2, 1.6, '#8e9aa6');
    panel(d, 24, 14, 5, 6, R.rose, { outline: R.deep, light: R.light });
    line(d, 26, 13, 28, 9, '#3a4350');
    // column and base
    d.r(13, 20, 6, 6, CASE_DARK); d.r(13, 20, 2, 6, CASE);
    d.r(6, 25, 20, 2, S.steelDark); d.r(6, 25, 20, 1, S.steel);
    wheel(d, 5, 27);
    wheel(d, 23, 27);
  }),
  'ob-curtain': hd((d) => {
    softShadow(d, 17, 30, 12, 1.8, 0.18);
    // ceiling track
    d.r(2, 0, 28, 2, S.steelDark);
    d.r(2, 0, 28, 1, S.steelLight);
    // fabric in soft folds (light from the left), mesh band at the top
    for (let x = 6; x < 26; x++) {
      const k = (x - 6) % 6;
      const c = k < 1 ? '#d9a3b6' : k < 3 ? R.pale : k < 4 ? R.blush : '#e7b5c6';
      d.r(x, 6, 1, 21, c);
    }
    d.r(6, 2, 20, 4, '#fbeef2');
    for (let x = 7; x < 25; x += 2) d.p(x, 3, '#e8c2cf');
    d.r(6, 5, 20, 1, '#d9a3b6');
    for (let x = 6; x < 26; x++) d.r(x, 27, 1, (x - 6) % 6 < 3 ? 1 : 2, '#c98aa1'); // wavy hem
    d.r(6, 2, 1, 25, '#c98aa1');
    d.r(25, 2, 1, 25, '#c98aa1');
  }),
  ...pictureArtHD('nursery-glass', 4, 2, nurseryScene, (d, c, r) => {
    if (r === 0) faceUpperHD(d);
    else { obLower(d); woodRail(d); }
  }),
};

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
