// Floor kit: building blocks for a hospital floor map (Tiled .tmj) plus the floor's own tileset.
// Every floor script in scripts/floors/ uses this, so all floors share the same wall style, door,
// elevator, shading and spawn rules. See docs/FLOORS.md for a walkthrough.
//
//   const f = createFloor({ id: 'surgery', W: 48, H: 24, tiles: TILES, art: ART });
//   f.solid();                                   // everything starts as wall
//   f.room({ x0: 6, x1: 14, y0: 1, y1: 7, floor: 'carpet' });
//   f.door(10, 8);                               // doorway through the wall row y=8
//   f.elevator(2, 9);                            // elevator doors in the wall face rows 9-10
//   f.bed(28, 3, { bed: 1, place: 'Room 1A' });
//   f.write();                                   // writes the map + tileset PNG and checks the layout
//
// Coordinates are tiles (16px). Walls are "3/4 view": a wall seen from above is `cap` (dark top);
// a wall you look at from the south has a 2-tile `face` (upper + lower row) under its cap row.
//
// Tile names: plain strings are shared STRUCTURE tiles (scripts/tile-catalog.mjs). Use f.P('name') for
// shared props and f.F('name') for this floor's own tiles; those return tile numbers (gids), which every
// helper also accepts.

import { writeFileSync, mkdirSync } from 'node:fs';
import { FIRSTGID, PROPS, STRUCTURE, TILE as T } from '../tile-catalog.mjs';
import { writeSheet } from './pixels.mjs';
import { checkFloorMap } from './map-check.mjs';

const index = (list) => new Map(list.map(([n], i) => [n, i]));
const S_INDEX = index(STRUCTURE);
const P_INDEX = index(PROPS);

/**
 * @param {object} o
 * @param {string} o.id      floor id (matches content/floors/<id>.json); map = public/assets/maps/<id>-floor.tmj
 * @param {number} o.W       width in tiles
 * @param {number} o.H       height in tiles
 * @param {Array}  [o.tiles] this floor's own tiles: [[name, blocks], ...] (append only once a map uses them)
 * @param {object} [o.art]   drawing functions for o.tiles (see scripts/lib/pixels.mjs)
 * @param {string} [o.kind]  'ward' (attending, 10 beds, shifts), 'public' (lobby, campus: no beds) or
 *                           'study' (Study Space: no beds, study stations that open the session menu)
 */
export function createFloor({ id, W, H, tiles = [], art = {}, kind = 'ward' }) {
  const own = index(tiles);
  const sheetName = `${id}-props`;
  const grid = () => Array.from({ length: H }, () => new Array(W).fill(0));
  const L = { floor: grid(), shade: grid(), walls: grid(), decor: grid(), above: grid() };

  const S = (name) => {
    if (!S_INDEX.has(name)) throw new Error(`Unknown structure tile "${name}"`);
    return S_INDEX.get(name) + FIRSTGID.structure;
  };
  const P = (name) => {
    if (!P_INDEX.has(name)) throw new Error(`Unknown shared prop tile "${name}"`);
    return P_INDEX.get(name) + FIRSTGID.props;
  };
  const F = (name) => {
    if (!own.has(name)) throw new Error(`Unknown ${sheetName} tile "${name}"`);
    return own.get(name) + FIRSTGID.floor;
  };
  const gid = (t) => (typeof t === 'number' ? t : S(t));

  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const put = (layer, x, y, t) => {
    if (!inside(x, y)) throw new Error(`(${x},${y}) is outside the ${W}x${H} map`);
    L[layer][y][x] = t === 0 ? 0 : gid(t);
  };
  const fill = (layer, x0, y0, x1, y1, t) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(layer, x, y, t);
  };

  const spawns = [];
  const labels = [];
  let nextId = 1;
  const propList = (props) =>
    Object.entries(props).map(([k, v]) => ({ name: k, type: typeof v === 'number' ? 'int' : typeof v === 'boolean' ? 'bool' : 'string', value: v }));
  const obj = (name, type, x, y, w, h, props = {}) => {
    spawns.push({ id: nextId++, name, type, x: x * T, y: y * T, width: w * T, height: h * T, rotation: 0, visible: true, properties: propList(props) });
  };

  const f = {
    id, W, H, layers: L, S, P, F, put, fill,

    /** Fill the whole map with wall tops (cap). Start every map with this, then carve rooms out. */
    solid() {
      fill('walls', 0, 0, W - 1, H - 1, 'cap');
    },
    /** Walkable floor from (x0,y0) to (x1,y1): clears walls and lays `floor`. */
    open(x0, y0, x1, y1, floor) {
      fill('walls', x0, y0, x1, y1, 0);
      fill('floor', x0, y0, x1, y1, floor);
    },
    /** A wall face (2 rows: y = upper, y+1 = lower) from x0 to x1, e.g. under a cap row. */
    faces(x0, x1, y, upper = 'face-upper', lower = 'face-lower') {
      fill('walls', x0, y, x1, y, upper);
      fill('walls', x0, y + 1, x1, y + 1, lower);
    },
    /**
     * A room: its north wall face on rows y0 and y0+1, floor from y0+2 to y1.
     * The cap row above (y0-1) and the walls around it stay as they are.
     */
    room({ x0, x1, y0, y1, floor, upper = 'face-upper', lower = 'face-lower' }) {
      f.faces(x0, x1, y0, upper, lower);
      f.open(x0, y0 + 2, x1, y1, floor);
    },
    /**
     * A doorway at column x through a wall whose cap is on row capY and whose face is on rows capY+1
     * and capY+2 (the usual 3-row wall between two areas). `floor` goes under the door tiles.
     */
    door(x, capY, floor = 'hall') {
      put('walls', x, capY, 'door-cap');
      put('walls', x, capY + 1, 'door-upper');
      put('walls', x, capY + 2, 'door-lower');
      // the wall top and frame are drawn over characters, so they walk under the doorway, not over it
      put('above', x, capY, 'door-header');
      put('above', x, capY + 1, 'door-lintel');
      for (const y of [capY, capY + 1, capY + 2]) put('floor', x, y, floor);
    },
    /**
     * Elevator doors (2 tiles wide) in a wall face whose upper row is faceY: tiles x..x+1, rows faceY and
     * faceY+1. Adds the call button at x+2 (lower row), the sign at x-1 (upper row), the elevator object
     * and the arrival spawn on the tile below the left door. The tile row faceY+2 must be walkable floor.
     */
    elevator(x, faceY, { sign = true, call = true, arrival = true } = {}) {
      put('walls', x, faceY, 'elevator-upper-l');
      put('walls', x + 1, faceY, 'elevator-upper-r');
      put('walls', x, faceY + 1, 'elevator-lower-l');
      put('walls', x + 1, faceY + 1, 'elevator-lower-r');
      if (call) put('walls', x + 2, faceY + 1, 'elevator-call');
      if (sign) put('walls', x - 1, faceY, 'face-elevator-sign');
      obj('elevator', 'elevator', x, faceY + 1, 2, 1);
      if (arrival) obj('elevator', 'player', x, faceY + 2, 1, 1, { facing: 'down' });
    },
    /** Something drawn on a wall face (structure tile or own tile), e.g. a clock or window. */
    deco(x, y, t) {
      put('walls', x, y, t);
    },
    /** Furniture/equipment on the Decor layer: shared prop name or a gid from f.F(). */
    prop(x, y, t) {
      put('decor', x, y, typeof t === 'number' ? t : P(t));
    },
    /**
     * A patient bed: 1 tile wide, 2 tall (head at y, foot at y+1), and its spawn. `bed` = 1..10,
     * `place` = what the game calls it ("Room 4", "Room 2B"). Use your own bed tiles with head/foot.
     */
    bed(x, y, { bed, place, head = P('bed-head'), foot = P('bed-foot') }) {
      put('decor', x, y, head);
      put('decor', x, y + 1, foot);
      obj(`bed-${bed}`, 'bed', x, y, 1, 2, { bed, place });
    },
    /** Drawn OVER characters (tree tops, lamp heads, the top of an archway). Never blocks. */
    above(x, y, t) {
      put('above', x, y, typeof t === 'number' ? t : P(t));
    },
    /**
     * Someone who works here or visits (content/dialogue/<id>-world.json "people"). They stand, pace
     * back and forth (walk: [dx, dy] from their spot) or wander (wander: max tiles from their spot).
     * counter: true = they stand behind a counter/desk and you talk to them across it (they don't move).
     */
    person(x, y, personId, { facing = 'down', walk, wander, counter } = {}) {
      const props = { personId, facing };
      if (counter) props.counter = true;
      if (walk) props.walk = `${walk[0]},${walk[1]}`;
      if (wander) props.wander = wander;
      obj(personId, 'person', x, y, 1, 1, props);
    },
    /**
     * Something to look at (sign, window, board, locked door): face it and press Space to read its
     * text from content/dialogue/<id>-world.json "things". Put it on solid tiles next to a walkable one.
     */
    look(x, y, lookId, { w = 1, h = 1, prompt } = {}) {
      obj(lookId, 'look', x, y, w, h, prompt ? { lookId, prompt } : { lookId });
    },
    /**
     * A study station (a study computer): face it and press Space to open the study-session
     * menu. `stationId` picks the prompt in content/dialogue/study.json "stations". Put it on solid tiles
     * (the desk) next to a walkable one. Study maps only (createFloor kind: 'study').
     */
    station(x, y, stationId, { w = 1, h = 1 } = {}) {
      obj(stationId, 'station', x, y, w, h, { stationId });
    },
    /** A doorway to another map: stepping on it opens floor `to` at its player spawn named `arrival`. */
    exit(x, y, { to, arrival, w = 1, h = 1 }) {
      obj(`to-${to}`, 'exit', x, y, w, h, { to, arrival });
    },
    /**
     * A spot where a random encounter can happen (content/events/: "spot"): w x h walkable tiles that are
     * kept clear. For encounters where someone walks up to the player, it is where they come in from.
     */
    eventSpot(name, x, y, { w = 1, h = 1 } = {}) {
      obj(name, 'event', x, y, w, h);
    },
    /** A named player spawn (where you appear when you come in through a door, e.g. "from-lobby"). */
    spawn(name, x, y, facing = 'down') {
      obj(name, 'player', x, y, 1, 1, { facing });
    },
    /** Where a new game starts on this floor (used by the floor the game opens on). */
    start(x, y, facing = 'up') {
      obj('start', 'player', x, y, 1, 1, { facing });
    },
    /** The attending's spot. npcId must match "attending.id" in content/floors/<id>.json. */
    attending(x, y, facing = 'down', npcId = 'attending') {
      obj(npcId, 'npc', x, y, 1, 1, { npcId, facing });
    },
    /** A sign drawn as text over the map, centred on tile column cx, on row ty, tw tiles wide. */
    label(text, cx, ty, tw = 5) {
      labels.push({
        id: nextId++, name: '', type: 'label', x: (cx - tw / 2) * T, y: ty * T, width: tw * T, height: T,
        rotation: 0, visible: true,
        text: { text, pixelsize: 8, color: '#f4f1de', halign: 'center', valign: 'center', wrap: false },
      });
    },
    /**
     * Soft shadows: under every wall face (any wall tile that is not a cap or a door) and to the right
     * of every cap. Call after all walls are placed.
     */
    autoShade() {
      const cap = S('cap');
      const doors = new Set(['door-cap', 'door-upper', 'door-lower'].map(S));
      for (let y = 1; y < H; y++) {
        for (let x = 1; x < W; x++) {
          if (L.walls[y][x] !== 0 || L.floor[y][x] === 0) continue;
          const above = L.walls[y - 1][x];
          const top = above !== 0 && above !== cap && !doors.has(above);
          const left = L.walls[y][x - 1] === cap;
          if (top && left) L.shade[y][x] = S('shade-corner');
          else if (top) L.shade[y][x] = S('shade-top');
          else if (left) L.shade[y][x] = S('shade-left');
        }
      }
    },
    /** Ceiling-light pools along row y, every `step` tiles, where there's no shadow already. */
    lights(y, x0, x1, step = 6) {
      for (let x = x0; x <= x1; x += step) if (!L.shade[y][x] && L.floor[y][x]) L.shade[y][x] = S('light');
    },

    /** Writes the map (and this floor's tileset, if it has one), then checks the layout. */
    write() {
      if (tiles.length) writeSheet(sheetName, tiles, art);
      const tileLayer = (lid, name, rows) => ({
        id: lid, name, type: 'tilelayer', x: 0, y: 0, width: W, height: H, opacity: 1, visible: true, data: rows.flat(),
      });
      const tileset = (firstgid, name, list) => ({
        firstgid, name, image: `../tiles/${name}.png`,
        imagewidth: 16 * T, imageheight: Math.ceil(list.length / 16) * T,
        tilewidth: T, tileheight: T, tilecount: Math.ceil(list.length / 16) * 16, columns: 16, margin: 0, spacing: 0,
        tiles: list.flatMap(([, blocks], tid) => (blocks ? [{ id: tid, properties: [{ name: 'collides', type: 'bool', value: true }] }] : [])),
      });
      const tilesets = [tileset(FIRSTGID.structure, 'hospital-structure', STRUCTURE), tileset(FIRSTGID.props, 'hospital-props', PROPS)];
      if (tiles.length) tilesets.push(tileset(FIRSTGID.floor, sheetName, tiles));
      const hasAbove = L.above.some((row) => row.some((t) => t));
      const map = {
        type: 'map', version: '1.10', tiledversion: '1.11.0', orientation: 'orthogonal', renderorder: 'right-down',
        width: W, height: H, tilewidth: T, tileheight: T, infinite: false, nextlayerid: 8, nextobjectid: nextId,
        ...(kind === 'ward' ? {} : { properties: [{ name: 'kind', type: 'string', value: kind }] }),
        layers: [
          tileLayer(1, 'Floor', L.floor),
          tileLayer(2, 'Shade', L.shade),
          tileLayer(3, 'Walls', L.walls),
          tileLayer(4, 'Decor', L.decor),
          ...(hasAbove ? [tileLayer(7, 'Above', L.above)] : []),
          { id: 5, name: 'Spawns', type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true, objects: spawns },
          { id: 6, name: 'Labels', type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true, objects: labels },
        ],
        tilesets,
      };
      const out = `public/assets/maps/${id}-floor.tmj`;
      mkdirSync('public/assets/maps', { recursive: true });
      writeFileSync(out, JSON.stringify(map, null, 1) + '\n');
      console.log(`Wrote ${out} (${W}x${H} tiles)`);
      const { errors, warnings } = checkFloorMap(map);
      for (const w of warnings) console.log(`  warning: ${w}`);
      for (const e of errors) console.log(`  ERROR: ${e}`);
      if (errors.length) process.exitCode = 1;
      return map;
    },
  };
  return f;
}
