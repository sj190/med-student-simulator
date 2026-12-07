// `npm run coverage`: rebuilds content/coverage.csv, which maps topics -> cases so gaps are visible
// without opening every case. One row per (topic, case): where in the case it is taught and how often
// the topic is tested (from content/topic-index.csv). Run it after adding or changing a case.

import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const content = path.join(root, 'content');

function jsonFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? jsonFiles(p) : d.name.endsWith('.json') ? [p] : [];
  });
}

// topic index: id -> { name, times_tested } (simple CSV: quoted fields may contain commas)
const index = new Map<string, { name: string; tested: string }>();
const indexFile = path.join(content, 'topic-index.csv');
if (fs.existsSync(indexFile)) {
  for (const line of fs.readFileSync(indexFile, 'utf8').split(/\r?\n/).slice(1)) {
    const cells = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g)?.map((c) => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"'));
    if (cells && cells[0]) index.set(cells[0], { name: cells[1], tested: cells[5] });
  }
}

const csv = (v: unknown) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

interface Row {
  topic: string;
  caseId: string;
  rotation: string;
  levels: Set<string>;
  where: string[];
}
const rows = new Map<string, Row>();
const add = (topic: string, c: { id: string; rotation: string }, level: string | undefined, where: string) => {
  const key = `${topic}|${c.id}`;
  let r = rows.get(key);
  if (!r) rows.set(key, (r = { topic, caseId: c.id, rotation: c.rotation, levels: new Set(), where: [] }));
  if (level) r.levels.add(level);
  if (!r.where.includes(where)) r.where.push(where);
};

for (const file of jsonFiles(path.join(content, 'cases'))) {
  const c = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const t of c.topics ?? []) if (t.topicId) add(t.topicId, c, t.level, 'topic list');
  for (const q of c.questions ?? []) if (q.topicId) add(q.topicId, c, q.level, q.id);
  for (const q of c.presentation?.questions ?? []) if (q.topicId) add(q.topicId, c, q.level, `presentation:${q.id}`);
}

const sorted = [...rows.values()].sort((a, b) => a.topic.localeCompare(b.topic) || a.caseId.localeCompare(b.caseId));
const lines = ['topic_id,topic_name,times_tested,case_id,rotation,levels,where'];
for (const r of sorted) {
  const info = index.get(r.topic);
  const where = r.where.filter((w) => w !== 'topic list' || r.where.length === 1);
  lines.push(
    [r.topic, info?.name ?? '', info?.tested ?? '', r.caseId, r.rotation, [...r.levels].sort().join(' '), where.join(' ')]
      .map(csv)
      .join(','),
  );
}
fs.writeFileSync(path.join(content, 'coverage.csv'), lines.join('\n') + '\n');
console.log(`Wrote ${sorted.length} rows to content/coverage.csv`);
