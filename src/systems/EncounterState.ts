// Everything the player has done in one patient encounter. Kept so the encounter can be reopened with
// its progress, and so M3 can score it from the question results.
// Plain data only, so M5 can save it with JSON.stringify.

import type { QuestionKind } from '../content/catalogs';

export type EncounterEventKind = 'open' | 'leave' | 'answer' | 'continue';

export interface EncounterEvent {
  /** 1, 2, 3...: the order things happened in. */
  seq: number;
  kind: EncounterEventKind;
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
  /** seq of the answer event */
  seq: number;
}

export interface EncounterData {
  patientId: string;
  caseId: string;
  visits: number;
  /** Current question (0-based). Equals the number of questions once the case is finished. */
  step: number;
  results: QuestionResult[];
  log: EncounterEvent[];
  /** Screen state restored on reopen. */
  ui: { view: 'question' | 'chart' };
}

export class EncounterState {
  readonly data: EncounterData;

  constructor(patientId: string, caseId: string) {
    this.data = {
      patientId,
      caseId,
      visits: 0,
      step: 0,
      results: [],
      log: [],
      ui: { view: 'question' },
    };
  }

  get firstVisit(): boolean {
    return this.data.visits === 0;
  }

  private record(e: Omit<EncounterEvent, 'seq'>): number {
    const seq = this.data.log.length + 1;
    this.data.log.push({ seq, ...e });
    return seq;
  }

  open(): void {
    this.data.visits++;
    this.record({ kind: 'open' });
  }

  leave(): void {
    this.record({ kind: 'leave' });
  }

  resultFor(questionId: string): QuestionResult | undefined {
    return this.data.results.find((r) => r.questionId === questionId);
  }

  /** Records the player's one answer to a question (later clicks on the same question are ignored). */
  answer(r: Omit<QuestionResult, 'seq'>): void {
    if (this.resultFor(r.questionId)) return;
    const seq = this.record({ kind: 'answer', questionId: r.questionId, choice: r.chosen });
    this.data.results.push({ ...r, seq });
  }

  /** Moves on to the next question (after the explanation). */
  next(questionId: string): void {
    this.record({ kind: 'continue', questionId });
    this.data.step++;
  }

  get correctCount(): number {
    return this.data.results.filter((r) => r.correct).length;
  }
}
