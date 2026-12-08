// Everything the player has done this session, across floors. Lives outside the scenes, so riding the
// elevator away and back keeps a shift going. In memory for now; M5 will save and load it.

import { CaseHistory } from './casePool';
import type { ShiftResult, ShiftState } from './ShiftState';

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

export const progress = {
  history: new CaseHistory(),
  floors: new Map<string, FloorProgress>(),
};

export function floorProgress(floorId: string): FloorProgress {
  let p = progress.floors.get(floorId);
  if (!p) {
    p = { met: false, shiftsStarted: 0, results: [] };
    progress.floors.set(floorId, p);
  }
  return p;
}
