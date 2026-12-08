// Shapes of the audio files in content/audio/ and the note-string reader.
// No imports, so `scripts/check-audio.ts` (plain Node) can use it as well as the game.

export type Wave = 'sine' | 'triangle' | 'square' | 'sawtooth' | 'noise';
export const WAVES: Wave[] = ['sine', 'triangle', 'square', 'sawtooth', 'noise'];

export interface FilterSpec {
  type: BiquadFilterType;
  frequency: number;
  toFrequency?: number;
  /** seconds the slide to toFrequency takes (instruments; sound effects slide over the layer's dur) */
  time?: number;
  q?: number;
}

export interface OscSpec {
  wave: Wave;
  ratio?: number;
  detune?: number;
  volume?: number;
}

/** content/audio/instruments.json */
export interface Instrument {
  oscillators: OscSpec[];
  attack: number;
  decay: number;
  sustain: number;
  release: number;
  filter?: FilterSpec;
  pitchDrop?: number;
  pitchDropTime?: number;
  vibrato?: { rate: number; depth: number };
  reverb?: number;
  volume: number;
}

export interface Part {
  name: string;
  instrument: string;
  volume?: number;
  notes: string;
}

export interface Track {
  bpm: number;
  beatsPerBar: number;
  bars: number;
  loop: boolean;
  volume?: number;
  chords?: Record<string, string>;
  parts: Part[];
}

export interface FloorVariant {
  track?: string;
  transpose?: number;
  bpm?: number;
  instruments?: Record<string, string>;
  mute?: string[];
}

/** content/audio/music.json */
export interface MusicFile {
  volume: number;
  fadeSeconds: number;
  scenes: Record<string, string>;
  floors: Record<string, FloorVariant>;
  tracks: Record<string, Track>;
}

export interface SfxLayer {
  sound?: string;
  wave?: Wave;
  note?: string;
  freq?: number;
  toNote?: string;
  toFreq?: number;
  notes?: string[];
  step?: number;
  ratio?: number;
  at?: number;
  dur?: number;
  attack?: number;
  release?: number;
  volume?: number;
  filter?: FilterSpec;
}

export interface SfxDef {
  volume?: number;
  randomPitch?: number;
  minGap?: number;
  speakerPitchRange?: number;
  layers: SfxLayer[];
}

/** content/audio/sfx.json */
export interface SfxFile {
  volume: number;
  gradeSounds: Record<string, string>;
  sounds: Record<string, SfxDef>;
}

/** Strips "_help" / "_about" notes (keys starting with "_") from a JSON object's top level. */
export function entries<T>(obj: Record<string, unknown>): [string, T][] {
  return Object.entries(obj).filter(([k]) => !k.startsWith('_')) as [string, T][];
}

const NOTE_RE = /^([A-Ga-g])([#b]?)(-?\d)$/;
const SEMIS: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

/** "C4" -> MIDI note number (60), or undefined if it isn't a note. */
export function noteToMidi(note: string): number | undefined {
  const m = NOTE_RE.exec(note.trim());
  if (!m) return undefined;
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return (Number(m[3]) + 1) * 12 + SEMIS[m[1].toLowerCase()] + acc;
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** One note (or chord, or rest) of a part: when it starts and how long it lasts, in beats. */
export interface NoteEvent {
  beat: number;
  beats: number;
  /** MIDI numbers; empty for a rest */
  midis: number[];
}

/** Expands "[ ... ]x3" groups (innermost first). */
function expandRepeats(text: string): string {
  const re = /\[([^[\]]*)\]\s*x\s*(\d+)/;
  let out = text;
  for (let guard = 0; guard < 100 && re.test(out); guard++) {
    out = out.replace(re, (_w, inner: string, n: string) => ` ${Array(Number(n)).fill(inner).join(' ')} `);
  }
  return out;
}

/**
 * Reads a part's note string ("C4:1 r:0.5 C4+E4+G4:2 Am7:4 [A3:0.5 E4:0.5]x4 | ...").
 * Problems are returned as messages instead of thrown, so a typo can't stop the game.
 */
export function parseNotes(text: string, chords: Record<string, string> = {}): { events: NoteEvent[]; beats: number; errors: string[] } {
  const events: NoteEvent[] = [];
  const errors: string[] = [];
  let beat = 0;
  const expanded = expandRepeats(text);
  if (/[[\]]/.test(expanded)) errors.push('unmatched [ or ] (repeats are written [ ... ]x2)');
  const tokens = expanded.split(/\s+/).filter((t) => t && t !== '|');
  for (const tok of tokens) {
    const colon = tok.lastIndexOf(':');
    if (colon <= 0) {
      errors.push(`"${tok}" needs a length, like ${tok}:1`);
      continue;
    }
    const name = tok.slice(0, colon);
    const beats = Number(tok.slice(colon + 1));
    if (!Number.isFinite(beats) || beats <= 0) {
      errors.push(`"${tok}": the length after ':' must be a positive number of beats`);
      continue;
    }
    const midis: number[] = [];
    if (name.toLowerCase() !== 'r') {
      const notes = name in chords ? chords[name].split('+') : name.split('+');
      for (const n of notes) {
        const m = noteToMidi(n);
        if (m === undefined) errors.push(`"${n}" in "${tok}" is not a note (like C4, F#3, Bb2) or a chord name of this track`);
        else midis.push(m);
      }
    }
    events.push({ beat, beats, midis });
    beat += beats;
  }
  return { events, beats: beat, errors };
}

/** Sound names the game itself plays (src/systems/Audio.ts and the hooks); sfx.json must have them all. */
export const SOUNDS_USED_BY_GAME = [
  'footstep', 'blip', 'dialogue-next', 'menu-move', 'menu-select',
  'elevator-call', 'elevator-depart', 'elevator-arrive', 'door', 'encounter-start', 'present',
  'correct', 'wrong', 'ces-up', 'ces-down',
];
