import { LEGACY_W, type Painter } from './common';

// Room layer (static): wall, window, wall monitor, floor and the bed with its pillow and blanket.
// No findings here; equipment that comes with findings is on the equip layer (findings/equipment.ts).

/** The empty room and bed. Drawn with the legacy painter (old 92 x 102 grid). */
export function paintRoom({ rect, px }: Painter): void {
  const W = LEGACY_W;
  rect(0, 0, W, 58, '#c9d8de'); // wall
  rect(0, 40, W, 18, '#b4c6cd'); // lower wall
  rect(0, 39, W, 1, '#9fb3bb'); // rail
  // window, top left
  rect(4, 4, 20, 20, '#9fb3bb');
  rect(5, 5, 18, 18, '#e6f0f3');
  rect(5, 5, 18, 6, '#f2f8fa');
  rect(5, 13, 18, 1, '#b4c6cd');
  rect(13, 5, 1, 18, '#b4c6cd');
  // monitor on the left wall
  rect(5, 26, 15, 11, '#2b3440');
  rect(6, 27, 13, 9, '#13211e');
  rect(7, 31, 3, 1, '#4ade80');
  rect(10, 29, 1, 4, '#4ade80');
  rect(11, 32, 1, 2, '#4ade80');
  rect(12, 31, 4, 1, '#4ade80');
  rect(15, 28, 3, 1, '#f4a261');
  rect(11, 37, 2, 3, '#7d8b96');
  // floor
  rect(0, 90, W, 12, '#8fa3ad');
  for (let x = 0; x < W; x += 12) rect(x, 90, 1, 12, '#82959f');
  rect(0, 96, W, 1, '#82959f');
  // bed: pillow, mattress, frame, wheels
  rect(3, 49, 19, 8, '#eef2f5');
  rect(3, 56, 19, 1, '#cfd8df');
  rect(2, 56, 88, 4, '#eef2f5'); // sheet on top
  rect(2, 60, 88, 8, '#dfe7ec'); // sheet over the side
  rect(2, 67, 88, 1, '#c3ced6');
  rect(70, 56, 20, 12, '#6fa8dc'); // folded blanket at the foot
  rect(70, 56, 20, 2, '#8fbde6');
  rect(70, 67, 20, 1, '#4f86b8');
  rect(1, 68, 90, 4, '#7d8b96'); // frame
  rect(1, 68, 90, 1, '#9aa7b1');
  rect(2, 72, 88, 16, '#5d6b75'); // shadow under the bed
  rect(5, 72, 3, 16, '#7d8b96'); // legs
  rect(84, 72, 3, 16, '#7d8b96');
  rect(3, 87, 7, 3, '#2b3440'); // wheels
  rect(82, 87, 7, 3, '#2b3440');
  px(6, 88, '#5d6b75');
  px(85, 88, '#5d6b75');
  rect(30, 90, 32, 2, '#7f939d'); // shadow under the feet
}
