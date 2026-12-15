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
import { C, hd, rand } from '../lib/pixels.mjs';
import { ball, clip, line, panel, softShadow, speckle, tone, vgrad } from '../lib/hd.mjs';
import { faceLowerHD, faceUpperHD, plateHD } from '../art/hospital-hd.mjs';
import { aquariumSceneHD, picture, pictureArtHD, pictureTiles } from '../lib/pictures.mjs';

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

/// pediatric accents (soft, same brightness family as the shared palette)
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
const INK = '#3a3340'; // eyes and fine lines in the murals

// All drawings below are full resolution: 32 x 32 px per tile, wrapped in hd() (see docs/ART.md).

/** Speckled vinyl with a few coloured confetti flecks. */
function vinyl(d, base, light, dark, seed, confetti = 0) {
  d.r(0, 0, 32, 32, base);
  speckle(d, 0, 0, 32, 32, [light, dark], 44, seed);
  const dots = [K.orange, K.teal, K.sky, K.lemon, K.coral, K.grape];
  const rnd = rand(seed + 7);
  for (let i = 0; i < confetti; i++) {
    const x = 1 + Math.floor(rnd() * 29), y = 1 + Math.floor(rnd() * 29);
    d.r(x, y, rnd() < 0.5 ? 2 : 1, 1, dots[i % dots.length], 0.6);
  }
}

function hall(d) {
  vinyl(d, '#e6dfd0', '#f0eadf', '#d8cfbd', 31, 8);
  d.r(0, 0, 32, 1, '#f3eee4', 0.8); d.r(0, 0, 1, 32, '#f3eee4', 0.8);
  d.r(0, 31, 32, 1, '#d2c8b4'); d.r(31, 0, 1, 32, '#d2c8b4');
}

/** A painted stepping-stone dot on the hallway floor (way-finding trail). */
function hallDot(d, fill, light, dark) {
  hall(d);
  d.ellipse(17.5, 17.5, 8.5, 6.8, '#0b0f1e', 0.08);
  d.ellipse(16, 16, 8.5, 6.8, dark);
  d.ellipse(16, 15.6, 7.5, 5.8, fill);
  d.ellipse(13.5, 13.5, 3.4, 2, light);
  d.r(12, 13, 2, 1, '#ffffff', 0.5);
  speckle(d, 11, 13, 11, 6, [tone(fill, -0.1)], 6, 29, 0.6); // worn paint
}

/** Soft foam play mat, one colour per tile, with interlocking tabs on the edges (playroom floor). */
function playFloor(d, c, light, dark) {
  d.r(0, 0, 32, 32, c);
  speckle(d, 1, 1, 30, 30, [light, tone(c, -0.05)], 26, 47, 0.8);
  d.r(0, 0, 32, 1, light); d.r(0, 0, 1, 32, light, 0.8);
  d.r(0, 31, 32, 1, dark); d.r(31, 0, 1, 32, dark);
  // the neighbour's puzzle tab pokes into the middle of the bottom and right edges
  for (const [a, b] of [[12, 30], [13, 29], [14, 28], [15, 28], [16, 28], [17, 28], [18, 29], [19, 30]]) {
    d.p(a, b, dark, 0.7);
    d.p(b, a, dark, 0.7);
  }
  d.r(13, 31, 6, 1, c); d.r(31, 13, 1, 6, c);
}

/** Rug piece: border on the given sides, star-and-dot pattern in the middle. */
function rug(d, { t = false, b = false, l = false, r = false }) {
  d.r(0, 0, 32, 32, '#7fb4d3');
  speckle(d, 0, 0, 32, 32, ['#76abca', '#89bdda'], 50, 57);
  for (const [x, y] of [[9, 9], [23, 23]]) {
    d.ellipse(x, y, 2.6, 2.6, '#a9d0e6');
    d.r(x - 1, y - 1, 1, 1, '#d4e9f4');
  }
  for (const [x, y] of [[23, 9], [9, 23]]) {
    d.r(x - 1, y - 3, 2, 6, K.lemonLight);
    d.r(x - 3, y - 1, 6, 2, K.lemonLight);
    d.p(x - 1, y - 1, '#ffffff', 0.6);
  }
  const B = 6;
  if (t) d.r(0, 0, 32, B, K.coral);
  if (b) d.r(0, 32 - B, 32, B, K.coral);
  if (l) d.r(0, 0, B, 32, K.coral);
  if (r) d.r(32 - B, 0, B, 32, K.coral);
  // woven zigzag along the middle of the border
  for (let i = 0; i < 32; i++) {
    const z = (i >> 1) % 2;
    if (t) d.p(i, 2 + z, K.coralDark, 0.4);
    if (b) d.p(i, 28 + z, K.coralDark, 0.4);
    if (l) d.p(2 + z, i, K.coralDark, 0.4);
    if (r) d.p(28 + z, i, K.coralDark, 0.4);
  }
  if (t) d.r(0, 0, 32, 1, K.coralLight);
  if (l) d.r(0, 0, 1, 32, K.coralLight);
  // inner yellow line, an L at the corners
  const x0 = l ? B : 0, x1 = r ? 32 - B : 32, y0 = t ? B : 0, y1 = b ? 32 - B : 32;
  if (t) d.r(x0, B, x1 - x0, 2, K.lemonLight);
  if (b) d.r(x0, 32 - B - 2, x1 - x0, 2, K.lemonLight);
  if (l) d.r(B, y0, 2, y1 - y0, K.lemonLight);
  if (r) d.r(32 - B - 2, y0, 2, y1 - y0, K.lemonLight);
  // the rug's edge catches a little shadow at the bottom and right
  if (b) { d.r(0, 31, 32, 1, K.coralDark); d.r(0, 31, 32, 1, '#0b0f1e', 0.12); }
  if (r) { d.r(31, 0, 1, 32, K.coralDark); d.r(31, 0, 1, 32, '#0b0f1e', 0.12); }
}

/** Lower wall face with a warm peach wainscot and a row of little coloured tiles. */
function pedsLower(d) {
  faceLowerHD(d);
  d.r(0, 10, 32, 12, K.peach);
  speckle(d, 0, 12, 32, 8, [K.peachLight, '#e9b88c'], 14, 33, 0.7);
  d.r(0, 9, 32, 2, K.peachLight);
  d.r(0, 9, 32, 1, '#fbe6cf');
  d.r(0, 11, 32, 1, '#e3ae80', 0.6);
  d.r(0, 20, 32, 2, '#d9a070');
  [K.teal, K.lemon, K.coral, K.sky].forEach((c, i) => {
    const x = 2 + i * 8;
    d.r(x + 1, 15, 5, 5, '#0b0f1e', 0.1);
    panel(d, x, 14, 5, 5, c, { outline: tone(c, -0.4) });
  });
}

/** Upper wall painted as sky (playroom mural). */
function sky(d) {
  faceUpperHD(d);
  d.r(0, 4, 32, 28, K.paint);
  vgrad(d, 0, 4, 32, 5, '#b4cfdd', K.paint);
  speckle(d, 0, 9, 32, 23, [K.paintLight], 10, 41);
  speckle(d, 0, 9, 32, 23, ['#c6dfeb'], 8, 42, 0.7);
}

// rolling hills across the playroom's lower wall; period 64px so tiles a,b,a,b join up
const hillBack = (x) => 7 + 5 * Math.cos((2 * Math.PI * x) / 64);
const hillFront = (x) => 12 + 4 * Math.cos((2 * Math.PI * (x + 26)) / 64);
function hills(d, part) {
  faceLowerHD(d);
  d.r(0, 0, 32, 22, K.paint);
  for (let x = 0; x < 32; x++) {
    const gx = x + part * 32;
    const hb = Math.round(hillBack(gx));
    const hf = Math.round(hillFront(gx));
    d.r(x, hb, 1, 22 - hb, K.leafLight);
    d.p(x, hb, '#c2e2b4');
    d.p(x, hf - 1, '#86bd77', 0.5); // shade where the front hill meets the back one
    d.r(x, hf, 1, 22 - hf, K.leaf);
    d.p(x, hf, '#a6d496');
    d.p(x, hf + 1, '#8cc47e');
  }
  speckle(d, 0, 17, 32, 4, [K.leafDark, '#6aa65c'], 16, 45 + part);
  for (const [fx, fy, c] of [[5, 19, K.lemonLight], [21, 18, '#ffffff'], [13, 20, K.coralLight], [28, 19, K.lemonLight]]) {
    const x = (fx + part * 9) % 32;
    d.p(x, fy - 1, c); d.p(x - 1, fy, c); d.p(x + 1, fy, c); d.p(x, fy + 1, c);
    d.p(x, fy, K.orange);
  }
  d.r(0, 21, 32, 1, K.leafDark, 0.6);
}

/** A bed rail seen from above: 4px wide, its lit edge on the outside left. */
function bedRail(d, x, y0, y1, lit) {
  d.r(x, y0, 4, y1 - y0 + 1, K.tealDark);
  d.r(x + 1, y0 + 1, 2, y1 - y0 - 1, lit ? K.tealLight : K.teal);
  d.r(x + 1, y0 + 1, 1, y1 - y0 - 1, lit ? '#a6dad6' : K.tealLight, 0.6);
  for (let y = y0 + 4; y < y1; y += 5) d.r(x + 1, y, 2, 1, K.tealDark, 0.5);
}

/** A crib side seen from above: a wooden rail with the slats below it. */
function cribSide(d, x, y, h) {
  const left = x < 16;
  d.r(x, y, 4, h, C.woodLight);
  for (let j = y + 2; j < y + h; j += 4) d.r(x, j, 4, 1, C.woodDark, 0.5);
  d.r(left ? x : x + 3, y, 1, h, left ? '#dcc09a' : C.woodDark);
  d.r(left ? x + 3 : x, y, 1, h, left ? C.woodDark : '#dcc09a', 0.7);
}

/** A toy block: lit top face, front face with a painted mark, dark outline. */
function cube(d, x, y, s, c, mark) {
  const o = tone(c, -0.5);
  const t = Math.max(2, Math.round(s * 0.35));
  d.r(x, y, s, s, c);
  d.r(x + 1, y + 1, s - 2, t - 1, tone(c, 0.3));
  d.r(x + s - 2, y + t, 1, s - t - 1, tone(c, -0.15));
  d.box(x, y, s, s, o);
  d.r(x + 1, y + t, s - 2, 1, o, 0.35);
  if (mark) mark(x + Math.floor(s / 2), y + t + Math.floor((s - t) / 2));
}

/** Child's chair, seen from the front. */
function kidChair(d, c, light, dark) {
  const o = tone(c, -0.45);
  softShadow(d, 17, 28, 9, 2.5);
  d.r(11, 20, 2, 6, tone(dark, -0.2)); d.r(19, 20, 2, 6, tone(dark, -0.2)); // back legs
  panel(d, 10, 5, 12, 12, c, { outline: o, light });
  d.r(13, 8, 6, 2, o, 0.8); // hand-hold cut-out
  d.r(13, 10, 6, 1, light, 0.6);
  panel(d, 8, 16, 16, 5, light, { outline: o, light: tone(light, 0.2), dark: c });
  for (const x of [8, 22]) { d.r(x, 21, 2, 7, dark); d.p(x, 21, c); } // front legs
}

/** One balloon on its string. */
function balloon(d, cx, cy, c) {
  ball(d, cx, cy, 5.2, 6.2, c);
  d.r(cx - 3, cy - 3, 1, 2, '#ffffff', 0.7);
  d.r(cx - 1, cy + 6, 2, 1, tone(c, -0.35));
  d.p(cx, cy + 7, tone(c, -0.35));
}

/** Half of a rainbow arc on the sky wall; cx = 32 for the left half, 0 for the right. */
function rainbow(d, cx) {
  sky(d);
  const cy = 29;
  const bands = [K.coral, K.orange, K.lemon, K.leaf, K.sky, K.grape];
  for (let y = 4; y < 32; y++) for (let x = 0; x < 32; x++) {
    const k = (25 - Math.hypot(x + 0.5 - cx, y + 0.5 - cy)) / 2;
    const band = Math.floor(k);
    if (band >= 0 && band < bands.length) d.p(x, y, k - band > 0.72 ? tone(bands[band], 0.16) : bands[band]);
  }
  // a little cloud where the arc meets the ground
  const fx = cx === 32 ? 13 : 19;
  d.ellipse(fx + 1, 29.5, 8, 3.4, '#b7d1df');
  d.ellipse(fx, 28.5, 8, 3.4, '#f4f8fa');
  d.ellipse(fx - 2, 26, 4, 3, '#f4f8fa');
  d.ellipse(fx + 3, 26.5, 3, 2.4, '#f4f8fa');
  d.r(fx - 4, 24, 2, 1, '#ffffff');
}

/** A child's drawing pinned to the wall. */
function paper(d, x, y, w, h, pin) {
  plateHD(d, x, y, w, h, '#fbf8f0', '#d7cfbd');
  ball(d, x + w / 2, y + 1, 1.4, 1.4, pin);
}

const ART = {
  // ---- floors ----
  'peds-hall': hd(hall),
  'peds-hall-dot-a': hd((d) => hallDot(d, K.orange, K.orangeLight, K.orangeDark)),
  'peds-hall-dot-b': hd((d) => hallDot(d, K.teal, K.tealLight, K.tealDark)),
  'peds-room-floor': hd((d) => {
    // soft mint vinyl squares
    for (const [qx, qy] of [[0, 0], [16, 0], [0, 16], [16, 16]]) {
      const c = (qx + qy) % 32 ? '#d3e1dc' : '#dbe7e3';
      d.r(qx, qy, 16, 16, c);
      d.r(qx, qy, 16, 1, '#e8f0ed', 0.8); d.r(qx, qy, 1, 16, '#e8f0ed', 0.8);
      d.r(qx, qy + 15, 16, 1, '#c3d3cd'); d.r(qx + 15, qy, 1, 16, '#c3d3cd');
    }
    speckle(d, 1, 1, 30, 30, ['#cbdad4', '#e4eeea'], 22, 49, 0.8);
  }),
  'play-floor-a': hd((d) => playFloor(d, '#e8dcb4', '#f0e7c8', '#d6c89c')),
  'play-floor-b': hd((d) => playFloor(d, '#c4dbe2', '#d4e6eb', '#afc8d1')),
  'peds-carpet': hd((d) => {
    d.r(0, 0, 32, 32, '#6b6283');
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if ((x + y * 3) % 6 === 0) d.p(x, y, '#625a79', 0.55);
    speckle(d, 0, 0, 32, 32, ['#625a79', '#776e90', '#5d5574'], 90, 43);
    speckle(d, 0, 0, 32, 32, [K.orangeLight, K.tealLight], 6, 44, 0.45);
  }),
  'rug-tl': hd((d) => rug(d, { t: true, l: true })),
  'rug-t': hd((d) => rug(d, { t: true })),
  'rug-tr': hd((d) => rug(d, { t: true, r: true })),
  'rug-l': hd((d) => rug(d, { l: true })),
  'rug-c': hd((d) => rug(d, {})),
  'rug-r': hd((d) => rug(d, { r: true })),
  'rug-bl': hd((d) => rug(d, { b: true, l: true })),
  'rug-b': hd((d) => rug(d, { b: true })),
  'rug-br': hd((d) => rug(d, { b: true, r: true })),

  // ---- wall faces ----
  'peds-face-lower': hd(pedsLower),
  'peds-face-lower-rail': hd((d) => {
    pedsLower(d);
    // wooden handrail on brackets
    d.r(0, 10, 32, 2, '#0b0f1e', 0.12);
    for (const x of [6, 24]) { d.r(x, 9, 2, 5, C.woodDeep); d.r(x - 1, 13, 4, 1, C.woodDark); }
    d.r(0, 5, 32, 4, C.woodLight);
    d.r(0, 5, 32, 1, C.woodDark);
    d.r(0, 6, 32, 1, '#dcc09a');
    d.r(0, 8, 32, 1, C.woodDark);
    for (let x = 3; x < 32; x += 8) d.r(x, 6, 3, 1, '#f0dcb8', 0.9);
  }),
  'mural-sky': hd(sky),
  'mural-sun': hd((d) => {
    sky(d);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const p = (r) => [Math.round(16 + Math.cos(a) * r), Math.round(17 + Math.sin(a) * r)];
      line(d, ...p(10), ...p(13), K.lemonDark);
    }
    ball(d, 16, 17, 8, 8, K.lemon, K.lemonDark);
    d.r(12, 13, 2, 1, '#fff6d0');
  }),
  'mural-cloud': hd((d) => {
    sky(d);
    d.ellipse(17, 21.5, 12, 4.4, '#b7d1df');
    d.ellipse(16, 20.5, 12, 4.4, '#f4f8fa');
    d.ellipse(12, 16.5, 6, 5, '#f4f8fa');
    d.ellipse(20, 15, 6.4, 6, '#f4f8fa');
    d.ellipse(16, 23, 10, 1.4, '#dde9f0');
    d.ellipse(19, 12.5, 3.6, 2.2, '#ffffff');
    d.ellipse(11, 14.5, 2.5, 1.5, '#ffffff');
  }),
  'mural-bird': hd((d) => {
    sky(d);
    d.r(5, 17, 5, 3, K.coralDark); d.r(3, 16, 3, 2, K.coralDark); // tail
    d.ellipse(15, 19, 7.6, 5.6, K.coralDark);
    d.ellipse(14.7, 18.7, 6.8, 4.8, K.coral);
    d.ellipse(14, 20.5, 4, 2, K.coralLight);
    d.ellipse(21, 15, 4.6, 4.6, K.coralDark);
    d.ellipse(20.8, 14.8, 3.8, 3.8, K.coral);
    d.r(19, 12, 2, 1, K.coralLight);
    d.ellipse(12.5, 17.5, 5, 2.8, K.coralDark); // wing
    d.ellipse(12.3, 17, 4, 1.9, K.coral);
    d.r(22, 13, 2, 2, INK); d.p(22, 13, '#ffffff');
    d.r(25, 15, 3, 2, K.lemonDark); d.p(27, 15, K.lemon); // beak
    for (const x of [14, 17]) d.r(x, 24, 1, 2, K.lemonDark);
  }),
  'mural-rainbow-l': hd((d) => rainbow(d, 32)),
  'mural-rainbow-r': hd((d) => rainbow(d, 0)),
  'mural-tree-u': hd((d) => {
    sky(d);
    d.r(14, 22, 6, 10, C.wood); d.r(14, 22, 2, 10, C.woodLight); d.r(18, 22, 2, 10, C.woodDark);
    d.r(16, 27, 1, 3, C.woodDark, 0.6);
    d.ellipse(17.5, 15.5, 12, 9, K.leafDark);
    d.ellipse(16.5, 14.5, 11, 8, K.leaf);
    d.ellipse(12, 11, 5, 3.6, K.leafLight);
    d.ellipse(21, 12.5, 3.5, 2.4, '#8cc47e');
    for (const [x, y] of [[9, 15], [13, 19], [20, 18], [24, 15], [17, 9], [22, 20]]) d.p(x, y, K.leafDark);
    for (const [x, y] of [[10, 17], [22, 11], [18, 19], [14, 13]]) { // apples
      d.r(x - 1, y - 1, 3, 3, K.coral); d.p(x - 1, y - 1, K.coralLight); d.p(x + 1, y + 1, K.coralDark);
    }
  }),
  'mural-giraffe-u': hd((d) => {
    sky(d);
    const body = '#e3b062', spot = '#b98745', light = '#efc98a', shade = '#c99a50', dark = '#8f6a35';
    d.r(13, 14, 8, 18, dark); // neck (continues into mural-giraffe-l below)
    d.r(14, 14, 6, 18, body); d.r(14, 14, 1, 18, light); d.r(18, 14, 2, 18, shade);
    for (let y = 15; y < 32; y += 3) d.r(12, y, 2, 2, '#a86f34'); // mane
    for (const [x, y] of [[13, 1], [18, 1]]) { d.r(x + 1, y + 2, 2, 5, shade); d.r(x, y, 4, 3, dark); d.r(x + 1, y, 2, 1, spot); } // horns
    d.r(9, 9, 4, 3, dark); d.r(10, 10, 2, 1, body); // ear
    d.r(11, 7, 14, 10, dark); d.r(21, 9, 7, 7, dark); // head and snout outline
    d.r(12, 8, 12, 8, body); d.r(22, 10, 5, 5, body);
    d.r(12, 8, 12, 1, light); d.r(12, 8, 1, 8, light);
    d.r(24, 12, 3, 3, '#d9a35a'); d.p(26, 12, dark); // muzzle and nostril
    d.r(18, 10, 2, 2, INK); d.p(18, 10, '#ffffff');
    for (const [x, y] of [[11, 7], [24, 7], [11, 16], [27, 9], [27, 15]]) d.p(x, y, K.paint); // rounded corners
    for (const [x, y, w, h] of [[15, 17, 3, 2], [16, 22, 3, 3], [14, 27, 3, 2], [17, 30, 2, 2], [13, 12, 2, 2]]) d.r(x, y, w, h, spot);
  }),
  'mural-hills-a': hd((d) => hills(d, 0)),
  'mural-hills-b': hd((d) => hills(d, 1)),
  'mural-tree-l': hd((d) => {
    hills(d, 0);
    d.r(12, 18, 10, 2, C.woodDark); d.r(13, 17, 8, 1, C.wood); // roots
    d.r(14, 0, 6, 18, C.wood); d.r(14, 0, 2, 18, C.woodLight); d.r(18, 0, 2, 18, C.woodDark);
    d.r(16, 4, 1, 3, C.woodDark, 0.6); d.r(17, 11, 1, 2, C.woodDark, 0.6);
    d.r(10, 20, 14, 1, K.leafDark, 0.6);
  }),
  'mural-giraffe-l': hd((d) => {
    hills(d, 1);
    const body = '#e3b062', spot = '#b98745', light = '#efc98a', shade = '#c99a50', dark = '#8f6a35';
    d.r(6, 9, 1, 6, dark); d.r(5, 14, 3, 3, '#6b4a2a'); // tail
    for (const x of [9, 13, 19, 23]) { d.r(x - 1, 16, 4, 6, dark); d.r(x, 16, 2, 5, x < 16 ? body : shade); }
    d.r(13, 0, 8, 8, dark); // neck from the tile above
    d.r(14, 0, 6, 9, body); d.r(14, 0, 1, 8, light); d.r(18, 0, 2, 8, shade);
    d.r(7, 7, 20, 11, dark); // body
    d.r(8, 8, 18, 9, body); d.r(8, 8, 18, 1, light); d.r(24, 9, 2, 8, shade); d.r(8, 16, 18, 1, shade);
    d.r(14, 7, 6, 2, body); d.r(14, 7, 1, 2, light); d.r(18, 7, 2, 2, shade);
    for (const [x, y] of [[7, 7], [26, 7], [7, 17], [26, 17]]) d.p(x, y, K.leafLight);
    for (const [x, y, w, h] of [[10, 10, 3, 2], [16, 12, 3, 2], [21, 9, 3, 2], [12, 14, 2, 2], [15, 2, 3, 2]]) d.r(x, y, w, h, spot);
    for (let y = 0; y < 7; y += 3) d.r(12, y, 2, 2, '#a86f34');
  }),
  'mural-elephant': hd((d) => {
    hills(d, 0);
    const g = '#9fabc0', gl = '#b9c3d4', gd = '#7d8aa2', go = '#5f6b82';
    line(d, 27, 7, 29, 12, go); d.r(28, 12, 2, 2, go); // tail
    for (const x of [11, 15, 21, 25]) { d.r(x, 12, 4, 9, go); d.r(x + 1, 12, 2, 8, x < 18 ? g : gd); d.r(x + 1, 19, 2, 1, gl); }
    d.ellipse(19, 9, 9.5, 6, go);
    d.ellipse(18.6, 8.6, 8.7, 5.2, g);
    d.ellipse(16, 6, 5, 1.8, gl);
    d.ellipse(19, 12.5, 7, 1.2, gd, 0.7);
    d.r(2, 9, 5, 8, go); d.r(3, 9, 3, 7, g); d.r(3, 16, 4, 2, go); d.p(4, 16, g); // trunk
    d.ellipse(7.5, 7, 5, 4.6, go);
    d.ellipse(7.2, 6.7, 4.2, 3.8, g);
    d.r(5, 4, 3, 1, gl);
    d.ellipse(11.5, 7.5, 3.4, 4.4, go); // ear
    d.ellipse(11.3, 7.3, 2.6, 3.6, gd);
    d.ellipse(11, 7.6, 1.4, 2.2, '#c9a3b5', 0.6);
    d.r(6, 5, 2, 2, INK); d.p(6, 5, '#ffffff');
    d.r(5, 10, 3, 1, '#f4f1e6'); // tusk
  }),
  'height-chart-u': hd((d) => {
    faceUpperHD(d);
    d.r(12, 8, 12, 24, '#0b0f1e', 0.12);
    [K.coral, K.orange, K.lemon, K.leaf, K.sky].forEach((c, i) => d.r(10, 6 + i * 6, 12, 6, c));
    d.r(10, 6, 12, 26, '#ffffff', 0.12);
    d.r(10, 6, 2, 26, '#ffffff', 0.3);
    d.r(21, 6, 1, 26, '#000000', 0.1);
    for (let y = 8; y < 32; y += 4) d.r(y % 12 === 8 ? 16 : 18, y, y % 12 === 8 ? 6 : 4, 1, INK, 0.5);
    ball(d, 16, 5, 6, 3.4, K.lemon, K.lemonDark); // sun on top
  }),
  'height-chart-l': hd((d) => {
    pedsLower(d);
    d.r(12, 0, 12, 22, '#0b0f1e', 0.12);
    [[K.sky, 0, 4], [K.grape, 4, 6], [K.coral, 10, 6], [K.orange, 16, 2]].forEach(([c, y, h]) => d.r(10, y, 12, h, c));
    d.r(10, 0, 12, 18, '#ffffff', 0.12);
    d.r(10, 0, 2, 18, '#ffffff', 0.3);
    d.r(21, 0, 1, 18, '#000000', 0.1);
    for (let y = 0; y < 18; y += 4) d.r(y % 12 === 8 ? 16 : 18, y, y % 12 === 8 ? 6 : 4, 1, INK, 0.5);
    d.r(10, 18, 12, 4, C.woodLight); d.r(10, 18, 12, 1, '#dcc09a'); d.r(10, 21, 12, 1, C.woodDark); // foot block
  }),
  'face-art': hd((d) => {
    faceUpperHD(d);
    // three children's drawings pinned up (simple shapes only)
    paper(d, 2, 8, 12, 12, K.coral);
    ball(d, 8, 13, 2.8, 2.8, K.lemon, K.lemonDark);
    d.r(4, 17, 8, 1, K.leaf); d.r(5, 18, 6, 1, K.leafDark, 0.6);
    paper(d, 16, 5, 14, 11, K.teal);
    d.ellipse(22, 11, 4, 2.4, K.coral); d.r(26, 9, 2, 5, K.coralDark); d.p(20, 10, INK); // fish
    d.ellipse(19, 8, 0.9, 0.9, K.sky); d.ellipse(18, 6.8, 0.6, 0.6, K.sky);
    paper(d, 10, 20, 12, 10, K.lemonDark);
    d.r(13, 25, 6, 4, K.orange); d.r(15, 26, 2, 3, K.teal); // little house
    line(d, 12, 25, 16, 22, K.coral); line(d, 16, 22, 20, 25, K.coral);
  }),

  // ---- props ----
  'peds-bed-head': hd((d) => {
    // mattress and sheet
    d.r(4, 6, 24, 26, '#9aa5b1');
    d.r(5, 6, 22, 26, C.white);
    d.r(5, 6, 1, 26, '#ffffff');
    d.r(25, 6, 2, 26, '#dce3ea');
    // rounded wooden headboard with a heart-shaped cut-out
    d.r(2, 1, 28, 6, K.orangeDark); d.r(4, 0, 24, 1, K.orangeDark);
    d.r(3, 2, 26, 4, K.orange); d.r(5, 1, 22, 1, K.orange);
    d.r(4, 2, 24, 1, K.orangeLight); d.r(3, 3, 1, 2, K.orangeLight);
    d.r(28, 3, 1, 3, tone(K.orange, -0.15));
    d.r(14, 2, 2, 2, K.peachLight); d.r(17, 2, 2, 2, K.peachLight); d.r(15, 3, 3, 2, K.peachLight); d.p(16, 5, K.peachLight);
    // pillow (rows 7-16: the game draws the patient's head here)
    d.r(8, 8, 17, 9, '#0b0f1e', 0.08);
    panel(d, 7, 7, 17, 9, '#ffffff', { outline: '#b8c3ce', dark: '#e2e8ee' });
    for (const [x, y] of [[10, 9], [15, 12], [20, 9], [12, 13], [19, 13]]) d.p(x, y, K.skyLight);
    d.r(7, 16, 17, 1, '#d5dce4');
    bedRail(d, 0, 13, 31, true);
    bedRail(d, 28, 13, 31, false);
  }),
  'peds-bed-foot': hd((d) => {
    softShadow(d, 18, 29, 16, 3, 0.25);
    d.r(4, 0, 24, 22, '#9aa5b1');
    d.r(5, 0, 22, 22, C.white);
    // patchwork quilt, with the sheet folded over at the top
    const quilt = [K.lemon, K.sky, K.coral, K.leafLight];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
      const c = quilt[(i + j) % 4];
      const x = 4 + i * 8, y = 4 + j * 6;
      d.r(x, y, 8, 6, c);
      d.r(x, y, 8, 1, tone(c, 0.22));
      for (let k = 1; k < 7; k += 2) d.p(x + k, y + 5, tone(c, -0.25)); // stitching
    }
    d.r(4, 1, 24, 3, '#ffffff'); d.r(4, 3, 24, 1, '#c9d3dc');
    d.r(4, 4, 1, 18, '#ffffff', 0.25); d.r(26, 4, 2, 18, '#0b0f1e', 0.1);
    // footboard
    panel(d, 2, 21, 28, 7, K.orange, { outline: K.orangeDark, light: K.orangeLight });
    for (const x of [9, 16, 23]) d.ellipse(x, 24.5, 1.4, 1.4, K.peachLight);
    for (const x of [4, 25]) { d.r(x, 28, 3, 3, '#2a2f38'); d.p(x + 1, 28, '#5b6470'); }
    bedRail(d, 0, 0, 13, true);
    bedRail(d, 28, 0, 13, false);
  }),
  'crib-head': hd((d) => {
    d.r(4, 6, 24, 26, '#c9cfd6');
    d.r(5, 6, 22, 26, '#f8f6f0');
    d.r(25, 6, 2, 26, '#e6e3da');
    panel(d, 0, 0, 32, 8, C.woodLight, { outline: C.woodDark, light: '#dcc09a' });
    for (let x = 5; x < 27; x += 4) { d.r(x, 2, 2, 4, C.woodDark); d.p(x, 2, C.woodDeep); }
    d.r(10, 9, 13, 7, '#0b0f1e', 0.08);
    panel(d, 9, 8, 13, 7, '#ffffff', { outline: '#b8c3ce', dark: '#e2e8ee' });
    d.r(9, 16, 14, 1, '#d5dce4');
    cribSide(d, 0, 8, 24);
    cribSide(d, 28, 8, 24);
  }),
  'crib-foot': hd((d) => {
    softShadow(d, 18, 30, 16, 2.5, 0.25);
    d.r(4, 0, 24, 22, '#f8f6f0');
    // sky-blue baby blanket with little stars
    d.r(4, 0, 24, 20, K.skyLight); d.r(4, 0, 24, 1, '#d4eaf6');
    for (const [x, y] of [[8, 4], [18, 6], [12, 12], [22, 14], [7, 16]]) {
      d.p(x, y - 1, '#ffffff'); d.r(x - 1, y, 3, 1, '#ffffff'); d.p(x, y + 1, '#ffffff');
    }
    for (const [x, y] of [[14, 3], [24, 8], [17, 17]]) d.p(x, y, K.lemonLight);
    d.r(26, 0, 2, 20, K.sky); d.r(4, 18, 24, 2, K.sky);
    cribSide(d, 0, 0, 26);
    cribSide(d, 28, 0, 26);
    panel(d, 0, 21, 32, 7, C.woodLight, { outline: C.woodDark, light: '#dcc09a' });
    for (let x = 5; x < 27; x += 4) d.r(x, 23, 2, 3, C.woodDark);
    for (const x of [2, 26]) d.r(x, 28, 4, 4, C.woodDeep);
  }),
  'parent-sleeper': hd((d) => {
    // fold-out chair bed for a parent, with a folded blanket and pillow
    softShadow(d, 18, 28, 15, 3);
    panel(d, 4, 2, 24, 16, K.teal, { outline: K.tealDark, light: K.tealLight });
    for (const x of [10, 16, 22]) d.r(x, 11, 1, 1, K.tealDark);
    panel(d, 2, 14, 28, 10, K.teal, { outline: K.tealDark, light: K.tealLight });
    panel(d, 1, 12, 5, 12, tone(K.teal, -0.08), { outline: K.tealDark, light: K.tealLight });
    panel(d, 26, 12, 5, 12, tone(K.teal, -0.08), { outline: K.tealDark, light: K.tealLight });
    panel(d, 10, 4, 12, 7, '#ffffff', { outline: '#b8c3ce', dark: '#e2e8ee' }); // pillow
    d.r(9, 16, 15, 6, '#0b0f1e', 0.12);
    panel(d, 8, 15, 15, 6, K.lemon, { outline: K.lemonDark, light: K.lemonLight }); // folded blanket
    d.r(9, 18, 13, 1, K.lemonDark, 0.5);
    for (const x of [4, 26]) d.r(x, 24, 2, 4, C.woodDeep);
  }),
  'toy-chest': hd((d) => {
    softShadow(d, 18, 29, 15, 2.5);
    panel(d, 2, 9, 28, 4, C.woodLight, { outline: C.woodDeep, light: '#dcc09a' }); // back rim
    d.r(3, 12, 26, 4, C.woodDeep); // inside
    ball(d, 10, 11, 4.5, 4.5, K.coral);
    d.r(7, 11, 7, 1, '#ffffff', 0.6);
    cube(d, 16, 5, 9, K.lemon, (x, y) => d.ellipse(x, y, 1.4, 1.4, '#ffffff', 0.85));
    panel(d, 2, 15, 28, 13, C.wood, { outline: C.woodDeep, light: C.woodLight }); // front
    d.r(3, 15, 26, 1, '#dcc09a');
    panel(d, 5, 18, 9, 7, K.sky, { outline: K.skyDark, light: K.skyLight });
    panel(d, 18, 18, 9, 7, K.leaf, { outline: K.leafDark, light: K.leafLight });
    d.r(9, 20, 1, 3, '#ffffff'); d.r(8, 21, 3, 1, '#ffffff'); // painted star
    d.ellipse(22.5, 21.5, 1.6, 1.6, K.lemonLight); // painted sun
    for (const x of [3, 27]) d.r(x, 26, 2, 1, C.steelDark);
  }),
  'kid-table': hd((d) => {
    softShadow(d, 18, 28, 15, 3);
    for (const x of [4, 26]) { d.r(x, 22, 2, 6, C.woodDark); d.p(x, 22, C.wood); }
    panel(d, 2, 8, 28, 13, C.woodLight, { outline: C.woodDark, light: '#dcc09a' });
    d.r(2, 20, 28, 4, C.wood); d.r(3, 20, 26, 1, tone(C.wood, 0.12)); d.r(2, 23, 28, 1, C.woodDark);
    d.r(2, 20, 1, 4, C.woodDark); d.r(29, 20, 1, 4, C.woodDark);
    // drawing paper
    d.r(7, 11, 12, 8, '#0b0f1e', 0.1);
    panel(d, 6, 10, 12, 8, '#fbf8f0', { outline: '#d7cfbd' });
    d.ellipse(15, 12.5, 1.5, 1.5, K.lemon);
    d.r(8, 14, 4, 3, K.coral); line(d, 7, 14, 10, 11, K.coralDark); line(d, 10, 11, 12, 13, K.coralDark);
    d.r(7, 16, 10, 1, K.leaf);
    // crayons
    for (const [x, y, c] of [[20, 11, K.coral], [21, 14, K.leaf], [20, 17, K.grape]]) {
      d.r(x, y, 6, 2, c); d.r(x + 6, y, 1, 2, tone(c, -0.3)); d.r(x + 2, y, 2, 2, '#ffffff', 0.35);
    }
  }),
  'kid-chair-a': hd((d) => kidChair(d, K.coral, K.coralLight, K.coralDark)),
  'kid-chair-b': hd((d) => kidChair(d, K.teal, K.tealLight, K.tealDark)),
  blocks: hd((d) => {
    softShadow(d, 18, 27, 13, 3);
    cube(d, 4, 16, 10, K.sky, (x, y) => d.ellipse(x, y, 1.8, 1.8, '#ffffff', 0.85));
    cube(d, 14, 16, 10, K.coral, (x, y) => { d.r(x - 2, y - 1, 4, 1, '#ffffff', 0.85); d.r(x - 1, y, 2, 2, '#ffffff', 0.85); });
    cube(d, 8, 7, 10, K.lemon, (x, y) => { d.r(x - 1, y - 2, 2, 4, '#ffffff', 0.85); d.r(x - 2, y - 1, 4, 2, '#ffffff', 0.85); });
    cube(d, 23, 21, 6, K.leaf);
  }),
  beanbag: hd((d) => {
    softShadow(d, 18, 26, 13, 4, 0.25);
    d.ellipse(17, 18, 13, 9.6, K.orangeDark);
    d.ellipse(16.4, 17.4, 12.2, 8.8, K.orange);
    d.ellipse(13, 14, 6, 4, K.orangeLight);
    d.ellipse(18, 19.5, 6, 3, tone(K.orange, -0.08)); // dent where you sit
    line(d, 16, 21, 22, 20, K.orangeDark, 0.55); line(d, 20, 23, 25, 21, K.orangeDark, 0.45);
    d.r(10, 12, 3, 1, '#fbd3a7');
  }),
  wagon: hd((d) => {
    softShadow(d, 18, 28, 15, 3);
    d.r(0, 19, 5, 2, C.steelDark); d.r(0, 19, 5, 1, C.steel); // handle
    d.r(0, 11, 2, 10, C.steelDark); d.r(0, 11, 1, 10, C.steel);
    d.r(0, 9, 3, 3, '#3a3f4a');
    panel(d, 4, 10, 26, 4, K.coral, { outline: K.coralDark, light: K.coralLight }); // back rim
    d.r(5, 13, 24, 4, tone(K.coral, -0.3)); // inside
    ball(d, 12, 13, 4, 4, K.sky);
    cube(d, 18, 7, 8, K.leaf);
    panel(d, 4, 16, 26, 8, K.coral, { outline: K.coralDark, light: K.coralLight }); // front
    d.r(6, 19, 22, 1, '#ffffff', 0.5);
    for (const x of [10, 24]) { ball(d, x, 25.5, 3.6, 3.6, '#3a3f4a', '#1f2633'); d.ellipse(x, 25.5, 1.2, 1.2, C.steel); }
  }),
  'infant-scale': hd((d) => {
    // baby scale with a curved tray on a small cart
    softShadow(d, 18, 29, 14, 2.5);
    for (const x of [6, 24]) d.r(x, 25, 2, 3, C.steelDark);
    for (const x of [4, 24]) { d.r(x, 28, 4, 3, '#3a3f4a'); d.p(x + 1, 28, '#6b7682'); }
    panel(d, 4, 17, 24, 9, C.steel, { outline: C.steelDark, light: C.steelLight });
    panel(d, 10, 19, 12, 5, C.screen, { outline: '#11151c' });
    for (const x of [12, 15, 18]) d.r(x, 21, 2, 1, C.screenGlow);
    d.ellipse(16, 11.5, 14.5, 6.5, K.skyDark);
    d.ellipse(16, 11, 13.5, 5.5, '#e8f2f8');
    d.ellipse(16, 12, 10.5, 3.5, K.skyLight);
    d.ellipse(13, 9.5, 6, 1.4, '#ffffff', 0.8);
    d.r(5, 17, 22, 1, '#0b0f1e', 0.15);
  }),
  'stand-scale': hd((d) => {
    softShadow(d, 18, 29, 12, 2.5);
    panel(d, 6, 21, 20, 8, C.steel, { outline: C.steelDark, light: C.steelLight }); // platform
    d.r(8, 23, 16, 4, '#3a3f4a', 0.3);
    for (let x = 9; x < 24; x += 3) d.r(x, 23, 1, 4, '#3a3f4a', 0.25);
    d.r(14, 6, 4, 16, C.steelDark); d.r(14, 6, 1, 16, C.steelLight); d.r(15, 6, 1, 16, C.steel); // column
    for (let y = 9; y < 21; y += 3) d.p(17, y, '#ffffff', 0.6);
    panel(d, 8, 1, 16, 7, C.white, { outline: C.steelDark }); // head with a readout
    d.r(10, 3, 9, 3, C.screen); d.r(11, 4, 6, 1, C.screenGlow);
    d.p(21, 4, '#d94b4b');
  }),
  easel: hd((d) => {
    softShadow(d, 18, 29, 11, 2.5);
    d.r(16, 18, 2, 10, C.wood); // back leg
    for (const [x0, x1] of [[8, 4], [24, 28]]) { line(d, x0, 18, x1, 29, C.woodDark); line(d, x0 + 1, 18, x1 + 1, 29, C.woodDark); }
    d.r(14, 0, 4, 3, C.woodDark);
    panel(d, 4, 2, 24, 18, '#fbf8f0', { outline: C.woodDark, light: '#ffffff', dark: '#ebe5d6' });
    const v = clip(d, 5, 3, 26, 18);
    v.ellipse(21, 7, 2.8, 2.8, K.lemon);
    v.ellipse(10, 19, 10, 6, K.leafLight);
    v.ellipse(23, 20, 8, 5, K.leaf);
    v.r(9, 9, 6, 5, K.coral); v.r(11, 11, 2, 3, K.grape);
    line(d, 8, 9, 12, 6, K.coralDark); line(d, 12, 6, 16, 9, K.coralDark);
    d.r(3, 20, 26, 3, C.woodLight); d.r(3, 20, 26, 1, '#dcc09a'); d.r(3, 22, 26, 1, C.woodDark); // tray
    d.r(6, 20, 5, 1, K.sky); d.r(13, 20, 3, 1, K.coral);
  }),
  'book-bin': hd((d) => {
    softShadow(d, 18, 29, 15, 2.5);
    panel(d, 2, 8, 28, 20, C.woodDark, { outline: C.woodDeep, light: C.woodLight });
    // picture books standing face-out in the top slot
    const covers = [[K.sky, K.lemon], [K.coral, '#fbf8f0'], [K.leaf, K.coral], [K.grape, K.lemonLight]];
    covers.forEach(([c, mark], i) => {
      const x = 4 + i * 6, y = 4 + (i % 2) * 2;
      panel(d, x, y, 6, 12, c, { outline: tone(c, -0.45) });
      d.ellipse(x + 3, y + 4, 1.4, 1.4, mark);
      d.r(x + 1, y + 8, 4, 1, '#ffffff', 0.45);
    });
    d.r(2, 15, 28, 3, C.wood); d.r(3, 15, 26, 1, C.woodLight); d.r(2, 17, 28, 1, C.woodDeep);
    // lower cubby with spines
    d.r(4, 18, 24, 8, C.woodDeep);
    for (const [x, w, h, c] of [[5, 3, 7, K.teal], [8, 2, 6, K.orange], [10, 3, 7, K.sky], [14, 2, 5, K.lemon], [17, 3, 7, K.coral], [21, 2, 6, K.grape], [24, 3, 7, K.leaf]]) {
      d.r(x, 26 - h, w, h, c); d.r(x, 26 - h, 1, h, tone(c, 0.2)); d.r(x, 28 - h, w, 1, tone(c, -0.3));
    }
    d.r(2, 26, 28, 2, C.woodDeep);
  }),
  rocker: hd((d) => {
    // rocking horse: rounded body on a curved base
    softShadow(d, 17, 29, 14, 2.5);
    for (let x = 2; x <= 29; x++) {
      const y = Math.round(26 - 3.5 * (1 - ((x - 15.5) / 14) ** 2));
      d.r(x, y, 1, 2, C.woodDark); d.p(x, y, C.wood);
    }
    const coat = K.peach, shade = '#c98d5c';
    for (const x of [8, 20]) { d.r(x, 17, 3, 7, shade); d.r(x, 17, 1, 6, coat); }
    d.r(3, 12, 4, 2, K.orangeDark); d.r(2, 14, 3, 3, K.orangeDark); d.p(3, 13, K.orange); // tail
    d.ellipse(15, 15.5, 9.5, 4.5, shade);
    d.ellipse(14.6, 15, 8.8, 3.8, coat);
    d.ellipse(12, 13.4, 5, 1.4, K.peachLight);
    d.ellipse(21, 10, 3, 5, shade); d.ellipse(20.7, 9.7, 2.3, 4.3, coat); // neck
    d.ellipse(24.5, 6, 4.5, 3, shade); d.ellipse(24.2, 5.6, 3.8, 2.4, coat); // head
    d.ellipse(28, 6.5, 1.6, 1.6, '#d9a070'); d.p(29, 6, '#8a5a3a');
    d.r(22, 1, 2, 3, shade);
    line(d, 21, 2, 18, 12, K.orangeDark); line(d, 22, 3, 19, 12, K.orange); // mane
    d.r(24, 5, 2, 2, INK); d.p(24, 5, '#ffffff');
    panel(d, 11, 10, 7, 5, K.coral, { outline: K.coralDark, light: K.coralLight }); // saddle
  }),
  balloons: hd((d) => {
    softShadow(d, 17, 29, 5, 1.6);
    for (const [x, y] of [[16, 14], [10, 16], [22, 17]]) line(d, 16, 25, x, y, '#8a8f99');
    balloon(d, 16, 7, K.lemon);
    balloon(d, 10, 9, K.coral);
    balloon(d, 22, 10, K.sky);
    panel(d, 13, 25, 7, 4, C.steelDark, { outline: '#525c69', light: C.steel }); // weight
  }),
  ...pictureArtHD('fish-tank', 2, 2, aquariumSceneHD),
};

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
