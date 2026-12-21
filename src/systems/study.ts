// Study Space: choosing cases for a study session (by shelf, organ system and subject) and playing them
// back to back. The choices come from data: content/study/study.json (systems, subjects, sizes),
// content/study/case-systems.json (each case's systems) and the floors' case pools.

import studyJson from '../../content/study/study.json';
import caseSystemsJson from '../../content/study/case-systems.json';
import {
  elevatorFloors,
  fill,
  floors,
  isWard,
  patientFromCase,
  studyText,
  type AttendingInfo,
  type ShiftInfo,
} from '../content';
import { cases, type CaseFile, type QuestionKind } from '../content/catalogs';
import { eventForCase, eventText, handoffFor } from '../content/events';
import type { DialogueBox } from './DialogueBox';
import type { CaseHistory } from './casePool';
import { runOverScene } from './encounter';
import type { EncounterFinish } from '../scenes/EncounterScene';
import type { SummarySceneData } from '../scenes/SummaryScene';
import { progress } from './progress';
import { questionsFor, type Track } from './scoring';
import { ShiftState } from './ShiftState';
import type * as Phaser from 'phaser';

export interface StudyChoice {
  id: string;
  name: string;
}
export interface StudySubject extends StudyChoice {
  kinds: QuestionKind[];
  minQuestions: number;
}

/** What the student picked in the menu. An empty list = no filter (everything). */
export interface StudySetup {
  shelves: string[];
  systems: string[];
  subjects: string[];
  /** cases in the session; 0 = all that match */
  size: number;
  unseenFirst: boolean;
  random: boolean;
  /** play the attending's follow-up (presentation) questions after each case */
  presentation: boolean;
}

export type FilterGroup = 'shelves' | 'systems' | 'subjects';

const config = studyJson as {
  systems: StudyChoice[];
  subjects: StudySubject[];
  sizes: number[];
  defaults: Omit<StudySetup, 'shelves' | 'systems' | 'subjects'>;
};
const caseSystems = (caseSystemsJson as { cases: Record<string, string[]> }).cases;

export const studySizes = config.sizes;

/** Shelves = the floors with a case pool, in elevator order (top to bottom), then the random encounters. */
export const studyShelves: StudyChoice[] = [
  ...elevatorFloors.filter(isWard).map((f) => ({ id: f.rotation, name: f.name })),
  { id: 'events', name: eventText.studyShelf },
];

export function defaultSetup(): StudySetup {
  return { shelves: [], systems: [], subjects: [], ...config.defaults };
}

/** Every case's organ systems (content/study/case-systems.json); [] if the case isn't listed yet. */
export function systemsOf(caseId: string): string[] {
  return caseSystems[caseId] ?? [];
}

/** True if the case has enough questions of the subject's kinds (case + presentation questions). */
function hasSubject(c: CaseFile, s: StudySubject): boolean {
  const all = [...c.questions, ...questionsFor(c, 'present')];
  return all.filter((q) => s.kinds.includes(q.kind)).length >= s.minQuestions;
}

const subjectById = new Map(config.subjects.map((s) => [s.id, s]));

function matches(c: CaseFile, group: FilterGroup, picked: string[]): boolean {
  if (!picked.length) return true;
  if (group === 'shelves') return picked.includes(c.rotation);
  if (group === 'systems') return systemsOf(c.id).some((s) => picked.includes(s));
  return picked.some((id) => {
    const s = subjectById.get(id);
    return !!s && hasSubject(c, s);
  });
}

const GROUPS: FilterGroup[] = ['shelves', 'systems', 'subjects'];
const shelfOrder = new Map(studyShelves.map((s, i) => [s.id, i]));
/** Every playable case, by shelf (elevator order) then title. */
const allCases = Object.values(cases)
  .filter((c) => shelfOrder.has(c.rotation))
  .sort((a, b) => shelfOrder.get(a.rotation)! - shelfOrder.get(b.rotation)! || a.title.localeCompare(b.title));

/**
 * Case ids matching the setup: a case must match every group (shelf AND system AND subject); within a
 * group any picked choice will do (Cardiovascular OR Respiratory). `override` swaps one group's picks
 * (the menu uses it to count what one more button would give).
 */
export function matchingCases(setup: Pick<StudySetup, FilterGroup>, override?: { group: FilterGroup; picked: string[] }): string[] {
  return allCases
    // random encounters stay a surprise: they can be studied once the student has met them
    .filter((c) => c.rotation !== 'events' || progress.history.hasSeen(c.id))
    .filter((c) => GROUPS.every((g) => matches(c, g, override?.group === g ? override.picked : setup[g])))
    .map((c) => c.id);
}

/** Choices for one group that at least one case has (systems no case uses yet are left out). */
export function choicesFor(group: FilterGroup): StudyChoice[] {
  if (group === 'shelves') return studyShelves.filter((s) => s.id !== 'events' || matchingCases({ shelves: ['events'], systems: [], subjects: [] }).length > 0);
  const list = group === 'systems' ? config.systems : config.subjects;
  return list.filter((ch) => matchingCases({ shelves: [], systems: [], subjects: [] }, { group, picked: [ch.id] }).length > 0);
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** The cases for a session, in playing order: unseen first (if asked), random or in shelf order, cut to size. */
export function pickStudyCases(setup: StudySetup, history: CaseHistory, rng: () => number = Math.random): string[] {
  const ids = matchingCases(setup);
  const order = (list: string[]) => (setup.random ? shuffle(list, rng) : list);
  const sorted = setup.unseenFirst
    ? [...order(ids.filter((id) => !history.hasSeen(id))), ...order(ids.filter((id) => history.hasSeen(id)))]
    : order(ids);
  return setup.size > 0 ? sorted.slice(0, setup.size) : sorted;
}

/** "Cardiovascular, Respiratory · Pharmacology" (or "All cases"). */
export function describeSetup(setup: StudySetup): string {
  const names = (group: FilterGroup) => {
    const byId = new Map<string, string>(choicesFor(group).map((c) => [c.id, c.name]));
    return setup[group].map((id) => byId.get(id) ?? id).join(', ');
  };
  const parts = GROUPS.map(names).filter(Boolean);
  return parts.length ? parts.join(' · ') : studyText.session.titleAll;
}

/** The attending of the floor a case comes from (asks the case's follow-up questions). */
function attendingFor(c: CaseFile): AttendingInfo | undefined {
  const event = eventForCase(c.id);
  if (event) return handoffFor(event);
  const f = Object.values(floors).find((fl) => isWard(fl) && fl.rotation === c.rotation);
  return f?.attending;
}

/**
 * Plays a study session: the cases open one after another on the encounter screen. After each case the
 * student goes on (to the attending's follow-up questions, or the next case) or ends the session; leaving
 * a case early pauses it (back to it / skip it / end). Ends with the session summary.
 * Study sessions are kept in progress.study, not in any floor's shift results; their cases count as seen.
 */
export async function runStudySession(scene: Phaser.Scene, dialogue: DialogueBox, setup: StudySetup): Promise<void> {
  const t = studyText.session;
  const sp = progress.study;
  sp.setup = setup;
  const ids = pickStudyCases(setup, progress.history);
  if (!ids.length) {
    await dialogue.show(t.noCases.map((text) => ({ text })));
    return;
  }
  sp.sessionsStarted++;
  const n = sp.sessionsStarted;
  const total = ids.length;
  const info: ShiftInfo = {
    id: `study-${n}`,
    floorId: 'study',
    title: fill(t.title, { n, filters: describeSetup(setup) }),
    patients: ids.map((caseId, i) => patientFromCase(`study-${n}-case-${i + 1}`, caseId, i + 1, fill(t.caseLabel, { n: i + 1, total }))),
  };
  const session = new ShiftState(info);
  sp.last = session;

  let first = true;
  let ended = false;
  for (let i = 0; i < info.patients.length && !ended; i++) {
    const patient = info.patients[i];
    const c = cases[patient.caseId!];
    const state = session.encounterFor(patient)!;
    const attending = attendingFor(c);
    const withPresent = setup.presentation && !!attending && questionsFor(c, 'present').length > 0;
    const last = i === info.patients.length - 1;
    progress.history.markSeen(c.id);
    session.markSeen(patient.id);

    for (;;) {
      const caseDone = session.caseFinished(patient);
      if (caseDone && (!withPresent || session.presented(patient))) break;
      const track: Track = caseDone ? 'present' : 'case';
      const values = { name: patient.name, attending: attending?.shortName ?? '' };
      const presentNext = track === 'case' && withPresent;
      const finish: EncounterFinish = {
        nextLine: fill(presentNext ? t.doneNextPresent : last ? t.doneNextLast : t.doneNextCase, values),
        actions: presentNext
          ? [{ id: 'go', label: fill(t.toPresent, values) }, { id: 'end', label: t.endSession }]
          : last
            ? [{ id: 'end', label: t.finishSession }]
            : [{ id: 'go', label: t.nextCase }, { id: 'end', label: t.endSession }],
        keyHint: t.doneKeyHint,
      };
      await runOverScene(scene, 'Encounter', {
        patient,
        caseFile: c,
        state,
        track,
        attending: attending ?? { id: 'study', name: '', shortName: '', appearance: {}, dialogue: '' },
        transition: first ? 'battle' : 'fade',
        finish,
      });
      first = false;
      if (finish.picked === 'end') {
        ended = true;
        break;
      }
      // "go": back to the top, which opens the follow-up questions or moves on once the case is done
      if (finish.picked) continue;
      // left the screen before the end: pause
      const pick = await dialogue.choose(
        t.paused.map((text) => ({ text: fill(text, { label: patient.place }) })),
        [t.resume, t.skip, t.end],
        0,
      );
      if (pick === 1) break;
      if (pick === 2) {
        ended = true;
        break;
      }
    }
  }

  const complete = session.casePatients.every((p) => {
    const c = cases[p.caseId!];
    const wanted = setup.presentation && !!attendingFor(c) && questionsFor(c, 'present').length > 0;
    return session.caseFinished(p) && (!wanted || session.presented(p));
  });
  const result = session.finish(!complete);
  sp.results.push(result);
  if (!result.patients.length) {
    await dialogue.show(t.endedNone.map((text) => ({ text })));
    return;
  }
  const data: Omit<SummarySceneData, 'onClose'> = { shift: info, result, text: studyText.summary };
  await runOverScene(scene, 'Summary', data);
}
