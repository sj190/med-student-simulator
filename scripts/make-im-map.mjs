// Builds the IM floor map in Tiled format (.tmj JSON).
// Run:  node scripts/make-im-map.mjs      (run make-tilesets.mjs first if the tile list changed)
// Output: public/assets/maps/im-floor.tmj
//
// WARNING: once the map has been edited in Tiled, do NOT run this again — it would overwrite those
// edits. From then on, Tiled is the place to change the map.
//
// Layout (west -> east): Workroom (start, Dr. Hale) | Supply | Nurses' Station (open alcove) |
// Room 1 | Room 2 | Room 3, all opening onto one long hallway.
// Rows: 0 wall top, 1-2 north wall faces, 3-7 room interiors, 8 wall top, 9-10 hallway wall face,
//       11-14 hallway, 15 wall top.
//
// Layers: Floor -> Shade (soft shadows / light pools) -> Walls -> Decor (furniture), then the object
// layers Spawns (where people start, beds) and Labels (room signs drawn as text).

import { writeFileSync, mkdirSync } from 'node:fs';
import { PROPS, STRUCTURE, TILE as T } from './tile-catalog.mjs';

const OUT = 'public/assets/maps/im-floor.tmj';
const W = 66;
const H = 16;

const sIndex = new Map(STRUCTURE.map(([n], i) => [n, i]));
const pIndex = new Map(PROPS.map(([n], i) => [n, i]));
const PROPS_FIRSTGID = 1 + STRUCTURE.length;
const S = (name) => {
  if (!sIndex.has(name)) throw new Error(`Unknown structure tile ${name}`);
  return sIndex.get(name) + 1;
};
const P = (name) => {
  if (!pIndex.has(name)) throw new Error(`Unknown prop tile ${name}`);
  return pIndex.get(name) + PROPS_FIRSTGID;
};

const grid = () => Array.from({ length: H }, () => new Array(W).fill(0));
const floor = grid();
const shade = grid();
const walls = grid();
const decor = grid();
const fill = (layer, x0, y0, x1, y1, gid) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) layer[y][x] = gid;
};
const put = (layer, x, y, gid) => (layer[y][x] = gid);

// ---- Areas --------------------------------------------------------------------------------
const workroom = { x0: 1, x1: 16, door: 14, floor: 'carpet', label: 'Workroom' };
const supply = { x0: 18, x1: 24, door: 21, floor: 'supply-floor', label: 'Supply' };
const station = { x0: 26, x1: 37 };
const rooms = [39, 48, 57].map((x0, i) => ({ x0, x1: x0 + 7, door: x0 + 4, floor: 'room-floor', label: `Room ${i + 1}`, room: i + 1 }));

fill(walls, 0, 0, W - 1, H - 1, S('cap'));

function carveRoom(a) {
  fill(walls, a.x0, 1, a.x1, 1, S('face-upper'));
  fill(walls, a.x0, 2, a.x1, 2, S('face-lower'));
  fill(walls, a.x0, 3, a.x1, 7, 0);
  fill(floor, a.x0, 3, a.x1, 7, S(a.floor));
}
[workroom, supply, ...rooms].forEach(carveRoom);

// hallway and its north wall (cap row 8 stays; face rows 9-10)
fill(walls, 1, 9, W - 2, 9, S('face-upper'));
fill(walls, 1, 10, W - 2, 10, S('face-lower-rail'));
fill(walls, 1, 11, W - 2, 14, 0);
for (let x = 1; x <= W - 2; x++) {
  for (let y = 11; y <= 14; y++) {
    const fleck = (x * 7 + y * 13) % 9 === 0;
    floor[y][x] = S(fleck ? 'hall-fleck' : 'hall');
  }
  if (x >= workroom.door) floor[13][x] = S('hall-stripe'); // teal line from the workroom to the rooms
}

// nurses' station: an open alcove (no wall between it and the hallway)
fill(walls, station.x0, 1, station.x1, 1, S('face-upper'));
fill(walls, station.x0, 2, station.x1, 2, S('face-lower'));
fill(walls, station.x0, 3, station.x1, 10, 0);
fill(floor, station.x0, 3, station.x1, 10, S('hall'));

// doorways through the hallway wall
for (const a of [workroom, supply, ...rooms]) {
  put(walls, a.door, 8, S('door-cap'));
  put(walls, a.door, 9, S('door-upper'));
  put(walls, a.door, 10, S('door-lower'));
  for (const y of [8, 9, 10]) floor[y][a.door] = S('hall');
}

// ---- Wall decorations ---------------------------------------------------------------------
const wallDeco = (x, y, name) => put(walls, x, y, S(name));

// workroom
wallDeco(3, 1, 'face-board');
wallDeco(7, 1, 'whiteboard-l'); wallDeco(8, 1, 'whiteboard-m'); wallDeco(9, 1, 'whiteboard-r');
wallDeco(11, 1, 'face-clock');
for (const x of [13, 14]) { wallDeco(x, 1, 'window-upper'); wallDeco(x, 2, 'window-lower'); }
// nurses' station
wallDeco(27, 1, 'face-clock');
wallDeco(29, 1, 'face-board');
wallDeco(32, 1, 'whiteboard-l'); wallDeco(33, 1, 'whiteboard-m'); wallDeco(34, 1, 'whiteboard-r');
wallDeco(36, 1, 'face-picture');
// patient rooms
for (const r of rooms) {
  wallDeco(r.x0 + 1, 1, 'face-monitor');
  wallDeco(r.x0 + 1, 2, 'face-gas');
  for (const x of [r.x0 + 4, r.x0 + 5]) { wallDeco(x, 1, 'window-upper'); wallDeco(x, 2, 'window-lower'); }
  wallDeco(r.x0 + 7, 1, 'face-sanitizer');
}
// hallway wall: room-number plates left of doors, sanitizer right of patient doors, signs
for (const a of [workroom, supply, ...rooms]) wallDeco(a.door - 1, 9, 'face-sign');
for (const r of rooms) wallDeco(r.door + 1, 9, 'face-sanitizer');
wallDeco(workroom.door + 1, 9, 'face-sanitizer');
wallDeco(17, 9, 'face-arrow');
wallDeco(8, 9, 'face-picture');
wallDeco(4, 9, 'face-board');
wallDeco(25, 9, 'face-arrow');
wallDeco(47, 9, 'face-picture');
wallDeco(56, 9, 'face-clock');

// ---- Furniture ----------------------------------------------------------------------------
const prop = (x, y, name) => put(decor, x, y, P(name));

// workroom
prop(1, 2, 'shelf-upper'); prop(1, 3, 'shelf-lower');
prop(2, 3, 'printer');
prop(15, 3, 'plant');
prop(16, 3, 'coffee');
for (const [x, kind] of [[3, 'desk-monitor'], [4, 'desk-papers'], [5, 'desk-monitor'],
  [11, 'desk-monitor'], [12, 'desk-papers'], [13, 'desk-monitor']]) prop(x, 4, kind);
for (const x of [3, 5, 11, 13]) prop(x, 5, 'office-chair');
prop(1, 7, 'plant');
prop(16, 7, 'bins');

// supply room
for (const x of [18, 19, 23, 24]) { prop(x, 2, 'supply-upper'); prop(x, 3, 'supply-lower'); }
prop(18, 6, 'linen-cart');
prop(24, 6, 'med-cart');

// nurses' station: U-shaped counter facing the hallway
prop(26, 2, 'shelf-upper'); prop(26, 3, 'shelf-lower');
prop(30, 3, 'med-cart');
prop(37, 3, 'plant');
for (const y of [6, 7]) { prop(28, y, 'counter-side'); prop(35, y, 'counter-side'); }
for (let x = 28; x <= 35; x++) prop(x, 8, x % 2 ? 'counter-computer' : 'counter');
prop(31, 7, 'office-chair');
prop(26, 10, 'wow');

// patient rooms
rooms.forEach((r, i) => {
  const a = r.x0;
  prop(a, 3, 'bedside-table');
  prop(a + 1, 3, 'bed-head');
  prop(a + 1, 4, 'bed-foot');
  prop(a + 2, 3, 'iv-pole');
  prop(a + 3, 3, 'curtain');
  prop(a + 7, 3, 'sink');
  prop(a + 6, i === 1 ? 5 : 6, 'visitor-chair');
  prop(a + 7, 7, i === 2 ? 'plant' : 'bins');
});

// hallway, against the south wall (row 14)
for (const [x, name] of [
  [2, 'plant'], [5, 'waiting-chairs'], [6, 'waiting-chairs'], [9, 'plant'], [12, 'wheelchair'], [13, 'wheelchair'],
  [19, 'crash-cart'], [23, 'wow'], [27, 'bins'], [31, 'waiting-chairs'], [32, 'waiting-chairs'], [36, 'plant'],
  [41, 'linen-cart'], [50, 'wet-floor'], [55, 'wow'], [60, 'med-cart'], [63, 'plant'],
]) prop(x, 14, name);

// ---- Light and shadow ---------------------------------------------------------------------
const FACE_BOTTOMS = new Set(['face-lower', 'face-lower-rail', 'window-lower', 'face-gas'].map(S));
for (let y = 1; y < H; y++) {
  for (let x = 1; x < W; x++) {
    if (walls[y][x] !== 0 || floor[y][x] === 0) continue;
    const top = FACE_BOTTOMS.has(walls[y - 1][x]);
    const left = walls[y][x - 1] === S('cap');
    if (top && left) shade[y][x] = S('shade-corner');
    else if (top) shade[y][x] = S('shade-top');
    else if (left) shade[y][x] = S('shade-left');
  }
}
// ceiling-light pools along the hallway
for (let x = 4; x < W - 1; x += 6) if (!shade[12][x]) shade[12][x] = S('light');

// ---- Objects ------------------------------------------------------------------------------
let nextId = 1;
const prop2 = (props) =>
  Object.entries(props).map(([k, v]) => ({ name: k, type: typeof v === 'number' ? 'int' : 'string', value: v }));
const obj = (name, type, tx, ty, tw, th, props = {}) => ({
  id: nextId++, name, type, x: tx * T, y: ty * T, width: tw * T, height: th * T,
  rotation: 0, visible: true, properties: prop2(props),
});
const label = (text, cx, ty, tw = 5) => ({
  id: nextId++, name: '', type: 'label', x: (cx - tw / 2) * T, y: ty * T, width: tw * T, height: T,
  rotation: 0, visible: true,
  text: { text, pixelsize: 8, color: '#f4f1de', halign: 'center', valign: 'center', wrap: false },
});

const spawns = [
  obj('player', 'player', 8, 6, 1, 1, { facing: 'up' }),
  obj('attending', 'npc', 8, 4, 1, 1, { npcId: 'attending', facing: 'down' }),
  ...rooms.map((r) => obj(`bed-${r.room}`, 'bed', r.x0 + 1, 3, 1, 2, { room: r.room })),
  // nurse behind the station counter; the 2-tile height lets the player talk across the counter
  obj('nurse', 'npc', 32, 7, 1, 2, { npcId: 'nurse-okafor', facing: 'down' }),
  // things to look at (text in content/dialogue/objects.json); wall items include the row below them
  obj('coffee', 'object', 16, 3, 1, 1, { objectId: 'coffee' }),
  obj('printer', 'object', 2, 3, 1, 1, { objectId: 'printer' }),
  obj('whiteboard', 'object', 7, 1, 3, 2, { objectId: 'whiteboard' }),
  obj('clock', 'object', 11, 1, 1, 2, { objectId: 'clock' }),
  ...[3, 5, 11, 13].map((x) => obj(`computer-${x}`, 'object', x, 4, 1, 1, { objectId: 'computer' })),
  obj('crash-cart', 'object', 19, 14, 1, 1, { objectId: 'crash-cart' }),
  obj('wet-floor', 'object', 50, 14, 1, 1, { objectId: 'wet-floor' }),
  ...[23, 55].map((x) => obj(`wow-${x}`, 'object', x, 14, 1, 1, { objectId: 'wow' })),
  obj('wheelchairs', 'object', 12, 14, 2, 1, { objectId: 'wheelchairs' }),
];
const labels = [
  ...[workroom, supply, ...rooms].map((a) => label(a.label, a.door - 2, 8)),
  label("Nurses' Station", (station.x0 + station.x1 + 1) / 2, 0, 8),
];

// ---- Write --------------------------------------------------------------------------------
const tileLayer = (id, name, rows) => ({
  id, name, type: 'tilelayer', x: 0, y: 0, width: W, height: H, opacity: 1, visible: true, data: rows.flat(),
});
const tileset = (firstgid, name, tiles) => ({
  firstgid, name, image: `../tiles/${name}.png`,
  imagewidth: 256, imageheight: Math.ceil(tiles.length / 16) * T,
  tilewidth: T, tileheight: T, tilecount: Math.ceil(tiles.length / 16) * 16, columns: 16, margin: 0, spacing: 0,
  tiles: tiles.flatMap(([, blocks], id) =>
    blocks ? [{ id, properties: [{ name: 'collides', type: 'bool', value: true }] }] : []),
});

const map = {
  type: 'map', version: '1.10', tiledversion: '1.11.0', orientation: 'orthogonal', renderorder: 'right-down',
  width: W, height: H, tilewidth: T, tileheight: T, infinite: false, nextlayerid: 7, nextobjectid: nextId,
  layers: [
    tileLayer(1, 'Floor', floor),
    tileLayer(2, 'Shade', shade),
    tileLayer(3, 'Walls', walls),
    tileLayer(4, 'Decor', decor),
    { id: 5, name: 'Spawns', type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true, objects: spawns },
    { id: 6, name: 'Labels', type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true, objects: labels },
  ],
  tilesets: [tileset(1, 'hospital-structure', STRUCTURE), tileset(PROPS_FIRSTGID, 'hospital-props', PROPS)],
};

mkdirSync('public/assets/maps', { recursive: true });
writeFileSync(OUT, JSON.stringify(map, null, 1) + '\n');
console.log(`Wrote ${OUT} (${W}x${H} tiles)`);
