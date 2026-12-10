// Everything the player has done this session, across floors. Lives outside the scenes, so riding the
// elevator away and back keeps a shift going. In memory for now; M5 will save and load it.

import { CaseHistory } from './casePool';
import type { ShiftResult, ShiftState } from './ShiftState';
import type { StudySetup } from './study';

export interface FloorProgress {
  /** The attending has given their first-day introduction. */
  met: boolean;
  /** Shifts started on this floor (numbers the next one). */
  shiftsStarted: number;
  /** The shift in progress, or the one that just ended (until a new one starts). */
  shift?: ShiftState;
  /** Results of finished shifts, oldest first. */
  results: ShiftResult[];
}

/**
 * Study Space sessions. Kept apart from the floors: study sessions never count toward a floor's shifts or
 * shift grades. Cases opened in a study session DO count as "seen" (progress.history), so shifts and
 * "unseen first" sessions both move on to cases the student hasn't done yet.
 */
export interface StudyProgress {
  sessionsStarted: number;
  /** The last session (its result once it has ended). */
  last?: ShiftState;
  results: ShiftResult[];
  /** The menu choices used last time, so the menu reopens with them. */
  setup?: StudySetup;
}

export const progress = {
  history: new CaseHistory(),
  floors: new Map<string, FloorProgress>(),
  study: { sessionsStarted: 0, results: [] } as StudyProgress,
};

export function floorProgress(floorId: string): FloorProgress {
  let p = progress.floors.get(floorId);
  if (!p) {
    p = { met: false, shiftsStarted: 0, results: [] };
    progress.floors.set(floorId, p);
  }
  return p;
}
