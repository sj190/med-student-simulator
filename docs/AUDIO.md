# Music and sound

All music and sound effects are made by the browser while the game runs, from notes and settings
in `content/audio/`. There are no sound files. To change a tune or a sound, edit the JSON and save;
the game reloads. Run `npm run audio` afterwards (the build runs it as well): it points out typos
such as a note that isn't a note or a missing instrument.

Everything here is original. If you add music, write your own melodies: don't copy tunes from
games, films or songs.

## The files

| File | What it holds |
| --- | --- |
| `content/audio/music.json` | The tracks (title, floor, encounter, summary jingle), which screen plays which track, and each floor's variation |
| `content/audio/instruments.json` | The instruments the music uses (pad, e-piano, bell, pluck, bass...) |
| `content/audio/sfx.json` | Every sound effect, and which sound plays for each shift grade |
| `content/settings.json` → `audio` | Starting volume levels for a new player and the volume keys |
| `content/dialogue/ui.json` → `audio` | The words on the sound panel |

## Volume controls (for the player)

- **M**: mute / unmute everything
- **-** / **=**: music quieter / louder
- **[** / **]**: sound effects quieter / louder
- The small speaker button in the top-right corner opens the same controls for the mouse.
- The pause menu (Esc or P) has the same controls.

Each player's levels are remembered in their browser. To change the keys or the starting levels,
edit `audio` in `content/settings.json`.

Browsers only allow sound after the first click or key press. On a first visit, sound therefore
begins with the press that starts the game, so the title theme is often skipped. Some browsers allow
sound straight away on later visits, and then the title theme plays. Campus uses the same theme.
Music stops while the game's tab is hidden and keeps going when you only switch to another window.

## Writing music (`music.json`)

A track is a few **parts**, each played by one instrument:

```json
"title": {
  "bpm": 66, "beatsPerBar": 4, "bars": 8, "loop": true,
  "chords": { "Dmaj7": "D3+A3+C#4+F#4" },
  "parts": [
    { "name": "pad",  "instrument": "pad",    "volume": 1,   "notes": "Dmaj7:4 | Bm7:4 | ..." },
    { "name": "lead", "instrument": "epiano", "volume": 0.9, "notes": "r:1 F#5:1 E5:1 A4:1 | D5:2 ..." }
  ]
}
```

- **Notes** are written `NOTE:BEATS`, separated by spaces. `C4` is middle C; `F#3` is F sharp,
  `Bb2` is B flat. `D5:2` = the D above middle C, held 2 beats. `G4:0.5` = half a beat.
- `r:1` is a 1-beat rest. `C4+E4+G4:4` plays those notes together for 4 beats.
- A name from the track's `chords` list (like `Dmaj7:4`) plays that chord.
- `[A3:0.5 E4:0.5]x4` repeats what's inside 4 times.
- `|` is a bar line. It's ignored; it only makes the line easier to read.
- The loop is `bars` x `beatsPerBar` beats long. Each part should add up to that. A shorter part
  repeats to fill the loop (a 4-beat shaker pattern repeats every bar). The loop restarts
  seamlessly.
- `volume` on a part balances it against the others. `volume` at the top of the file sets all
  music. It's kept low so the music stays under the sound effects.

**Which music plays where.** `scenes` maps screens to tracks: `Title`, `Floor`, `Encounter`
(seeing a patient and presenting) and `Summary` (the shift summary jingle, which plays once). When
an encounter or the summary closes, the floor's music comes back.

**Floor variations.** `floors` gives each floor a small change to the floor theme:
`transpose` (semitones up or, if negative, down), `bpm` (speed), `instruments` (swap a part's
instrument, e.g. `{ "lead": "bell" }`), `mute` (leave parts out). Set `track` to give a floor a
different track entirely. Campus uses the title theme. A floor that isn't listed plays the plain
floor theme.

## Instruments (`instruments.json`)

Each instrument mixes a few simple tones (`oscillators`):

- `wave`: `sine` (pure and soft), `triangle` (soft, a little brighter), `square` (hollow),
  `sawtooth` (bright and buzzy), `noise` (hiss, for shakers).
- `ratio` makes a tone play above the note (2 = an octave higher). `detune` makes it slightly out
  of tune (in cents), which sounds richer.
- `attack`, `decay`, `sustain`, `release` shape each note. Attack is the fade-in time.
  Sustain is the level held while the note lasts (0 = the note dies away like a plucked string).
  Release is the fade-out after the note ends.
- `filter.frequency` darkens the sound: lower is softer.
- `reverb` (0-1) is how much room echo. `volume` is overall loudness.

## Sound effects (`sfx.json`)

Each sound is one or more **layers**, each a tone or a hiss:

```json
"correct": {
  "volume": 0.22,
  "layers": [
    { "wave": "triangle", "notes": ["C5", "E5", "G5"], "step": 0.06, "dur": 0.08, "release": 0.25 }
  ]
}
```

- `note` or `freq` (Hz) sets the pitch. `toNote` or `toFreq` slides the pitch there.
  `notes` + `step` plays several notes, `step` seconds apart.
- `at` = start delay (seconds), `dur` = how long it holds, `attack` / `release` = fade in / out.
- `filter` shapes hiss: `bandpass` around a `frequency` sounds like a step or a swish.
  `toFrequency` makes it sweep.
- `{ "sound": "elevator-ding", "at": 0.1 }` plays another sound from the list as a layer.
- Per sound: `volume`, `randomPitch` (cents of random variation, so footsteps don't sound
  identical), `minGap` (skip the sound if it played more recently than this, in seconds).
- `blip` has `speakerPitchRange`: each speaker's text blip gets its own pitch within that range.

**When each sound plays** (the names must stay; `npm run audio` checks they exist):

| Sound | When |
| --- | --- |
| `footstep` | each step the student takes |
| `blip` | letters appearing in the dialogue box |
| `dialogue-next` | moving on to the next line of dialogue |
| `menu-move` / `menu-select` | moving between / picking answers and menu buttons |
| `elevator-call` | opening the elevator menu |
| `elevator-depart` | choosing a floor |
| `elevator-arrive` | arriving on a floor by elevator |
| `door` | entering or leaving a patient's room, or walking into another area |
| `encounter-start` | first visit to a patient (timed to the flash-and-wipe transition) |
| `present` | starting to present a patient to the attending |
| `correct` / `wrong` | answering a question |
| `ces-up` / `ces-down` | the CES going up (points earned) or down (a harmful choice) |
| `gradeSounds` | the shift grade appearing on the summary, one sound per grade |

## For programmers

- `src/systems/Audio.ts`: the engine (Web Audio, through Phaser's audio context). Music follows
  scene start/stop events. Scene-specific sounds are played in `onSceneStart` / `onSceneStop`.
  Buttons on the web-page overlays get move/select sounds from document focus/click events.
  Elsewhere, call `sfx('name')` from `src/systems/Audio.ts`.
- `src/systems/audioData.ts`: file shapes and the note reader (shared with `scripts/check-audio.ts`).
- `src/ui/AudioControls.ts` + `audio.css`: the speaker button and level panel.
- In development, `window.audio` is the engine (e.g. `audio.play('correct')` in the console).
