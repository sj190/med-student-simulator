# Handoff

## Latest (2026-12-24): the "!" over a student with a question stays put (published)
- While the player walked, the sign jumped to the top edge of the map and back. The bobbing moved its position,
  and it was only put back over the student while the player stood still.
- Now the bobbing moves the drawing's anchor (`makeAlert` in `FloorScene.ts`) and the sign follows the student in
  every frame (`followAlert` in `randomEvents.ts`). Checked in the lobby after "Not right now", after leaving the
  case halfway and after coming back; also a street emergency and a ward attending.

## 2026-12-21: pause menu, opened with P (published)
- P or the pause button (top-right) opens it while walking, in a conversation and in a patient case
  (`src/ui/PauseMenu.ts`, `pause.css`). It stops the scenes underneath. Texts: `ui.json` → `pause`; keys: `settings.json` → `pause`.
- In it: sound levels, change your look, send feedback, how to play, full screen, text speed, screen flash on/off,
  save status (and sign in), "Step away from case" (in a case) and "Back to title screen" (when not in a conversation).
- Esc never opens it (designer's choice: one key that works in and out of full screen, where the browser takes Esc).
  Esc closes the menu when it is open, leaves a case, closes the small menus, and picks "not now" on a question.
- Text speed and screen flash are kept per browser (`src/systems/preferences.ts`), like the sound levels; not in the save.
- Not tested: the Full screen button (the test browser refuses full screen).

## 2026-12-21: title screen no longer shakes (published)
- On the website the game opened with scrollbars for a moment, jumped, and stayed about 27 px too small.
  `index.html` now never shows scrollbars and the canvas is a block element. Checked at 12 frame sizes.
- The title's background stands still, centred on the hospital doors. The slow pan could only move one whole
  pixel at a time (judder), and Phaser's rounding made the "For education only" line hop by a pixel.
  If the pan ever comes back, keep the camera's scroll on whole pixels.

## 2026-12-21: notes reworded
- Public files now say "the private topic list"; how to find and read it is only in `CLAUDE.local.md`.

## 2026-12-21: clearer findings, Emergency Department, random encounters (published)
Published (designer approved).
- **Findings easier to see** on the original-style case-screen patient (stronger colours, darker edges,
  bigger shapes). The plain patient is unchanged, pixel for pixel. New findings: pinpoint pupils
  (`miosis`) and dark red urine (`dark-urine`, with a urinary catheter).
- **Places behind the patient** (`setting` in a case): ward, ED bay, street, campus, lobby. Outside the
  hospital rooms the patient wears their own clothes.
- **Emergency Department** (floor `em`, "ED" in the elevator, and the red EMERGENCY doors on the campus):
  Dr. Priya Raman, 10 beds (2 trauma bays), 10 cases.
- **Random encounters** in the lobby, the campus and the Study Space: 5 emergencies and 3 curbside
  consults. How they work and how to edit them: `docs/EVENTS.md`.
- All 18 new cases were written, reviewed by a second agent and corrected. They are still
  `"status": "draft"` until the designer spot-checks them. Worth reading first: em-toxic-alcohol-01 and
  em-apap-01 (self-harm), ev-consult-refusal-01 (refusing blood while pregnant).
- Fixed along the way: the Chart's vitals table now shows a vital sign first measured later in the case;
  a door or an encounter now counts every tile walked while a key is held; the elevator list fits 10 floors.
- Tested in the browser: all 8 encounters played from start to grade by a script; stepping away and
  resuming, also after a reload; ED doors both ways, elevator, starting a shift, opening a bed case; study
  menu. Not played: a full ED shift with Dr. Raman's questions and the summary.
- Next: more ED cases (target 30) and more encounters.

## Original case-screen patient back (2026-12-21, published)
- The designer compared the two case-screen pictures and chose the original. `characterStyle` in
  `content/settings.json` now picks both the map characters and the case-screen patient
  (`src/art/patient.ts` chooses between `src/art/patient-classic/` and `src/art/patient-detailed/`).
- `patient-classic/` is the original picture restored exactly (checked pixel for pixel against the
  original on 2,001 looks). Added in the same simple style (`body-head.ts`): the 10 newer hair styles,
  hijab, turban, scrub cap, headband, round and square glasses, stubble, mustache, goatee, beard, freckles,
  and eye colour (lower half of the pupil). Under a hijab, turban or scrub cap, the findings drawn on the
  hair (frontal balding, unkempt tufts, singed fringe) are left out.
- `patient-detailed/` is the stage 4 work, unchanged, kept for switching back.
- Published (designer approved).


## Original character style back on the map (2026-12-21, published)
- The designer asked for the characters to look like the original game again, keeping the new maps.
  `src/art/character/classic.ts` redraws the original 16 x 20 figures (big head, flat colours, dot eyes)
  at twice the size, so they fit the 32 px tiles. Every creator option has a simple version: all 14 hair
  styles, head coverings, glasses, facial hair, freckles, eye colour (lower half of the dot eye), outfits,
  stethoscope and badge. Patients in bed use the original drawing too.
- `characterStyle` in `content/settings.json`: `"classic"` (now) or `"detailed"` (the revamp's shaded
  figures, kept in figure.ts / hair.ts / inBed.ts). `npm run validate` checks the value.
- Unchanged: maps and tiles, the case-screen patient and findings, the title screen layout.
- Published (designer approved).


## Graphics revamp finished (2026-12-15, stage 4 merged)
- **All four stages approved and merged to main** (live). The revamp (roadmap M6) is done.
- **Stage 4:** case-screen patient and title screen.
  - The case-screen patient art moved from one big file (`src/art/patientBodyArt.ts`) into
    `src/art/patient/` (now `src/art/patient-detailed/`): one file per body region for the plain body (`body-*.ts`, `room.ts`) and one per
    region for the findings (`findings/*.ts`). `index.ts` explains the layers and drawing order.
  - The picture is now 184 x 204 at full detail (2x). The room, bed and plain patient are redrawn with the
    character toolkit (`src/art/character/paint.ts`), with every hair style, headwear, glasses, facial
    hair, freckles and eye colour from the creator.
  - All 174 visible findings and the bedside equipment are redrawn at full detail. Each was checked
    against its catalog "look" text on light and dark skin, and every finding combination used by a
    real case (550) was rendered and looked over. The finding hooks still receive a half-size
    `legacy` painter (its name is historical); they all draw on its `.canvas` at full size.
  - Changes in meaning, to match the catalog text: malar rash is a true butterfly sparing the folds;
    angle-closure glaucoma shows a red ring round the cornea (conjunctivitis is red all over);
    Kussmaul breathing is a wide-open mouth, tachypnea parted lips; Raynaud shows white fingertips
    with two dusky blue; BiPAP (full-face) and CPAP (nose-only) masks now differ; the chest drain's
    chambers read suction / water seal / collection; casts, splints and the rotated leg replace the sock.
  - For the designer to look at: arm slings hold a straight forearm (the arm pose is fixed); a cervical
    collar hides JVD in the one case that has both; one case pairs a face mask with a laryngectomy
    stoma (oxygen would normally go to the stoma); square glasses partly hide ptosis.
  - Title screen: shows the campus behind the title, slowly panning, with the player's student at the
    hospital doors.

## Stage 3 (2026-12-15, merged): every floor's own tiles
- Every floor's own tiles redrawn at 32px
  (lobby 56, campus 67, study 13, IM 9, surgery 63, OB/GYN 39, psych 66, neuro 38 plus two wall
  pictures, peds 52 plus the aquarium, FM 48). Shared outdoor tiles (`scripts/lib/outdoor-art.mjs`)
  and the aquarium (`aquariumSceneHD`) redrawn too; `pictureArtHD` paints multi-tile pictures at
  32px. No tile is drawn on the old 16px grid any more (`npm run maps` would list it).
  - Map layouts unchanged (every .tmj identical). All 10 floors load in the browser without errors.
  - Small visible changes: lobby café chairs now face their tables; the hospital's upper entrance
    tiles show the sliding doors open (matching the lower tiles); the OB nursery window is framed
    inside the wall instead of covering it.
  - Known, older: on the surgery (green) and OB (rose) walls, shared wall pieces like the gas panel
    and the lower window have no coloured band, so the band has small gaps.

## Stage 2 (2026-12-15, merged)
- **Shared hospital tiles:** all 47 remaining shared hospital tiles redrawn at
  32px in `scripts/art/hospital-hd-more.mjs`: carpet, supply and break-room floors, ceiling light,
  signs, cork board, whiteboards, way-finding arrow, elevator (2x2) and call button, desks, office
  chair, printer, coffee, bookshelves, carts, wheelchair, waiting chairs, linen cart, supply racks,
  reception counters, wet-floor sign, workstation on wheels, vending machine, fridge, kitchen
  counter, sink, microwave, break table and chairs, couch, water cooler. Every shared tile is now 2x.
  Floor-specific tiles (`scripts/floors/*.mjs`) are still the old art, enlarged: that is stage 3.
- Checked: tile sheets, whole-floor renders of lobby, IM and study; build and validate pass.

## Stage 1 (2026-12-15, merged): graphics revamp at 2x
The designer asked for a full art revamp. The plan has 4 stages, each approved by the designer before the
next (ROADMAP M6). Stage 1 was first built at 3x (48px tiles); the designer then chose **2x (32px tiles)**
instead, and everything was redrawn at 2x. Stage 1 waits for the designer's approval. **Don't merge to
main until they approve.**
- **Engine at 32px tiles.**
  - The game draws at 640x360 with `cameraZoom` 1, so the view is still about 20x11 tiles.
  - `src/systems/view.ts`: screens call `useLogicalView()` (title, HUD, dialogue, encounter, summary,
    elevator, study menu, creator). At 640x360 its zoom is 1; it only matters if the resolution changes.
  - `TILE = 32` and `PX = 2` in GridMap.
  - Tile scripts: `T = 32`. Old 16px drawings still work (each pixel drawn 2x2); `hd(...)` marks new
    full-resolution drawings.
  - Maps rebuilt with identical layouts.
- **New characters**, in `src/art/character/`, which replaces characterArt.ts.
  - 32x48 frames in four directions with a walk cycle.
  - Shapes are filled with automatic outline and light from the top-left.
  - New options: 14 hair styles, head coverings (hijab, turban, scrub cap, headband), eye colour,
    glasses, facial hair, freckles, 8 outfits, stethoscope, ID badge.
  - Allowed ids are in `src/content/styles.ts`. `toAppearance` fills defaults, so old saves and all
    case files keep working. The case schema accepts the new fields.
  - Patient-in-bed and the "!" marker were redrawn.
- **Creator**: rows for every new option. Rows that don't apply are hidden (hair style under a hijab
  or turban, covering colour, bottom colour for a dress). "Random" keeps add-ons rare.
- **Sample tiles** (`scripts/art/hospital-hd.mjs`, helpers in `scripts/lib/hd.mjs`):
  - floors, walls, doors and shading;
  - window, monitor, gas panel, picture, sanitizer, clock;
  - bed, IV pole, curtain, sink, chair, bedside table, plant, bins.
  - Everything else is still the old art, enlarged.
- `docs/ART.md`: the style guide and how to add hair styles, outfits and tiles.
- **Checked in the browser:**
  - at 3x: every floor, a shift, dialogue, a case, the attending portrait, elevator, study menu, creator;
  - after the switch to 2x: the IM floor with a patient in bed, the creator; build and validate pass.
  - Not opened: the summary screen.
- **Testing tips:**
  - The browser pane's key presses didn't reach the floor scene. Dispatching KeyboardEvents on
    `window` from page JavaScript works.
  - `node scripts/render-map.mjs im out.png 1 --clean` draws a whole floor for a close look.

## Earlier (2026-12-15): doorways, presentation button, fresh maps, feedback form
- Doorways: a `door-header` (wall top) and `door-lintel` (beam and posts) on the Above layer, so
  characters walk under the frame. Every `f.door()` gets them; maps rebuilt.
- The last attending question's button says "Review answers" (`encounter.json` → `presentFinish`).
- Maps and tiles load with `?v=<build stamp>` (`__BUILD__` in vite.config.ts). Players no longer get
  old cached maps (or new maps with old tiles) right after an update.
- **Character creator** (`CreatorScene`, DESIGN §7): opens on first play (no `progress.appearance` yet) and
  from "Change your look" on the title screen. Choices are in `content/characters/creator.json`, checked by validate.ts.
  The look is saved with progress. Older saves have no look, so returning players get the creator once.
- **Feedback form** (docs/FEEDBACK.md): speech-bubble button → type, message, optional email, and
  where the player is (floor, case, question, commit `__COMMIT__`). It posts to a Google Form.
  Connected to the designer's Google Form (responses go to their Google Sheet); a test report was accepted.

## Last session (2026-12-11): saving progress + website bridge
Progress now saves and loads (docs/SAVES.md). Pushed.
- `progress.ts`: `snapshotProgress` / `restoreProgress` (versioned, `SAVE_VERSION = 1`), plus
  `ShiftState.toJSON/fromJSON` and `EncounterState.fromData`. The game reopens on the last floor.
- `saves.ts`: on its own page, saves to localStorage (`mss:save`). Framed by a site in
  `settings.saves.parentOrigins` (medprepmasters.com, localhost:3000), it talks to that page with
  postMessage, and the page keeps the save (account or device). Autosaves after changes, on floor
  change and when the page is hidden.
- Title screen waits for the save, then shows where progress goes, with a Sign in link for website
  guests. `SaveToast` shows save problems in game.
- Tested in the browser: standalone save → reload → shift and answers restored; framed in a stand-in
  parent page on localhost:3000 (handshake, guest and signed-in loads, saves, sign-in request, newer
  version blocks saving). Not yet tested on the real website (its side is built, not deployed).
- The website session (MedPrepMasters, cloud) embeds the GitHub Pages build in an iframe on its Games
  page and stores saves in a Supabase `game_saves` table. Each push here goes live there.

## Earlier session (2026-12-10): Study Space (floor 8)
A new top floor for custom study sessions. Committed and pushed (2026-12-11).

**What it is**
- Floor 8 in the elevator: the Commons hallway and a Study Hall with 12 computer carrels (own tiles in
  `study-props.png`, map by `scripts/floors/study.mjs`). A study coordinator, a student and a resident
  stand around; two things to look at (`content/dialogue/study-world.json`). A VR Sim Lab was built
  first and then removed at the designer's request (the pods did the same as the computers).
- Sit at a carrel (Space) -> the **session menu** (`StudyMenuScene`, a DOM overlay
  like the elevator): shelf / organ system / subject buttons (any number; none = all), live match counts,
  number of cases (5/10/20/all), unseen first, random order, attending's follow-up questions. The menu
  reopens with the last choices.
- The session (`runStudySession` in `src/systems/study.ts`) opens the cases one after another on the
  encounter screen (place = "Case 3 of 10"). The finished screens get study buttons ("Continue: Dr. X's
  questions" / "Next case" / "End session"; `EncounterFinish` in `EncounterScene.ts`). Leaving a case
  early asks: back to the case / skip / end. Then the shift summary screen with study words
  (`SummarySceneData.text`). It reuses `ShiftState` for scoring.
- **Counting (decided here, see DESIGN 6b):** sessions are kept in `progress.study`, never in a floor's
  shift results. Cases opened in a session count as "seen" (`progress.history`).
- **Data:** `content/study/study.json` (systems list, subjects = question kinds, sizes, defaults);
  `content/study/case-systems.json` (each case -> systems). The systems were suggested by the new
  `npm run case-systems` (topic votes from the local topic index) and 5 were hand-fixed (PE, Kawasaki,
  lithium, amebic abscess, burns). Not every suggestion has been checked by a person.
- **Shared code changed:** floor kit (`kind: 'study'`, `f.station()`), map check (study maps need an
  elevator and a station; stations only on study maps), `validate.ts` (Study Space section, study floor
  checks), `ShiftInfo.attending` is now optional, elevator list spacing tightened so 9 floors fit,
  `music.json` has a `study` variant.
- Checked: `npm run validate` 0 errors, `npm run build` passes, every other map rebuilt unchanged, and a
  session played in the browser (menu, filters, keyboard, case -> follow-up -> next case -> pause ->
  end -> summary, objective line, elevator).

**Known gaps**
- Systems per case are machine suggestions; the designer should skim `content/study/case-systems.json`.
- No "Biostatistics" or "Multisystem" case yet, so those buttons are hidden (they appear once a case has them).
- A session can't be left mid-way and resumed later: it always ends with "End session" or the summary.

## Earlier session (2026-12-10): case pools filled (M7)
Every floor now has its full case pool: IM 60, Peds 40, OB/GYN 30, Surgery 30, Psychiatry 30,
Neurology 30, Family Medicine 30 (250 cases). Commits `Case pools batch 1` to `batch 186`, plus an
attending-name fix. Committed, **not pushed**.

**What was done**
- Each case was written by the `case-author` agent and checked by an independent `case-reviewer`.
  Problems went back to the author. A new or rewritten question, or a changed answer, got a second
  review.
- All cases are still `"status": "draft"` until the designer spot-checks them. In
  `docs/CASE-PLAN.md` every case is `reviewed`, except one spare row (`peds-pku-01`, planned, not
  needed: Peds is already at 40).
- Many new findings were drawn in the case-screen patient art (now `src/art/patient-classic/` and `src/art/patient-detailed/`) and listed in
  `content/catalog/findings.json`. Each was checked in the game.
- Labs and tests were added to the catalogs as cases needed them.
- Presentation intros now name the floor's own attending. Before, 89 intros named Dr. Hale (the IM
  attending) or a Dr. Okafor who doesn't exist.
- `npm run validate` shows 0 errors. The warnings are coverage.csv ones (topics no case covers yet).
- A full playthrough was done in the browser for at least one new case per floor.

**Known gaps (not fixed)**
- **Lab reference ranges:** there is no newborn Hb range, and bilirubin and reticulocyte ranges are
  adult-only.
- **Catalog entries still missing:** galactomannan, copeptin, Legionella urine antigen, MRSA nasal PCR,
  Schirmer test, nailfold capillaroscopy. Maddrey and MELD scores are written out in the text.
- **Art wishlist (cases use the nearest finding for now):**
  - Equipment and supports: walking boot, wheelchair, walker, cooling packs, BP cuff, sputum cup,
    high-flow nasal cannula, OG tube.
  - Body and skin: enlarged spleen, papules on the chest, enlarged skull, prone position, nail
    pitting, dactylitis, erythromelalgia, facial plethora, salt-and-pepper skin, sunken eyes,
    blisters on the thighs.
  - The endotracheal-tube drawing always has the eyes closed.
- **Chorea:** shown only as a still finding. Real movement would need EncounterScene code.
- **Two planned cases were not written** because an automated safety check blocked them:
  `neuro-meningitis-01` and `surg-bladder-ca-01`. Other cases took their places.
- **Eight older questions have 6 options** (allowed: 4-6): fm-osteoporosis q6/q7, im-as q4,
  im-sarcoid q6, neuro-alzheimer q3, ob-torsion q3, psych-aspd q2, surg-clabsi q1.

## Next
- **Designer:** try the Study Space (floor 8) and skim the organ systems in
  `content/study/case-systems.json`.
- **Designer:**
  - Spot-check cases (start with one per floor) and write the humor.
  - Then mark checked cases ready.
  - Decide whether opening a case and leaving counts as "seen" (now: yes).
- **Designer (art):** the stage 4 notes above list four things to look at (sling pose, collar + JVD,
  face mask + laryngectomy case, glasses over ptosis).
- **M5:** a save-code export (the creator and saving are done, docs/SAVES.md).
- **Small:**
  - The `case-author` agent description still asks for a "room/patient". It only needs the
    rotation and patient now.
  - Future case ideas: infant SVT, uremic pericarditis.

## Earlier session (2026-12-07): elevator, 7 hospital floors, 10-patient shifts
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
