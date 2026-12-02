import type { PatientInfo, ShiftInfo } from '../content';

/**
 * Progress through one shift: has the attending assigned the patients, and which ones have been seen.
 * Kept in memory for now; M5 (saving) will store and restore this.
 */
export class ShiftState {
  assigned = false;
  private seen = new Set<string>();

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
