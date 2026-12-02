// Builds the first version of the IM floor map in Tiled format (.tmj JSON).
// Run:  node scripts/make-im-map.mjs
// Output: public/assets/maps/im-floor.tmj
//
// WARNING: once the map has been edited in Tiled, do NOT run this again — it would overwrite those
// edits. From then on, Tiled is the place to change the map.
//
// Map legend (one character = one 16px tile):
//   .  hallway floor        ,  room floor          #  wall             w  window
//   D  doorway              H  bed (head)          B  bed (foot)       N  counter
//   K  counter + computer   C  chair               P  plant            S  sink
//   A  attending's rug      E  elevator            X  whiteboard

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const OUT = 'public/assets/maps/im-floor.tmj';
const T = 16;

const layout = [
  '###w##w#####w##w#####w##w###', // 0  top wall with windows
  '#,H,,,,S,#,H,,,,S,#,H,,,,S,#', // 1  Room 1 | Room 2 | Room 3
  '#,B,,,,,,#,B,,,,,,#,B,,,,,,#', // 2
  '#,,,,,,C,#,,,,,,C,#,,,,,,C,#', // 3
  '#,,,,,,,,#,,,,,,,,#,,,,,,,,#', // 4
  '#,,,,,,,,#,,,,,,,,#,,,,,,,,#', // 5
  '#####D########D########D####', // 6  room doors
  '#P........................P#', // 7  hallway
  '#..........................#', // 8
  '#..........................#', // 9
  '#..........................#', // 10
  '#........NNKNNKNN..........#', // 11 nurses' station
  '#........N,C,,C,N..........#', // 12
  '#........NNNNNNNN..........#', // 13
  '#..........................#', // 14
  '#.....................A...P#', // 15 attending's spot (rug)
  '##EE#################XXX####', // 16 elevator, whiteboard
];

// Tile number in the tileset (0-based) for each character, and which layer it goes on.
const STRUCTURE = { '#': 2, w: 3, D: 4, H: 5, B: 6, N: 7, K: 8, C: 9, P: 10, S: 11, A: 12, E: 13, X: 14 };
const HALL = 0;
const ROOM = 1;
const BLOCKING = [2, 3, 5, 6, 7, 8, 9, 10, 11, 13, 14];

const width = layout[0].length;
const height = layout.length;
layout.forEach((row, y) => {
  if (row.length !== width) throw new Error(`Row ${y} is ${row.length} wide, expected ${width}`);
});

const floor = [];
const structure = [];
layout.forEach((row) => {
  for (const ch of row) {
    floor.push((ch === ',' ? ROOM : HALL) + 1); // Tiled ids start at 1 (0 = empty)
    structure.push(ch in STRUCTURE ? STRUCTURE[ch] + 1 : 0);
  }
});

let nextId = 1;
const obj = (name, type, tx, ty, tw, th, props = {}) => ({
  id: nextId++,
  name,
  type,
  x: tx * T,
  y: ty * T,
  width: tw * T,
  height: th * T,
  rotation: 0,
  visible: true,
  properties: Object.entries(props).map(([k, v]) => ({
    name: k,
    type: typeof v === 'number' ? 'int' : 'string',
    value: v,
  })),
});
const label = (text, tx, ty, tw) => ({
  id: nextId++,
  name: '',
  type: 'label',
  x: tx * T,
  y: ty * T,
  width: tw * T,
  height: T,
  rotation: 0,
  visible: true,
  text: { text, pixelsize: 8, color: '#f4f1de', halign: 'center', valign: 'center', wrap: false },
});

const spawns = [
  obj('player', 'player', 3, 15, 1, 1, { facing: 'up' }),
  obj('attending', 'npc', 22, 15, 1, 1, { npcId: 'attending', facing: 'left' }),
  obj('bed-1', 'bed', 2, 1, 1, 2, { room: 1 }),
  obj('bed-2', 'bed', 11, 1, 1, 2, { room: 2 }),
  obj('bed-3', 'bed', 20, 1, 1, 2, { room: 3 }),
];
const labels = [
  label('Room 1', 1, 6, 4),
  label('Room 2', 10, 6, 4),
  label('Room 3', 19, 6, 4),
  label("Nurses' Station", 8, 10, 10),
];

const map = {
  type: 'map',
  version: '1.10',
  tiledversion: '1.11.0',
  orientation: 'orthogonal',
  renderorder: 'right-down',
  width,
  height,
  tilewidth: T,
  tileheight: T,
  infinite: false,
  nextlayerid: 5,
  nextobjectid: nextId,
  layers: [
    { id: 1, name: 'Floor', type: 'tilelayer', x: 0, y: 0, width, height, opacity: 1, visible: true, data: floor },
    { id: 2, name: 'Structure', type: 'tilelayer', x: 0, y: 0, width, height, opacity: 1, visible: true, data: structure },
    { id: 3, name: 'Spawns', type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true, objects: spawns },
    { id: 4, name: 'Labels', type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true, objects: labels },
  ],
  tilesets: [
    {
      firstgid: 1,
      name: 'im-floor-tiles',
      image: '../tiles/im-floor-tiles.png',
      imagewidth: 128,
      imageheight: 32,
      tilewidth: T,
      tileheight: T,
      tilecount: 16,
      columns: 8,
      margin: 0,
      spacing: 0,
      tiles: BLOCKING.map((id) => ({
        id,
        properties: [{ name: 'collides', type: 'bool', value: true }],
      })),
    },
  ],
};

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(map, null, 1) + '\n');
console.log(`Wrote ${OUT} (${width}x${height} tiles)`);
