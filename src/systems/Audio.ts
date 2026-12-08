// Music and sound effects, all synthesized in the browser with Web Audio (no sound files).
// The notes, instruments and sounds are data: content/audio/*.json (see docs/AUDIO.md).
//
// How it hooks into the game, without the scenes needing to know about it:
// - Music follows the scenes: content/audio/music.json "scenes" says which track plays on which screen;
//   when an overlay screen (encounter, summary) closes, the music of the screen underneath comes back.
// - Scene-specific sounds (elevator, entering a room, the encounter transition, presenting, the grade)
//   are played when those scenes start or stop (see onSceneStart / onSceneStop).
// - Buttons on the web-page screens (elevator, encounter, summary) get move/select sounds automatically.
// - A few spots call `sfx()` directly: footsteps, dialogue text, answers.
// Browsers only allow sound after the first click or key press; Phaser unlocks the audio then.

import * as Phaser from 'phaser';
import musicJson from '../../content/audio/music.json';
import sfxJson from '../../content/audio/sfx.json';
import instrumentsJson from '../../content/audio/instruments.json';
import settingsJson from '../../content/settings.json';
import {
  entries,
  midiToFreq,
  noteToMidi,
  parseNotes,
  type FilterSpec,
  type FloorVariant,
  type Instrument,
  type MusicFile,
  type OscSpec,
  type SfxDef,
  type SfxFile,
  type Track,
} from './audioData';
import { EncounterState } from './EncounterState';

const music = musicJson as unknown as MusicFile;
const sfxFile = sfxJson as unknown as SfxFile;
const instruments = Object.fromEntries(entries<Instrument>(instrumentsJson as Record<string, unknown>));
const sounds = sfxFile.sounds;

export interface AudioLevels {
  /** 0-1 */
  music: number;
  /** 0-1 */
  sfx: number;
  muted: boolean;
}

interface AudioSettings {
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  step: number;
  keys: { mute: string; musicDown: string; musicUp: string; sfxDown: string; sfxUp: string };
}

const defaults: AudioSettings = {
  musicVolume: 0.5,
  sfxVolume: 0.8,
  muted: false,
  step: 0.1,
  keys: { mute: 'm', musicDown: '-', musicUp: '= +', sfxDown: '[', sfxUp: ']' },
  ...((settingsJson as { audio?: Partial<AudioSettings> }).audio ?? {}),
};

const STORAGE_KEY = 'medStudentSim.audio';
const LOOKAHEAD = 0.6; // seconds of music scheduled ahead
const TICK_MS = 100;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const warned = new Set<string>();
function warnOnce(msg: string): void {
  if (warned.has(msg)) return;
  warned.add(msg);
  console.warn(`[audio] ${msg}`);
}

// ------------------------------------------------------------------------------------------------
// One synthesized note
// ------------------------------------------------------------------------------------------------

interface VoiceOptions {
  freq: number;
  /** slide to this pitch over `glide` seconds */
  toFreq?: number;
  glide?: number;
  oscillators: OscSpec[];
  start: number;
  /** seconds the note is held before its release starts */
  hold: number;
  attack: number;
  decay: number;
  sustain: number;
  release: number;
  volume: number;
  filter?: FilterSpec;
  /** multiplies the filter frequencies (sound effects follow their random pitch) */
  filterScale?: number;
  pitchDrop?: number;
  pitchDropTime?: number;
  vibrato?: { rate: number; depth: number };
  out: AudioNode;
  reverbSend?: AudioNode;
  reverb?: number;
}

function playVoice(ctx: AudioContext, noise: AudioBuffer, o: VoiceOptions): void {
  const start = Math.max(o.start, ctx.currentTime);
  const attack = Math.max(0.001, o.attack);
  const releaseAt = start + Math.max(o.hold, attack);
  const end = releaseAt + o.release + 0.05;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, start);
  env.gain.linearRampToValueAtTime(o.volume, start + attack);
  if (o.sustain < 1) env.gain.setTargetAtTime(o.volume * o.sustain, start + attack, Math.max(0.001, o.decay / 3));
  env.gain.setTargetAtTime(0, releaseAt, Math.max(0.001, o.release / 5));
  env.connect(o.out);
  const cleanup: AudioNode[] = [env];
  if (o.reverbSend && o.reverb) {
    const send = ctx.createGain();
    send.gain.value = o.reverb;
    env.connect(send).connect(o.reverbSend);
    cleanup.push(send);
  }

  let input: AudioNode = env;
  if (o.filter) {
    const f = ctx.createBiquadFilter();
    const scale = o.filterScale ?? 1;
    f.type = o.filter.type;
    f.Q.value = o.filter.q ?? 0.7;
    f.frequency.setValueAtTime(o.filter.frequency * scale, start);
    if (o.filter.toFrequency) {
      f.frequency.exponentialRampToValueAtTime(o.filter.toFrequency * scale, start + Math.max(0.01, o.filter.time ?? o.hold));
    }
    f.connect(env);
    input = f;
    cleanup.push(f);
  }

  let vibrato: GainNode | undefined;
  if (o.vibrato && o.vibrato.depth > 0) {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = o.vibrato.rate;
    vibrato = ctx.createGain();
    vibrato.gain.value = o.vibrato.depth;
    lfo.connect(vibrato);
    lfo.start(start);
    lfo.stop(end);
  }

  let last: AudioScheduledSourceNode | undefined;
  for (const spec of o.oscillators) {
    const g = ctx.createGain();
    g.gain.value = spec.volume ?? 1;
    g.connect(input);
    cleanup.push(g);
    if (spec.wave === 'noise') {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      src.connect(g);
      src.start(start, Math.random() * (noise.duration - 0.1));
      src.stop(end);
      last = src;
      continue;
    }
    const osc = ctx.createOscillator();
    osc.type = spec.wave;
    const ratio = spec.ratio ?? 1;
    const f0 = o.freq * ratio;
    if (o.pitchDrop) {
      osc.frequency.setValueAtTime(f0 * Math.pow(2, o.pitchDrop / 12), start);
      osc.frequency.exponentialRampToValueAtTime(f0, start + Math.max(0.005, o.pitchDropTime ?? 0.08));
    } else osc.frequency.setValueAtTime(f0, start);
    if (o.toFreq) osc.frequency.exponentialRampToValueAtTime(o.toFreq * ratio, start + Math.max(0.005, o.glide ?? o.hold));
    osc.detune.value = spec.detune ?? 0;
    if (vibrato) vibrato.connect(osc.detune);
    osc.connect(g);
    osc.start(start);
    osc.stop(end);
    last = osc;
  }
  if (last) last.onended = () => cleanup.forEach((n) => n.disconnect());
}

/** A stereo room echo made from decaying noise. */
function makeReverb(ctx: AudioContext, seconds: number, decay: number): ConvolverNode {
  const rate = ctx.sampleRate;
  const len = Math.floor(rate * seconds);
  const ir = ctx.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  const conv = ctx.createConvolver();
  conv.buffer = ir;
  return conv;
}

// ------------------------------------------------------------------------------------------------
// Music
// ------------------------------------------------------------------------------------------------

interface ScheduledNote {
  /** seconds from the start of the loop */
  time: number;
  hold: number;
  freqs: number[];
  instrument: Instrument;
  volume: number;
}

/** Plays one track (looping or once), scheduling notes a little ahead of time so the loop is seamless. */
class MusicPlayer {
  readonly dry: GainNode;
  readonly wet: GainNode;
  private notes: ScheduledNote[] = [];
  private loopDur = 0;
  private loop: boolean;
  private index = 0;
  private loopStart?: number;
  stopped = false;

  constructor(
    private engine: AudioEngine,
    readonly key: string,
    track: Track,
    variant: FloorVariant,
    fadeIn: number,
  ) {
    const { ctx } = engine;
    this.loop = track.loop;
    const vol = track.volume ?? 1;
    this.dry = ctx.createGain();
    this.wet = ctx.createGain();
    for (const g of [this.dry, this.wet]) {
      g.gain.setValueAtTime(0, ctx.currentTime);
      g.gain.linearRampToValueAtTime(vol, ctx.currentTime + Math.max(0.02, fadeIn));
    }
    this.dry.connect(engine.musicBus);
    this.wet.connect(engine.musicReverb);
    this.build(track, variant);
  }

  private build(track: Track, variant: FloorVariant): void {
    const bpm = variant.bpm ?? track.bpm;
    const spb = 60 / bpm;
    const loopBeats = track.bars * track.beatsPerBar;
    this.loopDur = loopBeats * spb;
    const transpose = variant.transpose ?? 0;
    for (const part of track.parts) {
      if (variant.mute?.includes(part.name)) continue;
      const instName = variant.instruments?.[part.name] ?? part.instrument;
      const instrument = instruments[instName];
      if (!instrument) {
        warnOnce(`music: instrument "${instName}" (part "${part.name}") is not in instruments.json`);
        continue;
      }
      const parsed = parseNotes(part.notes, track.chords);
      for (const e of parsed.errors) warnOnce(`music part "${part.name}": ${e}`);
      if (parsed.beats <= 0) continue;
      for (let offset = 0; offset < loopBeats; offset += parsed.beats) {
        for (const ev of parsed.events) {
          const beat = ev.beat + offset;
          if (beat >= loopBeats) break;
          if (!ev.midis.length) continue;
          const beats = Math.min(ev.beats, loopBeats - beat);
          this.notes.push({
            time: beat * spb,
            hold: Math.max(0.03, beats * spb - 0.02),
            freqs: ev.midis.map((m) => midiToFreq(m + transpose)),
            instrument,
            volume: instrument.volume * (part.volume ?? 1),
          });
        }
      }
    }
    this.notes.sort((a, b) => a.time - b.time);
  }

  /** Schedules the notes that start within the next LOOKAHEAD seconds. */
  tick(now: number): void {
    if (this.stopped || !this.notes.length) return;
    if (this.loopStart === undefined) this.loopStart = now + 0.08;
    for (;;) {
      if (this.index >= this.notes.length) {
        if (!this.loop) return;
        this.index = 0;
        this.loopStart += this.loopDur;
      }
      const n = this.notes[this.index];
      const t = this.loopStart + n.time;
      if (t > now + LOOKAHEAD) return;
      if (t >= now - 0.05) this.engine.playNote(n, t, this);
      this.index++;
    }
  }

  stop(fade: number): void {
    if (this.stopped) return;
    this.stopped = true;
    const t = this.engine.ctx.currentTime;
    for (const g of [this.dry, this.wet]) {
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(0, t + Math.max(0.02, fade));
    }
    // notes already scheduled ring out silently; disconnect once they are done
    setTimeout(() => {
      this.dry.disconnect();
      this.wet.disconnect();
    }, (fade + LOOKAHEAD + 4) * 1000);
  }
}

// ------------------------------------------------------------------------------------------------
// The engine
// ------------------------------------------------------------------------------------------------

interface WantedMusic {
  key: string;
  track: string;
  variant: FloorVariant;
}

export interface SfxOptions {
  /** semitones up (negative = down) */
  pitch?: number;
  volume?: number;
}

export class AudioEngine {
  readonly ctx: AudioContext;
  readonly musicBus: GainNode;
  readonly musicReverb: ConvolverNode;
  private sfxBus: GainNode;
  private sfxReverb: ConvolverNode;
  private noise: AudioBuffer;
  private levels: AudioLevels;
  private current?: MusicPlayer;
  private lastPlayed = new Map<string, number>();
  /** performance.now() of the last sound that wasn't a "polite" interface sound */
  private lastMain = 0;
  /** music-carrying scenes currently running, oldest first */
  private stack: { key: string; data: unknown }[] = [];
  private refreshQueued = false;
  private listeners = new Set<() => void>();

  constructor(ctx: AudioContext, destination: AudioNode) {
    this.ctx = ctx;
    this.levels = this.loadLevels();

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 8;
    limiter.connect(destination);

    this.musicBus = ctx.createGain();
    this.sfxBus = ctx.createGain();
    this.musicBus.connect(limiter);
    this.sfxBus.connect(limiter);
    this.musicReverb = makeReverb(ctx, 2.6, 3);
    this.musicReverb.connect(this.musicBus);
    this.sfxReverb = makeReverb(ctx, 1.2, 4);
    this.sfxReverb.connect(this.sfxBus);

    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    this.applyLevels(0);
    setInterval(() => this.tick(), TICK_MS);
  }

  get running(): boolean {
    return this.ctx.state === 'running';
  }

  // ---------------------------------------------------------------- volume

  /** How much one key press or +/- click changes a level. */
  get step(): number {
    return defaults.step;
  }

  getLevels(): AudioLevels {
    return { ...this.levels };
  }

  setLevels(change: Partial<AudioLevels>): void {
    this.levels = {
      music: clamp01(change.music ?? this.levels.music),
      sfx: clamp01(change.sfx ?? this.levels.sfx),
      muted: change.muted ?? this.levels.muted,
    };
    // keep levels on clean steps (0.1, 0.2...) so the display matches
    this.levels.music = Math.round(this.levels.music * 100) / 100;
    this.levels.sfx = Math.round(this.levels.sfx * 100) / 100;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.levels));
    } catch {
      // private browsing etc.: the levels just aren't remembered
    }
    this.applyLevels(0.08);
    this.listeners.forEach((fn) => fn());
  }

  /** Called whenever the levels change (the on-screen indicator listens). */
  onChange(fn: () => void): void {
    this.listeners.add(fn);
  }

  private loadLevels(): AudioLevels {
    const base = { music: defaults.musicVolume, sfx: defaults.sfxVolume, muted: defaults.muted };
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<AudioLevels> | null;
      if (saved && typeof saved === 'object') {
        return {
          music: typeof saved.music === 'number' ? clamp01(saved.music) : base.music,
          sfx: typeof saved.sfx === 'number' ? clamp01(saved.sfx) : base.sfx,
          muted: typeof saved.muted === 'boolean' ? saved.muted : base.muted,
        };
      }
    } catch {
      // ignore broken saved levels
    }
    return base;
  }

  private applyLevels(ramp: number): void {
    const t = this.ctx.currentTime;
    const on = this.levels.muted ? 0 : 1;
    // squared: volume steps sound even to the ear
    const m = on * music.volume * this.levels.music * this.levels.music;
    const s = on * sfxFile.volume * this.levels.sfx * this.levels.sfx;
    this.musicBus.gain.setTargetAtTime(m, t, Math.max(0.001, ramp / 3));
    this.sfxBus.gain.setTargetAtTime(s, t, Math.max(0.001, ramp / 3));
  }

  // ---------------------------------------------------------------- music

  private tick(): void {
    if (!this.running) return;
    this.current?.tick(this.ctx.currentTime);
  }

  playNote(n: ScheduledNote, t: number, player: MusicPlayer): void {
    const inst = n.instrument;
    for (const freq of n.freqs) {
      playVoice(this.ctx, this.noise, {
        freq,
        oscillators: inst.oscillators,
        start: t,
        hold: n.hold,
        attack: inst.attack,
        decay: inst.decay,
        sustain: inst.sustain,
        release: inst.release,
        volume: n.volume,
        filter: inst.filter,
        pitchDrop: inst.pitchDrop,
        pitchDropTime: inst.pitchDropTime,
        vibrato: inst.vibrato,
        out: player.dry,
        reverbSend: player.wet,
        reverb: inst.reverb,
      });
    }
  }

  private wantedMusic(): WantedMusic | undefined {
    for (let i = this.stack.length - 1; i >= 0; i--) {
      const { key, data } = this.stack[i];
      const trackId = music.scenes[key];
      if (!trackId) continue;
      if (key === 'Floor') {
        const floorId = (data as { floorId?: string } | undefined)?.floorId ?? settingsJson.startFloor;
        const variant = music.floors[floorId] ?? {};
        const track = variant.track ?? trackId;
        return { key: `${track}|${floorId}`, track, variant };
      }
      return { key: trackId, track: trackId, variant: {} };
    }
    return undefined;
  }

  private refreshMusic(): void {
    this.refreshQueued = false;
    const want = this.wantedMusic();
    if (want && this.current && !this.current.stopped && this.current.key === want.key) return;
    this.current?.stop(music.fadeSeconds);
    this.current = undefined;
    if (!want) return;
    const track = music.tracks[want.track];
    if (!track) {
      warnOnce(`music track "${want.track}" is not in music.json`);
      return;
    }
    this.current = new MusicPlayer(this, want.key, track, want.variant, track.loop ? music.fadeSeconds : 0.02);
    this.tick();
  }

  private queueMusicRefresh(): void {
    if (this.refreshQueued) return;
    this.refreshQueued = true;
    // wait a moment so a scene restart (stop + start) doesn't restart the music
    setTimeout(() => this.refreshMusic(), 0);
  }

  // ---------------------------------------------------------------- sound effects

  /** Plays a sound from content/audio/sfx.json. */
  play(id: string, opts: SfxOptions = {}): void {
    const def = sounds[id];
    if (!def) {
      warnOnce(`sound "${id}" is not in sfx.json`);
      return;
    }
    if (!this.running) return;
    const now = this.ctx.currentTime;
    const last = this.lastPlayed.get(id);
    if (def.minGap && last !== undefined && now - last < def.minGap) return;
    this.lastPlayed.set(id, now);
    this.render(def, now + 0.005, opts.volume ?? 1, Math.pow(2, (opts.pitch ?? 0) / 12), 0);
  }

  /** A "polite" interface sound: skipped if a more important sound is playing right now. */
  playPolite(id: string): void {
    setTimeout(() => {
      if (performance.now() - this.lastMain < 90) return;
      this.play(id);
    }, 0);
  }

  /** Plays a sound and marks it as important (polite interface sounds give way to it). */
  playMain(id: string, opts?: SfxOptions): void {
    this.lastMain = performance.now();
    this.play(id, opts);
  }

  /** The dialogue text blip, pitched for the speaker (each name always gets the same pitch). */
  blip(speaker: string | undefined): void {
    const range = sounds.blip?.speakerPitchRange ?? 0;
    let pitch = -Math.round(range / 2) - 1;
    if (speaker) {
      let hash = 0;
      for (const ch of speaker) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
      pitch = (hash % (range + 1)) - Math.floor(range / 2);
    }
    this.play('blip', { pitch });
  }

  private render(def: SfxDef, t0: number, volume: number, pitch: number, depth: number): void {
    const rand = def.randomPitch ? Math.pow(2, ((Math.random() * 2 - 1) * def.randomPitch) / 1200) : 1;
    const scale = pitch * rand;
    const vol = volume * (def.volume ?? 1);
    for (const layer of def.layers) {
      const at = t0 + (layer.at ?? 0);
      if (layer.sound) {
        const inner = sounds[layer.sound];
        if (!inner) warnOnce(`sound "${layer.sound}" (used inside another sound) is not in sfx.json`);
        else if (depth < 4) this.render(inner, at, vol, pitch, depth + 1);
        continue;
      }
      const notes = layer.notes ?? [layer.note];
      const toMidi = layer.toNote ? noteToMidi(layer.toNote) : undefined;
      const toFreq = toMidi !== undefined ? midiToFreq(toMidi) : layer.toFreq;
      const ratio = layer.ratio ?? 1;
      notes.forEach((note, i) => {
        let freq = layer.freq ?? 440;
        if (note) {
          const m = noteToMidi(note);
          if (m === undefined) warnOnce(`"${note}" in a sound effect is not a note`);
          else freq = midiToFreq(m);
        }
        const hold = layer.dur ?? 0.05;
        playVoice(this.ctx, this.noise, {
          freq: freq * scale,
          toFreq: toFreq ? toFreq * scale : undefined,
          glide: hold,
          oscillators: [{ wave: layer.wave ?? 'sine', ratio }],
          start: at + i * (layer.step ?? 0),
          hold,
          attack: layer.attack ?? 0.004,
          decay: 0,
          sustain: 1,
          release: layer.release ?? 0.05,
          volume: layer.volume ?? 1,
          filter: layer.filter,
          filterScale: scale,
          out: this.sfxGain(vol),
          reverbSend: this.sfxReverb,
          reverb: 0.15,
        });
      });
    }
  }

  /** A short-lived gain node for one sound's volume. */
  private sfxGain(volume: number): GainNode {
    const g = this.ctx.createGain();
    g.gain.value = volume;
    g.connect(this.sfxBus);
    setTimeout(() => g.disconnect(), 6000);
    return g;
  }

  // ---------------------------------------------------------------- scenes

  /** Starts listening to every scene of the game. */
  watchScenes(game: Phaser.Game): void {
    for (const scene of game.scene.scenes as Phaser.Scene[]) {
      const events = scene.sys.events;
      events.on(Phaser.Scenes.Events.START, () => this.onSceneStart(scene));
      events.on(Phaser.Scenes.Events.SHUTDOWN, () => this.onSceneStop(scene));
      if (scene.sys.isActive() || scene.sys.isPaused()) this.onSceneStart(scene, true);
    }
  }

  private onSceneStart(scene: Phaser.Scene, already = false): void {
    const key = scene.sys.settings.key;
    const data = scene.sys.settings.data as Record<string, unknown> | undefined;
    if (music.scenes[key]) {
      this.stack = this.stack.filter((s) => s.key !== key);
      this.stack.push({ key, data });
      this.queueMusicRefresh();
    }
    if (already) return;
    resetFocusMemory();
    switch (key) {
      case 'Floor':
        // came up the elevator, or walked in through a doorway from another area
        if (data?.arrival === 'elevator') this.playMain('elevator-arrive');
        else if (data?.arrival && data.arrival !== 'start') this.playMain('door');
        break;
      case 'Elevator':
        this.playMain('elevator-call');
        break;
      case 'Encounter':
        if (data?.track === 'present') this.playMain('present');
        else if (data?.transition === 'battle') this.playMain('encounter-start');
        else this.playMain('door');
        break;
      case 'Summary': {
        const result = data?.result as { grade?: string; patients?: unknown[] } | undefined;
        const id = result?.patients?.length && result.grade ? sfxFile.gradeSounds[result.grade] : undefined;
        if (id) this.playMain(id);
        break;
      }
    }
  }

  private onSceneStop(scene: Phaser.Scene): void {
    const key = scene.sys.settings.key;
    const data = scene.sys.settings.data as Record<string, unknown> | undefined;
    if (this.stack.some((s) => s.key === key)) {
      this.stack = this.stack.filter((s) => s.key !== key);
      this.queueMusicRefresh();
    }
    if (key === 'Elevator' && (data?.result as { floorId?: string } | undefined)?.floorId) this.playMain('elevator-depart');
    if (key === 'Encounter' && data?.track === 'case') this.playMain('door');
  }
}

// ------------------------------------------------------------------------------------------------
// Web-page screens (elevator, encounter, summary): move/select sounds for their buttons
// ------------------------------------------------------------------------------------------------

let lastFocusId = '';
let lastPointer = 0;
function resetFocusMemory(): void {
  lastFocusId = '';
}

function overlayButton(target: EventTarget | null): HTMLElement | undefined {
  const el = target as HTMLElement | null;
  if (!el?.closest) return undefined;
  const button = el.closest('button');
  if (!button || !button.closest('.dom-overlay') || button.closest('.audio-overlay')) return undefined;
  return button;
}

function watchPageButtons(engine: AudioEngine): void {
  document.addEventListener('pointerdown', () => (lastPointer = performance.now()), true);
  document.addEventListener(
    'focusin',
    (e) => {
      const b = overlayButton(e.target);
      if (!b) return;
      // the screens redraw and re-focus the same button after an action: only count real moves
      const id = b.dataset.key ?? b.textContent ?? '';
      if (id === lastFocusId) return;
      lastFocusId = id;
      if (performance.now() - lastPointer < 150) return; // clicks make their own sound
      engine.playPolite('menu-move');
    },
    true,
  );
  document.addEventListener('click', (e) => {
    if (overlayButton(e.target)) engine.playPolite('menu-select');
  });
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && overlayButton(document.activeElement)) engine.playPolite('menu-select');
  });
}

// ------------------------------------------------------------------------------------------------
// Keys: mute, music volume, sound volume (content/settings.json "audio.keys")
// ------------------------------------------------------------------------------------------------

function watchKeys(engine: AudioEngine, onUse: () => void): void {
  const keys = defaults.keys;
  const matches = (list: string, key: string) => list.split(/\s+/).some((k) => k && k.toLowerCase() === key.toLowerCase());
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    const lv = engine.getLevels();
    const step = defaults.step;
    if (matches(keys.mute, e.key)) {
      if (e.repeat) return;
      engine.setLevels({ muted: !lv.muted });
    } else if (matches(keys.musicDown, e.key)) engine.setLevels({ music: lv.music - step, muted: false });
    else if (matches(keys.musicUp, e.key)) engine.setLevels({ music: lv.music + step, muted: false });
    else if (matches(keys.sfxDown, e.key)) engine.setLevels({ sfx: lv.sfx - step, muted: false });
    else if (matches(keys.sfxUp, e.key)) engine.setLevels({ sfx: lv.sfx + step, muted: false });
    else return;
    onUse();
    if (!engine.getLevels().muted) engine.playMain('menu-move');
  });
}

// ------------------------------------------------------------------------------------------------
// Public API
// ------------------------------------------------------------------------------------------------

let engine: AudioEngine | undefined;

/** The audio engine, once the game has booted (undefined if the browser has no Web Audio). */
export function audio(): AudioEngine | undefined {
  return engine;
}

/** Plays a sound effect by name (content/audio/sfx.json). Does nothing before audio is ready. */
export function sfx(id: string, opts?: SfxOptions): void {
  engine?.playMain(id, opts);
}

/** The text blip for a line of dialogue spoken by `speaker` (undefined = narration). */
export function dialogueBlip(speaker: string | undefined): void {
  engine?.blip(speaker);
}

/**
 * Sets up music and sound for the game. Call once, right after creating the Phaser.Game.
 * `makeControls` builds the on-screen indicator; its `flash()` shows it when a volume key is pressed.
 */
export function installAudio(game: Phaser.Game, makeControls?: (engine: AudioEngine) => { flash: () => void }): void {
  const setup = () => {
    const manager = game.sound as Phaser.Sound.WebAudioSoundManager;
    if (!manager || !('context' in manager) || !manager.context) {
      console.info('[audio] Web Audio is not available: the game runs without sound.');
      return;
    }
    // keep the music going when the window just loses focus (e.g. notes open beside the game);
    // it still stops while the tab is hidden
    manager.pauseOnBlur = false;
    const ctx = manager.context;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void ctx.suspend();
      else if (!manager.locked) void ctx.resume();
    });
    engine = new AudioEngine(ctx, manager.destination);
    // for testing in the browser console during development (like window.game)
    if (import.meta.env.DEV) (window as unknown as { audio: AudioEngine }).audio = engine;
    const controls = makeControls?.(engine);
    watchKeys(engine, () => controls?.flash());
    watchPageButtons(engine);
    engine.watchScenes(game);
    const e = engine;
    // answers: right / wrong, then the CES going up (points earned) or down (points lost)
    EncounterState.onAnswer = (_track, r) => {
      e.playMain(r.correct ? 'correct' : 'wrong');
      if (r.points > 0) e.play('ces-up');
      else if (r.points < 0) e.play('ces-down');
    };
  };
  if (game.isRunning) setup();
  else game.events.once(Phaser.Core.Events.READY, setup);
}
