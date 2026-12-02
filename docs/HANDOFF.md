# Handoff

## Last session (2026-12-02): M2 done — Encounter screen + DKA sample case
Talking to the Room 2 patient (Dana Whitfield, 24, type 1 diabetes) opens the encounter with a battle-style
transition. All seven chart tabs work, progress is kept when leaving and reopening, and nothing is scored
yet. Played end to end in the browser with no console errors. Committed, **not pushed** (each push
redeploys the public site, so ask the designer first).

**How it fits together**
- `src/systems/encounter.ts`: `startEncounter(ctx)` pauses the floor and HUD, launches the `Encounter`
  scene, and resolves when the player leaves. Patients without a `caseId` get the "coming soon" note
  (text in `content/dialogue/encounter.json`). The floor marks a patient seen after the first leave; later
  talks reopen the encounter (short fade).
- `src/scenes/EncounterScene.ts`: Phaser part. Dark backdrop, framed portrait
  (`src/art/portraitArt.ts`: a 58×48 bust drawn in code, scaled ×3, breathing at the case's RR) and the
  transitions (`src/systems/transitions.ts`).
- `src/ui/`: the chart is built from **web-page elements laid over the canvas** (`DomOverlay`: a
  1280×720 layer scaled to the canvas), so text stays sharp and scrollable and works with Tab/Enter.
  `ui/encounter/EncounterView.ts` builds the left info column and tab bar, redraws after each change
  (keeping focus and scroll), and handles keys: 1-7 switch tabs, arrows move focus spatially, Esc leaves.
  The tabs are in `historyTabs.ts` (HPI, Exam), `ordersTabs.ts` (Labs, Tests) and `decisionTabs.ts`
  (Differential, Diagnose, Treat). Styling is in `encounter.css`.
  While the chart is open, Phaser's global key capture is turned off so Space and arrows reach the chart.
- `src/systems/caseEngine.ts`: pure functions (catalog default unless the case overrides it):
  `historyFor`, `examFor`, `labValue` (H/L/A flags, sex-specific ranges), `calculatedValues` (anion gap,
  corrected Na, calculated/effective osm, osmolal gap, with formulas named in labs.json `calc`),
  `testResult`, `vitalsFor`. M3 scoring should reuse these.
- `src/systems/EncounterState.ts`: plain data per patient (asked, examined, orders, ddx marks, diagnosis,
  treatments, notes, UI tab) plus an ordered **event log** (`seq`) so M3 can check timing, e.g. "K
  resulted before the insulin drip". Stored per patient in `ShiftState.encounterFor()`; in memory only.
- `src/content/catalogs.ts`: types + loading for `content/catalog/*.json` and every case under
  `content/cases/**` (picked up automatically), plus `checkCase()`, which warns about typos in the dev
  console.
- Shift: `content/shifts/im-shift-1.json` patient 2 is now `{ id, room, caseId: "im-dka-01" }`; name,
  age, look and lines come from the case (`toPatient` in `src/content/index.ts`).

**Content**
- `content/catalog/labs.json` (82 analytes, 36 orders, calculated values), `tests.json` (16),
  `history.json` (43-question bank with default answers), `exam.json` (8 systems + vital ranges).
- `content/cases/im/im-dka-01.json`: an original DKA case (stopped all insulin during norovirus
  gastroenteritis). It follows the **2024 ADA-led consensus**: hold insulin if K < 3.5 (the case notes
  the older 3.3), add dextrose below 250, bicarbonate only if pH < 7.0, and resolution = ketones < 0.6
  plus pH ≥ 7.3 or HCO3 ≥ 18. Severe by HCO3 8 / BHB 6.2 (pH 7.22). Seven-item differential, `orderValue`
  necessity lists, 25 treatment options rated correct/acceptable/suboptimal/harmful, `requiresResult`
  K ≥ 3.5 on insulin, and topic ids from the topic DB (diabetic-ketoacidosis, acid-base-disorders,
  hyperkalemia, ...).
- An independent medical-accuracy reviewer subagent checked it: 1 must-fix (CBC differential summed to
  104%) and 9 should-fix items (2024 fluid rates, phosphate wording, K-now rated harmful, pancreatitis 2-of-3
  criteria, urine pH, order ratings, dextrose step-down, severity text). **All were applied.**

**Testing notes**
- In dev, `window.game` is the Phaser game. To jump straight in: start `ImFloor`, set
  `scene.state.assigned = true`, then call `talk()` on the interactable whose name includes "Dana".
- When the browser pane is hidden the game runs at 1-15 fps, and the pane's instant key presses are
  shorter than one frame, so Phaser misses them on the floor. Dispatch keydown, wait ~250 ms, then keyup.
  The chart's keys are DOM events and work fine.
- If another session's Vite server already runs on port 5173, a second one refuses to start; the
  browser pane can just open http://localhost:5173/.

## Next
**M3: Case engine.** Formalize the draft case shape into `content/schema/case.schema.json` plus a
validator script. Add the scoring config and Clinical Evaluation Score from the encounter state, the
present-to-attending flow, debrief MCQs, and the shift summary. Open questions for the designer:
- Should the debrief show the `teach` notes for missed pertinent questions?
- Should a shared treatments catalog replace per-case options?
