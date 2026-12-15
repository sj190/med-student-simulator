import type { Appearance } from '../../content';
import { drawFrame, skinRamp } from './figure';
import { CHAR_W } from './frame';
import { Canvas, fillPart, Mask, ramp, shade } from './paint';

// A patient lying in bed, seen from above: the same head and face as a standing character (so the
// patient on the map matches the case screen), a hospital gown, and a blanket over the body.
// The texture covers the bed's two tiles (32 x 64) and is transparent elsewhere.

export const BED_W = 32;
export const BED_H = 64;

const GOWN = '#a9d3cb';
const BLANKET = '#6f9fd4';
const SHEET = '#f4f7fa';

export function drawPatientInBed(c: Canvas, a: Appearance): void {
  const mask = () => new Mask(BED_W, BED_H);
  // head and shoulders from the standing figure, in a gown, moved up onto the pillow
  const figure = drawFrame({ ...a, outfit: 'scrubs', shirt: GOWN, coat: 'none', stethoscope: false, badge: false }, 'down', 0);
  const rows = 27;
  const top = new Canvas(CHAR_W, rows);
  top.data.set(figure.data.subarray(0, CHAR_W * rows * 4));
  c.draw(top, 0, -3);
  // gown print
  for (const [x, y] of [[12, 21], [19, 21], [14, 23], [17, 23]] as const) c.tint(x, y, shade(GOWN, -0.2), 1);

  // blanket, folded back at the top to show the sheet
  const br = ramp(BLANKET);
  fillPart(c, mask().rect(3, 24, 26, 32), br, { shadow: 2 });
  fillPart(c, mask().rect(3, 23, 26, 3), ramp(SHEET), { shadow: 0 });
  // the shape of the legs under the blanket
  for (const x of [12, 19]) for (let y = 37; y <= 52; y++) c.set(x, y, br.dark);
  for (const x of [11, 18]) for (let y = 39; y <= 51; y++) c.set(x, y, br.light);
  c.rect(9, 53, 5, 1, br.light);
  c.rect(18, 53, 5, 1, br.light);

  // arms resting on top of the blanket
  const skin = skinRamp(a.skin);
  for (const x of [5, 23]) {
    fillPart(c, mask().rect(x, 25, 4, 5), ramp(GOWN));
    fillPart(c, mask().rect(x, 29, 4, 6), skin);
    fillPart(c, mask().ellipse(x + 2, 36, 1.8, 1.8), skin);
  }
  // IV site dressing on one forearm, with the line running off the bed
  c.rect(24, 31, 2, 2, '#ffffff');
  c.set(25, 32, '#d7dde3');
  for (let y = 30; y >= 25; y--) c.set(27 + Math.floor((30 - y) / 3), y, '#cfe3ee');
}
