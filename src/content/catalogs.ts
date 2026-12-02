// Types + loading for the shared catalogs (content/catalog/*.json) and case files (content/cases/**).
// Draft shapes for M2; M3 turns them into a JSON Schema with a validator.

import labsJson from '../../content/catalog/labs.json';
import testsJson from '../../content/catalog/tests.json';
import historyJson from '../../content/catalog/history.json';
import examJson from '../../content/catalog/exam.json';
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

export interface Question {
  id: string;
  ask: string;
  answer: string;
  note?: string;
  onlyFor?: Sex;
}

export interface QuestionGroup {
  id: string;
  label: string;
  questions: Question[];
}

export interface HistoryCatalog {
  groups: QuestionGroup[];
}

export interface ExamSystem {
  id: string;
  label: string;
  normal: string;
  note?: string;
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

export const labCatalog = labsJson as unknown as LabCatalog;
export const testCatalog = testsJson as TestCatalog;
export const historyCatalog = historyJson as HistoryCatalog;
export const examCatalog = examJson as ExamCatalog;

// ---------- cases ----------

/** Teaching tags any case item can carry. Diagnosis ids come from the case's differential. */
export interface Tagged {
  supports?: string[];
  refutes?: string[];
  teach?: string;
}

export interface CaseAnswer extends Tagged {
  answer?: string;
  note?: string;
  pertinent?: boolean;
}

export interface CaseExtraQuestion extends CaseAnswer {
  id: string;
  group: string;
  ask: string;
  answer: string;
  /** Only shown after this question has been asked. */
  after?: string;
}

export interface CaseExam extends Tagged {
  finding: string;
  note?: string;
}

export interface CaseLab extends Tagged {
  value?: number | string;
  /** Force a flag ('H', 'L', 'A' or '' for none) instead of working it out from the range. */
  flag?: string;
}

export interface CaseTest extends Tagged {
  result: string;
  abnormal?: boolean;
}

export interface Diagnosis {
  id: string;
  name: string;
  expected?: 'likely' | 'possible' | 'ruledOut';
  teach?: string;
}

export interface TreatmentOption {
  id: string;
  label: string;
  rating: 'correct' | 'acceptable' | 'suboptimal' | 'harmful';
  teach?: string;
  requiresResult?: { analyte: string; min?: number; max?: number };
}

export interface TreatmentGroup {
  label: string;
  options: TreatmentOption[];
}

export interface CaseVitals {
  temp: number;
  hr: number;
  bp: string;
  rr: number;
  spo2: number;
  weight?: number;
}

export interface CaseFile {
  id: string;
  title: string;
  rotation: string;
  topics: { topicId?: string; name: string; level?: string }[];
  patient: {
    name: string;
    age: number;
    sex: Sex;
    weightKg?: number;
    appearance?: PartialAppearance;
    mood?: 'neutral' | 'unwell';
    greeting: string;
    afterEncounter: string;
  };
  intro?: string[];
  vitals: CaseVitals;
  history: { answers?: Record<string, CaseAnswer>; extraQuestions?: CaseExtraQuestion[] };
  exam?: Record<string, CaseExam>;
  labs?: Record<string, CaseLab>;
  tests?: Record<string, CaseTest>;
  orderValue?: {
    required?: (string | string[])[];
    helpful?: string[];
    neutral?: string[];
    harmful?: { id: string; why: string }[];
  };
  differential: Diagnosis[];
  diagnosis: string;
  treatments: { groups: TreatmentGroup[] };
}

// Every JSON file under content/cases/ is loaded automatically (drop a new file in, it's available).
const caseModules = import.meta.glob<{ default: CaseFile }>('../../content/cases/**/*.json', { eager: true });

export const cases: Record<string, CaseFile> = {};
for (const mod of Object.values(caseModules)) {
  const c = mod.default;
  cases[c.id] = c;
}

/**
 * Friendly typo check: warns in the browser console when a case mentions a lab, test, question,
 * exam system or diagnosis that doesn't exist. (M3 replaces this with a full schema validator.)
 */
export function checkCase(c: CaseFile): string[] {
  const problems: string[] = [];
  const dx = new Set(c.differential.map((d) => d.id));
  const questionIds = new Set(historyCatalog.groups.flatMap((g) => g.questions.map((q) => q.id)));
  for (const q of c.history.extraQuestions ?? []) questionIds.add(q.id);
  const groupIds = new Set(historyCatalog.groups.map((g) => g.id));
  const orderIds = new Set([...labCatalog.orders.map((o) => o.id), ...testCatalog.tests.map((t) => t.id)]);
  const checkTags = (where: string, t: Tagged) => {
    for (const id of [...(t.supports ?? []), ...(t.refutes ?? [])]) {
      if (!dx.has(id)) problems.push(`${where}: unknown diagnosis "${id}"`);
    }
  };
  for (const [id, a] of Object.entries(c.history.answers ?? {})) {
    if (!questionIds.has(id)) problems.push(`history.answers: unknown question "${id}"`);
    checkTags(`history.${id}`, a);
  }
  for (const q of c.history.extraQuestions ?? []) {
    if (!groupIds.has(q.group)) problems.push(`extraQuestions.${q.id}: unknown group "${q.group}"`);
    if (q.after && !questionIds.has(q.after)) problems.push(`extraQuestions.${q.id}: unknown 'after' "${q.after}"`);
    checkTags(`extraQuestions.${q.id}`, q);
  }
  for (const [id, e] of Object.entries(c.exam ?? {})) {
    if (!examCatalog.systems.some((s) => s.id === id)) problems.push(`exam: unknown system "${id}"`);
    checkTags(`exam.${id}`, e);
  }
  for (const [id, l] of Object.entries(c.labs ?? {})) {
    if (!labCatalog.analytes[id]) problems.push(`labs: unknown analyte "${id}"`);
    checkTags(`labs.${id}`, l);
  }
  for (const [id, t] of Object.entries(c.tests ?? {})) {
    if (!testCatalog.tests.some((x) => x.id === id)) problems.push(`tests: unknown test "${id}"`);
    checkTags(`tests.${id}`, t);
  }
  const ov = c.orderValue ?? {};
  const listed = [
    ...(ov.required ?? []).flat(),
    ...(ov.helpful ?? []),
    ...(ov.neutral ?? []),
    ...(ov.harmful ?? []).map((h) => h.id),
  ];
  for (const id of listed) if (!orderIds.has(id)) problems.push(`orderValue: unknown order "${id}"`);
  if (!dx.has(c.diagnosis)) problems.push(`diagnosis "${c.diagnosis}" is not in the differential`);
  for (const g of c.treatments.groups) {
    for (const o of g.options) {
      if (o.requiresResult && !labCatalog.analytes[o.requiresResult.analyte]) {
        problems.push(`treatments.${o.id}: unknown analyte "${o.requiresResult.analyte}"`);
      }
    }
  }
  return problems;
}

if (import.meta.env.DEV) {
  for (const c of Object.values(cases)) {
    const problems = checkCase(c);
    if (problems.length) console.warn(`Case ${c.id} has problems:\n- ${problems.join('\n- ')}`);
  }
}
