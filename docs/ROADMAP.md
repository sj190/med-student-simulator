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
- [x] Script: build `content/topic-index.csv` from the topic database (`npm run topic-index`); `npm run coverage` builds `coverage.csv`
- [x] `case-author` and `case-reviewer` agent definitions (`.claude/agents/`)
- [x] First 3 IM cases written, reviewed, playable (DKA, pulmonary embolism, gallstone pancreatitis + cholangitis)

## M5 — Player
- [ ] Character creator (skin tone, hair, clothes) with layered sprites
- [ ] Local save/load + save-code export/import

## M6 — Art pass
- [ ] Sprites/tiles based on the designer's sketches

## Later
- Remaining rotations (Surgery, OB/GYN, Psych, Neuro, Peds, FM) and the campus map
- Disease Index, shelf grades + transcript
- Side characters and storyline
- Mini-games
- Optional accounts / cloud saves
