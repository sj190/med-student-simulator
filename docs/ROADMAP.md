# Roadmap

Each session takes the next unchecked item, ends with a playable build + commit + updated `docs/HANDOFF.md`.

## M0 — Project setup
- [x] Project folder: staying in OneDrive for now (move if syncing causes file-lock errors)
- [x] git init, `.gitignore` (node_modules, dist, CLAUDE.local.md)
- [x] Vite + Phaser 4 + TypeScript scaffold; "hello world" scene runs locally
- [x] Deploy to GitHub Pages → https://sj190.github.io/med-student-simulator/

## M1 — IM floor (overworld)
- [x] Placeholder tileset + Tiled map of the IM inpatient floor (hallway, nurses' station, 3 patient rooms)
- [x] Player movement (4-direction, grid-aligned), collisions, camera follow
- [x] IM attending NPC + dialogue box system
- [x] Patient NPCs in rooms; interact prompt

## M2 — Encounter screen
- [x] Battle-style transition (flash + wipe) on first patient interaction; short fade on revisits
- [x] Question-based encounter: opening stem, 5-7 NBME-style questions (one try, every option explained), reveals that evolve the case
- [x] Layout: full-body patient + vitals + progress on the left; question panel / read-only Chart on the right
- [x] Full-body patient art with a reusable, data-driven findings overlay set (`content/catalog/findings.json`)
- [x] Sample case rewritten in the new format (DKA, `content/cases/im/im-dka-01.json`, medically reviewed)
- [x] Per-question results recorded for M3 scoring

## M3 — Case engine
- [x] Case JSON Schema + validator script (`content/schema/case.schema.json`, `npm run validate`, runs before every build)
- [x] Clinical Evaluation Score from question results + scoring config (`content/scoring.json`; harmful-option penalty)
- [x] Present-to-attending flow with Dr. Hale, 2-3 extra high-yield debrief questions, shift summary with grade
- [x] Floor/shift/attending logic data-driven (`FloorScene` + shift id; shift file -> attending, dialogue, patients)

## M4 — Content pipeline
- [x] Script: build `content/topic-index.csv` from the private topic list (`npm run topic-index`); `npm run coverage` builds `coverage.csv`
- [x] `case-author` and `case-reviewer` agent definitions (`.claude/agents/`)
- [x] First 3 IM cases written, reviewed, playable (DKA, pulmonary embolism, gallstone pancreatitis + cholangitis)

## M4.5 — Hospital floors
- [x] Elevator with a floor-select menu; break room next to the IM workroom
- [x] Data-driven floors (`content/floors/<id>.json` + map script with its own tileset; `docs/FLOORS.md`)
- [x] 10-bed shifts drawn from each floor's case pool (unseen cases first), placeholders for empty beds
- [x] End shift early with a partial grade
- [x] Floors: IM (converted), Surgery (template), OB/GYN, Psychiatry, Neurology, Pediatrics, Family Medicine

## M4.6 — Sound
- [x] Original synthesized soundtrack (title, floor + per-floor variations, encounter, summary jingle) and sound effects, all as editable data in `content/audio/` (`docs/AUDIO.md`)
- [x] Mute / music / sound levels (M, - =, [ ]; speaker button), remembered per browser

## M4.7 — A bigger world
- [x] Lobby (start of the game): information desk, café, gift shop, waiting area, floor directory
- [x] Outdoor campus through the lobby doors: courtyard, fountain, School of Medicine and library (locked for now)
- [x] People on every floor who stand, pace or wander and say a line (`content/dialogue/<floor>-world.json`)
- [x] Things to look at (boards, windows, locked doors); lit floor-number display over each elevator
- [x] Surgery OR viewing gallery and surgical family waiting
- [x] Signature spaces on every ward: OB/GYN nursery window, Peds aquarium, Psych Quiet Garden, Neuro scan wall and EEG screen, FM community board and eye chart, IM city window and thank-you board; lobby Information sign
- [ ] Designer: write/replace the people's lines (and any humour) in the world files
- [ ] Open the School of Medicine and the library (classes, studying)
- [x] Study Space (floor 8): study computers and VR sim pods; custom sessions by shelf, organ system and
  subject, cases back to back, session summary (`content/study/`)
- [ ] Designer: check the organ systems suggested for each case (`content/study/case-systems.json`)

## M4.8 — Emergency Department and random encounters
- [x] Emergency Department (ground floor, own entrance from the campus), 10 cases (reviewed)
- [x] Random encounters in the lobby, campus and Study Space: 5 emergencies, 3 curbside consults (`docs/EVENTS.md`)
- [x] Case-screen findings easier to see in the original style; places behind the patient (ED bay, street, campus, lobby)
- [x] Gate: designer approved (published)
- [ ] More ED cases (target 30) and more encounters

## M5 — Player
- [x] Character creator (skin tone, hair, clothes): opens on first play, "Change your look" on the title screen
- [x] Autosave and load: this browser on its own, or the website's account/device save when framed (docs/SAVES.md)
- [x] Pause menu (Esc, P or the pause button): sound, look, feedback, help, text speed, screen flash, full screen, title screen
- [x] Gate: designer approved the pause menu (published)
- [ ] Save-code export/import

## M6 — Art pass (2x pixel art, 32px tiles; docs/ART.md) — done
- [x] Stage 1: engine at 32px tiles / 640x360 (first built at 3x, then switched to 2x); new characters (14 hair styles, head coverings, face details, outfits, coat, stethoscope, badge) and creator rows; sample room (IM patient room + hallway tiles)
- [x] Gate 1: designer approved the 2x style (stage 1 merged to main)
- [x] Stage 2: the rest of the shared hospital tiles (scripts/art/hospital-hd-more.mjs)
- [x] Gate 2: designer approved stage 2 (merged to main)
- [x] Stage 3: each floor's own tiles (scripts/floors/*.mjs), about 470 tiles
- [x] Gate 3: designer approved stage 3 (merged to main)
- [x] Stage 4: case-screen patient (src/art/patient-detailed/, 184x204, every look option) and all 174 findings; title screen over the campus
- [x] Gate 4: designer approved stage 4 (merged to main; M6 done)
- [x] After M6: the designer chose the original style for characters and the case-screen patient (characterStyle "classic"; the detailed art is kept)

## M7 — Case pools (content, in batches)
Batches of ~10 cases per floor: `case-author` drafts from target topics, `case-reviewer` checks,
fix, designer spot-checks, `npm run coverage`. Targets: IM 60, Peds 40, OB/GYN 30, Surgery 30,
Psych 30, Neuro 30, FM 30; launch goal 20 per floor. New findings/catalog entries as cases need them.
- [x] Batch 1: 10 per floor
- [x] Batch 2: 20 per floor (launch goal; all reviewed, still status "draft" awaiting designer spot-checks)
- [x] Batch 3+: up to the targets: IM 60, Peds 40, the others 30 (250 cases, all reviewed, still "draft")
- [ ] Designer spot-checks (cases stay `"status": "draft"` until checked)

## Later
- A wider campus (more buildings, a way between them)
- Disease Index, shelf grades + transcript
- Side characters and storyline
- Mini-games
- Accounts / cloud saves: the game side is done (docs/SAVES.md); the website (MedPrepMasters Games page) keeps the saves
