// Family Medicine floor (ground floor): an outpatient clinic, not a ward.
// Run:  node scripts/floors/fm.mjs
// Output: public/assets/maps/fm-floor.tmj and public/assets/tiles/fm-props.png
//
// Layout: a "racetrack" clinic. West: the Waiting Room (entrance doors, check-in desk, seating, kids'
// corner) with Triage and Lab off its south wall. A loop of hallways runs east from it around a central
// core (Vaccines | Nurses' Station, open to the south hall | Supply). North of the loop: the Provider
// Workroom (Dr. Herrera), the elevator, Exam 1-5. South of the loop: Exam 6-10.
// Rows: 0 cap, 1-2 north faces, 3-6 north rooms, 7 cap, 8-9 north hall face, 10-12 north hall,
//       13 core cap, 14-15 core faces, 16-18 core rooms, 19 core cap, 20-21 south hall face,
//       22-24 south hall, 25 cap, 26-27 south room faces, 28-31 south rooms, 32 cap.
//
// Art: every tile of this floor is drawn at full resolution (32 x 32 px, wrapped in hd()); the community
// board is a 96 x 32 px picture. Style rules: docs/ART.md.

import { createFloor } from '../lib/floor-kit.mjs';
import { C, hd, rand } from '../lib/pixels.mjs';
import { ball, clip, line, mix, panel, softShadow, speckle, tone, vgrad } from '../lib/hd.mjs';
import { faceLowerHD, faceUpperHD, plateHD } from '../art/hospital-hd.mjs';
import { deskTop } from '../art/hospital-hd-more.mjs';
import { picture, pictureArtHD, pictureTiles } from '../lib/pictures.mjs';

// ---------------------------------------------------------------------------------------------
// Family Medicine's own tiles (fm-props.png). APPEND ONLY once the map uses them. [name, blocks?]
// ---------------------------------------------------------------------------------------------
const TILES = [
  // floors
  ['fm-wood', false],
  ['fm-hall', false],
  ['exam-floor', false],
  ['fm-carpet', false],
  ['play-mat', false],
  ['entry-mat', false],
  // wall faces
  ['fm-face-lower', true],
  ['exam-face-lower', true],
  ['entry-ul', true],
  ['entry-ur', true],
  ['entry-ll', true],
  ['entry-lr', true],
  ['face-diag', true],
  ['face-bp', true],
  ['face-sharps', true],
  ['face-gloves', true],
  ['face-tv', true],
  ['face-growth', true],
  ['face-anatomy', true],
  ['face-poster', true],
  // props
  ['exam-head', true],
  ['exam-foot', true],
  ['exam-desk', true],
  ['rolling-stool', true],
  ['side-chair', true],
  ['clinic-chairs', true],
  ['magazine-table', true],
  ['magazine-rack', true],
  ['toy-box', true],
  ['bead-maze', true],
  ['kid-table', true],
  ['rocking-horse', true],
  ['kiosk', true],
  ['reception-desk', true],
  ['reception-pc', true],
  ['file-cabinet', true],
  ['scale-upper', true],
  ['scale-lower', true],
  ['vitals-stand', true],
  ['draw-chair', true],
  ['lab-counter', true],
  ['vax-fridge-upper', true],
  ['vax-fridge-lower', true],
  ['aquarium', true],
  // waiting room community board (3x1) and the triage eye chart
  ...pictureTiles('community-board', 3, 1, true),
  ['face-eye-chart', true],
];

// warm gold (the floor's accent), sage (clinical rooms), honey wood, exam-table vinyl
const A = { gold: '#c08a2e', light: '#dcae5a', pale: '#ead3a0', dark: '#93681f', deep: '#6e4c16' };
const SG = { sage: '#8ea886', light: '#afc4a6', pale: '#cbdac3', dark: '#6a8463', deep: '#4f6649' };
const WD = { base: '#c8a77e', light: '#d6b890', alt: '#c29f75', dark: '#b6956c', seam: '#ad8c64' };
const U = { base: '#4f8590', light: '#73a7b1', dark: '#3a6670', deep: '#26474e' };
const PAPER = '#f6f3ea';
// furniture wood and steel (same shades as the shared 32px hospital art)
const K = {
  wood: '#b08a62', woodLight: '#c9a77c', woodTop: '#dcc09a', woodDark: '#8a6d4f', woodDeep: '#5f4a37',
  steel: '#b8c0c9', steelDark: '#7d8794', steelLight: '#e1e6eb', steelDeep: '#525c69',
};
const SKIN = '#e0b896';

// ---- floors -----------------------------------------------------------------------------------

/** Honey-coloured wood planks, 8px wide, running east-west; joints on every other plank only (long boards). */
function planks(d) {
  const joints = [10, -1, 22, -1];
  const rnd = rand(41);
  for (let row = 0; row < 4; row++) {
    const y = row * 8;
    const j = joints[row];
    if (j < 0) {
      d.r(0, y, 32, 7, row === 1 ? WD.base : mix(WD.base, WD.alt, 0.6));
    } else {
      d.r(0, y, j, 7, WD.base);
      d.r(j, y, 32 - j, 7, WD.alt);
    }
    d.r(0, y, 32, 1, WD.light, 0.7); // lit edge
    d.r(0, y + 6, 32, 1, WD.dark, 0.35);
    d.r(0, y + 7, 32, 1, WD.seam); // gap between boards
    if (j >= 0) {
      d.r(j, y, 1, 7, WD.seam);
      d.r(j + 1, y, 1, 7, WD.light, 0.5);
    }
    // grain: long thin streaks, sometimes a knot
    for (let i = 0; i < 4; i++) {
      const gx = Math.floor(rnd() * 26);
      const gy = y + 2 + Math.floor(rnd() * 3);
      d.r(gx, gy, 4 + Math.floor(rnd() * 7), 1, WD.dark, 0.5);
    }
    if (row === 2) {
      d.ellipse(8, y + 3.5, 2, 1.3, WD.dark, 0.7);
      d.p(8, y + 3, WD.seam);
    }
  }
  speckle(d, 0, 0, 32, 32, [WD.light, WD.dark], 18, 43, 0.6);
}

/** Speckled sheet vinyl in squares of `size` px with a lit top-left edge and darker grout. */
function vinylSquares(d, base, alt, light, dark, size, seed) {
  for (let qy = 0; qy < 32; qy += size) {
    for (let qx = 0; qx < 32; qx += size) {
      d.r(qx, qy, size, size, ((qx + qy) / size) % 2 ? alt : base);
      d.r(qx, qy, size, 1, light, 0.8);
      d.r(qx, qy, 1, size, light, 0.8);
      d.r(qx, qy + size - 1, size, 1, dark, 0.8);
      d.r(qx + size - 1, qy, 1, size, dark, 0.8);
    }
  }
  speckle(d, 1, 1, 30, 30, [light, dark], 30, seed, 0.8);
}

// ---- wall faces -------------------------------------------------------------------------------

/** Lower wall face with a panelled wainscot and a wood chair rail (c = gold or sage). */
function wainscot(d, c) {
  faceLowerHD(d);
  d.r(0, 10, 32, 11, c.pale);
  speckle(d, 0, 10, 32, 11, [tone(c.pale, -0.06), tone(c.pale, 0.12)], 20, 71, 0.8);
  // two raised panels per tile, framed by stiles
  for (const x0 of [0, 16]) {
    d.r(x0 + 3, 12, 11, 7, tone(c.pale, 0.05));
    d.r(x0 + 3, 12, 11, 1, tone(c.pale, 0.3));
    d.r(x0 + 3, 12, 1, 7, tone(c.pale, 0.3));
    d.r(x0 + 3, 18, 11, 1, tone(c.pale, -0.16));
    d.r(x0 + 13, 13, 1, 6, tone(c.pale, -0.16));
  }
  d.r(0, 20, 32, 1, c.light); // bottom rail
  // chair rail
  d.r(0, 6, 32, 1, K.woodTop);
  d.r(0, 7, 32, 2, K.wood);
  d.r(0, 9, 32, 1, K.woodDark);
  d.r(0, 10, 32, 1, '#0b0f1e', 0.12);
}
const goldLower = (d) => wainscot(d, A);
const sageLower = (d) => wainscot(d, SG);

/**
 * One leaf of the sliding glass entrance doors (side 'l' or 'r'; upper or lower wall row). The four tiles
 * make one 64 x 64 px doorway: the glass runs on from the upper tile into the lower one.
 */
function entryDoor(d, side, upper) {
  const L = side === 'l';
  const X = (x, w = 1) => (L ? x : 32 - x - w);
  const glass = clip(d, L ? 5 : 3, upper ? 16 : 0, L ? 28 : 26, upper ? 31 : 21);
  const transom = clip(d, L ? 5 : 3, 10, L ? 28 : 26, 13);
  if (upper) {
    faceUpperHD(d);
    d.r(X(2, 30), 6, 30, 26, A.deep); // bronze frame
    d.r(X(3, 29), 7, 29, 1, A.dark);
    if (L) d.r(3, 7, 1, 25, A.dark); // lit outer edge on the left only (light from the top-left)
    // door sensor over the middle
    d.r(X(26, 6), 1, 6, 4, '#2a2f38');
    d.r(X(26, 6), 1, 6, 1, '#4a5466');
    if (L) d.p(29, 3, '#e85d5d');
    // the view outside: sky with a cloud, a tree that carries on into the lower tiles
    vgrad(transom, 0, 10, 32, 4, '#a9d8f0', '#b8def2');
    vgrad(glass, 0, 16, 32, 16, '#b8def2', '#dff1f9');
    glass.ellipse(X(12), 20, 5, 1.6, '#ffffff', 0.85);
    glass.ellipse(X(14), 19, 2.6, 1.6, '#ffffff', 0.85);
    const tx = L ? 17 : 15;
    glass.ellipse(tx, 31, 11, 8, '#5f9a58');
    glass.ellipse(tx - 1, 30, 10, 7, '#7fae6e');
    glass.ellipse(tx - 3, 28, 5, 3, '#9cc488');
    speckle(glass, tx - 9, 25, 18, 7, ['#5f9a58', '#9cc488'], 16, L ? 61 : 62);
    d.r(X(5, 24), 14, 24, 2, A.deep); // door top rail
    d.r(X(5, 24), 14, 24, 1, A.dark);
    // where the leaves meet
    d.r(X(29, 3), 7, 3, 25, A.deep);
    d.r(X(29), 7, 1, 25, A.dark);
  } else {
    goldLower(d);
    d.r(X(2, 30), 0, 30, 26, A.deep);
    if (L) d.r(3, 0, 1, 26, A.dark);
    // shrubs and pavement outside
    glass.r(0, 0, 32, 22, '#d4cfc4');
    for (const y of [13, 19]) glass.r(0, y, 32, 1, '#bdb7aa');
    for (let x = 1; x < 32; x += 8) glass.r(x + (L ? 0 : 4), 13, 1, 6, '#bdb7aa');
    glass.r(0, 0, 32, 7, '#7fae6e');
    for (let x = 0; x < 32; x += 6) glass.ellipse(x + 2, 7, 4, 3, '#6f9f5f');
    speckle(glass, 0, 0, 32, 8, ['#5f9a58', '#9cc488'], 14, L ? 63 : 64);
    // kick plate
    d.r(X(5, 24), 22, 24, 4, A.deep);
    d.r(X(5, 24), 22, 24, 1, A.dark);
    d.r(X(29, 3), 0, 3, 26, A.deep);
    d.r(X(29), 0, 1, 26, A.dark);
    // threshold
    d.r(X(2, 30), 26, 30, 6, K.steel);
    d.r(X(2, 30), 26, 30, 1, K.steelLight);
    d.r(X(2, 30), 31, 30, 1, K.steelDark);
    for (let x = 4; x < 32; x += 3) d.r(X(x), 28, 1, 2, K.steelDark);
  }
  // reflections: two diagonal glints across both rows of glass
  for (let y = 0; y < 32; y++) {
    const Y = y + (upper ? 0 : 32);
    for (const [o, a] of [[0, 0.4], [5, 0.25]]) {
      const x = 26 - ((Y + o) % 24);
      glass.r(X(x, 2), y, 2, 1, '#ffffff', a);
      if (upper) transom.r(X(x, 2), y, 2, 1, '#ffffff', a);
    }
  }
  if (!upper) {
    // pull handle
    d.r(X(24, 2), 3, 2, 14, A.light);
    d.r(X(24), 3, 1, 14, A.pale);
    d.r(X(26), 4, 1, 14, '#0b0f1e', 0.2);
  }
}

// ---- prop helpers -----------------------------------------------------------------------------

/** Padded armchair with wood arms (front view). */
function armChair(d, body, dark, light) {
  softShadow(d, 18, 29, 12, 2.6);
  for (const x of [6, 24]) d.r(x, 22, 2, 7, K.woodDeep);
  panel(d, 6, 3, 20, 14, body, { outline: dark, light });
  d.r(9, 8, 14, 1, tone(body, -0.14));
  d.r(9, 6, 3, 6, '#ffffff', 0.12);
  panel(d, 6, 15, 20, 8, body, { outline: dark, light });
  d.r(8, 20, 16, 1, tone(body, -0.12));
  for (const x of [3, 25]) {
    panel(d, x, 11, 4, 12, K.wood, { outline: K.woodDeep, light: K.woodLight });
    d.r(x + 1, 11, 2, 1, K.woodTop);
  }
}

/** Reception / nurses' counter seen from the patient side: wood top, gold panel front. Joins side by side. */
function counterFront(d) {
  softShadow(d, 16, 30, 18, 2);
  d.r(0, 0, 32, 9, K.woodLight);
  d.r(0, 0, 32, 1, K.woodTop);
  for (const [x, y, w] of [[2, 3, 9], [17, 6, 11], [22, 2, 7]]) d.r(x, y, w, 1, tone(K.woodLight, -0.07), 0.8);
  d.r(0, 8, 32, 2, K.woodDark);
  d.r(0, 10, 32, 20, K.wood);
  d.r(0, 10, 32, 2, '#0b0f1e', 0.15); // shadow under the counter lip
  speckle(d, 0, 12, 32, 16, [tone(K.wood, -0.08), tone(K.wood, 0.1)], 16, 77, 0.8);
  panel(d, 2, 14, 28, 10, A.gold, { outline: A.deep, light: A.light, dark: A.dark });
  d.r(4, 18, 24, 1, A.dark, 0.35);
  d.r(0, 28, 32, 2, K.woodDeep);
}

/** Cream cabinet front (exam table base, lab counter). */
function cabinetFront(d, x, y, w, h) {
  panel(d, x, y, w, h, '#efe6d2', { outline: '#9d8f70', light: '#fbf6ea', dark: '#ddd0b4' });
}

/** Little 3x3 / 5x5 letters for the eye chart (no real words). */
const GLYPH5 = {
  H: ['#...#', '#...#', '#####', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '.###.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '...#.', '..#..', '.#...', '#####'],
};
const GLYPH3 = {
  E: ['###', '##.', '###'], L: ['#..', '#..', '###'], F: ['###', '##.', '#..'],
  U: ['#.#', '#.#', '###'], P: ['###', '###', '#..'], C: ['###', '#..', '###'],
};
function glyph(d, rows, x, y, c) {
  rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') d.p(x + i, y + j, c); }));
}

const ART = {
  aquarium: hd((d) => {
    // fish tank on a wood cabinet (waiting room)
    softShadow(d, 18, 30, 15, 2);
    panel(d, 2, 18, 28, 12, K.woodDark, { outline: K.woodDeep, light: K.wood });
    d.r(15, 20, 2, 8, K.woodDeep);
    d.r(16, 20, 1, 8, K.wood, 0.5);
    for (const x of [12, 19]) { d.r(x, 23, 2, 2, A.light); d.p(x, 23, A.pale); }
    // tank: water, sand, plants, fish
    d.r(2, 4, 28, 15, '#2a2f38');
    vgrad(d, 3, 5, 26, 12, '#8ccbe0', '#4f98b5');
    d.r(3, 14, 26, 3, '#d9c08a');
    d.r(3, 14, 26, 1, '#e8d4a6');
    speckle(d, 3, 15, 26, 2, ['#b89c70', '#efdcb4'], 14, 23);
    d.ellipse(22, 14, 3, 1.6, '#7d8794');
    d.ellipse(21.5, 13.6, 2, 0.9, '#9aa3ad');
    for (const [x, h, c] of [[6, 8, '#3f8f4f'], [8, 5, '#62b06f'], [25, 9, '#4f9a5c'], [27, 6, '#62b06f']]) {
      for (let k = 0; k < h; k++) d.p(x + (Math.floor(k / 2) % 2), 14 - k, c);
    }
    const fish = (x, y, body, fin, right) => {
      d.ellipse(x, y, 2.4, 1.4, body);
      d.r(right ? x - 4 : x + 2, y - 1, 2, 3, fin);
      d.p(right ? x + 1 : x - 2, y - 1, '#1f2633');
      d.p(x - 1, y - 1, '#ffffff', 0.5);
    };
    fish(13, 8, '#f08a3a', '#e85d5d', true);
    fish(20, 11, '#f0cf6e', '#e0b040', false);
    for (const [x, y] of [[17, 6], [18, 8], [17, 10]]) d.p(x, y, '#e6f6fc', 0.85);
    for (let y = 5; y < 14; y++) d.r(5 + Math.floor((y - 5) / 3), y, 1, 1, '#ffffff', 0.3); // glass shine
    // lid with a light
    panel(d, 1, 1, 30, 4, '#2a2f38', { outline: '#141822', light: '#3a4350' });
    d.r(8, 5, 16, 1, '#fffbe0', 0.5);
  }),

  // ---- floors ----
  'fm-wood': hd((d) => planks(d)),
  'fm-hall': hd((d) => {
    // warm speckled vinyl, one big square per tile
    d.r(0, 0, 32, 32, '#e2d9c6');
    speckle(d, 0, 0, 32, 32, ['#ece5d6', '#d6ccb7'], 50, 43);
    speckle(d, 0, 0, 32, 32, ['#c9bda4', '#f3eee3'], 10, 44);
    d.r(0, 0, 32, 1, '#ece5d6', 0.8);
    d.r(0, 0, 1, 32, '#ece5d6', 0.8);
    d.r(0, 31, 32, 1, '#cfc3ab');
    d.r(31, 0, 1, 32, '#cfc3ab');
    for (let i = 0; i < 7; i++) d.r(5 + i, 20 - i, 2, 1, '#ffffff', 0.08); // ceiling-light reflection
  }),
  'exam-floor': hd((d) => vinylSquares(d, '#e5e3da', '#e1dfd5', '#f2f0ea', '#cfccc0', 16, 47)),
  'fm-carpet': hd((d) => {
    d.r(0, 0, 32, 32, '#7d6548');
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if ((x + y * 3) % 6 === 0) d.p(x, y, '#725b40', 0.6);
    speckle(d, 0, 0, 32, 32, ['#725b40', '#8a7152', '#6c563d'], 90, 53);
    // small gold diamonds in the weave
    for (const x of [6, 22]) for (const y of [6, 22]) {
      for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) d.p(x + dx, y + dy, A.gold, 0.55);
      d.p(x, y, A.light, 0.75);
    }
  }),
  'play-mat': hd((d) => {
    // four foam squares that lock together with puzzle tabs
    const cols = ['#e3a196', '#94bddc', '#ead48f', '#a2cfa8'];
    for (let k = 0; k < 4; k++) {
      const x = (k % 2) * 16, y = Math.floor(k / 2) * 16;
      d.r(x, y, 16, 16, cols[k]);
      speckle(d, x + 1, y + 1, 14, 14, [tone(cols[k], -0.05), tone(cols[k], 0.1)], 12, 90 + k);
      d.r(x, y, 16, 1, '#ffffff', 0.35);
      d.r(x, y, 1, 16, '#ffffff', 0.35);
      d.r(x, y + 15, 16, 1, '#0b0f1e', 0.14);
      d.r(x + 15, y, 1, 16, '#0b0f1e', 0.14);
    }
    const tab = (neck, cx, cy, col) => {
      // a round knob that pokes into the neighbouring square, outlined like the squares' own seams
      for (let y = Math.floor(cy) - 4; y <= cy + 4; y++) for (let x = Math.floor(cx) - 4; x <= cx + 4; x++) {
        const r = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (r > 2.8 && r <= 3.7) d.p(x, y, '#0b0f1e', 0.16);
      }
      d.r(...neck, col);
      d.ellipse(cx, cy, 3, 3, col);
      d.p(Math.floor(cx) - 2, Math.floor(cy) - 1, '#ffffff', 0.35);
    };
    tab([7, 14, 2, 4], 8, 19.5, cols[0]); // top-left square into the one below
    tab([23, 14, 2, 4], 24, 12.5, cols[3]); // bottom-right into the one above
    tab([14, 7, 4, 2], 12.5, 8, cols[1]); // top-right into the one on its left
    tab([14, 23, 4, 2], 19.5, 24, cols[2]); // bottom-left into the one on its right
  }),
  'entry-mat': hd((d) => {
    // ribbed coir door mat
    d.r(0, 0, 32, 32, '#6d6152');
    speckle(d, 0, 0, 32, 32, ['#625747', '#7a6d5c', '#5a4f41'], 80, 59);
    for (let y = 2; y < 32; y += 4) {
      d.r(0, y, 32, 1, '#7d705e', 0.6);
      d.r(0, y + 1, 32, 1, '#5d5243', 0.75);
    }
  }),

  // ---- wall faces ----
  'fm-face-lower': hd(goldLower),
  'exam-face-lower': hd(sageLower),
  'entry-ul': hd((d) => entryDoor(d, 'l', true)),
  'entry-ur': hd((d) => entryDoor(d, 'r', true)),
  'entry-ll': hd((d) => entryDoor(d, 'l', false)),
  'entry-lr': hd((d) => entryDoor(d, 'r', false)),
  'face-diag': hd((d) => {
    // wall diagnostic set: otoscope and ophthalmoscope in their holders, coiled cords, specula dispenser
    faceUpperHD(d);
    d.r(4, 13, 26, 12, '#0b0f1e', 0.14);
    panel(d, 2, 11, 26, 12, '#d9dde2', { outline: K.steelDark, light: '#f0f2f4' });
    d.r(4, 20, 2, 1, '#44d17a');
    for (const [x, oto] of [[6, true], [13, false]]) {
      // cords coil down from the handle
      for (let y = 23; y < 32; y++) d.r(x + 1 + ((y >> 1) % 2), y, 2, 1, (y >> 1) % 2 ? '#2e3440' : '#454e5c');
      // cradle
      d.r(x - 1, 9, 7, 3, K.steelDark);
      d.r(x - 1, 9, 7, 1, K.steelLight);
      // black handle with grip lines
      panel(d, x, 8, 5, 15, '#2e3440', { outline: '#1a1e26', light: '#4b5462' });
      for (let y = 13; y < 21; y += 2) d.r(x + 1, y, 3, 1, '#3d4552');
      // the instrument head
      if (oto) {
        d.r(x, 4, 5, 4, '#3a4350');
        d.r(x, 4, 5, 1, '#5d6773');
        d.r(x + 1, 1, 3, 3, K.steel);
        d.r(x + 2, 0, 1, 1, K.steelLight);
        d.p(x + 1, 1, K.steelLight);
      } else {
        ball(d, x + 2.5, 4.5, 3.5, 3.5, '#3a4350');
        d.ellipse(x + 2.5, 4.5, 1, 1, '#9fd3f0');
      }
    }
    // specula dispenser
    panel(d, 20, 12, 7, 10, '#f5f7f9', { outline: '#9aa5b1' });
    d.r(21, 13, 5, 2, K.steelDark);
    for (const y of [16, 18]) d.ellipse(23.5, y + 0.5, 1.6, 0.9, '#9fd3f0');
  }),
  'face-bp': hd((d) => {
    // wall-mounted blood pressure gauge with its hose and cuff basket
    sageLower(d);
    d.r(8, 2, 18, 16, '#0b0f1e', 0.15);
    panel(d, 6, 0, 18, 16, '#3f4a5a', { outline: '#252c37', light: '#5b6779' });
    d.ellipse(15, 8, 6.4, 6.4, '#252c37');
    d.ellipse(15, 8, 5.6, 5.6, '#e8edf0');
    d.ellipse(14.6, 7.6, 4.8, 4.8, '#fbfbf8');
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * (1.25 - i * 0.1875);
      d.p(Math.round(14.5 + Math.cos(a) * 4.4), Math.round(7.5 - Math.sin(a) * 4.4), i > 6 ? C.red : '#5d6773');
    }
    line(d, 15, 8, 17, 4, C.red);
    d.r(14, 7, 2, 2, C.ink);
    d.p(12, 5, '#ffffff');
    d.r(21, 3, 2, 9, K.steel); // bulb holder
    d.r(21, 3, 1, 9, K.steelLight);
    // basket with the cuff, hose looping down
    panel(d, 7, 17, 13, 5, '#2f5f8a', { outline: '#1e3d5c', light: C.blue });
    d.r(9, 19, 9, 1, '#6a9acb');
    panel(d, 5, 20, 18, 8, '#3f4a5a', { outline: '#252c37', light: '#5b6779' });
    for (let x = 8; x < 22; x += 3) d.r(x, 22, 1, 5, '#2b333f');
    for (let y = 14; y < 26; y++) d.r(24 + Math.round(1.4 * Math.sin(y * 0.9)), y, 2, 1, '#2e3440');
  }),
  'face-sharps': hd((d) => {
    // red sharps container on a wall bracket
    sageLower(d);
    d.r(10, 4, 16, 19, '#0b0f1e', 0.15);
    for (const x of [6, 24]) { d.r(x, 0, 2, 22, K.steelDark); d.r(x, 0, 1, 22, K.steel); }
    d.r(6, 20, 20, 2, K.steelDark);
    panel(d, 8, 2, 16, 19, C.red, { outline: '#7a2525', light: '#f08a8a', dark: C.redDark });
    panel(d, 8, 2, 16, 6, '#e9e4d8', { outline: '#9d9686', light: '#fbf8ef' }); // lid
    d.r(11, 4, 10, 2, '#3f4a5a');
    d.r(11, 4, 10, 1, '#252c37');
    panel(d, 10, 10, 12, 8, '#f5f7f9', { outline: '#c9c4b8' }); // label
    // biohazard trefoil: three round lobes around a ring
    for (const [x, y] of [[16, 12], [14, 15], [18, 15]]) d.ellipse(x, y, 1.6, 1.6, C.redDark);
    d.ellipse(16, 14, 1.1, 1.1, '#f5f7f9');
    d.p(16, 14, C.redDark);
    d.r(12, 16, 8, 1, C.redDark, 0.35);
  }),
  'face-gloves': hd((d) => {
    // wall rack of three glove boxes (S, M, L)
    faceUpperHD(d);
    d.r(4, 10, 27, 18, '#0b0f1e', 0.15);
    panel(d, 2, 8, 28, 18, K.steelLight, { outline: K.steelDark });
    const box = ['#7fa8d6', '#9b83c4', '#6fbdb0'];
    for (let k = 0; k < 3; k++) {
      const x = 4 + k * 8;
      panel(d, x, 10, 8, 14, box[k], { outline: tone(box[k], -0.45) });
      d.ellipse(x + 4, 13, 2.6, 1.3, tone(box[k], -0.5));
      d.r(x + 3, 11, 2, 2, '#ffffff');
      d.p(x + 2, 12, '#f4f7fa');
      d.p(x + 5, 11, '#e9eef3');
      d.r(x + 2, 17, 4, 4, '#ffffff', 0.85);
      d.r(x + 3, 18, 2, 2 - (k === 0 ? 1 : 0), box[k]);
    }
    d.r(2, 24, 28, 2, K.steelDark);
    d.r(2, 24, 28, 1, K.steel);
  }),
  'face-tv': hd((d) => {
    // wall TV showing a calm outdoor scene
    faceUpperHD(d);
    d.r(4, 10, 27, 18, '#0b0f1e', 0.18);
    panel(d, 2, 8, 28, 18, '#2a2f38', { outline: '#141822', light: '#3d4452' });
    const v = clip(d, 4, 10, 27, 23);
    vgrad(v, 4, 10, 24, 9, '#4f8fb8', '#a8d6ea');
    v.ellipse(22, 13, 2.8, 2.8, '#f7d774', 0.35);
    v.ellipse(22, 13, 1.8, 1.8, '#f7d774');
    v.ellipse(9, 13, 3, 1.1, '#ffffff', 0.85);
    v.ellipse(10.5, 12.2, 1.6, 1, '#ffffff', 0.85);
    v.ellipse(9, 23, 11, 5, '#6a9a62');
    v.ellipse(24, 24, 10, 5, '#4f8a4a');
    v.r(4, 21, 24, 3, '#4f8a4a');
    v.r(16, 18, 2, 4, '#6b5440');
    v.ellipse(17, 16.5, 3, 2.6, '#3f7f3f');
    v.ellipse(16.3, 15.8, 1.4, 1.2, '#62b06f');
    for (let i = 0; i < 6; i++) v.p(5 + i, 15 - i, '#ffffff', 0.3); // glare
    d.r(26, 24, 2, 1, '#53e08a');
  }),
  'face-growth': hd((d) => {
    // growth chart poster: grid and percentile curves, a child's dots on the middle one (no writing)
    faceUpperHD(d);
    plateHD(d, 4, 5, 24, 23, '#fbf8ef', '#b9ab8c');
    d.r(5, 6, 22, 3, '#7fb3d9');
    d.r(5, 6, 22, 1, '#a9cfe9');
    d.r(7, 7, 9, 1, '#ffffff', 0.8);
    for (let x = 6; x <= 25; x += 3) d.r(x, 11, 1, 14, '#e2dccb');
    for (let y = 11; y <= 25; y += 3) d.r(6, y, 20, 1, '#e2dccb');
    d.r(6, 11, 1, 15, '#9d927a');
    d.r(6, 25, 20, 1, '#9d927a');
    const curves = ['#7fb3d9', '#8fc79a', '#e58f84'];
    curves.forEach((c, k) => {
      const f = (x) => 24 - Math.round(k * 2.5) - Math.round(9 * (1 - Math.exp(-(x - 7) / 6)));
      for (let x = 8; x <= 25; x++) line(d, x - 1, f(x - 1), x, f(x), c);
    });
    for (const x of [9, 13, 17, 21]) d.r(x, 20 - Math.round(9 * (1 - Math.exp(-(x - 7) / 6))), 2, 2, '#5d6773');
  }),
  'face-anatomy': hd((d) => {
    // anatomy poster: a body outline with lungs, heart and stomach, and label lines
    faceUpperHD(d);
    plateHD(d, 6, 3, 20, 25, '#f4efe2', '#b9ab8c');
    const edge = '#c39874';
    d.ellipse(16, 8, 3.2, 3.4, edge);
    d.ellipse(16, 8, 2.4, 2.6, SKIN);
    d.r(15, 11, 2, 2, SKIN);
    d.r(12, 12, 8, 10, edge);
    d.r(13, 13, 6, 8, SKIN);
    for (const x of [10, 20]) { d.r(x, 13, 2, 8, edge); d.r(x, 13, 2, 7, SKIN); }
    for (const x of [13, 17]) { d.r(x, 21, 2, 5, edge); d.r(x, 21, 2, 4, SKIN); }
    d.ellipse(14.5, 15.5, 1.4, 2.4, '#e58f84');
    d.ellipse(17.5, 15.5, 1.4, 2.4, '#e58f84');
    d.r(16, 16, 2, 2, C.red);
    d.p(16, 16, '#f08a8a');
    d.r(14, 19, 3, 1, '#b86a4a');
    d.ellipse(17.8, 19.4, 1.4, 0.9, '#e8a86a');
    for (const [x0, y, x1] of [[8, 9, 13], [8, 15, 14], [22, 16, 18], [22, 19, 18]]) {
      d.r(Math.min(x0, x1), y, Math.abs(x1 - x0), 1, '#b9ab8c');
      d.r(x0 < x1 ? 8 : 22, y + 1, 2, 1, '#9aa3ad');
    }
  }),
  'face-poster': hd((d) => {
    // health poster: a hand under water drops and soap bubbles (hand washing), no writing
    faceUpperHD(d);
    plateHD(d, 6, 5, 20, 23, '#e9f1f4', A.dark);
    d.r(7, 6, 18, 4, A.gold);
    d.r(7, 6, 18, 1, A.light);
    d.r(9, 8, 10, 1, '#ffffff', 0.85);
    const edge = '#c39874';
    // an open hand: four fingers with gaps between them, a thumb out to the left
    for (const [x, top] of [[12, 14], [15, 12], [18, 13], [21, 15]]) {
      d.r(x - 1, top, 4, 9, edge);
      d.r(x, top + 1, 2, 8, SKIN);
      d.p(x - 1, top, '#e9f1f4');
      d.p(x + 2, top, '#e9f1f4');
    }
    d.ellipse(16.5, 22, 5.5, 3.6, edge);
    d.ellipse(16.5, 21.6, 4.7, 2.9, SKIN);
    d.r(12, 19, 10, 3, SKIN);
    line(d, 11, 21, 9, 17, edge);
    line(d, 12, 21, 10, 17, SKIN);
    line(d, 13, 20, 11, 17, edge, 0.5);
    d.r(15, 15, 1, 4, '#ffffff', 0.4);
    const drop = (x, y) => { d.p(x, y - 1, '#7fb3d9'); d.r(x - 1, y, 3, 2, '#7fb3d9'); d.p(x - 1, y, '#bfe0f2'); };
    drop(9, 13); drop(23, 11); drop(9, 25); drop(23, 25);
    for (const [x, y, r] of [[23.5, 19, 1], [8.5, 21, 0.9], [19, 11, 0.8]]) {
      d.ellipse(x, y, r + 0.6, r + 0.6, '#9fc8e0');
      d.ellipse(x, y, r, r, '#ffffff');
    }
  }),
  'face-eye-chart': hd((d) => {
    // eye chart: one big letter, smaller rows below, a red line to read down to
    faceUpperHD(d);
    d.r(8, 2, 18, 27, '#0b0f1e', 0.15);
    panel(d, 6, 0, 18, 28, '#ffffff', { outline: '#c3cad2', dark: '#e9edf1' });
    const ink = C.ink;
    d.r(12, 2, 2, 7, ink); // the big E
    for (const [y, h] of [[2, 2], [5, 1], [7, 2]]) d.r(12, y, 7, h, ink);
    d.r(12, 5, 5, 1, ink);
    glyph(d, GLYPH5.H, 9, 11, ink);
    glyph(d, GLYPH5.Z, 17, 11, ink);
    ['E', 'P', 'C'].forEach((g, i) => glyph(d, GLYPH3[g], 9 + i * 5, 18, ink));
    for (let i = 0; i < 4; i++) d.r(8 + i * 4, 22, 2, 2, ink);
    d.p(9, 22, '#ffffff'); d.p(12, 23, '#ffffff'); d.p(17, 22, '#ffffff'); d.p(20, 23, '#ffffff');
    d.r(8, 25, 14, 1, '#e85d5d', 0.7);
    for (let i = 0; i < 7; i++) d.r(9 + i * 2, 26, 1, 1, ink, 0.8);
  }),

  // ---- props ----
  'exam-head': hd((d) => {
    // exam table, head end: paper roll across the top, padded backrest with the paper sheet down it
    for (const x of [2, 28]) { d.r(x, 0, 2, 9, K.steelDark); d.r(x, 0, 1, 9, K.steel); }
    d.r(4, 5, 24, 27, U.deep);
    d.r(5, 6, 22, 26, U.base);
    d.r(5, 6, 22, 1, U.light);
    d.r(5, 6, 1, 26, U.light);
    d.r(26, 6, 1, 26, U.dark);
    d.r(7, 8, 2, 9, '#ffffff', 0.12); // vinyl sheen
    d.r(4, 18, 24, 1, U.deep); // backrest hinge
    d.r(5, 19, 22, 1, U.light, 0.6);
    // paper sheet
    d.r(10, 5, 12, 27, PAPER);
    d.r(10, 5, 1, 27, '#ffffff');
    d.r(21, 5, 1, 27, '#ddd7c8');
    d.r(10, 18, 12, 1, '#e5e0d2');
    d.r(13, 24, 5, 1, '#ebe6da');
    // paper roll
    d.r(4, 0, 24, 6, PAPER);
    d.r(4, 0, 24, 1, '#ffffff');
    d.r(4, 4, 24, 2, '#ddd7c8');
    d.r(4, 0, 1, 6, '#c9c2b0');
    d.r(27, 0, 1, 6, '#c9c2b0');
    d.r(14, 2, 4, 1, '#e8e3d6');
  }),
  'exam-foot': hd((d) => {
    softShadow(d, 18, 29, 15, 2.6);
    // seat, with the end of the paper
    d.r(4, 0, 24, 12, U.deep);
    d.r(5, 0, 22, 10, U.base);
    d.r(5, 0, 1, 10, U.light);
    d.r(26, 0, 1, 10, U.dark);
    d.r(5, 10, 22, 1, U.dark);
    d.r(10, 0, 12, 7, PAPER);
    d.r(10, 0, 1, 7, '#ffffff');
    d.r(21, 0, 1, 7, '#ddd7c8');
    for (let x = 10; x < 22; x++) if (x % 3 !== 1) d.p(x, 7, PAPER); // torn edge
    // cabinet base with two drawers and the pull-out step
    cabinetFront(d, 4, 12, 24, 15);
    for (const x of [6, 17]) {
      panel(d, x, 14, 9, 6, '#e3d8bf', { outline: '#b9ab8c', light: '#f1e9d6' });
      d.r(x + 3, 16, 3, 1, A.dark);
      d.r(x + 3, 17, 3, 1, A.light);
    }
    panel(d, 7, 21, 18, 6, K.steel, { outline: K.steelDeep, light: K.steelLight });
    d.r(9, 23, 14, 2, '#3f4a5a');
    for (let x = 10; x < 22; x += 2) d.p(x, 23, '#5b6779');
    d.r(5, 27, 22, 1, '#6e6553');
  }),
  'exam-desk': hd((d) => {
    // small wall desk with a charting monitor, keyboard, mouse and a tissue box
    deskTop(d);
    d.r(14, 13, 4, 3, '#3a4350');
    d.r(12, 15, 8, 2, '#2a2f38');
    panel(d, 6, 0, 20, 14, '#3a4350', { outline: '#1f2633', light: '#4a5466' });
    d.r(8, 2, 16, 10, '#eef3f6');
    d.r(8, 2, 16, 2, '#7fb3d9');
    d.r(9, 2, 4, 1, '#ffffff', 0.6);
    d.r(10, 5, 9, 1, '#9aa6b2');
    d.r(10, 7, 6, 1, '#9aa6b2');
    d.r(10, 9, 8, 1, '#9aa6b2');
    d.r(19, 7, 4, 3, A.gold);
    d.r(19, 7, 4, 1, A.light);
    panel(d, 8, 18, 16, 5, C.offWhite, { outline: '#9aa5b1', light: '#ffffff' });
    for (let x = 10; x < 22; x += 2) { d.p(x, 19, '#b8c0c9'); d.p(x + 1, 21, '#b8c0c9'); }
    panel(d, 26, 18, 3, 5, C.offWhite, { outline: '#9aa5b1' });
    panel(d, 1, 12, 6, 7, '#f5f7f9', { outline: '#9aa5b1' });
    d.r(2, 15, 4, 2, '#7fb3d9');
    d.r(3, 9, 2, 4, '#ffffff');
    d.p(2, 10, '#eef2f6');
    d.p(5, 11, '#eef2f6');
  }),
  'rolling-stool': hd((d) => {
    softShadow(d, 17, 28, 11, 2.8);
    // five-star base with casters
    for (const [x, y] of [[6, 26], [26, 26], [10, 28], [22, 28]]) line(d, 16, 24, x, y, '#2e3440');
    for (const [x, y] of [[5, 26], [25, 26], [9, 28], [21, 28]]) { d.r(x, y, 3, 2, '#1f2633'); d.p(x, y, '#5b6470'); }
    d.r(13, 23, 7, 2, '#2e3440');
    // gas lift
    d.r(15, 14, 3, 10, K.steel);
    d.r(15, 14, 1, 10, K.steelLight);
    d.r(17, 14, 1, 10, K.steelDark);
    // padded round seat
    d.ellipse(16, 10, 10, 6, '#1f252e');
    d.ellipse(16, 9.5, 9.2, 5.2, '#2e3440');
    d.ellipse(16, 8.5, 9, 4.4, '#4a5466');
    d.ellipse(14, 7.5, 4.5, 2, '#5d6874');
    d.ellipse(12.5, 7, 1.8, 0.8, '#8a95a1');
  }),
  'side-chair': hd((d) => armChair(d, SG.sage, SG.deep, SG.light)),
  'clinic-chairs': hd((d) => {
    // two joined waiting-room seats in gold vinyl with wood arms
    softShadow(d, 17, 29, 16, 2.6);
    d.r(0, 22, 32, 3, K.woodDeep);
    d.r(0, 22, 32, 1, K.woodDark);
    for (const x of [2, 28]) d.r(x, 25, 2, 4, K.woodDeep);
    for (const x0 of [0, 16]) {
      panel(d, x0 + 2, 4, 12, 12, A.gold, { outline: A.deep, light: A.light, dark: A.dark });
      d.r(x0 + 4, 9, 8, 1, A.dark, 0.6);
      d.r(x0 + 4, 6, 2, 7, '#ffffff', 0.15);
      panel(d, x0 + 2, 15, 12, 7, A.gold, { outline: A.deep, light: A.light, dark: A.dark });
    }
    for (const x of [0, 15, 30]) {
      d.r(x, 12, 2, 11, K.woodDark);
      d.r(x, 13, 1, 10, K.wood);
      d.r(x, 12, 2, 1, K.woodTop);
    }
  }),
  'magazine-table': hd((d) => {
    softShadow(d, 18, 29, 14, 2.6);
    for (const x of [4, 26]) d.r(x, 22, 2, 6, K.woodDeep);
    panel(d, 2, 11, 28, 12, K.woodLight, { outline: K.woodDeep, light: K.woodTop });
    d.r(3, 19, 26, 3, K.wood);
    d.r(3, 19, 26, 1, K.woodDark, 0.6);
    // magazines and a pamphlet
    panel(d, 5, 11, 10, 8, '#7fb3d9', { outline: '#3f6f99', light: '#a9cfe9' });
    d.r(7, 13, 5, 1, '#ffffff');
    d.r(7, 15, 6, 2, '#ffffff', 0.6);
    panel(d, 12, 13, 10, 7, '#e58f84', { outline: '#a8504a', light: '#f2b2a8' });
    d.r(14, 15, 4, 1, '#ffffff');
    d.ellipse(17.5, 17.5, 1.5, 1, '#ffffff', 0.6);
    panel(d, 22, 11, 6, 6, '#8fc79a', { outline: '#4f8a5c', light: '#b4dcbb' });
    d.r(24, 12, 1, 4, '#4f8a5c', 0.5);
  }),
  'magazine-rack': hd((d) => {
    softShadow(d, 18, 30, 13, 2.2);
    panel(d, 4, 2, 24, 27, K.woodDark, { outline: K.woodDeep, light: K.wood });
    d.r(6, 4, 20, 23, '#6e5640');
    const covers = [['#7fb3d9', '#e58f84', '#f0cf6e'], ['#8fc79a', '#c9a0d8', '#7fb3d9'], ['#f0cf6e', '#8fc79a', '#e58f84']];
    covers.forEach((row, k) => {
      const y = 4 + k * 8;
      row.forEach((c, i) => {
        const x = 6 + i * 7;
        d.r(x, y, 6, 7, c);
        d.r(x, y, 6, 1, tone(c, 0.3));
        d.r(x + 5, y, 1, 7, tone(c, -0.2));
        d.r(x + 1, y + 2, 4, 1, '#ffffff', 0.75);
      });
      d.r(5, y + 5, 22, 3, K.wood);
      d.r(5, y + 5, 22, 1, K.woodLight);
      d.r(5, y + 7, 22, 1, K.woodDeep);
    });
  }),
  'toy-box': hd((d) => {
    softShadow(d, 18, 29, 14, 2.6);
    panel(d, 4, 11, 24, 17, '#d98f4a', { outline: '#8a4f22', light: '#eab27a', dark: '#b06c32' });
    d.r(6, 12, 20, 2, '#7a4420');
    // a ball and a letter block sticking out of the top
    ball(d, 11, 9, 5, 5, '#e58f84');
    d.r(9, 6, 1, 6, '#ffffff', 0.5);
    panel(d, 18, 5, 7, 8, '#7fb3d9', { outline: '#3f6f99', light: '#a9cfe9' });
    d.r(20, 7, 3, 1, '#ffffff'); d.r(20, 7, 1, 4, '#ffffff'); d.r(20, 10, 3, 1, '#ffffff');
    d.r(5, 14, 22, 1, '#b06c32');
    d.r(5, 20, 22, 1, '#b06c32', 0.5);
    d.ellipse(11, 22, 2.2, 2.2, '#f0cf6e');
    d.ellipse(21, 22, 2.2, 2.2, '#8fc79a');
    d.p(10, 21, '#ffffff', 0.6); d.p(20, 21, '#ffffff', 0.6);
  }),
  'bead-maze': hd((d) => {
    softShadow(d, 18, 29, 13, 2.6);
    panel(d, 4, 20, 24, 8, K.woodLight, { outline: K.woodDeep, light: K.woodTop });
    d.r(5, 24, 22, 3, K.wood);
    for (const x of [6, 24]) { d.r(x, 5, 2, 16, K.steelDark); d.r(x, 5, 1, 16, K.steel); }
    // looping wires with beads on them
    const wires = [
      [(x) => 9 + Math.round(4 * Math.sin(x * 0.4)), '#d94b4b', [['#f0cf6e', 10], ['#8fc79a', 15], ['#e58f84', 20]]],
      [(x) => 15 + Math.round(2.5 * Math.cos(x * 0.45)), '#2f5f8a', [['#c9a0d8', 12], ['#f0cf6e', 18]]],
    ];
    for (const [f, c, beads] of wires) {
      for (let x = 9; x <= 24; x++) line(d, x - 1, f(x - 1), x, f(x), c);
      for (const [bc, x] of beads) ball(d, x, f(x) + 0.5, 2.2, 2.2, bc);
    }
  }),
  'kid-table': hd((d) => {
    // round kids' table with two little chairs, a drawing and crayons
    softShadow(d, 18, 28, 14, 3);
    panel(d, 1, 6, 5, 8, '#7fb3d9', { outline: '#3f6f99', light: '#a9cfe9' });
    panel(d, 1, 13, 5, 6, '#5f93b9', { outline: '#3f6f99' });
    panel(d, 26, 6, 5, 8, '#e58f84', { outline: '#a8504a', light: '#f2b2a8' });
    panel(d, 26, 13, 5, 6, '#c96f64', { outline: '#a8504a' });
    for (const x of [2, 4, 27, 29]) d.r(x, 19, 1, 4, '#5f4a37');
    for (const x of [9, 21]) { d.r(x, 19, 2, 8, '#b8962f'); d.r(x, 19, 1, 8, '#d1ad4c'); }
    d.ellipse(16, 14, 11.5, 7.5, '#a8862a');
    d.ellipse(16, 13, 11, 6.8, '#f0cf6e');
    d.ellipse(15, 12, 9, 5, '#f6dc8e');
    panel(d, 12, 9, 9, 7, '#ffffff', { outline: '#c9c4b8' });
    d.ellipse(14.5, 11.5, 1.2, 1.2, '#f0cf6e');
    d.r(16, 12, 3, 2, '#e58f84');
    d.r(16, 14, 4, 1, '#8fc79a');
    d.r(7, 12, 3, 1, C.red);
    d.r(22, 14, 3, 1, C.green);
    d.r(9, 15, 3, 1, '#2f5f8a');
  }),
  'rocking-horse': hd((d) => {
    softShadow(d, 18, 29, 13, 2.4);
    // curved rocker and legs
    for (let x = 3; x <= 28; x++) {
      const y = 25 - Math.round(((x - 15.5) / 12.5) ** 2 * 3);
      d.r(x, y, 1, 2, K.woodDark);
      d.p(x, y, K.woodLight);
    }
    d.r(9, 18, 2, 7, K.woodDark);
    d.r(21, 18, 2, 7, K.woodDark);
    // body, head, mane, tail, saddle
    d.ellipse(15, 15, 9, 4.6, '#9a5c2b');
    d.ellipse(15, 14.6, 8.2, 3.9, '#d98f4a');
    d.ellipse(13, 13, 5, 1.6, '#eab27a');
    d.r(20, 6, 5, 9, '#9a5c2b');
    d.r(21, 6, 4, 9, '#d98f4a');
    d.r(23, 8, 5, 5, '#9a5c2b');
    d.r(23, 8, 4, 4, '#d98f4a');
    d.r(21, 6, 4, 1, '#eab27a');
    d.r(21, 4, 2, 2, '#b06c32');
    d.p(23, 8, C.ink);
    d.p(26, 11, '#6b4a2f');
    for (let y = 5; y < 15; y++) d.r(19 - (y % 2), y, 2, 1, '#6b4a2f');
    for (let y = 12; y < 20; y++) d.r(5 + (y % 2), y, 2, 1, '#6b4a2f');
    panel(d, 11, 10, 7, 4, C.red, { outline: C.redDark });
    d.r(14, 14, 1, 4, '#5f4a37');
    d.r(19, 9, 3, 1, K.steelDark); // hand peg
  }),
  kiosk: hd((d) => {
    // check-in kiosk: tablet on a pedestal
    softShadow(d, 18, 29, 9, 2.4);
    d.r(10, 26, 12, 2, K.steelDark);
    d.r(8, 28, 16, 2, '#5d6773');
    d.r(8, 28, 16, 1, K.steel);
    d.r(14, 14, 4, 12, K.steel);
    d.r(14, 14, 1, 12, K.steelLight);
    d.r(17, 14, 1, 12, K.steelDark);
    panel(d, 6, 2, 20, 14, '#3a4350', { outline: '#1f2633', light: '#4a5466' });
    d.r(8, 4, 16, 10, '#eef3f6');
    d.r(8, 4, 16, 2, A.gold);
    d.r(10, 7, 12, 1, '#9aa6b2');
    panel(d, 11, 9, 10, 4, A.light, { outline: A.dark, light: A.pale });
    for (let i = 0; i < 4; i++) d.p(9 + i, 13 - i, '#ffffff', 0.4);
    d.r(13, 15, 6, 1, '#1f2633'); // card slot
  }),
  'reception-desk': hd((d) => {
    counterFront(d);
    // clipboard and sticky notes on the top
    panel(d, 5, 1, 8, 7, '#ffffff', { outline: '#b8c0c9' });
    d.r(7, 0, 4, 2, K.steelDark);
    d.r(7, 3, 4, 1, '#9aa6b2');
    d.r(7, 5, 3, 1, '#9aa6b2');
    d.r(19, 2, 5, 4, '#f0cf6e');
    d.r(19, 2, 5, 1, '#f6dc8e');
    d.r(22, 4, 4, 3, '#f2a7a7');
    line(d, 15, 6, 18, 4, '#2f5f8a');
  }),
  'reception-pc': hd((d) => {
    counterFront(d);
    // back of a monitor and a desk phone
    panel(d, 8, 0, 16, 6, '#3a4350', { outline: '#1f2633', light: '#4a5466' });
    for (let x = 11; x < 21; x += 2) d.r(x, 2, 1, 2, '#2a2f38');
    d.r(14, 6, 4, 2, '#2a2f38');
    panel(d, 25, 2, 6, 5, '#2e3440', { outline: '#141822', light: '#454e5c' });
    d.r(25, 1, 6, 2, '#1f2633');
    d.p(28, 4, '#44d17a');
  }),
  'file-cabinet': hd((d) => {
    softShadow(d, 18, 30, 13, 2.2);
    panel(d, 4, 2, 24, 27, '#d8cfbb', { outline: '#8d836c', light: '#ece5d6', dark: '#b3a88f' });
    for (const y of [5, 13, 21]) {
      panel(d, 6, y, 20, 7, '#e3dbc8', { outline: '#a39880', light: '#f1ebdd' });
      d.r(13, y + 1, 6, 2, '#f5f7f9');
      d.r(14, y + 1, 4, 1, A.dark, 0.6);
      d.r(13, y + 4, 6, 1, K.steelDark);
      d.r(13, y + 5, 6, 1, K.steelLight);
    }
  }),
  'scale-upper': hd((d) => {
    // physician scale, top: height rod with its head piece, and the balance beam with sliding weights
    d.r(14, 0, 4, 32, K.steel);
    d.r(14, 0, 1, 32, K.steelLight);
    d.r(17, 0, 1, 32, K.steelDark);
    for (let y = 6; y < 20; y += 2) d.r(15, y, y % 4 ? 1 : 2, 1, K.steelDeep);
    d.r(18, 2, 11, 3, K.steelDark);
    d.r(18, 2, 11, 1, K.steelLight);
    d.r(27, 2, 2, 5, K.steelDark);
    panel(d, 3, 22, 26, 5, K.steel, { outline: K.steelDeep, light: K.steelLight });
    for (let x = 5; x < 27; x += 2) d.p(x, 24, K.steelDark);
    panel(d, 8, 20, 4, 8, '#3f4a5a', { outline: '#252c37', light: '#5b6779' });
    panel(d, 19, 21, 3, 6, '#3f4a5a', { outline: '#252c37', light: '#5b6779' });
    d.r(27, 20, 2, 10, K.steelDark);
  }),
  'scale-lower': hd((d) => {
    softShadow(d, 18, 28, 14, 3);
    d.r(14, 0, 4, 18, K.steel);
    d.r(14, 0, 1, 18, K.steelLight);
    d.r(17, 0, 1, 18, K.steelDark);
    panel(d, 4, 16, 24, 12, '#e9e4d8', { outline: '#9d9686', light: '#fbf8ef', dark: '#b9b2a2' });
    d.r(6, 18, 20, 6, '#3f4a5a');
    d.r(6, 18, 20, 1, '#5b6779');
    for (let x = 7; x < 26; x += 2) d.r(x, 19, 1, 5, '#353e4c');
    d.r(6, 28, 4, 2, '#2e3440');
    d.r(22, 28, 4, 2, '#2e3440');
  }),
  'vitals-stand': hd((d) => {
    // automatic BP / pulse-ox / thermometer unit on a rolling stand
    softShadow(d, 18, 29, 9, 2.4);
    d.r(14, 16, 3, 10, K.steelDark);
    d.r(14, 16, 1, 10, K.steel);
    d.r(8, 26, 16, 2, K.steelDark);
    d.r(8, 26, 16, 1, K.steel);
    for (const x of [7, 15, 22]) d.r(x, 28, 3, 2, C.ink);
    panel(d, 6, 2, 20, 14, '#e9e4d8', { outline: '#8d8676', light: '#fbf8ef', dark: '#c9c2b2' });
    d.r(8, 4, 12, 9, C.screen);
    d.r(9, 5, 4, 2, '#e87878');
    d.r(14, 5, 3, 2, '#e87878');
    d.r(9, 8, 3, 2, '#44d17a');
    d.p(14, 8, '#44d17a');
    d.r(9, 11, 7, 1, '#7cc4ff');
    d.r(21, 4, 3, 4, '#7cc4ff');
    d.r(21, 4, 1, 4, '#a9d8ff');
    d.r(21, 10, 3, 4, A.gold);
    d.r(21, 10, 1, 4, A.light);
    panel(d, 3, 16, 9, 6, '#2f5f8a', { outline: '#1e3d5c', light: C.blue });
    for (let y = 16; y < 24; y++) d.r(20 + ((y >> 1) % 2), y, 2, 1, '#2e3440');
  }),
  'draw-chair': hd((d) => {
    // blood-draw chair: padded seat, tall back and a flip-down arm board
    softShadow(d, 18, 29, 13, 2.6);
    panel(d, 6, 0, 20, 16, U.base, { outline: U.deep, light: U.light, dark: U.dark });
    d.r(8, 5, 16, 1, U.dark);
    d.r(9, 7, 2, 7, '#ffffff', 0.12);
    panel(d, 6, 15, 20, 7, U.base, { outline: U.deep, light: U.light, dark: U.dark });
    for (const x of [2, 26]) d.r(x, 16, 2, 6, K.steelDark);
    panel(d, 0, 12, 9, 4, U.base, { outline: U.deep, light: U.light });
    panel(d, 24, 12, 7, 4, U.base, { outline: U.deep, light: U.light });
    d.r(8, 22, 16, 4, K.steelDark);
    d.r(8, 22, 16, 1, K.steel);
    d.r(6, 26, 20, 2, '#2e3440');
  }),
  'lab-counter': hd((d) => {
    // cabinet counter with a centrifuge and a rack of collection tubes
    softShadow(d, 16, 30, 17, 2);
    d.r(0, 10, 32, 4, '#d9dde2');
    d.r(0, 10, 32, 1, '#f0f2f4');
    d.r(0, 13, 32, 1, '#b8c0c9');
    cabinetFront(d, 0, 14, 32, 15);
    d.r(15, 15, 2, 13, '#cdbf9f');
    for (const x of [11, 19]) d.r(x, 19, 2, 4, K.steelDark);
    d.r(0, 28, 32, 2, '#9d8f70');
    // centrifuge
    panel(d, 2, 3, 13, 10, '#e9edf0', { outline: '#8d98a3', light: '#ffffff' });
    d.ellipse(8.5, 6.5, 5, 2.8, '#9aa8b5');
    d.ellipse(8.5, 6, 4.2, 2.2, '#cfd8df');
    d.r(8, 5, 2, 2, K.steelDark);
    d.r(3, 10, 11, 2, '#9aa6b2');
    d.p(12, 10, '#44d17a');
    // tube rack
    const caps = ['#9b6fd0', C.red, '#4a7fb0', A.gold, C.greenLight];
    caps.forEach((c, i) => {
      const x = 18 + i * 2.4 | 0;
      d.r(x, 3, 2, 7, '#f5f7f9');
      if (i % 2 === 0) d.r(x, 6, 2, 4, '#a83a3a');
      d.r(x, 1, 2, 2, c);
    });
    d.r(17, 8, 13, 4, K.steelDark);
    d.r(17, 8, 13, 1, K.steel);
  }),
  'vax-fridge-upper': hd((d) => {
    // glass-door vaccine fridge with a digital temperature display
    d.r(2, 0, 28, 32, '#e9edf0');
    d.r(2, 0, 28, 1, '#8d98a3');
    d.r(2, 0, 1, 32, '#8d98a3');
    d.r(3, 1, 1, 31, '#ffffff');
    d.r(28, 1, 1, 31, K.steelDark);
    d.r(29, 0, 1, 32, '#5d6773');
    d.r(4, 2, 23, 5, '#d9dde2');
    d.r(18, 3, 8, 3, C.screen);
    d.r(19, 4, 2, 1, '#7cc4ff'); d.r(22, 4, 3, 1, '#7cc4ff');
    d.p(6, 4, '#44d17a');
    // glass door, shelves of vaccine boxes
    d.r(4, 8, 23, 24, '#7d8794');
    vgrad(d, 5, 9, 21, 23, '#b8d8e6', '#a7c8d6');
    const boxes = ['#ffffff', '#f0cf6e', '#7fb3d9', '#e58f84'];
    for (const y of [11, 23]) for (let k = 0; k < 4; k++) {
      const c = boxes[(k + y) % 4];
      d.r(6 + k * 5, y, 4, 6, c);
      d.r(6 + k * 5, y, 4, 1, tone(c, 0.3));
      d.r(9 + k * 5, y, 1, 6, tone(c, -0.15));
    }
    for (const y of [17, 29]) { d.r(5, y, 21, 1, K.steelDark); d.r(5, y - 1, 21, 1, K.steel, 0.6); }
    d.r(23, 12, 2, 14, K.steelLight);
    d.r(24, 12, 1, 14, K.steelDark);
    for (let i = 0; i < 8; i++) d.p(7 + i, 22 - i * 1.5 | 0, '#ffffff', 0.4);
  }),
  'vax-fridge-lower': hd((d) => {
    softShadow(d, 18, 30, 15, 2);
    d.r(2, 0, 28, 30, '#e9edf0');
    d.r(2, 0, 1, 30, '#8d98a3');
    d.r(3, 0, 1, 30, '#ffffff');
    d.r(28, 0, 1, 30, K.steelDark);
    d.r(29, 0, 1, 30, '#5d6773');
    // the glass door carries on from the upper tile
    d.r(4, 0, 23, 20, '#7d8794');
    vgrad(d, 5, 0, 21, 19, '#a7c8d6', '#9fc2d2');
    const boxes = ['#7fb3d9', '#ffffff', '#8fc79a', '#f0cf6e'];
    for (const [y, o] of [[2, 0], [11, 2]]) for (let k = 0; k < 4; k++) {
      const c = boxes[(k + o) % 4];
      d.r(6 + k * 5, y, 4, 6, c);
      d.r(6 + k * 5, y, 4, 1, tone(c, 0.3));
      d.r(9 + k * 5, y, 1, 6, tone(c, -0.15));
    }
    d.r(5, 8, 21, 1, K.steelDark);
    d.r(5, 7, 21, 1, K.steel, 0.6);
    d.r(23, 0, 2, 6, K.steelLight);
    d.r(24, 0, 1, 6, K.steelDark);
    for (let i = 0; i < 6; i++) d.p(9 + i, 14 - i * 1.5 | 0, '#ffffff', 0.4);
    // vent grille and kick plate
    d.r(4, 21, 23, 6, '#d9dde2');
    for (const y of [22, 24]) d.r(6, y, 19, 1, '#9aa6b2');
    d.r(2, 28, 28, 2, K.steelDeep);
  }),
  ...pictureArtHD('community-board', 3, 1, communityBoard, (d) => faceUpperHD(d)),
};

/**
 * The community board in the waiting room (96x32 px): a cork board of flyers. A walking group, a
 * farmers' market, blood pressure checks, a quit-smoking class. Little pictures only, no writing.
 */
function communityBoard(P) {
  P.r(4, 4, 91, 25, '#0b0f1e', 0.15);
  P.r(2, 2, 92, 25, '#5f4430');
  P.r(3, 3, 90, 23, '#8a6545');
  P.r(3, 3, 90, 1, '#a8835e');
  P.r(3, 3, 1, 23, '#a8835e');
  P.r(3, 25, 90, 1, '#6e4f34');
  P.r(5, 5, 86, 19, '#c9a77c');
  const rnd = rand(83);
  for (let i = 0; i < 220; i++) P.p(5 + Math.floor(rnd() * 86), 5 + Math.floor(rnd() * 19), ['#b8956a', '#d6b890', '#a9855a'][i % 3]);
  P.r(5, 5, 86, 1, '#0b0f1e', 0.12);
  P.r(5, 5, 1, 19, '#0b0f1e', 0.12);
  const flyers = [[8, 6, 16, 17, '#ffffff', '#5a9a48'], [28, 7, 14, 16, '#fdf3c4', '#e9a53a'], [46, 6, 18, 14, '#ffffff', '#e85d5d'],
    [68, 7, 18, 16, '#e4f3fa', '#4a7fb0']];
  for (const [x, y, w, h, paper, ink] of flyers) {
    P.r(x + 1, y + 1, w, h, '#0b0f1e', 0.18);
    P.r(x, y, w, h, paper);
    P.r(x, y, w, 3, ink);
    P.r(x, y, w, 1, '#ffffff', 0.3);
    for (let k = y + h - 5; k < y + h - 1; k += 2) P.r(x + 2, k, w - 4 - (k % 3), 1, '#9aa3ad');
  }
  // walking group: two little walkers on a path
  P.r(10, 16, 12, 1, '#c9b38a');
  for (const [x, c] of [[12, '#5a9a48'], [17, '#4a7fb0']]) {
    P.ellipse(x + 0.5, 10.5, 1.2, 1.2, '#e0b896');
    P.r(x, 12, 2, 3, c);
    P.p(x - 1, 15, '#3a4350'); P.p(x + 2, 15, '#3a4350');
  }
  // farmers' market: an apple and a carrot
  P.ellipse(33, 13, 2.4, 2.4, '#d94b4b'); P.p(32, 12, '#f08a8a'); P.p(33, 10, '#3f8f4f');
  for (let k = 0; k < 4; k++) P.r(37 + k * 0.5 | 0, 11 + k, 3 - (k >> 1), 1, '#f08a3a');
  P.r(38, 10, 1, 1, '#62b06f');
  // blood pressure checks: a red cross
  P.r(53, 10, 4, 8, '#e85d5d'); P.r(51, 12, 8, 4, '#e85d5d');
  // quit smoking: a cigarette with a "no" circle
  P.ellipse(77, 15, 5, 5, '#d94b4b'); P.ellipse(77, 15, 3.8, 3.8, '#e4f3fa');
  P.r(73, 15, 7, 2, '#ffffff'); P.r(80, 15, 2, 2, '#e9a53a');
  for (let k = 0; k < 7; k++) P.p(74 + k, 12 + k, '#d94b4b');
  // pins
  for (const [x, y, c] of [[16, 6, '#e85d5d'], [35, 7, '#4a7fb0'], [55, 6, '#f2c84b'], [77, 7, '#5a9a48']]) {
    P.ellipse(x, y + 0.5, 1.4, 1.4, c);
    P.p(x - 1, y, '#ffffff', 0.7);
  }
}

// ---------------------------------------------------------------------------------------------
// Map
// ---------------------------------------------------------------------------------------------
const f = createFloor({ id: 'fm', W: 58, H: 33, tiles: TILES, art: ART });
const { F, deco, prop } = f;
f.solid();

const GOLD = F('fm-face-lower');
const SAGE = F('exam-face-lower');
const HALL = F('fm-hall');
const EXAM = F('exam-floor');

const lobby = { x0: 1, x1: 15 };
const workroom = { x0: 17, x1: 23, door: 20 };
const northExams = [28, 34, 40, 46, 52].map((x0, i) => ({ x0, x1: x0 + 4, door: x0 + 3, n: i + 1 }));
const southExams = [17, 25, 33, 41, 49].map((x0, i) => ({ x0, x1: x0 + 6, door: x0 + 5, n: i + 6 }));
const triage = { x0: 1, x1: 7, door: 4 };
const lab = { x0: 9, x1: 15, door: 12 };
const vaccines = { x0: 17, x1: 25, door: 21 };
const station = { x0: 27, x1: 41 };
const supply = { x0: 43, x1: 51, door: 47 };

// ---- Areas --------------------------------------------------------------------------------
f.room({ ...lobby, y0: 1, y1: 24, floor: F('fm-wood'), lower: GOLD });
f.room({ ...workroom, y0: 1, y1: 6, floor: F('fm-carpet'), lower: GOLD });
for (const r of northExams) f.room({ ...r, y0: 1, y1: 6, floor: EXAM, lower: SAGE });

// the hallway loop: north hall, east corridor, south hall (whose north wall is the core's south wall)
f.faces(16, f.W - 2, 8, 'face-upper', GOLD);
f.open(16, 10, f.W - 2, 12, HALL);
f.open(53, 13, f.W - 2, 21, HALL);
f.faces(16, 52, 20, 'face-upper', GOLD);
f.open(16, 22, f.W - 2, 24, HALL);

// the core
f.room({ ...vaccines, y0: 14, y1: 18, floor: EXAM, lower: SAGE });
f.faces(station.x0, station.x1, 14, 'face-upper', GOLD);
f.open(station.x0, 16, station.x1, 21, HALL); // nurses' station: open to the south hall
f.room({ ...supply, y0: 14, y1: 18, floor: 'supply-floor', lower: GOLD });

// south side
f.room({ ...triage, y0: 26, y1: 31, floor: EXAM, lower: SAGE });
f.room({ ...lab, y0: 26, y1: 31, floor: EXAM, lower: SAGE });
for (const r of southExams) f.room({ ...r, y0: 26, y1: 31, floor: EXAM, lower: SAGE });

// floor details: entrance mat, kids' play mat
for (const [x, y] of [[3, 3], [4, 3], [3, 4], [4, 4]]) f.put('floor', x, y, F('entry-mat'));
for (let y = 19; y <= 24; y++) for (let x = 1; x <= 6; x++) f.put('floor', x, y, F('play-mat'));

// doors
f.door(workroom.door, 7, HALL);
for (const r of northExams) f.door(r.door, 7, HALL);
f.door(vaccines.door, 13, HALL);
f.door(supply.door, 19, 'supply-floor');
f.door(triage.door, 25, EXAM);
f.door(lab.door, 25, EXAM);
for (const r of southExams) f.door(r.door, 25, EXAM);

f.elevator(25, 8);

// ---- Wall decorations ---------------------------------------------------------------------
// waiting room: entrance doors, windows, TV, clock
deco(1, 1, 'window-upper'); deco(1, 2, 'window-lower');
deco(3, 1, F('entry-ul')); deco(4, 1, F('entry-ur'));
deco(3, 2, F('entry-ll')); deco(4, 2, F('entry-lr'));
for (const x of [6, 7]) { deco(x, 1, 'window-upper'); deco(x, 2, 'window-lower'); }
deco(9, 1, F('face-tv'));
deco(11, 1, 'face-clock');
picture(f, 'community-board', 3, 1, 12, 1); // community board (x 12-14)
deco(15, 1, F('face-poster'));
// provider workroom
deco(18, 1, 'whiteboard-l'); deco(19, 1, 'whiteboard-m'); deco(20, 1, 'whiteboard-r');
deco(22, 1, 'face-clock');
deco(23, 1, 'face-board');
// exam rooms
const posters = [F('face-anatomy'), 'face-picture', F('face-growth'), F('face-anatomy'), 'face-picture'];
for (const [i, r] of northExams.entries()) {
  const a = r.x0;
  deco(a, 1, F('face-gloves')); deco(a, 2, F('face-sharps'));
  deco(a + 1, 2, F('face-bp'));
  deco(a + 2, 1, F('face-diag'));
  deco(a + 3, 1, 'window-upper'); deco(a + 3, 2, 'window-lower');
  deco(a + 4, 1, posters[i]);
}
for (const [i, r] of southExams.entries()) {
  const a = r.x0;
  deco(a, 26, F('face-gloves')); deco(a, 27, F('face-sharps'));
  deco(a + 1, 26, posters[(i + 2) % 5]);
  deco(a + 2, 27, F('face-bp'));
  deco(a + 3, 26, F('face-diag'));
  deco(a + 4, 26, i % 2 ? 'face-picture' : F('face-poster'));
  deco(a + 6, 26, 'face-sanitizer');
}
// triage, lab
deco(2, 26, F('face-growth')); deco(3, 27, F('face-bp')); deco(5, 26, F('face-eye-chart')); deco(1, 26, F('face-gloves')); deco(6, 26, 'face-picture'); deco(7, 26, 'face-sanitizer');
deco(9, 26, F('face-gloves')); deco(10, 27, F('face-sharps')); deco(11, 26, F('face-poster')); deco(14, 26, 'face-picture'); deco(15, 26, 'face-sanitizer');
// core
deco(19, 14, 'face-board'); deco(20, 15, F('face-sharps')); deco(23, 14, 'face-clock');
deco(29, 14, F('face-poster'));
deco(31, 14, 'whiteboard-l'); deco(32, 14, 'whiteboard-m'); deco(33, 14, 'whiteboard-r');
deco(35, 14, 'face-clock'); deco(37, 14, 'face-board'); deco(39, 14, F('face-tv'));
deco(46, 14, 'face-board');
// north hall
deco(17, 8, F('face-poster')); deco(workroom.door - 1, 8, 'face-sign'); deco(workroom.door + 1, 8, 'face-sanitizer');
deco(22, 8, 'face-picture');
for (const r of northExams) { deco(r.door - 1, 8, 'face-sign'); if (r.door + 1 <= f.W - 2) deco(r.door + 1, 8, 'face-sanitizer'); }
deco(28, 8, 'face-arrow');
deco(35, 8, 'face-clock'); deco(41, 8, 'face-picture'); deco(47, 8, F('face-poster')); deco(53, 8, 'face-picture');
// south hall (the core's south wall)
deco(17, 20, 'face-picture'); deco(19, 20, F('face-poster')); deco(22, 20, 'face-arrow'); deco(24, 20, 'face-clock');
deco(44, 20, 'face-picture'); deco(46, 20, 'face-sign'); deco(48, 20, 'face-sanitizer'); deco(50, 20, F('face-poster'));

// ---- Furniture ----------------------------------------------------------------------------
// waiting room: entrance, check-in kiosk, reception desk (staff behind it), seating, kids' corner
prop(1, 3, 'plant');
prop(6, 3, F('kiosk'));
prop(8, 3, 'water-cooler');
prop(10, 2, 'shelf-upper'); prop(10, 3, 'shelf-lower');
prop(11, 3, F('file-cabinet')); prop(12, 3, F('file-cabinet'));
prop(13, 3, 'printer'); prop(15, 3, 'plant');
prop(11, 5, 'office-chair'); prop(13, 5, 'office-chair');
for (let x = 10; x <= 14; x++) prop(x, 6, F(x % 2 ? 'reception-pc' : 'reception-desk'));
prop(9, 6, F('reception-desk'));
for (const y of [9, 12, 15]) {
  prop(1, y, F('magazine-table'));
  for (let x = 2; x <= 6; x++) prop(x, y, F('clinic-chairs'));
}
for (const y of [10, 13]) {
  for (let x = 10; x <= 13; x++) prop(x, y, F('clinic-chairs'));
  prop(14, y, F('magazine-table'));
}
prop(15, 16, F('magazine-rack'));
prop(8, 13, F('aquarium'));
prop(9, 18, 'plant');
for (const y of [18, 21]) for (let x = 10; x <= 13; x++) prop(x, y, F('clinic-chairs'));
prop(14, 18, F('magazine-table'));
prop(9, 21, F('magazine-rack'));
prop(15, 20, 'plant');
// kids' corner
prop(1, 19, F('toy-box'));
prop(3, 19, F('rocking-horse'));
prop(6, 19, F('bead-maze'));
prop(2, 22, F('kid-table'));
prop(6, 23, F('toy-box'));
prop(7, 18, 'plant');

// provider workroom (Dr. Herrera's desk faces the door)
prop(17, 2, 'shelf-upper'); prop(17, 3, 'shelf-lower');
prop(22, 3, 'coffee'); prop(23, 3, 'printer');
for (const [x, kind] of [[18, 'desk-monitor'], [19, 'desk-papers'], [21, 'desk-papers'], [22, 'desk-monitor']]) prop(x, 5, kind);
prop(22, 6, 'office-chair'); prop(23, 6, 'plant');

// exam rooms: exam table, sink, charting desk, rolling stool, chair for the patient's companion
for (const r of northExams) {
  const a = r.x0;
  prop(a, 3, 'sink');
  f.bed(a + 1, 3, { bed: r.n, place: `Exam ${r.n}`, head: F('exam-head'), foot: F('exam-foot') });
  prop(a + 4, 3, F('exam-desk'));
  prop(a + 2, 5, F('rolling-stool'));
  prop(a, 6, F('side-chair'));
  if (r.n % 2) prop(a + 4, 6, 'bins'); else prop(a + 4, 5, F('side-chair'));
}
for (const r of southExams) {
  const a = r.x0;
  prop(a, 28, 'sink');
  f.bed(a + 2, 28, { bed: r.n, place: `Exam ${r.n}`, head: F('exam-head'), foot: F('exam-foot') });
  prop(a + 4, 28, F('exam-desk'));
  prop(a + 3, 30, F('rolling-stool'));
  prop(a + 6, 28, F('side-chair')); prop(a + 6, 29, F('side-chair'));
  prop(a, 31, 'bins');
  if (r.n % 2) prop(a + 6, 31, 'plant'); else prop(a + 1, 28, F('vitals-stand'));
}

// triage: scale with height rod, vitals unit, patient chair, desk
prop(1, 27, F('scale-upper')); prop(1, 28, F('scale-lower'));
prop(2, 28, F('vitals-stand'));
prop(3, 28, F('side-chair'));
prop(6, 28, F('exam-desk')); prop(6, 29, 'office-chair');
prop(1, 31, 'bins'); prop(7, 31, 'plant');

// lab: blood-draw chairs, counter with centrifuge and tubes, sink, supplies
prop(9, 28, F('draw-chair'));
prop(10, 28, F('lab-counter'));
prop(11, 28, 'sink');
prop(13, 28, F('lab-counter'));
prop(14, 27, 'supply-upper'); prop(14, 28, 'supply-lower');
prop(15, 30, F('draw-chair'));
prop(9, 31, 'bins');

// vaccines: two vaccine fridges, prep counter, sink, med cart, supplies
prop(17, 15, F('vax-fridge-upper')); prop(17, 16, F('vax-fridge-lower'));
prop(18, 15, F('vax-fridge-upper')); prop(18, 16, F('vax-fridge-lower'));
prop(19, 16, F('lab-counter'));
prop(20, 16, 'sink');
prop(22, 16, 'med-cart');
prop(24, 15, 'supply-upper'); prop(24, 16, 'supply-lower');
prop(25, 15, 'supply-upper'); prop(25, 16, 'supply-lower');
prop(25, 18, 'bins');

// nurses' station: counter facing the south hall, chairs and shelves behind it
prop(28, 19, F('reception-desk'));
for (let x = 29; x <= 39; x++) prop(x, 19, F(x % 3 === 0 ? 'reception-pc' : 'reception-desk'));
prop(40, 19, F('reception-desk'));
for (const x of [30, 33, 36, 39]) prop(x, 18, 'office-chair');
prop(27, 15, 'shelf-upper'); prop(27, 16, 'shelf-lower');
prop(28, 16, 'printer');
prop(30, 16, F('file-cabinet'));
prop(34, 16, F('vitals-stand'));
prop(38, 16, 'wow');
prop(41, 15, 'shelf-upper'); prop(41, 16, 'shelf-lower');

// supply
for (const x of [43, 44, 45, 49, 50]) { prop(x, 15, 'supply-upper'); prop(x, 16, 'supply-lower'); }
prop(51, 16, 'linen-cart');
prop(43, 18, 'wheelchair');
prop(51, 18, 'bins');

// hallways
for (const [x, y, name] of [
  [23, 10, 'plant'], [16, 12, 'plant'], [33, 12, 'wow'], [56, 10, 'plant'],
  [56, 15, 'wheelchair'], [56, 18, 'plant'],
  [26, 22, 'plant'], [42, 22, 'plant'], [52, 22, 'wow'], [56, 24, 'plant'],
]) prop(x, y, name);

// ---- Light, spawns, labels ----------------------------------------------------------------
f.autoShade();
f.lights(11, 18, f.W - 2);
f.lights(23, 18, f.W - 2);
f.lights(17, 55, 55);
f.lights(8, 3, 15, 6);
f.lights(17, 3, 15, 6);

f.start(20, 6, 'up');
f.attending(20, 4, 'down');

f.label('Waiting Room', 8, 0, 8);
f.label('Elevator', 26, 7, 4);
f.label('Workroom', 18.5, 7, 3);
for (const r of northExams) f.label(`Exam ${r.n}`, r.x0 + 1.5, 7, 3);
for (const r of southExams) f.label(`Exam ${r.n}`, r.x0 + 2.5, 25, 5);
f.label('Triage', 2.5, 25, 3);
f.label('Lab', 10.5, 25, 3);
f.label('Vaccines', 19, 13, 4);
f.label("Nurses' Station", (station.x0 + station.x1 + 1) / 2, 13, 8);
f.label('Supply', 45, 19, 4);

// ---- People who work here and things to look at (content/dialogue/fm-world.json) ---------------
f.person(12, 5, 'front-desk', { facing: 'down', counter: true });
f.person(34, 18, 'charge-nurse', { facing: 'down', counter: true });
f.person(20, 17, 'vaccine-nurse', { facing: 'down' });
f.person(4, 30, 'medical-assistant', { facing: 'up' });
f.person(12, 30, 'lab-tech', { facing: 'down' });
f.person(28, 22, 'resident', { facing: 'right', walk: [13, 0] });
f.person(5, 4, 'visitor', { facing: 'down' });
f.person(3, 20, 'visitor-2', { facing: 'right', walk: [8, 0] });
f.look(9, 2, 'waiting-tv');
f.look(3, 2, 'clinic-entrance', { w: 2 });
f.person(11, 16, 'health-worker', { facing: 'down' });
f.look(12, 2, 'community-board', { w: 3 });
f.look(5, 26, 'eye-chart', { h: 2 });

f.write();
