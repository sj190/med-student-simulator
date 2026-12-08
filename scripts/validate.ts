// `npm run validate`: checks every case file and floor in content/.
//  1. Case files against content/schema/case.schema.json (shape, required fields, 5-7 questions...).
//  2. Cross-references the schema can't see (src/content/caseChecks.ts): lab / test / exam / finding
//     ids exist in content/catalog, option letters mentioned in text exist, answer-position patterns.
//  3. Floors (content/floors/*.json): required fields, attending dialogue, the map (10 beds, elevator,
//     everything reachable on foot: scripts/lib/map-check.mjs), its tileset images, the elevator list.
//  4. Topics: topic ids exist in content/topic-index.csv and appear in content/coverage.csv.
// Errors make the command fail (and the build, which runs this first). Warnings are advice.
// Runs on Node 23.6+ directly (Node strips the TypeScript types itself).

import fs from 'node:fs';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import { checkCase, type Catalogs } from '../src/content/caseChecks.ts';
import type { CaseFile } from '../src/content/catalogs.ts';
import { checkFloorMap } from './lib/map-check.mjs';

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
const levels = new Map<number, string>();
const ROTATIONS = ['im', 'surgery', 'obgyn', 'psych', 'neuro', 'peds', 'fm', 'em'];
for (const file of jsonFiles(floorDir)) {
  if (path.basename(file) === 'elevator.json') continue;
  const errors: string[] = [];
  const warnings: string[] = [];
  const f = readJson(file);
  const expectedId = path.basename(file, '.json');
  if (f.id !== expectedId) errors.push(`id "${f.id}" should match the file name "${expectedId}"`);
  for (const k of ['name', 'map', 'rotation', 'accent']) if (!f[k]) errors.push(`missing "${k}"`);
  if (typeof f.level !== 'number') errors.push('"level" (the floor number) must be a number');
  else if (levels.has(f.level)) errors.push(`level ${f.level} is also used by floor "${levels.get(f.level)}"`);
  else levels.set(f.level, f.id);
  if (f.rotation && !ROTATIONS.includes(f.rotation)) errors.push(`rotation "${f.rotation}" is not one of ${ROTATIONS.join(', ')}`);
  if (f.accent && !/^#[0-9a-fA-F]{6}$/.test(f.accent)) errors.push('"accent" must be a colour like "#2f7f7a"');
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
  if (f.map) {
    const mapPath = path.join(root, 'public', 'assets', 'maps', `${f.map}.tmj`);
    if (!fs.existsSync(mapPath)) errors.push(`map "public/assets/maps/${f.map}.tmj" not found`);
    else {
      const map = readJson(mapPath);
      const res = checkFloorMap(map);
      errors.push(...res.errors.map((e: string) => `map: ${e}`));
      warnings.push(...res.warnings.map((w: string) => `map: ${w}`));
      for (const ts of map.tilesets ?? []) {
        const img = path.join(root, 'public', 'assets', 'tiles', `${ts.name}.png`);
        if (!fs.existsSync(img)) errors.push(`map tileset image "public/assets/tiles/${ts.name}.png" not found`);
      }
      const npc = (map.layers ?? []).find((l: { name: string }) => l.name === 'Spawns')?.objects?.find(
        (o: { type: string; properties?: { name: string; value: unknown }[] }) =>
          o.type === 'npc' && o.properties?.some((p) => p.name === 'npcId' && p.value === att.id),
      );
      if (att.id && !npc) errors.push(`map has no npc spawn with npcId "${att.id}" (attending.id)`);
    }
  }
  const pool = [...cases.values()].filter((c) => c.rotation === f.rotation).length;
  if (pool < 10) warnings.push(`case pool has ${pool} case(s); the other ${10 - pool} beds get "case coming soon" patients`);
  floorIds.add(f.id);
  report(rel(file), errors, warnings);
}
{
  const errors: string[] = [];
  const warnings: string[] = [];
  const el = readJson(path.join(floorDir, 'elevator.json'));
  for (const id of el.floors ?? []) if (!floorIds.has(id)) errors.push(`floor "${id}" has no file content/floors/${id}.json`);
  for (const id of floorIds) if (!(el.floors ?? []).includes(id)) warnings.push(`floor "${id}" is not in the elevator yet`);
  const settings = readJson(path.join(contentDir, 'settings.json'));
  if (!floorIds.has(settings.startFloor)) errors.push(`settings.json startFloor "${settings.startFloor}" is not a floor`);
  report('content/floors/elevator.json', errors, warnings);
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
