// Types + loading for the shared catalogs (content/catalog/*.json) and case files (content/cases/**).
// The case shape is formalized in content/schema/case.schema.json (checked by `npm run validate`).

import labsJson from '../../content/catalog/labs.json';
import testsJson from '../../content/catalog/tests.json';
import examJson from '../../content/catalog/exam.json';
import findingsJson from '../../content/catalog/findings.json';
import type { PartialAppearance } from './index';
import { checkCase } from './caseChecks';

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
  /** text result that is never flagged (e.g. blood type) */
  noFlag?: boolean;
  decimals?: number;
  bySex?: Partial<Record<Sex, RangeValues>>;
  /** child ranges by age in whole years; the first band with maxAge >= age wins (before bySex) */
  byAge?: (RangeValues & { maxAge: number })[];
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
  /** child ranges by age in whole years; the first band with maxAge >= age is used */
  byAge?: { maxAge: number; low?: number; high?: number; lowSystolic?: number; highSystolic?: number }[];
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
/** Where the patient is: the background of the patient picture (outside the rooms they wear their own clothes). */
export type Setting = 'ward' | 'ed' | 'street' | 'campus' | 'lobby';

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
  /** where the patient is from now on (default: ed for ED cases, ward for the rest) */
  setting?: Setting;
}

export type QuestionKind =
  | 'diagnosis'
  | 'test'
  | 'management'
  | 'synthesis'
  | 'mechanism'
  | 'complication'
  | 'lookalike'
  | 'pharmacology';

export interface QuestionOption {
  text: string;
  why: string;
  correct?: boolean;
  /** A wrong option that would harm the patient (costs the 'harmful' penalty in content/scoring.json). */
  harmful?: boolean;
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
  /** Presentation questions only: a line from the attending before the question. */
  lead?: string;
}

/** Presenting the patient to the attending: 2-3 extra questions on connected topics. */
export interface Presentation {
  intro?: string;
  questions: CaseQuestion[];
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
    /** shown instead of "<age> y" for babies and toddlers ("3 weeks") */
    ageLabel?: string;
    sex: Sex;
    weightKg?: number;
    appearance?: PartialAppearance;
    greeting: string;
    afterEncounter: string;
  };
  opening: Reveal & { vitals: CaseVitals };
  questions: CaseQuestion[];
  presentation?: Presentation;
}

// Every JSON file under content/cases/ is loaded automatically (drop a new file in, it's available).
const caseModules = import.meta.glob<{ default: CaseFile }>('../../content/cases/**/*.json', { eager: true });

export const cases: Record<string, CaseFile> = {};
for (const mod of Object.values(caseModules)) {
  const c = mod.default;
  cases[c.id] = c;
}

if (import.meta.env.DEV) {
  // Same checks as `npm run validate` (minus the schema), shown in the browser console while developing.
  const catalogs = { labs: labCatalog, tests: testCatalog, exam: examCatalog, findings: findingCatalog };
  for (const c of Object.values(cases)) {
    const { errors, warnings } = checkCase(c, catalogs);
    if (errors.length) console.error(`Case ${c.id} has problems:\n- ${errors.join('\n- ')}`);
    if (warnings.length) console.warn(`Case ${c.id} could be better:\n- ${warnings.join('\n- ')}`);
  }
}
