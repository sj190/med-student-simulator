import { blend, ramp, seeded } from '../character/paint';
import { BODY_W as W, type Pens } from './common';
import { fillPart, mask, polyline } from './draw';

// Room layer (static, behind everything): wall with a window and a monitor, the floor, and the bed the
// patient sits on (pillow, sheet, folded blanket, frame, wheels). No findings. Full size.

export function paintRoom({ canvas: c }: Pens): void {
  // wall: a soft gradient, a rail, and the lower wall
  for (let y = 0; y < 78; y++) c.rect(0, y, W, 1, blend('#d3e0e5', '#c6d5db', y / 78));
  c.rect(0, 78, W, 2, '#9fb3bb');
  c.rect(0, 77, W, 1, '#dbe6ea');
  c.rect(0, 80, W, 36, '#b4c6cd');
  c.rect(0, 80, W, 1, '#a6b9c1');
  const rnd = seeded(7);
  for (let i = 0; i < 120; i++) c.set(Math.floor(rnd() * W), Math.floor(rnd() * 116), '#ffffff', 0.12);

  // window with sky, clouds and a sill
  c.rect(8, 8, 40, 40, '#8ea3ac');
  for (let y = 10; y < 46; y++) c.rect(10, y, 36, 1, blend('#bfe0f0', '#eef7fa', (y - 10) / 36));
  for (const [x, y, w] of [[14, 16, 9], [17, 14, 5], [32, 24, 8], [34, 22, 4]]) c.rect(x, y, w, 2, '#ffffff', 0.9);
  c.rect(27, 10, 2, 36, '#a8bcc4');
  c.rect(10, 27, 36, 2, '#a8bcc4');
  c.rect(10, 10, 36, 1, '#7d929b');
  c.rect(10, 10, 1, 36, '#7d929b');
  for (let i = 0; i < 12; i++) c.set(13 + i, 43 - i, '#ffffff', 0.35);
  c.rect(6, 47, 44, 3, '#dfe8ec');
  c.rect(6, 47, 44, 1, '#f2f7f9');
  c.rect(6, 50, 44, 1, '#93a7b0');

  // heart monitor on a wall arm
  c.rect(22, 74, 4, 5, '#7d8b96');
  c.rect(22, 74, 1, 5, '#9aa7b1');
  fillPart(c, mask().rect(10, 52, 30, 22), ramp('#2f3946'));
  c.rect(12, 54, 22, 16, '#0f1c19');
  polyline(c, [[13, 62], [15, 62], [16, 61], [17, 62], [18, 62], [19, 58], [20, 66], [21, 62], [24, 62], [25, 61], [26, 62], [28, 62], [29, 59], [30, 65], [31, 62], [33, 62]], '#4ade80');
  c.rect(28, 55, 5, 2, '#f4a261');
  c.rect(13, 55, 6, 1, '#7cc4ff', 0.7);
  c.set(36, 56, '#4ade80');
  c.set(36, 59, '#f4a261');

  // floor
  c.rect(0, 180, W, 24, '#8fa3ad');
  c.rect(0, 180, W, 1, '#7f939d');
  for (let x = 0; x < W; x += 24) c.rect(x, 181, 1, 23, '#82959f');
  c.rect(0, 192, W, 1, '#82959f');
  for (let i = 0; i < 60; i++) c.set(Math.floor(rnd() * W), 181 + Math.floor(rnd() * 23), '#a3b5be', 0.6);

  // bed: the dark space under it, legs, wheels
  c.rect(4, 144, 176, 32, '#55626c');
  for (let y = 144; y < 150; y++) c.rect(4, y, 176, 1, '#3f4a52', 0.5 - (y - 144) * 0.07);
  for (const x of [10, 168]) fillPart(c, mask().rect(x, 144, 6, 31), ramp('#8a97a1'));
  for (const x of [13, 171]) {
    fillPart(c, mask().ellipse(x, 176.5, 6.5, 3.5), ramp('#2b3440'));
    c.set(x - 1, 175, '#5d6b75');
  }
  c.rect(28, 181, 128, 2, '#7f939d', 0.8); // shade of the bed on the floor

  // frame
  fillPart(c, mask().rect(2, 136, 180, 8), ramp('#7d8b96'));
  c.rect(4, 137, 176, 1, '#b3bec6');

  // sheet over the mattress, hanging down the side in soft folds
  fillPart(c, mask().rect(4, 112, 176, 25), ramp('#e6edf1'), { outline: 'soft' });
  for (const x of [24, 46, 132]) for (let y = 122; y < 135; y++) c.set(x + Math.round((y - 122) * 0.2), y, '#cfdae1');
  c.rect(4, 120, 176, 1, '#d2dce3');
  // pillow at the head of the bed
  fillPart(c, mask().ellipse(25, 105, 20, 8.5).rect(7, 103, 36, 10), ramp('#f4f7f9'), { outline: 'soft' });
  c.rect(11, 101, 12, 1, '#ffffff');
  // folded blanket at the foot
  fillPart(c, mask().rect(140, 112, 40, 24), ramp('#6fa8dc'));
  for (const y of [117, 124, 131]) c.rect(141, y, 38, 1, '#4f86b8');
  for (const y of [114, 121, 128]) c.rect(141, y, 38, 1, '#93c2ea');
  c.rect(141, 113, 2, 22, '#5b95c9');
}
