// `npm run validate`: checks every case file and shift file in content/.
//  1. Case files against content/schema/case.schema.json (shape, required fields, 5-7 questions...).
//  2. Cross-references the schema can't see (src/content/caseChecks.ts): lab / test / exam / finding
//     ids exist in content/catalog, option letters mentioned in text exist, answer-position patterns.
//  3. Shift files: rooms are unique and every caseId has a case file.
//  4. Topics: topic ids exist in content/topic-index.csv and appear in content/coverage.csv.
// Errors make the command fail (and the build, which runs this first). Warnings are advice.
// Runs on Node 23.6+ directly (Node strips the TypeScript types itself).

import fs from 'node:fs';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import { checkCase, type Catalogs } from '../src/content/caseChecks.ts';
import type { CaseFile } from '../src/content/catalogs.ts';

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

// ---------------- shifts
console.log('Shifts');
for (const file of jsonFiles(path.join(contentDir, 'shifts'))) {
  const errors: string[] = [];
  const warnings: string[] = [];
  const s = readJson(file);
  if (!s.id) errors.push('missing "id"');
  if (!s.floor) errors.push('missing "floor" (the map name)');
  if (!s.attending?.name || !s.attending?.shortName) errors.push('attending needs "name" and "shortName"');
  if (s.attending?.dialogue && !fs.existsSync(path.join(contentDir, 'dialogue', `${s.attending.dialogue}.json`))) {
    errors.push(`attending dialogue "content/dialogue/${s.attending.dialogue}.json" not found`);
  }
  const rooms = new Set<number>();
  for (const p of s.patients ?? []) {
    if (rooms.has(p.room)) errors.push(`room ${p.room} has two patients`);
    rooms.add(p.room);
    if (p.caseId && !cases.has(p.caseId)) errors.push(`patient ${p.id}: case "${p.caseId}" not found in content/cases/`);
    if (!p.caseId) warnings.push(`patient ${p.id} (room ${p.room}) has no case yet`);
  }
  report(rel(file), errors, warnings);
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
