# Handoff

## Last session (2026-12-01 / 02)
- **M0 complete.** Vite 8 + Phaser 4.2 + TypeScript 7; title screen → placeholder scene.
- Repo: https://github.com/sj190/med-student-simulator (public). Live: https://sj190.github.io/med-student-simulator/
- Every push to `main` rebuilds and redeploys (`.github/workflows/deploy.yml`, ~1 min).
- Commits use the designer's GitHub noreply email (repo-local git config).
- Known: Actions warns that checkout/setup-node v4 run on a deprecated Node 20 runtime; harmless for now —
  bump action versions when convenient.

## Next
M1 — IM floor overworld: placeholder tileset + Tiled map (hallway, nurses' station, 3 patient rooms),
player movement, attending NPC + dialogue box, patients in rooms.
