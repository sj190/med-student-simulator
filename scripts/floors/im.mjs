// Internal Medicine floor.
// Run:  node scripts/floors/im.mjs
// Output: public/assets/maps/im-floor.tmj and public/assets/tiles/im-props.png
// Mostly shared tiles; IM's own are two wall pictures: the workroom's city-view window and the
// thank-you board in the hallway.
//
// Layout, west -> east. North side: Elevator | Break room | Workroom (start, Dr. Hale) | Supply |
// Nurses' station (open alcove) | Rooms 1-3. South side: Family waiting (open) | Rooms 4-10.
// Rows: 0 cap, 1-2 north faces, 3-7 north rooms, 8 cap, 9-10 hallway wall face, 11-14 hallway,
//       15 cap, 16-17 south room faces, 18-22 south rooms, 23 cap.

import { createFloor } from '../lib/floor-kit.mjs';
import { C, faceLower, faceUpper, rand } from '../lib/pixels.mjs';
import { picture, pictureArt, pictureTiles } from '../lib/pictures.mjs';

// IM's own tiles (im-props.png). APPEND ONLY once the map uses them. [name, blocks?]
const TILES = [
  ...pictureTiles('city-window', 3, 2, true),
  ...pictureTiles('thanks-board', 3, 1, true),
];

/** The workroom window (48x32 px): the city in the afternoon, a park and the river below. */
function cityWindow(P) {
  const top = 2;
  const bottom = 26;
  // sky
  for (let y = top; y < bottom; y++) P.r(3, y, 42, 1, y < 9 ? '#9fd3f0' : y < 14 ? '#b8e0f5' : '#d3eef9');
  P.ellipse(12, 6, 4, 1.5, '#ffffff', 0.9); P.ellipse(16, 5.5, 3, 1.5, '#ffffff', 0.9); P.ellipse(35, 8, 4, 1.3, '#ffffff', 0.8);
  // skyline: [x, w, top, colour]
  const towers = [[3, 6, 14, '#8a9bb0'], [8, 5, 10, '#7a8aa0'], [13, 7, 16, '#9aa9bc'], [19, 4, 8, '#6f7f96'], [23, 8, 13, '#8a9bb0'],
    [31, 5, 11, '#7a8aa0'], [36, 9, 15, '#9aa9bc']];
  const rnd = rand(53);
  for (const [x, w, t, c] of towers) {
    P.r(x, t, w, 20 - t, c); P.r(x, t, 1, 20 - t, '#ffffff', 0.15);
    for (let y = t + 2; y < 19; y += 2) for (let i = x + 1; i < x + w - 1; i += 2) if (rnd() < 0.6) P.p(i, y, '#d3eef9');
  }
  P.r(21, 5, 1, 3, '#6f7f96'); // antenna
  // park, river
  P.r(3, 19, 42, 3, '#6fae5a');
  for (const x of [5, 11, 17, 29, 38, 43]) P.ellipse(x, 19, 2.5, 2, '#3f8f4f');
  P.r(3, 22, 42, 4, '#5f9fc8'); P.r(8, 23, 6, 1, '#d3eef9', 0.7); P.r(28, 24, 8, 1, '#d3eef9', 0.7);
  // glass shine, frame, sill
  for (const [x, w] of [[6, 2], [30, 3]]) for (let y = top; y < bottom; y++) P.r(x + Math.floor((y - top) / 2), y, w, 1, '#ffffff', 0.12);
  P.r(2, 1, 44, 1, '#d9dde2'); P.r(2, 1, 1, 26, '#d9dde2'); P.r(45, 1, 1, 26, '#b8c0c9'); P.r(23, 2, 2, 24, '#d9dde2');
  P.r(1, 26, 46, 3, '#e8ecef'); P.r(1, 26, 46, 1, '#ffffff'); P.r(1, 28, 46, 1, '#b8c0c9');
}

/** The thank-you board in the hallway (48x16 px): cards and notes from patients and families. */
function thanksBoard(P) {
  P.r(2, 1, 45, 13, '#000000', 0.15);
  P.r(1, 0, 46, 13, C.woodDark); P.r(2, 1, 44, 11, '#c9a77c');
  P.r(15, 1, 18, 3, '#ffffff'); P.r(16, 2, 16, 1, '#4a7fb0'); // header strip
  const cards = [[3, 2, 9, 7, '#fdf3c4'], [5, 6, 7, 5, '#ffffff'], [16, 5, 8, 6, '#e4f3fa'], [26, 5, 7, 6, '#fbe3ea'], [35, 2, 9, 8, '#ffffff'], [36, 8, 6, 3, '#e8f4e4']];
  for (const [x, y, w, h, paper] of cards) {
    P.r(x + 1, y + 1, w, h, '#000000', 0.12);
    P.r(x, y, w, h, paper);
    for (let k = y + 2; k < y + h - 1; k += 2) P.r(x + 1, k, w - 3, 1, '#9aa3ad');
  }
  P.r(38, 3, 3, 2, '#e85d5d'); P.p(39, 5, '#e85d5d'); // a drawn heart
  P.r(28, 6, 2, 2, '#f2c94c'); // a sticker
}

const ART = {
  ...pictureArt('city-window', 3, 2, cityWindow, (d, c, r) => (r === 0 ? faceUpper(d) : faceLower(d))),
  ...pictureArt('thanks-board', 3, 1, thanksBoard, (d) => faceUpper(d)),
};

const f = createFloor({ id: 'im', W: 79, H: 24, tiles: TILES, art: ART });
const { P } = f;
f.solid();

// ---- Areas --------------------------------------------------------------------------------
const breakRoom = { x0: 6, x1: 12, door: 10, floor: 'break-floor', label: 'Break Room' };
const workroom = { x0: 14, x1: 29, door: 27, floor: 'carpet', label: 'Workroom' };
const supply = { x0: 31, x1: 37, door: 34, floor: 'supply-floor', label: 'Supply' };
const station = { x0: 39, x1: 50 };
const north = [52, 61, 70].map((x0, i) => ({ x0, x1: x0 + 7, door: x0 + 4, bed: i + 1 }));
const south = [16, 25, 34, 43, 52, 61, 70].map((x0, i) => ({ x0, x1: x0 + 7, door: x0 + 4, bed: i + 4 }));
const waiting = { x0: 1, x1: 14 };

for (const a of [breakRoom, workroom, supply]) f.room({ ...a, y0: 1, y1: 7 });
for (const r of north) f.room({ ...r, y0: 1, y1: 7, floor: 'room-floor' });
for (const r of south) f.room({ ...r, y0: 16, y1: 22, floor: 'room-floor' });

// hallway and its north wall face
f.faces(1, f.W - 2, 9, 'face-upper', 'face-lower-rail');
for (let x = 1; x <= f.W - 2; x++) {
  for (let y = 11; y <= 14; y++) f.open(x, y, x, y, (x * 7 + y * 13) % 9 === 0 ? 'hall-fleck' : 'hall');
  if (x >= workroom.door) f.put('floor', x, 13, 'hall-stripe'); // teal line from the workroom to the rooms
}

// nurses' station: an open alcove (no wall between it and the hallway)
f.faces(station.x0, station.x1, 1);
f.open(station.x0, 3, station.x1, 10, 'hall');
// family waiting: open alcove on the south side of the hallway
f.open(waiting.x0, 15, waiting.x1, 15, 'hall');
f.open(waiting.x0, 16, waiting.x1, 22, 'carpet');

for (const a of [breakRoom, workroom, supply, ...north]) f.door(a.door, 8);
for (const r of south) f.door(r.door, 15, 'room-floor');

// elevator in the hallway wall, below a solid block west of the break room
f.elevator(2, 9);

// ---- Wall decorations ---------------------------------------------------------------------
const { deco } = f;
// break room
deco(8, 1, 'face-clock'); deco(11, 1, 'face-board');
// workroom
deco(16, 1, 'face-board');
deco(20, 1, 'whiteboard-l'); deco(21, 1, 'whiteboard-m'); deco(22, 1, 'whiteboard-r');
deco(24, 1, 'face-clock');
picture(f, 'city-window', 3, 2, 25, 1); // the big window (x 25-27)
// nurses' station
deco(40, 1, 'face-clock');
deco(42, 1, 'face-board');
deco(45, 1, 'whiteboard-l'); deco(46, 1, 'whiteboard-m'); deco(47, 1, 'whiteboard-r');
deco(49, 1, 'face-picture');
// patient rooms (north rooms have windows; south rooms face the hallway)
for (const r of north) {
  deco(r.x0 + 1, 1, 'face-monitor'); deco(r.x0 + 1, 2, 'face-gas');
  for (const x of [r.x0 + 4, r.x0 + 5]) { deco(x, 1, 'window-upper'); deco(x, 2, 'window-lower'); }
  deco(r.x0 + 7, 1, 'face-sanitizer');
}
for (const r of south) {
  deco(r.x0 + 1, 16, 'face-monitor'); deco(r.x0 + 1, 17, 'face-gas');
  deco(r.x0 + 6, 16, 'face-picture');
  deco(r.x0 + 7, 16, 'face-sanitizer');
}
// hallway wall: door plates, sanitizers, signs
for (const a of [breakRoom, workroom, supply, ...north]) deco(a.door - 1, 9, 'face-sign');
for (const r of north) deco(r.door + 1, 9, 'face-sanitizer');
deco(workroom.door + 1, 9, 'face-sanitizer');
deco(30, 9, 'face-arrow');
deco(21, 9, 'face-picture');
deco(17, 9, 'face-board');
picture(f, 'thanks-board', 3, 1, 13, 9); // thank-you board (x 13-15)
deco(38, 9, 'face-arrow');
deco(60, 9, 'face-picture');
deco(69, 9, 'face-clock');

// ---- Furniture ----------------------------------------------------------------------------
const { prop } = f;
// break room
prop(6, 2, 'vending-upper'); prop(6, 3, 'vending-lower');
prop(7, 2, 'fridge-upper'); prop(7, 3, 'fridge-lower');
prop(8, 3, 'kitchen-counter'); prop(9, 3, 'microwave'); prop(10, 3, 'kitchen-sink'); prop(11, 3, 'kitchen-counter');
prop(12, 3, 'water-cooler');
prop(9, 5, 'break-table'); prop(8, 5, 'break-chair'); prop(10, 5, 'break-chair');
prop(6, 7, 'couch-l'); prop(7, 7, 'couch-r');
prop(12, 7, 'plant');

// workroom
prop(14, 2, 'shelf-upper'); prop(14, 3, 'shelf-lower');
prop(15, 3, 'printer');
prop(28, 3, 'plant');
prop(29, 3, 'coffee');
for (const [x, kind] of [[16, 'desk-monitor'], [17, 'desk-papers'], [18, 'desk-monitor'],
  [24, 'desk-monitor'], [25, 'desk-papers'], [26, 'desk-monitor']]) prop(x, 4, kind);
for (const x of [16, 18, 24, 26]) prop(x, 5, 'office-chair');
prop(14, 7, 'plant');
prop(29, 7, 'bins');

// supply room
for (const x of [31, 32, 36, 37]) { prop(x, 2, 'supply-upper'); prop(x, 3, 'supply-lower'); }
prop(31, 6, 'linen-cart');
prop(37, 6, 'med-cart');

// nurses' station: U-shaped counter facing the hallway
prop(39, 2, 'shelf-upper'); prop(39, 3, 'shelf-lower');
prop(43, 3, 'med-cart');
prop(50, 3, 'plant');
for (const y of [6, 7]) { prop(41, y, 'counter-side'); prop(48, y, 'counter-side'); }
for (let x = 41; x <= 48; x++) prop(x, 8, x % 2 ? 'counter-computer' : 'counter');
prop(44, 7, 'office-chair');
prop(39, 10, 'wow');

// patient rooms
const furnish = (r, top, i) => {
  const a = r.x0;
  prop(a, top, 'bedside-table');
  prop(a + 2, top, 'iv-pole');
  prop(a + 3, top, 'curtain');
  prop(a + 7, top, 'sink');
  prop(a + 6, top + (i % 2 ? 2 : 3), 'visitor-chair');
  prop(a + 7, top + 4, i % 3 === 2 ? 'plant' : 'bins');
  f.bed(a + 1, top, { bed: r.bed, place: `Room ${r.bed}` });
};
north.forEach((r, i) => furnish(r, 3, i));
south.forEach((r, i) => furnish(r, 18, i));

// family waiting
for (const x of [2, 3, 4, 5]) { prop(x, 22, 'waiting-chairs'); prop(x, 19, 'waiting-chairs'); }
prop(1, 22, 'plant'); prop(7, 22, 'water-cooler');
prop(9, 21, 'vending-upper'); prop(9, 22, 'vending-lower');
prop(14, 22, 'plant'); prop(12, 18, 'wheelchair'); prop(13, 18, 'wheelchair');

// hallway: a few things along the walls (never in front of a door)
for (const [x, y, name] of [
  [7, 11, 'plant'], [12, 11, 'wheelchair'], [36, 14, 'crash-cart'], [24, 14, 'wow'],
  [42, 14, 'linen-cart'], [50, 14, 'wet-floor'], [62, 14, 'med-cart'], [71, 14, 'plant'], [77, 11, 'plant'],
]) prop(x, y, name);

// ---- Light, spawns, labels ----------------------------------------------------------------
f.autoShade();
f.lights(12, 4, f.W - 2);

f.start(21, 6, 'up');
f.attending(21, 4, 'down');

for (const a of [breakRoom, workroom, supply]) f.label(a.label, a.door - 2, 8);
for (const r of north) f.label(`Room ${r.bed}`, r.door - 2, 8);
for (const r of south) f.label(`Room ${r.bed}`, r.door - 2, 15);
f.label('Elevator', 3, 8, 4);
f.label("Nurses' Station", (station.x0 + station.x1 + 1) / 2, 0, 8);
f.label('Family Waiting', (waiting.x0 + waiting.x1 + 1) / 2, 23, 8);

// ---- People who work here and things to look at (content/dialogue/im-world.json) ---------------
f.person(45, 7, 'charge-nurse', { facing: 'down', counter: true });
f.person(30, 13, 'nurse', { facing: 'right', walk: [20, 0] });
f.person(60, 12, 'pharmacist', { facing: 'left', walk: [-22, 0] });
f.person(16, 6, 'resident', { facing: 'up' });
f.person(11, 6, 'student', { facing: 'left' });
f.person(6, 20, 'visitor', { facing: 'up' });
f.person(10, 17, 'visitor-2', { facing: 'down', walk: [0, 3] });
f.look(20, 2, 'team-board', { w: 3 });
f.look(45, 2, 'station-board', { w: 3 });
f.look(6, 3, 'vending');
f.person(7, 5, 'break-nurse', { facing: 'right' });
f.look(25, 2, 'city-window', { w: 3 });
f.look(13, 10, 'thanks-board', { w: 3 });

f.write();
