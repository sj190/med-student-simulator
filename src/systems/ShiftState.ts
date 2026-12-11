import { listText, ui, type PatientInfo, type ShiftInfo } from '../content';
import { cases } from '../content/catalogs';
import { EncounterState, type EncounterData } from './EncounterState';
import { caseScore, gradeFor, questionsFor } from './scoring';

export interface PatientResult {
  patientId: string;
  name: string;
  place: string;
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
  /** Patients graded: every case patient for a full shift; only finished ones if ended early. */
  patients: PatientResult[];
  /** average of the graded patients' CES, 0-100 (0 if none) */
  ces: number;
  /** '' when nothing could be graded */
  grade: string;
  endedEarly: boolean;
  /** case patients not finished (not counted) when the shift ended early */
  notFinished: number;
}

/** A shift as stored in a save (plain JSON). */
export interface SavedShift {
  info: ShiftInfo;
  result?: ShiftResult;
  seen: string[];
  encounters: EncounterData[];
}

/**
 * Progress through one shift: which patients have been seen, which cases are finished and presented.
 * Only patients with a case count; "case coming soon" placeholders just lie in their beds.
 * Works for any floor: everything comes from the ShiftInfo built by drawShift().
 * Saved with the rest of the player's progress (src/systems/saves.ts) through toJSON / fromJSON.
 */
export class ShiftState {
  /** Set once the shift is over (all presented, or ended early); the shift result. */
  result?: ShiftResult;
  private seen = new Set<string>();
  /** Encounter progress per patient id, so reopening an encounter keeps what was done. */
  private encounters = new Map<string, EncounterState>();

  constructor(readonly info: ShiftInfo) {}

  /** Plain data for the save. */
  toJSON(): SavedShift {
    return {
      info: this.info,
      result: this.result,
      seen: [...this.seen],
      encounters: [...this.encounters.values()].map((e) => e.data),
    };
  }

  /** Rebuilds a shift from a save. Encounters for cases that no longer exist are dropped. */
  static fromJSON(s: SavedShift): ShiftState {
    const shift = new ShiftState(s.info);
    shift.result = s.result;
    for (const id of s.seen ?? []) shift.seen.add(id);
    for (const d of s.encounters ?? []) {
      if (d && cases[d.caseId]) shift.encounters.set(d.patientId, EncounterState.fromData(d));
    }
    return shift;
  }

  get patients(): PatientInfo[] {
    return this.info.patients;
  }

  get over(): boolean {
    return this.result !== undefined;
  }

  /** Patients with a case file (the ones that are played, presented and scored), in bed order. */
  get casePatients(): PatientInfo[] {
    return this.info.patients.filter((p) => p.caseId && cases[p.caseId]);
  }

  patientInBed(bed: number): PatientInfo | undefined {
    return this.info.patients.find((p) => p.bed === bed);
  }

  markSeen(patientId: string): void {
    this.seen.add(patientId);
  }

  hasSeen(patientId: string): boolean {
    return this.seen.has(patientId);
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

  /** The case's questions are all answered. (Placeholders are never "finished": they don't count.) */
  caseFinished(p: PatientInfo): boolean {
    const e = this.encounterFor(p);
    if (!e) return false;
    return e.isDone('case', cases[p.caseId!].questions.length);
  }

  presented(p: PatientInfo): boolean {
    const e = this.encounterFor(p);
    if (!e) return true; // nothing to present
    return e.isDone('present', questionsFor(cases[p.caseId!], 'present').length);
  }

  /** Patients whose case is finished but who have not been presented yet, in bed order. */
  get readyToPresent(): PatientInfo[] {
    return this.casePatients.filter((p) => this.caseFinished(p) && !this.presented(p));
  }

  get finishedCount(): number {
    return this.casePatients.filter((p) => this.caseFinished(p)).length;
  }

  get presentedCount(): number {
    return this.casePatients.filter((p) => this.caseFinished(p) && this.presented(p)).length;
  }

  get allFinished(): boolean {
    return this.casePatients.every((p) => this.caseFinished(p));
  }

  /** Every case finished and presented: time for the shift summary. */
  get allPresented(): boolean {
    return this.casePatients.length > 0 && this.allFinished && this.casePatients.every((p) => this.presented(p));
  }

  /** e.g. "Room 2, Room 5 and Room 9": beds whose case is not finished yet */
  remainingText(): string {
    return listText(this.casePatients.filter((p) => !this.caseFinished(p)).map((p) => p.place), ui.and);
  }

  /**
   * Works out the shift result and ends the shift.
   * Full shift: every case patient. Ended early: only patients whose case is finished; for those not
   * (fully) presented, only the presentation questions actually answered count.
   */
  finish(endedEarly = false): ShiftResult {
    const graded = this.casePatients.filter((p) => this.caseFinished(p));
    const patients: PatientResult[] = graded.map((p) => {
      const c = cases[p.caseId!];
      const e = this.encounterFor(p)!;
      const presentTotal = questionsFor(c, 'present').length;
      const presentAnswered = e.data.present.results.length;
      return {
        patientId: p.id,
        name: p.name,
        place: p.place,
        caseId: c.id,
        caseTitle: c.title,
        caseCorrect: e.correctCount('case'),
        caseTotal: c.questions.length,
        presentCorrect: e.correctCount('present'),
        presentTotal: this.presented(p) ? presentTotal : presentAnswered,
        ces: caseScore(
          c,
          { case: e.data.case.results, present: e.data.present.results },
          this.presented(p) ? undefined : presentAnswered,
        ).ces,
      };
    });
    const ces = patients.length ? Math.round(patients.reduce((s, p) => s + p.ces, 0) / patients.length) : 0;
    this.result = {
      shiftId: this.info.id,
      patients,
      ces,
      grade: patients.length ? gradeFor(ces) : '',
      endedEarly,
      notFinished: this.casePatients.length - graded.length,
    };
    return this.result;
  }
}
