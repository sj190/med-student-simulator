// One place that loads the JSON in `content/` and gives it types.
// The designer edits the JSON; code reads it only through here.

import settingsJson from '../../content/settings.json';
import uiJson from '../../content/dialogue/ui.json';
import playerDefaultJson from '../../content/characters/player-default.json';
import creatorJson from '../../content/characters/creator.json';
import encounterTextJson from '../../content/dialogue/encounter.json';
import summaryTextJson from '../../content/dialogue/summary.json';
import elevatorTextJson from '../../content/dialogue/elevator.json';
import studyTextJson from '../../content/dialogue/study.json';
import elevatorJson from '../../content/floors/elevator.json';
import placeholderJson from '../../content/characters/placeholder-patients.json';
import { cases } from './catalogs';

export type Facing = 'down' | 'up' | 'left' | 'right';

import { COAT_STYLES, FACIAL_HAIR_STYLES, GLASSES_STYLES, HAIR_STYLES, HEADWEAR_STYLES, OUTFIT_STYLES } from './styles';
export { COAT_STYLES, FACIAL_HAIR_STYLES, GLASSES_STYLES, HAIR_STYLES, HEADWEAR_STYLES, OUTFIT_STYLES };

export type HairStyle = (typeof HAIR_STYLES)[number];
export type CoatStyle = (typeof COAT_STYLES)[number];
export type HeadwearStyle = (typeof HEADWEAR_STYLES)[number];
export type GlassesStyle = (typeof GLASSES_STYLES)[number];
export type FacialHairStyle = (typeof FACIAL_HAIR_STYLES)[number];
export type OutfitStyle = (typeof OUTFIT_STYLES)[number];

/** Layer-by-layer description of a character (made by the character creator, or written in content files). */
export interface Appearance {
  skin: string;
  hair: { style: HairStyle; color: string };
  /** Top colour (the whole outfit for scrubs and dresses). */
  shirt: string;
  /** Bottom colour: trousers, or the skirt. */
  pants: string;
  shoes: string;
  coat: CoatStyle;
  outfit: OutfitStyle;
  eyes: string;
  headwear: { style: HeadwearStyle; color: string };
  glasses: GlassesStyle;
  facialHair: FacialHairStyle;
  freckles: boolean;
  stethoscope: boolean;
  badge: boolean;
}

/** Patients only need to say what differs from a default patient. */
export interface PartialAppearance {
  skin?: string;
  hair?: { style?: string; color?: string };
  shirt?: string;
  pants?: string;
  shoes?: string;
  coat?: string;
  outfit?: string;
  eyes?: string;
  headwear?: { style?: string; color?: string };
  glasses?: string;
  facialHair?: string;
  freckles?: boolean;
  stethoscope?: boolean;
  badge?: boolean;
}

export interface PatientInfo {
  id: string;
  /** Bed number on the floor map (1-10). */
  bed: number;
  /** What the game calls the bed, e.g. "Room 4" or "Room 2B" (from the map). */
  place: string;
  /** Set when this patient is played from a case file (content/cases/...). Unset = "case coming soon". */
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

/**
 * One place in the game world (content/floors/<id>.json): a hospital floor, the lobby or the campus.
 * The map and this file are all it needs. A "ward" has an attending and a case pool (shifts happen
 * there); a public area (lobby, campus) has neither and shows `objective` instead.
 */
export interface FloorInfo {
  id: string;
  name: string;
  /** Floor number shown in the elevator (needed for floors the elevator stops at). */
  level?: number;
  /** Shown instead of the number, e.g. "L" for the lobby. */
  levelLabel?: string;
  /** Case pool: every case in content/cases/<rotation>/ (wards only). */
  rotation?: string;
  /** Map name: public/assets/maps/<map>.tmj */
  map: string;
  /** Colour used for this floor in the elevator and the arrival banner. */
  accent: string;
  description?: string;
  /** Wards only: the attending who runs shifts here. */
  attending?: AttendingInfo;
  /** Public areas: the line shown in the objective panel. */
  objective?: string;
  /** "study" = the Study Space: its study stations open the study-session menu (no attending, no shifts). */
  kind?: 'study';
}

/** A floor with an attending and a case pool: shifts happen here. */
export type WardFloor = FloorInfo & { attending: AttendingInfo; rotation: string };
export const isWard = (f: FloorInfo): f is WardFloor => !!f.attending && !!f.rotation;

/** "5", or the floor's label ("L"); "" for places off the elevator. */
export function levelText(f: FloorInfo): string {
  return f.levelLabel ?? (f.level === undefined ? '' : String(f.level));
}

/** Someone who works on or visits a floor (not a patient): content/dialogue/<floor>-world.json. */
export interface PersonInfo {
  name: string;
  /** What they look like (same fields as a patient's appearance). */
  look?: PartialAppearance;
  /** One line per talk, in turn. Lines in (parentheses) are narration. */
  lines: string[];
}

/** People and things to look at on one floor (content/dialogue/<floor>-world.json). */
export interface WorldText {
  people: Record<string, PersonInfo>;
  /** Signs, windows, boards...: what the game says when you look at them. "{floors}" = the floor list. */
  things: Record<string, string[]>;
}

/** One shift on a floor: built when the student checks in (see systems/casePool.ts). */
export interface ShiftInfo {
  id: string;
  floorId: string;
  /** Shown on the shift summary, e.g. "Internal Medicine, shift 1". */
  title: string;
  /** The floor's attending (study sessions have none: each case uses its own floor's attending). */
  attending?: AttendingInfo;
  /** One per bed, in bed order: patients with a case and "case coming soon" placeholders. */
  patients: PatientInfo[];
}

/** What an attending says (content/dialogue/<attending.dialogue>.json). Each entry is a list of lines. */
export interface AttendingDialogue {
  greeting: string[];
  shiftStart: string[];
  noCases: string[];
  newShiftAsk: string[];
  reminder: string[];
  presentAsk: string[];
  presentResume: string[];
  afterPresent: string[];
  allPresented: string[];
  summaryAgain: string[];
  endEarlyConfirm: string[];
  endEarlyNone: string[];
  endedEarly: string[];
  endedEarlyNone: string[];
}
const DIALOGUE_KEYS: (keyof AttendingDialogue)[] = [
  'greeting', 'shiftStart', 'noCases', 'newShiftAsk', 'reminder', 'presentAsk', 'presentResume', 'afterPresent',
  'allPresented', 'summaryAgain', 'endEarlyConfirm', 'endEarlyNone', 'endedEarly', 'endedEarlyNone',
];

export interface Settings {
  /** The floor (content/floors/<id>.json) the game starts on. */
  startFloor: string;
  cameraZoom: number;
  walkStepMs: number;
  turnDelayMs: number;
  textCharsPerSecond: number;
  /** "classic" = the original small, flat characters; "detailed" = the shaded characters from the art revamp. */
  characterStyle: 'classic' | 'detailed';
  /** Random encounters: steps walked in public areas before the first, between two, and once they repeat. */
  events: { on: boolean; firstSteps: [number, number]; steps: [number, number]; repeatSteps: [number, number] };
  /** Keyboard keys for the pause menu and the sound levels (several allowed, separated by spaces). */
  pause: { keys: string };
  audio: { keys: Record<string, string> };
  saves: {
    /** Websites allowed to show the game in a frame and keep its saves (exact origins). */
    parentOrigins: string[];
    autosaveSeconds: number;
    keepResults: number;
    maxSaveKB: number;
  };
  feedback: {
    /** The Google Form's pre-filled link (see docs/FEEDBACK.md); empty = no Feedback button. */
    formLink: string;
  };
}

export const settings: Settings = settingsJson as unknown as Settings;

// Every floor file in content/floors/ and dialogue file in content/dialogue/ is loaded automatically,
// so a new floor only needs its JSON + map, not new code. (elevator.json is the elevator's list.)
const floorModules = import.meta.glob<{ default: FloorInfo }>('../../content/floors/*.json', { eager: true });
export const floors: Record<string, FloorInfo> = {};
for (const [path, mod] of Object.entries(floorModules)) {
  if (path.endsWith('/elevator.json')) continue;
  floors[mod.default.id] = mod.default;
}
/** Floors shown in the elevator, top to bottom (content/floors/elevator.json). */
export const elevatorFloors: FloorInfo[] = elevatorJson.floors.flatMap((id) => {
  if (!floors[id]) console.warn(`content/floors/elevator.json: floor "${id}" not found`);
  return floors[id] ? [floors[id]] : [];
});

const dialogueModules = import.meta.glob<{ default: unknown }>('../../content/dialogue/*.json', { eager: true });
const dialogues: Record<string, unknown> = {};
for (const [path, mod] of Object.entries(dialogueModules)) {
  dialogues[path.split('/').pop()!.replace(/.json$/, '')] = mod.default;
}

/** The attending's lines for a floor (missing entries become empty lists, so a typo can't crash the game). */
export function attendingDialogue(f: WardFloor): AttendingDialogue {
  const d = (dialogues[f.attending.dialogue] ?? {}) as Partial<AttendingDialogue>;
  if (!dialogues[f.attending.dialogue]) console.warn(`Floor ${f.id}: dialogue "${f.attending.dialogue}" not found in content/dialogue/`);
  return Object.fromEntries(DIALOGUE_KEYS.map((k) => [k, d[k] ?? []])) as unknown as AttendingDialogue;
}

/** The people and things on a floor (empty if the floor has no world file). */
export function worldText(floorId: string): WorldText {
  const d = (dialogues[`${floorId}-world`] ?? {}) as Partial<WorldText>;
  return { people: d.people ?? {}, things: d.things ?? {} };
}

/** A patient played from a case file, in a given bed. */
export function patientFromCase(id: string, caseId: string, bed: number, place: string): PatientInfo {
  const c = cases[caseId];
  const from = c.patient;
  return {
    id, bed, place, caseId,
    name: from.name, age: from.age, sex: from.sex, appearance: from.appearance,
    greeting: from.greeting, afterEncounter: from.afterEncounter,
  };
}

interface PlaceholderJson {
  greeting: string;
  patients: { name: string; age: number; sex: string; appearance?: PartialAppearance }[];
}
const placeholders = placeholderJson as PlaceholderJson;
export const placeholderCount = placeholders.patients.length;

/** A "case coming soon" patient (number n of content/characters/placeholder-patients.json). */
export function placeholderPatient(id: string, n: number, bed: number, place: string): PatientInfo {
  const p = placeholders.patients[n % placeholders.patients.length];
  return { id, bed, place, ...p, greeting: placeholders.greeting, afterEncounter: placeholders.greeting };
}

export const ui = uiJson;
export const encounterText = encounterTextJson;
export const summaryText = summaryTextJson;
export const elevatorText = elevatorTextJson;
export const studyText = studyTextJson;

/** "1 patient", "3 patients" */
export function countText(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** "Room 2", "Room 2 and Room 5", "Room 1, Room 2 and Room 5" */
export function listText(items: string[], and: string): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1]}`;
}


const DEFAULT_APPEARANCE: Appearance = {
  skin: '#e0ac69',
  hair: { style: 'short', color: '#4a2f1d' },
  shirt: '#4a7fb0',
  pants: '#2d3e50',
  shoes: '#1f1f1f',
  coat: 'none',
  outfit: 'tee',
  eyes: '#4a3020',
  headwear: { style: 'none', color: '#2f5f8a' },
  glasses: 'none',
  facialHair: 'none',
  freckles: false,
  stethoscope: false,
  badge: false,
};

/** Returns `value` if it is one of `allowed`, otherwise `fallback`. */
function oneOf<T extends string>(allowed: readonly T[], value: unknown, fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

/** Fills gaps with defaults and quietly fixes unknown style names (so a typo in JSON can't crash the game). */
export function toAppearance(p: PartialAppearance | undefined, base: Appearance = DEFAULT_APPEARANCE): Appearance {
  return {
    skin: p?.skin ?? base.skin,
    hair: {
      style: oneOf(HAIR_STYLES, p?.hair?.style, base.hair.style),
      color: p?.hair?.color ?? base.hair.color,
    },
    shirt: p?.shirt ?? base.shirt,
    pants: p?.pants ?? base.pants,
    shoes: p?.shoes ?? base.shoes,
    coat: oneOf(COAT_STYLES, p?.coat, base.coat),
    outfit: oneOf(OUTFIT_STYLES, p?.outfit, base.outfit),
    eyes: p?.eyes ?? base.eyes,
    headwear: {
      style: oneOf(HEADWEAR_STYLES, p?.headwear?.style, base.headwear.style),
      color: p?.headwear?.color ?? base.headwear.color,
    },
    glasses: oneOf(GLASSES_STYLES, p?.glasses, base.glasses),
    facialHair: oneOf(FACIAL_HAIR_STYLES, p?.facialHair, base.facialHair),
    freckles: p?.freckles ?? base.freckles,
    stethoscope: p?.stethoscope ?? base.stethoscope,
    badge: p?.badge ?? base.badge,
  };
}

export const playerAppearance: Appearance = toAppearance(playerDefaultJson as PartialAppearance);

/** A color choice in the character creator. */
export interface ColorChoice {
  name: string;
  color: string;
}
/** The character creator's choices (content/characters/creator.json); styles the art can't draw are dropped. */
/** A named style in the character creator. */
export interface StyleChoice<T extends string> {
  id: T;
  name: string;
}
/** Keeps the styles the art can draw (a typo in creator.json drops that choice instead of crashing). */
function styles<T extends string>(list: { id: string; name: string }[], allowed: readonly T[]): StyleChoice<T>[] {
  return list.filter((s) => allowed.includes(s.id as T)) as StyleChoice<T>[];
}
export const creatorChoices = {
  skin: creatorJson.skin as ColorChoice[],
  eyeColors: creatorJson.eyeColors as ColorChoice[],
  hairStyles: styles(creatorJson.hairStyles, HAIR_STYLES),
  hairColors: creatorJson.hairColors as ColorChoice[],
  headwear: styles(creatorJson.headwear, HEADWEAR_STYLES),
  headwearColors: creatorJson.headwearColors as ColorChoice[],
  facialHair: styles(creatorJson.facialHair, FACIAL_HAIR_STYLES),
  glasses: styles(creatorJson.glasses, GLASSES_STYLES),
  outfits: styles(creatorJson.outfits, OUTFIT_STYLES),
  shirts: creatorJson.shirts as ColorChoice[],
  pants: creatorJson.pants as ColorChoice[],
  shoes: creatorJson.shoes as ColorChoice[],
  coats: styles(creatorJson.coats, COAT_STYLES),
};

/** Replaces {key} placeholders in a line of dialogue. */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));
}
