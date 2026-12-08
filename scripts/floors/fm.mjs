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

import { createFloor } from '../lib/floor-kit.mjs';
import { C, faceLower, faceUpper, plate, rand, deskTop } from '../lib/pixels.mjs';
import { picture, pictureArt, pictureTiles } from '../lib/pictures.mjs';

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
const U = { base: '#4f8590', light: '#73a7b1', dark: '#3a6670' };
const PAPER = '#f6f3ea';

/** Speckled sheet vinyl. */
function vinyl(d, base, light, dark, seed, n = 14) {
  d.r(0, 0, 16, 16, base);
  const rnd = rand(seed);
  for (let i = 0; i < n; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), rnd() < 0.5 ? light : dark);
}

/** Honey-coloured wood planks, 4px wide, running east-west with staggered joints. */
function planks(d) {
  d.r(0, 0, 16, 16, WD.base);
  const rnd = rand(41);
  const joints = [5, -1, 11, -1]; // joints on every other plank only, so the floor reads as long boards
  for (let row = 0; row < 4; row++) {
    const y = row * 4;
    const j = joints[row];
    if (j < 0) d.r(0, y, 16, 3, WD.alt, 0.6); else d.r(j, y, 16 - j, 3, WD.alt); // plank-to-plank tone
    d.r(0, y, 16, 1, WD.light, 0.5); // lit edge
    d.r(0, y + 3, 16, 1, WD.seam); // gap
    if (j >= 0) { d.r(j, y, 1, 3, WD.seam); d.r(j + 1, y, 1, 3, WD.light, 0.4); } // end joint
    for (let i = 0; i < 3; i++) d.r(Math.floor(rnd() * 14), y + 1 + Math.floor(rnd() * 2), 2 + Math.floor(rnd() * 3), 1, WD.dark, 0.55);
  }
}

/** Lower wall face with a panelled wainscot and a wood chair rail. */
function wainscot(d, c) {
  faceLower(d);
  d.r(0, 4, 16, 7, c.pale);
  d.r(0, 10, 16, 1, c.light);
  for (const x of [0, 8]) { d.r(x, 5, 1, 5, c.dark, 0.35); d.r(x + 1, 5, 1, 5, '#ffffff', 0.3); }
  d.r(0, 3, 16, 1, C.woodLight); d.r(0, 4, 16, 1, C.wood); d.r(0, 5, 16, 1, '#000000', 0.1); // chair rail
}
const goldLower = (d) => wainscot(d, A);
const sageLower = (d) => wainscot(d, SG);

/** One leaf of the sliding glass entrance doors (side 'l' or 'r'; upper or lower wall row). */
function entryDoor(d, side, upper) {
  const L = side === 'l';
  const X = (x, w = 1) => (L ? x : 16 - x - w);
  if (upper) faceUpper(d); else goldLower(d);
  const top = upper ? 3 : 0;
  d.r(X(1, 15), top, 15, (upper ? 16 : 13) - top, A.deep); // bronze frame
  if (upper) d.r(X(1, 15), 3, 15, 1, A.dark);
  const gy = upper ? 5 : 0;
  const gh = upper ? 11 : 12;
  // the view outside: sky and a tree above, shrubs and pavement below
  if (upper) {
    d.r(X(2, 13), gy, 13, gh, '#bfe2f2');
    d.r(X(2, 13), gy + 6, 13, 5, '#d8eef7');
    d.ellipse(L ? 7 : 9, 12, 5, 4, '#7fae6e');
    d.ellipse(L ? 6 : 10, 11, 3, 2.5, '#9cc488');
  } else {
    d.r(X(2, 13), 0, 13, 4, '#7fae6e'); d.r(X(2, 13), 0, 13, 1, '#9cc488');
    d.r(X(2, 13), 4, 13, 8, '#d4cfc4'); d.r(X(2, 13), 7, 13, 1, '#bdb7aa');
  }
  for (let k = 0; k < gh; k++) d.p(X(4 + ((k + (upper ? 0 : 5)) % 9)), gy + k, '#ffffff', 0.45); // reflection
  d.r(X(15), gy, 1, gh, A.dark); // where the leaves meet
  d.r(X(2), gy, 1, gh, '#ffffff', 0.25);
  if (upper) {
    d.r(X(2, 13), 7, 13, 1, A.dark); // door top rail
  } else {
    d.r(X(9, 4), 4, 4, 1, A.light); // pull handle
    d.r(X(1, 15), 12, 15, 4, C.steel); d.r(X(1, 15), 12, 15, 1, C.steelLight); d.r(X(1, 15), 15, 15, 1, C.steelDark); // threshold
  }
}

// ---- prop helpers ---------------------------------------------------------------------------
function chair(d, body, dark, light) {
  d.shadow(9, 14.5, 6, 1.5);
  d.r(3, 2, 10, 6, dark); d.r(4, 3, 8, 4, body); d.r(4, 3, 8, 1, light); // backrest
  d.r(3, 8, 10, 3, body); d.r(3, 8, 10, 1, light); d.r(3, 10, 10, 1, dark); // seat
  d.r(2, 6, 2, 5, C.woodDark); d.r(12, 6, 2, 5, C.woodDark); // arms
  d.r(2, 6, 2, 1, C.woodLight); d.r(12, 6, 2, 1, C.woodLight);
  d.r(3, 11, 1, 3, C.woodDeep); d.r(12, 11, 1, 3, C.woodDeep);
}

function cabinetFront(d, x, y, w, h) {
  d.r(x, y, w, h, '#efe6d2'); d.r(x, y, w, 1, '#fbf6ea'); d.r(x + w - 1, y, 1, h, '#cdbf9f'); d.r(x, y + h - 1, w, 1, '#b9ab8c');
}

const ART = {
  aquarium: (d) => {
    // fish tank on a wood cabinet (waiting room)
    d.shadow(9, 15, 8, 1.2);
    d.r(1, 9, 14, 6, C.woodDark); d.r(1, 9, 14, 1, C.woodLight); d.r(14, 9, 1, 6, C.woodDeep); d.r(7, 11, 2, 1, A.light);
    d.r(1, 1, 14, 8, '#2a2f38'); d.r(2, 1, 12, 1, '#3a4350'); // lid
    d.r(2, 2, 12, 7, '#5fa8c2'); d.r(2, 2, 12, 2, '#86c3d8'); d.r(2, 7, 12, 2, '#d9c08a'); // water, sand
    d.r(4, 4, 1, 3, '#4f9a5c'); d.r(5, 5, 1, 2, '#62b06f'); d.r(12, 3, 1, 4, '#4f9a5c'); // plants
    d.r(7, 4, 2, 1, '#f08a3a'); d.p(9, 4, '#f0b070'); d.r(9, 6, 2, 1, '#f0cf6e'); d.p(8, 6, '#e0b040'); // fish
    d.p(10, 3, '#ffffff', 0.7); d.p(10, 2, '#ffffff', 0.5); // bubbles
    d.r(2, 2, 1, 6, '#ffffff', 0.3);
  },
  // ---- floors ----
  'fm-wood': (d) => planks(d),
  'fm-hall': (d) => {
    vinyl(d, '#e2d9c6', '#ece5d6', '#d2c7b0', 43);
    d.r(0, 15, 16, 1, '#d2c7b0', 0.6); d.r(15, 0, 1, 16, '#d2c7b0', 0.6);
    d.r(0, 0, 16, 1, '#ece5d6', 0.5); d.r(0, 0, 1, 16, '#ece5d6', 0.5);
  },
  'exam-floor': (d) => {
    vinyl(d, '#e5e3da', '#f0eee7', '#d3d0c4', 47, 12);
    for (const o of [0, 8]) { d.r(o + 7, 0, 1, 16, '#d3d0c4', 0.6); d.r(0, o + 7, 16, 1, '#d3d0c4', 0.6); }
  },
  'fm-carpet': (d) => {
    d.r(0, 0, 16, 16, '#7d6548');
    const rnd = rand(53);
    for (let i = 0; i < 40; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), rnd() < 0.5 ? '#725b40' : '#8a7152');
    for (const x of [3, 11]) for (const y of [3, 11]) d.p(x, y, A.gold, 0.6); // small gold flecks in the weave
  },
  'play-mat': (d) => {
    const cols = ['#e3a196', '#94bddc', '#ead48f', '#a2cfa8'];
    for (let k = 0; k < 4; k++) {
      const x = (k % 2) * 8, y = Math.floor(k / 2) * 8;
      d.r(x, y, 8, 8, cols[k]);
      d.r(x, y, 8, 1, '#ffffff', 0.3); d.r(x, y, 1, 8, '#ffffff', 0.3);
      d.r(x, y + 7, 8, 1, '#000000', 0.12); d.r(x + 7, y, 1, 8, '#000000', 0.12);
    }
    // puzzle-piece tabs between the foam squares
    d.r(3, 7, 2, 2, cols[0]); d.r(11, 7, 2, 2, cols[3]); d.r(7, 3, 2, 2, cols[1]); d.r(7, 11, 2, 2, cols[2]);
  },
  'entry-mat': (d) => {
    d.r(0, 0, 16, 16, '#6d6152');
    const rnd = rand(59);
    for (let i = 0; i < 30; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), rnd() < 0.5 ? '#625747' : '#7a6d5c');
    for (let y = 2; y < 16; y += 3) d.r(0, y, 16, 1, '#5d5243', 0.7); // ribs
  },

  // ---- wall faces ----
  'fm-face-lower': goldLower,
  'exam-face-lower': sageLower,
  'entry-ul': (d) => entryDoor(d, 'l', true),
  'entry-ur': (d) => entryDoor(d, 'r', true),
  'entry-ll': (d) => entryDoor(d, 'l', false),
  'entry-lr': (d) => entryDoor(d, 'r', false),
  'face-diag': (d) => {
    // wall diagnostic set: otoscope and ophthalmoscope heads in their holders, coiled cords, specula box
    faceUpper(d);
    d.r(2, 6, 13, 6, '#000000', 0.15);
    d.r(1, 5, 13, 6, '#d9dde2'); d.r(1, 5, 13, 1, '#f0f2f4'); d.r(13, 5, 1, 6, C.steelDark);
    for (const x of [3, 7]) { d.r(x, 3, 2, 8, '#2e3440'); d.r(x, 3, 2, 1, '#5d6773'); d.r(x - 1, 2, 4, 2, C.steelDark); d.p(x, 2, C.steelLight); }
    d.p(4, 6, '#5d6773'); d.p(8, 6, '#5d6773');
    for (let y = 11; y < 15; y++) { d.p(3 + (y % 2), y, '#2e3440'); d.p(7 + (y % 2), y, '#2e3440'); } // cords
    d.r(10, 6, 3, 4, '#f5f7f9'); d.r(10, 6, 3, 1, C.steelDark); d.p(11, 8, '#9fd3f0'); // specula
  },
  'face-bp': (d) => {
    // wall-mounted blood pressure gauge with its hose and cuff basket
    sageLower(d);
    d.r(4, 1, 9, 8, '#000000', 0.15);
    d.r(3, 0, 9, 8, '#3f4a5a'); d.r(3, 0, 9, 1, '#5b6779'); // wall mount
    d.ellipse(7.5, 4, 3, 3, '#e8edf0'); d.ellipse(7.5, 4, 2, 2, '#fbfbf8');
    d.p(7, 4, C.ink); d.p(8, 3, C.red); d.p(9, 2, C.red); // needle
    d.r(10, 2, 1, 4, C.steel);
    d.r(3, 10, 10, 4, '#3f4a5a'); d.r(3, 10, 10, 1, '#5b6779'); // basket
    d.r(4, 9, 6, 2, '#2f5f8a'); d.r(4, 9, 6, 1, C.blue); // cuff
    for (let y = 9; y < 12; y++) d.p(12 - (y % 2), y, '#2e3440'); // hose
  },
  'face-sharps': (d) => {
    sageLower(d);
    d.r(5, 2, 8, 10, '#000000', 0.15);
    d.r(4, 1, 8, 10, C.red); d.r(4, 1, 8, 1, '#f08a8a'); d.r(11, 1, 1, 10, C.redDark);
    d.r(4, 1, 8, 3, '#e9e4d8'); d.r(6, 2, 4, 1, '#5d6773'); // lid with slot
    d.r(5, 6, 6, 3, '#f5f7f9', 0.85); // label patch (no text)
    d.r(6, 7, 4, 1, C.redDark, 0.6);
    d.r(3, 0, 1, 11, C.steelDark); d.r(12, 0, 1, 11, C.steelDark); // wall bracket
  },
  'face-gloves': (d) => {
    faceUpper(d);
    d.r(2, 5, 14, 9, '#000000', 0.15);
    d.r(1, 4, 14, 9, C.steelLight); d.box(1, 4, 14, 9, C.steelDark);
    const box = ['#7fa8d6', '#9b83c4', '#6fbdb0'];
    for (let k = 0; k < 3; k++) {
      const x = 2 + k * 4;
      d.r(x, 5, 4, 7, box[k]); d.r(x, 5, 4, 1, '#ffffff', 0.35); d.r(x + 3, 5, 1, 7, '#000000', 0.15);
      d.r(x + 1, 7, 2, 1, '#ffffff', 0.85); d.p(x + 1, 6, '#ffffff', 0.85); // glove poking out
    }
  },
  'face-tv': (d) => {
    faceUpper(d);
    d.r(2, 5, 14, 9, '#000000', 0.18);
    d.r(1, 4, 14, 9, '#2a2f38'); d.r(2, 5, 12, 7, '#3d6f8a');
    d.r(2, 5, 12, 3, '#5a93b0'); d.r(2, 10, 12, 2, '#6a9a62'); // a calm outdoor scene
    d.ellipse(11, 7, 1.5, 1.5, C.yellow);
    d.p(2, 5, '#ffffff', 0.4); d.p(3, 5, '#ffffff', 0.25);
    d.r(7, 13, 2, 1, '#2a2f38');
  },
  'face-growth': (d) => {
    // growth chart poster: grid and curves, no writing
    faceUpper(d);
    plate(d, 2, 3, 12, 11, '#fbf8ef', '#b9ab8c');
    for (let x = 4; x < 13; x += 2) d.r(x, 4, 1, 9, '#e2dccb');
    for (let y = 5; y < 13; y += 2) d.r(3, y, 10, 1, '#e2dccb');
    const curves = ['#7fb3d9', '#8fc79a', '#e58f84'];
    curves.forEach((c, k) => { for (let x = 3; x < 13; x++) d.p(x, 12 - k * 2 - Math.floor((x - 3) * (0.55 + k * 0.1)) + Math.floor((x - 3) / 6), c); });
  },
  'face-anatomy': (d) => {
    // anatomy poster: body outline with heart and lungs
    faceUpper(d);
    plate(d, 3, 2, 10, 12, '#f4efe2', '#b9ab8c');
    d.ellipse(8, 4.5, 1.6, 1.6, '#e0b896');
    d.r(6, 6, 4, 5, '#e0b896'); d.r(5, 6, 1, 4, '#e0b896'); d.r(10, 6, 1, 4, '#e0b896');
    d.r(6, 11, 1, 2, '#e0b896'); d.r(9, 11, 1, 2, '#e0b896');
    d.r(6, 7, 1, 2, '#e58f84'); d.r(9, 7, 1, 2, '#e58f84'); // lungs
    d.p(8, 8, C.redDark); d.p(7, 8, C.red); // heart
  },
  'face-poster': (d) => {
    // health poster: a big hand and water drops (hand washing), no writing
    faceUpper(d);
    plate(d, 3, 3, 10, 11, '#e9f1f4', A.dark);
    d.r(4, 4, 8, 2, A.gold); d.r(4, 4, 8, 1, A.light);
    d.r(6, 8, 4, 4, '#e0b896'); for (const x of [6, 7, 8, 9]) d.r(x, 7 - (x % 2), 1, 2, '#e0b896'); d.r(10, 9, 1, 2, '#e0b896');
    d.p(5, 7, '#7fb3d9'); d.p(11, 7, '#7fb3d9'); d.p(5, 11, '#7fb3d9'); d.p(11, 12, '#7fb3d9');
  },

  // ---- props ----
  'exam-head': (d) => {
    // exam table, head end: paper roll across the top, padded backrest with the paper sheet down it
    d.r(1, 0, 1, 4, C.steelDark); d.r(14, 0, 1, 4, C.steelDark); // roll holders
    d.r(2, 0, 12, 3, PAPER); d.r(2, 0, 12, 1, '#ffffff'); d.r(2, 2, 12, 1, '#d9d3c4'); d.r(7, 1, 2, 1, '#e8e3d6');
    d.r(2, 3, 12, 13, U.base); d.r(2, 3, 12, 1, U.light); d.r(2, 3, 1, 13, U.light); d.r(13, 3, 1, 13, U.dark);
    d.r(5, 3, 6, 13, PAPER); d.r(5, 3, 1, 13, '#ffffff'); d.r(10, 3, 1, 13, '#ddd7c8');
    d.r(2, 9, 2, 1, U.dark); d.r(12, 9, 2, 1, U.dark); // backrest hinge seam
    d.r(5, 9, 6, 1, '#e5e0d2');
  },
  'exam-foot': (d) => {
    d.shadow(9, 15, 7.5, 1.3);
    // seat with the end of the paper
    d.r(2, 0, 12, 6, U.base); d.r(2, 0, 1, 6, U.light); d.r(13, 0, 1, 6, U.dark); d.r(2, 5, 12, 1, U.dark);
    d.r(5, 0, 6, 4, PAPER); d.r(5, 0, 1, 4, '#ffffff'); d.r(10, 0, 1, 4, '#ddd7c8');
    d.p(6, 4, PAPER); d.p(9, 4, PAPER); // torn edge
    // cabinet base with drawers, and the pull-out step
    cabinetFront(d, 2, 6, 12, 7);
    d.r(3, 7, 4, 2, '#e3d8bf'); d.r(9, 7, 4, 2, '#e3d8bf');
    d.r(4, 8, 2, 1, A.dark); d.r(10, 8, 2, 1, A.dark);
    d.r(4, 11, 8, 3, C.steel); d.r(4, 11, 8, 1, C.steelLight); d.r(4, 13, 8, 1, C.steelDark); // step
    d.r(5, 12, 6, 1, '#3f4a5a'); // step tread
  },
  'exam-desk': (d) => {
    // small wall desk with a charting monitor and keyboard
    deskTop(d);
    d.r(3, 0, 10, 7, '#3a4350'); d.r(4, 1, 8, 5, '#eef3f6');
    d.r(4, 1, 8, 1, '#7fb3d9'); d.r(5, 3, 5, 1, '#9aa6b2'); d.r(5, 4, 3, 1, '#9aa6b2'); d.r(9, 4, 2, 1, A.gold);
    d.r(7, 7, 2, 1, '#3a4350');
    d.r(4, 9, 8, 2, C.offWhite); d.r(4, 9, 8, 1, '#ffffff');
    d.r(13, 9, 2, 2, C.offWhite);
    d.r(1, 6, 2, 3, '#f5f7f9'); d.r(1, 6, 2, 1, C.steelDark); // tissue box
  },
  'rolling-stool': (d) => {
    d.shadow(8.5, 14, 5.5, 1.4);
    for (const [x, y] of [[3, 13], [12, 13], [5, 14], [10, 14], [8, 12]]) d.r(x, y, 2, 1, '#2e3440'); // star base + casters
    d.r(4, 12, 8, 1, C.steelDark);
    d.r(7, 7, 2, 5, C.steel); d.r(7, 7, 1, 5, C.steelLight); // gas lift
    d.ellipse(8, 5.5, 5, 3, '#2e3440');
    d.ellipse(8, 5, 4.5, 2.5, '#4a5466');
    d.ellipse(7, 4.5, 2, 1, '#6b7682');
  },
  'side-chair': (d) => chair(d, SG.sage, SG.deep, SG.light),
  'clinic-chairs': (d) => {
    // two joined waiting-room seats in gold vinyl with wood arms
    d.shadow(8.5, 14.5, 8, 1.4);
    d.r(0, 11, 16, 1, C.woodDeep);
    for (const x of [0, 8]) {
      d.r(x + 1, 2, 6, 6, A.dark); d.r(x + 2, 3, 4, 4, A.gold); d.r(x + 2, 3, 4, 1, A.light);
      d.r(x + 1, 8, 6, 3, A.gold); d.r(x + 1, 8, 6, 1, A.light); d.r(x + 1, 10, 6, 1, A.dark);
    }
    for (const x of [0, 7, 15]) { d.r(x, 6, 1, 5, C.woodDark); d.p(x, 6, C.woodLight); }
    d.r(1, 12, 1, 2, C.woodDeep); d.r(14, 12, 1, 2, C.woodDeep);
  },
  'magazine-table': (d) => {
    d.shadow(9, 14.5, 7, 1.4);
    d.r(1, 6, 14, 5, C.woodLight); d.r(1, 6, 14, 1, '#dcc09a'); d.r(1, 10, 14, 2, C.wood); d.r(1, 11, 14, 1, C.woodDark);
    d.r(2, 12, 1, 2, C.woodDeep); d.r(13, 12, 1, 2, C.woodDeep);
    d.r(3, 6, 5, 4, '#7fb3d9'); d.r(3, 6, 5, 1, '#a9cfe9'); d.r(4, 8, 3, 1, '#ffffff', 0.7); // magazines
    d.r(6, 7, 5, 3, '#e58f84'); d.r(6, 7, 5, 1, '#f2b2a8'); d.r(7, 8, 2, 1, '#ffffff', 0.7);
    d.r(11, 6, 3, 3, '#8fc79a'); // pamphlet
  },
  'magazine-rack': (d) => {
    d.shadow(9, 15, 7, 1.2);
    d.r(2, 1, 12, 14, C.woodDark); d.r(2, 1, 12, 1, C.woodLight); d.r(13, 1, 1, 14, C.woodDeep);
    const covers = [['#7fb3d9', '#e58f84', '#f0cf6e'], ['#8fc79a', '#c9a0d8', '#7fb3d9'], ['#f0cf6e', '#8fc79a', '#e58f84']];
    covers.forEach((row, k) => {
      const y = 2 + k * 4;
      row.forEach((c, i) => { d.r(3 + i * 3 + (i > 0 ? 1 : 0), y, 3, 4, c); d.r(3 + i * 3 + (i > 0 ? 1 : 0), y, 3, 1, '#ffffff', 0.35); });
      d.r(3, y + 3, 10, 1, C.wood); d.r(3, y + 3, 10, 1, C.woodLight, 0.4); // slot lip
    });
    d.r(2, 14, 12, 1, C.woodDeep);
  },
  'toy-box': (d) => {
    d.shadow(9, 14.5, 7, 1.4);
    d.ellipse(5, 4, 2.5, 2.5, '#e58f84'); d.p(4, 3, '#f6c3bb'); // ball
    d.r(9, 2, 3, 3, '#7fb3d9'); d.r(9, 2, 3, 1, '#a9cfe9'); // block
    d.r(2, 5, 12, 9, '#d98f4a'); d.r(2, 5, 12, 1, '#eab27a'); d.r(13, 5, 1, 9, '#b06c32'); d.r(2, 13, 12, 1, '#9a5c2b');
    d.r(2, 8, 12, 1, '#b06c32', 0.6);
    d.r(5, 9, 2, 2, '#f0cf6e'); d.r(9, 9, 2, 2, '#8fc79a'); // painted dots
  },
  'bead-maze': (d) => {
    d.shadow(9, 14.5, 6.5, 1.3);
    d.r(2, 10, 12, 4, C.woodLight); d.r(2, 10, 12, 1, '#dcc09a'); d.r(2, 13, 12, 1, C.woodDark);
    // wires
    for (let x = 3; x < 13; x++) d.p(x, 4 + Math.round(2 * Math.sin(x * 0.8)), '#d94b4b');
    for (let x = 3; x < 13; x++) d.p(x, 7 + Math.round(1.5 * Math.cos(x * 0.9)), '#2f5f8a');
    for (const x of [3, 12]) d.r(x, 3, 1, 7, C.steelDark);
    const beads = [[5, '#f0cf6e', 4], [8, '#8fc79a', 4], [10, '#e58f84', 4], [6, '#c9a0d8', 7], [9, '#f0cf6e', 7]];
    for (const [x, c, base] of beads) {
      const y = base === 4 ? 4 + Math.round(2 * Math.sin(x * 0.8)) : 7 + Math.round(1.5 * Math.cos(x * 0.9));
      d.ellipse(x + 0.5, y + 0.5, 1.3, 1.3, c); d.p(x, y, '#ffffff', 0.5);
    }
  },
  'kid-table': (d) => {
    d.shadow(9, 14.5, 7, 1.6);
    d.r(1, 3, 2, 4, '#7fb3d9'); d.r(13, 3, 2, 4, '#e58f84'); // little chairs on each side
    d.r(1, 7, 2, 3, '#5f93b9'); d.r(13, 7, 2, 3, '#c96f64');
    d.ellipse(8, 7, 5.5, 3.5, '#f0cf6e'); d.ellipse(8, 6.5, 5, 3, '#f6dc8e');
    d.r(4, 10, 8, 2, '#d1ad4c'); d.r(5, 12, 1, 2, '#b8962f'); d.r(10, 12, 1, 2, '#b8962f');
    d.r(6, 5, 4, 3, '#ffffff'); // drawing paper
    d.r(7, 6, 2, 1, '#7fb3d9'); d.p(10, 7, C.red); d.p(11, 6, C.green); d.p(5, 7, '#2f5f8a'); // crayons
  },
  'rocking-horse': (d) => {
    d.shadow(9, 14.5, 7, 1.3);
    d.r(2, 12, 12, 1, C.woodDark); d.p(1, 11, C.woodDark); d.p(14, 11, C.woodDark); // rocker
    d.r(4, 9, 1, 3, C.woodDark); d.r(11, 9, 1, 3, C.woodDark); // legs
    d.r(4, 6, 8, 4, '#d98f4a'); d.r(4, 6, 8, 1, '#eab27a'); d.r(11, 6, 1, 4, '#b06c32'); // body
    d.r(10, 2, 3, 5, '#d98f4a'); d.r(10, 2, 3, 1, '#eab27a'); d.r(12, 3, 2, 2, '#d98f4a'); // head
    d.p(11, 3, C.ink); d.r(9, 2, 1, 4, '#6b4a2f'); // eye, mane
    d.r(6, 5, 3, 2, C.red); // saddle
    d.r(3, 6, 1, 3, '#6b4a2f'); // tail
  },
  kiosk: (d) => {
    // check-in kiosk: tablet on a pedestal
    d.shadow(9, 14.5, 4.5, 1.2);
    d.r(5, 13, 6, 1, C.steelDark); d.r(4, 14, 8, 1, '#5d6773');
    d.r(7, 7, 2, 6, C.steel); d.r(7, 7, 1, 6, C.steelLight);
    d.r(3, 1, 10, 7, '#3a4350'); d.r(4, 2, 8, 5, '#eef3f6');
    d.r(4, 2, 8, 1, A.gold); d.r(5, 4, 6, 1, '#9aa6b2'); d.r(6, 5, 4, 1, A.light); // on-screen button
  },
  'reception-desk': (d) => {
    // check-in counter seen from the patient side: wood top, gold panel front
    d.shadow(8, 15, 9, 1.2);
    d.r(0, 0, 16, 5, C.woodLight); d.r(0, 0, 16, 1, '#dcc09a'); d.r(0, 4, 16, 1, C.woodDark);
    d.r(0, 5, 16, 10, C.wood); d.r(0, 5, 16, 1, '#000000', 0.12);
    d.r(1, 7, 14, 5, A.gold); d.r(1, 7, 14, 1, A.light); d.r(1, 11, 14, 1, A.dark);
    d.r(0, 14, 16, 1, C.woodDeep);
    d.r(3, 1, 4, 3, '#ffffff'); d.r(4, 2, 2, 1, C.steel); // clipboard sheet
    d.r(10, 1, 3, 2, '#f0cf6e'); // sticky notes
  },
  'reception-pc': (d) => {
    d.shadow(8, 15, 9, 1.2);
    d.r(0, 0, 16, 5, C.woodLight); d.r(0, 0, 16, 1, '#dcc09a'); d.r(0, 4, 16, 1, C.woodDark);
    d.r(0, 5, 16, 10, C.wood); d.r(0, 5, 16, 1, '#000000', 0.12);
    d.r(1, 7, 14, 5, A.gold); d.r(1, 7, 14, 1, A.light); d.r(1, 11, 14, 1, A.dark);
    d.r(0, 14, 16, 1, C.woodDeep);
    d.r(4, -1, 8, 4, '#3a4350'); d.r(5, 0, 6, 2, '#4a5466'); // back of a monitor
    d.r(7, 3, 2, 1, '#3a4350');
    d.r(12, 1, 3, 2, '#2e3440'); // phone
  },
  'file-cabinet': (d) => {
    d.shadow(9, 15, 6.5, 1.2);
    d.r(2, 1, 12, 14, '#d8cfbb'); d.r(2, 1, 12, 1, '#ece5d6'); d.r(13, 1, 1, 14, '#b3a88f'); d.r(2, 14, 12, 1, '#9d927a');
    for (const y of [2, 6, 10]) { d.r(3, y, 10, 3, '#e3dbc8'); d.r(3, y + 3, 10, 1, '#b3a88f'); d.r(6, y + 1, 4, 1, C.steelDark); d.p(7, y, A.dark); }
  },
  'scale-upper': (d) => {
    // physician scale, top: height rod with its head piece and the balance beam
    d.r(7, 0, 2, 16, C.steel); d.r(7, 0, 1, 16, C.steelLight);
    d.r(8, 1, 6, 1, C.steelDark); d.r(8, 1, 6, 1, C.steel, 0.5); d.r(13, 1, 1, 2, C.steelDark); // head piece
    for (let y = 3; y < 9; y += 2) d.p(8, y, C.steelDark); // marks on the rod
    d.r(2, 11, 12, 3, C.steelDark); d.r(2, 11, 12, 1, C.steelLight); // beam
    d.r(4, 11, 2, 3, '#3f4a5a'); d.r(10, 11, 1, 3, '#3f4a5a'); // sliding weights
    d.r(13, 10, 1, 5, C.steelDark);
  },
  'scale-lower': (d) => {
    d.shadow(9, 14, 7, 1.6);
    d.r(7, 0, 2, 9, C.steel); d.r(7, 0, 1, 9, C.steelLight);
    d.r(2, 8, 12, 6, '#e9e4d8'); d.r(2, 8, 12, 1, '#fbf8ef'); d.r(13, 8, 1, 6, '#b9b2a2'); d.r(2, 13, 12, 1, '#9d9686');
    d.r(3, 9, 10, 3, '#3f4a5a'); d.r(3, 9, 10, 1, '#5b6779'); // rubber mat
    d.r(3, 14, 2, 1, '#2e3440'); d.r(11, 14, 2, 1, '#2e3440');
  },
  'vitals-stand': (d) => {
    // automatic BP / pulse-ox / thermometer unit on a rolling stand
    d.shadow(9, 14.5, 4.5, 1.2);
    d.r(7, 8, 2, 5, C.steelDark); d.r(7, 8, 1, 5, C.steel);
    d.r(4, 13, 8, 1, C.steelDark); d.p(4, 14, C.ink); d.p(11, 14, C.ink); d.p(8, 14, C.ink);
    d.r(3, 1, 10, 7, '#e9e4d8'); d.r(3, 1, 10, 1, '#fbf8ef'); d.r(12, 1, 1, 7, '#b9b2a2'); // housing
    d.r(4, 2, 6, 4, C.screen); d.r(5, 3, 2, 1, '#e87878'); d.r(8, 3, 1, 1, '#44d17a'); d.r(5, 4, 4, 1, '#7cc4ff'); // readouts
    d.r(10, 2, 2, 2, '#7cc4ff'); d.r(10, 5, 2, 2, A.gold); // probe holsters
    d.r(2, 8, 4, 3, '#2f5f8a'); d.r(2, 8, 4, 1, C.blue); // cuff basket
    for (let y = 8; y < 12; y++) d.p(10 + (y % 2), y, '#2e3440'); // cable
  },
  'draw-chair': (d) => {
    // blood-draw chair: padded seat, tall back and a flip-down arm board
    d.shadow(9, 14.5, 7, 1.5);
    d.r(3, 0, 10, 8, U.dark); d.r(4, 1, 8, 6, U.base); d.r(4, 1, 8, 1, U.light);
    d.r(3, 8, 10, 3, U.base); d.r(3, 8, 10, 1, U.light); d.r(3, 10, 10, 1, U.dark);
    d.r(0, 6, 4, 2, U.base); d.r(0, 6, 4, 1, U.light); d.r(0, 7, 3, 1, U.dark); // arm board (left)
    d.r(12, 6, 3, 2, U.base); d.r(12, 6, 3, 1, U.light);
    d.r(1, 8, 1, 3, C.steelDark); d.r(13, 8, 1, 3, C.steelDark);
    d.r(4, 11, 8, 2, C.steelDark); d.r(4, 11, 8, 1, C.steel);
    d.r(3, 13, 10, 1, '#2e3440');
  },
  'lab-counter': (d) => {
    // cabinet counter with a centrifuge and a rack of collection tubes
    d.shadow(8, 15, 9, 1.2);
    d.r(0, 5, 16, 2, '#d9dde2'); d.r(0, 5, 16, 1, '#f0f2f4');
    cabinetFront(d, 0, 7, 16, 8);
    d.r(7, 8, 1, 6, '#cdbf9f'); d.r(5, 10, 2, 1, C.steelDark); d.r(9, 10, 2, 1, C.steelDark);
    d.ellipse(4.5, 3.5, 3.5, 2.5, '#e9edf0'); d.ellipse(4.5, 3, 2.5, 1.6, '#b8c4cc'); d.p(4, 3, C.steelDark); // centrifuge lid
    d.r(1, 5, 7, 1, '#9aa6b2'); d.p(7, 4, '#44d17a');
    d.r(9, 4, 6, 2, C.steelDark); // tube rack
    const caps = ['#9b6fd0', C.red, '#4a7fb0', A.gold, C.greenLight];
    caps.forEach((c, i) => { d.r(9 + i, 1, 1, 3, '#f5f7f9'); d.p(9 + i, 0, c); d.p(9 + i, 1, c); });
  },
  'vax-fridge-upper': (d) => {
    // glass-door vaccine fridge with a digital temperature display
    d.r(1, 0, 14, 16, '#e9edf0'); d.r(1, 0, 14, 1, '#ffffff'); d.r(14, 0, 1, 16, C.steelDark);
    d.r(2, 1, 12, 3, '#d9dde2'); d.r(9, 2, 4, 1, C.screen); d.r(9, 2, 3, 1, '#7cc4ff'); // display
    d.r(2, 4, 12, 12, '#a7c8d6'); d.r(2, 4, 12, 12, '#ffffff', 0.1);
    for (const y of [9, 14]) d.r(2, y, 12, 1, C.steelDark);
    const boxes = ['#ffffff', '#f0cf6e', '#7fb3d9', '#e58f84'];
    for (const y of [6, 11]) for (let k = 0; k < 4; k++) { d.r(3 + k * 3, y, 2, 3, boxes[(k + y) % 4]); d.r(3 + k * 3, y, 2, 1, '#ffffff', 0.4); }
    d.r(12, 6, 1, 6, C.steelLight); // handle
    d.r(3, 4, 1, 12, '#ffffff', 0.35);
  },
  'vax-fridge-lower': (d) => {
    d.shadow(9, 15, 7.5, 1);
    d.r(1, 0, 14, 15, '#e9edf0'); d.r(14, 0, 1, 15, C.steelDark);
    d.r(2, 0, 12, 10, '#a7c8d6'); d.r(2, 0, 12, 10, '#ffffff', 0.1);
    d.r(2, 4, 12, 1, C.steelDark);
    const boxes = ['#7fb3d9', '#ffffff', '#8fc79a', '#f0cf6e'];
    for (let k = 0; k < 4; k++) { d.r(3 + k * 3, 1, 2, 3, boxes[k]); d.r(3 + k * 3, 6, 2, 3, boxes[(k + 2) % 4]); }
    d.r(12, 0, 1, 4, C.steelLight);
    d.r(3, 0, 1, 10, '#ffffff', 0.35);
    d.r(1, 10, 14, 4, '#d9dde2'); d.r(3, 11, 10, 1, '#9aa6b2'); d.r(3, 12, 10, 1, '#9aa6b2'); // vent grille
    d.r(1, 14, 14, 1, C.steelDark);
  },
  ...pictureArt('community-board', 3, 1, communityBoard, (d) => faceUpper(d)),
  'face-eye-chart': (d) => {
    faceUpper(d);
    d.r(4, 1, 9, 14, '#000000', 0.15);
    d.r(3, 0, 9, 14, '#ffffff'); d.r(3, 0, 9, 1, '#d9dde2'); d.r(11, 0, 1, 14, '#d9dde2');
    d.r(6, 1, 3, 3, '#1f2633'); d.r(7, 2, 2, 1, '#ffffff'); // the big letter at the top
    for (const [y, n] of [[5, 2], [7, 3], [9, 4], [11, 5]]) for (let i = 0; i < n; i++) d.r(4 + Math.round(i * (7 / n)) + (n < 4 ? 1 : 0), y, n < 4 ? 2 : 1, 1, '#1f2633');
    d.r(4, 12, 7, 1, '#e85d5d', 0.6); // the line to read down to
  },
};

/**
 * The community board in the waiting room (48x16 px): a cork board of flyers. A walking group, a
 * farmers' market, blood pressure checks, a quit-smoking class.
 */
function communityBoard(P) {
  P.r(2, 1, 45, 13, '#000000', 0.15);
  P.r(1, 0, 46, 13, '#8a6545'); P.r(2, 1, 44, 11, '#c9a77c');
  const rnd = rand(83);
  for (let i = 0; i < 40; i++) P.p(2 + Math.floor(rnd() * 44), 1 + Math.floor(rnd() * 11), '#b8956a');
  const flyers = [[4, 2, 8, 9, '#ffffff', '#5a9a48'], [14, 3, 7, 8, '#fdf3c4', '#e9a53a'], [23, 2, 9, 7, '#ffffff', '#e85d5d'],
    [34, 3, 9, 8, '#e4f3fa', '#4a7fb0']];
  for (const [x, y, w, h, paper, ink] of flyers) {
    P.r(x + 1, y + 1, w, h, '#000000', 0.12);
    P.r(x, y, w, h, paper); P.r(x, y, w, 2, ink);
    for (let k = y + 3; k < y + h - 1; k += 2) P.r(x + 1, k, w - 2 - (k % 3), 1, '#9aa3ad');
    P.p(x + Math.floor(w / 2), y, '#e85d5d'); // pin
  }
  P.r(24, 3, 3, 3, '#ffffff'); P.r(25, 3, 1, 3, '#e85d5d'); P.r(24, 4, 3, 1, '#e85d5d'); // a red cross on the BP flyer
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
