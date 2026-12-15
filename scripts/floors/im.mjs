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
import { rand } from '../lib/pixels.mjs';
import { mix } from '../lib/hd.mjs';
import { faceLowerHD, faceUpperHD } from '../art/hospital-hd.mjs';
import { picture, pictureArtHD, pictureTiles } from '../lib/pictures.mjs';

// IM's own tiles (im-props.png). APPEND ONLY once the map uses them. [name, blocks?]
const TILES = [
  ...pictureTiles('city-window', 3, 2, true),
  ...pictureTiles('thanks-board', 3, 1, true),
];

/** Tiny 3x5 letters for the thank-you board's header. */
const GLYPHS = {
  T: ['111', '010', '010', '010', '010'],
  H: ['101', '101', '111', '101', '101'],
  A: ['010', '101', '111', '101', '101'],
  N: ['101', '111', '111', '111', '101'],
  K: ['101', '110', '100', '110', '101'],
  Y: ['101', '101', '010', '010', '010'],
  O: ['010', '101', '101', '101', '010'],
  U: ['101', '101', '101', '101', '111'],
  ' ': ['000', '000', '000', '000', '000'],
};
function word(P, x, y, text, col) {
  for (const ch of text) {
    GLYPHS[ch].forEach((row, j) => [...row].forEach((on, i) => on === '1' && P.p(x + i, y + j, col)));
    x += ch === ' ' ? 3 : 4;
  }
}

/** The workroom window (96x64 px over 3x2 tiles): the city in the afternoon, a park and the river below. */
function cityWindow(P) {
  const top = 6;
  const bottom = 49;
  // sky
  for (let y = top; y < 32; y++) P.r(6, y, 84, 1, mix('#8fcbec', '#d3eef9', (y - top) / 26));
  for (const [x, y, w] of [[18, 11, 9], [26, 10, 6], [64, 15, 10], [70, 14, 5]]) {
    P.ellipse(x, y, w / 2 + 1, 2, '#ffffff', 0.85);
    P.ellipse(x - 1, y - 0.6, w / 2 - 1, 1.2, '#ffffff');
  }
  // skyline: [x, w, top, colour]
  const towers = [[6, 12, 26, '#8a9bb0'], [16, 10, 18, '#7a8aa0'], [26, 14, 30, '#9aa9bc'], [38, 8, 14, '#6f7f96'],
    [46, 16, 24, '#8a9bb0'], [62, 10, 20, '#7a8aa0'], [72, 18, 28, '#9aa9bc']];
  const rnd = rand(53);
  for (const [x, w, t, c] of towers) {
    P.r(x, t, w, 40 - t, c);
    P.r(x, t, 2, 40 - t, mix(c, '#ffffff', 0.25));
    P.r(x + w - 2, t, 2, 40 - t, mix(c, '#000000', 0.15));
    P.r(x, t, w, 1, mix(c, '#ffffff', 0.35));
    for (let y = t + 3; y < 38; y += 3) for (let i = x + 3; i < x + w - 3; i += 3) {
      if (rnd() < 0.65) P.r(i, y, 2, 1, rnd() < 0.2 ? '#f6e7a8' : '#d3eef9');
    }
  }
  P.r(41, 8, 1, 6, '#5d6b80'); // antenna
  P.p(41, 7, '#e85d5d');
  // park with trees, then the river
  P.r(6, 38, 84, 5, '#6fae5a');
  P.r(6, 38, 84, 1, '#86c26c');
  for (const x of [10, 22, 34, 58, 76, 86]) {
    P.ellipse(x + 0.5, 39, 3.5, 2.6, '#2f6f3c');
    P.ellipse(x, 38.4, 2.8, 2, '#3f8f4f');
    P.p(x - 1, 37, '#62b06f');
  }
  P.r(6, 43, 84, 6, '#5f9fc8');
  P.r(6, 43, 84, 1, '#4a86b0');
  for (const [x, y, w] of [[14, 45, 10], [54, 46, 14], [76, 44, 6], [36, 47, 8]]) P.r(x, y, w, 1, '#d3eef9', 0.75);
  // glass shine
  for (const [x, w] of [[12, 3], [60, 4]]) for (let y = top; y < bottom; y++) P.r(x + Math.floor((y - top) / 2), y, w, 1, '#ffffff', 0.12);
  // frame: lit top-left, shaded bottom-right; a mullion in the middle
  P.r(3, 3, 90, 3, '#d9dde2');
  P.r(3, 3, 90, 1, '#f2f4f6');
  P.r(3, 3, 3, 46, '#d9dde2');
  P.r(3, 3, 1, 46, '#f2f4f6');
  P.r(90, 3, 3, 46, '#b8c0c9');
  P.r(92, 3, 1, 46, '#9aa5b1');
  P.r(46, 6, 4, 43, '#d9dde2');
  P.r(46, 6, 1, 43, '#f2f4f6');
  P.r(49, 6, 1, 43, '#9aa5b1');
  P.r(6, 6, 84, 1, '#0b0f1e', 0.12); // the frame's shadow on the glass
  P.r(6, 6, 1, 43, '#0b0f1e', 0.12);
  P.r(50, 6, 1, 43, '#0b0f1e', 0.12);
  // sill
  P.r(1, 49, 94, 5, '#e8ecef');
  P.r(1, 49, 94, 1, '#ffffff');
  P.r(1, 52, 94, 2, '#b8c0c9');
  P.r(1, 54, 94, 1, '#0b0f1e', 0.12);
  P.r(1, 49, 1, 5, '#cdd3d9');
  P.r(94, 49, 1, 5, '#9aa5b1');
}

/** The thank-you board in the hallway (96x32 px over 3 tiles): cards and notes from patients and families. */
function thanksBoard(P) {
  P.r(4, 6, 90, 23, '#0b0f1e', 0.15);
  P.r(2, 4, 92, 24, '#6b5440');
  P.r(2, 4, 92, 1, '#b08a62');
  P.r(2, 4, 1, 24, '#b08a62');
  P.r(3, 5, 90, 22, '#8a6d4f');
  P.r(5, 7, 86, 18, '#c9a77c');
  const rnd = rand(77);
  for (let i = 0; i < 140; i++) P.p(5 + Math.floor(rnd() * 86), 7 + Math.floor(rnd() * 18), ['#b8946a', '#d6b78c', '#ae8a60'][i % 3]);
  P.r(5, 7, 86, 1, '#a98760');
  P.r(5, 7, 1, 18, '#a98760');
  // header strip: THANK YOU
  P.r(30, 8, 37, 8, '#0b0f1e', 0.12);
  P.r(29, 7, 37, 8, '#ffffff');
  P.r(29, 14, 37, 1, '#d3dbe2');
  word(P, 32, 9, 'THANK YOU', '#4a7fb0');
  // cards and notes: [x, y, w, h, paper, pin]
  const cards = [[7, 8, 17, 12, '#fdf3c4', '#d94b4b'], [11, 17, 13, 8, '#ffffff', '#4a7fb0'], [30, 17, 15, 8, '#e4f3fa', '#3f8f4f'],
    [50, 17, 14, 8, '#fbe3ea', '#e9c46a'], [70, 8, 18, 12, '#ffffff', '#4a7fb0'], [73, 18, 13, 7, '#e8f4e4', '#3f8f4f']];
  for (const [x, y, w, h, paper, pin] of cards) {
    P.r(x + 1, y + 1, w, h, '#0b0f1e', 0.15);
    P.r(x, y, w, h, paper);
    P.r(x, y, w, 1, '#ffffff', 0.7);
    P.r(x, y + h - 1, w, 1, '#000000', 0.08);
    for (let k = y + 3; k < y + h - 1; k += 2) P.r(x + 2, k, w - 4 - (Math.floor(k / 2) % 2) * 3, 1, '#9aa3ad');
    const px = x + Math.floor(w / 2);
    P.ellipse(px + 0.5, y + 0.5, 1.5, 1.5, pin);
    P.p(px, y, '#ffffff');
  }
  // a child's crayon heart and a sun, and a gold star sticker
  P.r(76, 11, 7, 6, '#ffffff');
  P.ellipse(77.5, 12.5, 2, 2, '#e85d5d');
  P.ellipse(81.5, 12.5, 2, 2, '#e85d5d');
  P.r(76, 13, 8, 1, '#e85d5d');
  P.r(77, 14, 6, 1, '#e85d5d');
  P.r(78, 15, 4, 1, '#e85d5d');
  P.r(79, 16, 2, 1, '#e85d5d');
  P.r(9, 11, 6, 6, '#fdf3c4');
  P.ellipse(12, 14, 2.4, 2.4, '#f2c94c');
  for (const [x, y] of [[12, 10], [12, 17], [8, 14], [16, 14], [9, 11], [15, 11], [9, 16], [15, 16]]) P.p(x, y, '#f2a03a');
  for (const [x, y] of [[57, 19], [56, 20], [57, 20], [58, 20], [55, 21], [56, 21], [57, 21], [58, 21], [59, 21], [56, 22], [58, 22]]) P.p(x, y, '#f2c94c');
}

const ART = {
  ...pictureArtHD('city-window', 3, 2, cityWindow, (d, c, r) => (r === 0 ? faceUpperHD(d) : faceLowerHD(d))),
  ...pictureArtHD('thanks-board', 3, 1, thanksBoard, (d) => faceUpperHD(d)),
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
