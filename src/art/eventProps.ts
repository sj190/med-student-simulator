import type * as Phaser from 'phaser';
import { Canvas, shade } from './character/paint';

// Things that appear on the map only during a random encounter (content/events/ "props"): a crashed car,
// a fallen bicycle. Drawn in code at the map's resolution (32 px per tile), side view, light from top-left.

export interface PropArt {
  /** size in tiles (the tiles it stands on are blocked while it is there) */
  w: number;
  h: number;
  draw: (c: Canvas) => void;
}

const INK = '#2a313d';

function disc(c: Canvas, cx: number, cy: number, r: number, hex: string): void {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) c.set(cx + x, cy + y, hex);
}

function wheel(c: Canvas, cx: number, cy: number): void {
  disc(c, cx, cy, 8, INK);
  disc(c, cx, cy, 5, '#8a97a2');
  disc(c, cx, cy, 2, '#3b4455');
  c.set(cx - 3, cy - 3, '#c9d3d9');
  c.set(cx - 2, cy - 4, '#c9d3d9');
}

/** A small car, side view, 96 x 64, facing right. `crumple` pushes the front in and lifts the hood. */
function car(c: Canvas, paint: string, opts: { crumple?: boolean; doorOpen?: boolean } = {}): void {
  const hi = shade(paint, 0.3);
  const lo = shade(paint, -0.25);
  c.rect(5, 58, opts.crumple ? 78 : 86, 5, '#000000', 0.2);
  const nose = opts.crumple ? 78 : 90;
  // lower body
  c.rect(4, 34, nose - 4, 21, INK);
  c.rect(3, 38, 1, 14, INK);
  c.rect(5, 35, nose - 6, 19, paint);
  c.rect(5, 35, nose - 6, 2, hi);
  c.rect(5, 48, nose - 6, 6, lo);
  c.rect(6, 45, nose - 8, 1, lo);
  if (opts.doorOpen) {
    // the far door stands open toward the sidewalk: its window and edge show behind the hood
    for (let i = 0; i < 22; i++) {
      const x = 60 + Math.floor(i * 0.35);
      c.rect(x, 13 + i, 13, 1, INK);
      if (i > 0) c.rect(x + 1, 13 + i, 11, 1, i < 12 ? '#8fc3dd' : i < 13 ? INK : paint);
      if (i > 0 && i < 4) c.rect(x + 1, 13 + i, 11, 1, '#b9dcec');
    }
    c.rect(68, 28, 4, 1, INK);
  }
  // cabin: slanted front and back windows
  for (let i = 0; i < 17; i++) {
    const y = 18 + i;
    const x0 = 22 - Math.floor(i * 0.55);
    const x1 = 56 + Math.floor(i * 0.75);
    c.rect(x0, y, x1 - x0, 1, INK);
    c.rect(x0 + 1, y, x1 - x0 - 2, 1, i < 3 ? (i < 1 ? hi : paint) : '#8fc3dd');
    if (i >= 3 && i < 7) c.rect(x0 + 3, y, x1 - x0 - 7, 1, '#b9dcec');
  }
  c.rect(39, 20, 3, 15, paint);
  c.rect(12, 34, 58, 1, INK);
  for (let i = 0; i < 9; i++) {
    c.set(27 + i, 31 - i, '#ffffff', 0.7);
    c.set(47 + i, 31 - i, '#ffffff', 0.7);
  }
  // door lines, handles, lights
  c.rect(40, 36, 1, 17, lo);
  c.rect(66, 37, 1, 11, lo);
  c.rect(16, 37, 1, 11, lo);
  c.rect(33, 39, 5, 1, INK);
  c.rect(59, 39, 5, 1, INK);
  c.rect(4, 38, 3, 5, '#e8483f');
  if (opts.crumple) {
    // pushed-in front: hood bent up, jagged edge, broken light, a bent signpost and steam
    c.rect(68, 27, 9, 2, INK);
    c.rect(65, 29, 12, 2, INK);
    c.rect(62, 31, 14, 3, INK);
    c.rect(66, 29, 9, 2, hi);
    c.rect(64, 31, 11, 2, paint);
    c.rect(70, 34, 6, 2, '#3b4455'); // engine bay
    for (const [x, y] of [[78, 37], [79, 40], [78, 43], [80, 46], [79, 49], [78, 52]]) c.rect(x, y, 2, 3, INK);
    c.rect(75, 39, 3, 4, '#8a97a2');
    c.set(76, 40, '#ffe9a0');
    for (let i = 0; i < 50; i++) c.rect(81 + Math.floor((50 - i) * 0.22), 6 + i, 3, 1, i % 50 < 2 ? INK : '#8a97a2');
    for (let i = 0; i < 50; i++) c.set(81 + Math.floor((50 - i) * 0.22), 6 + i, '#c9d3d9');
    c.rect(84, 0, 14, 11, INK); // sign plate
    c.rect(85, 1, 12, 9, '#2f6fb0');
    c.rect(87, 4, 8, 3, '#ffffff');
    for (const [x, y, w, a] of [[70, 20, 7, 0.55], [73, 14, 9, 0.45], [69, 8, 8, 0.35], [74, 3, 6, 0.25]]) {
      c.rect(x, y, w, 4, '#eef2f5', a);
      c.rect(x + 1, y - 1, w - 2, 1, '#ffffff', a);
      c.rect(x + 1, y + 4, w - 2, 1, '#d3dbe2', a);
    }
    for (const [x, y] of [[82, 57], [86, 59], [90, 56], [78, 60], [93, 60]]) c.rect(x, y, 2, 1, '#cfe3ec'); // glass
    wheel(c, 67, 55);
  } else {
    c.rect(86, 38, 4, 5, '#ffe9a0');
    c.rect(86, 38, 4, 1, '#ffffff');
    c.rect(87, 48, 5, 4, '#8a97a2');
    wheel(c, 74, 55);
  }
  wheel(c, 20, 55);
}

/** A bicycle lying on its side, 64 x 32. */
function bike(c: Canvas): void {
  c.rect(4, 26, 54, 3, '#000000', 0.15);
  const ring = (cx: number, cy: number) => {
    for (let a = 0; a < 96; a++) {
      const t = (a / 96) * Math.PI * 2;
      c.rect(Math.round(cx + Math.cos(t) * 11), Math.round(cy + Math.sin(t) * 7), 2, 1, INK);
      if (a % 12 === 0) for (let r = 2; r < 10; r++) c.set(cx + Math.cos(t) * r, cy + Math.sin(t) * r * 0.62, '#aab6bf', 0.8);
    }
    c.rect(cx - 1, cy - 1, 3, 2, '#8a97a2');
  };
  ring(14, 19);
  ring(48, 21);
  const line = (x0: number, y0: number, x1: number, y1: number, hex: string) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) c.rect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), 2, 2, hex);
  };
  const red = '#c8443c';
  line(14, 18, 27, 20, red);
  line(27, 20, 40, 10, red);
  line(14, 18, 24, 9, red);
  line(24, 9, 40, 10, red);
  line(24, 9, 27, 20, red);
  line(40, 10, 48, 20, '#8a97a2');
  line(40, 10, 42, 4, '#8a97a2');
  c.rect(38, 2, 10, 2, INK); // handlebar
  c.rect(20, 6, 8, 3, INK); // saddle
  c.rect(26, 19, 4, 4, INK); // crank
}

/** A folding first-aid table with towels, and a big tub of ice water beside it, 64 x 32. */
function firstAid(c: Canvas): void {
  c.rect(1, 28, 60, 3, '#000000', 0.15);
  for (const x of [3, 27]) c.rect(x, 14, 2, 15, '#8a97a2'); // table
  c.rect(1, 11, 31, 4, INK);
  c.rect(2, 11, 29, 2, '#f4f7f9');
  c.rect(2, 13, 29, 1, '#c9d3d9');
  c.rect(4, 6, 8, 5, '#eef2f5'); // folded towels
  c.rect(4, 8, 8, 1, '#b8c2ca');
  c.rect(4, 6, 8, 1, '#8fc3dd');
  c.rect(17, 3, 11, 8, INK); // first-aid box
  c.rect(18, 4, 9, 6, '#d0453a');
  c.rect(21, 5, 3, 4, '#ffffff');
  c.rect(20, 6, 5, 2, '#ffffff');
  c.rect(35, 13, 27, 16, INK); // tub
  c.rect(36, 14, 25, 14, '#4a7fb0');
  c.rect(36, 14, 2, 14, '#7ba7cf');
  c.rect(58, 14, 3, 14, '#38648c');
  c.rect(34, 11, 29, 4, INK);
  c.rect(35, 12, 27, 2, '#bfe3f2'); // water and ice
  for (const x of [37, 43, 50, 56]) c.rect(x, 10, 4, 3, '#ffffff', 0.9);
}

export const EVENT_PROPS: Record<string, PropArt> = {
  'car-crashed': { w: 3, h: 2, draw: (c) => car(c, '#4a7fb0', { crumple: true }) },
  'car-door-open': { w: 3, h: 2, draw: (c) => car(c, '#d9a441', { doorOpen: true }) },
  'first-aid-table': { w: 2, h: 1, draw: firstAid },
  'bike-fallen': { w: 2, h: 1, draw: bike },
};

/** The texture for a prop (built once). */
export function eventPropTexture(scene: Phaser.Scene, id: string): string {
  const art = EVENT_PROPS[id];
  if (!art) throw new Error(`Unknown encounter prop "${id}" (src/art/eventProps.ts)`);
  const key = `event-prop-${id}`;
  if (scene.textures.exists(key)) return key;
  const c = new Canvas(art.w * 32 + (id === 'car-crashed' ? 4 : 0), art.h * 32);
  art.draw(c);
  const tex = scene.textures.createCanvas(key, c.w, c.h);
  if (!tex) throw new Error(`Could not create texture ${key}`);
  tex.context.putImageData(new ImageData(new Uint8ClampedArray(c.data), c.w, c.h), 0, 0);
  tex.refresh();
  return key;
}
