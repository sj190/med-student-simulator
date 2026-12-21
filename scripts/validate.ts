// `npm run validate`: checks every case file and floor in content/.
//  1. Case files against content/schema/case.schema.json (shape, required fields, 5-7 questions...).
//  2. Cross-references the schema can't see (src/content/caseChecks.ts): lab / test / exam / finding
//     ids exist in content/catalog, option letters mentioned in text exist, answer-position patterns.
//  3. Floors (content/floors/*.json): required fields, attending dialogue, people and things to look at
//     (content/dialogue/<id>-world.json), doors between maps, the map (10 beds, elevator,
//     everything reachable on foot: scripts/lib/map-check.mjs), its tileset images, the elevator list.
//     Study Space: the study floor's map has study stations; content/study/*.json (systems, subjects,
//     every case's organ systems) are consistent.
//  4. Random encounters (content/events/*.json, content/dialogue/events.json): their case, places, people
//     and drawings exist.
//  5. Topics: topic ids exist in content/topic-index.csv and appear in content/coverage.csv.
// Errors make the command fail (and the build, which runs this first). Warnings are advice.
// Runs on Node 23.6+ directly (Node strips the TypeScript types itself).

import fs from 'node:fs';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import { checkCase, type Catalogs } from '../src/content/caseChecks.ts';
import type { CaseFile } from '../src/content/catalogs.ts';
import { checkFloorMap } from './lib/map-check.mjs';
import { COAT_STYLES, FACIAL_HAIR_STYLES, GLASSES_STYLES, HAIR_STYLES, HEADWEAR_STYLES, OUTFIT_STYLES } from '../src/content/styles.ts';

const root = path.join(import.meta.dirname, '..');
const contentDir = path.join(root, 'content');
const rel = (p: string) => path.relative(root, p).replaceAll('\\', '/');
const readJson = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));

function jsonFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? jsonFiles(p) : d.name.endsWith('.json') ? [p] : [];
  });
}

/** Very small CSV reader (handles quoted fields). Returns rows as objects keyed by the header. */
function readCsv(p: string): Record<string, string>[] {
  if (!fs.existsSync(p)) return [];
  const rows: string[][] = [];
  let field = '';
  let row: string[] = [];
  let quoted = false;
  const text = fs.readFileSync(p, 'utf8');
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') (field += '"'), i++;
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') row.push(field), (field = '');
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      if (row.some((f) => f !== '')) rows.push(row);
      row = [];
      field = '';
    } else field += ch;
  }
  if (field || row.length) rows.push([...row, field]);
  const [header, ...body] = rows;
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}

const catalogs: Catalogs = {
  labs: readJson(path.join(contentDir, 'catalog/labs.json')),
  tests: readJson(path.join(contentDir, 'catalog/tests.json')),
  exam: readJson(path.join(contentDir, 'catalog/exam.json')),
  findings: readJson(path.join(contentDir, 'catalog/findings.json')).findings,
};

const ajv = new Ajv2020({ allErrors: true, strict: false });
const validateSchema = ajv.compile(readJson(path.join(contentDir, 'schema/case.schema.json')));

const topicIndex = new Set(readCsv(path.join(contentDir, 'topic-index.csv')).map((r) => r.id));
const coverage = readCsv(path.join(contentDir, 'coverage.csv'));

let errorCount = 0;
let warningCount = 0;
const report = (file: string, errors: string[], warnings: string[]) => {
  errorCount += errors.length;
  warningCount += warnings.length;
  if (!errors.length && !warnings.length) {
    console.log(`  ok   ${file}`);
    return;
  }
  console.log(`  ${errors.length ? 'FAIL' : 'ok  '} ${file}`);
  for (const e of errors) console.log(`         error: ${e}`);
  for (const w of warnings) console.log(`         warning: ${w}`);
};

// ---------------- cases
console.log('Cases');
const cases = new Map<string, CaseFile>();
for (const file of jsonFiles(path.join(contentDir, 'cases'))) {
  const errors: string[] = [];
  const warnings: string[] = [];
  let c: CaseFile;
  try {
    c = readJson(file);
  } catch (e) {
    report(rel(file), [`not valid JSON: ${(e as Error).message}`], []);
    continue;
  }
  if (!validateSchema(c)) {
    for (const e of validateSchema.errors ?? []) {
      if (e.keyword === 'allOf' || e.keyword === 'if') continue; // the specific error is listed too
      errors.push(`schema: ${e.instancePath || '(top)'} ${e.message}${e.params && 'additionalProperty' in e.params ? ` "${e.params.additionalProperty}"` : ''}${e.params && 'unevaluatedProperty' in e.params ? ` "${e.params.unevaluatedProperty}"` : ''}`);
    }
  }
  const expectedId = path.basename(file, '.json');
  if (c.id !== expectedId) errors.push(`id "${c.id}" should match the file name "${expectedId}"`);
  const folder = path.basename(path.dirname(file));
  if (c.rotation && c.rotation !== folder) warnings.push(`rotation "${c.rotation}" but the file is in cases/${folder}/`);
  if (cases.has(c.id)) errors.push(`case id "${c.id}" is used by another file`);
  if (Array.isArray(c.questions)) {
    const res = checkCase(c, catalogs);
    errors.push(...res.errors);
    warnings.push(...res.warnings);
    // topics
    const topicIds = new Set<string>();
    for (const t of c.topics ?? []) if (t.topicId) topicIds.add(t.topicId);
    for (const q of [...c.questions, ...(c.presentation?.questions ?? [])]) if (q.topicId) topicIds.add(q.topicId);
    if (topicIndex.size) {
      for (const id of topicIds) if (!topicIndex.has(id)) warnings.push(`topic "${id}" is not in content/topic-index.csv`);
    }
    const covered = new Set(coverage.filter((r) => r.case_id === c.id).map((r) => r.topic_id));
    for (const id of topicIds) if (!covered.has(id)) warnings.push(`topic "${id}" is not listed for this case in content/coverage.csv`);
  }
  cases.set(c.id, c);
  report(rel(file), errors, warnings);
}

// ---------------- floors
console.log('Floors');
const floorDir = path.join(contentDir, 'floors');
const floorIds = new Set<string>();
const levels = new Map<string, string>(); // what the elevator shows (floor number, or the label instead of it) -> floor id
const ROTATIONS = ['im', 'surgery', 'obgyn', 'psych', 'neuro', 'peds', 'fm', 'em'];
type MapObject = { name: string; type: string; x: number; y: number; properties?: { name: string; value: unknown }[] };
const prop = (o: MapObject, k: string) => o.properties?.find((p) => p.name === k)?.value;
const floorMaps = new Map<string, MapObject[]>(); // floor id -> its map's spawn objects
const floorFiles = new Map<string, string>();
const floorLevels = new Map<string, unknown>();
const studyStations: Record<string, string> = readJson(path.join(contentDir, 'dialogue', 'study.json')).stations ?? {};
const exitsToCheck: { from: string; file: string; to: string; arrival: string }[] = [];
for (const file of jsonFiles(floorDir)) {
  if (path.basename(file) === 'elevator.json') continue;
  const errors: string[] = [];
  const warnings: string[] = [];
  const f = readJson(file);
  const expectedId = path.basename(file, '.json');
  if (f.id !== expectedId) errors.push(`id "${f.id}" should match the file name "${expectedId}"`);
  for (const k of ['name', 'map', 'accent']) if (!f[k]) errors.push(`missing "${k}"`);
  if (f.level !== undefined) {
    if (typeof f.level !== 'number') errors.push('"level" (the floor number) must be a number');
    const shown = String(f.levelLabel ?? f.level);
    if (levels.has(shown)) errors.push(`level "${shown}" is also used by floor "${levels.get(shown)}"`);
    else levels.set(shown, f.id);
  }
  if (f.accent && !/^#[0-9a-fA-F]{6}$/.test(f.accent)) errors.push('"accent" must be a colour like "#2f7f7a"');
  // a ward has an attending and a case pool; a public area (lobby, campus) has neither
  const ward = !!(f.attending || f.rotation);
  if (ward) {
    if (!f.rotation) errors.push('a floor with an attending needs "rotation" (its case pool)');
    else if (!ROTATIONS.includes(f.rotation)) errors.push(`rotation "${f.rotation}" is not one of ${ROTATIONS.join(', ')}`);
    const att = f.attending ?? {};
    if (!att.id || !att.name || !att.shortName) errors.push('attending needs "id", "name" and "shortName"');
    if (!att.dialogue) errors.push('attending needs "dialogue" (a file in content/dialogue/)');
    else {
      const dPath = path.join(contentDir, 'dialogue', `${att.dialogue}.json`);
      if (!fs.existsSync(dPath)) errors.push(`attending dialogue "content/dialogue/${att.dialogue}.json" not found`);
      else {
        const d = readJson(dPath);
        const keys = ['greeting', 'shiftStart', 'noCases', 'newShiftAsk', 'reminder', 'presentAsk', 'presentResume', 'afterPresent',
          'allPresented', 'summaryAgain', 'endEarlyConfirm', 'endEarlyNone', 'endedEarly', 'endedEarlyNone'];
        for (const k of keys) if (!Array.isArray(d[k]) || d[k].length === 0) errors.push(`dialogue ${att.dialogue}.json: "${k}" needs at least one line`);
      }
    }
  } else if (!f.objective) warnings.push('a public area (no attending) usually has an "objective" line');

  // people and things to look at (content/dialogue/<id>-world.json)
  const worldPath = path.join(contentDir, 'dialogue', `${f.id}-world.json`);
  const world = fs.existsSync(worldPath) ? readJson(worldPath) : { people: {}, things: {} };
  const people: Record<string, { name?: string; lines?: unknown }> = world.people ?? {};
  const things: Record<string, unknown> = world.things ?? {};
  for (const [id, p] of Object.entries(people)) {
    if (!p.name) errors.push(`${f.id}-world.json: person "${id}" needs a "name"`);
    if (!Array.isArray(p.lines) || !p.lines.length || p.lines.some((l) => typeof l !== 'string')) errors.push(`${f.id}-world.json: person "${id}" needs "lines" (a list of text)`);
  }
  for (const [id, t] of Object.entries(things)) {
    if (!Array.isArray(t) || !t.length || t.some((l) => typeof l !== 'string')) errors.push(`${f.id}-world.json: thing "${id}" needs a list of text`);
  }

  if (f.map) {
    const mapPath = path.join(root, 'public', 'assets', 'maps', `${f.map}.tmj`);
    if (!fs.existsSync(mapPath)) errors.push(`map "public/assets/maps/${f.map}.tmj" not found`);
    else {
      const map = readJson(mapPath);
      const res = checkFloorMap(map);
      errors.push(...res.errors.map((e: string) => `map: ${e}`));
      warnings.push(...res.warnings.map((w: string) => `map: ${w}`));
      const kind = (map.properties ?? []).find((p: { name: string }) => p.name === 'kind')?.value ?? 'ward';
      if (ward && kind !== 'ward') errors.push(`this floor has an attending but its map is a "${kind}" map`);
      if (!ward && kind === 'ward') errors.push('this is a public area (no attending) but its map is a ward map (createFloor kind: "public")');
      if (f.kind === 'study' && kind !== 'study') errors.push('a "kind": "study" floor needs a study map (createFloor kind: "study")');
      if (f.kind !== 'study' && kind === 'study') errors.push('this map is a study map (createFloor kind: "study") but the floor has no "kind": "study"');
      for (const ts of map.tilesets ?? []) {
        const img = path.join(root, 'public', 'assets', 'tiles', `${ts.name}.png`);
        if (!fs.existsSync(img)) errors.push(`map tileset image "public/assets/tiles/${ts.name}.png" not found`);
      }
      const objects: MapObject[] = (map.layers ?? []).find((l: { name: string }) => l.name === 'Spawns')?.objects ?? [];
      floorMaps.set(f.id, objects);
      if (ward && f.attending?.id && !objects.some((o) => o.type === 'npc' && prop(o, 'npcId') === f.attending.id)) {
        errors.push(`map has no npc spawn with npcId "${f.attending.id}" (attending.id)`);
      }
      const used = { people: new Set<string>(), things: new Set<string>() };
      for (const o of objects) {
        if (o.type === 'person') {
          const id = String(prop(o, 'personId'));
          used.people.add(id);
          if (!people[id]) errors.push(`map has person "${id}" but content/dialogue/${f.id}-world.json has no such person`);
        }
        if (o.type === 'look') {
          const id = String(prop(o, 'lookId'));
          used.things.add(id);
          if (!things[id]) errors.push(`map has thing "${id}" to look at but content/dialogue/${f.id}-world.json has no such thing`);
        }
        if (o.type === 'station' && !studyStations[String(prop(o, 'stationId'))]) {
          errors.push(`map has study station "${prop(o, 'stationId')}" but content/dialogue/study.json "stations" has no prompt for it`);
        }
        if (o.type === 'exit') exitsToCheck.push({ from: f.id, file: rel(file), to: String(prop(o, 'to')), arrival: String(prop(o, 'arrival')) });
      }
      for (const id of Object.keys(people)) if (!used.people.has(id)) warnings.push(`${f.id}-world.json: person "${id}" isn't placed in the map`);
      for (const id of Object.keys(things)) if (!used.things.has(id)) warnings.push(`${f.id}-world.json: thing "${id}" isn't placed in the map`);
    }
  }
  if (ward) {
    const pool = [...cases.values()].filter((c) => c.rotation === f.rotation).length;
    if (pool < 10) warnings.push(`case pool has ${pool} case(s); the other ${10 - pool} beds get "case coming soon" patients`);
  }
  floorIds.add(f.id);
  floorFiles.set(f.id, rel(file));
  floorLevels.set(f.id, f.level);
  report(rel(file), errors, warnings);
}
{
  // doors between maps, the elevator list, the start floor
  const errors: string[] = [];
  const warnings: string[] = [];
  for (const e of exitsToCheck) {
    const target = floorMaps.get(e.to);
    if (!floorIds.has(e.to)) errors.push(`${e.file}: a door leads to "${e.to}", which is not a floor`);
    else if (target && !target.some((o) => o.type === 'player' && o.name === e.arrival)) {
      errors.push(`${e.file}: a door leads to "${e.to}" at spawn "${e.arrival}", but that map has no player spawn with that name`);
    }
  }
  const el = readJson(path.join(floorDir, 'elevator.json'));
  for (const id of el.floors ?? []) {
    if (!floorIds.has(id)) errors.push(`floor "${id}" has no file content/floors/${id}.json`);
    else {
      if (typeof floorLevels.get(id) !== 'number') errors.push(`floor "${id}" is in the elevator but has no "level"`);
      if (!floorMaps.get(id)?.some((o) => o.type === 'elevator')) errors.push(`floor "${id}" is in the elevator but its map has no elevator`);
    }
  }
  const reachable = new Set<string>(el.floors ?? []);
  for (const e of exitsToCheck) if (reachable.has(e.from)) reachable.add(e.to);
  for (const id of floorIds) if (!reachable.has(id)) warnings.push(`floor "${id}" can't be reached: it is not in the elevator and no door leads there`);
  const settings = readJson(path.join(contentDir, 'settings.json'));
  if (!floorIds.has(settings.startFloor)) errors.push(`settings.json startFloor "${settings.startFloor}" is not a floor`);
  if (!['classic', 'detailed'].includes(settings.characterStyle)) errors.push(`settings.json characterStyle "${settings.characterStyle}" must be "classic" or "detailed"`);
  report('content/floors/elevator.json', errors, warnings);
}

// ---------------- random encounters
{
  console.log('Random encounters');
  const lines = (v: unknown) => Array.isArray(v) && v.length > 0 && v.every((l) => typeof l === 'string' && l.trim() !== '');
  const props = new Set([...fs.readFileSync(path.join(root, 'src', 'art', 'eventProps.ts'), 'utf8').matchAll(/^ {2}'?([a-z-]+)'?: \{ w:|^ {2}'([a-z-]+)': \{$/gm)].map((m) => m[1] ?? m[2]));
  const usedCases = new Map<string, string>();
  const has = (floor: string, type: string, test: (o: MapObject) => boolean) => !!floorMaps.get(floor)?.some((o) => o.type === type && test(o));
  for (const file of jsonFiles(path.join(contentDir, 'events'))) {
    const errors: string[] = [];
    const warnings: string[] = [];
    const e = readJson(file);
    const expectedId = path.basename(file, '.json');
    if (e.id !== expectedId) errors.push(`id "${e.id}" should match the file name "${expectedId}"`);
    for (const k of ['title', 'place', 'objective']) if (!e[k]) errors.push(`missing "${k}"`);
    for (const k of ['alert', 'intro', 'decline', 'after']) if (!lines(e[k])) errors.push(`"${k}" needs a list with at least one line`);
    if (!['emergency', 'consult'].includes(e.kind)) errors.push(`kind "${e.kind}" must be "emergency" or "consult"`);
    const c = cases.get(e.caseId);
    if (!c) errors.push(`case "${e.caseId}" not found`);
    else if (c.rotation !== 'events') errors.push(`case "${e.caseId}" must have rotation "events" (it is "${c.rotation}")`);
    if (usedCases.has(e.caseId)) errors.push(`case "${e.caseId}" is already used by encounter "${usedCases.get(e.caseId)}"`);
    usedCases.set(e.caseId, e.id);
    if (!Array.isArray(e.floors) || !e.floors.length) errors.push('"floors" needs at least one floor');
    for (const id of e.floors ?? []) {
      if (!floorIds.has(id)) errors.push(`floor "${id}" does not exist`);
      else if (floorMaps.get(id)?.some((o) => o.type === 'bed')) errors.push(`floor "${id}" is a ward; encounters only happen in public areas and the Study Space`);
      else if (e.kind === 'consult') {
        const spot = e.spots?.[id];
        if (!spot) errors.push(`"spots" needs a place for floor "${id}" (where the student comes from)`);
        else if (!has(id, 'event', (o) => o.name === spot)) errors.push(`the map of "${id}" has no event spot "${spot}"`);
      } else if (e.person) {
        if (!has(id, 'person', (o) => prop(o, 'personId') === e.person)) errors.push(`the map of "${id}" has no person "${e.person}"`);
      } else if (!e.spot) errors.push('an emergency needs a "spot" (a place in the map) or a "person" (whom it happens to)');
      else if (!has(id, 'event', (o) => o.name === e.spot)) errors.push(`the map of "${id}" has no event spot "${e.spot}"`);
    }
    if (e.kind === 'consult' && !(e.asker?.id && e.asker?.name)) errors.push('a consult needs an "asker" with "id" and "name"');
    const poses = [e.patient?.pose, ...(e.cast ?? []).map((p: { pose?: string }) => p.pose)];
    for (const p of poses) if (p !== undefined && !['stand', 'sit', 'lie'].includes(p)) errors.push(`pose "${p}" must be "stand", "sit" or "lie"`);
    for (const p of e.cast ?? []) if (!p.id || !p.name || typeof p.dx !== 'number' || typeof p.dy !== 'number') errors.push('everyone in "cast" needs "id", "name", "dx" and "dy"');
    for (const p of e.props ?? []) if (!props.has(p.art)) errors.push(`drawing "${p.art}" does not exist (choose from: ${[...props].join(', ')})`);
    const speakers = new Set([e.asker?.name, c?.patient.name, ...(e.cast ?? []).map((p: { name: string }) => p.name)]);
    for (const k of ['intro', 'decline', 'after']) {
      for (const l of lines(e[k]) ? (e[k] as string[]) : []) {
        const who = /^([^:(]+(?:\([^)]*\))?): /.exec(l)?.[1];
        if (who && !speakers.has(who)) warnings.push(`"${k}": "${who}" speaks but is not in this encounter`);
      }
    }
    if (typeof e.handoff === 'string') {
      if (!floorMaps.get(e.handoff)?.some((o) => o.type === 'bed')) errors.push(`handoff "${e.handoff}" is not a floor with an attending`);
    } else if (!e.handoff?.name || !e.handoff?.shortName) errors.push('"handoff" must be a floor id, or someone with "name" and "shortName"');
    report(rel(file), errors, warnings);
  }
  const errors: string[] = [];
  const warnings: string[] = [];
  for (const c of cases.values()) if (c.rotation === 'events' && !usedCases.has(c.id)) warnings.push(`case "${c.id}" is not used by any file in content/events/`);
  const s = readJson(path.join(contentDir, 'settings.json')).events ?? {};
  for (const k of ['firstSteps', 'steps', 'repeatSteps']) {
    const r = s[k];
    if (!Array.isArray(r) || r.length !== 2 || r.some((n) => typeof n !== 'number' || n < 1) || r[0] > r[1]) errors.push(`settings.json events.${k} must be two numbers, lowest first, like [70, 140]`);
  }
  report('content/settings.json (events)', errors, warnings);
}

// ---------------- Study Space: systems, subjects and each case's organ systems
{
  console.log('Study Space');
  const errors: string[] = [];
  const warnings: string[] = [];
  const study = readJson(path.join(contentDir, 'study', 'study.json'));
  const KINDS = ['diagnosis', 'test', 'management', 'synthesis', 'mechanism', 'complication', 'lookalike', 'pharmacology'];
  const systemIds = new Set<string>();
  for (const sys of study.systems ?? []) {
    if (!sys.id || !sys.name) errors.push('study.json: every system needs "id" and "name"');
    if (systemIds.has(sys.id)) errors.push(`study.json: system id "${sys.id}" is used twice`);
    systemIds.add(sys.id);
  }
  for (const sub of study.subjects ?? []) {
    if (!sub.id || !sub.name) errors.push('study.json: every subject needs "id" and "name"');
    for (const k of sub.kinds ?? []) if (!KINDS.includes(k)) errors.push(`study.json: subject "${sub.id}": "${k}" is not a question kind (${KINDS.join(', ')})`);
    if (!Array.isArray(sub.kinds) || !sub.kinds.length) errors.push(`study.json: subject "${sub.id}" needs "kinds"`);
    if (typeof sub.minQuestions !== 'number' || sub.minQuestions < 1) errors.push(`study.json: subject "${sub.id}": "minQuestions" must be 1 or more`);
  }
  if (!Array.isArray(study.sizes) || !study.sizes.every((n: unknown) => typeof n === 'number' && n >= 0)) errors.push('study.json: "sizes" must be a list of numbers (0 = all)');
  else if (!study.sizes.includes(study.defaults?.size)) errors.push(`study.json: defaults.size ${study.defaults?.size} is not one of the sizes`);
  const tagged = readJson(path.join(contentDir, 'study', 'case-systems.json')).cases ?? {};
  for (const [id, list] of Object.entries(tagged) as [string, unknown][]) {
    if (!cases.has(id)) errors.push(`case-systems.json: case "${id}" not found`);
    if (!Array.isArray(list) || !list.length) errors.push(`case-systems.json: "${id}" needs at least one system`);
    else for (const sys of list) if (!systemIds.has(sys)) errors.push(`case-systems.json: "${id}": "${sys}" is not a system id in study.json`);
  }
  const missing = [...cases.keys()].filter((id) => !tagged[id]);
  if (missing.length) warnings.push(`case-systems.json: ${missing.length} case(s) have no organ systems yet (run npm run case-systems): ${missing.slice(0, 5).join(', ')}${missing.length > 5 ? ' ...' : ''}`);
  report('content/study', errors, warnings);
}

// ---------------- character creator (content/characters/creator.json)
{
  const file = path.join(contentDir, 'characters', 'creator.json');
  const c = readJson(file);
  const errors: string[] = [];
  const hex = /^#[0-9a-fA-F]{6}$/;
  for (const key of ['skin', 'eyeColors', 'hairColors', 'headwearColors', 'shirts', 'pants', 'shoes']) {
    const list = c[key];
    if (!Array.isArray(list) || !list.length) errors.push(`"${key}" needs at least one choice`);
    else for (const o of list) if (!o?.name || !hex.test(o?.color ?? '')) errors.push(`"${key}": each choice needs a "name" and a "color" like "#4a7fb0" (${JSON.stringify(o)})`);
  }
  const ids: Record<string, readonly string[]> = {
    hairStyles: HAIR_STYLES,
    headwear: HEADWEAR_STYLES,
    facialHair: FACIAL_HAIR_STYLES,
    glasses: GLASSES_STYLES,
    outfits: OUTFIT_STYLES,
    coats: COAT_STYLES,
  };
  for (const [key, ok] of Object.entries(ids)) {
    const list = c[key];
    if (!Array.isArray(list) || !list.length) errors.push(`"${key}" needs at least one choice`);
    else for (const o of list) if (!o?.name || !ok.includes(o?.id)) errors.push(`"${key}": "${o?.id}" is not one of ${ok.join(', ')} (or has no "name")`);
  }
  report(rel(file), errors, []);
}

// ---------------- feedback form (content/settings.json → feedback.formLink, docs/FEEDBACK.md)
{
  const link: string = readJson(path.join(contentDir, 'settings.json')).feedback?.formLink ?? '';
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!link.trim()) warnings.push('feedback.formLink is empty, so the Feedback button is hidden (docs/FEEDBACK.md)');
  else {
    let url: URL | undefined;
    try {
      url = new URL(link.trim());
    } catch {
      errors.push('feedback.formLink is not a web address');
    }
    if (url) {
      const words = [...url.searchParams].filter(([k]) => k.startsWith('entry.')).map(([, w]) => w.trim().toUpperCase());
      if (url.hostname !== 'docs.google.com' || !/^\/forms\/(u\/\d+\/)?d\/e\/[^/]+\//.test(url.pathname)) {
        errors.push('feedback.formLink should be a Google Form pre-filled link (https://docs.google.com/forms/d/e/.../viewform?...)');
      } else if (!words.includes('MESSAGE')) {
        errors.push('feedback.formLink has no field filled with MESSAGE (make the pre-filled link with TYPE, MESSAGE, EMAIL, DETAILS)');
      } else {
        for (const w of ['TYPE', 'EMAIL', 'DETAILS']) if (!words.includes(w)) warnings.push(`feedback.formLink has no field filled with ${w}`);
      }
    }
  }
  report('content/settings.json (feedback)', errors, warnings);
}

// ---------------- coverage
const coverageFile = path.join(contentDir, 'coverage.csv');
if (coverage.length) {
  console.log('Coverage');
  const errors: string[] = [];
  for (const r of coverage) {
    if (r.case_id && !cases.has(r.case_id)) errors.push(`row for "${r.topic_id}": case "${r.case_id}" not found`);
  }
  report(rel(coverageFile), errors, []);
}

console.log(`\n${errorCount} error(s), ${warningCount} warning(s).`);
if (errorCount) process.exit(1);
