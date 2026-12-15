import { Canvas, Mask, fillPart, type Hex, type Ramp } from '../character/paint';
import { BODY_H, BODY_W } from './common';

// Small helpers for the full-size (native) drawings of the patient picture, on top of the character
// toolkit (src/art/character/paint.ts: Mask shapes filled with fillPart, which adds the outline and the
// light-from-top-left shading).
//
// Full-size geometry (texture pixels; the old half-size grid doubled, so overlays keep their place):
//   head x 76-107, y 21-57 (ears 72-78 / 105-111)   eyes x 82-87 and 96-101, y 35-39
//   nose x 89-94, y 38-47     mouth x 87-96, y 49-52
//   neck x 84-99, y 52-67                            torso x 62-121, y 66-125 (hips at y 126)
//   sleeves x 54-63 / 120-129, y 68-89               forearms x 55-62 / 121-128 to y 115
//   hands x 53-63 / 120-130, y 114-124               lap x 64-119, y 122-141
//   shins x 72-85 / 98-111, y 140-169                grip socks y 168-179, floor from y 180
// The patient faces the viewer: the patient's LEFT is on the viewer's RIGHT. Mirror: x -> 183 - x.

export { fillPart, type Hex, type Ramp };

/** Mirror image of an x position (the picture's middle is between x = 91 and x = 92). */
export const M = (x: number): number => BODY_W - 1 - x;

/** The middle of the picture, between two pixels. */
export const CX = (BODY_W - 1) / 2;

/** An empty shape the size of the picture. */
export const mask = (): Mask => new Mask(BODY_W, BODY_H);

/** The mirror image of a shape. */
export function mirrored(m: Mask): Mask {
  const o = mask();
  m.each((x, y) => o.put(M(x), y));
  return o;
}

/** One pixel and its mirror image. */
export function pair(c: Canvas, x: number, y: number, hex: Hex, alpha = 1): void {
  c.set(x, y, hex, alpha);
  c.set(M(x), y, hex, alpha);
}

/** A 1-pixel line from a to b. */
export function line(c: Canvas, a: [number, number], b: [number, number], hex: Hex, alpha = 1): void {
  let [x0, y0] = a;
  const [x1, y1] = b;
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    c.set(x0, y0, hex, alpha);
    if (x0 === x1 && y0 === y1) return;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y0 += sy;
    }
  }
}

/** A line through several points. */
export function polyline(c: Canvas, points: [number, number][], hex: Hex, alpha = 1): void {
  for (let i = 1; i < points.length; i++) line(c, points[i - 1], points[i], hex, alpha);
}
