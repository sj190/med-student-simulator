// Clinical Evaluation Score (CES). All numbers come from content/scoring.json.
// Pure functions: given a case and the recorded answers, work out points and the 0-100 score.

import scoringJson from '../../content/scoring.json';
import type { CaseFile, CaseQuestion } from '../content/catalogs';
import type { QuestionResult } from './EncounterState';

/** 'case' = the encounter's questions; 'present' = the attending's questions when presenting. */
export type Track = 'case' | 'present';

interface TrackRules {
  points: Record<string, number>;
  wrong: number;
  harmful: number;
  asBonus?: boolean;
}

interface ScoringConfig {
  encounter: TrackRules;
  presentation: TrackRules;
  grades: { name: string; min: number }[];
}

export const scoring = scoringJson as ScoringConfig;

const rules = (track: Track): TrackRules => (track === 'case' ? scoring.encounter : scoring.presentation);

/** Points a correct answer to this question is worth. */
export function maxPoints(q: CaseQuestion, track: Track): number {
  const p = rules(track).points;
  return p[q.kind] ?? p.default ?? 0;
}

/** Points earned (or lost, if negative) for choosing option `chosen`. */
export function pointsFor(q: CaseQuestion, chosen: number, track: Track): number {
  const o = q.options[chosen];
  if (o?.correct) return maxPoints(q, track);
  const r = rules(track);
  return o?.harmful ? r.harmful : r.wrong;
}

export function questionsFor(c: CaseFile, track: Track): CaseQuestion[] {
  return track === 'case' ? c.questions : (c.presentation?.questions ?? []);
}

export interface CaseScore {
  /** points earned so far (case + presentation) */
  earned: number;
  /** points possible for the whole case (all questions, answered or not) */
  possible: number;
  /** 0-100 */
  ces: number;
}

/**
 * CES for one patient from the recorded results of both tracks.
 * `presentCount`: count only the first N presentation questions as possible (used when a shift ends
 * early before the patient was fully presented); default = all of them.
 */
export function caseScore(
  c: CaseFile,
  results: { case: QuestionResult[]; present: QuestionResult[] },
  presentCount?: number,
): CaseScore {
  const sum = (rs: QuestionResult[]) => rs.reduce((s, r) => s + r.points, 0);
  const caseMax = c.questions.reduce((s, q) => s + maxPoints(q, 'case'), 0);
  const presentMax = questionsFor(c, 'present')
    .slice(0, presentCount ?? Infinity)
    .reduce((s, q) => s + maxPoints(q, 'present'), 0);
  const possible = caseMax + (scoring.presentation.asBonus ? 0 : presentMax);
  const earned = sum(results.case) + sum(results.present);
  const ces = possible > 0 ? Math.max(0, Math.min(100, Math.round((earned / possible) * 100))) : 0;
  return { earned, possible, ces };
}

/** Shelf-style grade for a 0-100 score (first grade whose `min` it reaches). */
export function gradeFor(ces: number): string {
  const sorted = [...scoring.grades].sort((a, b) => b.min - a.min);
  return (sorted.find((g) => ces >= g.min) ?? sorted[sorted.length - 1])?.name ?? '';
}

/** "+10", "0", "-5" */
export function signed(n: number): string {
  return n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0';
}
