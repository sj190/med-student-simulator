import type { Setting } from '../../content/catalogs';
import { LEGACY_W, type Painter } from './common';

// Room layer (static): wall, window, wall monitor, floor and the bed with its pillow and blanket.
// No findings here; equipment that comes with findings is on the equip layer (findings/equipment.ts).

//
// Where the patient is (`setting` in a case file): ward (default), ed (a curtained ED bay with a stretcher),
// street, campus and lobby. The seat is always at the same height, so the patient fits every place.

/** The background and what the patient sits on. Drawn with the legacy painter (old 92 x 102 grid). */
export function paintRoom(p: Painter, setting: Setting = 'ward'): void {
  if (setting === 'ed') paintEdBay(p);
  else if (setting === 'street') paintStreet(p);
  else if (setting === 'campus') paintCampus(p);
  else if (setting === 'lobby') paintLobby(p);
  else paintWard(p);
}

/** The heart monitor on the wall (ward and ED). */
function paintMonitor({ rect }: Painter): void {
  rect(5, 26, 15, 11, '#2b3440');
  rect(6, 27, 13, 9, '#13211e');
  rect(7, 31, 3, 1, '#4ade80');
  rect(10, 29, 1, 4, '#4ade80');
  rect(11, 32, 1, 2, '#4ade80');
  rect(12, 31, 4, 1, '#4ade80');
  rect(15, 28, 3, 1, '#f4a261');
  rect(11, 37, 2, 3, '#7d8b96');
}

/** An Emergency Department bay: a curtain on a ceiling rail, a wall panel, a stretcher with side rails. */
function paintEdBay(p: Painter): void {
  const { rect } = p;
  const W = LEGACY_W;
  rect(0, 0, W, 90, '#d6dde2'); // back wall
  rect(0, 40, W, 50, '#c2ccd3');
  // curtain across the right two thirds, hanging from a rail, with folds
  rect(0, 3, W, 2, '#8a97a2');
  rect(26, 5, W - 26, 60, '#7fa3c4');
  for (let x = 28; x < W; x += 6) {
    rect(x, 5, 2, 60, '#6c91b4');
    rect(x + 3, 5, 1, 60, '#94b5d2');
  }
  for (let x = 28; x < W; x += 6) rect(x, 4, 1, 2, '#5d6b75'); // hooks
  rect(26, 63, W - 26, 2, '#5f84a7');
  // wall panel with outlets on the left, the monitor over it
  rect(2, 10, 20, 12, '#eef2f5');
  rect(2, 21, 20, 1, '#aab6bf');
  rect(4, 13, 4, 5, '#4f9d69'); // oxygen
  rect(10, 13, 4, 5, '#e9c46a'); // air
  rect(16, 13, 4, 5, '#d94b4b'); // red emergency power
  paintMonitor(p);
  // floor with the red line that leads to the trauma bays
  rect(0, 90, W, 12, '#a9b4bb');
  for (let x = 0; x < W; x += 12) rect(x, 90, 1, 12, '#9aa6ae');
  rect(0, 97, W, 2, '#c8443c');
  // stretcher: raised back rest, thin mattress, frame, side rail, one post, wheels
  rect(3, 46, 18, 11, '#3b4a5c');
  rect(3, 46, 18, 1, '#5a6c82');
  rect(4, 48, 14, 7, '#eef2f5'); // pillow
  rect(2, 56, 88, 4, '#eef2f5'); // sheet
  rect(2, 60, 88, 7, '#3b4a5c'); // mattress
  rect(2, 60, 88, 1, '#5a6c82');
  rect(1, 67, 90, 3, '#aab6bf'); // frame
  rect(1, 69, 90, 1, '#7d8b96');
  rect(68, 60, 20, 1, '#dfe5ea'); // folded side rail
  rect(68, 64, 20, 1, '#dfe5ea');
  for (const x of [70, 78, 86]) rect(x, 60, 1, 6, '#dfe5ea');
  rect(4, 70, 84, 18, '#8c99a3'); // shadow under it
  rect(14, 70, 4, 16, '#5d6b75');
  rect(74, 70, 4, 16, '#5d6b75');
  rect(8, 84, 76, 2, '#5d6b75');
  rect(8, 86, 6, 4, '#2b3440');
  rect(78, 86, 6, 4, '#2b3440');
  rect(30, 90, 32, 2, '#929ea6'); // shadow under the feet
}

/** Sky with soft clouds down to row `h`. */
function paintSky({ rect }: Painter, h: number): void {
  rect(0, 0, LEGACY_W, h, '#a9d3ea');
  rect(0, 0, LEGACY_W, 8, '#97c7e4');
  for (const [x, y, w] of [[8, 9, 14], [62, 6, 18], [74, 16, 12]]) {
    rect(x, y, w, 3, '#e8f4fa');
    rect(x + 3, y - 2, w - 7, 2, '#f6fbfd');
  }
}

/** The street by the hospital: buildings across the road, asphalt, a low wall by the sidewalk to sit on. */
function paintStreet(p: Painter): void {
  const { rect } = p;
  const W = LEGACY_W;
  paintSky(p, 40);
  // buildings across the road
  rect(0, 14, 24, 32, '#a65a48');
  rect(0, 14, 24, 2, '#7f4335');
  for (const y of [19, 28]) for (const x of [3, 10, 17]) {
    rect(x, y, 4, 6, '#cfe3ec');
    rect(x, y + 5, 4, 1, '#8fb0c0');
  }
  rect(66, 20, 26, 26, '#c9b48c');
  rect(66, 20, 26, 2, '#a18e6a');
  for (const y of [25, 34]) for (const x of [70, 77, 84]) {
    rect(x, y, 4, 5, '#cfe3ec');
    rect(x, y + 4, 4, 1, '#8fb0c0');
  }
  rect(24, 32, 42, 14, '#5c9a52'); // trees between them
  for (const x of [25, 36, 47, 57]) rect(x, 29, 8, 4, '#5c9a52');
  rect(24, 41, 42, 5, '#4a8143');
  rect(0, 45, W, 3, '#c6cbd0'); // far sidewalk
  rect(0, 48, W, 42, '#565c66'); // road
  for (let x = 2; x < W; x += 20) rect(x, 52, 10, 1, '#e3c25a');
  paintLowWall(p);
  rect(0, 90, W, 12, '#c6cbd0'); // near sidewalk
  for (let x = 0; x < W; x += 16) rect(x, 90, 1, 12, '#aeb5bb');
  rect(30, 90, 32, 2, '#aeb5bb'); // shadow under the feet
}

function paintLowWall({ rect }: Painter): void {
  rect(2, 56, 88, 4, '#dcd6c8'); // the top of a low stone wall
  rect(2, 56, 88, 1, '#ece7db');
  rect(3, 60, 86, 30, '#b9b2a2');
  rect(3, 60, 86, 1, '#8f897b');
  for (let y = 66; y < 90; y += 6) rect(3, y, 86, 1, '#a39c8c');
  for (let y = 60; y < 90; y += 6) for (let x = 3 + ((y / 6) % 2) * 6; x < 88; x += 12) rect(x, y, 1, 6, '#a39c8c');
}

/** The campus lawn: trees, the red-brick school behind, a park bench. */
function paintCampus(p: Painter): void {
  const { rect } = p;
  const W = LEGACY_W;
  paintSky(p, 34);
  rect(58, 14, 34, 24, '#a65a48'); // School of Medicine
  rect(58, 12, 34, 3, '#5e4a44');
  for (const y of [18, 27]) for (const x of [62, 70, 78, 86]) {
    rect(x, y, 4, 6, '#cfe3ec');
    rect(x, y + 5, 4, 1, '#8fb0c0');
  }
  rect(0, 34, W, 56, '#6fae5c'); // lawn
  rect(0, 34, W, 4, '#5c9a52'); // hedge line
  for (const [x, y] of [[4, 44], [84, 48], [76, 42], [22, 47], [88, 80], [2, 76]]) rect(x, y, 2, 1, '#8cc674');
  rect(11, 28, 4, 22, '#7a4f30'); // tree on the left
  rect(3, 12, 20, 18, '#3f8f4f');
  rect(6, 9, 14, 3, '#3f8f4f');
  rect(1, 16, 24, 10, '#3f8f4f');
  rect(6, 11, 8, 5, '#5cab64');
  rect(12, 26, 11, 3, '#2f7340');
  paintBench(p, '#a9713f', '#c48a52', '#7d5230');
  rect(0, 90, W, 12, '#d8c9ab'); // path
  for (let x = 6; x < W; x += 14) rect(x, 90, 1, 6, '#c3b393');
  rect(0, 96, W, 1, '#c3b393');
  rect(30, 90, 32, 2, '#c3b393'); // shadow under the feet
}

/** The hospital lobby: warm wall with a wood rail, a big window, a plant, a row of teal seats. */
function paintLobby(p: Painter): void {
  const { rect } = p;
  const W = LEGACY_W;
  rect(0, 0, W, 90, '#efe6d4');
  rect(0, 38, W, 9, '#a87b4c'); // wood rail
  rect(0, 38, W, 1, '#c49a67');
  rect(0, 46, W, 1, '#7d5a36');
  rect(0, 47, W, 43, '#e2d7c1');
  rect(62, 5, 26, 28, '#8a97a2'); // window onto the campus
  rect(63, 6, 24, 26, '#a9d3ea');
  rect(63, 22, 24, 10, '#6fae5c');
  rect(74, 6, 1, 26, '#8a97a2');
  rect(6, 24, 14, 12, '#3f8f4f'); // plant
  rect(3, 28, 20, 8, '#3f8f4f');
  rect(9, 20, 6, 5, '#5cab64');
  rect(8, 36, 10, 12, '#c4683f');
  rect(8, 36, 10, 2, '#dc8257');
  // a row of joined seats: teal backs and cushions on a steel beam
  for (const x of [2, 32, 62]) {
    rect(x, 42, 28, 14, '#2f7f7a');
    rect(x, 42, 28, 2, '#4a9a94');
    rect(x, 56, 28, 8, '#3a8f89');
    rect(x, 56, 28, 2, '#5cb0a9');
    rect(x, 63, 28, 1, '#256864');
  }
  rect(2, 64, 88, 3, '#7d8b96');
  rect(2, 67, 88, 21, '#cfc3aa'); // shadow under the seats
  rect(8, 67, 3, 21, '#7d8b96');
  rect(81, 67, 3, 21, '#7d8b96');
  rect(5, 87, 9, 3, '#5d6b75');
  rect(78, 87, 9, 3, '#5d6b75');
  rect(0, 90, W, 12, '#d9ccb2'); // tiles
  for (let x = 0; x < W; x += 16) rect(x, 90, 1, 12, '#c6b899');
  rect(0, 96, W, 1, '#c6b899');
  rect(30, 90, 32, 2, '#c6b899'); // shadow under the feet
}

/** A wooden bench: slatted back, seat, dark legs. */
function paintBench({ rect }: Painter, wood: string, light: string, dark: string): void {
  for (const y of [42, 48]) {
    rect(2, y, 88, 4, wood);
    rect(2, y, 88, 1, light);
  }
  rect(4, 42, 3, 16, '#3a4250');
  rect(85, 42, 3, 16, '#3a4250');
  rect(1, 56, 90, 5, wood);
  rect(1, 56, 90, 1, light);
  rect(1, 61, 90, 3, dark);
  rect(6, 64, 4, 25, '#3a4250');
  rect(82, 64, 4, 25, '#3a4250');
  rect(10, 86, 72, 3, '#5c9a52'); // shadow on the grass
}

/** The ward room and bed (the game's original background). */
function paintWard({ rect, px }: Painter): void {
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
