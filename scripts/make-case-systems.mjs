// Suggests organ systems for cases that are not yet in content/study/case-systems.json (the Study Space
// filters cases by system). Cases already listed are never changed, so hand edits stay.
// Run:  npm run case-systems
//
// How a suggestion is made: every topic of the case votes for the systems the topic index gives it
// (a topic with 3 systems gives each 1/3 of a vote). The system with the most votes is picked, plus a
// second one if it has at least 60% of the top's votes. "Multisystem" is only picked when nothing else is.
// "Ethics, law & safety" is added when at least one whole topic is about it.
// Needs content/topic-index.csv (local only, not in git: `npm run topic-index` builds it).

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const INDEX = 'content/topic-index.csv';
const OUT = 'content/study/case-systems.json';
const study = JSON.parse(readFileSync('content/study/study.json', 'utf8'));

if (!existsSync(INDEX)) {
  console.error(`${INDEX} not found. Build it first with: npm run topic-index`);
  process.exit(1);
}

/** Minimal CSV line parser (quoted fields may contain commas). */
function parseLine(line) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') { cur += '"'; i++; } else quoted = !quoted;
    } else if (ch === ',' && !quoted) { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur);
  return out;
}

const [header, ...rows] = readFileSync(INDEX, 'utf8').trim().split(/\r?\n/).map(parseLine);
const col = (name) => header.indexOf(name);
const systemsOf = new Map(rows.map((r) => [r[col('id')], r[col('systems')].split(';').map((s) => s.trim()).filter(Boolean)]));
const idFor = new Map(study.systems.map((s) => [s.indexName, s.id]));

const existing = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : { cases: {} };
const out = { _help: existing._help, cases: { ...existing.cases } };
out._help ??=
  "Which organ systems each case belongs to, for the Study Space's system buttons. System ids are listed in content/study/study.json. Edit freely: a case can have one or more systems. `npm run case-systems` adds suggestions for new cases (from their topics) and never changes cases already listed here.";

let added = 0;
for (const floor of readdirSync('content/cases')) {
  for (const file of readdirSync(join('content/cases', floor))) {
    if (!file.endsWith('.json')) continue;
    const c = JSON.parse(readFileSync(join('content/cases', floor, file), 'utf8'));
    if (out.cases[c.id]) continue;
    const votes = new Map();
    for (const t of c.topics ?? []) {
      const systems = (systemsOf.get(t.topicId) ?? []).map((s) => idFor.get(s)).filter(Boolean);
      for (const s of systems) votes.set(s, (votes.get(s) ?? 0) + 1 / systems.length);
    }
    const ranked = [...votes].filter(([s]) => s !== 'multi' && s !== 'ethics').sort((a, b) => b[1] - a[1]);
    const picked = [];
    if (ranked[0]) picked.push(ranked[0][0]);
    if (ranked[1] && ranked[1][1] >= ranked[0][1] * 0.6) picked.push(ranked[1][0]);
    if (!picked.length) picked.push('multi');
    if ((votes.get('ethics') ?? 0) >= 1) picked.push('ethics');
    out.cases[c.id] = picked;
    added++;
  }
}
out.cases = Object.fromEntries(Object.entries(out.cases).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(OUT, `${JSON.stringify(out, null, 2).replace(/\[\n\s+("[^\]]*?)\n\s+\]/g, (m) => m.replace(/\s*\n\s*/g, ' ').replace('[ ', '[').replace(' ]', ']'))}\n`);
console.log(`${OUT}: ${added} case(s) added, ${Object.keys(out.cases).length} in all.`);
