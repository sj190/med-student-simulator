# Med Student Simulator — medical-education 2D RPG

Browser game (Phaser 4 + TypeScript + Vite) teaching USMLE / NBME shelf content through patient encounters.
The designer is a medical student and does not program: explain choices in plain language, and keep
anything they may edit (cases, scoring numbers, dialogue) in data files, not code.

## Read first
- `docs/HANDOFF.md` — where the last session stopped (read every session)
- `docs/ROADMAP.md` — milestones; work on the next unchecked item
- `docs/DESIGN.md` — game design (read the relevant section only)
- `docs/CONTENT.md` — case pipeline and content rules

## Rules
- Content (cases, catalogs, dialogue, scoring config) lives in `content/` as JSON, never hard-coded.
- **Never copy NBME question text, vignettes or explanations.** Topics may guide us; wording is ours.
- The topic database is read-only. Don't read raw entries into the main session; use the index or an agent.
- Character dialogue and flavor text follow the tone guide in `docs/DESIGN.md` §12 (funny, never at a patient's expense; clinical content stays clean).
- All art is original. Top-down RPG style is fine; no characters, names or assets from existing games.
- This repo will be public: no personal paths, names or emails in committed files (use `CLAUDE.local.md`).
- End each session: game builds and runs, commit, rewrite `docs/HANDOFF.md`, tick `docs/ROADMAP.md`.
