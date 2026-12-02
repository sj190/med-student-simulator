import type { PatientInfo, ShiftInfo } from '../content';
import { EncounterState } from './EncounterState';

/**
 * Progress through one shift: has the attending assigned the patients, and which ones have been seen.
 * Kept in memory for now; M5 (saving) will store and restore this.
 */
export class ShiftState {
  assigned = false;
  private seen = new Set<string>();
  /** Encounter progress per patient id, so reopening an encounter keeps what was done. */
  private encounters = new Map<string, EncounterState>();

  constructor(readonly info: ShiftInfo) {}

  get patients(): PatientInfo[] {
    return this.info.patients;
  }

  patientInRoom(room: number): PatientInfo | undefined {
    return this.info.patients.find((p) => p.room === room);
  }

  markSeen(patientId: string): void {
    this.seen.add(patientId);
  }

  /** The encounter for a patient played from a case (created on first use). */
  encounterFor(patient: PatientInfo): EncounterState | undefined {
    if (!patient.caseId) return undefined;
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

  get seenCount(): number {
    return this.patients.filter((p) => this.seen.has(p.id)).length;
  }

  get allSeen(): boolean {
    return this.seenCount === this.patients.length;
  }

  /** e.g. "Room 2 and Room 3" */
  remainingRoomsText(): string {
    const rooms = this.patients.filter((p) => !this.seen.has(p.id)).map((p) => `Room ${p.room}`);
    if (rooms.length <= 1) return rooms.join('');
    return `${rooms.slice(0, -1).join(', ')} and ${rooms[rooms.length - 1]}`;
  }
}
