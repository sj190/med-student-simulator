// Everything the player has done with one patient: the encounter's questions ('case' track) and the
// questions the attending asks when the patient is presented ('present' track). Kept so the screens
// can be reopened with their progress, and scored (src/systems/scoring.ts).
// Plain data only, so M5 can save it with JSON.stringify.

import type { QuestionKind } from '../content/catalogs';
import type { Track } from './scoring';

export type EncounterEventKind = 'open' | 'leave' | 'answer' | 'continue';

export interface EncounterEvent {
  /** 1, 2, 3...: the order things happened in. */
  seq: number;
  kind: EncounterEventKind;
  track: Track;
  questionId?: string;
  /** chosen option index (answer) */
  choice?: number;
}

/** One answered question. One try per question: the first answer counts. */
export interface QuestionResult {
  questionId: string;
  kind: QuestionKind;
  level?: string;
  topicId?: string;
  /** chosen option, 0 = A */
  chosen: number;
  correctOption: number;
  correct: boolean;
  /** the chosen option was marked harmful in the case file */
  harmful: boolean;
  /** CES points this answer earned (negative = lost), from content/scoring.json */
  points: number;
  /** seq of the answer event */
  seq: number;
}

export interface TrackData {
  /** Current question (0-based). Equals the number of questions once the track is finished. */
  step: number;
  results: QuestionResult[];
}

export interface EncounterData {
  patientId: string;
  caseId: string;
  visits: number;
  case: TrackData;
  present: TrackData;
  log: EncounterEvent[];
  /** Screen state restored on reopen. */
  ui: { view: 'question' | 'chart' };
}

export class EncounterState {
  /** Told about every recorded answer (the audio plays the right / wrong sound). */
  static onAnswer?: (track: Track, result: QuestionResult) => void;

  /** Told about every change (open, answer, next question, leave), so progress can be saved. */
  static onChange?: () => void;

  readonly data: EncounterData;

  /** Rebuilds an encounter from saved data (missing parts get their starting values). */
  static fromData(d: EncounterData): EncounterState {
    const e = new EncounterState(d.patientId, d.caseId);
    Object.assign(e.data, {
      visits: d.visits ?? 0,
      case: d.case ?? e.data.case,
      present: d.present ?? e.data.present,
      log: d.log ?? [],
      ui: d.ui ?? e.data.ui,
    });
    return e;
  }

  constructor(patientId: string, caseId: string) {
    this.data = {
      patientId,
      caseId,
      visits: 0,
      case: { step: 0, results: [] },
      present: { step: 0, results: [] },
      log: [],
      ui: { view: 'question' },
    };
  }

  get firstVisit(): boolean {
    return this.data.visits === 0;
  }

  track(t: Track): TrackData {
    return this.data[t];
  }

  private record(e: Omit<EncounterEvent, 'seq'>): number {
    // continues from the last event or answer (a save may have dropped the log to stay small)
    const lastSeq = Math.max(
      this.data.log.at(-1)?.seq ?? 0,
      ...this.data.case.results.map((r) => r.seq),
      ...this.data.present.results.map((r) => r.seq),
    );
    const seq = lastSeq + 1;
    this.data.log.push({ seq, ...e });
    EncounterState.onChange?.();
    return seq;
  }

  open(track: Track): void {
    if (track === 'case') this.data.visits++;
    this.record({ kind: 'open', track });
  }

  leave(track: Track): void {
    this.record({ kind: 'leave', track });
  }

  resultFor(track: Track, questionId: string): QuestionResult | undefined {
    return this.data[track].results.find((r) => r.questionId === questionId);
  }

  /** Records the player's one answer to a question (later clicks on the same question are ignored). */
  answer(track: Track, r: Omit<QuestionResult, 'seq'>): void {
    if (this.resultFor(track, r.questionId)) return;
    const seq = this.record({ kind: 'answer', track, questionId: r.questionId, choice: r.chosen });
    this.data[track].results.push({ ...r, seq });
    EncounterState.onAnswer?.(track, { ...r, seq });
  }

  /** Moves on to the next question (after the explanation). */
  next(track: Track, questionId: string): void {
    this.record({ kind: 'continue', track, questionId });
    this.data[track].step++;
  }

  correctCount(track: Track): number {
    return this.data[track].results.filter((r) => r.correct).length;
  }

  /** True once every question of the track has been answered and continued past. */
  isDone(track: Track, questionCount: number): boolean {
    return this.data[track].step >= questionCount;
  }
}
