// Builds content/topic-index.csv: a compact list of study topics (id, name, shelf, how often tested)
// from the designer's local topic database. Only these summary columns are copied; no fact text,
// question text or explanations.
//
// The database lives outside this repo (its path is private). Run with:
//   npm run topic-index -- "<path to the topic database folder>"
// or set the TOPIC_DB environment variable to that folder.

import fs from 'node:fs';
import path from 'node:path';

const dbRoot = process.argv[2] || process.env.TOPIC_DB;
if (!dbRoot) {
  console.error('Give the topic database folder: npm run topic-index -- "<folder>" (or set TOPIC_DB).');
  process.exit(1);
}
const entriesDir = path.join(dbRoot, 'data', 'entries');
if (!fs.existsSync(entriesDir)) {
  console.error(`No data/entries folder in ${dbRoot}`);
  process.exit(1);
}

const csv = (v) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const rows = [];
for (const file of fs.readdirSync(entriesDir)) {
  if (!file.endsWith('.json')) continue;
  const e = JSON.parse(fs.readFileSync(path.join(entriesDir, file), 'utf8'));
  const d = e._derived ?? {};
  const testedAs = Object.entries(d.tested_as ?? {})
    .sort((a, b) => b[1] - a[1])
    .map(([task, n]) => `${task}:${n}`)
    .join(' ');
  rows.push({
    id: e.id,
    name: e.name,
    kind: e.kind ?? '',
    shelf: e.home_shelf ?? '',
    systems: (e.systems ?? []).join('; '),
    count: d.count ?? 0,
    exams: (d.exams ?? []).join('; '),
    shelves: (d.shelves ?? []).join('; '),
    testedAs,
  });
}
rows.sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));

const header = ['id', 'name', 'kind', 'shelf', 'systems', 'times_tested', 'exams', 'shelves', 'tested_as'];
const lines = [header.join(',')];
for (const r of rows) {
  lines.push([r.id, r.name, r.kind, r.shelf, r.systems, r.count, r.exams, r.shelves, r.testedAs].map(csv).join(','));
}
const out = path.join(import.meta.dirname, '..', 'content', 'topic-index.csv');
fs.writeFileSync(out, lines.join('\n') + '\n');
console.log(`Wrote ${rows.length} topics to content/topic-index.csv`);
