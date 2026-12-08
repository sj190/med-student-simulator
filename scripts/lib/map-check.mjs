// Checks a floor map (.tmj) for layout problems the game would trip over. Used by the floor kit right
// after a map is written and by `npm run validate`.
//
// A floor map must have, in its "Spawns" object layer:
//   - one `player` spawn named "start"     (where a new game starts on this floor)
//   - one `player` spawn named "elevator"  (where you step out of the elevator)
//   - one `elevator` object                (the elevator doors; face them and press Space)
//   - one `npc` spawn                      (the attending; its npcId matches the floor config)
//   - exactly BEDS `bed` objects, numbered 1..BEDS (`bed` property) with a `place` label
// and every one of them must be reachable on foot from the elevator.

export const BEDS = 10;

/** Returns { errors: string[], warnings: string[] } for a parsed .tmj map. */
export function checkFloorMap(map) {
  const errors = [];
  const warnings = [];
  const W = map.width;
  const H = map.height;

  // which tile numbers block movement
  const blocks = new Set();
  for (const ts of map.tilesets ?? []) {
    for (const t of ts.tiles ?? []) {
      if ((t.properties ?? []).some((p) => p.name === 'collides' && p.value === true)) blocks.add(ts.firstgid + t.id);
    }
  }
  const tileLayers = (map.layers ?? []).filter((l) => l.type === 'tilelayer');
  const blocked = (x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return true;
    return tileLayers.some((l) => blocks.has(l.data[y * W + x]));
  };

  const spawnLayer = (map.layers ?? []).find((l) => l.type === 'objectgroup' && l.name === 'Spawns');
  if (!spawnLayer) return { errors: ['no "Spawns" object layer'], warnings };
  const T = map.tilewidth;
  const objs = spawnLayer.objects.map((o) => {
    const props = Object.fromEntries((o.properties ?? []).map((p) => [p.name, p.value]));
    return {
      name: o.name, type: o.type, props,
      x: Math.round(o.x / T), y: Math.round(o.y / T),
      w: Math.max(1, Math.round(o.width / T)), h: Math.max(1, Math.round(o.height / T)),
    };
  });
  const tilesOf = (o) => {
    const out = [];
    for (let dy = 0; dy < o.h; dy++) for (let dx = 0; dx < o.w; dx++) out.push([o.x + dx, o.y + dy]);
    return out;
  };

  const start = objs.find((o) => o.type === 'player' && o.name === 'start');
  const arrival = objs.find((o) => o.type === 'player' && o.name === 'elevator');
  const elevator = objs.filter((o) => o.type === 'elevator');
  const npcs = objs.filter((o) => o.type === 'npc');
  const beds = objs.filter((o) => o.type === 'bed');
  if (!start) errors.push('no player spawn named "start"');
  if (!arrival) errors.push('no player spawn named "elevator" (where you step out of the elevator)');
  if (elevator.length !== 1) errors.push(`needs exactly 1 elevator object (found ${elevator.length})`);
  if (npcs.length < 1) errors.push('no npc spawn for the attending');
  if (beds.length !== BEDS) errors.push(`needs exactly ${BEDS} beds (found ${beds.length})`);
  const numbers = beds.map((b) => Number(b.props.bed)).sort((a, b) => a - b);
  const expected = Array.from({ length: BEDS }, (_, i) => i + 1);
  if (beds.length === BEDS && numbers.join() !== expected.join()) errors.push(`beds must be numbered 1-${BEDS} once each (found ${numbers.join(', ')})`);
  for (const b of beds) if (!b.props.place) errors.push(`bed ${b.props.bed}: missing "place" label (e.g. "Room 3")`);
  const places = beds.map((b) => b.props.place);
  if (new Set(places).size !== places.length) errors.push('two beds share the same "place" label');

  // walk from the elevator
  const npcTiles = new Set(npcs.map((n) => `${n.x},${n.y}`));
  const walkable = (x, y) => !blocked(x, y) && !npcTiles.has(`${x},${y}`);
  const seen = new Set();
  if (arrival) {
    if (!walkable(arrival.x, arrival.y)) errors.push(`the elevator arrival spot (${arrival.x},${arrival.y}) is blocked`);
    const queue = [[arrival.x, arrival.y]];
    seen.add(`${arrival.x},${arrival.y}`);
    while (queue.length) {
      const [x, y] = queue.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
        if (!seen.has(k) && walkable(nx, ny)) { seen.add(k); queue.push([nx, ny]); }
      }
    }
  }
  const reachableNextTo = (o) =>
    tilesOf(o).some(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has(`${x + dx},${y + dy}`)));
  if (arrival) {
    if (start && !seen.has(`${start.x},${start.y}`)) errors.push(`the start spawn (${start.x},${start.y}) can't be reached from the elevator`);
    for (const e of elevator) {
      if (!tilesOf(e).every(([x, y]) => blocked(x, y))) warnings.push('the elevator object should sit on the (solid) elevator door tiles');
      if (!tilesOf(e).some(([x, y]) => seen.has(`${x},${y + 1}`))) errors.push('no walkable tile right below the elevator doors');
    }
    for (const n of npcs) if (!reachableNextTo(n)) errors.push(`can't walk up to the attending at (${n.x},${n.y})`);
    for (const b of beds) {
      if (!tilesOf(b).every(([x, y]) => blocked(x, y))) warnings.push(`bed ${b.props.bed}: the bed object should cover solid bed tiles`);
      if (!reachableNextTo(b)) errors.push(`bed ${b.props.bed} (${b.props.place}) can't be reached on foot`);
    }
    // walkable floor nobody can get to usually means a misplaced wall or prop
    const stranded = [];
    const floorLayer = tileLayers.find((l) => l.name === 'Floor');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (floorLayer?.data[y * W + x] && walkable(x, y) && !seen.has(`${x},${y}`)) stranded.push(`(${x},${y})`);
    }
    if (stranded.length) warnings.push(`${stranded.length} walkable floor tile(s) can't be reached from the elevator (closed-off corner?): ${stranded.slice(0, 6).join(' ')}${stranded.length > 6 ? ' ...' : ''}`);
  }
  return { errors, warnings };
}
