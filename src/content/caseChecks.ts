// Cross-reference checks for a case file: the parts a JSON Schema can't see (ids that must exist in
// the shared catalogs, option letters mentioned in the text, answer-position patterns).
// Pure functions with no imports, so both the game (dev console) and `npm run validate` (Node) use them.

import type { CaseFile, CaseQuestion, ExamCatalog, FindingDef, LabCatalog, Reveal, TestCatalog } from './catalogs';

export interface Catalogs {
  labs: LabCatalog;
  tests: TestCatalog;
  exam: ExamCatalog;
  findings: FindingDef[];
}

export interface CheckResult {
  /** Must be fixed: the game would show something wrong. */
  errors: string[];
  /** Worth a look: style or likely mistakes. */
  warnings: string[];
}

const LETTERS = 'ABCDEF';

/** "option C", "answer (B)", "choice D" written inside explanation text. */
const LETTER_MENTION = /\b(?:[Oo]ption|[Aa]nswer|[Cc]hoice)\s*\(?([A-H])\)?(?![\w-])/g;

export function checkCase(c: CaseFile, cat: Catalogs): CheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const findingIds = new Set(cat.findings.map((f) => f.id));
  const vitalIds = new Set([...cat.exam.vitals.map((v) => v.id), 'o2']);
  const systemIds = new Set(cat.exam.systems.map((s) => s.id));
  const calcDefs = new Map(cat.labs.calculated.map((d) => [d.id, d]));
  const testIds = new Set(cat.tests.tests.map((t) => t.id));
  /** analyte ids reported so far (for calculated values that need them) */
  const reported = new Set<string>();

  const checkReveal = (where: string, r: Reveal | undefined) => {
    if (!r) return;
    for (const id of Object.keys(r.exam ?? {})) {
      if (!systemIds.has(id)) errors.push(`${where}.exam: unknown exam system "${id}" (see content/catalog/exam.json)`);
    }
    for (const id of Object.keys(r.vitals ?? {})) {
      if (!vitalIds.has(id)) errors.push(`${where}.vitals: unknown vital "${id}"`);
    }
    for (const p of r.labs ?? []) {
      for (const [id, value] of Object.entries(p.values)) {
        const a = cat.labs.analytes[id];
        if (!a) {
          errors.push(`${where}.labs "${p.title}": unknown lab "${id}" (see content/catalog/labs.json)`);
          continue;
        }
        if (a.calc) warnings.push(`${where}.labs "${p.title}": "${id}" is calculated; list it under "calc" instead`);
        const isText = a.type === 'text';
        if (!isText && typeof value !== 'number') errors.push(`${where}.labs "${p.title}": "${id}" needs a number, got "${value}"`);
        reported.add(id);
      }
      for (const id of p.calc ?? []) {
        const d = calcDefs.get(id);
        if (!d) {
          errors.push(`${where}.labs "${p.title}": unknown calculated value "${id}"`);
          continue;
        }
        const missing = d.inputs.filter((x) => !reported.has(x));
        if (missing.length) warnings.push(`${where}.labs "${p.title}": "${id}" needs ${missing.join(', ')}, not reported yet`);
      }
    }
    for (const t of r.tests ?? []) {
      if (!testIds.has(t.id)) errors.push(`${where}.tests: unknown test "${t.id}" (see content/catalog/tests.json)`);
    }
    for (const id of r.findings ?? []) {
      if (!findingIds.has(id)) errors.push(`${where}.findings: unknown finding "${id}" (see content/catalog/findings.json)`);
    }
  };

  const checkLetters = (where: string, text: string | undefined, optionCount: number) => {
    if (!text) return;
    for (const m of text.matchAll(LETTER_MENTION)) {
      const i = LETTERS.indexOf(m[1]);
      if (i === -1 || i >= optionCount) errors.push(`${where}: mentions "${m[0]}" but there are only ${optionCount} options`);
      else warnings.push(`${where}: mentions "${m[0]}"; letters break if options are reordered, name the option instead`);
    }
  };

  const seenIds = new Set<string>();
  const checkQuestion = (where: string, q: CaseQuestion) => {
    if (seenIds.has(q.id)) errors.push(`${where}: question id "${q.id}" is used twice`);
    seenIds.add(q.id);
    const correct = q.options.filter((o) => o.correct).length;
    if (correct !== 1) errors.push(`${where}: has ${correct} correct options (needs exactly 1)`);
    if (q.options.length < 4 || q.options.length > 6) errors.push(`${where}: has ${q.options.length} options (use 4-6)`);
    q.options.forEach((o, i) => {
      const letter = LETTERS[i] ?? '?';
      if (!o.why?.trim()) errors.push(`${where}: option ${letter} has no "why"`);
      if (o.correct && o.harmful) errors.push(`${where}: option ${letter} is marked both correct and harmful`);
      checkLetters(`${where} option ${letter} why`, o.why, q.options.length);
    });
    checkLetters(`${where} keyPoint`, q.keyPoint, q.options.length);
    checkLetters(`${where} ask`, q.ask, q.options.length);
    const texts = q.options.map((o) => o.text.trim().toLowerCase());
    if (new Set(texts).size !== texts.length) errors.push(`${where}: two options have the same text`);
  };

  checkReveal('opening', c.opening);
  if (c.questions.length < 5 || c.questions.length > 7) errors.push(`has ${c.questions.length} questions (use 5-7)`);
  c.questions.forEach((q, i) => {
    const where = `question ${i + 1} (${q.id})`;
    checkQuestion(where, q);
    checkReveal(`${where} reveal`, q.reveal);
  });

  const present = c.presentation?.questions ?? [];
  if (present.length < 2 || present.length > 3) errors.push(`presentation has ${present.length} questions (use 2-3)`);
  const caseTopics = new Set(c.questions.map((q) => q.topicId).filter(Boolean));
  present.forEach((q, i) => {
    const where = `presentation ${i + 1} (${q.id})`;
    checkQuestion(where, q);
    if (q.topicId && caseTopics.has(q.topicId)) {
      warnings.push(`${where}: topic "${q.topicId}" is already tested in the case; presentation questions should cover something new`);
    }
  });

  // answer-position patterns over the whole case
  const all = [...c.questions, ...present];
  const positions = all.map((q) => q.options.findIndex((o) => o.correct));
  const counts = new Map<number, number>();
  for (const p of positions) counts.set(p, (counts.get(p) ?? 0) + 1);
  for (const [p, n] of counts) {
    if (p >= 0 && all.length >= 5 && n > Math.ceil(all.length / 2)) {
      warnings.push(`the correct answer is ${LETTERS[p]} in ${n} of ${all.length} questions; vary its position`);
    }
  }
  const longest = all.filter((q) => {
    const lens = q.options.map((o) => o.text.length);
    const right = q.options.find((o) => o.correct)?.text.length ?? 0;
    const others = lens.filter((l) => l !== right);
    return others.length && right > Math.max(...others) * 1.3;
  });
  if (longest.length > all.length / 3) {
    warnings.push(`the correct option is clearly the longest in ${longest.length} of ${all.length} questions (a test-taking cue)`);
  }

  return { errors, warnings };
}
