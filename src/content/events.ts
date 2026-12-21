// Random encounters: emergencies and curbside consults outside the wards. One JSON file per encounter in
// content/events/ (docs/EVENTS.md); the medicine is a normal case file in content/cases/events/.

import eventsTextJson from '../../content/dialogue/events.json';
import { floors, isWard, type AttendingInfo, type Facing, type PartialAppearance } from './index';

/** How someone is drawn on the map. */
export type Pose = 'stand' | 'sit' | 'lie';

export interface EventCast {
  id: string;
  name: string;
  look?: PartialAppearance;
  /** tiles from the spot's top-left corner (or from the person, if the encounter happens to someone) */
  dx: number;
  dy: number;
  facing?: Facing;
  pose?: Pose;
}

export interface EventProp {
  /** a drawing in src/art/eventProps.ts */
  art: string;
  dx: number;
  dy: number;
}

export interface EventInfo {
  id: string;
  title: string;
  /** emergency = someone gets sick or hurt; consult = a student walks up and asks for an opinion */
  kind: 'emergency' | 'consult';
  caseId: string;
  /** public areas where it can happen */
  floors: string[];
  /** where it is, on the encounter screen */
  place: string;
  /** emergency: event spot in the map... */
  spot?: string;
  /** ...or the person (content/dialogue/<floor>-world.json) it happens to */
  person?: string;
  /** consult: event spot the student comes from, per floor */
  spots?: Record<string, string>;
  /** emergency: how the patient is drawn on the map (their look comes from the case) */
  patient?: { dx?: number; dy?: number; facing?: Facing; pose?: Pose };
  /** consult: the student who asks */
  asker?: { id: string; name: string; look?: PartialAppearance };
  cast?: EventCast[];
  props?: EventProp[];
  alert: string[];
  objective: string;
  intro: string[];
  decline: string[];
  after: string[];
  /** who asks the follow-up questions: a ward's id (its attending), or someone described here */
  handoff: string | { name: string; shortName: string; appearance?: PartialAppearance };
}

const modules = import.meta.glob<{ default: EventInfo }>('../../content/events/*.json', { eager: true });
export const events: EventInfo[] = Object.values(modules)
  .map((m) => m.default)
  .sort((a, b) => a.id.localeCompare(b.id));

export const eventText = eventsTextJson;

export const eventById = (id: string): EventInfo | undefined => events.find((e) => e.id === id);

/** Whoever asks the follow-up questions of a random encounter. */
export function handoffFor(e: EventInfo): AttendingInfo {
  if (typeof e.handoff === 'string') {
    const f = floors[e.handoff];
    if (f && isWard(f)) return f.attending;
    throw new Error(`event "${e.id}": handoff "${e.handoff}" is not a ward`);
  }
  const { name, shortName, appearance } = e.handoff;
  return { id: `${e.id}-handoff`, name, shortName, appearance: appearance ?? {}, dialogue: '' };
}

/** The encounter a case belongs to (cases in content/cases/events/). */
export const eventForCase = (caseId: string): EventInfo | undefined => events.find((e) => e.caseId === caseId);
