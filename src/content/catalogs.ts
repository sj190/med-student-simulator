// Types + loading for the shared catalogs (content/catalog/*.json) and case files (content/cases/**).
// Draft shapes for M2; M3 turns them into a JSON Schema with a validator.

import labsJson from '../../content/catalog/labs.json';
import testsJson from '../../content/catalog/tests.json';
import examJson from '../../content/catalog/exam.json';
import findingsJson from '../../content/catalog/findings.json';
import type { PartialAppearance } from './index';

export type Sex = 'F' | 'M';

// ---------- catalogs ----------

export interface RangeValues {
  low?: number;
  high?: number;
  normal?: number;
}

export interface Analyte {
  name: string;
  low?: number;
  high?: number;
  unit?: string;
  type?: 'number' | 'text';
  normal: number | string;
  decimals?: number;
  bySex?: Partial<Record<Sex, RangeValues>>;
  /** Name of a formula in caseEngine (value is computed from other results). */
  calc?: string;
}

export interface Category {
  id: string;
  label: string;
}

export interface LabOrder {
  id: string;
  name: string;
  category: string;
  analytes: string[];
}

export interface CalculatedDef {
  id: string;
  inputs: string[];
  formula: string;
}

export interface LabCatalog {
  categories: Category[];
  analytes: Record<string, Analyte>;
  orders: LabOrder[];
  calculated: CalculatedDef[];
}

export interface TestDef {
  id: string;
  name: string;
  category: string;
  normal: string;
}

export interface TestCatalog {
  categories: Category[];
  tests: TestDef[];
}

export interface ExamSystem {
  id: string;
  label: string;
}

export interface VitalDef {
  id: string;
  label: string;
  unit: string;
  low?: number;
  high?: number;
  lowSystolic?: number;
  highSystolic?: number;
  decimals?: number;
}

export interface ExamCatalog {
  systems: ExamSystem[];
  vitals: VitalDef[];
}

export interface FindingDef {
  id: string;
  label: string;
  look: string;
  breathing?: { depth: number };
}

export const labCatalog = labsJson as unknown as LabCatalog;
export const testCatalog = testsJson as TestCatalog;
export const examCatalog = examJson as ExamCatalog;
export const findingCatalog = (findingsJson as { findings: FindingDef[] }).findings;

// ---------- cases ----------

export type Mood = 'neutral' | 'unwell';

export interface CaseVitals {
  temp?: number;
  hr?: number;
  bp?: string;
  rr?: number;
  spo2?: number;
  /** Oxygen the patient is on, e.g. "2 L nasal cannula" (shown with SpO2; room air if absent). */
  o2?: string;
  weight?: number;
}

export interface LabPanel {
  title: string;
  /** analyte id (content/catalog/labs.json) -> value */
  values: Record<string, number | string>;
  /** calculated values to add (ids from labs.json "calculated"), worked out from the latest results */
  calc?: string[];
}

export interface TestReport {
  /** test id from content/catalog/tests.json (gives the name) */
  id: string;
  name?: string;
  result: string;
}

/** New information at one point in the case: the opening, or what a question's answer leads to. */
export interface Reveal {
  /** e.g. "6 hours later"; no time = same moment as before */
  time?: string;
  /** short clock label for the Chart columns, e.g. "Hour 7" (defaults to `time`, else the previous one) */
  at?: string;
  text?: string[];
  /** exam system id -> finding */
  exam?: Record<string, string>;
  /** only the vitals that change */
  vitals?: CaseVitals;
  labs?: LabPanel[];
  tests?: TestReport[];
  /** visible findings from now on (replaces the previous list); ids from content/catalog/findings.json */
  findings?: string[];
  mood?: Mood;
}

export type QuestionKind = 'diagnosis' | 'test' | 'management' | 'synthesis' | 'mechanism';

export interface QuestionOption {
  text: string;
  why: string;
  correct?: boolean;
}

export interface CaseQuestion {
  id: string;
  kind: QuestionKind;
  level?: 'step1' | 'step2';
  topicId?: string;
  ask: string;
  options: QuestionOption[];
  keyPoint?: string;
  reveal?: Reveal;
}

export interface CaseFile {
  id: string;
  title: string;
  rotation: string;
  status?: string;
  guideline?: string;
  topics: { topicId?: string; name: string; level?: string }[];
  patient: {
    name: string;
    age: number;
    sex: Sex;
    weightKg?: number;
    appearance?: PartialAppearance;
    greeting: string;
    afterEncounter: string;
  };
  opening: Reveal & { vitals: CaseVitals };
  questions: CaseQuestion[];
}

// Every JSON file under content/cases/ is loaded automatically (drop a new file in, it's available).
const caseModules = import.meta.glob<{ default: CaseFile }>('../../content/cases/**/*.json', { eager: true });

export const cases: Record<string, CaseFile> = {};
for (const mod of Object.values(caseModules)) {
  const c = mod.default;
  cases[c.id] = c;
}

const KINDS: QuestionKind[] = ['diagnosis', 'test', 'management', 'synthesis', 'mechanism'];

/**
 * Friendly typo check: warns in the browser console when a case mentions a lab, test, exam system or
 * finding that doesn't exist, or a question doesn't have exactly one correct option.
 * (M3 replaces this with a full schema validator.)
 */
export function checkCase(c: CaseFile): string[] {
  const problems: string[] = [];
  const findingIds = new Set(findingCatalog.map((f) => f.id));
  const vitalIds = new Set([...examCatalog.vitals.map((v) => v.id), 'o2']);
  const checkReveal = (where: string, r: Reveal | undefined) => {
    if (!r) return;
    for (const id of Object.keys(r.exam ?? {})) {
      if (!examCatalog.systems.some((s) => s.id === id)) problems.push(`${where}.exam: unknown system "${id}"`);
    }
    for (const id of Object.keys(r.vitals ?? {})) {
      if (!vitalIds.has(id)) problems.push(`${where}.vitals: unknown vital "${id}"`);
    }
    for (const p of r.labs ?? []) {
      for (const id of Object.keys(p.values)) {
        if (!labCatalog.analytes[id]) problems.push(`${where}.labs "${p.title}": unknown analyte "${id}"`);
      }
      for (const id of p.calc ?? []) {
        if (!labCatalog.calculated.some((d) => d.id === id)) problems.push(`${where}.labs "${p.title}": unknown calc "${id}"`);
      }
    }
    for (const t of r.tests ?? []) {
      if (!testCatalog.tests.some((x) => x.id === t.id)) problems.push(`${where}.tests: unknown test "${t.id}"`);
    }
    for (const id of r.findings ?? []) {
      if (!findingIds.has(id)) problems.push(`${where}.findings: unknown finding "${id}"`);
    }
  };
  checkReveal('opening', c.opening);
  if (c.questions.length < 5 || c.questions.length > 7) problems.push(`has ${c.questions.length} questions (aim for 5-7)`);
  const seen = new Set<string>();
  for (const q of c.questions) {
    if (seen.has(q.id)) problems.push(`question id "${q.id}" is used twice`);
    seen.add(q.id);
    if (!KINDS.includes(q.kind)) problems.push(`${q.id}: unknown kind "${q.kind}"`);
    const correct = q.options.filter((o) => o.correct).length;
    if (correct !== 1) problems.push(`${q.id}: has ${correct} correct options (needs exactly 1)`);
    if (q.options.length < 4 || q.options.length > 6) problems.push(`${q.id}: has ${q.options.length} options (use 4-6)`);
    q.options.forEach((o, i) => {
      if (!o.why) problems.push(`${q.id}: option ${String.fromCharCode(65 + i)} has no "why"`);
    });
    checkReveal(q.id, q.reveal);
  }
  return problems;
}

if (import.meta.env.DEV) {
  for (const c of Object.values(cases)) {
    const problems = checkCase(c);
    if (problems.length) console.warn(`Case ${c.id} has problems:\n- ${problems.join('\n- ')}`);
  }
}
