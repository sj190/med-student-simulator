# Art guide (2x pixel art)

All art in the game is original pixel art **drawn in code**: there are no image files to paint. This page
explains the style and where each kind of art lives, so new art matches the old.

## Sizes

| Thing | Size | Where |
| --- | --- | --- |
| Map tile | 32 x 32 px | `scripts/art/*.mjs`, `scripts/make-tilesets.mjs`, `scripts/floors/*.mjs` |
| Character frame | 32 x 48 px (one tile wide, 1.5 tall) | `src/art/character/` (`classic.ts` or `figure.ts`) |
| Patient in bed | 32 x 64 px (over the two bed tiles) | `src/art/character/inBed.ts` |
| Case-screen patient | 184 x 204 px, shown at full size | `src/art/patient-classic/` or `src/art/patient-detailed/` |
| Game screen | 640 x 360 px, about 20 x 11 tiles (enlarged to fit the window) | `src/systems/view.ts` |

Every pixel is drawn twice as fine as the game's first art (16 px tiles). The other screens (title,
encounter, summary, elevator, study menu, the dialogue box) are laid out at 640 x 360 too.
`useLogicalView()` in `src/systems/view.ts` would zoom them if the game resolution ever changes again.

## Style rules

- **Light comes from the top-left.** Top and left edges are lit, bottom and right edges are shaded.
  Objects on the floor cast a soft shadow down and to the right.
- **Outlines are a dark shade of the object's own colour**, never pure black. Shadows lean slightly
  blue and highlights lean slightly warm.
- **Top-down "3/4 view".** Walls show a dark top (the "cap") and a lit front (the "face"). Furniture
  shows its top and its front.
- **Texture large areas**: a few scattered pixels (`speckle`) keep floors and walls from looking flat.
- **Everything is original.** No characters, names or assets from existing games.

## Map tiles

Each tile has a name in `scripts/tile-catalog.mjs`. The order of the lists there is the tile number in
the maps, so **only add tiles at the end**.

A tile drawing is a function that receives a painter `d`:

```js
'my-tile': hd((d) => {
  d.r(0, 0, 32, 32, '#d3dbe2');        // rectangle: x, y, width, height, colour (optional alpha)
  d.p(10, 12, '#ffffff');              // one pixel
  d.ellipse(16, 16, 6, 4, '#3f8f4f');  // ellipse: centre x, y, radius x, y
})
```

- `hd(...)` marks a full-resolution drawing (coordinates 0..31).
- A drawing **without** `hd` uses the old 16 x 16 grid; each of its pixels becomes 2 x 2. That is how
  tiles that are not redrawn yet keep working.
- Helpers in `scripts/lib/hd.mjs`:
  - `panel` draws a shaded box with an outline.
  - `softShadow` draws a floor shadow.
  - `speckle` adds texture.
  - `vgrad` draws a gradient.
  - `ball` draws a shaded round knob.
  - `line` draws a line.
  - `clip` limits drawing to a rectangle, e.g. a picture inside its frame.
  - `tone` and `mix` make colour shades.
- **Shared hospital tiles** are all redrawn: `scripts/art/hospital-hd.mjs` (floors, walls, doors,
  patient room) and `scripts/art/hospital-hd-more.mjs` (signs, boards, elevator, office, waiting and
  break-room furniture). A drawing there replaces the old one with the same name in
  `scripts/make-tilesets.mjs`, which is kept only as a fallback.
- **Each floor's own tiles** live in `scripts/floors/<floor>.mjs`, all drawn with `hd()`. Shared
  32px pieces a floor can reuse: `faceUpperHD`, `faceLowerHD`, `hallBaseHD`, `plateHD`
  (hospital-hd.mjs); `deskTop`, `cartBody`, `shelf`, `supplyRack`, `counterBase`,
  `kitchenCounter`, `couch`, `chairBack` (hospital-hd-more.mjs).
- **Outdoor tiles** (grass, paths, trees, hedges, flower beds, benches) are in
  `scripts/lib/outdoor-art.mjs`; `grassHD` and `paversHD` make variations.
- **Big pictures** cut into tiles (windows, murals, wall screens, the aquarium) use `pictureArtHD`
  in `scripts/lib/pictures.mjs`: the scene is painted at 32 px per tile (a 4x2 window is 128x64).
- `npm run maps` lists any tile still drawn on the old 16px grid (there are none now); keep it so.
- After a change, run `npm run maps`. To view a whole floor as one picture, run
  `node scripts/render-map.mjs <floor> out.png 1 --clean`.

Layout rules the maps depend on:

- **Walls** are two tiles tall: `face-upper` above `face-lower`. The baseboard is rows 22–31 of
  `face-lower`.
- **Doors**: the posts are columns 0–3 and 28–31, and the top beam is rows 0–5. `door-header` and
  `door-lintel` are drawn over the player.
- **Beds**: `bed-head` sits above `bed-foot`. The pillow is rows 7–16 of `bed-head`, which is where the
  game draws a patient's head.

## Characters

A character is described by an **Appearance**:

- skin tone and eye colour
- hair style and hair colour
- head covering and its colour
- facial hair, glasses and freckles
- outfit, with a top colour, a bottom colour and shoes
- white coat, stethoscope and ID badge

Players pick these in the character creator, and case files can set them under `appearance`. The ids
allowed are listed in `src/content/styles.ts`, and `npm run validate` checks them.

**Two character styles.** `characterStyle` in `content/settings.json` picks one:

- `"classic"` (in use): the game's original small, flat figures with big heads and dot eyes, drawn on a
  16 x 20 grid with every pixel painted as a 2 x 2 block (`classic.ts`, which also draws the patient in
  bed). Every creator option has a simple version here. The designer chose this look over the shaded one.
- `"detailed"`: the shaded figures with outlines from the art revamp (the files below). Kept so the game
  can switch back by changing one word.

The same setting picks the case-screen patient's style (below).

The detailed drawing code is in `src/art/character/`:

- `frame.ts`: the frame size and where the head sits.
- `paint.ts`: the toolkit. A part is built as a **shape** (`Mask`: rectangles, ellipses, rows), then
  filled with `fillPart`. That adds the outline and the light/shadow bands automatically, from a
  five-tone `ramp` of the chosen colour.
- `figure.ts`: body, outfits, white coat, stethoscope, badge, face, facial hair, glasses. Also the
  drawing order (back to front):
  1. back hair
  2. legs and shoes
  3. neck
  4. top
  5. coat
  6. arms
  7. accessories
  8. head and face
  9. facial hair
  10. glasses
  11. front hair
  12. head covering
- `hair.ts`: the 14 hair styles and 4 head coverings. Each style is a `back` shape (behind the head)
  and a `front` shape (over it), plus a `texture` (strands, curls, braid crossings). Each is drawn for
  three views: facing the camera, facing away, and facing left. Right-facing frames are mirror images.
- `inBed.ts`: the patient lying in bed. It reuses the standing head, so a patient looks the same in bed
  and on the case screen.
- `index.ts`: turns the drawings into game sprites. Frames are named `down-0`, `left-2` and so on;
  steps 1 and 2 are the walking poses.

**To add a hair style:**

1. Add its id to `HAIR_STYLES` in `src/content/styles.ts`.
2. Add a drawing for it to `STYLES` in `hair.ts`, for the views `down`, `up` and `side`.
3. Add it to `hairStyles` in `content/characters/creator.json`, with the name players see.
4. Add the id to the `hair` → `style` list in `content/schema/case.schema.json`.
5. Draw it in the classic style: `hair()` in `src/art/character/classic.ts` (and the in-bed patient there).
6. Draw it on both case-screen patients: `paintBackHair` and `paintFrontHair` in
   `src/art/patient-classic/body-head.ts` and `src/art/patient-detailed/body-head.ts`.

Outfits and head coverings work the same way.

**To check every look:** draw a contact sheet with many random looks in every direction, and look for
pieces that overlap wrongly or fall outside the frame.

## Case-screen patient

On the case screen the patient sits on the edge of a hospital bed in a gown and grip socks. The picture
is 184 x 204 px and is built from the same Appearance as the map sprite. There are two versions, picked by
`characterStyle` in `content/settings.json` (`src/art/patient.ts` chooses):

- `src/art/patient-classic/` (in use): the game's original picture, drawn on a half-size 92 x 102 grid
  with every pixel painted as a 2 x 2 block (the `legacy` painter in `common.ts`). The look options
  added later (more hair styles, head coverings, glasses, facial hair, freckles, eye colour) are drawn in
  the same simple style in `body-head.ts`.
- `src/art/patient-detailed/`: the full-detail, shaded picture from the art revamp (2026-12), drawn with
  the character toolkit (`src/art/character/paint.ts`). Its findings were redrawn and checked one by one.

Both are built the same way:

- `index.ts`: the five layers (room, bedside equipment, legs, upper body, hands). The upper body rises
  and falls with breathing and the hands shake when "tremor" is visible, so these are separate layers.
- `room.ts` and `body-*.ts`: the room, bed and plain patient, with every look option (`body-head.ts`).
- `findings/*.ts`: the visible findings (`content/catalog/findings.json`), one file per body region. The
  base files call them at fixed points, listed at the top of each base file, so the drawing order is
  always the same.
- The patient faces the viewer, so the patient's **left** is on the viewer's **right**.

A finding that changes the body's outline (swollen legs, a pregnant belly, a limp arm, a bowed head) is
drawn in the base files; everything else is an overlay in `findings/`.

The place behind the patient is the case's `setting` (`room.ts`; on the ward it is the original room). On the
street, the campus and in the lobby the patient wears their own clothes: the gown's colours are swapped for the
colours of their look (`clothesColors`). Findings in the classic version were made easier to see (2026-12-21):
stronger colours, a darker edge and larger shapes, without touching the plain patient.

Things that appear on the map only during a random encounter (a crashed car, a bicycle, a first-aid table) are
drawn in `src/art/eventProps.ts`.

**To add a finding:** add it to `content/catalog/findings.json` with a label and a "look" description, then
draw it in the region file it belongs to, in both versions. Check it on light and dark skin, with the
"unwell" mood, and next to findings that share its spot.
