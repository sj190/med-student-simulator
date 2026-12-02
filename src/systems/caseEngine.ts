// Works out what a patient says, shows and results: catalog default, unless the case overrides it.
// Pure functions (no Phaser, no screen code) so M3 scoring can reuse them.

import {
  examCatalog,
  historyCatalog,
  labCatalog,
  testCatalog,
  type Analyte,
  type CaseFile,
  type Sex,
  type Tagged,
} from '../content/catalogs';

export interface Tags {
  supports: string[];
  refutes: string[];
  teach?: string;
}

const tagsOf = (t?: Tagged): Tags => ({ supports: t?.supports ?? [], refutes: t?.refutes ?? [], teach: t?.teach });

const sexOf = (c: CaseFile): Sex => (c.patient.sex === 'M' ? 'M' : 'F');

// ---------------- history ----------------

export interface ResolvedQuestion extends Tags {
  id: string;
  group: string;
  ask: string;
  answer: string;
  note?: string;
  pertinent: boolean;
  /** Only offered after this question has been asked. */
  after?: string;
}

export interface ResolvedGroup {
  id: string;
  label: string;
  questions: ResolvedQuestion[];
}

/** The full question list for this patient: catalog questions with the case's answers, plus its extra questions. */
export function historyFor(c: CaseFile): ResolvedGroup[] {
  const sex = sexOf(c);
  const answers = c.history.answers ?? {};
  return historyCatalog.groups.map((g) => {
    const questions: ResolvedQuestion[] = g.questions
      .filter((q) => !q.onlyFor || q.onlyFor === sex)
      .map((q) => {
        const o = answers[q.id];
        const overridden = o?.answer !== undefined;
        return {
          id: q.id,
          group: g.id,
          ask: q.ask,
          answer: o?.answer ?? q.answer,
          // a case that changes the answer should give its own note; otherwise keep the default note
          note: o?.note ?? (overridden ? undefined : q.note),
          pertinent: o?.pertinent ?? false,
          ...tagsOf(o),
        };
      });
    for (const x of c.history.extraQuestions ?? []) {
      if (x.group !== g.id) continue;
      questions.push({
        id: x.id,
        group: g.id,
        ask: x.ask,
        answer: x.answer,
        note: x.note,
        pertinent: x.pertinent ?? false,
        after: x.after,
        ...tagsOf(x),
      });
    }
    return { id: g.id, label: g.label, questions };
  });
}

// ---------------- exam ----------------

export interface ResolvedExam extends Tags {
  id: string;
  label: string;
  finding: string;
  note?: string;
  abnormal: boolean;
}

export function examFor(c: CaseFile): ResolvedExam[] {
  return examCatalog.systems.map((s) => {
    const o = c.exam?.[s.id];
    return {
      id: s.id,
      label: s.label,
      finding: o?.finding ?? s.normal,
      note: o ? o.note : s.note,
      abnormal: !!o,
      ...tagsOf(o),
    };
  });
}

// ---------------- labs ----------------

export type Flag = '' | 'H' | 'L' | 'A';

export interface LabValue extends Tags {
  id: string;
  name: string;
  unit: string;
  value: number | string;
  display: string;
  flag: Flag;
  range: string;
}

function rangeFor(a: Analyte, sex: Sex) {
  const s = a.bySex?.[sex];
  return {
    low: s?.low ?? a.low,
    high: s?.high ?? a.high,
    normal: s?.normal ?? a.normal,
  };
}

function fmt(v: number, decimals = 0): string {
  return v.toFixed(decimals);
}

function rangeText(a: Analyte, sex: Sex): string {
  if (a.type === 'text') return String(a.normal);
  const { low, high } = rangeFor(a, sex);
  const d = a.decimals ?? 0;
  if (low !== undefined && high !== undefined) return `${fmt(low, d)}-${fmt(high, d)}`;
  if (high !== undefined) return `< ${fmt(high, d)}`;
  if (low !== undefined) return `> ${fmt(low, d)}`;
  return '';
}

function flagFor(a: Analyte, sex: Sex, value: number | string): Flag {
  if (typeof value === 'string' || a.type === 'text') return value === a.normal ? '' : 'A';
  const { low, high } = rangeFor(a, sex);
  if (low !== undefined && value < low) return 'L';
  if (high !== undefined && value > high) return 'H';
  return '';
}

const calcDefs = new Map(labCatalog.calculated.map((d) => [d.id, d]));

/** Named formulas used by `calc` in labs.json. Return null when the value shouldn't be shown. */
const FORMULAS: Record<string, (v: (id: string) => number) => number | null> = {
  anionGap: (v) => v('na') - (v('cl') + v('hco3')),
  correctedSodium: (v) => (v('glu') > 100 ? v('na') + (1.6 * (v('glu') - 100)) / 100 : null),
  calculatedOsm: (v) => 2 * v('na') + v('glu') / 18 + v('bun') / 2.8,
  effectiveOsm: (v) => 2 * v('na') + v('glu') / 18,
  osmolalGap: (v) => v('sosm') - (2 * v('na') + v('glu') / 18 + v('bun') / 2.8),
};

/** Raw value of an analyte for this patient (case override, else catalog normal, else computed). */
function rawValue(c: CaseFile, id: string, sex: Sex): number | string | null {
  const o = c.labs?.[id];
  if (o?.value !== undefined) return o.value;
  const a = labCatalog.analytes[id];
  if (!a) return null;
  if (a.calc) {
    const f = FORMULAS[a.calc];
    if (!f) return null;
    const num = (x: string) => Number(rawValue(c, x, sex));
    return f(num);
  }
  return rangeFor(a, sex).normal ?? a.normal;
}

/** One analyte, ready to show. */
export function labValue(c: CaseFile, id: string): LabValue | null {
  const a = labCatalog.analytes[id];
  if (!a) return null;
  const sex = sexOf(c);
  const value = rawValue(c, id, sex);
  if (value === null) return null;
  const rounded = typeof value === 'number' ? Number(fmt(value, a.decimals ?? 0)) : value;
  const o = c.labs?.[id];
  return {
    id,
    name: a.name,
    unit: a.unit ?? '',
    value: rounded,
    display: typeof rounded === 'number' ? fmt(rounded, a.decimals ?? 0) : rounded,
    flag: o?.flag !== undefined ? (o.flag as Flag) : flagFor(a, sex, rounded),
    range: rangeText(a, sex),
    ...tagsOf(o),
  };
}

/** Calculated values whose inputs have all been resulted (e.g. anion gap once Na, Cl, HCO3 are back). */
export function calculatedValues(c: CaseFile, resulted: Set<string>): LabValue[] {
  const out: LabValue[] = [];
  for (const def of calcDefs.values()) {
    if (!def.inputs.every((i) => resulted.has(i))) continue;
    const v = labValue(c, def.id);
    if (v) out.push(v);
  }
  return out;
}

export function labOrder(id: string) {
  return labCatalog.orders.find((o) => o.id === id);
}

// ---------------- tests ----------------

export interface TestResult extends Tags {
  id: string;
  name: string;
  text: string;
  abnormal: boolean;
}

export function testResult(c: CaseFile, id: string): TestResult | null {
  const t = testCatalog.tests.find((x) => x.id === id);
  if (!t) return null;
  const o = c.tests?.[id];
  return { id, name: t.name, text: o?.result ?? t.normal, abnormal: o?.abnormal ?? false, ...tagsOf(o) };
}

// ---------------- vitals ----------------

export interface VitalShown {
  id: string;
  label: string;
  text: string;
  abnormal: boolean;
}

export function vitalsFor(c: CaseFile): VitalShown[] {
  const v = c.vitals as unknown as Record<string, number | string | undefined>;
  return examCatalog.vitals
    .filter((d) => v[d.id] !== undefined || (d.id === 'weight' && c.patient.weightKg))
    .map((d) => {
      const raw = v[d.id] ?? c.patient.weightKg ?? '';
      let abnormal = false;
      let text = String(raw);
      if (d.id === 'bp') {
        const sys = Number(String(raw).split('/')[0]);
        abnormal = (d.lowSystolic !== undefined && sys < d.lowSystolic) || (d.highSystolic !== undefined && sys > d.highSystolic);
      } else if (typeof raw === 'number') {
        text = raw.toFixed(d.decimals ?? 0);
        abnormal = (d.low !== undefined && raw < d.low) || (d.high !== undefined && raw > d.high);
      }
      return { id: d.id, label: d.label, text: `${text} ${d.unit}`.trim(), abnormal };
    });
}

/** Breaths per minute, used to animate the portrait's breathing. */
export function respiratoryRate(c: CaseFile): number {
  return Number(c.vitals.rr) || 16;
}
