# Handoff

## Last session (2026-12-07): elevator, 7 hospital floors, 10-patient shifts
The game now has one floor per shelf exam, connected by an elevator: Family Medicine (1), Pediatrics (2),
OB/GYN (3), Surgery (4), Internal Medicine (5, start), Neurology (6), Psychiatry (7). Each floor has its
own layout and tiles, its own attending, an elevator and 10 beds. Checking in with the attending starts
a 10-patient shift drawn from that floor's case pool; the student can end a shift early. Only IM has
cases so far (3), so IM shifts are 3 real patients + 7 "case coming soon"; other floors show 10
placeholders. Committed, **not pushed** (each push redeploys the public site, so ask the designer first).

**How it fits together**
- A floor = `content/floors/<id>.json` (name, level, accent colour, case pool = `rotation`, attending)
  + `content/dialogue/<id>-attending.json` + a map built by `scripts/floors/<id>.mjs`.
  `content/floors/elevator.json` lists the floors in the elevator. How to add one: `docs/FLOORS.md`.
- Map scripts use the floor kit (`scripts/lib/floor-kit.mjs`: rooms, doors, elevator, beds, spawns,
  shading, write) and `scripts/lib/pixels.mjs` (palette, drawing, PNG). Each floor's own tiles live in
  its own sheet `public/assets/tiles/<id>-props.png` (tile numbers from 513); the shared sheets
  (`hospital-structure`, `hospital-props`, from `scripts/tile-catalog.mjs`) are append-only and start
  at fixed numbers (1, 257). `npm run maps` rebuilds every tileset and map.
- `scripts/lib/map-check.mjs` checks every map (10 beds numbered 1-10 with place labels, elevator,
  start/arrival spawns, attending, everything reachable from the elevator). It runs when a map is
  written and in `npm run validate` (which also checks floor configs and dialogue keys).
  `node scripts/render-map.mjs <id> <out.png> [scale]` draws a whole map to a PNG.
- `src/scenes/FloorScene.ts` runs every floor (`scene.start('Floor', { floorId, arrival })`). It loads
  the map, then the tilesets the map names. Talking to the attending: first meeting = greeting + shift
  start; during a shift = present (choice: present / end early / not now) or reminder (choice: keep
  working / end early, then a confirmation); no shift = "start a shift / see last summary / not now".
- `src/systems/casePool.ts`: `poolFor(floor)`, `pickCases` (unseen first, no repeats), `drawShift`
  (cases into random beds, placeholders from `content/characters/placeholder-patients.json`),
  `CaseHistory` (seen case ids; `toJSON`/`load` for M5). A case counts as seen when its patient is
  first talked to.
- `src/systems/progress.ts`: everything kept between floors: the case history and, per floor, met
  attending, shift count, the current/last `ShiftState`, past results. Riding away mid-shift keeps it.
- `src/systems/ShiftState.ts`: only patients with a case count; `finish(endedEarly)` grades finished
  patients (partly presented ones on the questions answered; `caseScore(..., presentCount)`).
- `src/scenes/ElevatorScene.ts`: the floor menu (DOM overlay): Up/Down, number keys, Enter, Esc.
- `DialogueBox.choose(lines, options, cancelIndex)`: answers shown next to the last line.
- `PatientInfo` now has `bed` + `place` ("Room 4", "Room 2B", "Exam 3"); shift files are gone.

**Testing notes**
- In dev, `window.game` is the Phaser game; `game.scene.getScene('Floor')` is the floor. Its private
  `talkToAttending()` runs a talk; the dialogue box is `floor.hud.dialogue` (`advance()`, and while
  answers are showing, `select(i)` then `advance()`).
- When the browser pane is hidden the game runs at 1-15 fps: transitions take several seconds.
- Another session's dev server may already hold port 5173; the browser pane can open it directly.

## Next
- Designer: play the floors; decide whether opening a case and leaving counts as "seen" (now: yes).
- M7 case pools (batches of ~10 per floor with `case-author` / `case-reviewer`): targets IM 60, Peds 40,
  others 30; launch goal 20 per floor.
- M5: save `progress` (case history + floor shifts) and the character creator.
- Small: the `case-author` agent description still asks for a "room/patient"; cases now go to a floor's
  pool and beds are drawn at random, so it only needs the rotation and patient.
