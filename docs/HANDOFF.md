# Handoff

## Last session (2026-12-01)
- Title set: **Med Student Simulator**. Physical Exam menu confirmed.
- M0 mostly done: git repo, Vite 8 + Phaser 4.2 + TypeScript 7 scaffold, title screen → placeholder scene.
  Runs locally (`npm run dev`, or the "game" entry in `.claude/launch.json`); `npm run build` passes.
- `.github/workflows/deploy.yml` publishes `dist/` to GitHub Pages on push to `main`.
- Project stays in OneDrive for now.

## Blocked on
- GitHub: CLI (`gh`) not installed; designer has a GitHub account. Plan: install `gh` (winget), designer runs
  `gh auth login`, then create a public repo, enable Pages (source: GitHub Actions), push.
- No git identity set and nothing committed yet. Use the designer's GitHub **noreply** email for commits
  (repo is public).

## Next
Finish M0 (GitHub), then M1 — IM floor overworld.
