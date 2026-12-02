// One place that loads the JSON in `content/` and gives it types.
// The designer edits the JSON; code reads it only through here.

import settingsJson from '../../content/settings.json';
import shiftJson from '../../content/shifts/im-shift-1.json';
import attendingDialogueJson from '../../content/dialogue/im-attending.json';
import uiJson from '../../content/dialogue/ui.json';
import playerDefaultJson from '../../content/characters/player-default.json';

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
  name: string;
  age: number;
  sex: string;
  appearance?: PartialAppearance;
  greeting: string;
  afterEncounter: string;
}

export interface ShiftInfo {
  id: string;
  floor: string;
  attending: { id: string; name: string; shortName: string; appearance: PartialAppearance };
  patients: PatientInfo[];
}

export interface Settings {
  cameraZoom: number;
  walkStepMs: number;
  turnDelayMs: number;
  textCharsPerSecond: number;
}

export const settings: Settings = settingsJson;
export const shift: ShiftInfo = shiftJson;
export const attendingDialogue: Record<'greeting' | 'reminder' | 'allSeen', string[]> = attendingDialogueJson;
export const ui = uiJson;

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
