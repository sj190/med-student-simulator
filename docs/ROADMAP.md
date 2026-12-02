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
- [x] Encounter layout: portrait, vitals, menu (HPI, Exam, Labs, Tests, Differential, Diagnose, Treat)
- [x] Driven by a sample case (DKA, `content/cases/im/im-dka-01.json`, medically reviewed) loaded from JSON
- [x] Shared catalogs with normal defaults: labs, tests, history question bank, exam (`content/catalog/`)

## M3 — Case engine
- [ ] Case JSON Schema + validator script (formalize the M2 draft shape; today only a console typo check)
- [ ] Treatment catalog (shared options) — M2 keeps treatment options inside each case
- [ ] Differential board logic
- [ ] Clinical Evaluation Score + scoring config
- [ ] Present-to-attending flow, debrief questions, shift summary

## M4 — Content pipeline
- [ ] Script: build `content/topic-index.csv` from the topic database
- [ ] `case-author` and `case-reviewer` agent definitions
- [ ] First 3 IM cases written, reviewed, playable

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
