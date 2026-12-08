// Renders a floor map (all tile layers, plus markers for beds, the attending, spawns and the elevator)
// to a PNG, so a layout can be checked by eye without opening the game.
// Run:  node scripts/render-map.mjs <floor-id> [out.png] [scale] [--clean]
//   e.g. node scripts/render-map.mjs surgery "%TEMP%/surgery-map.png" 2
// Markers: red outline = bed (with its number as dots), yellow = attending, green = start,
// blue = elevator and arrival spots, magenta = people, cyan = things to look at, orange = doors to
// another map. --clean draws no markers (a picture of the place). Labels and people are not drawn.

import { readFileSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { encodePng } from './lib/pixels.mjs';

const clean = process.argv.includes('--clean');
const [, , id, outArg, scaleArg] = process.argv.filter((a) => a !== '--clean');
if (!id) {
  console.log('Usage: node scripts/render-map.mjs <floor-id> [out.png] [scale]');
  process.exit(1);
}
const out = outArg ?? `${id}-map.png`;
const k = Number(scaleArg ?? 1);

/** Minimal PNG reader for the 8-bit RGBA, non-interlaced PNGs our scripts write. */
function readPng(path) {
  const buf = readFileSync(path);
  let pos = 8;
  let W = 0, H = 0;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') { W = data.readUInt32BE(0); H = data.readUInt32BE(4); }
    if (type === 'IDAT') idat.push(data);
    pos += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const px = new Uint8Array(W * H * 4);
  const stride = W * 4;
  for (let y = 0; y < H; y++) {
    const f = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const r = raw[y * (stride + 1) + 1 + x];
      const a = x >= 4 ? px[y * stride + x - 4] : 0;
      const b = y > 0 ? px[(y - 1) * stride + x] : 0;
      const c = x >= 4 && y > 0 ? px[(y - 1) * stride + x - 4] : 0;
      let v = r;
      if (f === 1) v = r + a;
      else if (f === 2) v = r + b;
      else if (f === 3) v = r + ((a + b) >> 1);
      else if (f === 4) { const p = a + b - c; const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v = r + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
      px[y * stride + x] = v & 255;
    }
  }
  return { W, H, px };
}

const map = JSON.parse(readFileSync(`public/assets/maps/${id}-floor.tmj`, 'utf8'));
const T = map.tilewidth;
const W = map.width * T, H = map.height * T;
const px = new Float32Array(W * H * 4);
const blend = (x, y, r, g, b, a) => {
  if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
  const i = (y * W + x) * 4;
  const da = px[i + 3], oa = a + da * (1 - a);
  px[i] = (r * a + px[i] * da * (1 - a)) / (oa || 1);
  px[i + 1] = (g * a + px[i + 1] * da * (1 - a)) / (oa || 1);
  px[i + 2] = (b * a + px[i + 2] * da * (1 - a)) / (oa || 1);
  px[i + 3] = oa;
};
const sheets = map.tilesets.map((ts) => ({ ...ts, img: readPng(`public/assets/tiles/${ts.name}.png`) })).sort((a, b) => b.firstgid - a.firstgid);
for (const layer of map.layers.filter((l) => l.type === 'tilelayer')) {
  layer.data.forEach((gid, n) => {
    if (!gid) return;
    const ts = sheets.find((s) => gid >= s.firstgid);
    const t = gid - ts.firstgid;
    const sx = (t % ts.columns) * T, sy = Math.floor(t / ts.columns) * T;
    const dx = (n % map.width) * T, dy = Math.floor(n / map.width) * T;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const i = ((sy + y) * ts.img.W + sx + x) * 4;
      if (sy + y >= ts.img.H) continue;
      blend(dx + x, dy + y, ts.img.px[i], ts.img.px[i + 1], ts.img.px[i + 2], ts.img.px[i + 3] / 255);
    }
  });
}
const rect = (x0, y0, w, h, [r, g, b]) => {
  for (let x = x0; x < x0 + w; x++) { blend(x, y0, r, g, b, 1); blend(x, y0 + h - 1, r, g, b, 1); }
  for (let y = y0; y < y0 + h; y++) { blend(x0, y, r, g, b, 1); blend(x0 + w - 1, y, r, g, b, 1); }
};
const spawns = map.layers.find((l) => l.name === 'Spawns')?.objects ?? [];
for (const o of clean ? [] : spawns) {
  const prop = (n) => o.properties?.find((p) => p.name === n)?.value;
  const color = o.type === 'bed' ? [230, 40, 40] : o.type === 'npc' ? [250, 210, 40] : o.type === 'elevator' ? [60, 120, 255]
    : o.type === 'person' ? [220, 60, 220] : o.type === 'look' ? [40, 210, 230] : o.type === 'exit' ? [255, 140, 30]
    : o.name === 'start' ? [40, 200, 80] : [60, 120, 255];
  rect(o.x, o.y, o.width, o.height, color);
  if (o.type === 'bed') for (let i = 0; i < Number(prop('bed')); i++) blend(o.x + 2 + (i % 5) * 2, o.y + o.height - 4 - Math.floor(i / 5) * 2, 230, 40, 40, 1);
}
const out2 = { W: W * k, H: H * k, px: new Float32Array(W * k * H * k * 4) };
for (let y = 0; y < out2.H; y++) for (let x = 0; x < out2.W; x++) {
  const s = (Math.floor(y / k) * W + Math.floor(x / k)) * 4, d = (y * out2.W + x) * 4;
  const a = px[s + 3];
  for (let c = 0; c < 3; c++) out2.px[d + c] = px[s + c] * a + 16 * (1 - a);
  out2.px[d + 3] = 1;
}
writeFileSync(out, encodePng(out2));
console.log(`Wrote ${out} (${out2.W}x${out2.H})`);
