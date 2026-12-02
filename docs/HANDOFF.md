# Handoff

## Latest (2026-12-02): humor pass
The designer asked for funny, engaging characters. Tone guide: `docs/DESIGN.md` section 12 (warm,
witty, a bit absurd; never joke about a patient's illness, body or background; question stems, options,
values and explanations stay plain; wrong-answer feedback stays kind).
- Rewrote Dr. Hale (dry and deadpan), the patients' greetings (Room 1 and 3 placeholders too), the
  "coming soon" note, and the DKA case's patient lines and reveal narration (Dana names her infusion pump
  Gerald; "6 hours and 3 cups of coffee later"). Clinical facts in the case are unchanged.
- Encounter feedback now rotates through lists in `content/dialogue/encounter.json` (`correct`,
  `incorrect`); the line is picked by question number so it stays the same on redraw.
- **New on the floor:** Nurse Okafor behind the nurses' station counter (talk across the counter) and
  13 things to look at (coffee machine, printer, whiteboard, clock, 4 desk computers, crash cart, wet
  floor sign, 2 computers on wheels, wheelchairs). Text in `content/dialogue/objects.json` and
  `npcs.json`; each look shows the next set of lines, then starts over. Positions are in
  `scripts/make-im-map.mjs` ('object' and 'npc' spawns); rerun `node scripts/make-im-map.mjs` after
  moving them (only the Spawns layer changes). `ImFloorScene` has `addNpc` / `addObject`; objects show
  "SPACE: look at ..." and have no "!" marker.
- There is no vending machine tile yet, so it wasn't added (a candidate for the art pass).
- Not done: the one-line pointer to the tone guide in `CLAUDE.md` (left for the designer to add).

## Last session (2026-12-02): M2 redesigned — question-based encounter + full-body patient
The designer played the first M2 (seven chart tabs) and found it offered too many options. The encounter
is now a case told through **5-7 NBME-style questions** that evolve as they are answered, with a
**full-body patient** whose visible findings change over the case. Talking to the Room 2 patient (Dana
Whitfield, 24, DKA) plays it end to end. Tested in the browser (all 7 questions, wrong and right
answers, mouse and keyboard, Chart, leave and reopen mid-case, end screen), no console errors.
Committed, **not pushed** (each push redeploys the public site, so ask the designer first).

**How it fits together**
- `src/systems/encounter.ts`: unchanged hook. `startEncounter(ctx)` pauses the floor and HUD, launches
  the `Encounter` scene and resolves when the player leaves. Patients without a `caseId` get the "coming
  soon" note. First visit = battle transition, later visits = fade, progress kept.
- `src/scenes/EncounterScene.ts`: draws the patient picture (left, 184x204 game px) from five layered
  textures and redraws it whenever the case moves on (`onStep`). The upper body scales from the hips to
  breathe at the current RR (depth from the findings: Kussmaul deep, tachypnea shallow); hands jitter for
  tremor. Texture keys change on every redraw so images never point at a removed texture.
- `src/art/patientBodyArt.ts`: the full-body patient (92x102 px, seated on the bed edge, gown, grip
  socks) from the same `Appearance` as the floor sprite, plus one small drawing function per finding id.
  Layers: room, equip (IV pole, bag, pump, basin), lower, upper, hands.
- `src/ui/encounter/EncounterView.ts`: the web-page part over the canvas: name, current vitals and
  progress dots on the left; question panel or Chart on the right; keyboard (A-E / 1-5 pick, Enter
  submits then continues, Tab toggles Chart, arrows move, Esc leaves). Selecting is separate from
  submitting, because there is only one try. `panels.ts` builds the question panel (lead-in = the
  previous question's reveal, or the opening), the end screen and the Chart (vitals over time, lab
  flowsheet with one column per time point, exam by system, tests, story, key points).
- `src/systems/caseEngine.ts`: pure functions: `stagesUpTo` (what has been revealed), `patientAt`
  (current vitals/findings/mood), lab values with ranges and H/L flags from `labs.json`, calculated values
  from the latest results, `labFlowsheet`, `vitalsHistory`, `breathingFor`.
- `src/systems/EncounterState.ts`: `step` (current question), `results` (per question: chosen option,
  correct option, correct?, kind, level, topicId, seq) and an ordered event log. M3 scores from `results`.
- `src/content/catalogs.ts`: case types and `checkCase()` (dev-console warnings: unknown lab, test,
  exam system or finding ids; not exactly one correct option; option count; question count).
- Removed: the 7 tabs (HPI question bank, exam picker, lab/test ordering, differential, diagnose, treat),
  `content/catalog/history.json`, the old portrait art. Kept: lab and test catalogs (ranges, names);
  `exam.json` now only names systems and vital ranges.

**Content**
- `content/catalog/findings.json`: 19 reusable findings with a label and how each is drawn. A new id also
  needs a small drawing function in `patientBodyArt.ts`.
- `content/cases/im/im-dka-01.json`: rewritten. Opening (seen in the ED after stopping insulin during
  norovirus), then 7 questions: first tests -> diagnosis -> fluids first -> check K before insulin ->
  Step 1 K-shift mechanism -> glucose under 250 (add dextrose, keep insulin) -> transition to SC basal with
  overlap. Reveals add labs at Arrival / Hour 7 / Hour 15, admission to the ICU (severe DKA), and the
  findings evolve (Kussmaul + dry lips + emesis basin -> IV fluids -> insulin pump -> resolved).
- The independent medical-accuracy reviewer found nothing unsafe; its must-fix (severe DKA belongs in
  the ICU, not the floor) and should-fix items (balanced Q1 options, 2024 monitoring and dextrose
  wording, severity by BHB, AKI wording, bicarbonate/K wording) were applied, plus most nice-to-haves.

**Testing notes**
- In dev, `window.game` is the Phaser game. Quickest way in, from the browser console:
  start `ImFloor`, set `scene.state.assigned = true`, then
  `(await import('/src/systems/encounter.ts')).startEncounter({ scene, dialogue: scene.hud.dialogue, patient, state: scene.state.encounterFor(patient) })`
  with `patient = scene.state.patients.find(p => p.caseId)`.
- When the browser pane is hidden the game runs at 1-15 fps: transitions take several seconds, and
  instant key presses are missed on the floor (dispatch keydown, wait ~250 ms, keyup). The encounter's
  keys are DOM events and always work.

## Next
**M3: Case engine.** Formal case schema + validator script; Clinical Evaluation Score from `results`
(scoring config with weights per question type); presenting to Dr. Hale with 2-3 extra high-yield
debrief questions; shift summary. Open questions for the designer:
- Should synthesis/mechanism questions be worth more than diagnosis questions?
- Should the patient be marked "seen" only once the case is finished (today: after the first leave)?
- Write cases for Rooms 1 and 3 (M4 content pipeline).
