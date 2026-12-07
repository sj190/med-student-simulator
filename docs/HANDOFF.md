# Handoff

## Last session (2026-12-07): M3 case engine + Rooms 1 and 3 written
A full shift now plays end to end: greet Dr. Hale, see all three patients (each a 7-question case), walk
back and present each one to her (3 extra questions per patient), then a shift summary with a CES per
patient, the shift CES and a shelf-style grade. Tested in the browser: all 3 cases, wrong, right and
harmful answers, presenting, leaving midway, the summary, no console errors. Committed, **not pushed**
(each push redeploys the public site, so ask the designer first).

**How it fits together**
- `content/schema/case.schema.json`: the case shape (JSON Schema 2020-12). `npm run validate`
  (`scripts/validate.ts`, Node runs TypeScript directly) checks every case against it, then the
  cross-references in `src/content/caseChecks.ts` (catalog ids, option letters named in text, answer
  position and longest-answer patterns), shift files and `coverage.csv`. `npm run build` runs it first.
  The same `checkCase` prints problems in the dev console.
- `content/scoring.json` + `src/systems/scoring.ts`: points per correct answer (per question type),
  wrong-answer and `harmful`-option points, presentation points, grade thresholds. Patient CES = earned /
  possible x 100; shift CES = average. Points are stored on each answer (`QuestionResult.points`).
- `src/systems/EncounterState.ts`: two tracks per patient, `case` and `present` (each `{ step, results }`).
- Presenting reuses the encounter screen: `EncounterScene` / `EncounterView` take `track: 'present'`;
  the left shows the attending (floor sprite scaled up) and how the case went; Chart still works.
  `panels.ts` has `presentFinishedPanel`; the verdict line shows the points change and running total.
- `src/scenes/FloorScene.ts` (was `ImFloorScene`): generic. `scene.start('Floor', { shiftId })`; the map
  is `shift.floor`, the attending's lines come from `content/dialogue/<attending.dialogue>.json`
  (keys: greeting, reminder, presentAsk, presentResume, afterPresent, allPresented, summaryAgain).
  All shift and dialogue files are loaded by glob (`src/content/index.ts`: `shifts`, `attendingDialogue()`).
  `settings.startShift` picks the first shift. A new floor = map + shift file + dialogue file, no code.
- `src/systems/ShiftState.ts`: caseFinished / presented / readyToPresent / allPresented, and
  `computeResult()` (kept in `state.result`, in memory until M5).
- `src/systems/encounter.ts`: `runOverScene(floor, key, data)` pauses the floor + HUD and runs a scene
  on top (used by the encounter and `SummaryScene`).
- New findings: `leg-swelling-left` (one swollen leg, DVT) and `heparin-drip` (pump, blue label).

**Content**
- Room 1: `im-pe-01`, Mr. Tomas Reyes, 58: PE from a left-leg DVT 5 weeks after surgery, becomes
  high-risk (shock -> alteplase). Presentation: HIT, thrombophilia testing, warfarin skin necrosis.
- Room 2: `im-dka-01` now has `harmful` marks and presentation questions (saline hyperchloremic
  acidosis, how glargine lasts, euglycemic DKA on an SGLT2 inhibitor).
- Room 3: `im-pancreatitis-01`, Mrs. Ruth Calloway, 76: gallstone pancreatitis -> cholangitis on day 2
  (antibiotics + ERCP) -> same-admission cholecystectomy. Presentation: pseudocyst, zymogen activation,
  chronic pancreatitis.
- Both new cases were written by a `case-author` agent and checked by an independent `case-reviewer`:
  nothing unsafe. Applied: PE sPESI step and heart-rate fix, Wells total, shorter options where the
  correct one was longest, heparin pump instead of a fluid bag, extra `harmful` marks, V/Q / A-a /
  respiratory-alkalosis sentence; pancreatitis exam fix (sitting forward), lower calcium so
  saponification is the single best answer, ERCP-timing wording, ALT > 150 gallstone pearl, more findings.
  Not done (nice-to-haves): DVT duplex mention, apixaban dosing, a magnesium level, swapping a lower-yield
  pancreatitis question for an etiology/severity one.
- `content/topic-index.csv` (local only, git-ignored; rebuild with `npm run topic-index -- "<db folder>"`) and `content/coverage.csv`
  (`npm run coverage`).

**Agents**: `case-author` and `case-reviewer` are in `.claude/agents/`.

**Testing notes**
- In dev, `window.game` is the Phaser game. `game.scene.getScene('Floor')` is the floor; its private
  `talkToAttending()` runs a talk with Dr. Hale; `hud.dialogue.advance()` moves dialogue on. Open an
  encounter with `(await import('/src/systems/encounter.ts')).startEncounter({ scene, dialogue:
  scene.hud.dialogue, patient, attending: scene.shift.attending, state: scene.state.encounterFor(patient) })`
  (add `track: 'present'` to present).
- When the browser pane is hidden the game runs at 1-15 fps: transitions take several seconds.

## Next
- Designer decisions: points per question type (all 10 now), wrong = 0 / harmful = -5, presentation
  points counted in the total (not a bonus); should leaving a case midway count as "seen"?
- Elevator and other floors (another session): reuse `FloorScene` with a new shift file.
- M5: save `ShiftState` (encounters + result) and the character creator.
