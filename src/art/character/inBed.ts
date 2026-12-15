import type { Appearance } from '../../content';
import { drawFrame, skinRamp } from './figure';
import { CHAR_W } from './frame';
import { Canvas, fillPart, Mask, ramp, shade } from './paint';

// A patient lying in bed, seen from above: the same head and face as a standing character (so the
// patient on the map matches the case screen), a hospital gown, and a blanket over the body.
// The texture covers the bed's two tiles (48 x 96) and is transparent elsewhere.

export const BED_W = 48;
export const BED_H = 96;

const GOWN = '#a9d3cb';
const BLANKET = '#6f9fd4';
const SHEET = '#f4f7fa';

export function drawPatientInBed(c: Canvas, a: Appearance): void {
  const mask = () => new Mask(BED_W, BED_H);
  // head and shoulders from the standing figure, in a gown, moved up onto the pillow
  const figure = drawFrame({ ...a, outfit: 'scrubs', shirt: GOWN, coat: 'none', stethoscope: false, badge: false, glasses: a.glasses }, 'down', 0);
  const top = new Canvas(CHAR_W, 40);
  for (let y = 0; y < 40; y++) for (let x = 0; x < CHAR_W; x++) {
    const i = (y * CHAR_W + x) * 4;
    top.data.set(figure.data.subarray(i, i + 4), i);
  }
  c.draw(top, 0, -4);
  // gown print
  for (const [x, y] of [[17, 33], [29, 32], [21, 35], [27, 35]] as const) c.tint(x, y, shade(GOWN, -0.2), 1);

  // blanket, folded back at the top to show the sheet
  const br = ramp(BLANKET);
  const blanket = mask().rect(5, 36, 38, 48);
  fillPart(c, blanket, br, { shadow: 3 });
  fillPart(c, mask().rect(5, 34, 38, 5), ramp(SHEET), { shadow: 1 });
  // the shape of the legs under the blanket
  for (const x of [18, 29]) for (let y = 56; y <= 80; y++) c.set(x, y, br.dark);
  for (const x of [17, 28]) for (let y = 58; y <= 78; y++) c.set(x, y, br.light);
  c.rect(14, 80, 7, 2, br.light);
  c.rect(27, 80, 7, 2, br.light);

  // arms resting on top of the blanket
  const skin = skinRamp(a.skin);
  for (const x of [8, 35]) {
    fillPart(c, mask().rect(x, 37, 5, 8), ramp(GOWN));
    fillPart(c, mask().rect(x, 44, 5, 9), skin);
    fillPart(c, mask().ellipse(x + 2.5, 54, 2.6, 2.6), skin);
  }
  // IV site dressing on one forearm, with the line running off the bed
  c.rect(36, 47, 3, 3, '#ffffff');
  c.rect(37, 48, 1, 1, '#d7dde3');
  for (let y = 46; y >= 38; y--) c.set(40 + Math.floor((46 - y) / 3), y, '#cfe3ee');
}
