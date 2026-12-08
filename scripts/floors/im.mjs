// Internal Medicine floor (the floor the game starts on).
// Run:  node scripts/floors/im.mjs        Output: public/assets/maps/im-floor.tmj
// Uses only the shared tilesets (no IM-only tiles yet).
//
// Layout, west -> east. North side: Elevator | Break room | Workroom (start, Dr. Hale) | Supply |
// Nurses' station (open alcove) | Rooms 1-3. South side: Family waiting (open) | Rooms 4-10.
// Rows: 0 cap, 1-2 north faces, 3-7 north rooms, 8 cap, 9-10 hallway wall face, 11-14 hallway,
//       15 cap, 16-17 south room faces, 18-22 south rooms, 23 cap.

import { createFloor } from '../lib/floor-kit.mjs';

const f = createFloor({ id: 'im', W: 79, H: 24 });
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
for (const x of [26, 27]) { deco(x, 1, 'window-upper'); deco(x, 2, 'window-lower'); }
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

f.write();
