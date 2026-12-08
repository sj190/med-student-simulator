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
import { C, faceLower, faceUpper, plate, rand, chairBack } from '../lib/pixels.mjs';
import { picture, pictureArt, pictureTiles } from '../lib/pictures.mjs';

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

const L = { stone: '#e4ddd0', stoneB: '#d9d0c0', vein: '#c8bda9', gold: '#c9a24a', navy: '#2d4a6b', navyLight: '#46698f' };

/** Polished stone tile with a faint vein. */
function stone(d, base, seed) {
  d.r(0, 0, 16, 16, base);
  d.r(0, 0, 16, 1, '#f3eee5', 0.8); d.r(0, 0, 1, 16, '#f3eee5', 0.8);
  d.r(0, 15, 16, 1, L.vein); d.r(15, 0, 1, 16, L.vein);
  const rnd = rand(seed);
  let x = Math.floor(rnd() * 10) + 2;
  for (let y = 2; y < 14; y++) {
    if (rnd() < 0.35) x += rnd() < 0.5 ? -1 : 1;
    d.p(x, y, L.vein, 0.45);
  }
}

/** Long carpet runner (left or right half): navy with a gold border. */
function runner(d, left) {
  d.r(0, 0, 16, 16, L.navy);
  const rnd = rand(left ? 41 : 43);
  for (let i = 0; i < 24; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), L.navyLight, 0.5);
  const edge = left ? 1 : 13;
  d.r(edge, 0, 2, 16, L.gold); d.r(left ? 3 : 12, 0, 1, 16, '#1f3550');
  for (let y = 2; y < 16; y += 6) d.r(left ? 6 : 8, y, 2, 2, L.gold, 0.6); // small diamonds
}

/** Lower wall face with warm wood panelling. */
function lobbyLower(d) {
  faceLower(d);
  d.r(0, 3, 16, 8, '#a07c56'); d.r(0, 3, 16, 1, '#c29c72');
  for (const x of [0, 8]) { d.r(x + 1, 5, 6, 5, '#8f6d4a'); d.r(x + 1, 5, 6, 1, '#7a5c3e'); }
  d.r(0, 10, 16, 1, '#6b5440');
}

/** Big glass panel in a wall face (shop front). */
function glassFace(d, upper) {
  if (upper) faceUpper(d); else lobbyLower(d);
  const y0 = upper ? 4 : 0;
  const y1 = upper ? 16 : 11;
  d.r(0, y0, 16, y1 - y0, '#9fc4d6');
  d.r(0, y0, 16, y1 - y0, '#ffffff', 0.12);
  for (let k = 0; k < 4; k++) d.p(3 + k, y0 + 4 - k + (upper ? 0 : 2), '#ffffff', 0.7); // glare
  d.r(0, y0, 1, y1 - y0, C.steelDark); d.r(15, y0, 1, y1 - y0, C.steelDark);
  if (upper) d.r(0, 4, 16, 1, C.steelDark);
  else d.r(0, 10, 16, 1, C.steelDark);
  // goods behind the glass
  if (upper) { d.ellipse(6, 12, 2, 2, '#e07aa0', 0.8); d.ellipse(10, 11, 2, 2, C.yellow, 0.8); d.r(9, 12, 1, 4, '#5f8a4a', 0.7); }
  else { d.r(3, 2, 4, 4, '#d9a3a3', 0.8); d.r(9, 3, 4, 3, '#8fc7c2', 0.8); }
}

/** Wall board across 3 tiles (part 0..2) with rows of text-like lines. */
function board(d, part, bg, lines) {
  faceUpper(d);
  const x0 = part === 0 ? 2 : 0;
  const x1 = part === 2 ? 14 : 16;
  d.r(x0 + 1, 4, x1 - x0, 11, '#000000', 0.18);
  d.r(x0, 3, x1 - x0, 11, bg);
  d.r(x0, 3, x1 - x0, 1, L.gold); d.r(x0, 13, x1 - x0, 1, L.gold);
  if (part === 0) d.r(2, 3, 1, 11, L.gold);
  if (part === 2) d.r(13, 3, 1, 11, L.gold);
  lines(x0, x1);
}

function deskPiece(d, kind) {
  d.shadow(9, 15, 8, 1.3);
  const left = kind === 'l' ? 3 : 0;
  const right = kind === 'r' ? 13 : 16;
  d.r(left, 4, right - left, 3, '#e8e2d6'); d.r(left, 4, right - left, 1, '#f6f2ea'); // top
  d.r(left, 7, right - left, 7, '#8f6d4a'); d.r(left, 7, right - left, 1, '#6b5440'); // front
  for (let x = left + 2; x < right - 1; x += 5) d.r(x, 9, 3, 3, '#a07c56');
  d.r(left, 13, right - left, 1, '#5d4532');
  if (kind === 'l') { d.r(3, 4, 1, 10, '#6b5440'); }
  if (kind === 'r') { d.r(12, 4, 1, 10, '#6b5440'); }
}

function cafeCounterBase(d) {
  d.shadow(9, 15, 8, 1.2);
  d.r(0, 6, 16, 2, '#3a3a40'); d.r(0, 6, 16, 1, '#55555c'); // dark top
  d.r(0, 8, 16, 6, '#7a5236'); d.r(0, 8, 16, 1, '#5d3f2a');
  for (let x = 1; x < 16; x += 3) d.r(x, 9, 1, 5, '#8f6444');
  d.r(0, 13, 16, 1, '#4a3222');
}

function chairSide(d, left) {
  const X = (x, w = 1) => (left ? x : 16 - x - w);
  d.shadow(8, 14.5, 4.5, 1.2);
  d.r(X(9, 2), 3, 2, 9, '#3b4455'); // backrest (outer side)
  d.r(X(4, 7), 9, 7, 2, '#55606f'); d.r(X(4, 7), 9, 7, 1, '#6d7888');
  d.r(X(4), 11, 1, 3, '#2a313d'); d.r(X(10), 11, 1, 3, '#2a313d');
}

function treeCanopy(d, part) {
  // 2x2 leafy crown; part = 'tl' | 'tr' | 'bl' | 'br'
  const left = part[1] === 'l';
  const top = part[0] === 't';
  const cx = left ? 16 : 0;
  const cy = top ? 16 : 0;
  const leaf = ['#3f8f4f', '#4f9f5c', '#62b06f', '#2f6f3c'];
  const rnd = rand(part.charCodeAt(0) * 7 + part.charCodeAt(1));
  d.ellipse(cx, cy, 14, 13, '#2f6f3c');
  d.ellipse(cx - 1, cy - 1, 12.5, 11.5, '#3f8f4f');
  for (let i = 0; i < 70; i++) {
    const a = rnd() * Math.PI * 2;
    const r = rnd() * 11;
    const x = Math.round(cx - 1 + Math.cos(a) * r);
    const y = Math.round(cy - 1 + Math.sin(a) * r * 0.92);
    d.r(x, y, 2, 2, leaf[Math.floor(rnd() * 3)], 0.9);
  }
  d.ellipse(cx - 4, cy - 5, 4, 3, '#7cc486', 0.35); // light from top-left
  if (!top) d.ellipse(cx + 2, cy + 6, 9, 3, '#000000', 0.12);
}

function planter(d, left) {
  const X = (x, w = 1) => (left ? x : 16 - x - w);
  d.shadow(left ? 12 : 4, 14.5, 9, 1.5);
  d.r(X(2, 14), 4, 14, 10, '#8a8478'); d.r(X(2, 14), 4, 14, 2, '#a7a092'); // stone box
  d.r(X(3, 13), 5, 13, 2, '#5d4532'); // soil
  d.r(X(2, 14), 13, 14, 1, '#6b665c');
  if (!left) d.r(0, 0, 0, 0, '#000');
  d.r(left ? 13 : 0, 0, 3, 6, '#6b4a30'); d.r(left ? 13 : 0, 0, 1, 6, '#7f5a3b'); // trunk
}

function bench(d, left) {
  const X = (x, w = 1) => (left ? x : 16 - x - w);
  d.shadow(left ? 10 : 6, 14, 8, 1.4);
  d.r(X(1, 15), 5, 15, 2, C.woodLight); d.r(X(1, 15), 8, 15, 2, C.woodLight); // slats
  d.r(X(1, 15), 6, 15, 1, C.woodDark); d.r(X(1, 15), 9, 15, 1, C.woodDark);
  d.r(X(2, 2), 10, 2, 4, C.steelDark); // leg
  d.r(X(1, 2), 4, 2, 7, C.steelDark); // armrest
}

const ART = {
  'lobby-floor': (d) => stone(d, L.stone, 3),
  'lobby-floor-b': (d) => stone(d, L.stoneB, 5),
  'runner-l': (d) => runner(d, true),
  'runner-r': (d) => runner(d, false),
  'cafe-floor': (d) => {
    d.r(0, 0, 16, 16, '#b88a5e');
    for (const y of [0, 4, 8, 12]) {
      d.r(0, y, 16, 1, '#9a7049');
      const off = (y / 4) % 2 ? 4 : 10;
      d.r(off, y, 1, 4, '#9a7049');
      d.r(0, y + 1, 16, 1, '#c99c6e', 0.6);
    }
  },
  'gift-floor': (d) => {
    d.r(0, 0, 16, 16, '#e9d8dd');
    d.r(0, 0, 8, 8, '#f2e4e8'); d.r(8, 8, 8, 8, '#f2e4e8');
    d.r(0, 15, 16, 1, '#d6c0c6'); d.r(15, 0, 1, 16, '#d6c0c6');
  },
  'entrance-door': (d) => {
    d.r(0, 0, 16, 16, '#5d6773'); // grate mat
    for (let y = 1; y < 16; y += 3) d.r(1, y, 14, 1, '#3f4752');
    d.r(0, 0, 16, 2, C.steelLight); d.r(0, 2, 16, 1, C.steelDark); // door track
    d.r(0, 0, 1, 16, C.steelDark); d.r(15, 0, 1, 16, C.steelDark);
  },
  'lobby-face-lower': (d) => lobbyLower(d),
  storefront: (d) => {
    // the glass front wall seen from above: a thin frame with glass, light outside
    d.r(0, 0, 16, 16, C.capDark);
    d.r(0, 4, 16, 8, '#a8d4ea'); d.r(0, 4, 16, 8, '#ffffff', 0.15);
    d.r(0, 4, 16, 1, C.steelDark); d.r(0, 11, 16, 1, C.steelDark);
    d.r(7, 4, 2, 8, C.steelDark);
    d.p(3, 6, '#ffffff'); d.p(4, 7, '#ffffff'); d.p(11, 6, '#ffffff');
    d.r(0, 12, 16, 4, '#000000', 0.25);
  },
  'gift-glass-upper': (d) => glassFace(d, true),
  'gift-glass-lower': (d) => glassFace(d, false),
  'gift-sign': (d) => {
    faceUpper(d);
    plate(d, 1, 5, 14, 7, '#b5577a', '#7a3550');
    d.r(3, 7, 2, 3, '#ffffff'); d.r(6, 7, 1, 3, '#ffffff'); d.r(8, 7, 2, 3, '#ffffff'); d.r(11, 7, 2, 3, '#ffffff');
    d.r(3, 7, 10, 1, '#ffffff', 0.4);
  },
  'dir-l': (d) => board(d, 0, L.navy, (x0, x1) => { for (let r = 0; r < 4; r++) { d.r(4, 5 + r * 2, 2, 1, L.gold); d.r(7, 5 + r * 2, x1 - 8, 1, '#e8eef5'); } }),
  'dir-m': (d) => board(d, 1, L.navy, (x0, x1) => { for (let r = 0; r < 4; r++) d.r(1, 5 + r * 2, [12, 9, 14, 7][r], 1, '#e8eef5'); }),
  'dir-r': (d) => board(d, 2, L.navy, () => { for (let r = 0; r < 4; r++) d.r(1, 5 + r * 2, [6, 10, 4, 8][r], 1, '#e8eef5'); d.r(8, 5, 3, 3, C.red); }),
  'menu-l': (d) => board(d, 0, '#2b2b2f', () => { d.r(4, 5, 6, 1, C.yellow); for (let r = 1; r < 4; r++) { d.r(4, 5 + r * 2, 8, 1, '#e6e6e6'); d.r(13, 5 + r * 2, 2, 1, '#9fd3a0'); } }),
  'menu-m': (d) => board(d, 1, '#2b2b2f', () => { d.ellipse(8, 7, 3, 2.5, '#f2efe8'); d.r(7, 5, 2, 1, '#7a5236'); for (let r = 2; r < 4; r++) d.r(2, 5 + r * 2, 12, 1, '#e6e6e6'); }),
  'menu-r': (d) => board(d, 2, '#2b2b2f', () => { d.r(1, 5, 6, 1, C.yellow); for (let r = 1; r < 4; r++) { d.r(1, 5 + r * 2, 8, 1, '#e6e6e6'); d.r(10, 5 + r * 2, 2, 1, '#9fd3a0'); } }),
  'wall-tv': (d) => {
    faceUpper(d);
    d.r(2, 4, 13, 9, '#000000', 0.2);
    d.r(1, 3, 14, 9, '#1c1f26'); d.r(2, 4, 12, 7, '#3f7fb0');
    d.r(2, 8, 12, 3, '#5fa36a'); d.ellipse(10, 6, 2, 1.5, '#f3e6a0'); // a landscape on screen
    d.r(2, 4, 12, 1, '#ffffff', 0.2);
  },
  crest: (d) => {
    faceUpper(d);
    d.ellipse(8, 8.5, 6, 6, '#000000', 0.15);
    d.ellipse(7.5, 8, 6, 6, L.gold);
    d.ellipse(7.5, 8, 5, 5, L.navy);
    d.r(6, 4, 3, 8, '#ffffff'); d.r(3.5, 6.5, 8, 3, '#ffffff'); // cross
    d.r(6, 4, 3, 8, '#ffffff'); d.p(10, 10, '#62b06f'); d.p(11, 9, '#62b06f'); d.p(9, 11, '#62b06f'); // leaf
  },
  'cafe-shelf': (d) => {
    faceLower(d);
    d.r(1, 4, 14, 1, '#7a5236'); d.r(1, 5, 14, 1, '#5d3f2a');
    for (const x of [2, 5, 8, 11]) { d.r(x, 1, 2, 3, x % 2 ? '#f2efe8' : '#c98b5e'); d.r(x, 1, 2, 1, '#ffffff', 0.4); }
    d.r(1, 8, 14, 1, '#7a5236');
    for (const x of [2, 6, 10]) d.r(x, 6, 3, 2, '#8a5a3a');
  },
  'gift-shelf-face': (d) => {
    faceLower(d);
    d.r(1, 2, 14, 1, '#d6c0c6'); d.r(1, 7, 14, 1, '#d6c0c6');
    const cols = ['#e07aa0', C.yellow, '#8fc7c2', '#b39ddb', C.white];
    for (let k = 0; k < 5; k++) { d.r(2 + k * 3, 0, 2, 2, cols[k]); d.r(2 + k * 3, 4, 2, 3, cols[(k + 2) % 5]); }
  },
  'info-desk-l': (d) => deskPiece(d, 'l'),
  'info-desk-m': (d) => { deskPiece(d, 'm'); d.r(4, 2, 7, 3, '#ffffff'); d.r(5, 3, 5, 1, C.blue); }, // brochures
  'info-desk-pc': (d) => {
    deskPiece(d, 'm');
    d.r(4, 0, 8, 5, C.screen); d.r(5, 1, 6, 3, '#3a6f8f'); d.r(7, 5, 2, 1, C.steelDark);
    d.r(12, 3, 2, 2, C.red); // a small bell
  },
  'info-desk-r': (d) => { deskPiece(d, 'r'); d.r(5, 1, 3, 4, '#62b06f'); d.r(5, 4, 3, 1, '#8a5a3a'); },
  'cafe-counter': (d) => cafeCounterBase(d),
  'pastry-case': (d) => {
    cafeCounterBase(d);
    d.r(1, 1, 14, 7, '#d3eef9', 0.6); d.box(1, 1, 14, 7, C.steelDark);
    for (const x of [3, 7, 11]) { d.ellipse(x, 5, 1.6, 1.2, '#d9a35e'); d.p(x, 4, '#f0c890'); }
    d.r(2, 2, 12, 1, '#ffffff', 0.5);
  },
  espresso: (d) => {
    cafeCounterBase(d);
    d.r(2, 0, 12, 7, C.steel); d.r(2, 0, 12, 1, C.steelLight); d.box(2, 0, 12, 7, C.steelDark);
    d.r(4, 2, 8, 2, '#3a3a40'); d.p(5, 4, C.steelDark); d.p(10, 4, C.steelDark);
    d.r(5, 5, 2, 1, '#ffffff'); d.r(9, 5, 2, 1, '#ffffff'); // cups
    d.p(12, 1, C.red);
  },
  register: (d) => {
    cafeCounterBase(d);
    d.r(4, 1, 8, 5, '#3a3a40'); d.r(5, 2, 6, 2, '#4fc3a1'); d.r(4, 5, 8, 1, '#22252b');
    d.r(12, 3, 3, 3, '#c98b5e'); // tip jar
  },
  'cafe-table': (d) => {
    d.shadow(9, 14, 5, 1.6);
    d.r(7, 9, 2, 4, '#3a3a40'); d.r(5, 13, 6, 1, '#3a3a40');
    d.ellipse(8, 7, 6, 4, '#2b2b2f'); d.ellipse(8, 6.5, 5.5, 3.4, '#e8e2d6');
    d.r(5, 5, 2, 2, '#ffffff'); d.p(5, 5, '#8a5a3a'); d.r(9, 6, 3, 1, '#d9a35e');
  },
  'cafe-chair-l': (d) => chairSide(d, true),
  'cafe-chair-r': (d) => chairSide(d, false),
  'flower-shelf': (d) => {
    d.shadow(9, 15, 7, 1.2);
    d.r(1, 8, 14, 7, '#7a5c3e'); d.r(1, 8, 14, 1, '#a07c56'); d.r(1, 14, 14, 1, '#5d4532');
    const fl = ['#e07aa0', '#f2c94c', '#ffffff', '#b39ddb', '#e85d5d'];
    for (let k = 0; k < 4; k++) {
      const x = 2 + k * 3.5;
      d.r(Math.round(x), 6, 3, 3, '#4f7fa0'); // bucket
      for (let j = 0; j < 3; j++) d.ellipse(x + 1 + (j - 1), 3 + (j % 2), 1.4, 1.4, fl[(k + j) % 5]);
      d.r(Math.round(x) + 1, 4, 1, 2, '#3f8f4f');
    }
  },
  'balloon-stand': (d) => {
    d.shadow(9, 15, 4, 1);
    d.r(7, 9, 2, 6, '#8a8478'); d.r(5, 14, 6, 1, '#6b665c');
    for (const [x, y, c] of [[5, 4, '#e85d5d'], [10, 3, '#4a7fb0'], [8, 1, '#f2c94c'], [12, 6, '#62b06f']]) {
      d.r(x, y + 3, 1, 9 - y, '#cccccc', 0.7);
      d.ellipse(x, y + 1, 2.4, 2.8, c); d.p(x - 1, y, '#ffffff', 0.8);
    }
  },
  'plush-shelf': (d) => {
    d.shadow(9, 15, 7, 1.2);
    d.r(1, 2, 14, 13, '#e8dfe2'); d.box(1, 2, 14, 13, '#c9b9be');
    d.r(1, 8, 14, 1, '#c9b9be');
    for (const [x, y, c] of [[4, 5, '#c98b5e'], [8, 5, '#f2efe8'], [12, 5, '#b39ddb'], [5, 11, '#8fc7c2'], [10, 11, '#f2c94c']]) {
      d.ellipse(x, y, 2, 2, c); d.p(x - 1, y - 2, c); d.p(x + 1, y - 2, c); d.p(x - 1, y, C.ink); d.p(x + 1, y, C.ink);
    }
  },
  'card-rack': (d) => {
    d.shadow(9, 15, 5, 1.2);
    d.r(7, 2, 2, 12, C.steelDark); d.r(4, 14, 8, 1, C.steelDark);
    const cols = ['#e07aa0', '#8fc7c2', C.yellow, '#b39ddb', '#ffffff', '#9fc4d6'];
    for (let r = 0; r < 3; r++) for (let k = 0; k < 2; k++) {
      d.r(3 + k * 6, 2 + r * 4, 4, 3, cols[(r * 2 + k) % 6]); d.box(3 + k * 6, 2 + r * 4, 4, 3, '#00000033');
    }
  },
  'gift-counter': (d) => {
    d.shadow(9, 15, 8, 1.2);
    d.r(0, 5, 16, 3, '#f2e4e8'); d.r(0, 5, 16, 1, '#ffffff');
    d.r(0, 8, 16, 6, '#b5577a'); d.r(0, 8, 16, 1, '#7a3550'); d.r(0, 13, 16, 1, '#5d2840');
    d.r(9, 1, 5, 5, '#3a3a40'); d.r(10, 2, 3, 2, '#4fc3a1'); // card reader
    d.r(2, 3, 5, 3, '#ffffff'); d.r(3, 4, 3, 1, '#e07aa0'); // gift bag
  },
  'planter-l': (d) => planter(d, true),
  'planter-r': (d) => planter(d, false),
  'ftree-tl': (d) => treeCanopy(d, 'tl'),
  'ftree-tr': (d) => treeCanopy(d, 'tr'),
  'ftree-bl': (d) => treeCanopy(d, 'bl'),
  'ftree-br': (d) => treeCanopy(d, 'br'),
  'bench-l': (d) => bench(d, true),
  'bench-r': (d) => bench(d, false),
  'sanitizer-stand': (d) => {
    d.shadow(9, 15, 3.5, 1);
    d.r(7, 6, 2, 8, C.steelDark); d.r(5, 14, 6, 1, C.steelDark);
    d.r(5, 1, 6, 6, C.white); d.box(5, 1, 6, 6, C.steel); d.r(6, 3, 4, 2, C.blue); d.r(7, 7, 2, 1, C.steel);
  },
  kiosk: (d) => {
    d.shadow(9, 15, 6, 1.2);
    d.r(6, 10, 4, 4, C.steelDark); d.r(4, 14, 8, 1, C.steelDark);
    d.r(2, 0, 12, 10, L.navy); d.box(2, 0, 12, 10, '#1f3550');
    d.r(3, 1, 10, 8, '#cfe3c2'); // map
    d.r(3, 4, 10, 1, '#e8e2d6'); d.r(7, 1, 1, 8, '#e8e2d6'); // paths
    d.r(4, 2, 2, 1, '#8a5a3a'); d.r(9, 2, 3, 1, C.steel); d.r(10, 6, 2, 2, '#3f8f4f');
    d.p(7, 7, C.red); // you are here
  },
  podium: (d) => {
    d.shadow(9, 15, 6, 1.2);
    d.r(3, 4, 10, 10, '#3b4455'); d.r(3, 4, 10, 2, '#55606f'); d.r(3, 13, 10, 1, '#2a313d');
    d.r(5, 1, 6, 4, C.screen); d.r(6, 2, 4, 2, '#3a6f8f');
    d.r(6, 8, 4, 2, L.gold); // badge emblem
  },
  stanchion: (d) => {
    d.shadow(8, 15, 3, 0.9);
    d.r(7, 3, 2, 11, L.gold); d.r(5, 14, 6, 1, '#9a7a30'); d.r(6, 2, 4, 2, '#e0c070');
    d.r(9, 5, 7, 2, '#8a2f3f'); d.r(9, 5, 7, 1, '#b04a5a'); // rope
  },
  'umbrella-stand': (d) => {
    d.shadow(9, 15, 4, 1);
    d.r(4, 7, 8, 8, C.steelDark); d.r(4, 7, 8, 1, C.steel);
    d.r(5, 1, 1, 7, '#2f5f8a'); d.r(8, 0, 1, 8, '#a83a3a'); d.r(10, 2, 1, 6, '#3f8f4f');
    d.r(4, 1, 2, 2, '#2f5f8a'); d.r(8, 0, 2, 1, '#a83a3a');
  },
  ...pictureArt('info-sign', 5, 1, infoSign),
};

/** A sign hanging from the ceiling on two wires (80x16 px), with an "i" badge; the word is a map label. */
function infoSign(P) {
  for (const x of [10, 69]) P.r(x, 0, 1, 3, '#7d8794');
  P.r(3, 4, 76, 11, '#000000', 0.18);
  P.r(2, 3, 76, 11, '#1f3550'); P.r(3, 4, 74, 9, '#2d4a6b'); P.r(3, 4, 74, 1, '#4a6d94');
  P.ellipse(9, 8.5, 3.5, 3.5, '#f4f1de'); P.r(9, 6, 1, 1, '#2d4a6b'); P.r(9, 8, 1, 3, '#2d4a6b');
}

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
f.autoShade();
f.lights(11, 4, W - 2, 6);
f.lights(19, 4, W - 2, 6);
f.label('Gift Shop', gift.door - 2, 7, 5);
f.label('Elevators', (lifts.x0 + lifts.x1 + 1) / 2, 0, 6);
f.label('Café', (cafe.x0 + cafe.x1 + 1) / 2, 0, 4);
picture(f, 'info-sign', 5, 1, 12, 12, 'above');
f.label('Information', 14.8, 12, 5);

f.write();
