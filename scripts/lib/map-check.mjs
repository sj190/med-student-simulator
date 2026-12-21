// Checks a floor map (.tmj) for layout problems the game would trip over. Used by the floor kit right
// after a map is written and by `npm run validate`.
//
// A WARD map (the default) must have, in its "Spawns" object layer:
//   - one `player` spawn named "start"     (where a new game starts on this floor)
//   - one `player` spawn named "elevator"  (where you step out of the elevator)
//   - one `elevator` object                (the elevator doors; face them and press Space)
//   - one `npc` spawn                      (the attending; its npcId matches the floor config)
//   - exactly BEDS `bed` objects, numbered 1..BEDS (`bed` property) with a `place` label
// A PUBLIC map (map property kind = "public": lobby, campus) needs only a player spawn; beds and an
// attending are not allowed there.
// A STUDY map (kind = "study": the Study Space) is like a public map, but it needs an elevator and at
// least one `station` object (a study computer that opens the study-session menu).
// Public and study maps may have `event` spots (where random encounters happen; content/events/).
// Every map may also have `person` spawns (people who work there), `look` objects (things to look at)
// and `exit` objects (doorways to other maps). Everything must be reachable on foot from where you
// arrive (the elevator, or the first player spawn on maps without one).

export const BEDS = 10;

/** Returns { errors: string[], warnings: string[] } for a parsed .tmj map. */
export function checkFloorMap(map) {
  const errors = [];
  const warnings = [];
  const kind = (map.properties ?? []).find((p) => p.name === 'kind')?.value ?? 'ward';
  const ward = kind === 'ward';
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

  const players = objs.filter((o) => o.type === 'player');
  const start = players.find((o) => o.name === 'start');
  const elevatorSpawn = players.find((o) => o.name === 'elevator');
  const arrival = elevatorSpawn ?? start ?? players[0];
  const elevator = objs.filter((o) => o.type === 'elevator');
  const npcs = objs.filter((o) => o.type === 'npc');
  const beds = objs.filter((o) => o.type === 'bed');
  const people = objs.filter((o) => o.type === 'person');
  const looks = objs.filter((o) => o.type === 'look');
  const exits = objs.filter((o) => o.type === 'exit');
  const stations = objs.filter((o) => o.type === 'station');
  const eventSpots = objs.filter((o) => o.type === 'event');
  if (ward && eventSpots.length) errors.push('random encounters only happen in public areas; a ward map has no event spots');
  for (const o of eventSpots) {
    if (!o.name) errors.push(`event spot at (${o.x},${o.y}) has no name`);
    if (eventSpots.some((p) => p !== o && p.name === o.name)) errors.push(`two event spots are named "${o.name}"`);
  }
  if (kind === 'study') {
    if (!elevatorSpawn || elevator.length !== 1) errors.push('a study map needs 1 elevator and a player spawn named "elevator"');
    if (!stations.length) errors.push('a study map needs at least one study station (f.station)');
  } else if (stations.length) errors.push(`study stations are only for study maps (createFloor kind: 'study'); found ${stations.length}`);
  if (ward) {
    if (!start) errors.push('no player spawn named "start"');
    if (!elevatorSpawn) errors.push('no player spawn named "elevator" (where you step out of the elevator)');
    if (elevator.length !== 1) errors.push(`needs exactly 1 elevator object (found ${elevator.length})`);
    if (npcs.length < 1) errors.push('no npc spawn for the attending');
    if (beds.length !== BEDS) errors.push(`needs exactly ${BEDS} beds (found ${beds.length})`);
  } else {
    if (!players.length) errors.push('no player spawn');
    if (elevator.length && !elevatorSpawn) errors.push('has an elevator but no player spawn named "elevator"');
    if (beds.length) errors.push(`a public map has no beds (found ${beds.length})`);
    if (npcs.length) errors.push('a public map has no attending (npc spawn); use people instead');
  }
  const names = new Set();
  for (const o of players) {
    if (names.has(o.name)) errors.push(`two player spawns are named "${o.name}"`);
    names.add(o.name);
  }
  for (const o of people) if (!o.props.personId) errors.push(`person at (${o.x},${o.y}) has no personId`);
  for (const o of looks) if (!o.props.lookId) errors.push(`look object at (${o.x},${o.y}) has no lookId`);
  for (const o of stations) if (!o.props.stationId) errors.push(`station at (${o.x},${o.y}) has no stationId`);
  for (const o of exits) if (!o.props.to || !o.props.arrival) errors.push(`exit at (${o.x},${o.y}) needs "to" and "arrival"`);
  const numbers = beds.map((b) => Number(b.props.bed)).sort((a, b) => a - b);
  const expected = Array.from({ length: BEDS }, (_, i) => i + 1);
  if (beds.length === BEDS && numbers.join() !== expected.join()) errors.push(`beds must be numbered 1-${BEDS} once each (found ${numbers.join(', ')})`);
  for (const b of beds) if (!b.props.place) errors.push(`bed ${b.props.bed}: missing "place" label (e.g. "Room 3")`);
  const places = beds.map((b) => b.props.place);
  if (new Set(places).size !== places.length) errors.push('two beds share the same "place" label');

  // walk from the elevator (or the first spawn); people who stand still block their tile like the attending
  const still = people.filter((p) => !p.props.walk && !p.props.wander);
  const npcTiles = new Set([...npcs, ...still].map((n) => `${n.x},${n.y}`));
  const walkable = (x, y) => !blocked(x, y) && !npcTiles.has(`${x},${y}`);
  const seen = new Set();
  if (arrival) {
    if (!walkable(arrival.x, arrival.y)) errors.push(`the arrival spot "${arrival.name}" (${arrival.x},${arrival.y}) is blocked`);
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
    for (const o of players) if (!seen.has(`${o.x},${o.y}`)) errors.push(`player spawn "${o.name}" (${o.x},${o.y}) can't be reached on foot`);
    for (const o of people) {
      if (blocked(o.x, o.y)) errors.push(`person "${o.props.personId}" stands on a solid tile (${o.x},${o.y})`);
      else if (!reachableNextTo(o)) errors.push(`can't walk up to person "${o.props.personId}" (${o.x},${o.y})`);
    }
    for (const o of looks) if (!reachableNextTo(o)) errors.push(`can't walk up to "${o.props.lookId}" (${o.x},${o.y})`);
    for (const o of stations) if (!reachableNextTo(o)) errors.push(`can't walk up to study station "${o.props.stationId}" (${o.x},${o.y})`);
    for (const o of eventSpots) {
      const bad = tilesOf(o).filter(([x, y]) => !seen.has(`${x},${y}`));
      if (bad.length) errors.push(`event spot "${o.name}": tile(s) ${bad.map((t) => `(${t})`).join(' ')} can't be walked on`);
    }
    for (const o of exits) if (!tilesOf(o).some(([x, y]) => seen.has(`${x},${y}`))) errors.push(`can't walk onto the exit to "${o.props.to}" (${o.x},${o.y})`);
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
    if (stranded.length) warnings.push(`${stranded.length} walkable floor tile(s) can't be reached from "${arrival.name}" (closed-off corner?): ${stranded.slice(0, 6).join(' ')}${stranded.length > 6 ? ' ...' : ''}`);
  }
  return { errors, warnings };
}
