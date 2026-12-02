# Handoff

## Last session (2026-12-01): M1 done, IM floor overworld
Title screen → **IM inpatient floor** (scene `ImFloor`) with a HUD overlay (scene `Hud`).
Built, played through in the browser (attending → Rooms 1–3 → attending), no console errors. Not pushed yet.

**What exists**
- Map: `public/assets/maps/im-floor.tmj` (Tiled, 28×17 tiles of 16px) + tileset
  `public/assets/tiles/im-floor-tiles.png`. Layers: `Floor`, `Structure` (tiles with property
  `collides=true` block), `Spawns` (objects: `player`, `npc` with `npcId`, `bed` with `room`), `Labels`
  (Tiled text objects = room signs). Open it in Tiled to edit.
  - `scripts/make-tileset.mjs` redraws the placeholder PNG. `scripts/make-im-map.mjs` made the first map
    from an ASCII layout; **don't re-run it after the map is edited in Tiled** (it overwrites).
- Player: grid movement (arrows/WASD; a tap turns in place), camera zoom 2 follows; the camera may go a bit
  past the map edges so the HUD never hides anyone.
- Characters are drawn in code in layers (`src/art/characterArt.ts`: body → clothes → coat → hair → face),
  from an `Appearance` object. M5's creator just builds an `Appearance` and calls `Character.setAppearance`.
- Dialogue box: `src/systems/DialogueBox.ts`, `show(lines)` returns a Promise. Lines in (parentheses)
  are narration with no speaker name.
- **M2 hook:** `startEncounter(ctx, patientId)` in `src/systems/encounter.ts` runs the first time a patient
  is talked to; the floor marks the patient seen when it resolves. Today it shows "coming soon".
- Shift progress (assigned? who's seen) is in memory only: `src/systems/ShiftState.ts`.

**Designer-editable content**
- `content/shifts/im-shift-1.json`: attending + 3 patients (name, room, look, greeting lines)
- `content/dialogue/im-attending.json`, `content/dialogue/ui.json`: all dialogue and HUD text
- `content/characters/player-default.json`: player look; `content/settings.json`: zoom, walk speed, text speed

**Notes**
- In dev, `window.game` is the Phaser game (for testing in the console); not in the public build.
- If another session's Vite server already runs on port 5173, a second one refuses to start; the
  browser pane can just open http://localhost:5173/.
- Actions still warns about Node 20 in checkout/setup-node v4; harmless.

## Next
**M2 — Encounter screen:** replace the body of `startEncounter` with the battle-style transition (flash +
wipe) and an `Encounter` scene (portrait, vitals, menu: HPI, Exam, Labs, Tests, Differential, Diagnose,
Treat) driven by one hard-coded sample case. Resolve the Promise when the player leaves the encounter.
