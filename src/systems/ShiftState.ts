import type { PatientInfo, ShiftInfo } from '../content';
import { cases } from '../content/catalogs';
import { EncounterState } from './EncounterState';
import { caseScore, gradeFor, questionsFor } from './scoring';

export interface PatientResult {
  patientId: string;
  name: string;
  room: number;
  caseId: string;
  caseTitle: string;
  caseCorrect: number;
  caseTotal: number;
  presentCorrect: number;
  presentTotal: number;
  ces: number;
}

/** The end-of-shift result shown on the summary screen (kept in memory; M5 saves it). */
export interface ShiftResult {
  shiftId: string;
  patients: PatientResult[];
  /** average of the patients' CES, 0-100 */
  ces: number;
  grade: string;
}

/**
 * Progress through one shift: has the attending assigned the patients, which have been seen, which
 * cases are finished and presented. Works for any floor: everything comes from the shift file.
 * Kept in memory for now; M5 (saving) will store and restore this.
 */
export class ShiftState {
  assigned = false;
  /** Set once the summary has been shown (the shift result is kept in `result`). */
  result?: ShiftResult;
  private seen = new Set<string>();
  /** Encounter progress per patient id, so reopening an encounter keeps what was done. */
  private encounters = new Map<string, EncounterState>();

  constructor(readonly info: ShiftInfo) {}

  get patients(): PatientInfo[] {
    return this.info.patients;
  }

  /** Patients with a case file (the ones that are played, presented and scored). */
  get casePatients(): PatientInfo[] {
    return this.info.patients.filter((p) => p.caseId && cases[p.caseId]);
  }

  patientInRoom(room: number): PatientInfo | undefined {
    return this.info.patients.find((p) => p.room === room);
  }

  markSeen(patientId: string): void {
    this.seen.add(patientId);
  }

  /** The encounter for a patient played from a case (created on first use). */
  encounterFor(patient: PatientInfo): EncounterState | undefined {
    if (!patient.caseId || !cases[patient.caseId]) return undefined;
    let e = this.encounters.get(patient.id);
    if (!e) {
      e = new EncounterState(patient.id, patient.caseId);
      this.encounters.set(patient.id, e);
    }
    return e;
  }

  hasSeen(patientId: string): boolean {
    return this.seen.has(patientId);
  }

  /** The case's questions are all answered. Patients without a case count as finished once seen. */
  caseFinished(p: PatientInfo): boolean {
    const e = this.encounterFor(p);
    if (!e) return this.seen.has(p.id);
    return e.isDone('case', cases[p.caseId!].questions.length);
  }

  presented(p: PatientInfo): boolean {
    const e = this.encounterFor(p);
    if (!e) return true; // nothing to present
    return e.isDone('present', questionsFor(cases[p.caseId!], 'present').length);
  }

  /** Patients whose case is finished but who have not been presented yet, in room order. */
  get readyToPresent(): PatientInfo[] {
    return this.casePatients.filter((p) => this.caseFinished(p) && !this.presented(p));
  }

  get seenCount(): number {
    return this.patients.filter((p) => this.seen.has(p.id)).length;
  }

  get finishedCount(): number {
    return this.patients.filter((p) => this.caseFinished(p)).length;
  }

  get presentedCount(): number {
    return this.casePatients.filter((p) => this.presented(p)).length;
  }

  get allSeen(): boolean {
    return this.seenCount === this.patients.length;
  }

  get allFinished(): boolean {
    return this.finishedCount === this.patients.length;
  }

  /** Every patient seen, every case finished and presented: time for the shift summary. */
  get allPresented(): boolean {
    return this.allFinished && this.casePatients.every((p) => this.presented(p));
  }

  /** e.g. "Room 2 and Room 3": rooms whose case is not finished yet */
  remainingRoomsText(): string {
    const rooms = this.patients.filter((p) => !this.caseFinished(p)).map((p) => `Room ${p.room}`);
    if (rooms.length <= 1) return rooms.join('');
    return `${rooms.slice(0, -1).join(', ')} and ${rooms[rooms.length - 1]}`;
  }

  /** Works out the shift result from every patient's answers and keeps it. */
  computeResult(): ShiftResult {
    const patients: PatientResult[] = this.casePatients.map((p) => {
      const c = cases[p.caseId!];
      const e = this.encounterFor(p)!;
      return {
        patientId: p.id,
        name: p.name,
        room: p.room,
        caseId: c.id,
        caseTitle: c.title,
        caseCorrect: e.correctCount('case'),
        caseTotal: c.questions.length,
        presentCorrect: e.correctCount('present'),
        presentTotal: questionsFor(c, 'present').length,
        ces: caseScore(c, { case: e.data.case.results, present: e.data.present.results }).ces,
      };
    });
    const ces = patients.length ? Math.round(patients.reduce((s, p) => s + p.ces, 0) / patients.length) : 0;
    this.result = { shiftId: this.info.id, patients, ces, grade: gradeFor(ces) };
    return this.result;
  }
}
