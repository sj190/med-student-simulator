// Works out what the case shows at each point: the story so far, current vitals and findings, and lab
// results with ranges and H/L flags from the shared catalog.
// Pure functions (no Phaser, no screen code) so M3 scoring and the Chart can reuse them.

import {
  examCatalog,
  findingCatalog,
  labCatalog,
  testCatalog,
  type Analyte,
  type CaseFile,
  type CaseQuestion,
  type CaseVitals,
  type LabPanel,
  type Mood,
  type Setting,
  type Reveal,
  type Sex,
} from '../content/catalogs';

const sexOf = (c: CaseFile): Sex => (c.patient.sex === 'M' ? 'M' : 'F');

// ---------------- stages (the story so far) ----------------

export interface Stage {
  /** 0 = opening; n = what question n's answer led to */
  index: number;
  reveal: Reveal;
  /** Short clock label for the Chart, e.g. "Hour 7" (inherits the previous one if not given). */
  at: string;
}

/**
 * Everything revealed once the player is on question `step` (0-based; = questions.length when the
 * case is finished): the opening plus the reveal of every question already continued past.
 */
export function stagesUpTo(c: CaseFile, step: number): Stage[] {
  const out: Stage[] = [];
  let at = c.opening.at ?? c.opening.time ?? 'Start';
  out.push({ index: 0, reveal: c.opening, at });
  c.questions.slice(0, step).forEach((q, i) => {
    if (!q.reveal) return;
    const r = q.reveal;
    at = r.at ?? r.time ?? at;
    out.push({ index: i + 1, reveal: r, at });
  });
  return out;
}

/** The reveal shown at the top of question `step` (what led into it). */
export function leadInFor(c: CaseFile, step: number): Reveal | undefined {
  return step === 0 ? c.opening : c.questions[step - 1]?.reveal;
}

export interface PatientNow {
  vitals: CaseVitals;
  findings: string[];
  mood: Mood;
  /** where the patient is (the background of the patient picture) */
  setting: Setting;
  /** time label of the latest stage */
  at: string;
}

/** Vitals, visible findings and mood at question `step`. */
export function patientAt(c: CaseFile, step: number): PatientNow {
  let vitals: CaseVitals = { weight: c.patient.weightKg };
  let findings: string[] = [];
  let mood: Mood = 'neutral';
  let setting: Setting = c.rotation === 'em' ? 'ed' : 'ward';
  let at = '';
  for (const s of stagesUpTo(c, step)) {
    vitals = { ...vitals, ...s.reveal.vitals };
    if (s.reveal.findings) findings = s.reveal.findings;
    if (s.reveal.mood) mood = s.reveal.mood;
    if (s.reveal.setting) setting = s.reveal.setting;
    at = s.at;
  }
  return { vitals, findings, mood, setting, at };
}

// ---------------- labs ----------------

export type Flag = '' | 'H' | 'L' | 'A';

export interface LabValue {
  id: string;
  name: string;
  unit: string;
  value: number | string;
  display: string;
  flag: Flag;
  range: string;
}

function rangeFor(a: Analyte, sex: Sex, age?: number) {
  const band = age === undefined ? undefined : a.byAge?.find((b) => age <= b.maxAge);
  if (band) return { low: band.low, high: band.high };
  const s = a.bySex?.[sex];
  return { low: s?.low ?? a.low, high: s?.high ?? a.high };
}

const fmt = (v: number, decimals = 0): string => v.toFixed(decimals);

function rangeText(a: Analyte, sex: Sex, age?: number): string {
  if (a.type === 'text') return String(a.normal);
  const { low, high } = rangeFor(a, sex, age);
  const d = a.decimals ?? 0;
  if (low !== undefined && high !== undefined) return `${fmt(low, d)}-${fmt(high, d)}`;
  if (high !== undefined) return `< ${fmt(high, d)}`;
  if (low !== undefined) return `> ${fmt(low, d)}`;
  return '';
}

function flagFor(a: Analyte, sex: Sex, value: number | string, age?: number): Flag {
  if (a.noFlag) return '';
  if (typeof value === 'string' || a.type === 'text') return value === a.normal ? '' : 'A';
  const { low, high } = rangeFor(a, sex, age);
  if (low !== undefined && value < low) return 'L';
  if (high !== undefined && value > high) return 'H';
  return '';
}

/** One analyte value, ready to show (name, unit, range and flag from content/catalog/labs.json). */
export function labValue(id: string, value: number | string, sex: Sex, age?: number): LabValue | null {
  const a = labCatalog.analytes[id];
  if (!a) return null;
  const rounded = typeof value === 'number' ? Number(fmt(value, a.decimals ?? 0)) : value;
  return {
    id,
    name: a.name,
    unit: a.unit ?? '',
    value: rounded,
    display: typeof rounded === 'number' ? fmt(rounded, a.decimals ?? 0) : rounded,
    flag: flagFor(a, sex, rounded, age),
    range: rangeText(a, sex, age),
  };
}

/** Named formulas used by `calc` in labs.json. Return null when the value shouldn't be shown. */
const FORMULAS: Record<string, (v: (id: string) => number) => number | null> = {
  anionGap: (v) => v('na') - (v('cl') + v('hco3')),
  correctedSodium: (v) => (v('glu') > 100 ? v('na') + (1.6 * (v('glu') - 100)) / 100 : null),
  calculatedOsm: (v) => 2 * v('na') + v('glu') / 18 + v('bun') / 2.8,
  effectiveOsm: (v) => 2 * v('na') + v('glu') / 18,
  osmolalGap: (v) => v('sosm') - (2 * v('na') + v('glu') / 18 + v('bun') / 2.8),
};

/** A calculated value (anion gap...) from the latest results, or null if an input is missing. */
export function calculatedValue(id: string, latest: Record<string, number | string>, sex: Sex, age?: number): LabValue | null {
  const def = labCatalog.calculated.find((d) => d.id === id);
  const a = labCatalog.analytes[id];
  if (!def || !a?.calc || !def.inputs.every((i) => typeof latest[i] === 'number')) return null;
  const f = FORMULAS[a.calc];
  const v = f?.((x) => Number(latest[x]));
  return v === null || v === undefined ? null : labValue(id, v, sex, age);
}

/** Rows of one lab panel: its values, then its calculated values (from results known at that point). */
export function panelRows(c: CaseFile, panel: LabPanel, latest: Record<string, number | string>): LabValue[] {
  const sex = sexOf(c);
  const age = c.patient.age;
  const rows = Object.entries(panel.values)
    .map(([id, v]) => labValue(id, v, sex, age))
    .filter((v): v is LabValue => v !== null);
  for (const id of panel.calc ?? []) {
    const v = calculatedValue(id, latest, sex, age);
    if (v) rows.push(v);
  }
  return rows;
}

/** Latest known value of every analyte after each stage (used for calculated values). */
export function latestValuesByStage(stages: Stage[]): Record<string, number | string>[] {
  const out: Record<string, number | string>[] = [];
  let latest: Record<string, number | string> = {};
  for (const s of stages) {
    for (const p of s.reveal.labs ?? []) latest = { ...latest, ...p.values };
    out.push(latest);
  }
  return out;
}

export interface Flowsheet {
  /** time labels, oldest first */
  columns: string[];
  rows: { id: string; name: string; unit: string; range: string; cells: (LabValue | null)[] }[];
}

/** Every lab result so far as a table: one row per analyte, one column per time point. */
export function labFlowsheet(c: CaseFile, step: number): Flowsheet {
  const stages = stagesUpTo(c, step);
  const latest = latestValuesByStage(stages);
  const columns: string[] = [];
  const rows = new Map<string, Flowsheet['rows'][number]>();
  stages.forEach((s, si) => {
    for (const p of s.reveal.labs ?? []) {
      let col = columns.indexOf(s.at);
      if (col === -1) col = columns.push(s.at) - 1;
      for (const v of panelRows(c, p, latest[si])) {
        let row = rows.get(v.id);
        if (!row) {
          row = { id: v.id, name: v.name, unit: v.unit, range: v.range, cells: [] };
          rows.set(v.id, row);
        }
        row.cells[col] = v;
      }
    }
  });
  const list = [...rows.values()];
  for (const r of list) for (let i = 0; i < columns.length; i++) r.cells[i] ??= null;
  return { columns, rows: list };
}

// ---------------- tests and exam ----------------

export function testName(id: string): string {
  return testCatalog.tests.find((t) => t.id === id)?.name ?? id;
}

export function examLabel(id: string): string {
  return examCatalog.systems.find((s) => s.id === id)?.label ?? id;
}

// ---------------- vitals ----------------

export interface VitalShown {
  id: string;
  label: string;
  text: string;
  abnormal: boolean;
}

/** age = patient age in years; children get the age band's normal ranges (exam.json byAge). */
export function vitalsShown(v: CaseVitals, age?: number): VitalShown[] {
  const raw = v as Record<string, number | string | undefined>;
  return examCatalog.vitals
    .filter((d) => raw[d.id] !== undefined)
    .map((def) => {
      const band = age === undefined ? undefined : def.byAge?.find((b) => age <= b.maxAge);
      const d = band ? { ...def, ...band } : def;
      const value = raw[d.id]!;
      let abnormal = false;
      let text = String(value);
      let unit = d.unit;
      if (d.id === 'bp') {
        const sys = Number(String(value).split('/')[0]);
        abnormal = (d.lowSystolic !== undefined && sys < d.lowSystolic) || (d.highSystolic !== undefined && sys > d.highSystolic);
      } else if (typeof value === 'number') {
        text = value.toFixed(d.decimals ?? 0);
        abnormal = (d.low !== undefined && value < d.low) || (d.high !== undefined && value > d.high);
      }
      if (d.id === 'spo2' && v.o2) unit = `% ${v.o2}`;
      return { id: d.id, label: d.label, text: `${text} ${unit}`.trim(), abnormal };
    });
}

/** Vitals at every stage that changed them (for the Chart's vitals table). */
export function vitalsHistory(c: CaseFile, step: number): { at: string; vitals: VitalShown[] }[] {
  const out: { at: string; vitals: VitalShown[] }[] = [];
  let current: CaseVitals = { weight: c.patient.weightKg };
  for (const s of stagesUpTo(c, step)) {
    if (!s.reveal.vitals) continue;
    current = { ...current, ...s.reveal.vitals };
    const entry = { at: s.at, vitals: vitalsShown(current, c.patient.age) };
    if (out.length && out[out.length - 1].at === s.at) out[out.length - 1] = entry;
    else out.push(entry);
  }
  return out;
}

// ---------------- breathing (drawn on the patient) ----------------

/** How the patient's chest moves: breaths per minute and depth (from findings.json "breathing"). */
export function breathingFor(now: PatientNow): { rate: number; depth: number } {
  const rate = Number(now.vitals.rr) || 16;
  let depth = 0.008; // quiet normal breathing
  for (const id of now.findings) {
    const b = findingCatalog.find((f) => f.id === id)?.breathing;
    if (b) depth = b.depth;
  }
  return { rate, depth };
}

// ---------------- questions ----------------

export const LETTERS = 'ABCDEF';

export function correctIndex(q: CaseQuestion): number {
  return q.options.findIndex((o) => o.correct);
}
