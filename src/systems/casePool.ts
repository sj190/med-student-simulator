// Drawing a shift's patients from a floor's case pool, and remembering which cases the student has seen.

import { patientFromCase, placeholderCount, placeholderPatient, type FloorInfo, type ShiftInfo, type WardFloor } from '../content';
import { cases } from '../content/catalogs';

/**
 * Which cases the student has already seen (opened at least once), across all floors.
 * Kept in memory for now; M5 saves it with toJSON() and restores it with load().
 */
export class CaseHistory {
  private seen = new Set<string>();

  markSeen(caseId: string): void {
    this.seen.add(caseId);
  }

  hasSeen(caseId: string): boolean {
    return this.seen.has(caseId);
  }

  toJSON(): { seen: string[] } {
    return { seen: [...this.seen].sort() };
  }

  load(data: { seen?: string[] } | undefined): void {
    this.seen = new Set(data?.seen ?? []);
  }
}

/** A bed on the floor map (from its "bed" spawn). */
export interface Bed {
  bed: number;
  place: string;
}

/** Every case in the floor's pool (content/cases/<rotation>/), sorted by id. */
export function poolFor(floor: FloorInfo): string[] {
  if (!floor.rotation) return [];
  return Object.values(cases)
    .filter((c) => c.rotation === floor.rotation)
    .map((c) => c.id)
    .sort();
}

/** Fisher-Yates shuffle (returns a new array). */
function shuffle<T>(items: T[], rng: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Picks up to `count` cases from a pool: unseen cases first (in random order), then, only if the unseen
 * ones run out, cases already seen (also random). Never the same case twice in one shift.
 */
export function pickCases(pool: string[], count: number, history: CaseHistory, rng: () => number = Math.random): string[] {
  const unseen = shuffle(pool.filter((id) => !history.hasSeen(id)), rng);
  const seen = shuffle(pool.filter((id) => history.hasSeen(id)), rng);
  return [...unseen, ...seen].slice(0, count);
}

/**
 * Builds a new shift: one patient per bed. Cases from the pool go into randomly chosen beds; beds left
 * over get "case coming soon" placeholder patients.
 */
export function drawShift(
  floor: WardFloor,
  beds: Bed[],
  history: CaseHistory,
  shiftNumber: number,
  rng: () => number = Math.random,
): ShiftInfo {
  const picked = pickCases(poolFor(floor), beds.length, history, rng);
  const bedOrder = shuffle(beds, rng);
  const caseFor = new Map<number, string>();
  picked.forEach((caseId, i) => caseFor.set(bedOrder[i].bed, caseId));
  const placeholderStart = Math.floor(rng() * placeholderCount);

  const id = `${floor.id}-shift-${shiftNumber}`;
  let filler = 0;
  const patients = [...beds]
    .sort((a, b) => a.bed - b.bed)
    .map((b) => {
      const pid = `${id}-bed-${b.bed}`;
      const caseId = caseFor.get(b.bed);
      return caseId ? patientFromCase(pid, caseId, b.bed, b.place) : placeholderPatient(pid, placeholderStart + filler++, b.bed, b.place);
    });
  return { id, floorId: floor.id, title: `${floor.name}, shift ${shiftNumber}`, attending: floor.attending, patients };
}
