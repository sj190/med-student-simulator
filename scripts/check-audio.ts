// `npm run audio`: checks the music and sound files in content/audio/ (runs before every build).
// Errors (a note that isn't a note, a missing instrument or sound...) fail the build; warnings are advice.
// Runs on Node 23.6+ directly (Node strips the TypeScript types itself).

import fs from 'node:fs';
import path from 'node:path';
import {
  entries,
  noteToMidi,
  parseNotes,
  SOUNDS_USED_BY_GAME,
  WAVES,
  type Instrument,
  type MusicFile,
  type SfxFile,
  type SfxLayer,
} from '../src/systems/audioData.ts';

const root = path.join(import.meta.dirname, '..');
const readJson = (p: string) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));

const errors: string[] = [];
const warnings: string[] = [];

const instruments = Object.fromEntries(entries<Instrument>(readJson('content/audio/instruments.json')));
const music = readJson('content/audio/music.json') as MusicFile;
const sfx = readJson('content/audio/sfx.json') as SfxFile;
const scoring = readJson('content/scoring.json') as { grades: { name: string }[] };
const floorIds = fs
  .readdirSync(path.join(root, 'content/floors'))
  .filter((f) => f.endsWith('.json') && f !== 'elevator.json')
  .map((f) => readJson(`content/floors/${f}`).id as string);

// instruments
for (const [name, inst] of Object.entries(instruments)) {
  const where = `instruments.json "${name}"`;
  if (!Array.isArray(inst.oscillators) || !inst.oscillators.length) errors.push(`${where}: needs at least one oscillator`);
  for (const o of inst.oscillators ?? []) if (!WAVES.includes(o.wave)) errors.push(`${where}: wave "${o.wave}" (use ${WAVES.join(', ')})`);
  for (const k of ['attack', 'decay', 'sustain', 'release', 'volume'] as const) {
    if (typeof inst[k] !== 'number' || inst[k] < 0) errors.push(`${where}: "${k}" must be a number of 0 or more`);
  }
  if (inst.sustain > 1) errors.push(`${where}: sustain is a level from 0 to 1`);
}

// music
for (const [scene, track] of Object.entries(music.scenes)) {
  if (!music.tracks[track]) errors.push(`music.json scenes.${scene}: track "${track}" not found in tracks`);
}
for (const [id, track] of entries<MusicFile['tracks'][string]>(music.tracks as Record<string, unknown>)) {
  const where = `music.json track "${id}"`;
  if (!(track.bpm > 0) || !(track.bars > 0) || !(track.beatsPerBar > 0)) errors.push(`${where}: bpm, bars and beatsPerBar must be above 0`);
  const loopBeats = track.bars * track.beatsPerBar;
  for (const part of track.parts) {
    const pw = `${where}, part "${part.name}"`;
    if (!instruments[part.instrument]) errors.push(`${pw}: instrument "${part.instrument}" not in instruments.json`);
    const parsed = parseNotes(part.notes, track.chords);
    for (const e of parsed.errors) errors.push(`${pw}: ${e}`);
    if (parsed.beats > loopBeats + 1e-6) warnings.push(`${pw}: ${parsed.beats} beats, longer than the loop (${loopBeats}); the end is cut off`);
    else if (parsed.beats > 0 && Math.abs(loopBeats / parsed.beats - Math.round(loopBeats / parsed.beats)) > 1e-6) {
      warnings.push(`${pw}: ${parsed.beats} beats doesn't fit evenly into the loop (${loopBeats} beats)`);
    }
  }
}
for (const [floor, v] of Object.entries(music.floors)) {
  const where = `music.json floors.${floor}`;
  if (!floorIds.includes(floor)) warnings.push(`${where}: no floor "${floor}" in content/floors/`);
  const trackId = v.track ?? music.scenes.Floor;
  const track = music.tracks[trackId];
  if (!track) {
    errors.push(`${where}: track "${trackId}" not found`);
    continue;
  }
  const partNames = track.parts.map((p) => p.name);
  for (const [part, inst] of Object.entries(v.instruments ?? {})) {
    if (!partNames.includes(part)) warnings.push(`${where}: track "${trackId}" has no part "${part}"`);
    if (!instruments[inst]) errors.push(`${where}: instrument "${inst}" not in instruments.json`);
  }
  for (const part of v.mute ?? []) if (!partNames.includes(part)) warnings.push(`${where}: mute: no part "${part}"`);
}

// sound effects
const sounds = sfx.sounds;
const checkLayer = (where: string, l: SfxLayer) => {
  if (l.sound !== undefined) {
    if (!sounds[l.sound]) errors.push(`${where}: sound "${l.sound}" not found`);
    return;
  }
  if (l.wave && !WAVES.includes(l.wave)) errors.push(`${where}: wave "${l.wave}" (use ${WAVES.join(', ')})`);
  for (const n of [l.note, l.toNote, ...(l.notes ?? [])]) {
    if (n !== undefined && noteToMidi(n) === undefined) errors.push(`${where}: "${n}" is not a note (like C5, F#4)`);
  }
  if (l.wave !== 'noise' && l.note === undefined && l.notes === undefined && l.freq === undefined) {
    warnings.push(`${where}: no note or freq given (plays A4)`);
  }
};
for (const [id, def] of Object.entries(sounds)) {
  if (!Array.isArray(def.layers) || !def.layers.length) errors.push(`sfx.json "${id}": needs at least one layer`);
  (def.layers ?? []).forEach((l, i) => checkLayer(`sfx.json "${id}" layer ${i + 1}`, l));
}
for (const id of SOUNDS_USED_BY_GAME) if (!sounds[id]) errors.push(`sfx.json: the game plays "${id}" but it isn't in the list`);
for (const [grade, id] of Object.entries(sfx.gradeSounds)) {
  if (!sounds[id]) errors.push(`sfx.json gradeSounds.${grade}: sound "${id}" not found`);
  if (!scoring.grades.some((g) => g.name === grade)) warnings.push(`sfx.json gradeSounds: no grade "${grade}" in content/scoring.json`);
}
for (const g of scoring.grades) if (!sfx.gradeSounds[g.name]) warnings.push(`sfx.json gradeSounds: grade "${g.name}" has no sound`);

for (const w of warnings) console.log(`  warn  ${w}`);
for (const e of errors) console.log(`  ERROR ${e}`);
console.log(`Audio check: ${errors.length} error(s), ${warnings.length} warning(s).`);
if (errors.length) process.exit(1);
