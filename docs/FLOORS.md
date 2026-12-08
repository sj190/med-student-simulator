# How to add a hospital floor

One floor per shelf exam. Every floor uses the same game code (`src/scenes/FloorScene.ts`): a floor is
just **a map + a floor config + the attending's lines**. No code is copied per floor.

| Floor id | Name | Level (elevator) | Case pool |
|---|---|---|---|
| `fm` | Family Medicine | 1 | `content/cases/fm/` |
| `peds` | Pediatrics | 2 | `content/cases/peds/` |
| `obgyn` | OB/GYN | 3 | `content/cases/obgyn/` |
| `surgery` | Surgery | 4 | `content/cases/surgery/` |
| `im` | Internal Medicine | 5 | `content/cases/im/` |
| `neuro` | Neurology | 6 | `content/cases/neuro/` |
| `psych` | Psychiatry | 7 | `content/cases/psych/` |

## Files you create (and only these)

For a floor with id `<id>`:

1. **`scripts/floors/<id>.mjs`**: draws the floor's own tileset and builds its map. Start from a copy of
   `scripts/floors/surgery.mjs` (the template). Running it (`node scripts/floors/<id>.mjs`) writes
   - `public/assets/maps/<id>-floor.tmj` (the map) and
   - `public/assets/tiles/<id>-props.png` (the floor's own tiles),
   then checks the layout and prints any `ERROR` / `warning`. Fix every error.
2. **`content/floors/<id>.json`**: the floor config (copy `content/floors/surgery.json`): `id`, `name`,
   `level`, `rotation` (= the id), `map` (= `<id>-floor`), `accent` (the floor's colour, `#rrggbb`),
   `description` (a few words for the elevator), and the `attending` (`id` must be `"attending"`,
   `name`, `shortName`, `dialogue` = `<id>-attending`, `appearance`: skin, hair style
   `short | long | bun | buzz` + colour, shirt, pants, shoes, coat `short | long | none`).
3. **`content/dialogue/<id>-attending.json`**: the attending's lines (copy
   `content/dialogue/surgery-attending.json`; every key needs at least one line). Plain and
   functional: **no jokes** (the designer writes the humour). Original names; no NBME text.

Then run `npm run validate`: it checks the config, the dialogue keys and the map again.

## Shared files: do not edit

These belong to everyone. If your floor needs a change in one of them, don't make it: report it.

- `scripts/tile-catalog.mjs`, `scripts/make-tilesets.mjs` and the shared PNGs
  `public/assets/tiles/hospital-structure.png` / `hospital-props.png` (append-only, changed by the main session)
- `scripts/lib/*` (pixels, floor kit, map check), `scripts/make-floors.mjs`
- `content/floors/elevator.json` (which floors the elevator shows), `content/settings.json`
- every other floor's files, everything in `src/`, `content/cases/`, catalogs, schema, `docs/` (except
  notes you are asked to write)

## The map

Use the floor kit (`scripts/lib/floor-kit.mjs`; its header lists every helper). Coordinates are tiles.

**Required** (the map checker catches most mistakes):
- **10 beds**, numbered 1-10, each placed with `f.bed(x, y, { bed, place })`: 1 tile wide, 2 tall,
  head on top (the patient sprite is drawn lying on it). `place` is what the game calls the bed
  ("Room 4", "Room 2B", "Bay 3"); every place is different. 10 single rooms or 5 double rooms, or
  bays: whatever suits the floor.
- **An elevator**: `f.elevator(x, faceY)` puts 2-wide doors in a wall face (rows `faceY`, `faceY+1`),
  a call button to the right, a sign to the left, and the arrival spot below the left door.
  Put it near the attending's room. Leave `x-1` and `x+2` as plain wall face.
- **The attending**: `f.attending(x, y, 'down')` in a workroom (or the floor's equivalent: team room,
  clinic office, charting room).
- **A start spot**: `f.start(x, y)`, usually in front of the attending.
- Everything reachable on foot from the elevator; something walkable next to every bed and the
  attending; the tile on each side of every door left free.

**How walls work (3/4 view).** Start with `f.solid()` (everything is wall top, `cap`), then carve.
A wall you look at from the south shows a 2-row **face** (upper + lower) under its cap row:
- `f.room({ x0, x1, y0, y1, floor })`: north wall face on rows `y0`, `y0+1`, floor from `y0+2` to `y1`.
- `f.door(x, capY, floor)`: a doorway through a 3-row wall (cap row `capY`, face rows below it).
- `f.faces(x0, x1, y)` + `f.open(x0, y0, x1, y1, floor)` for hallways and open alcoves.
- Rooms are separated by one `cap` column. A typical floor (IM, Surgery) uses these rows:
  `0` cap · `1-2` north room faces · `3-7` north rooms · `8` cap · `9-10` hallway wall face ·
  `11-14` hallway · `15` cap · `16-17` south room faces · `18-22` south rooms · `23` cap (H = 24).
  You don't have to copy it: an L-shaped ward, a circular nursing pod or a clinic with exam rooms
  is welcome, as long as the wall rules hold.
- Size: about 40-80 tiles wide, 20-30 tall. The camera shows about 20 x 11 tiles at a time.
- Finish with `f.autoShade()` (soft shadows under walls), `f.lights(...)` on hallway rows,
  `f.label(text, cx, ty, tw)` for room signs (on cap rows), then `f.write()`.

## Tiles and style

- **Shared tiles** (by name): structure (`'hall'`, `'room-floor'`, `'cap'`, `'face-upper'`,
  `'window-upper'`, `'face-clock'`...) as plain strings; shared props with `'bed-head'`, `'sink'`,
  `'plant'`... in `f.prop(x, y, name)`. Lists: `scripts/tile-catalog.mjs`.
- **Your floor's own tiles** go in your own sheet: the `TILES` list (`[name, blocks?]`) and `ART`
  drawings in your `scripts/floors/<id>.mjs`; place them with `f.F('name')`. Floors, wall faces
  (any wall tile that isn't a cap gets shading automatically), wall decorations and props can all be
  own tiles. Once committed, only **append** to `TILES` (maps store tile numbers).
- **Visual identity**: each floor gets at least its own floor tile(s), its own wall colour (a lower
  wall face with a coloured wainscot, like Surgery's `surg-face-lower`), and 8+ signature props.
- **Style rules** (match the shared tiles):
  - 16 x 16 px tiles, top-down "3/4 view": tall things show their front; walls show cap + face.
  - Light from the **top-left**: lighter top/left edges, darker bottom/right edges, soft drop
    shadows down and to the right (`d.shadow()`; `d.r(..., '#000000', 0.15)` for shade).
  - Palette: the shared `C` colours in `scripts/lib/pixels.mjs` plus a few floor accents of
    similar brightness and saturation. No pure black outlines (use `C.ink` or a darker shade).
  - No text or letters in tiles (signs are `f.label`). All art original: no characters, logos or
    assets from existing games or real hospitals.
  - Check your sheet by eye: `PREVIEW_DIR=<folder> node scripts/floors/<id>.mjs` also writes a 4x
    enlarged `<id>-props-x4.png` there.

## Cases

Don't write cases when building a floor. Until a floor's pool (`content/cases/<id>/`) has cases, its
beds show "case coming soon" patients. Pools are filled in batches later (see `docs/ROADMAP.md`).

## Registering a floor (main session only)

Add the id to `content/floors/elevator.json` (the order is the order in the elevator menu, top to
bottom), run `npm run maps` and `npm run validate`, then ride the elevator there in the browser.

## Looking at a floor without the game

`node scripts/render-map.mjs <id> <out.png> [scale]` draws the whole map to a PNG (red boxes = beds,
yellow = attending, green = start, blue = elevator and arrival spot). Use a folder outside the repo
for the output.
