// One place that loads the JSON in `content/` and gives it types.
// The designer edits the JSON; code reads it only through here.

import settingsJson from '../../content/settings.json';
import uiJson from '../../content/dialogue/ui.json';
import playerDefaultJson from '../../content/characters/player-default.json';
import encounterTextJson from '../../content/dialogue/encounter.json';
import summaryTextJson from '../../content/dialogue/summary.json';
import { cases } from './catalogs';

export type Facing = 'down' | 'up' | 'left' | 'right';

export type HairStyle = 'short' | 'long' | 'bun' | 'buzz';
export type CoatStyle = 'short' | 'long' | 'none';

/** Layer-by-layer description of a character. M5's character creator will produce one of these. */
export interface Appearance {
  skin: string;
  hair: { style: HairStyle; color: string };
  shirt: string;
  pants: string;
  shoes: string;
  coat: CoatStyle;
}

/** Patients only need to say what differs from a default patient. */
export interface PartialAppearance {
  skin?: string;
  hair?: { style?: string; color?: string };
  shirt?: string;
  pants?: string;
  shoes?: string;
  coat?: string;
}

export interface PatientInfo {
  id: string;
  room: number;
  /** Set when this patient is played from a case file (content/cases/...). */
  caseId?: string;
  name: string;
  age: number;
  sex: string;
  appearance?: PartialAppearance;
  greeting: string;
  afterEncounter: string;
}

export interface AttendingInfo {
  /** matches the npc spawn's npcId in the floor map */
  id: string;
  name: string;
  shortName: string;
  appearance: PartialAppearance;
  /** dialogue file in content/dialogue/ (without .json) */
  dialogue: string;
}

export interface ShiftInfo {
  id: string;
  /** Shown on the shift summary, e.g. "Internal Medicine, shift 1". */
  title: string;
  /** Map name: public/assets/maps/<floor>.tmj */
  floor: string;
  attending: AttendingInfo;
  patients: PatientInfo[];
}

/** What an attending says (content/dialogue/<attending.dialogue>.json). Each entry is a list of lines. */
export interface AttendingDialogue {
  greeting: string[];
  reminder: string[];
  presentAsk: string[];
  presentResume: string[];
  afterPresent: string[];
  allPresented: string[];
  summaryAgain: string[];
}

export interface Settings {
  /** The shift (content/shifts/<id>.json) the game starts on. */
  startShift: string;
  cameraZoom: number;
  walkStepMs: number;
  turnDelayMs: number;
  textCharsPerSecond: number;
}

export const settings: Settings = settingsJson;
/** A shift entry is either a full patient, or just {id, room, caseId} with the rest taken from the case. */
type ShiftPatientJson = Partial<PatientInfo> & { id: string; room: number; caseId?: string };

function toPatient(p: ShiftPatientJson): PatientInfo {
  const c = p.caseId ? cases[p.caseId] : undefined;
  if (p.caseId && !c) console.warn(`Shift patient ${p.id}: case "${p.caseId}" not found in content/cases/`);
  const from = c?.patient;
  return {
    id: p.id,
    room: p.room,
    caseId: c ? c.id : undefined,
    name: p.name ?? from?.name ?? 'Patient',
    age: p.age ?? from?.age ?? 0,
    sex: p.sex ?? from?.sex ?? '',
    appearance: p.appearance ?? from?.appearance,
    greeting: p.greeting ?? from?.greeting ?? '',
    afterEncounter: p.afterEncounter ?? from?.afterEncounter ?? '',
  };
}

type ShiftJson = Omit<ShiftInfo, 'patients'> & { patients: ShiftPatientJson[] };

// Every shift file in content/shifts/ and dialogue file in content/dialogue/ is loaded automatically,
// so a new floor only needs its JSON (shift -> attending + patients), not new code.
const shiftModules = import.meta.glob<{ default: ShiftJson }>('../../content/shifts/*.json', { eager: true });
export const shifts: Record<string, ShiftInfo> = {};
for (const mod of Object.values(shiftModules)) {
  const s = mod.default;
  shifts[s.id] = { ...s, patients: s.patients.map(toPatient) };
}

const dialogueModules = import.meta.glob<{ default: unknown }>('../../content/dialogue/*.json', { eager: true });
const dialogues: Record<string, unknown> = {};
for (const [path, mod] of Object.entries(dialogueModules)) {
  dialogues[path.split('/').pop()!.replace(/\.json$/, '')] = mod.default;
}

/** The attending's lines for a shift (missing entries become empty lists, so a typo can't crash the game). */
export function attendingDialogue(s: ShiftInfo): AttendingDialogue {
  const d = (dialogues[s.attending.dialogue] ?? {}) as Partial<AttendingDialogue>;
  if (!dialogues[s.attending.dialogue]) console.warn(`Shift ${s.id}: dialogue "${s.attending.dialogue}" not found in content/dialogue/`);
  const keys: (keyof AttendingDialogue)[] = ['greeting', 'reminder', 'presentAsk', 'presentResume', 'afterPresent', 'allPresented', 'summaryAgain'];
  return Object.fromEntries(keys.map((k) => [k, d[k] ?? []])) as unknown as AttendingDialogue;
}

export const ui = uiJson;
export const encounterText = encounterTextJson;
export const summaryText = summaryTextJson;

const HAIR_STYLES: HairStyle[] = ['short', 'long', 'bun', 'buzz'];
const COAT_STYLES: CoatStyle[] = ['short', 'long', 'none'];

const DEFAULT_APPEARANCE: Appearance = {
  skin: '#e0ac69',
  hair: { style: 'short', color: '#4a2f1d' },
  shirt: '#4a7fb0',
  pants: '#2d3e50',
  shoes: '#1f1f1f',
  coat: 'none',
};

/** Fills gaps with defaults and quietly fixes unknown style names (so a typo in JSON can't crash the game). */
export function toAppearance(p: PartialAppearance | undefined, base: Appearance = DEFAULT_APPEARANCE): Appearance {
  const style = p?.hair?.style as HairStyle | undefined;
  const coat = p?.coat as CoatStyle | undefined;
  return {
    skin: p?.skin ?? base.skin,
    hair: {
      style: style && HAIR_STYLES.includes(style) ? style : base.hair.style,
      color: p?.hair?.color ?? base.hair.color,
    },
    shirt: p?.shirt ?? base.shirt,
    pants: p?.pants ?? base.pants,
    shoes: p?.shoes ?? base.shoes,
    coat: coat && COAT_STYLES.includes(coat) ? coat : base.coat,
  };
}

export const playerAppearance: Appearance = toAppearance(playerDefaultJson as PartialAppearance);

/** Replaces {key} placeholders in a line of dialogue. */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));
}
