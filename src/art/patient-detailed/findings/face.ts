import { blend, Canvas, Mask, ramp, seeded, shade, type Hex } from '../../character/paint';
import { GAUZE_SHADE, OUT, TAPE, WHITE, type BodyLook, type Painter, type Tones } from '../common';
import { CX, fillPart, line, M, mask, mirrored } from '../draw';

// Face finding overlays (upper layer), drawn at full size on the painter's canvas (p.canvas). The plain
// face (neutral / unwell eyes, nose, mouth) is in body-head.ts, which calls these hooks in this order:
//   paintFaceSkin       before the eyes: flushing, malar-rash, thin-wasted, temporal-wasting, acne,
//                       acne-severe, rash-maculopapular, perioral-paint-rash, scalp-psoriasis, rash-face-confluent
//   paintEyesOverride   eyes instead of the plain ones: drowsy, endotracheal-tube (closed), ptosis,
//                       proptosis, masked-face, flat-affect
//   paintEyeFindings    after the eyes: ptosis-right, miosis, mydriasis, angle-closure-left, cataracts, tearful,
//                       periorbital-edema, eyes-up, esotropia-right/-left, orbital-swelling-right/-left,
//                       red-eye-left/-right, and the eye of facial-palsy-left/-right
//   paintNoseFindings   after the nose: saddle-nose, nose-papule, nose-dressing, retractions (nostrils)
//   paintMouthOverride  mouth instead of the plain one: kussmaul / tachypnea (open), masked-face, flat-affect
//   paintMouthFindings  after the mouth: orofacial-dyskinesia, gingival-hypertrophy, taut-face, angioedema,
//                       facial-droop-left/-right and the mouth of facial-palsy-left/-right (these redraw the
//                       mouth), then drooling, dry-mucosa / red-cracked-lips (cracks), facial-hair,
//                       unkempt (stubble), diaphoresis, facial-soot
// (Colour-only findings such as jaundice or cyanosis change the tones in common.ts.)
//
// How the eyes work: every eye (plain or changed) is described by an Eye record (brow shape, how far the
// lids are open, where the iris looks, pupil size...). drawEye() draws one from its record in the same
// style as the plain eyes, so findings that change one eye only redraw that eye. To redraw a part, the
// skin under it is put back from a copy taken at the start of the face (after the skin findings).
//
// Coordinates are texture pixels (see the geometry list at the top of ../draw.ts). Eye drawings are
// written for the patient's RIGHT eye (viewer's left, x 82-87, the nose side is x 87) and mirrored for the
// left eye. The patient faces the viewer: the patient's LEFT is on the viewer's RIGHT (larger x).

type Side = 0 | 1; // 0 = patient's right (viewer's left), 1 = patient's left (viewer's right)
type Pen = (x: number, y: number, hex: Hex, alpha?: number) => void;

const IRIS = '#4a3426'; // eyes drawn by an override: the patient's eye colour isn't passed to the hooks
const TEAR = '#cfe8f5';
const TEAR_EDGE = '#8ccbea';
const MOUTH_DARK = '#4a2222';
const SOOT = '#26262a';

// ---------------------------------------------------------------- shared helpers

/** The skin as it was before the eyes, nose and mouth were drawn (to paint over a plain part). */
const before = new WeakMap<Canvas, Uint8ClampedArray>();

/** Puts the skin back (from the copy taken in paintFaceSkin) in a box, x0..x1, y0..y1 inclusive. */
function restore(c: Canvas, x0: number, y0: number, x1: number, y1: number): void {
  const s = before.get(c);
  if (!s) return;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const i = (y * c.w + x) * 4;
      c.data.set(s.subarray(i, i + 4), i);
    }
}

/** The colour of one pixel. */
function colorAt(c: Canvas, x: number, y: number): Hex {
  const i = (y * c.w + x) * 4;
  return `#${[0, 1, 2].map((k) => c.data[i + k].toString(16).padStart(2, '0')).join('')}`;
}

/** Head shape (same as body-head.ts headMask; moon-face is rounder). */
function headShape(f: ReadonlySet<string>): Mask {
  const m = mask();
  m.ellipse(91.5, 38, 16, 17).clipRows(0, 38);
  m.rect(76, 38, 32, 10);
  m.rows(48, [[76, 107], [77, 106], [77, 106], [78, 105], [79, 104], [80, 103], [82, 101], [84, 99], [86, 97], [88, 95]]);
  if (f.has('moon-face')) m.ellipse(CX, 45, 19, 12);
  return m;
}

/** The skin of the face inside its outline. */
function faceSkin(f: ReadonlySet<string>): Mask {
  const h = headShape(f);
  const m = mask();
  h.each((x, y) => {
    if (h.has(x - 1, y) && h.has(x + 1, y) && h.has(x, y - 1) && h.has(x, y + 1)) m.put(x, y);
  });
  return m;
}

/** Paints `hex` over every pixel of `m` that is also in `area`. */
function tintIn(c: Canvas, m: Mask, area: Mask, hex: Hex, alpha: number): void {
  m.each((x, y) => {
    if (area.has(x, y)) c.set(x, y, hex, alpha);
  });
}

/** Smooth-looking random value 0..1 for a grid cell (the same every time). */
function cellNoise(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** A soft hollow: `outer` shaded, `core` shaded again (both kept to `area`). */
function hollow(c: Canvas, area: Mask, outer: Mask, core: Mask, hex: Hex, alpha: number): void {
  tintIn(c, outer, area, hex, alpha);
  tintIn(c, core, area, hex, alpha * 0.7);
}

/** A shape and its mirror image. */
const both = (m: Mask): Mask => m.clone().or(mirrored(m));

/** x on the given side, from a right-side (viewer's left) x. */
const SX = (s: Side, x: number): number => (s === 0 ? x : M(x));

function hl(c: Canvas, s: Side, x0: number, x1: number, y: number, hex: Hex, a = 1): void {
  for (let x = x0; x <= x1; x++) c.set(SX(s, x), y, hex, a);
}

function pt(c: Canvas, s: Side, x: number, y: number, hex: Hex, a = 1): void {
  c.set(SX(s, x), y, hex, a);
}

/**
 * Pushes the outline of the face out over `e` (a swollen cheek): new skin outside the old outline,
 * a new outline around it, and the old outline inside it painted over with skin.
 */
function bulge(c: Canvas, t: Tones, f: ReadonlySet<string>, e: Mask): void {
  const head = headShape(f);
  const all = head.clone().or(e);
  const r = ramp(t.skin);
  const edge = (m: Mask, x: number, y: number) => !m.has(x - 1, y) || !m.has(x + 1, y) || !m.has(x, y - 1) || !m.has(x, y + 1);
  const near = e.clone();
  e.each((x, y) => near.rect(x - 1, y - 1, 3, 3));
  near.each((x, y) => {
    if (!all.has(x, y)) return;
    const isEdge = edge(all, x, y);
    const wasEdge = head.has(x, y) && edge(head, x, y);
    const shaded = x > CX; // the far cheek is in shade
    if (!head.has(x, y)) c.set(x, y, isEdge ? r.outline : shaded ? r.dark : r.light);
    else if (wasEdge && !isEdge) c.set(x, y, shaded ? r.dark : t.skin);
  });
}

/** One bead of sweat (or a tear drop): a highlight, a clear body and a darker lower edge. */
function bead(c: Canvas, x: number, y: number): void {
  c.set(x, y, '#ffffff', 0.9);
  c.set(x, y + 1, '#dff4ff', 0.75);
  c.set(x + 1, y + 1, '#c4e6f6', 0.55);
  c.set(x, y + 2, TEAR_EDGE, 0.7);
}

// ---------------------------------------------------------------- skin (before the eyes)

/** Hook: skin colour and marks on the face, before the eyes. */
export function paintFaceSkin(p: Painter, t: Tones, f: ReadonlySet<string>): void {
  const c = p.canvas;
  const skin = faceSkin(f);
  const r = ramp(t.skin);

  if (f.has('flushing')) {
    // red face, strongest over the cheeks, nose and ears of the face
    const red = '#d8433c';
    tintIn(c, skin, skin, red, 0.14);
    tintIn(c, mask().ellipse(CX, 42, 12, 8), skin, red, 0.12);
    tintIn(c, both(mask().ellipse(81.5, 44, 5, 3.8)), skin, red, 0.22);
    tintIn(c, both(mask().ellipse(81, 44.5, 2.8, 2)), skin, red, 0.15);
  }

  if (f.has('malar-rash')) {
    // butterfly: both cheeks and the bridge of the nose, sparing the folds beside the nose and mouth
    // wings over the cheekbones joined by a band over the bridge of the nose
    const wing = mask().ellipse(81.5, 43.6, 3.7, 3.3).ellipse(85.2, 41.4, 2.2, 1.5).line(86, 40, 88, 40, 1);
    const rash = both(wing).rows(39, [[89, 94], [89, 94]]);
    const rnd = seeded(31);
    rash.each((x, y) => {
      if (!skin.has(x, y)) return;
      c.set(x, y, '#c63c44', 0.5);
      if (rnd() < 0.25) c.set(x, y, '#9e2a34', 0.3); // slightly raised, uneven
    });
    // a sharp edge on the outer border
    rash.each((x, y) => {
      if (!rash.has(x - 1, y) || !rash.has(x + 1, y) || !rash.has(x, y + 1)) c.set(x, y, '#a83038', 0.2);
    });
  }

  if (f.has('thin-wasted')) {
    // sunken cheeks under prominent cheekbones, hollow temples
    for (const s of [0, 1] as const) {
      const flip = (m: Mask) => (s === 0 ? m : mirrored(m));
      const a = s === 0 ? 0 : 0.08; // the far side is in shade
      hollow(c, skin, flip(mask().ellipse(80, 31.5, 2.6, 4)), flip(mask().ellipse(79.5, 31.5, 1.3, 2.6)), r.dark, 0.35 + a);
      hollow(c, skin, flip(mask().ellipse(80.5, 48, 3, 3.4).line(78, 45, 84, 51, 1)), flip(mask().ellipse(80.5, 48.5, 1.6, 2.2)), r.dark, 0.4 + a);
      tintIn(c, flip(mask().line(78, 43, 84, 43, 1).line(79, 42, 82, 42, 1)), skin, r.hi, s === 0 ? 0.6 : 0.35); // cheekbone
      tintIn(c, flip(mask().line(83, 52, 86, 54, 1)), skin, r.dark, 0.25); // jaw shows through
    }
  }

  if (f.has('temporal-wasting')) {
    // long, narrow face: deep hollows at the temples and over the jaw muscles; the sides fall into shadow
    for (const s of [0, 1] as const) {
      const flip = (m: Mask) => (s === 0 ? m : mirrored(m));
      const a = s === 0 ? 0 : 0.08;
      hollow(c, skin, flip(mask().ellipse(80, 32, 3, 5)), flip(mask().ellipse(79.5, 32, 1.6, 3.4)), r.dark, 0.45 + a);
      hollow(c, skin, flip(mask().ellipse(79.5, 49, 2.4, 4)), flip(mask().ellipse(79, 49, 1.2, 2.6)), r.dark, 0.35 + a); // thin jaw muscle
      tintIn(c, flip(mask().rect(76, 36, 3, 18)), skin, r.dark, 0.35); // narrow: the sides darken
      tintIn(c, flip(mask().line(79, 41, 83, 41, 1)), skin, r.hi, s === 0 ? 0.55 : 0.3); // cheekbone arch
    }
  }

  if (f.has('acne')) {
    // red papules on the forehead, cheeks and chin, and a few whiteheads
    const papule = blend(t.skin, '#b8302c', 0.6);
    const halo = blend(t.skin, '#d0504a', 0.4);
    for (const [x, y] of [[83, 30], [88, 29], [97, 30], [101, 31], [79, 43], [82, 47], [80, 49], [84, 42], [100, 44], [103, 47], [98, 48], [102, 41], [89, 55], [94, 54], [92, 56]]) {
      c.set(x + 1, y, halo, 0.8);
      c.set(x, y + 1, halo, 0.6);
      c.set(x, y, papule);
    }
    for (const [x, y] of [[92, 30], [81, 45], [101, 46], [87, 55]]) {
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) c.set(x + dx, y + dy, halo, 0.7);
      c.set(x, y, '#f4ead0', 0.95); // whitehead
    }
  }

  if (f.has('acne-severe')) {
    // large, deep red, raised nodules on the cheeks and jaw, small pitted scars, a few smaller spots
    const nodule = ramp(blend(t.skin, '#a8302c', 0.62));
    for (const [x, y] of [[80, 45], [103, 44], [79.5, 50.5], [104, 50], [86, 54.5], [97.5, 55]]) {
      fillPart(c, mask().ellipse(x, y, 2.3, 1.9).and(skin), nodule, { outline: 'soft' });
      c.set(Math.floor(x) - 1, Math.floor(y) - 1, nodule.hi, 0.8); // shine on the raised top
    }
    for (const [x, y] of [[84, 30], [99, 31], [83, 42], [100, 41], [91, 55]]) c.set(x, y, blend(t.skin, '#b8302c', 0.55));
    for (const [x, y] of [[83, 47], [100, 48], [83, 51], [100, 52], [81, 41], [102, 40]]) {
      c.set(x, y, r.dark, 0.7); // pitted scar: shadow at the top, light on the lower edge
      c.set(x, y + 1, r.hi, 0.45);
    }
  }

  if (f.has('rash-maculopapular')) {
    // many small red spots and patches all over the face
    const red = blend(t.skin, '#c43a3a', 0.6);
    const rnd = seeded(77);
    const keep = mask().rect(81, 30, 8, 11).rect(95, 30, 8, 11).rect(86, 48, 12, 6);
    skin.each((x, y) => {
      if (y < 27 || keep.has(x, y) || rnd() > 0.06) return;
      c.set(x, y, red, 0.75);
      if (rnd() < 0.45) c.set(x + 1, y, red, 0.6); // some run into small patches
      if (rnd() < 0.3) c.set(x, y + 1, red, 0.55);
    });
  }

  if (f.has('perioral-paint-rash')) {
    // inhalant use: red, chapped skin ringing the mouth and under the nose, with flecks of blue paint
    const ring = mask().ellipse(CX, 50, 8.2, 5.2).minus(mask().ellipse(CX, 50.5, 5.6, 2.4)).and(skin);
    const rnd = seeded(5);
    ring.each((x, y) => {
      c.set(x, y, '#c4403c', 0.42);
      if (rnd() < 0.22) c.set(x, y, '#f4e4da', 0.45); // dry flakes
    });
    for (const [x, y] of [[88, 47], [95, 48], [86, 52], [97, 51], [92, 55], [85, 49]]) c.set(x, y, '#3f6fc4');
    c.set(96, 52, '#3f6fc4', 0.8);
    c.set(87, 53, '#5a8ad8', 0.9);
  }

  if (f.has('scalp-psoriasis')) {
    // silvery-white scale on thick pink plaques along the front hairline, just reaching onto the forehead
    const pink = blend(t.skin, '#d86070', 0.55);
    const rnd = seeded(13);
    const plaque = mask();
    for (let x = 77; x <= 106; x++) {
      const low = 29 + ((x * 7) % 5 === 0 ? 2 : (x * 3) % 4 === 0 ? 1 : 0) + (x >= 88 && x <= 95 ? 1 : 0);
      plaque.rect(x, 20, 1, low - 19);
    }
    plaque.rect(76, 29, 3, 6).rect(105, 29, 3, 6); // down the temples
    plaque.and(skin);
    plaque.each((x, y) => {
      c.set(x, y, pink, 0.9);
      const lower = !plaque.has(x, y + 1);
      if (!lower && rnd() < 0.55) c.set(x, y, '#ebe9e4', 0.9); // scale
      else if (lower && rnd() < 0.3) c.set(x, y, '#d8d6d2', 0.7);
    });
  }

  if (f.has('rash-face-confluent')) {
    // blotchy red rash running together along the hairline, in front of the ears and over the cheeks
    const blobs: [number, number, number, number][] = [
      [80, 29.5, 4, 2.6], [87, 28.5, 3.5, 2], [96, 28.5, 3.5, 2], [103, 30, 3.6, 2.6], // hairline
      [77.6, 40, 2.4, 5.5], [106, 40, 2.4, 5.5], [78.5, 48.5, 2, 3], [105, 48.5, 2, 3], // in front of the ears
      [81, 44.5, 3.6, 3], [102.5, 45, 3.6, 3], // cheeks
    ];
    const rnd = seeded(41);
    const red = blend(t.skin, '#c4403c', 0.6);
    const deep = blend(t.skin, '#9e2a30', 0.7);
    skin.each((x, y) => {
      let v = -9;
      for (const [bx, by, rx, ry] of blobs) {
        const d = ((x + 0.5 - bx) / rx) ** 2 + ((y + 0.5 - by) / ry) ** 2;
        v = Math.max(v, 1 - d);
      }
      v += (cellNoise(x >> 1, y >> 1, 7) - 0.5) * 0.7; // blotches, not single dots
      if (v > 0.55) c.set(x, y, deep, 0.7);
      else if (v > 0.1) c.set(x, y, red, 0.6);
      else if (v > -0.35 && rnd() < 0.1) c.set(x, y, red, 0.5); // separate spots at the edges
    });
  }

  before.set(c, new Uint8ClampedArray(c.data));
}

// ---------------------------------------------------------------- eyes

type Brow = 'plain' | 'worried' | 'raised' | 'flat' | 'sad' | 'low' | 'relaxed';

/** One eye, as drawn by drawEye(). Rows are texture pixels (see the plain eye in body-head.ts). */
interface Eye {
  brow: Brow;
  /** plain lids; heavy (the unwell mood); droop (the upper lid hangs over the eye); closed */
  lid: 'plain' | 'heavy' | 'droop' | 'closed';
  /** row of the upper lash line: 35 open, 34 wide (lid pulled back), 36-37 drooping */
  L: number;
  /** row of the lower lid: 39, or 40 when white shows below the iris */
  B: number;
  /** the lower lid sags away from the eye (facial palsy) */
  sag: boolean;
  look: 'ahead' | 'down' | 'up' | 'in';
  pupil: 'normal' | 'small' | 'mid' | 'wide';
  cloudy: boolean;
  /** hazy cornea */
  hazy: boolean;
  /** red white: all over (conjunctivitis) or as a ring around the iris (ciliary flush) */
  red: 'none' | 'diffuse' | 'ciliary';
  /** tired circles under the eye (unwell mood) */
  circles: boolean;
}

const PLAIN: Eye = { brow: 'plain', lid: 'plain', L: 35, B: 39, sag: false, look: 'ahead', pupil: 'normal', cloudy: false, hazy: false, red: 'none', circles: false };

const OVERRIDES = ['drowsy', 'endotracheal-tube', 'ptosis', 'proptosis', 'masked-face', 'flat-affect'];

/** The eyes before the eye findings: an override finding, or the plain eyes of the mood. */
function baseEye(f: ReadonlySet<string>, unwell: boolean): Eye {
  if (f.has('drowsy') || f.has('endotracheal-tube')) return { ...PLAIN, brow: 'relaxed', lid: 'closed' };
  if (f.has('ptosis')) return { ...PLAIN, brow: 'raised', lid: 'droop', L: 37 }; // brows lifted, trying to raise the lids
  if (f.has('proptosis')) return { ...PLAIN, L: 34 }; // lids pulled back: white above the iris
  if (f.has('masked-face')) return { ...PLAIN, brow: 'flat' }; // still, unblinking stare
  if (f.has('flat-affect')) return { ...PLAIN, brow: 'sad', lid: 'heavy', L: 37, look: 'down' };
  return unwell ? { ...PLAIN, brow: 'worried', lid: 'heavy', L: 37, circles: true } : { ...PLAIN };
}

/** Both eyes (patient's right, left) after the eye findings. */
function finalEyes(f: ReadonlySet<string>, unwell: boolean): [Eye, Eye] {
  const eyes: [Eye, Eye] = [baseEye(f, unwell), baseEye(f, unwell)];
  const open = (e: Eye) => e.lid !== 'closed';
  const each = (fn: (e: Eye, s: Side) => void) => eyes.forEach((e, s) => fn(e, s as Side));
  const sided = (id: string, fn: (e: Eye) => void) => {
    if (f.has(`${id}-right`)) fn(eyes[0]);
    if (f.has(`${id}-left`)) fn(eyes[1]);
  };
  // Horner syndrome on the patient's right: the upper lid droops a little and the pupil is small
  if (f.has('ptosis-right') && !f.has('ptosis') && open(eyes[0])) {
    const e = eyes[0];
    e.L = Math.max(e.L + 1, 36);
    e.lid = e.L > 35 ? 'droop' : 'plain';
    e.pupil = 'small';
  }
  if (f.has('eyes-up'))
    each((e) => {
      if (!open(e)) return;
      Object.assign(e, { look: 'up', brow: 'raised', B: 40, circles: false });
      if (e.L > 35) Object.assign(e, { lid: 'plain', L: 35 });
    });
  sided('esotropia', (e) => {
    if (open(e)) e.look = 'in';
  });
  if (f.has('periorbital-edema'))
    each((e) => {
      if (!open(e) || e.lid === 'heavy') return;
      if (e.L < 36) e.L += 1; // puffy lids narrow the eye
      if (e.L >= 36) e.lid = 'droop';
    });
  if (f.has('miosis'))
    each((e) => {
      if (open(e)) e.pupil = 'small';
    });
  if (f.has('mydriasis'))
    each((e) => {
      if (open(e)) e.pupil = 'wide';
    });
  if (f.has('cataracts'))
    each((e) => {
      if (open(e)) e.cloudy = true;
    });
  sided('red-eye', (e) => {
    e.red = 'diffuse';
  });
  // facial palsy: the eye can't close, the brow sits lower, the lower lid sags
  sided('facial-palsy', (e) => {
    Object.assign(e, { brow: 'low', lid: 'plain', L: 35, B: 40, sag: true });
  });
  // acute angle closure, patient's left eye: red ring around the cornea, hazy cornea, mid-dilated pupil
  if (f.has('angle-closure-left') && open(eyes[1])) {
    const e = eyes[1];
    e.hazy = true;
    e.red = 'ciliary';
    if (e.pupil !== 'wide') e.pupil = 'mid';
  }
  // orbital swelling: the eye is a red slit between swollen lids
  sided('orbital-swelling', (e) => {
    if (!open(e)) return;
    Object.assign(e, { lid: 'droop', L: 37, B: 39, sag: false, red: 'diffuse', circles: false });
  });
  return eyes;
}

const sameEye = (a: Eye, b: Eye): boolean => (Object.keys(a) as (keyof Eye)[]).every((k) => a[k] === b[k]);

/** Rows of the open eye (between the lids). */
function openRows(e: Eye): number[] {
  const rows: number[] = [];
  for (let y = e.lid === 'heavy' ? 37 : e.L + 1; y < e.B; y++) rows.push(y);
  return rows;
}

/** The white's span on a row of the open eye (the middle rows reach the corners), or null. */
function spanOf(e: Eye, y: number): [number, number] | null {
  const rows = openRows(e);
  const i = rows.indexOf(y);
  if (i < 0) return null;
  return rows.length >= 3 && i > 0 && i < rows.length - 1 ? [82, 87] : [83, 86];
}

function drawBrow(c: Canvas, s: Side, b: Brow, hex: Hex): void {
  switch (b) {
    case 'plain':
      hl(c, s, 83, 87, 32, hex);
      pt(c, s, 82, 33, hex);
      hl(c, s, 84, 86, 31, hex, 0.6);
      return;
    case 'worried': // inner ends raised (the unwell mood)
      hl(c, s, 82, 84, 33, hex);
      hl(c, s, 85, 87, 32, hex);
      pt(c, s, 87, 31, hex);
      return;
    case 'raised':
      hl(c, s, 83, 87, 31, hex);
      pt(c, s, 82, 32, hex);
      hl(c, s, 84, 86, 30, hex, 0.7);
      return;
    case 'flat':
      hl(c, s, 82, 87, 32, hex);
      return;
    case 'sad':
      hl(c, s, 82, 85, 33, hex);
      hl(c, s, 86, 87, 32, hex);
      return;
    case 'low':
      hl(c, s, 83, 87, 33, hex);
      pt(c, s, 82, 34, hex, 0.8);
      return;
    case 'relaxed':
      hl(c, s, 83, 87, 32, hex);
      pt(c, s, 82, 33, hex);
  }
}

/** Draws one eye with its brow (skin under it must be clear). Plain eyes come out the same as body-head.ts. */
function drawEye(c: Canvas, t: Tones, s: Side, e: Eye, iris: Hex, brow: Hex): void {
  const sk = ramp(t.skin);
  drawBrow(c, s, e.brow, brow);
  if (e.L >= 35) hl(c, s, 82, 87, 34, sk.dark, 0.55); // eye socket
  else hl(c, s, 82, 87, 33, sk.dark, 0.35);

  if (e.lid === 'closed') {
    const lash = blend(sk.dark, OUT, 0.5);
    hl(c, s, 82, 87, 36, sk.light, 0.35); // the round, lit lid
    hl(c, s, 83, 86, 39, sk.dark, 0.25);
    hl(c, s, 83, 86, 38, lash);
    pt(c, s, 82, 37, lash, 0.85);
    pt(c, s, 87, 37, lash, 0.85);
    pt(c, s, 83, 39, lash, 0.35);
    pt(c, s, 85, 39, lash, 0.35);
    if (e.circles) hl(c, s, 82, 87, 40, blend(t.skin, sk.dark, 0.6));
    return;
  }

  if (e.lid === 'heavy') {
    hl(c, s, 82, 87, 35, sk.dark, 0.7);
    hl(c, s, 82, 87, 36, sk.dark, 0.7);
  } else if (e.lid === 'droop') {
    for (let y = 35; y < e.L; y++) {
      if (y === e.L - 1 && y > 35) hl(c, s, 82, 87, y, sk.light, 0.4); // the hanging lid catches the light
      else hl(c, s, 82, 87, y, sk.dark, 0.3); // fold
    }
  }

  // white
  const white = t.eyeWhite;
  const pink = blend(white, '#e0645c', e.red === 'ciliary' ? 0.25 : 0.45);
  const deep = '#c8464e';
  for (const y of openRows(e)) {
    const [a, b] = spanOf(e, y)!;
    for (let x = a; x <= b; x++) {
      let col = e.red === 'none' ? white : pink;
      if (e.red === 'diffuse' && (x === a || x === b)) col = blend(pink, deep, 0.5); // vessels toward the corners
      pt(c, s, x, y, x === 87 ? blend(col, sk.dark, 0.4) : col);
    }
  }

  // iris and pupil
  const vis = (x: number, y: number) => {
    const sp = spanOf(e, y);
    return !!sp && x >= sp[0] && x <= sp[1];
  };
  const ix = e.look === 'in' ? 86 : 84;
  const iy = e.look === 'up' ? 35 : e.look === 'down' ? 37 : 36;
  const cols = e.pupil === 'wide' ? [ix - 1, ix, ix + 1, ix + 2] : [ix, ix + 1];
  const irisPx: [number, number][] = [];
  for (let y = iy; y <= iy + 2; y++)
    for (const x of cols)
      if (vis(x, y)) {
        pt(c, s, x, y, iris);
        irisPx.push([x, y]);
      }
  if (e.red === 'ciliary') {
    // flush in a ring around the cornea
    for (let y = iy; y <= iy + 2; y++)
      for (const x of [cols[0] - 1, cols[cols.length - 1] + 1]) if (vis(x, y)) pt(c, s, x, y, deep, 0.75);
  }
  let pupil: [number, number][];
  if (e.pupil === 'small') pupil = [[ix + 1, iy + 1]];
  else if (e.pupil === 'mid' || (e.pupil === 'normal' && e.cloudy && e.lid !== 'heavy' && e.look !== 'up')) pupil = [[ix, iy + 1], [ix + 1, iy + 1], [ix, iy + 2], [ix + 1, iy + 2]];
  else if (e.pupil === 'normal' && e.cloudy && e.lid === 'heavy') pupil = [[ix, iy + 1], [ix + 1, iy + 1], [ix, iy + 2]];
  else if (e.pupil === 'wide') pupil = [[ix, iy], [ix + 1, iy], [ix, iy + 1], [ix + 1, iy + 1], [ix, iy + 2], [ix + 1, iy + 2]];
  else pupil = e.lid === 'heavy' ? [[ix, iy + 1]] : [[ix, iy + 1], [ix + 1, iy + 1]];
  const pupilHex = e.pupil === 'normal' ? (e.lid === 'heavy' ? OUT : shade(iris, -0.45)) : e.pupil === 'small' ? shade(iris, -0.6) : '#15171e';
  pupil.forEach(([x, y], i) => {
    if (!vis(x, y)) return;
    pt(c, s, x, y, e.cloudy ? (i === 0 ? '#e4eaee' : '#c0cad3') : pupilHex);
  });
  if (e.hazy) {
    for (const [x, y] of irisPx) pt(c, s, x, y, '#b4c0ca', 0.45);
    if (vis(ix, iy)) pt(c, s, ix, iy, '#dfe5ea', 0.8); // a dull, smeared reflection
    if (vis(ix + 1, iy)) pt(c, s, ix + 1, iy, '#dfe5ea', 0.4);
  } else if (vis(ix, iy)) {
    pt(c, s, ix, iy, '#ffffff', e.pupil === 'wide' ? 0.85 : 1); // catchlight
  }

  // lash line and lower lid
  if (e.lid === 'heavy') {
    hl(c, s, 82, 87, 37, OUT, 0.55);
  } else {
    hl(c, s, 82, 87, e.L, OUT, e.lid === 'droop' ? 0.9 : 1);
    pt(c, s, 88, e.L + 1, OUT, e.lid === 'droop' ? 0.5 : 0.6);
    if (e.sag) {
      hl(c, s, 83, 86, e.B, blend(t.skin, '#d87a7a', 0.55)); // the lid falls away: its pink inside shows
      hl(c, s, 82, 87, e.B + 1, sk.dark, 0.5);
    } else {
      hl(c, s, 83, 86, e.B, sk.dark, 0.5);
    }
  }
  if (e.circles) hl(c, s, 82, 87, e.B + 1 + (e.sag ? 1 : 0), blend(t.skin, sk.dark, 0.6));
}

/** Brow colour for eyes drawn instead of the plain ones. */
const browOf = (brow: Hex, t: Tones): Hex => blend(brow, t.skin, 0.15);

/** Hook: draws the eyes (with brows) for findings that replace the plain eyes; returns false to draw the plain eyes. */
export function paintEyesOverride(p: Painter, t: Tones, f: ReadonlySet<string>, brow: string): boolean {
  if (!OVERRIDES.some((id) => f.has(id))) return false;
  const e = baseEye(f, false);
  for (const s of [0, 1] as const) drawEye(p.canvas, t, s, e, IRIS, browOf(brow, t));
  return true;
}

/** Hook: after the eyes. */
export function paintEyeFindings(p: Painter, t: Tones, look: BodyLook, brow: string): void {
  const c = p.canvas;
  const f = look.findings;
  const unwell = look.mood === 'unwell';
  const override = OVERRIDES.some((id) => f.has(id));
  const base = baseEye(f, unwell);
  const eyes = finalEyes(f, unwell);
  const sk = ramp(t.skin);

  // redraw an eye that a finding changes (keeping the patient's own eye and brow colour)
  eyes.forEach((e, i) => {
    const s = i as Side;
    if (sameEye(e, base)) return;
    const iris = override ? IRIS : colorAt(c, SX(s, 85), 38);
    const browHex = override ? browOf(brow, t) : colorAt(c, SX(s, 86), 32);
    restore(c, Math.min(SX(s, 80), SX(s, 89)), 28, Math.max(SX(s, 80), SX(s, 89)), 42);
    drawEye(c, t, s, e, iris, browHex);
  });

  if (f.has('periorbital-edema')) {
    // puffy, swollen upper lids and bags under both eyes
    eyes.forEach((e, i) => {
      const s = i as Side;
      if (e.lid === 'closed') {
        hl(c, s, 82, 87, 35, sk.light, 0.5);
        hl(c, s, 83, 86, 36, sk.hi, 0.35);
      } else if (e.L >= 36) {
        hl(c, s, 82, 87, e.L - 1, sk.light, 0.55);
        hl(c, s, 83, 86, 35, sk.hi, 0.3);
      } else {
        hl(c, s, 82, 87, e.L, sk.light, 0.2);
      }
      const lowY = e.lid === 'closed' ? 39 : e.B;
      hl(c, s, 82, 87, lowY + 1, sk.light, 0.6); // the bag catches the light...
      hl(c, s, 83, 86, lowY + 2, sk.dark, 0.55); // ...and casts a crescent of shadow
      pt(c, s, 81, lowY + 1, sk.dark, 0.35);
      pt(c, s, 88, lowY + 1, sk.dark, 0.3);
    });
  }

  // orbital-swelling-right/-left: red-purple swollen lids around one eye, narrowing it to a slit
  for (const [id, s] of [['orbital-swelling-right', 0], ['orbital-swelling-left', 1]] as [string, Side][]) {
    if (!f.has(id)) continue;
    const r = ramp(blend(shade(t.skin, 0.06), '#a8385a', 0.5));
    const upper = mask().ellipse(84.5, 35.4, 6, 2.8).clipRows(0, 37);
    const lower = mask().ellipse(84.5, 40.6, 5.6, 2.3).clipRows(39, 99);
    const lids = upper.clone().or(lower);
    const rim = (x: number, y: number) => !lids.has(x - 1, y) || !lids.has(x + 1, y) || !lids.has(x, y - 1) || !lids.has(x, y + 1);
    upper.each((x, y) => {
      const col = y === 37 ? r.dark : y <= 34 && x <= 85 ? r.light : x >= 88 ? r.dark : r.base;
      pt(c, s, x, y, col, rim(x, y) && y < 37 ? 0.55 : 0.95); // soft edge where it meets the skin
    });
    lower.each((x, y) => {
      const col = y === 39 ? r.dark : y === 40 && x <= 84 ? r.light : y >= 41 || x >= 88 ? r.dark : r.base;
      pt(c, s, x, y, col, rim(x, y) && y > 39 ? 0.55 : 0.95);
    });
    hl(c, s, 82, 87, 37, blend(r.dark, OUT, 0.45)); // lid edge over the slit
    hl(c, s, 81, 84, 34, r.hi, 0.6); // tight, shiny skin
    pt(c, s, 82, 33, r.hi, 0.35);
    pt(c, s, 81, 40, r.hi, 0.5);
  }

  if (f.has('tearful') && eyes.every((e) => e.lid !== 'closed')) {
    // red-rimmed lids, wet eyes, a tear at each inner corner and one running down the patient's right cheek
    const rim = blend(t.skin, '#d0453a', 0.5);
    eyes.forEach((e, i) => {
      const s = i as Side;
      hl(c, s, 83, 86, e.B, rim, 0.9);
      pt(c, s, 82, e.B - 1, rim, 0.5);
      hl(c, s, 83, 86, e.B - 1, '#e8f6ff', 0.3); // a film of tears along the lower lid
      pt(c, s, 87, e.B, '#eaf6ff', 0.9);
      pt(c, s, 87, e.B + 1, TEAR, 0.5);
    });
    const y = eyes[0].B;
    const track: [number, number][] = [[86, y + 1], [86, y + 2], [86, y + 3], [85, y + 4], [85, y + 5], [85, y + 6], [85, y + 7]];
    track.forEach(([x, ty], k) => {
      c.set(x, ty, TEAR, 0.6);
      if (k % 2 === 0) c.set(x, ty, '#ffffff', 0.55);
    });
    c.set(84, y + 8, '#ffffff', 0.9); // the drop at the end
    c.set(85, y + 8, TEAR, 0.85);
    c.set(84, y + 9, TEAR, 0.7);
    c.set(85, y + 9, TEAR_EDGE, 0.8);
  }
}

// ---------------------------------------------------------------- nose

/** Hook: after the nose. */
export function paintNoseFindings(p: Painter, t: Tones, f: ReadonlySet<string>): void {
  const c = p.canvas;
  const sk = ramp(t.skin);
  if (f.has('saddle-nose')) {
    // the bridge has sunk flat: no ridge between the eyes, a dip below it, a short upturned tip
    // that shows the nostrils from the front
    restore(c, 89, 38, 94, 47);
    c.rect(90, 40, 4, 1, sk.dark, 0.35); // top of the dip, in shadow
    c.rect(89, 41, 6, 1, sk.dark, 0.6);
    c.set(88, 41, sk.dark, 0.25);
    c.set(95, 41, sk.dark, 0.25);
    c.rect(90, 42, 3, 1, sk.light, 0.7); // its lower edge catches the light
    c.set(93, 43, sk.dark, 0.45);
    c.rect(90, 43, 3, 1, sk.light, 0.35);
    c.rect(90, 44, 4, 1, sk.light); // the tip, higher and rounder
    c.set(91, 43, sk.hi, 0.6);
    const nostril = blend(sk.dark, OUT, 0.4);
    c.rect(89, 45, 2, 1, sk.dark, 0.8);
    c.rect(93, 45, 2, 1, sk.dark, 0.8);
    c.set(90, 45, nostril);
    c.set(93, 45, nostril);
    c.set(89, 46, sk.dark, 0.6);
    c.set(94, 46, sk.dark, 0.6);
    c.rect(90, 46, 4, 1, sk.dark, 0.35);
    c.rect(90, 47, 4, 1, sk.dark, 0.45);
  }
  if (f.has('nose-papule')) {
    // basal cell carcinoma on the left side of the nose: a pearly, shiny pink bump with a tiny red vessel
    const bump = ramp(blend(t.skin, '#f4c8c4', 0.55));
    fillPart(c, mask().ellipse(96, 42.5, 2.1, 1.7), bump, { outline: 'soft' });
    c.set(95, 42, '#ffffff', 0.8);
    c.set(96, 42, bump.hi, 0.8);
    c.set(96, 43, '#c02c3a', 0.85);
    c.set(97, 42, '#c02c3a', 0.7);
  }
  if (f.has('nose-dressing')) {
    // small square dressing on the left side of the nose (after skin surgery): tape border, gauze pad
    fillPart(c, mask().rect(93, 40, 6, 6), ramp(TAPE), { outline: 'soft' });
    fillPart(c, mask().rect(94, 41, 4, 4), ramp(WHITE), { outline: false });
    for (const [x, y] of [[95, 42], [97, 42], [96, 43], [95, 44], [97, 44]]) c.set(x, y, GAUZE_SHADE, 0.7);
    c.rect(94, 46, 5, 1, sk.dark, 0.3); // its shadow on the skin
  }
  if (f.has('retractions')) {
    // nostrils flaring with each breath: wider, darker openings and spread wings
    const hole = blend(sk.dark, OUT, 0.35);
    for (const s of [0, 1] as const) {
      pt(c, s, 89, 46, hole);
      pt(c, s, 90, 46, hole, 0.8);
      pt(c, s, 88, 45, sk.dark, 0.6);
      pt(c, s, 88, 46, sk.dark, 0.7);
      pt(c, s, 88, 44, sk.dark, 0.3);
    }
  }
}

// ---------------------------------------------------------------- mouth

/** open: deep breaths (kussmaul); pant: fast breathing (tachypnea); parted: masked face; flat: flat affect. */
type MouthKind = 'neutral' | 'unwell' | 'open' | 'pant' | 'parted' | 'flat';

interface MouthMods {
  /** the corner sags on the patient's right / left (facial droop or palsy) */
  droop: [boolean, boolean];
  /** angioedema: big swollen lips */
  big: boolean;
  /** gingival hypertrophy: lips parted over swollen gums */
  gums: boolean;
  /** orofacial dyskinesia: puckered lips, tongue tip at the corner */
  pucker: boolean;
  /** taut face: small pursed mouth with lines around it */
  small: boolean;
}

function mouthKind(f: ReadonlySet<string>, unwell: boolean): MouthKind {
  if (f.has('kussmaul')) return 'open';
  if (f.has('tachypnea')) return 'pant';
  if (f.has('masked-face')) return 'parted';
  if (f.has('flat-affect')) return 'flat';
  return unwell ? 'unwell' : 'neutral';
}

function mouthMods(f: ReadonlySet<string>): MouthMods {
  return {
    droop: [f.has('facial-droop-right') || f.has('facial-palsy-right'), f.has('facial-droop-left') || f.has('facial-palsy-left')],
    big: f.has('angioedema'),
    gums: f.has('gingival-hypertrophy'),
    pucker: f.has('orofacial-dyskinesia'),
    small: f.has('taut-face'),
  };
}

const anyMod = (m: MouthMods): boolean => m.droop[0] || m.droop[1] || m.big || m.gums || m.pucker || m.small;

/** How far down a column of the mouth moves when its corner droops. */
function droopOffset(m: MouthMods, x: number): number {
  let o = 0;
  if (m.droop[0] && x <= 89) o += x <= 87 ? 2 : 1;
  if (m.droop[1] && x >= 94) o += x >= 96 ? 2 : 1;
  return o;
}

/** Draws the mouth through `set` (which moves drooping columns down). */
function drawMouth(set: Pen, c: Canvas | null, t: Tones, kind: MouthKind, m: MouthMods): void {
  const lips = t.lips;
  const lipsDark = shade(lips, -0.3);
  const sk = ramp(t.skin);
  const row = (x0: number, x1: number, y: number, hex: Hex, a = 1) => {
    for (let x = x0; x <= x1; x++) set(x, y, hex, a);
  };
  const shape = (mk: Mask, r: ReturnType<typeof ramp>) => {
    // a shaded part, moved like the rest of the mouth
    const moved = mask();
    mk.each((x, y) => moved.put(x, y + droopOffset(m, x)));
    if (c) fillPart(c, moved, r, { outline: 'soft' });
    else moved.each((x, y) => set(x, y - droopOffset(m, x), '#000000'));
  };
  const open = kind === 'open' || kind === 'pant';

  if (m.big) {
    // swollen, enlarged lips
    const r = ramp(lips);
    shape(mask().rows(47, [[89, 94], [87, 96], [86, 97]]), r);
    shape(mask().rows(51, [[86, 97], [86, 97], [87, 96], [89, 94]]), r);
    row(86, 97, 50, open ? MOUTH_DARK : lipsDark);
    if (open) row(88, 95, 51, MOUTH_DARK, 0.8);
    row(89, 91, 52, r.hi, 0.7);
    row(88, 89, 48, r.hi, 0.5);
    return;
  }
  if (m.gums) {
    // lips drawn back over swollen, dusky red gums that bulge down over the teeth
    const gum = '#a84a5a';
    const gumHi = '#c4687a';
    const gumDark = '#8a3446';
    const tooth = '#efe8da';
    row(88, 95, 48, lips);
    set(87, 49, lipsDark);
    set(96, 49, lipsDark);
    row(88, 95, 49, gum);
    for (const x of [89, 92, 94]) set(x, 49, gumHi);
    [gumDark, tooth, gum, tooth, tooth, gum, tooth, gumDark].forEach((hex, i) => set(88 + i, 50, hex));
    set(90, 50, gumHi, 0.6);
    set(93, 50, gumHi, 0.6);
    row(89, 94, 51, gum);
    set(88, 51, MOUTH_DARK);
    set(95, 51, MOUTH_DARK);
    row(89, 94, 52, lips);
    set(88, 52, lipsDark);
    set(95, 52, lipsDark);
    row(90, 93, 53, lipsDark, 0.5);
    row(90, 93, 54, sk.dark, 0.35);
    return;
  }
  if (m.pucker) {
    // pursed, puckered lips pushed toward the patient's left, the tongue tip poking out at that corner
    shape(mask().rows(48, [[91, 93], [90, 94], [89, 95], [90, 94], [91, 93]]), ramp(lips));
    set(92, 50, MOUTH_DARK);
    set(93, 50, lipsDark);
    set(91, 49, ramp(lips).hi, 0.7);
    for (const [x, y] of [[90, 47], [94, 47], [88, 49], [88, 51], [90, 53], [94, 53]]) set(x, y, sk.dark, 0.45); // pucker lines
    set(96, 50, '#d0606a');
    set(97, 50, '#c04e5a');
    set(96, 51, '#b84856');
    set(96, 50, '#eca0a8', 0.6);
    return;
  }
  if (m.small) {
    // a small, tight mouth with fine lines running out from the lips
    row(90, 93, 50, lipsDark);
    set(89, 50, lipsDark, 0.6);
    set(94, 50, lipsDark, 0.6);
    row(90, 93, 51, lips, 0.85);
    const rays: [number, number][][] = [
      [[88, 48], [87, 47]], [[95, 48], [96, 47]], [[87, 50], [86, 50]], [[96, 50], [97, 50]],
      [[88, 52], [87, 53]], [[95, 52], [96, 53]], [[90, 48], [90, 47]], [[93, 48], [93, 47]],
      [[90, 53], [90, 54]], [[93, 53], [93, 54]],
    ];
    for (const [[x0, y0], [x1, y1]] of rays) {
      set(x0, y0, sk.dark, 0.55);
      set(x1, y1, sk.dark, 0.3);
    }
    return;
  }

  switch (kind) {
    case 'neutral':
    case 'unwell': {
      const up = kind === 'neutral';
      row(88, 95, 50, lipsDark);
      set(87, up ? 49 : 51, lipsDark);
      set(96, up ? 49 : 51, lipsDark);
      row(89, 94, 51, lips);
      if (up) row(90, 93, 52, shade(lips, 0.15), 0.6);
      break;
    }
    case 'flat':
      // corners turned down, no expression
      row(88, 95, 50, lipsDark);
      set(87, 51, lipsDark);
      set(96, 51, lipsDark);
      set(86, 52, lipsDark, 0.5);
      set(97, 52, lipsDark, 0.5);
      row(89, 94, 51, lips);
      break;
    case 'parted':
      // straight, slightly parted lips that don't move
      row(89, 94, 49, lips, 0.75);
      row(89, 94, 50, MOUTH_DARK);
      set(88, 50, lipsDark);
      set(95, 50, lipsDark);
      row(89, 94, 51, lips);
      row(90, 92, 52, shade(lips, 0.15), 0.4);
      break;
    case 'open':
      // mouth wide open, breathing deeply
      row(88, 95, 49, lips);
      row(89, 90, 49, shade(lips, 0.2), 0.6);
      set(87, 50, lipsDark);
      set(96, 50, lipsDark);
      row(88, 95, 50, '#3a1a1e');
      row(90, 93, 50, '#e6ddd0', 0.75); // upper teeth
      row(88, 95, 51, MOUTH_DARK);
      row(89, 94, 52, MOUTH_DARK);
      row(90, 93, 52, '#9a4048', 0.8); // tongue
      set(88, 52, lipsDark);
      set(95, 52, lipsDark);
      row(89, 94, 53, lips);
      row(90, 92, 53, shade(lips, 0.15), 0.6);
      break;
    case 'pant':
      // lips parted, breathing fast
      row(89, 94, 49, lips, 0.85);
      set(88, 50, lipsDark);
      set(95, 50, lipsDark);
      row(89, 94, 50, '#3a1a1e');
      row(90, 93, 51, MOUTH_DARK);
      set(89, 51, lipsDark);
      set(94, 51, lipsDark);
      row(89, 94, 52, lips);
      break;
  }
}

/** The pixels a mouth covers. */
function mouthArea(t: Tones, kind: MouthKind, m: MouthMods): Mask {
  const area = mask();
  drawMouth((x, y) => area.put(x, y + droopOffset(m, x)), null, t, kind, m);
  return area;
}

/** Rows of the upper and lower lip (for cracks), and their x range. */
function lipRows(kind: MouthKind, m: MouthMods): { upper: number; lower: number; x0: number; x1: number } {
  if (m.big) return { upper: 48, lower: 52, x0: 87, x1: 96 };
  if (m.gums) return { upper: 48, lower: 52, x0: 89, x1: 94 };
  if (m.pucker) return { upper: 49, lower: 51, x0: 90, x1: 94 };
  if (m.small) return { upper: 50, lower: 51, x0: 90, x1: 93 };
  if (kind === 'open') return { upper: 49, lower: 53, x0: 89, x1: 94 };
  if (kind === 'pant') return { upper: 49, lower: 52, x0: 89, x1: 94 };
  return { upper: 49, lower: 51, x0: 89, x1: 94 };
}

/** Hook: draws the mouth for findings that replace the plain one; returns false to draw the plain mouth. */
export function paintMouthOverride(p: Painter, t: Tones, f: ReadonlySet<string>): boolean {
  const kind = mouthKind(f, false);
  if (kind === 'neutral') return false;
  const none: MouthMods = { droop: [false, false], big: false, gums: false, pucker: false, small: false };
  const c = p.canvas;
  drawMouth((x, y, hex, a) => c.set(x, y, hex, a), c, t, kind, none); // (base adds the shadow under the lower lip)
  return true;
}

/** Hook: after the mouth. */
export function paintMouthFindings(p: Painter, t: Tones, look: BodyLook, brow: string): void {
  const c = p.canvas;
  const f = look.findings;
  const unwell = look.mood === 'unwell';
  const sk = ramp(t.skin);
  const kind = mouthKind(f, unwell);
  const mods = mouthMods(f);
  const lipsDark = shade(t.lips, -0.3);
  const off = (x: number) => droopOffset(mods, x);
  const pen: Pen = (x, y, hex, a) => c.set(x, y + off(x), hex, a);

  // findings that change the mouth's shape: redraw it
  if (anyMod(mods)) {
    restore(c, 84, 48, 99, 56);
    drawMouth(pen, c, t, kind, mods);
    if (!mods.big && !mods.gums && !mods.pucker && !mods.small) for (let x = 90; x <= 93; x++) pen(x, 54, sk.dark, 0.35); // under the lower lip
  }
  const area = mouthArea(t, kind, mods);

  if (mods.pucker) {
    // the tongue pushes the patient's left cheek out from inside
    bulge(c, t, f, mask().ellipse(106.5, 47, 3, 4.6));
    for (const [x, y] of [[100, 44], [101, 44], [102, 45]]) c.set(x, y, sk.hi, 0.45);
    c.rect(101, 50, 4, 1, sk.dark, 0.4);
  }
  if (mods.big) {
    // puffy cheeks bulging past the outline of the face, tight and shiny
    bulge(c, t, f, both(mask().ellipse(77, 46, 2.6, 5.2)));
    for (const s of [0, 1] as const) {
      hl(c, s, 79, 82, 43, sk.hi, s === 0 ? 0.55 : 0.35);
      pt(c, s, 80, 44, sk.hi, 0.35);
      hl(c, s, 80, 83, 49, sk.dark, 0.3);
    }
  }
  if (mods.small) {
    // tight, shiny skin
    for (const [x, y, a] of [[79, 41, 0.55], [80, 41, 0.6], [81, 42, 0.4], [102, 41, 0.35], [103, 41, 0.3], [91, 39, 0.5], [91, 40, 0.5], [91, 41, 0.4], [86, 30, 0.45], [87, 30, 0.45], [88, 30, 0.3], [90, 44, 0.5]] as [number, number, number][])
      c.set(x, y, sk.hi, a);
  }

  // facial droop / palsy: the weak side's corner sags and its cheek is flat; the other side keeps its fold
  for (const s of [0, 1] as const) {
    if (!mods.droop[s]) continue;
    const other = (1 - s) as Side;
    if (!mods.droop[other]) {
      pt(c, other, 88, 46, sk.dark, 0.35);
      pt(c, other, 87, 47, sk.dark, 0.45);
      pt(c, other, 86, 48, sk.dark, 0.45);
      pt(c, other, 86, 49, sk.dark, 0.3);
    }
    pt(c, s, 86, 53, sk.dark, 0.35); // sagging line below the corner
    pt(c, s, 85, 54, sk.dark, 0.25);
    hl(c, s, 79, 83, 49, sk.dark, 0.2); // the cheek hangs lower
  }

  if (f.has('drooling')) {
    // saliva running from the corner of the mouth onto the chin (the weak side when the face droops)
    const left = !(mods.droop[0] && !mods.droop[1]);
    let cx = left ? 0 : 999;
    let cy = 0;
    area.each((x, y) => {
      if (left ? x > cx || (x === cx && y > cy) : x < cx || (x === cx && y > cy)) {
        cx = x;
        cy = y;
      }
    });
    const dir = left ? 1 : -1;
    const drool: [number, number][] = [[cx, cy + 1], [cx, cy + 2], [cx + dir, cy + 3], [cx + dir, cy + 4], [cx + dir, cy + 5]];
    drool.forEach(([x, y], k) => {
      c.set(x, y, '#e8f2f8', 0.6);
      if (k % 2 === 0) c.set(x, y, '#ffffff', 0.6);
      c.set(x + dir, y, TEAR_EDGE, 0.35);
    });
    const [dx, dy] = drool[drool.length - 1];
    c.set(dx, dy + 1, '#ffffff', 0.85);
    c.set(dx + dir, dy + 1, '#dff4ff', 0.7);
    c.set(dx, dy + 2, TEAR_EDGE, 0.75);
    c.set(cx - dir, cy, '#ffffff', 0.5); // wet lip
  }

  if (f.has('dry-mucosa') || f.has('red-cracked-lips')) {
    // dry, cracked lips: small dark fissures and pale flakes (cracked corners when red and cracked)
    const lr = lipRows(kind, mods);
    if (kind === 'neutral' || kind === 'unwell' || kind === 'flat') {
      if (!anyMod(mods)) for (let x = lr.x0; x <= lr.x1; x++) pen(x, 49, t.lips, 0.7); // the dry upper lip
    }
    const flake = blend(t.lips, '#f4ece6', 0.3);
    pen(lr.x0 + 1, lr.lower, lipsDark);
    pen(lr.x0 + 4, lr.lower, lipsDark);
    pen(lr.x0 + 2, lr.lower, flake);
    pen(lr.x0 + 2, lr.upper, lipsDark);
    pen(lr.x1 - 1, lr.upper, flake);
    if (f.has('red-cracked-lips')) {
      pen(lr.x0 - 2, lr.lower, '#9a2228', 0.8);
      pen(lr.x1 + 2, lr.lower, '#9a2228', 0.8);
    }
  }

  if (f.has('facial-hair')) {
    // hirsutism: coarse dark hairs on the upper lip and chin
    const h = blend(blend(brow, '#1d1510', 0.4), t.skin, 0.2);
    const rnd = seeded(23);
    const top = Math.min(...[...Array(12).keys()].map((i) => firstRow(area, 86 + i)));
    const lip = mask().rows(top - 2, [[87, 96], [86, 97]]);
    const chin = mask().rows(54, [[86, 97], [86, 97], [87, 96], [89, 94]]);
    const zone = lip.or(chin).and(faceSkin(f)).minus(grow(area));
    zone.each((x, y) => {
      if (rnd() < 0.6) c.set(x, y, h, 0.55 + rnd() * 0.35);
    });
  }

  if (f.has('unkempt')) {
    // stubble on the upper lip, jaw and chin
    const rnd = seeded(61);
    const zone = mask().rows(47, [[86, 97]]).rect(78, 48, 28, 10).and(faceSkin(f)).minus(grow(area));
    zone.each((x, y) => {
      if (rnd() < 0.3) c.set(x, y, blend(brow, t.skin, 0.25), 0.55);
    });
  }

  if (f.has('diaphoresis')) {
    // beads of sweat on the forehead and face, and shiny skin
    for (const [x, y, a] of [[84, 30, 0.45], [85, 30, 0.45], [91, 39, 0.4], [91, 41, 0.35], [80, 42, 0.45], [81, 42, 0.35], [102, 42, 0.25], [90, 44, 0.3]] as [number, number, number][])
      c.set(x, y, sk.hi, a);
    for (const [x, y] of [[81, 29], [88, 29], [96, 30], [102, 29], [90, 33], [78, 36], [105, 37], [80, 46], [103, 45], [99, 48], [85, 45], [92, 55], [87, 60]]) bead(c, x, y);
  }

  if (f.has('facial-soot')) {
    // black smudges around the nostrils and mouth
    const rnd = seeded(91);
    mask()
      .ellipse(CX, 46.6, 4.6, 1.8)
      .each((x, y) => {
        if (rnd() < 0.75) c.set(x, y, SOOT, 0.25 + rnd() * 0.35);
      });
    for (const s of [0, 1] as const) pt(c, s, 89, 46, '#121214', 0.95); // nostrils
    mask()
      .ellipse(CX, 50.5, 6.8, 3.8)
      .each((x, y) => {
        if (rnd() < 0.5) c.set(x, y, SOOT, 0.3 + rnd() * 0.4);
      });
    line(c, [85, 47], [82, 50], SOOT, 0.35); // wiped smears on the cheeks
    line(c, [86, 48], [83, 51], SOOT, 0.25);
    line(c, [99, 48], [102, 50], SOOT, 0.3);
  }
}

/** Topmost row of a mask in column x (99 if empty). */
function firstRow(m: Mask, x: number): number {
  for (let y = 0; y < m.h; y++) if (m.has(x, y)) return y;
  return 99;
}

/** A shape grown by one pixel all round. */
function grow(m: Mask): Mask {
  const g = m.clone();
  m.each((x, y) => g.rect(x - 1, y - 1, 3, 3));
  return g;
}
