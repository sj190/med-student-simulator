// Draws the placeholder tileset for the IM floor and saves it as a PNG.
// Run:  node scripts/make-tileset.mjs
// Output: public/assets/tiles/im-floor-tiles.png  (8 columns x 2 rows of 16px tiles)
//
// This is throwaway placeholder art. When real art exists (milestone M6), replace the PNG with a
// drawn one that keeps the same tile order, and the map keeps working without code changes.

import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { dirname } from 'node:path';

const T = 16;
const COLS = 8;
const ROWS = 2;
const W = T * COLS;
const H = T * ROWS;
const OUT = 'public/assets/tiles/im-floor-tiles.png';

const px = new Uint8Array(W * H * 4); // RGBA, starts fully transparent

function hex(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}
function put(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const [r, g, b, a] = hex(c);
  const i = (y * W + x) * 4;
  px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a;
}
// Every drawing helper works in tile-local coordinates (0..15) for tile number `n`.
function tile(n) {
  const ox = (n % COLS) * T;
  const oy = Math.floor(n / COLS) * T;
  return {
    rect(x, y, w, h, c) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(ox + x + i, oy + y + j, c);
    },
    dot(x, y, c) { put(ox + x, oy + y, c); },
  };
}

// ---- Floors -------------------------------------------------------------
function hallFloor(t) {
  t.rect(0, 0, 16, 16, '#c9d3dc');
  t.rect(0, 15, 16, 1, '#b4c0cb');
  t.rect(15, 0, 1, 16, '#b4c0cb');
  t.dot(4, 5, '#bcc7d1'); t.dot(10, 11, '#bcc7d1');
}
function roomFloor(t) {
  t.rect(0, 0, 16, 16, '#e6dcc6');
  for (const y of [3, 7, 11, 15]) t.rect(0, y, 16, 1, '#d8ccb2');
  t.rect(5, 0, 1, 3, '#d8ccb2'); t.rect(11, 4, 1, 3, '#d8ccb2');
  t.rect(3, 8, 1, 3, '#d8ccb2'); t.rect(13, 12, 1, 3, '#d8ccb2');
}
function wall(t) {
  t.rect(0, 0, 16, 16, '#5b6b7d');
  t.rect(0, 0, 16, 4, '#3d4a5a');
  t.rect(0, 15, 16, 1, '#46546a');
  t.rect(0, 9, 16, 1, '#52617a');
}

const tiles = [
  // 0: hallway floor
  (t) => hallFloor(t),
  // 1: patient-room floor
  (t) => roomFloor(t),
  // 2: wall  (blocks)
  (t) => wall(t),
  // 3: window in wall  (blocks)
  (t) => {
    wall(t);
    t.rect(2, 5, 12, 8, '#e8eef3');
    t.rect(3, 6, 10, 6, '#9fd3f0');
    t.rect(7, 6, 2, 6, '#e8eef3');
    t.rect(4, 7, 2, 1, '#d6f0fb');
  },
  // 4: doorway  (walkable)
  (t) => {
    t.rect(0, 0, 16, 16, '#aab6c1');
    t.rect(0, 0, 2, 16, '#3d4a5a');
    t.rect(14, 0, 2, 16, '#3d4a5a');
    t.rect(2, 0, 12, 1, '#8e9aa6');
    t.rect(2, 15, 12, 1, '#8e9aa6');
  },
  // 5: bed, head end with pillow  (blocks)
  (t) => {
    t.rect(1, 0, 14, 16, '#7d8ea0');
    t.rect(2, 2, 12, 14, '#f2f4f7');
    t.rect(4, 3, 8, 5, '#ffffff');
    t.rect(4, 8, 8, 1, '#cfd6de');
    t.rect(1, 0, 14, 2, '#5c6b7c');
  },
  // 6: bed, foot end with blanket  (blocks)
  (t) => {
    t.rect(1, 0, 14, 16, '#7d8ea0');
    t.rect(2, 0, 12, 13, '#6fa8dc');
    t.rect(2, 0, 12, 2, '#f2f4f7');
    t.rect(2, 12, 12, 1, '#4f86b8');
    t.rect(1, 14, 14, 2, '#5c6b7c');
  },
  // 7: nurses' station counter  (blocks)
  (t) => {
    t.rect(0, 0, 16, 16, '#8a6d4f');
    t.rect(0, 0, 16, 5, '#b08a62');
    t.rect(0, 5, 16, 1, '#6e5640');
    t.rect(0, 15, 16, 1, '#6e5640');
  },
  // 8: counter with a computer  (blocks)
  (t) => {
    t.rect(0, 0, 16, 16, '#8a6d4f');
    t.rect(0, 0, 16, 5, '#b08a62');
    t.rect(0, 5, 16, 1, '#6e5640');
    t.rect(3, 0, 10, 8, '#20252e');
    t.rect(4, 1, 8, 5, '#4fc3a1');
    t.rect(7, 8, 2, 2, '#20252e');
    t.rect(5, 6, 2, 1, '#2d8f74');
  },
  // 9: chair  (blocks)
  (t) => {
    t.rect(3, 2, 10, 4, '#2f5f8a');
    t.rect(3, 6, 10, 6, '#4a7fb0');
    t.rect(3, 12, 2, 3, '#3a4350');
    t.rect(11, 12, 2, 3, '#3a4350');
  },
  // 10: potted plant  (blocks)
  (t) => {
    t.rect(4, 1, 8, 9, '#3f8f4f');
    t.rect(2, 3, 12, 5, '#3f8f4f');
    t.rect(5, 2, 2, 2, '#62b06f'); t.rect(9, 4, 2, 2, '#62b06f');
    t.rect(5, 10, 6, 5, '#b5653d');
    t.rect(4, 10, 8, 1, '#8f4c2c');
  },
  // 11: sink  (blocks)
  (t) => {
    t.rect(1, 2, 14, 10, '#dfe6ec');
    t.rect(3, 4, 10, 6, '#b8c4ce');
    t.rect(7, 1, 2, 4, '#8e9aa6');
    t.rect(1, 12, 14, 1, '#9aa6b2');
  },
  // 12: attending's rug  (walkable)
  (t) => {
    t.rect(0, 0, 16, 16, '#2f7f7a');
    t.rect(1, 1, 14, 14, '#e9c46a');
    t.rect(2, 2, 12, 12, '#2f7f7a');
    t.rect(7, 4, 2, 8, '#f4f1de');
    t.rect(4, 7, 8, 2, '#f4f1de');
  },
  // 13: elevator doors  (blocks)
  (t) => {
    t.rect(0, 0, 16, 16, '#6b7682');
    t.rect(1, 3, 14, 13, '#aeb8c2');
    t.rect(7, 3, 1, 13, '#6b7682');
    t.rect(6, 0, 4, 2, '#e9c46a');
  },
  // 14: whiteboard on wall  (blocks)
  (t) => {
    wall(t);
    t.rect(0, 4, 16, 9, '#f7f7f7');
    t.rect(0, 12, 16, 1, '#c3cbd3');
    t.rect(2, 6, 6, 1, '#4a7fb0');
    t.rect(2, 8, 9, 1, '#d94b4b');
    t.rect(10, 6, 4, 1, '#3f8f4f');
  },
  // 15: spare (empty) — free slot for a future tile
  () => {},
];

tiles.forEach((draw, n) => draw(tile(n)));

// ---- Minimal PNG writer (no external packages) ---------------------------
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
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
const raw = Buffer.alloc((W * 4 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 4 + 1)] = 0; // filter: none
  Buffer.from(px.buffer, y * W * 4, W * 4).copy(raw, y * (W * 4 + 1) + 1);
}
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw)),
  chunk('IEND', Buffer.alloc(0)),
]);
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, png);
console.log(`Wrote ${OUT} (${W}x${H})`);
