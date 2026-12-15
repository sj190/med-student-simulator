// Shared pixel-art toolkit for the tileset scripts (scripts/make-tilesets.mjs and scripts/floors/*.mjs).
// No external packages: a tiny RGBA canvas, drawing helpers in 16px tile coordinates, the shared palette,
// a few reusable pieces (floors, wall faces, carts, desks) and a PNG writer.
//
// Tiles are 32px ("2x" art). Art drawn on the old 16px grid still works: its pixels are drawn 2x2.
// New art is wrapped in hd(...) and draws on the full 32px grid (see docs/ART.md).
//
// Style rules (see docs/FLOORS.md): 16px tiles, top-down "3/4 view" (walls show a dark top "cap" and a
// lit front "face"), light from the top-left so shadows fall down and to the right, outlines in C.ink.

import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

export const T = 32;
export const COLUMNS = 16;
/** The old drawing grid: art not wrapped in hd() draws in 0..15 and each of its pixels is SCALE x SCALE. */
export const LEGACY = 16;
export const SCALE = T / LEGACY;

/** Marks a drawing function as full-resolution: it draws on the 32px grid (0..31). */
export function hd(draw) {
  draw.hd = true;
  return draw;
}

// ---------------------------------------------------------------------------------------------
// Pixel canvas with alpha blending
// ---------------------------------------------------------------------------------------------
export function makeSheet(count) {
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
export function rgb(hex) {
  if (!rgbCache.has(hex)) {
    const n = parseInt(hex.slice(1), 16);
    rgbCache.set(hex, [(n >> 16) & 255, (n >> 8) & 255, n & 255]);
  }
  return rgbCache.get(hex);
}

/**
 * Drawing tools in tile-local coordinates: 0..31 for hd() art, 0..15 for old art (each pixel drawn 2x2).
 * Every helper below goes through p(), so both kinds get all of them.
 */
export function painter(sheet, n, full = false) {
  const ox = (n % COLUMNS) * T;
  const oy = Math.floor(n / COLUMNS) * T;
  const size = full ? T : LEGACY;
  const k = full ? 1 : SCALE;
  const inTile = (x, y) => x >= 0 && y >= 0 && x < size && y < size;
  const d = {
    /** the grid this painter draws on (32 for hd art, 16 for old art) */
    size,
    p(x, y, c, a = 1) {
      if (!inTile(x, y)) return;
      const col = rgb(c);
      for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) sheet.blend(ox + x * k + i, oy + y * k + j, col, a);
    },
    /** makes a pixel fully transparent again */
    erase(x, y) {
      if (!inTile(x, y)) return;
      for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
        const idx = ((oy + y * k + j) * sheet.W + ox + x * k + i) * 4;
        sheet.px[idx] = sheet.px[idx + 1] = sheet.px[idx + 2] = sheet.px[idx + 3] = 0;
      }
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
export function rand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---------------------------------------------------------------------------------------------
// Palette
// ---------------------------------------------------------------------------------------------
export const C = {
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
export function hallBase(d) {
  d.r(0, 0, 16, 16, C.hall);
  d.r(8, 0, 8, 8, '#cdd6de'); d.r(0, 8, 8, 8, '#cdd6de'); // subtle checker
  // 8px linoleum squares: light top-left edge, darker bottom-right grout
  for (const o of [0, 8]) {
    d.r(o, 0, 1, 16, C.hallHi, 0.7); d.r(0, o, 16, 1, C.hallHi, 0.7);
    d.r(o + 7, 0, 1, 16, C.hallLine); d.r(0, o + 7, 16, 1, C.hallLine);
  }
}

export function faceUpper(d) {
  d.r(0, 0, 16, 16, C.wall);
  d.r(0, 0, 16, 2, C.wallShade); // shadow under the cap
  d.r(0, 2, 16, 1, C.wallShade, 0.5);
  const rnd = rand(7);
  for (let i = 0; i < 6; i++) d.p(Math.floor(rnd() * 16), 3 + Math.floor(rnd() * 12), C.wallShade, 0.6);
}

export function faceLower(d) {
  d.r(0, 0, 16, 16, C.wall);
  const rnd = rand(11);
  for (let i = 0; i < 5; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 10), C.wallShade, 0.6);
  d.r(0, 11, 16, 1, C.baseTop);
  d.r(0, 12, 16, 3, C.base);
  d.r(0, 15, 16, 1, C.baseDark);
}

export function plate(d, x, y, w, h, fill, edge) {
  d.r(x + 1, y + 1, w, h, '#000000', 0.18); // shadow on the wall
  d.r(x, y, w, h, fill);
  d.box(x, y, w, h, edge);
}

// ---------------------------------------------------------------------------------------------
// Prop tiles (transparent background, drop shadows included)
// ---------------------------------------------------------------------------------------------
export function cartBody(d, body, dark, light) {
  d.shadow(9, 14.5, 7, 1.8);
  d.r(2, 4, 12, 10, body);
  d.box(2, 4, 12, 10, dark);
  d.r(2, 3, 12, 2, C.steelDark); d.r(2, 3, 12, 1, C.steel); // top
  for (const y of [7, 10]) { d.r(3, y, 10, 1, dark); d.r(7, y - 2, 2, 1, light); }
  d.r(7, 11, 2, 1, light);
  d.r(3, 14, 2, 2, C.ink); d.r(11, 14, 2, 2, C.ink); // wheels
}

export function deskTop(d) {
  d.shadow(9, 15, 8, 1.4);
  d.r(0, 5, 16, 8, C.woodLight);
  d.r(0, 5, 16, 1, '#dcc09a');
  d.r(0, 12, 16, 3, C.wood); // front edge
  d.r(0, 14, 16, 1, C.woodDark);
}

export function shelf(d, top) {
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

export function supplyRack(d, top) {
  d.r(1, 0, 1, 16, C.steelDark); d.r(14, 0, 1, 16, C.steelDark);
  const box = [C.yellow, C.white, C.mint, '#d9a3a3', C.sky];
  for (const y of top ? [4, 11] : [3, 10]) {
    d.r(2, y, 12, 1, C.steel);
    d.r(3, y - 3, 4, 3, box[y % 5]); d.r(8, y - 3, 5, 3, box[(y + 2) % 5]);
    d.r(3, y - 3, 4, 1, '#ffffff', 0.4); d.r(8, y - 3, 5, 1, '#ffffff', 0.4);
  }
  if (!top) d.r(1, 15, 14, 1, C.ink);
}

export function chairBack(d, body, dark) {
  d.shadow(8.5, 14.5, 5, 1.5);
  d.r(5, 12, 6, 1, C.ink); d.r(4, 13, 2, 1, C.ink); d.r(10, 13, 2, 1, C.ink); // star base
  d.r(7, 10, 2, 3, C.steelDark);
  d.r(3, 8, 10, 3, dark); // seat
  d.r(4, 1, 8, 8, body); // backrest
  d.box(4, 1, 8, 8, dark);
  d.r(5, 2, 2, 5, '#ffffff', 0.15);
}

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
export function encodePng({ W, H, px }) {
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
export function scale(sheet, k) {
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


/**
 * Draws a tileset and writes it as a PNG.
 * @param name   file name without .png (public/assets/tiles/<name>.png); also the tileset name in maps
 * @param tiles  [[tileName, blocks], ...] in order (the order is the tile number: append only)
 * @param art    { tileName: (d) => draw with d.p / d.r / d.box / d.ellipse / d.shadow }
 */
export function writeSheet(name, tiles, art) {
  const OUT_DIR = 'public/assets/tiles';
  mkdirSync(OUT_DIR, { recursive: true });
  const sheet = makeSheet(tiles.length);
  const old = [];
  tiles.forEach(([tileName], n) => {
    const draw = art[tileName];
    if (!draw) throw new Error(`No drawing for tile "${tileName}" in ${name}`);
    if (!draw.hd) old.push(tileName);
    draw(painter(sheet, n, !!draw.hd));
  });
  // every tile should be drawn at full resolution (hd); list any still on the old 16px grid
  if (old.length) console.log(`  ${name}: ${old.length} tile(s) still drawn on the old 16px grid: ${old.join(', ')}`);
  writeFileSync(`${OUT_DIR}/${name}.png`, encodePng(sheet));
  if (process.env.PREVIEW_DIR) writeFileSync(`${process.env.PREVIEW_DIR}/${name}-x4.png`, encodePng(scale(sheet, 4)));
  console.log(`Wrote ${OUT_DIR}/${name}.png (${sheet.W}x${sheet.H}, ${tiles.length} tiles)`);
}
