// Lobby (ground floor, "L"): the hospital's front hall. A public area: no attending, no beds.
// Run:  node scripts/floors/lobby.mjs
// Output: public/assets/maps/lobby-floor.tmj and public/assets/tiles/lobby-props.png
//
// Layout. North side (rows 0-9): Gift Shop (room, door in the lobby wall) | Elevator alcove (two cars,
// floor directory) | Café alcove (counter, menu board). Main hall (rows 10-23): waiting area (west),
// information desk, indoor trees and benches along the entrance runner, café tables (east), security
// podium and wheelchairs by the doors. Row 24: glass front wall; the main doors (x 20-23) lead out to
// the campus (content/floors/campus.json).

import { createFloor } from '../lib/floor-kit.mjs';
import { C, hd, rand } from '../lib/pixels.mjs';
import { ball, line, panel, softShadow, speckle, tone, vgrad } from '../lib/hd.mjs';
import { faceLowerHD, faceUpperHD } from '../art/hospital-hd.mjs';
import { picture, pictureArtHD, pictureTiles } from '../lib/pictures.mjs';

// ---------------------------------------------------------------------------------------------
// Lobby tiles (lobby-props.png). APPEND ONLY once the map uses them. [name, blocks?]
// ---------------------------------------------------------------------------------------------
const TILES = [
  // floors
  ['lobby-floor', false],
  ['lobby-floor-b', false],
  ['runner-l', false],
  ['runner-r', false],
  ['cafe-floor', false],
  ['gift-floor', false],
  ['entrance-door', false],
  // walls
  ['lobby-face-lower', true],
  ['storefront', true],
  ['gift-glass-upper', true],
  ['gift-glass-lower', true],
  ['gift-sign', true],
  ['dir-l', true],
  ['dir-m', true],
  ['dir-r', true],
  ['menu-l', true],
  ['menu-m', true],
  ['menu-r', true],
  ['wall-tv', true],
  ['crest', true],
  ['cafe-shelf', true],
  ['gift-shelf-face', true],
  // props
  ['info-desk-l', true],
  ['info-desk-m', true],
  ['info-desk-pc', true],
  ['info-desk-r', true],
  ['cafe-counter', true],
  ['pastry-case', true],
  ['espresso', true],
  ['register', true],
  ['cafe-table', true],
  ['cafe-chair-l', true],
  ['cafe-chair-r', true],
  ['flower-shelf', true],
  ['balloon-stand', true],
  ['plush-shelf', true],
  ['card-rack', true],
  ['gift-counter', true],
  ['planter-l', true],
  ['planter-r', true],
  ['ftree-tl', false],
  ['ftree-tr', false],
  ['ftree-bl', false],
  ['ftree-br', false],
  ['bench-l', true],
  ['bench-r', true],
  ['sanitizer-stand', true],
  ['kiosk', true],
  ['podium', true],
  ['stanchion', true],
  ['umbrella-stand', true],
  // the hanging sign over the information desk (5x1, on the Above layer; the word is a map label)
  ...pictureTiles('info-sign', 5, 1, false),
];

const L = {
  stone: '#e4ddd0', stoneB: '#d9d0c0', vein: '#c8bda9', gold: '#c9a24a', goldLight: '#e6c877', goldDark: '#8f7129',
  navy: '#2d4a6b', navyLight: '#46698f', navyDark: '#1f3550',
  panel: '#a07c56', panelDark: '#8f6d4a', panelDeep: '#6b5440',
};

/** A painter moved by (ox, oy): lets one big drawing be cut into tiles (all the usual tools work). */
function shifted(d, ox, oy) {
  return {
    p: (x, y, c, a) => d.p(x - ox, y - oy, c, a),
    r: (x, y, w, h, c, a) => d.r(x - ox, y - oy, w, h, c, a),
    box: (x, y, w, h, c, a) => d.box(x - ox, y - oy, w, h, c, a),
    ellipse: (cx, cy, rx, ry, c, a) => d.ellipse(cx - ox, cy - oy, rx, ry, c, a),
    erase: (x, y) => d.erase(x - ox, y - oy),
  };
}
/** Tile (c, r) of a drawing that spans several tiles (32 px per tile). */
const part = (scene, c, r) => hd((d) => scene(shifted(d, c * 32, r * 32)));

/** Tiny 3x5 letters for signs. */
const GLYPHS = {
  G: ['011', '100', '101', '101', '011'],
  I: ['111', '010', '010', '010', '111'],
  F: ['111', '100', '110', '100', '100'],
  T: ['111', '010', '010', '010', '010'],
  S: ['011', '100', '010', '001', '110'],
};
function word(d, x, y, text, col) {
  for (const ch of text) {
    GLYPHS[ch].forEach((row, j) => [...row].forEach((on, i) => on === '1' && d.p(x + i, y + j, col)));
    x += 4;
  }
}

/** A line of small "words" (text seen from a distance): 2px-tall blocks with gaps. */
function textLine(d, x, y, w, col, seed, alpha = 1) {
  const rnd = rand(seed);
  let i = x;
  while (i < x + w - 1) {
    const len = Math.min(2 + Math.floor(rnd() * 5), x + w - i);
    d.r(i, y, len, 1, col, alpha);
    d.r(i, y + 1, len, 1, col, alpha * 0.55);
    i += len + 1 + (rnd() < 0.3 ? 1 : 0);
  }
}

// ---- floors ----------------------------------------------------------------------------------
/** Polished stone slab with soft veins and a lit top-left edge. */
function stone(d, base, seed) {
  d.r(0, 0, 32, 32, base);
  speckle(d, 1, 1, 30, 30, [tone(base, -0.04), tone(base, 0.06)], 40, seed, 0.8);
  const rnd = rand(seed * 13 + 1);
  for (let k = 0; k < 1; k++) {
    let x = 4 + Math.floor(rnd() * 22);
    for (let y = 4; y < 27; y++) {
      if (rnd() < 0.4) x += rnd() < 0.5 ? -1 : 1;
      x = Math.max(2, Math.min(29, x));
      d.p(x, y, L.vein, 0.32);
      if (rnd() < 0.3) d.p(x + 1, y, '#f3eee5', 0.35);
    }
  }
  for (let i = 0; i < 6; i++) d.r(6 + i, 14 - i, 3, 1, '#ffffff', 0.08); // polish reflection
  d.r(0, 0, 32, 1, '#f5f1e9', 0.9);
  d.r(0, 0, 1, 32, '#f5f1e9', 0.9);
  d.r(0, 30, 32, 1, tone(base, -0.05), 0.6);
  d.r(30, 0, 1, 32, tone(base, -0.05), 0.6);
  d.r(0, 31, 32, 1, L.vein);
  d.r(31, 0, 1, 32, L.vein);
}

/** Long carpet runner (left or right half): navy weave, gold border, a diamond on the centre line. */
function runner(d, left) {
  d.r(0, 0, 32, 32, L.navy);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if ((x + y * 2) % 5 === 0) d.p(x, y, L.navyLight, 0.22);
  speckle(d, 0, 0, 32, 32, [L.navyLight, L.navyDark], 46, left ? 41 : 43, 0.6);
  const X = (x, w = 1) => (left ? x : 32 - x - w);
  d.r(X(0, 2), 0, 2, 32, L.navyDark); // outer edge
  d.r(X(2, 4), 0, 4, 32, L.gold);
  d.r(X(2), 0, 1, 32, left ? L.goldLight : L.goldDark);
  d.r(X(5), 0, 1, 32, left ? L.goldDark : L.goldLight);
  d.r(X(6), 0, 1, 32, L.navyDark);
  for (let y = 2; y < 32; y += 8) d.r(X(3, 2), y, 2, 2, L.goldDark, 0.7); // stitched dots in the border
  // diamond centred on the seam between the halves (x = 32 of the left tile, 0 of the right)
  const cx = left ? 32 : 0;
  for (let dy = -7; dy <= 7; dy++) {
    const half = 7 - Math.abs(dy);
    for (let dx = -half; dx < half; dx++) {
      const edge = dx === -half || dx === half - 1;
      d.p(cx + dx, 16 + dy, edge ? L.gold : '#385a80', edge ? 0.85 : 1);
    }
  }
  d.r(cx - 1, 15, 2, 2, L.goldLight);
  for (const y of [0, 31]) d.p(cx - 1, y, L.gold, 0.6), d.p(cx, y, L.gold, 0.6);
}

/** Café floor: warm wooden planks, 8px wide, joints staggered row by row. */
function cafeFloor(d) {
  const tones = ['#b88a5e', '#b08258', '#bf9064', '#ab7d52'];
  const cuts = [10, 26, 4, 18];
  const rnd = rand(17);
  for (let row = 0; row < 4; row++) {
    const y = row * 8;
    const c = tones[row];
    d.r(0, y, 32, 8, c);
    d.r(0, y, 32, 1, tone(c, 0.16));
    d.r(0, y + 7, 32, 1, '#8a6240');
    for (let g = 0; g < 2; g++) {
      const gy = y + 2 + Math.floor(rnd() * 4);
      const gx = Math.floor(rnd() * 24);
      d.r(gx, gy, 5 + Math.floor(rnd() * 8), 1, tone(c, -0.08), 0.6);
    }
    const x = cuts[row];
    d.r(x, y + 1, 1, 6, '#8a6240');
    d.r(x + 1, y + 1, 1, 6, tone(c, 0.12), 0.8);
  }
  speckle(d, 0, 0, 32, 32, ['#a27650', '#c99c6e'], 10, 19, 0.5);
}

function giftFloor(d) {
  for (const [qx, qy] of [[0, 0], [16, 0], [0, 16], [16, 16]]) {
    const c = (qx + qy) % 32 ? '#e9d8dd' : '#f2e4e8';
    d.r(qx, qy, 16, 16, c);
    d.r(qx, qy, 16, 1, '#fbf1f4', 0.9);
    d.r(qx, qy, 1, 16, '#fbf1f4', 0.9);
    d.r(qx, qy + 15, 16, 1, '#d6c0c6');
    d.r(qx + 15, qy, 1, 16, '#d6c0c6');
  }
  speckle(d, 1, 1, 30, 30, ['#e2ccd2', '#f8eef1'], 18, 23, 0.8);
}

function entranceDoor(d) {
  // the open sliding door: a grate mat in the floor, the door track above
  d.r(0, 0, 32, 32, '#5d6773');
  for (let y = 7; y < 31; y += 4) {
    d.r(3, y, 26, 2, '#3a414b');
    d.r(3, y + 2, 26, 1, '#7d8794', 0.6);
  }
  d.r(0, 0, 32, 5, C.steelLight);
  d.r(0, 0, 32, 1, '#ffffff');
  d.r(0, 3, 32, 1, C.steel);
  d.r(0, 5, 32, 1, C.steelDark);
  d.r(0, 6, 32, 1, '#2a313d', 0.6);
  for (const x of [0, 30]) d.r(x, 0, 2, 32, C.steelDark);
  d.r(1, 0, 1, 32, C.steel);
  d.r(2, 7, 1, 25, '#000000', 0.15);
}

// ---- walls -----------------------------------------------------------------------------------
/** Lower wall face with warm wood panelling (rows 6-21) above the baseboard. */
function lobbyLower(d) {
  faceLowerHD(d);
  d.r(0, 6, 32, 16, L.panel);
  speckle(d, 0, 8, 32, 13, ['#956f4b', '#ab8760'], 24, 29, 0.7);
  d.r(0, 6, 32, 2, '#c29c72'); // rail
  d.r(0, 6, 32, 1, '#d8b68a');
  d.r(0, 8, 32, 1, L.panelDeep);
  for (const x of [2, 18]) {
    d.r(x, 11, 12, 8, L.panelDark);
    d.r(x, 11, 12, 1, L.panelDeep);
    d.r(x, 11, 1, 8, L.panelDeep);
    d.r(x, 18, 12, 1, '#b48f67');
    d.r(x + 11, 12, 1, 7, '#b48f67');
    d.r(x + 2, 13, 7, 1, '#9a7650', 0.7);
  }
  d.r(0, 20, 32, 1, '#7a5c3e');
  d.r(0, 21, 32, 1, L.panelDeep);
}

/** Big glass panel in a wall face (the gift-shop front). */
function glassFace(d, upper) {
  if (upper) faceUpperHD(d);
  else lobbyLower(d);
  const y0 = upper ? 8 : 0;
  const y1 = upper ? 32 : 22;
  vgrad(d, 2, y0, 28, y1 - y0, upper ? '#b9d8e6' : '#a6c9da', upper ? '#a6c9da' : '#95bccf');
  // goods behind the glass
  if (upper) {
    d.r(2, 27, 28, 2, '#d8c6cb', 0.7); // a display shelf
    for (const [x, c] of [[9, '#e07aa0'], [15, '#f2c94c'], [21, '#b39ddb']]) {
      d.r(x, 18, 1, 9, '#5f8a4a', 0.7);
      d.ellipse(x, 16, 3, 3, c, 0.8);
      d.p(x - 1, 15, '#ffffff', 0.5);
    }
    d.r(24, 22, 4, 5, '#e85d5d', 0.6);
  } else {
    d.r(5, 6, 8, 8, '#d9a3a3', 0.75);
    d.r(5, 9, 8, 1, '#f5f7f9', 0.6);
    d.r(8, 6, 1, 8, '#f5f7f9', 0.6);
    d.r(17, 8, 9, 6, '#8fc7c2', 0.75);
    d.r(2, 14, 28, 2, '#d8c6cb', 0.6);
  }
  // glare streaks
  for (let k = 0; k < 7; k++) d.r(5 + k, y0 + 12 - k, 2, 1, '#ffffff', 0.55);
  for (let k = 0; k < 4; k++) d.p(12 + k, y0 + 12 - k, '#ffffff', 0.35);
  d.r(2, y0, 28, 1, '#ffffff', 0.25);
  // aluminium frame
  for (const x of [0, 30]) {
    d.r(x, y0, 2, y1 - y0, C.steelDark);
  }
  d.r(1, y0, 1, y1 - y0, C.steel);
  if (upper) {
    d.r(0, 7, 32, 2, C.steelDark);
    d.r(0, 7, 32, 1, C.steel);
  } else {
    d.r(0, 20, 32, 2, C.steelDark);
    d.r(0, 20, 32, 1, C.steel);
  }
}

/** Wall board across 3 tiles (part 0..2): a gold frame on rows 6-27; lines() fills the inside. */
function board(d, part, bg, lines) {
  faceUpperHD(d);
  const x0 = part === 0 ? 4 : 0;
  const x1 = part === 2 ? 28 : 32;
  d.r(x0 + 1, 8, x1 - x0, 21, '#0b0f1e', 0.16);
  d.r(x0, 6, x1 - x0, 22, bg);
  vgrad(d, x0, 8, x1 - x0, 18, tone(bg, 0.06), bg);
  d.r(x0, 6, x1 - x0, 2, L.gold);
  d.r(x0, 6, x1 - x0, 1, L.goldLight);
  d.r(x0, 26, x1 - x0, 2, L.gold);
  d.r(x0, 27, x1 - x0, 1, L.goldDark);
  if (part === 0) {
    d.r(4, 6, 2, 22, L.gold);
    d.r(4, 6, 1, 22, L.goldLight);
  }
  if (part === 2) {
    d.r(26, 6, 2, 22, L.gold);
    d.r(27, 6, 1, 22, L.goldDark);
  }
  lines(x0, x1);
}

// ---- props -----------------------------------------------------------------------------------
/** A piece of the information desk (l, m, r): stone top, wood front with gold trim and panels. */
function deskPiece(d, kind) {
  const left = kind === 'l' ? 6 : 0;
  const right = kind === 'r' ? 26 : 32;
  const w = right - left;
  softShadow(d, (left + right) / 2 + 2, 29, w / 2 + 2, 2);
  d.r(left, 8, w, 6, '#e8e2d6'); // stone top
  d.r(left, 8, w, 1, '#f8f5ee');
  speckle(d, left, 9, w, 4, ['#d9d0c0', '#f3eee5'], 8, kind.charCodeAt(0), 0.8);
  d.r(left, 13, w, 1, '#c8bda9');
  d.r(left, 14, w, 13, L.panelDark); // wood front
  d.r(left, 14, w, 1, L.panelDeep);
  d.r(left, 15, w, 2, L.gold);
  d.r(left, 15, w, 1, L.goldLight);
  for (let x = 3; x < 32; x += 8) {
    if (x < left + 2 || x + 5 > right - 2) continue;
    d.r(x, 19, 5, 6, L.panel);
    d.r(x, 19, 5, 1, L.panelDeep);
    d.r(x, 19, 1, 6, L.panelDeep);
    d.r(x + 1, 24, 4, 1, '#b48f67');
  }
  d.r(left, 26, w, 2, '#5d4532');
  if (kind === 'l') {
    d.r(6, 8, 2, 20, L.panelDeep);
    d.r(6, 8, 1, 6, '#c8bda9');
  }
  if (kind === 'r') {
    d.r(24, 8, 2, 20, '#4f3a28');
    d.r(25, 8, 1, 6, '#b5aa96');
  }
}

/** The café counter: dark stone top and a slatted wooden front. */
function cafeCounterBase(d) {
  softShadow(d, 18, 29, 17, 2);
  d.r(0, 12, 32, 4, '#3a3a40');
  d.r(0, 12, 32, 1, '#5d5d66');
  d.r(0, 15, 32, 1, '#26262b');
  d.r(0, 16, 32, 12, '#7a5236');
  for (let x = 1; x < 32; x += 4) {
    d.r(x, 17, 2, 9, '#8f6444');
    d.r(x, 17, 1, 9, '#a3754f');
    d.r(x + 2, 17, 1, 9, '#5d3f2a', 0.8);
  }
  d.r(0, 16, 32, 1, '#5d3f2a');
  d.r(0, 26, 32, 2, '#4a3222');
}

/** A café chair seen from the side, facing the table (backrest on the outer side). */
function chairSide(d, left) {
  const X = (x, w = 1) => (left ? x : 32 - x - w);
  softShadow(d, 17, 29, 9, 2);
  // legs
  d.r(X(9, 2), 21, 2, 7, '#2a313d');
  d.r(X(20, 2), 21, 2, 7, '#2a313d');
  d.r(X(10), 21, 1, 6, '#55606f');
  // seat
  d.r(X(7, 17), 17, 17, 4, '#55606f');
  d.r(X(7, 17), 17, 17, 1, '#7d8898');
  d.r(X(7, 17), 20, 17, 1, '#3b4455');
  // backrest (outer side)
  d.r(X(6, 4), 5, 4, 15, '#3b4455');
  d.r(X(6, 4), 5, 4, 1, '#6d7888');
  d.r(left ? 6 : 25, 6, 1, 13, '#6d7888');
  d.r(X(6, 4), 10, 4, 1, '#2a313d');
}

/** A 2x2 leafy crown (64x64), centred on the shared corner of its four tiles; a bit of trunk below. */
function crownScene(P) {
  P.r(29, 44, 6, 20, '#6b4a30');
  P.r(29, 44, 2, 20, '#8a6545');
  P.r(33, 44, 2, 20, '#5d3f2a');
  P.ellipse(33, 35, 29, 27, '#24572f');
  P.ellipse(32, 33, 29, 27, '#2f6f3c');
  P.ellipse(31, 32, 26.5, 24.5, '#3f8f4f');
  const rnd = rand(29);
  const blobs = [];
  for (let i = 0; i < 80; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 22;
    blobs.push([Math.cos(a) * r, Math.sin(a) * r * 0.92, 2.2 + rnd() * 1.8]);
  }
  blobs.sort((p, q) => p[1] - q[1]);
  for (const [bx, by, br] of blobs) {
    const x = 31 + bx;
    const y = 32 + by;
    const light = -bx - by;
    const c = light > 14 ? '#62b06f' : light > 0 ? '#4f9f5c' : light > -14 ? '#3f8f4f' : '#357a43';
    P.ellipse(x + 0.6, y + 0.8, br, br, '#2f6f3c', 0.9);
    P.ellipse(x, y, br - 0.6, br - 0.6, c);
    P.p(Math.round(x - br * 0.4), Math.round(y - br * 0.4), light > 0 ? '#86c26c' : '#4f9f5c');
  }
  P.ellipse(22, 22, 9, 7, '#9ad27e', 0.18);
  P.ellipse(36, 50, 18, 6, '#0b0f1e', 0.12); // shade under the leaves
}

/** The stone planter under a tree (64x32 over planter-l + planter-r); the trunk rises from its middle. */
function planterScene(P) {
  // shadow
  for (let i = 0; i < 4; i++) P.ellipse(36, 28, 31 * (1 - i * 0.2), 3 * (1 - i * 0.2), '#0b0f1e', 0.065);
  // stone box: rim (top) and front
  P.r(4, 8, 56, 19, '#8a8478');
  P.r(4, 8, 56, 6, '#a7a092');
  P.r(4, 8, 56, 1, '#c2bbad');
  P.r(4, 8, 1, 19, '#a7a092');
  P.r(59, 8, 1, 19, '#6b665c');
  P.r(4, 26, 56, 1, '#5d5850');
  P.r(4, 14, 56, 1, '#6b665c');
  for (const x of [18, 32, 46]) P.r(x, 15, 1, 11, '#7a756a');
  for (let i = 0; i < 26; i++) P.p(6 + ((i * 37) % 52), 16 + ((i * 11) % 9), i % 2 ? '#99928a' : '#7a756a', 0.7);
  // soil
  P.r(7, 9, 50, 4, '#5d4532');
  P.r(7, 9, 50, 1, '#4a3626');
  for (let i = 0; i < 20; i++) P.p(8 + ((i * 29) % 48), 10 + (i % 3), i % 2 ? '#6b5440' : '#3f2e20');
  // trunk with a root flare
  P.r(29, 0, 6, 12, '#6b4a30');
  P.r(29, 0, 2, 12, '#8a6545');
  P.r(33, 0, 2, 12, '#5d3f2a');
  for (const y of [3, 7]) P.r(30, y, 3, 1, '#5d3f2a');
  P.r(26, 10, 12, 2, '#5d3f2a');
  P.r(27, 10, 4, 1, '#7a5436');
}

/** An indoor bench (64 px over bench-l + bench-r): wooden slats, steel arms and legs. */
function benchScene(P) {
  for (let i = 0; i < 4; i++) P.ellipse(34, 27, 29 * (1 - i * 0.2), 2.6 * (1 - i * 0.2), '#0b0f1e', 0.065);
  for (const x of [8, 52]) {
    P.r(x, 19, 3, 8, C.steelDark);
    P.r(x, 19, 1, 8, C.steel);
  }
  for (const y of [10, 16]) {
    P.r(4, y, 56, 5, C.woodLight);
    P.r(4, y, 56, 1, '#dcc09a');
    P.r(4, y + 4, 56, 1, C.woodDark);
    for (const x of [14, 30, 44]) P.r(x, y + 2, 6, 1, '#b8946a', 0.8);
  }
  for (const x of [2, 58]) {
    P.r(x, 7, 4, 15, '#5d6773');
    P.r(x, 7, 4, 1, C.steelLight);
    P.r(x, 7, 1, 15, C.steel);
    P.r(x + 3, 8, 1, 14, '#3b4455');
    P.r(x, 22, 4, 6, '#3b4455');
  }
}

/** A sign hanging from the ceiling on two wires (160x32 px), with an "i" badge; the word is a map label. */
function infoSign(P) {
  for (const x of [20, 138]) {
    P.r(x, 0, 1, 7, '#7d8794');
    P.r(x - 1, 5, 3, 2, '#5b6470');
  }
  P.r(6, 9, 152, 22, '#0b0f1e', 0.18);
  P.r(4, 6, 152, 22, L.navyDark);
  P.r(5, 7, 150, 20, L.navy);
  P.r(5, 7, 150, 2, '#4a6d94');
  P.r(5, 25, 150, 2, '#24405e');
  P.r(5, 7, 1, 20, '#4a6d94');
  P.r(8, 9, 144, 1, L.gold, 0.6);
  P.r(8, 24, 144, 1, L.gold, 0.6);
  P.ellipse(19, 17, 7.5, 7.5, '#c8c3ad');
  P.ellipse(18.6, 16.6, 6.6, 6.6, '#f4f1de');
  P.r(18, 11, 2, 2, L.navy);
  P.r(18, 14, 2, 7, L.navy);
  P.r(17, 14, 1, 1, L.navy);
  P.r(17, 20, 4, 1, L.navy);
}

const ART = {
  'lobby-floor': hd((d) => stone(d, L.stone, 3)),
  'lobby-floor-b': hd((d) => stone(d, L.stoneB, 5)),
  'runner-l': hd((d) => runner(d, true)),
  'runner-r': hd((d) => runner(d, false)),
  'cafe-floor': hd(cafeFloor),
  'gift-floor': hd(giftFloor),
  'entrance-door': hd(entranceDoor),
  'lobby-face-lower': hd(lobbyLower),
  storefront: hd((d) => {
    // the glass front wall seen from above: a frame with glass, daylight outside
    d.r(0, 0, 32, 32, C.capDark);
    d.r(0, 0, 32, 1, '#3b4455');
    vgrad(d, 0, 8, 32, 16, '#c4e4f3', '#9fcde4');
    d.r(0, 8, 32, 2, C.steelDark);
    d.r(0, 8, 32, 1, C.steel);
    d.r(0, 22, 32, 2, C.steelDark);
    d.r(14, 8, 4, 16, C.steelDark);
    d.r(14, 8, 1, 16, C.steel);
    for (let k = 0; k < 5; k++) d.r(4 + k, 19 - k, 2, 1, '#ffffff', 0.7);
    for (let k = 0; k < 3; k++) d.p(22 + k, 15 - k, '#ffffff', 0.7);
    d.r(0, 24, 32, 8, '#0b0f1e', 0.25);
    speckle(d, 0, 25, 32, 7, ['#353e4e'], 10, 61);
  }),
  'gift-glass-upper': hd((d) => glassFace(d, true)),
  'gift-glass-lower': hd((d) => glassFace(d, false)),
  'gift-sign': hd((d) => {
    faceUpperHD(d);
    d.r(4, 11, 26, 16, '#0b0f1e', 0.16);
    panel(d, 3, 10, 26, 15, '#b5577a', { outline: '#6e2f48', light: '#cf7a9b', dark: '#9a4566' });
    d.r(5, 12, 22, 1, '#ffffff', 0.15);
    word(d, 7, 15, 'GIFTS', '#ffffff');
    d.r(7, 21, 19, 1, '#f2c94c', 0.8);
    // a little bow on top
    d.ellipse(13.5, 9.5, 2.5, 1.6, '#f2c94c');
    d.ellipse(18.5, 9.5, 2.5, 1.6, '#f2c94c');
    d.r(15, 8, 2, 3, '#d9a83a');
  }),
  'dir-l': hd((d) => board(d, 0, L.navy, (x0, x1) => {
    const dots = ['#5fb3ad', '#e9c46a', '#d94b4b', '#8c7cc4'];
    for (let r = 0; r < 4; r++) {
      const y = 10 + r * 4;
      d.r(8, y, 3, 2, dots[r]);
      d.p(8, y, tone(dots[r], 0.3));
      textLine(d, 13, y, x1 - 13, '#e8eef5', 101 + r);
    }
  })),
  'dir-m': hd((d) => board(d, 1, L.navy, () => {
    for (let r = 0; r < 4; r++) textLine(d, 2, 10 + r * 4, [26, 18, 28, 14][r], '#e8eef5', 111 + r);
  })),
  'dir-r': hd((d) => board(d, 2, L.navy, () => {
    for (let r = 0; r < 4; r++) textLine(d, 2, 10 + r * 4, [10, 18, 8, 14][r], '#e8eef5', 121 + r);
    // "you are here" marker
    d.ellipse(20, 13, 3.4, 3.4, '#8a2f3f');
    d.ellipse(19.8, 12.8, 2.6, 2.6, '#d94b4b');
    d.r(19, 16, 2, 3, '#d94b4b');
    d.p(19, 12, '#ffffff');
  })),
  'menu-l': hd((d) => board(d, 0, '#2b2b2f', (x0, x1) => {
    textLine(d, 9, 10, 14, '#e9c46a', 131);
    for (let r = 1; r < 4; r++) {
      textLine(d, 9, 10 + r * 4, 16, '#e6e6e6', 131 + r, 0.9);
      d.r(28, 10 + r * 4, 3, 2, '#9fd3a0');
    }
  })),
  'menu-m': hd((d) => board(d, 1, '#2b2b2f', () => {
    // a chalk coffee cup
    d.ellipse(15, 15, 6, 4.5, '#f2efe8');
    d.ellipse(15, 13.5, 5, 2, '#7a5236');
    d.ellipse(14, 13, 2, 0.8, '#a87a52');
    d.r(21, 13, 2, 4, '#f2efe8');
    d.r(22, 14, 2, 2, '#2b2b2f');
    d.ellipse(15, 20, 8, 1.6, '#d6d2c8');
    for (const [x, y] of [[13, 9], [14, 8], [13, 7], [17, 9], [18, 8], [17, 7]]) d.p(x, y, '#ffffff', 0.6);
    textLine(d, 3, 23, 26, '#e6e6e6', 141, 0.8);
  })),
  'menu-r': hd((d) => board(d, 2, '#2b2b2f', () => {
    textLine(d, 2, 10, 12, '#e9c46a', 151);
    for (let r = 1; r < 4; r++) {
      textLine(d, 2, 10 + r * 4, 15, '#e6e6e6', 151 + r, 0.9);
      d.r(20, 10 + r * 4, 3, 2, '#9fd3a0');
    }
  })),
  'wall-tv': hd((d) => {
    faceUpperHD(d);
    d.r(4, 8, 26, 18, '#0b0f1e', 0.2);
    panel(d, 2, 6, 27, 18, '#1c1f26', { outline: '#0b0d12', light: '#343944', dark: '#14161b' });
    // on screen: a landscape
    vgrad(d, 4, 8, 23, 8, '#5f9fd0', '#9fd3f0');
    d.r(4, 16, 23, 6, '#5fa36a');
    d.ellipse(10, 17, 8, 3, '#4f8f5a');
    d.ellipse(22, 16.5, 7, 2.5, '#6fb37a');
    d.ellipse(20, 11, 2.4, 2.4, '#f3e6a0');
    d.ellipse(9, 10, 3, 1, '#ffffff', 0.8);
    for (let k = 0; k < 6; k++) d.r(14 + k, 8 + k, 2, 1, '#ffffff', 0.12);
    d.p(26, 22, '#44d17a');
  }),
  crest: hd((d) => {
    faceUpperHD(d);
    d.ellipse(16.5, 18.5, 12, 12, '#0b0f1e', 0.16);
    ball(d, 15, 17, 12, 12, L.gold, L.goldDark);
    d.ellipse(15, 17, 9.5, 9.5, L.navyDark);
    d.ellipse(15, 17, 8.5, 8.5, L.navy);
    d.ellipse(13, 15, 5, 4, L.navyLight, 0.35);
    d.r(13, 10, 4, 14, '#f4f1de');
    d.r(8, 15, 14, 4, '#f4f1de');
    d.r(13, 10, 4, 1, '#ffffff');
    d.r(8, 15, 1, 4, '#ffffff');
    // a sprig of leaves
    for (const [x, y] of [[19, 21], [20, 20], [21, 22], [18, 23]]) d.r(x, y, 2, 1, '#62b06f');
    d.p(17, 22, '#3f8f4f');
  }),
  'cafe-shelf': hd((d) => {
    faceLowerHD(d);
    // upper shelf: mugs and jars
    for (const [x, c] of [[3, '#f2efe8'], [9, '#c98b5e'], [15, '#f2efe8'], [21, '#c98b5e'], [26, '#e3e8ed']]) {
      panel(d, x, 2, 5, 6, c, { outline: tone(c, -0.45) });
      d.r(x + 1, 3, 1, 3, '#ffffff', 0.4);
    }
    d.r(1, 8, 30, 2, '#7a5236');
    d.r(1, 8, 30, 1, '#9a6c48');
    d.r(1, 10, 30, 1, '#4a3222');
    d.r(1, 11, 30, 1, '#0b0f1e', 0.12);
    // lower shelf: bags of coffee beans
    for (const x of [4, 12, 20]) {
      panel(d, x, 12, 6, 5, '#8a5a3a', { outline: '#4a3222' });
      d.r(x + 2, 13, 2, 2, '#e9c46a');
    }
    d.r(1, 17, 30, 2, '#7a5236');
    d.r(1, 17, 30, 1, '#9a6c48');
    d.r(1, 19, 30, 1, '#4a3222');
    for (const x of [3, 27]) d.r(x, 10, 2, 2, '#4a3222');
  }),
  'gift-shelf-face': hd((d) => {
    faceLowerHD(d);
    const cols = ['#e07aa0', '#e9c46a', '#8fc7c2', '#b39ddb', '#f5f7f9', '#e85d5d'];
    for (let k = 0; k < 5; k++) {
      const x = 1 + k * 6;
      const c = cols[k];
      panel(d, x, 1, 5, 4, c, { outline: tone(c, -0.45) }); // small boxes
      const c2 = cols[(k + 2) % 6];
      d.ellipse(x + 2.5, 11, 2.6, 2.8, tone(c2, -0.4)); // plush toys
      d.ellipse(x + 2.3, 10.8, 2, 2.2, c2);
      d.p(x + 1, 8, c2); d.p(x + 4, 8, c2);
      d.p(x + 1, 11, '#1f2633'); d.p(x + 3, 11, '#1f2633');
    }
    for (const y of [5, 14]) {
      d.r(0, y, 32, 2, '#d6c0c6');
      d.r(0, y, 32, 1, '#efe1e5');
      d.r(0, y + 2, 32, 1, '#a88f96');
    }
    for (let k = 0; k < 4; k++) d.r(2 + k * 8, 17, 5, 4, ['#f2e4e8', '#e9c46a', '#8fc7c2', '#b39ddb'][k], 0.9);
  }),
  'info-desk-l': hd((d) => deskPiece(d, 'l')),
  'info-desk-m': hd((d) => {
    deskPiece(d, 'm');
    // a stand of brochures
    panel(d, 8, 4, 14, 9, '#d6d9dd', { outline: '#8e9aa6' });
    for (const [x, c] of [[10, '#4a7fb0'], [14, '#3f8f4f'], [18, '#e9c46a']]) {
      d.r(x, 3, 3, 7, '#ffffff');
      d.r(x, 5, 3, 2, c);
    }
  }),
  'info-desk-pc': hd((d) => {
    deskPiece(d, 'm');
    panel(d, 6, 0, 18, 11, '#2a2f38', { outline: '#11151c' });
    vgrad(d, 8, 2, 14, 7, '#3a6f8f', '#2a5470');
    d.r(9, 3, 8, 1, '#a8d8f0');
    d.r(9, 5, 10, 1, '#7fb3d4');
    d.r(9, 7, 6, 1, '#7fb3d4');
    d.r(13, 11, 4, 2, '#2a2f38');
    // a service bell
    d.r(24, 11, 6, 1, '#8f7129');
    ball(d, 27, 9.5, 3, 2.5, '#e6c877', '#8f7129');
    d.p(27, 6, '#8f7129');
  }),
  'info-desk-r': hd((d) => {
    deskPiece(d, 'r');
    // a small potted plant
    panel(d, 9, 7, 8, 6, '#b8562c', { outline: '#6e2f18' });
    d.r(10, 8, 6, 1, '#d97a4a');
    for (const [x, y, rx, c] of [[10, 4, 3, '#3f8f4f'], [15, 3, 3, '#4f9f5c'], [12.5, 1.5, 2.6, '#62b06f']]) {
      d.ellipse(x, y, rx, 2.4, tone(c, -0.3));
      d.ellipse(x - 0.4, y - 0.4, rx - 0.8, 1.7, c);
    }
  }),
  'cafe-counter': hd(cafeCounterBase),
  'pastry-case': hd((d) => {
    cafeCounterBase(d);
    d.r(2, 2, 28, 13, '#d3eef9', 0.45);
    d.r(2, 9, 28, 1, '#e3e8ed', 0.9); // glass shelf
    for (const x of [7, 16, 25]) {
      d.ellipse(x, 7, 3.2, 2.2, '#a8743e');
      d.ellipse(x - 0.4, 6.4, 2.4, 1.4, '#d9a35e');
      d.p(x - 1, 6, '#f0c890');
    }
    for (const x of [6, 13, 20, 26]) {
      d.ellipse(x, 13, 2.4, 1.6, '#c98b5e');
      d.p(x - 1, 12, '#e8b07a');
    }
    d.box(2, 2, 28, 13, C.steelDark);
    d.r(3, 3, 26, 1, '#ffffff', 0.6);
    for (let k = 0; k < 5; k++) d.p(5 + k, 12 - k, '#ffffff', 0.5);
  }),
  espresso: hd((d) => {
    cafeCounterBase(d);
    panel(d, 3, 0, 26, 14, C.steel, { outline: '#5b6470', light: C.steelLight, dark: C.steelDark });
    d.r(6, 3, 20, 3, '#3a3a40');
    d.r(6, 3, 20, 1, '#55555c');
    for (const x of [9, 20]) {
      d.r(x, 6, 4, 3, '#5b6470'); // group heads
      d.r(x + 1, 9, 2, 1, '#3a3a40');
      panel(d, x, 10, 4, 4, '#ffffff', { outline: '#9aa5b1' }); // cups
      d.r(x + 1, 11, 2, 1, '#7a5236');
    }
    d.p(25, 2, '#d94b4b');
    d.p(23, 2, '#44d17a');
  }),
  register: hd((d) => {
    cafeCounterBase(d);
    panel(d, 6, 2, 16, 11, '#3a3a40', { outline: '#1f1f24', light: '#55555c' });
    d.r(8, 4, 12, 4, '#4fc3a1');
    d.r(9, 5, 6, 1, '#d6fff1');
    for (let x = 8; x < 20; x += 3) d.r(x, 10, 2, 1, '#7d8794');
    // tip jar
    d.r(24, 6, 6, 8, '#d3eef9', 0.5);
    d.box(24, 6, 6, 8, '#8e9aa6');
    d.r(25, 10, 4, 3, '#c9a24a');
    d.p(26, 9, '#e6c877');
    d.r(25, 7, 1, 5, '#ffffff', 0.6);
  }),
  'cafe-table': hd((d) => {
    softShadow(d, 18, 28, 11, 2.5);
    d.r(14, 18, 4, 8, '#3a3a40');
    d.r(14, 18, 1, 8, '#5d5d66');
    d.r(9, 26, 14, 2, '#2b2b2f');
    d.r(9, 26, 14, 1, '#4a4a52');
    d.ellipse(16, 13, 12.5, 8.5, '#2b2b2f');
    d.ellipse(16, 12.5, 11.5, 7.4, '#e8e2d6');
    d.ellipse(14, 11, 7, 3.5, '#f6f2ea');
    // a cup of coffee and a pastry
    d.ellipse(10, 11, 3, 2.4, '#9aa5b1');
    d.ellipse(10, 10.6, 2.5, 1.9, '#ffffff');
    d.ellipse(10, 10.6, 1.5, 1.1, '#7a5236');
    d.ellipse(20, 14, 4, 2.4, '#c8c3b5');
    d.ellipse(20, 13.6, 3.4, 1.8, '#ffffff');
    d.ellipse(20, 13.2, 2.4, 1.3, '#d9a35e');
    d.p(19, 12, '#f0c890');
  }),
  'cafe-chair-l': hd((d) => chairSide(d, true)),
  'cafe-chair-r': hd((d) => chairSide(d, false)),
  'flower-shelf': hd((d) => {
    softShadow(d, 18, 30, 15, 2);
    panel(d, 1, 16, 30, 14, '#7a5c3e', { outline: '#4a3626', light: '#a07c56', dark: '#6b5440' });
    d.r(4, 22, 24, 1, '#5d4532');
    const fl = ['#e07aa0', '#f2c94c', '#ffffff', '#b39ddb', '#e85d5d'];
    for (let k = 0; k < 4; k++) {
      const x = 3 + k * 7;
      for (let j = 0; j < 4; j++) d.r(x + 1 + j, 6 + (j % 2), 1, 7, '#3f8f4f');
      for (let j = 0; j < 3; j++) {
        const c = fl[(k + j) % 5];
        d.ellipse(x + 1.5 + j * 1.6, 5 + (j % 2) * 2 - (j === 1 ? 2 : 0), 1.8, 1.8, tone(c, -0.25));
        d.ellipse(x + 1.3 + j * 1.6, 4.8 + (j % 2) * 2 - (j === 1 ? 2 : 0), 1.3, 1.3, c);
      }
      panel(d, x, 12, 6, 6, '#4f7fa0', { outline: '#2a4a66', light: '#6f9cc0' }); // bucket
    }
  }),
  'balloon-stand': hd((d) => {
    softShadow(d, 17, 30, 7, 1.6);
    d.r(15, 18, 3, 11, '#8a8478');
    d.r(15, 18, 1, 11, '#a7a092');
    d.r(10, 28, 12, 2, '#6b665c');
    d.r(10, 28, 12, 1, '#8a8478');
    for (const [x, y, c] of [[10, 9, '#e85d5d'], [20, 7, '#4a7fb0'], [16, 3, '#f2c94c'], [24, 13, '#62b06f']]) {
      line(d, x, y + 5, 16, 19, '#cccccc', 0.7);
      d.ellipse(x, y, 4.2, 4.8, tone(c, -0.35));
      d.ellipse(x - 0.3, y - 0.3, 3.5, 4.1, c);
      d.ellipse(x - 1.5, y - 2, 1.1, 1.4, '#ffffff', 0.7);
      d.p(x, y + 5, tone(c, -0.35));
    }
  }),
  'plush-shelf': hd((d) => {
    softShadow(d, 18, 30, 15, 2);
    panel(d, 2, 3, 28, 27, '#e8dfe2', { outline: '#a8949a', light: '#f6f0f2', dark: '#d6c8cc' });
    d.r(4, 5, 24, 22, '#d9ccd0');
    d.r(3, 16, 26, 2, '#c9b9be');
    d.r(3, 16, 26, 1, '#f6f0f2');
    const toy = (x, y, c) => {
      d.ellipse(x, y + 1, 4, 3.6, tone(c, -0.35));
      d.ellipse(x - 0.3, y + 0.7, 3.3, 3, c);
      d.ellipse(x - 3, y - 2.5, 1.5, 1.5, tone(c, -0.35)); // ears
      d.ellipse(x + 3, y - 2.5, 1.5, 1.5, tone(c, -0.35));
      d.p(x - 3, y - 3, c); d.p(x + 2, y - 3, c);
      d.p(x - 2, y, '#1f2633'); d.p(x + 1, y, '#1f2633');
      d.p(x - 1, y + 2, tone(c, -0.5)); d.p(x, y + 2, tone(c, -0.5));
    };
    toy(9, 10, '#c98b5e');
    toy(17, 10, '#f2efe8');
    toy(24, 10, '#b39ddb');
    toy(11, 22, '#8fc7c2');
    toy(21, 22, '#f2c94c');
  }),
  'card-rack': hd((d) => {
    softShadow(d, 17, 30, 9, 2);
    d.r(14, 3, 4, 25, C.steelDark);
    d.r(14, 3, 1, 25, C.steel);
    d.r(8, 28, 16, 2, '#5b6470');
    d.r(8, 28, 16, 1, C.steelDark);
    const cols = ['#e07aa0', '#8fc7c2', '#e9c46a', '#b39ddb', '#ffffff', '#9fc4d6'];
    for (let r = 0; r < 3; r++) for (let k = 0; k < 2; k++) {
      const x = 5 + k * 12;
      const y = 3 + r * 8;
      const c = cols[(r * 2 + k) % 6];
      d.r(x, y + 6, 10, 1, '#5b6470'); // wire pocket
      panel(d, x, y, 9, 7, c, { outline: tone(c, -0.4) });
      d.r(x + 2, y + 2, 5, 1, tone(c, -0.3)); // a printed motif
      d.p(x + 4, y + 4, '#d94b4b');
    }
  }),
  'gift-counter': hd((d) => {
    softShadow(d, 18, 30, 17, 2);
    d.r(0, 10, 32, 6, '#f2e4e8');
    d.r(0, 10, 32, 1, '#ffffff');
    d.r(0, 15, 32, 1, '#d6c0c6');
    d.r(0, 16, 32, 12, '#b5577a');
    d.r(0, 16, 32, 1, '#7a3550');
    d.r(0, 17, 32, 1, '#cf7a9b');
    for (let x = 2; x < 32; x += 8) d.r(x, 20, 5, 5, '#a44c6d');
    d.r(0, 26, 32, 2, '#5d2840');
    // card reader and a gift bag
    panel(d, 19, 3, 9, 10, '#3a3a40', { outline: '#1f1f24' });
    d.r(21, 5, 5, 3, '#4fc3a1');
    for (const y of [9, 11]) d.r(21, y, 5, 1, '#7d8794');
    panel(d, 4, 5, 10, 8, '#ffffff', { outline: '#c9b9be' });
    d.r(5, 8, 8, 2, '#e07aa0');
    d.box(7, 2, 4, 4, '#b5577a'); // handle
  }),
  'planter-l': part(planterScene, 0, 0),
  'planter-r': part(planterScene, 1, 0),
  'ftree-tl': part(crownScene, 0, 0),
  'ftree-tr': part(crownScene, 1, 0),
  'ftree-bl': part(crownScene, 0, 1),
  'ftree-br': part(crownScene, 1, 1),
  'bench-l': part(benchScene, 0, 0),
  'bench-r': part(benchScene, 1, 0),
  'sanitizer-stand': hd((d) => {
    softShadow(d, 17, 30, 7, 1.6);
    d.r(14, 13, 4, 15, C.steelDark);
    d.r(14, 13, 1, 15, C.steel);
    d.r(10, 28, 12, 2, '#5b6470');
    d.r(10, 28, 12, 1, C.steelDark);
    panel(d, 9, 1, 14, 13, C.white, { outline: C.steelDark });
    d.r(11, 4, 10, 5, '#4a7fb0');
    d.r(12, 5, 3, 1, '#a8d8f0');
    d.r(15, 6, 2, 2, '#ffffff'); // a drop
    d.r(14, 14, 4, 2, C.steel);
    d.r(15, 16, 2, 1, '#d3eef9');
  }),
  kiosk: hd((d) => {
    softShadow(d, 17, 30, 11, 2);
    d.r(12, 20, 8, 8, '#2a313d');
    d.r(12, 20, 2, 8, '#3b4455');
    d.r(8, 28, 16, 2, '#2a313d');
    panel(d, 3, 0, 26, 21, L.navy, { outline: L.navyDark, light: L.navyLight });
    d.r(5, 2, 22, 16, '#cfe3c2'); // the campus map
    d.r(5, 9, 22, 2, '#e8e2d6'); // paths
    d.r(15, 2, 2, 16, '#e8e2d6');
    panel(d, 7, 3, 6, 4, '#c98b5e', { outline: '#8a5a3a' }); // buildings
    panel(d, 19, 3, 6, 4, C.steel, { outline: C.steelDark });
    d.ellipse(22, 14.5, 3, 2.5, '#3f8f4f'); // the park
    d.ellipse(9, 14, 2.4, 2, '#62b06f');
    d.r(5, 18, 22, 1, '#9aa3ad');
    ball(d, 15.5, 15, 1.8, 1.8, '#d94b4b', '#7a2525'); // you are here
  }),
  podium: hd((d) => {
    softShadow(d, 17, 30, 12, 2);
    panel(d, 6, 8, 20, 21, '#3b4455', { outline: '#1f2633', light: '#55606f', dark: '#2a313d' });
    d.r(7, 9, 18, 3, '#55606f');
    d.r(7, 9, 18, 1, '#6d7888');
    d.r(6, 27, 20, 2, '#1f2633');
    // a monitor on top and a badge emblem on the front
    panel(d, 9, 0, 14, 9, '#20252e', { outline: '#0b0d12' });
    d.r(11, 2, 10, 5, '#3a6f8f');
    d.r(12, 3, 6, 1, '#a8d8f0');
    ball(d, 16, 19, 4, 4.5, L.gold, L.goldDark);
    d.r(15, 16, 2, 6, L.navy);
    d.r(13, 18, 6, 2, L.navy);
  }),
  stanchion: hd((d) => {
    softShadow(d, 16, 30, 6, 1.4);
    d.r(14, 6, 4, 22, L.gold);
    d.r(14, 6, 1, 22, L.goldLight);
    d.r(17, 6, 1, 22, L.goldDark);
    d.ellipse(16, 28.5, 6, 2, L.goldDark);
    d.ellipse(15.6, 28, 5, 1.4, L.gold);
    ball(d, 16, 5, 3.4, 3, L.goldLight, L.goldDark);
    // the velvet rope, sagging toward the desk
    for (let x = 18; x < 32; x++) {
      const y = 9 + Math.round(Math.sin(((x - 18) / 14) * Math.PI * 0.5) * 3);
      d.r(x, y, 1, 3, '#8a2f3f');
      d.p(x, y, '#b04a5a');
    }
    d.r(17, 8, 3, 4, L.goldDark);
  }),
  'umbrella-stand': hd((d) => {
    softShadow(d, 17, 30, 9, 2);
    // umbrellas behind the rim
    for (const [x, top, c] of [[11, 3, '#2f5f8a'], [16, 0, '#a83a3a'], [20, 4, '#3f8f4f']]) {
      d.r(x, top + 2, 2, 14, c);
      d.r(x, top + 2, 1, 14, tone(c, 0.25));
      d.r(x - 1, top, 3, 2, tone(c, -0.3)); // the hooked handle
      d.r(x - 2, top + 1, 1, 2, tone(c, -0.3));
    }
    panel(d, 8, 14, 16, 16, C.steelDark, { outline: '#3b434e', light: C.steel });
    d.ellipse(16, 14.5, 8, 2, '#3b434e');
    d.r(9, 14, 14, 1, C.steelLight);
    for (const y of [19, 24]) d.r(9, y, 14, 1, '#5b6470');
  }),
  ...pictureArtHD('info-sign', 5, 1, infoSign),
};

// ---------------------------------------------------------------------------------------------
// Map
// ---------------------------------------------------------------------------------------------
const W = 44;
const H = 25;
const f = createFloor({ id: 'lobby', W, H, tiles: TILES, art: ART, kind: 'public' });
const { F, deco, prop } = f;
f.solid();

const gift = { x0: 1, x1: 11, door: 8 };
const lifts = { x0: 14, x1: 27 };
const cafe = { x0: 30, x1: 42 };
const lower = F('lobby-face-lower');

// north rooms and alcoves
f.room({ ...gift, y0: 1, y1: 6, floor: F('gift-floor'), lower: F('gift-shelf-face') });
f.room({ ...lifts, y0: 1, y1: 9, floor: F('lobby-floor'), lower });
f.room({ ...cafe, y0: 1, y1: 9, floor: F('cafe-floor'), lower });
// the main hall, its north wall (rows 8-9) where there are no alcoves
f.open(1, 10, W - 2, 23, F('lobby-floor'));
f.faces(gift.x0, gift.x1, 8, 'face-upper', lower);
f.faces(12, 13, 8, 'face-upper', lower);
f.faces(28, 29, 8, 'face-upper', lower);
// checkerboard stone and the entrance runner
for (let y = 3; y <= 23; y++) for (let x = 1; x <= W - 2; x++) {
  const t = f.layers.floor[y][x];
  if (t === F('lobby-floor') && (x + y) % 2) f.put('floor', x, y, F('lobby-floor-b'));
}
for (let y = 3; y <= 23; y++) { f.put('floor', 21, y, F('runner-l')); f.put('floor', 22, y, F('runner-r')); }

// shop front: glass on both sides of the gift shop door
for (const x of [2, 3, 4, 5, 6, 9, 10, 11]) { deco(x, 8, F('gift-glass-upper')); deco(x, 9, F('gift-glass-lower')); }
deco(7, 8, F('gift-sign'));
f.door(gift.door, 7, F('gift-floor'));

// south wall: glass front with the main doors (exit to the campus)
for (let x = 1; x <= W - 2; x++) f.put('walls', x, 24, F('storefront'));
for (let x = 20; x <= 23; x++) {
  f.put('walls', x, 24, 0);
  f.put('floor', x, 24, F('entrance-door'));
}
f.exit(20, 24, { w: 4, to: 'campus', arrival: 'from-lobby' });
f.spawn('from-campus', 21, 23, 'up');
f.start(22, 22, 'up');

// elevators: two cars; the left one is where you step out
f.elevator(17, 1);
f.elevator(22, 1, { sign: false, arrival: false });
deco(14, 1, F('crest')); deco(15, 1, 'face-clock');
deco(25, 1, F('dir-l')); deco(26, 1, F('dir-m')); deco(27, 1, F('dir-r'));
f.look(25, 2, 'directory', { w: 3 });
deco(14, 2, 'face-sanitizer');

// ---- Gift shop ------------------------------------------------------------------------------
deco(2, 1, F('wall-tv'));
for (const x of [2, 3]) prop(x, 3, F('flower-shelf'));
prop(5, 3, F('balloon-stand'));
for (const x of [10, 11]) prop(x, 3, F('plush-shelf'));
prop(1, 6, F('card-rack')); prop(11, 6, F('card-rack'));
prop(5, 5, F('gift-counter')); prop(6, 5, F('gift-counter'));
f.person(5, 4, 'gift-cashier', { facing: 'down', counter: true });
f.person(9, 5, 'gift-visitor', { facing: 'left', wander: 1 });
f.look(2, 9, 'gift-window', { w: 5 });

// ---- Café -----------------------------------------------------------------------------------
deco(34, 1, F('menu-l')); deco(35, 1, F('menu-m')); deco(36, 1, F('menu-r'));
deco(32, 2, F('cafe-shelf')); deco(33, 2, F('cafe-shelf')); deco(39, 2, F('cafe-shelf')); deco(40, 2, F('cafe-shelf'));
deco(42, 1, 'face-clock');
const counter = ['cafe-counter', 'pastry-case', 'pastry-case', 'register', 'cafe-counter', 'cafe-counter', 'espresso', 'espresso', 'cafe-counter'];
counter.forEach((t, i) => prop(32 + i, 5, F(t)));
f.person(35, 4, 'barista', { facing: 'down', counter: true });
f.look(34, 2, 'cafe-menu', { w: 3 });
prop(42, 3, 'fridge-upper'); prop(42, 4, 'fridge-lower');
prop(30, 3, 'plant');
// tables in the hall and the alcove
for (const [x, y] of [[32, 8], [37, 8], [32, 12], [37, 12], [41, 12], [32, 16], [37, 16], [41, 16]]) {
  prop(x - 1, y, F('cafe-chair-l')); prop(x, y, F('cafe-table')); prop(x + 1, y, F('cafe-chair-r'));
}
f.person(40, 9, 'student-cafe', { facing: 'left', walk: [-6, 0] });
f.person(36, 14, 'resident-cafe', { facing: 'up' });

// ---- Waiting area (west) --------------------------------------------------------------------
for (const y of [12, 15, 18]) for (let x = 2; x <= 8; x++) prop(x, y, 'waiting-chairs');
prop(1, 12, 'plant'); prop(9, 12, 'plant'); prop(1, 21, 'water-cooler'); prop(9, 18, 'plant');
prop(2, 21, 'bins');
f.person(4, 13, 'family-waiting', { facing: 'down' });
f.person(7, 19, 'visitor-waiting', { facing: 'up', walk: [0, 3] });

// ---- Information desk -----------------------------------------------------------------------
['info-desk-l', 'info-desk-m', 'info-desk-pc', 'info-desk-m', 'info-desk-r'].forEach((t, i) => prop(12 + i, 15, F(t)));
f.person(14, 14, 'receptionist', { facing: 'down', counter: true });
f.person(16, 18, 'volunteer', { facing: 'down', wander: 2 });
prop(11, 15, F('stanchion'));

// ---- Trees, benches and the entrance --------------------------------------------------------
const tree = (x, y) => {
  // planter on row y (2 wide), crown on rows y-2..y-1 drawn over people walking behind it
  prop(x, y, F('planter-l')); prop(x + 1, y, F('planter-r'));
  f.above(x, y - 2, F('ftree-tl')); f.above(x + 1, y - 2, F('ftree-tr'));
  f.above(x, y - 1, F('ftree-bl')); f.above(x + 1, y - 1, F('ftree-br'));
};
tree(17, 12); tree(25, 12); tree(17, 20); tree(25, 20);
prop(18, 15, F('bench-l')); prop(19, 15, F('bench-r'));
prop(24, 16, F('bench-l')); prop(25, 16, F('bench-r'));
prop(27, 21, F('podium'));
f.person(28, 21, 'security', { facing: 'left' });
prop(19, 22, F('sanitizer-stand')); prop(24, 22, F('sanitizer-stand'));
prop(17, 23, F('kiosk'));
f.look(17, 23, 'campus-map');
prop(26, 23, F('umbrella-stand'));
for (const x of [35, 36, 37]) prop(x, 23, 'wheelchair');
prop(41, 21, 'plant'); prop(41, 23, 'plant'); prop(1, 23, 'plant');
f.person(21, 11, 'resident-elevator', { facing: 'down', walk: [0, 8] });

// ---- Light, labels --------------------------------------------------------------------------
// ---- Where random encounters can happen (content/events/) -------------------------------------
f.eventSpot('elevators', 18, 4);

f.autoShade();
f.lights(11, 4, W - 2, 6);
f.lights(19, 4, W - 2, 6);
f.label('Gift Shop', gift.door - 2, 7, 5);
f.label('Elevators', (lifts.x0 + lifts.x1 + 1) / 2, 0, 6);
f.label('Café', (cafe.x0 + cafe.x1 + 1) / 2, 0, 4);
picture(f, 'info-sign', 5, 1, 12, 12, 'above');
f.label('Information', 14.8, 12, 5);

f.write();
