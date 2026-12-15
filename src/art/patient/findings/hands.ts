import { blend, lightness, ramp, seeded, shade, type Canvas, type Mask } from '../../character/paint';
import { GAUZE_SHADE, TAPE, WHITE, type Painter, type Tones } from '../common';
import { fillPart, line, mask, type Hex } from '../draw';

// Hand finding overlays (hands layer, which shakes when "tremor" is visible). Full size, drawn on p.canvas.
// The hooks still get x on the half-size grid: 26 = patient's right hand (viewer's left), 60 = patient's left.
// The limp hand for arm-weakness-left/-right is part of the plain hands in body-hands.ts.
// Hooks, called by body-hands.ts for each hand that is not limp:
//   paintHandOverride   instead of the plain hand: carpal-spasm, limb-chorea (wrist-restraints are added to these too)
//   paintHandFindings   after the plain hand: vitiligo-hands, hand-synovitis, hyperpigmentation,
//                       hand-dressing-left, thumb-spica-left (thumb part), paint-stained-hands,
//                       raynaud-fingers, sclerodactyly, digital-ulcers, raw-hands, hand-wasting-right,
//                       actinic-keratoses, clubbing, wrist-restraints, knuckle-calluses
//
// The plain hand (body-hands.ts) rests palm-down, fingers toward the viewer. Positions here are measured
// across the hand the same way on both hands: dx 0 is the outer (little-finger) edge, dx 10 the inner edge,
// with the thumb at dx 10-11 (rows 116-121). Rows: back of the hand 114-119, knuckles about 117-118,
// fingers 120-122 (little finger dx 1-2, ring 4, middle 6, index 8-9; the clefts at dx 3, 5, 7).
// Full size: the right hand is x 53-63, the left x 120-130 (mirrored), y 114-122.

type Side = 0 | 1;

/** The picture x of a spot dx across the hand (dx 0 = little-finger edge). */
const X = (s: Side, dx: number): number => (s === 0 ? 53 + dx : 130 - dx);

/** The picture x of a point between pixels (a shape's centre), dx measured the same way. */
const XC = (s: Side, dx: number): number => (s === 0 ? 53 + dx : 131 - dx);

/** Paints one spot of the hand. */
function dot(c: Canvas, s: Side, dx: number, y: number, hex: Hex, alpha = 1): void {
  c.set(X(s, dx), y, hex, alpha);
}

/** Paints a spot only where the hand is drawn. */
function tintAt(c: Canvas, s: Side, dx: number, y: number, hex: Hex, alpha: number): void {
  c.tint(X(s, dx), y, hex, alpha);
}

/** A shape made of one span [dx0, dx1] per row from row y, mirrored for the left hand. */
function spans(s: Side, y: number, rows: [number, number][]): Mask {
  const m = mask();
  rows.forEach(([a, b], j) => {
    for (let dx = a; dx <= b; dx++) m.put(X(s, dx), y + j);
  });
  return m;
}

/** The hand as drawn right now (its skin), read from the canvas. */
function handMask(c: Canvas, s: Side): Mask {
  const m = mask();
  for (let y = 110; y <= 126; y++) for (let dx = -4; dx <= 14; dx++) if (c.filled(X(s, dx), y)) m.put(X(s, dx), y);
  return m;
}

const darkSkin = (t: Tones): boolean => lightness(t.skin) < 0.42;

/** Hook: draws a hand shaped by a finding instead of the plain hand and returns true, or returns false. */
export function paintHandOverride(p: Painter, t: Tones, f: ReadonlySet<string>, x: number): boolean {
  const c = p.canvas;
  const s: Side = x === 26 ? 0 : 1;
  if (f.has('carpal-spasm')) paintSpasmHand(c, t, s);
  else if (f.has('limb-chorea')) paintChoreaHand(c, t, s);
  else return false;
  if (f.has('wrist-restraints')) paintRestraint(c, s);
  return true;
}

/** Hook: after the plain hand at x. */
export function paintHandFindings(p: Painter, t: Tones, f: ReadonlySet<string>, x: number): void {
  const c = p.canvas;
  const s: Side = x === 26 ? 0 : 1;
  const skin = ramp(t.skin);
  const hand = handMask(c, s);

  if (f.has('raw-hands')) {
    // red, dry, chapped backs of the hands with small cracks over the knuckles (from constant washing)
    hand.each((hx, y) => {
      if (y <= 121) c.set(hx, y, '#d9503f', darkSkin(t) ? 0.48 : 0.38);
    });
    const rnd = seeded(5 + s);
    for (let n = 0; n < 9; n++) tintAt(c, s, 1 + Math.floor(rnd() * 9), 115 + Math.floor(rnd() * 5), '#fff3e6', 0.45); // dry flakes
    for (const [dx, y] of [[2, 117], [2, 118], [4, 118], [6, 117], [6, 118], [8, 118], [9, 117]]) dot(c, s, dx, y, '#6e1818', 0.85); // cracks
  }
  if (f.has('hyperpigmentation')) {
    // darker skin over the knuckles and in the finger creases
    const dark = blend(t.skin, '#24140c', darkSkin(t) ? 0.5 : 0.42);
    for (const dx of [2, 4, 6, 8]) {
      dot(c, s, dx, 117, dark, 0.6); // over each knuckle
      dot(c, s, dx, 118, dark, 0.85);
    }
    dot(c, s, 1, 118, dark, 0.5);
    dot(c, s, 9, 118, dark, 0.5);
    for (const dx of [3, 5, 7]) for (let y = 121; y <= 122; y++) dot(c, s, dx, y, shade(dark, -0.2), 0.85); // creases between the fingers
    for (const dx of [2, 4, 6, 8]) dot(c, s, dx, 121, dark, 0.45); // creases over the finger joints
  }
  if (f.has('vitiligo-hands')) {
    // vitiligo: sharply outlined milk-white patches (no pigment at all) on the backs of the hands and knuckles
    const milk = '#f8f1e9';
    const patches =
      s === 0
        ? [[2, 115], [3, 115], [1, 116], [2, 116], [3, 116], [2, 117], [6, 115], [7, 115], [7, 116], [8, 116], [5, 118], [6, 118], [6, 119], [8, 121], [8, 122], [9, 121]]
        : [[3, 115], [4, 115], [5, 115], [4, 116], [5, 116], [8, 116], [8, 117], [9, 117], [1, 118], [2, 118], [2, 119], [4, 121], [4, 122]];
    for (const [dx, y] of patches) tintAt(c, s, dx, y, milk, 1);
  }
  if (f.has('hand-synovitis')) {
    // swollen knuckles and middle finger joints (soft, puffy, not red): the hand widens at the knuckles
    const band = spans(s, 116, [[0, 10], [-1, 10], [-1, 10], [-1, 10], [0, 10]]);
    fillPart(c, band, skin, { outline: 'soft', open: { top: true, bottom: true } });
    for (const dx of [1, 4, 6, 8]) {
      dot(c, s, dx, 117, skin.hi); // a soft round swelling over each knuckle
      dot(c, s, dx + 1, 117, skin.light);
      dot(c, s, dx, 118, skin.light);
      dot(c, s, dx + 1, 119, skin.dark, 0.45); // its shadow below
    }
    for (const dx of [3, 5, 7]) dot(c, s, dx, 121, skin.base); // puffy middle finger joints: the fingers touch there
    for (const dx of [2, 4, 6, 8]) dot(c, s, dx, 121, skin.light);
  }
  if (s === 1 && f.has('hand-dressing-left')) {
    // gauze dressing over the back of the patient's left hand, taped at the wrist; fingers free
    const m = spans(s, 112, [[0, 10], [-1, 11], [-1, 11], [-1, 11], [-1, 11], [-1, 11], [-1, 11], [0, 10]]);
    fillPart(c, m, ramp(WHITE), { outline: 'soft' });
    for (const y of [114, 116]) for (let dx = 0; dx <= 10; dx += 2) dot(c, s, dx, y, GAUZE_SHADE, 0.6); // gauze weave
    for (let dx = -1; dx <= 11; dx++) {
      dot(c, s, dx, 112, TAPE);
      dot(c, s, dx, 113, shade(TAPE, -0.1));
    }
    for (let y = 114; y <= 119; y++) dot(c, s, 5, y, TAPE, 0.9); // a strip of tape along the dressing
  }
  if (s === 1 && f.has('thumb-spica-left')) {
    // thumb spica: the cast wraps the wrist and the base of the hand and runs out along the thumb; fingers free
    const cast = ramp('#f3f1ea');
    const m = spans(s, 111, [[0, 10], [0, 10], [0, 10], [0, 11], [0, 12], [0, 12], [8, 12], [9, 12], [9, 12], [10, 12]]);
    fillPart(c, m, cast);
    for (let dx = 1; dx <= 8; dx++) dot(c, s, dx, 116, '#fbfaf5'); // padding rolled over the edge
    dot(c, s, 3, 113, shade(cast.base, -0.08));
    dot(c, s, 6, 114, shade(cast.base, -0.08));
    fillPart(c, spans(s, 121, [[10, 12], [10, 12]]), ramp(t.skin), { outline: 'soft' }); // thumb tip showing
  }
  if (f.has('actinic-keratoses')) {
    // rough, pink, scaly spots on the backs of the hands (sun damage)
    const pink = '#dc8576';
    const spots = s === 0 ? [[2, 115], [6, 116], [8, 118]] : [[7, 115], [2, 116], [5, 118]];
    for (const [dx, y] of spots) {
      for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) tintAt(c, s, dx + ox, y + oy, pink, 0.8);
      tintAt(c, s, dx, y, '#f6e8c8', 0.9); // dry scale on top
    }
  }
  if (s === 0 && f.has('hand-wasting-right')) {
    // wasted small hand muscles: a hollow between thumb and index finger, grooves between the bones on the back of the hand
    for (const dx of [3, 5, 7]) for (let y = 114; y <= 117; y++) dot(c, s, dx, y, skin.dark, 0.7);
    for (const dx of [2, 4, 6, 8]) for (const y of [115, 116]) dot(c, s, dx, y, skin.light, 0.7); // the bones standing out
    for (let y = 114; y <= 118; y++) dot(c, s, 9, y, skin.dark, 0.85); // hollow in the first web space
    dot(c, s, 8, 117, skin.dark, 0.5);
    c.clear(X(s, 10), 114); // the edge of the hand caves in there
    c.clear(X(s, 10), 115);
    dot(c, s, 9, 114, skin.outline);
    dot(c, s, 9, 115, skin.dark);
  }
  if (s === 0 && f.has('knuckle-calluses')) {
    // Russell sign: pale, thickened skin and small dark scars over the knuckles of the right hand
    const callus = blend(t.skin, '#f0e2b8', darkSkin(t) ? 0.45 : 0.55);
    for (const [dx, y] of [[1, 117], [2, 117], [4, 117], [4, 118], [6, 117], [6, 118], [8, 117], [9, 117]]) dot(c, s, dx, y, callus);
    for (const [dx, y] of [[2, 118], [6, 116], [9, 118]]) dot(c, s, dx, y, shade(t.skin, -0.5)); // small dark scars
  }
  if (f.has('paint-stained-hands')) {
    // blue spray paint coating the fingertips and smeared across the backs of the hands
    const paint = ramp('#3f6fc4');
    hand.each((hx, y) => {
      if (y >= 121) c.set(hx, y, paint.base, 0.92);
      if (y === 120 && (hx + y) % 2 === 0) c.set(hx, y, paint.base, 0.75);
    });
    for (const dx of [2, 4, 8]) dot(c, s, dx, 121, paint.hi);
    tintAt(c, s, 10, 120, paint.base, 0.85); // thumb tip
    tintAt(c, s, 11, 120, paint.base, 0.85);
    line(c, [X(s, 2), 118], [X(s, 7), 115], paint.base, 0.75); // smear across the back of the hand
    line(c, [X(s, 3), 118], [X(s, 7), 116], paint.light, 0.45);
    const rnd = seeded(9 + s);
    for (let n = 0; n < 6; n++) tintAt(c, s, 1 + Math.floor(rnd() * 9), 114 + Math.floor(rnd() * 5), paint.base, 0.6); // spray mist
  }
  if (f.has('raynaud-fingers')) {
    // Raynaud attack: the fingertips chalk-white, two of them dusky blue, sharply cut off from the normal hand
    const white = '#f4efe9';
    const blue = '#7a84c4';
    const blueFinger = s === 0 ? 4 : 6; // the ring finger of the right hand, the middle finger of the left
    hand.each((hx, y) => {
      if (y < 120) return;
      c.set(hx, y, white);
    });
    for (const dx of [3, 5, 7]) for (let y = 120; y <= 122; y++) tintAt(c, s, dx, y, '#c9c1bb', 1); // clefts between the white fingers
    for (let y = 120; y <= 122; y++) tintAt(c, s, blueFinger, y, blue, 1);
    tintAt(c, s, blueFinger, 122, shade(blue, -0.15), 1);
    for (const dx of [0, 10]) for (let y = 120; y <= 121; y++) tintAt(c, s, dx, y, '#cdc6bf', 1); // the fingers' outer edges
    tintAt(c, s, 11, 120, white, 1); // thumb tip
    tintAt(c, s, 11, 121, '#cdc6bf', 1);
  }
  if (f.has('sclerodactyly')) {
    // tight, shiny skin over tapered fingers that stay a little bent, a small pitted scar on one fingertip
    // fingers narrowing to points, apart from each other; the bent fingers look a little shorter
    for (const dx of [0, 1, 2, 3, 5, 7, 8, 9, 10]) c.clear(X(s, dx), 122);
    for (const dx of [0, 3, 5, 7, 10]) c.clear(X(s, dx), 121);
    for (const dx of [0, 10]) dot(c, s, dx, 120, skin.dark);
    for (const dx of [1, 9]) dot(c, s, dx, 121, skin.dark);
    for (const dx of [2, 8]) dot(c, s, dx, 121, t.fingertips);
    for (const dx of [4, 6]) dot(c, s, dx, 122, shade(t.fingertips, -0.12));
    for (const dx of [2, 4, 6, 8]) dot(c, s, dx, 120, skin.hi); // middle joints bent, catching the light
    hand.each((hx, y) => c.set(hx, y, '#f4ece6', 0.08)); // taut, waxy skin
    for (const [dx, y] of [[3, 115], [4, 115], [5, 115], [6, 116], [2, 117], [7, 117]]) tintAt(c, s, dx, y, '#ffffff', 0.5); // shine
    if (s === 0) dot(c, s, 6, 121, '#8a4e44', 0.85); // a small pitted scar on a fingertip
  }
  if (f.has('digital-ulcers')) {
    // small, painful ulcers on several fingertips: a dark scab ringed with red
    const red = '#c63a32';
    for (const dx of s === 0 ? [2, 6] : [4, 8, 1]) {
      dot(c, s, dx, 122, '#30140f');
      dot(c, s, dx, 121, red, 0.85);
      dot(c, s, dx, 123, red, 0.55);
      tintAt(c, s, dx - 1, 122, red, 0.6);
      tintAt(c, s, dx + 1, 122, red, 0.6);
    }
  }
  if (f.has('clubbing')) paintClubbing(c, t, s);
  if (f.has('wrist-restraints')) paintRestraint(c, s);
}

// ---------------------------------------------------------------- findings with their own shapes

/** clubbing: rounded, bulging fingertips (drumsticks) with shiny, slightly bluish nail beds. */
function paintClubbing(c: Canvas, t: Tones, s: Side): void {
  const skin = ramp(t.skin);
  const nail = blend(t.fingertips, '#8f86cc', 0.4);
  // one bulb per finger, wider than the finger above it, from the little finger in
  for (const dxc of [1, 3.6, 6.4, 9]) {
    const m = mask().ellipse(XC(s, dxc), 123, 1.6, 1.7);
    fillPart(c, m, skin, { outline: 'soft' });
    const nx = Math.round(XC(s, dxc) - 0.5);
    c.set(nx, 122, nail);
    c.set(nx, 123, nail);
    c.set(nx, 122, '#ffffff', 0.45); // shine on the curved nail
  }
  const thumb = mask().ellipse(XC(s, 11), 121.5, 1.5, 1.6); // thumb tip clubbed too
  fillPart(c, thumb, skin, { outline: 'soft' });
  c.set(Math.round(XC(s, 11) - 0.5), 121, nail);
}

/** wrist-restraints: a soft padded cuff round the wrist with a strap tied to the bed frame. */
function paintRestraint(c: Canvas, s: Side): void {
  const pad = ramp('#d3e0ea');
  const strap = '#e9e3d3';
  // the strap runs from the buckle on the outer side down to the bed frame
  const end: [number, number] = s === 0 ? [41, 138] : [142, 138];
  const start: [number, number] = [X(s, 0), 112];
  line(c, [start[0], start[1] + 1], [end[0], end[1] + 1], shade(strap, -0.3));
  line(c, start, end, strap);
  c.set(end[0] + (s === 0 ? 1 : -1), end[1], strap);
  fillPart(c, mask().rect(end[0] - 1, end[1] - 1, 3, 3), ramp('#d8cfb8')); // knot on the frame
  const cuff = spans(s, 108, [[2, 9], [1, 10], [1, 10], [1, 10], [1, 10], [1, 10], [2, 9]]);
  fillPart(c, cuff, pad);
  for (let dx = 2; dx <= 9; dx += 2) dot(c, s, dx, 109, pad.hi); // quilted padding
  for (let dx = 1; dx <= 10; dx++) {
    dot(c, s, dx, 111, '#5f7c9b'); // the band round the cuff
    dot(c, s, dx, 112, '#4b6582');
  }
  fillPart(c, spans(s, 110, [[-1, 1], [-1, 1], [-1, 1], [-1, 1]]), ramp('#a9b4bd')); // buckle
}

/** carpal-spasm (low calcium): wrist and knuckles bent, fingers held straight and pressed together into a point, thumb folded in. */
function paintSpasmHand(c: Canvas, t: Tones, s: Side): void {
  const skin = ramp(t.skin);
  for (let dx = 3; dx <= 9; dx++) c.set(X(s, dx) + (s === 0 ? 1 : -1), 126, '#000000', 0.12); // shadow under the raised hand
  // back of the hand, bent down at the wrist, then the straight fingers drawn together into a cone
  const m = spans(s, 113, [
    [1, 9],
    [1, 9],
    [1, 9],
    [1, 9],
    [1, 9],
    [1, 9],
    [2, 8],
    [2, 8],
    [2, 8],
    [3, 7],
    [3, 7],
    [4, 6],
    [5, 5],
  ]);
  fillPart(c, m, skin, { outline: 'soft' });
  for (let dx = 2; dx <= 8; dx++) dot(c, s, dx, 114, skin.light); // the raised wrist catching the light
  for (const dx of [2, 4, 6, 8]) dot(c, s, dx, 117, skin.hi); // knuckles bent into a ridge
  for (let dx = 2; dx <= 8; dx++) dot(c, s, dx, 118, skin.dark, 0.55);
  // creases where the pressed fingers meet, closing toward the tips
  line(c, [X(s, 3), 119], [X(s, 4), 123], skin.dark);
  line(c, [X(s, 5), 119], [X(s, 5), 124], skin.dark);
  line(c, [X(s, 7), 119], [X(s, 6), 123], skin.dark);
  for (const [dx, y] of [[3, 122], [4, 123], [5, 124], [6, 123], [7, 122]]) dot(c, s, dx, y, t.fingertips); // fingertips meeting in a point
  dot(c, s, 5, 125, shade(t.fingertips, -0.2));
  // thumb folded in across the palm: only a small bump shows on the inner side
  fillPart(c, spans(s, 116, [[9, 10], [9, 10], [9, 10]]), skin, { outline: 'soft' });
  dot(c, s, 9, 118, skin.dark);
}

/** limb-chorea: brief, irregular, flowing movements: one hand turned at the wrist, the other with fingers flicked out, motion marks. */
function paintChoreaHand(c: Canvas, t: Tones, s: Side): void {
  const skin = ramp(t.skin);
  const motion = '#4a5866';
  if (s === 0) {
    // the right hand turned outward at the wrist, fingers fanned
    const m = spans(s, 114, [
      [0, 10],
      [0, 10],
      [-1, 9],
      [-1, 9],
      [-2, 8],
      [-2, 8],
      [-3, 7],
      [-3, 7],
      [-3, 6],
    ]);
    m.or(spans(s, 116, [[10, 11], [10, 11], [9, 11], [9, 10]])); // thumb
    fillPart(c, m, skin, { outline: 'soft' });
    for (const [a, b] of [[[0, 120], [-1, 122]], [[2, 120], [1, 122]], [[4, 120], [3, 122]]] as [number, number][][])
      line(c, [X(s, a[0]), a[1]], [X(s, b[0]), b[1]], skin.dark, 0.8); // clefts between the fanned fingers
    for (const dx of [0, 2, 4]) dot(c, s, dx, 118, skin.light);
    for (const dx of [-3, -1, 1, 3, 5]) tintAt(c, s, dx, 122, t.fingertips, 1);
    // motion arcs beside the hand
    for (const [a, b, d] of [[[-5, 113], [-6, 116], [-6, 119]], [[-7, 116], [-8, 119], [-8, 122]]] as [number, number][][]) {
      line(c, [X(s, a[0]), a[1]], [X(s, b[0]), b[1]], motion, 0.4);
      line(c, [X(s, b[0]), b[1]], [X(s, d[0]), d[1]], motion, 0.4);
    }
  } else {
    // the left hand with the outer fingers flicked out to the side and the thumb spread
    const m = spans(s, 114, [[0, 10], [0, 10], [0, 10], [0, 10], [0, 10], [0, 10], [3, 10], [4, 10], [5, 9]]);
    m.or(spans(s, 115, [[10, 12], [11, 13], [12, 13]])); // thumb spread
    fillPart(c, m, skin, { outline: 'soft' });
    // ring and little finger flicked out, straight
    const flick = mask().line(X(s, 2), 119, X(s, -2), 122, 2).or(mask().line(X(s, 0), 118, X(s, -4), 119, 2));
    fillPart(c, flick, skin, { outline: 'soft' });
    dot(c, s, -3, 122, t.fingertips);
    dot(c, s, -5, 119, t.fingertips);
    for (const dx of [6, 8]) for (let y = 120; y <= 122; y++) dot(c, s, dx - 1, y, skin.dark, 0.7); // the other fingers
    for (const dx of [5, 7, 9]) dot(c, s, dx, 122, t.fingertips);
    for (const dx of [3, 5, 7]) dot(c, s, dx, 117, skin.light);
    // motion arcs where the fingers flicked
    line(c, [X(s, -3), 115], [X(s, -6), 116], motion, 0.4);
    line(c, [X(s, -6), 116], [X(s, -7), 118], motion, 0.4);
    line(c, [X(s, -2), 124], [X(s, -5), 124], motion, 0.4);
    line(c, [X(s, -5), 124], [X(s, -7), 122], motion, 0.4);
  }
}
