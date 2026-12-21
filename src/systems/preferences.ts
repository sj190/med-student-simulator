// The player's own options (pause menu), remembered in this browser. Sound levels are kept by Audio.ts.

export type TextSpeed = 'normal' | 'fast' | 'instant';

export interface Preferences {
  /** How quickly dialogue is typed out. */
  textSpeed: TextSpeed;
  /** The white flashes when a patient case opens for the first time. */
  flashes: boolean;
}

export const TEXT_SPEEDS: TextSpeed[] = ['normal', 'fast', 'instant'];
const STORAGE_KEY = 'mss:options';

function load(): Preferences {
  let saved: Partial<Preferences> = {};
  try {
    saved = (JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<Preferences> | null) ?? {};
  } catch {
    // nothing saved, or not readable: the defaults
  }
  return {
    textSpeed: TEXT_SPEEDS.includes(saved.textSpeed as TextSpeed) ? (saved.textSpeed as TextSpeed) : 'normal',
    flashes: saved.flashes !== false,
  };
}

export const preferences: Preferences = load();

export function setPreferences(change: Partial<Preferences>): void {
  Object.assign(preferences, change);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // private browsing etc.: the options just aren't remembered
  }
}
