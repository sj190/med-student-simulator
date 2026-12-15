// Everything the player has done, across floors. Lives outside the scenes, so riding the elevator away
// and back keeps a shift going. Saved and loaded by src/systems/saves.ts (snapshotProgress /
// restoreProgress below turn it into plain JSON and back).

import { floors, playerAppearance, toAppearance, type Appearance } from '../content';
import { CaseHistory } from './casePool';
import { ShiftState, type SavedShift, type ShiftResult } from './ShiftState';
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
  /** The floor or area the player was last on (the game reopens there). */
  currentFloor: undefined as string | undefined,
  /** The student's look, chosen in the character creator. Unset = not chosen yet (the creator opens first). */
  appearance: undefined as Appearance | undefined,
};

/** How the student looks: the chosen look, or content/characters/player-default.json until one is chosen. */
export function playerLook(): Appearance {
  return progress.appearance ?? playerAppearance;
}

export function floorProgress(floorId: string): FloorProgress {
  let p = progress.floors.get(floorId);
  if (!p) {
    p = { met: false, shiftsStarted: 0, results: [] };
    progress.floors.set(floorId, p);
  }
  return p;
}

// ---------------------------------------------------------------- save format

/** Bump when the save format changes in a way older games can't read; add a migration in restoreProgress. */
export const SAVE_VERSION = 1;

interface SavedFloor {
  met: boolean;
  shiftsStarted: number;
  shift?: SavedShift;
  results: ShiftResult[];
}

/** The player's progress as plain JSON (what goes into a save). */
export interface SavedProgress {
  history: { seen: string[] };
  floors: Record<string, SavedFloor>;
  study: { sessionsStarted: number; last?: SavedShift; results: ShiftResult[]; setup?: StudySetup };
  currentFloor?: string;
  appearance?: Appearance;
}

/**
 * How hard to squeeze the save to keep it small: 0 = everything; 1 = drop the event logs of shifts that
 * are over; 2 = also drop the patient details of shifts that are over (their results are kept);
 * 3 = also drop the event logs of shifts in progress (answers and scores are kept).
 */
export type Squeeze = 0 | 1 | 2 | 3;

function saveShift(s: ShiftState | undefined, squeeze: Squeeze): SavedShift | undefined {
  if (!s) return undefined;
  const data = s.toJSON();
  const noLogs = { ...data, encounters: data.encounters.map((e) => ({ ...e, log: [] })) };
  if (!s.over) return squeeze === 3 ? noLogs : data;
  if (squeeze === 0) return data;
  if (squeeze >= 2) return { ...data, seen: [], encounters: [] };
  return noLogs;
}

/** The player's progress as plain JSON. Keeps only the last `keepResults` results per floor. */
export function snapshotProgress(keepResults: number, squeeze: Squeeze = 0): SavedProgress {
  const out: SavedProgress = {
    history: progress.history.toJSON(),
    floors: {},
    study: {
      sessionsStarted: progress.study.sessionsStarted,
      last: saveShift(progress.study.last, squeeze),
      results: progress.study.results.slice(-keepResults),
      setup: progress.study.setup,
    },
    currentFloor: progress.currentFloor,
    appearance: progress.appearance,
  };
  for (const [id, fp] of progress.floors) {
    out.floors[id] = {
      met: fp.met,
      shiftsStarted: fp.shiftsStarted,
      shift: saveShift(fp.shift, squeeze),
      results: fp.results.slice(-keepResults),
    };
  }
  return out;
}

/** Puts a saved progress back (replacing what is there). Floors that no longer exist are skipped. */
export function restoreProgress(data: SavedProgress, version: number): void {
  // version 1 is the only format so far; older formats would be migrated here
  void version;
  progress.history.load(data.history);
  progress.floors.clear();
  for (const [id, f] of Object.entries(data.floors ?? {})) {
    if (!floors[id] || !f) continue;
    progress.floors.set(id, {
      met: !!f.met,
      shiftsStarted: f.shiftsStarted ?? 0,
      shift: f.shift ? ShiftState.fromJSON(f.shift) : undefined,
      results: f.results ?? [],
    });
  }
  const st = data.study ?? { sessionsStarted: 0, results: [] };
  progress.study = {
    sessionsStarted: st.sessionsStarted ?? 0,
    last: st.last ? ShiftState.fromJSON(st.last) : undefined,
    results: st.results ?? [],
    setup: st.setup,
  };
  // A study session can't be picked up halfway (it runs case after case): one left open when the page
  // closed ends there, and counts the cases that were finished.
  const last = progress.study.last;
  if (last && !last.over) {
    const result = last.finish(true);
    if (result.patients.length) progress.study.results.push(result);
  }
  progress.currentFloor = data.currentFloor && floors[data.currentFloor] ? data.currentFloor : undefined;
  // toAppearance fixes anything odd (an unknown hair style from an older or edited save)
  progress.appearance = data.appearance ? toAppearance(data.appearance, playerAppearance) : undefined;
}

/** Forgets all progress (a fresh start). */
export function resetProgress(): void {
  progress.history.load(undefined);
  progress.floors.clear();
  progress.study = { sessionsStarted: 0, results: [] };
  progress.currentFloor = undefined;
  progress.appearance = undefined;
}
