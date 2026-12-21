import { blend, shade, GAUZE_SHADE, TAPE, WHITE, type Painter, type Tones } from '../common';

// Hand finding overlays (hands layer, which shakes when "tremor" is visible). Drawn with the legacy
// painter (old grid); x is where the hand is drawn: 26 = patient's right (viewer's left), 60 = patient's left.
// The limp hand for arm-weakness-left/-right is part of the plain hands in body-hands.ts.
// Hooks, called by body-hands.ts for each hand that is not limp:
//   paintHandOverride   instead of the plain hand: carpal-spasm
//   paintHandFindings   after the plain hand: vitiligo-hands, hand-synovitis, hyperpigmentation,
//                       hand-dressing-left, thumb-spica-left (thumb part), paint-stained-hands,
//                       raynaud-fingers, sclerodactyly, digital-ulcers, raw-hands, hand-wasting-right,
//                       actinic-keratoses, clubbing, limb-chorea, wrist-restraints, knuckle-calluses
// The plain hand is 6 x 4 old pixels: the back of the hand on rows 58-60, the fingertips on row 61,
// the mattress below. Findings exaggerate a little so they read at game size.

/** Hook: draws a hand shaped by a finding instead of the plain hand and returns true, or returns false. */
export function paintHandOverride(p: Painter, t: Tones, f: ReadonlySet<string>, x: number): boolean {
  if (f.has('carpal-spasm')) {
    paintSpasmHand(p, t, x);
    return true;
  }
  return false;
}

/** Hook: after the plain hand at x. */
export function paintHandFindings(p: Painter, t: Tones, f: ReadonlySet<string>, x: number): void {
  // m(dx, w): the x of a w-wide piece placed dx pixels in from the hand's OUTER edge (little-finger side),
  // so one pattern mirrors itself onto both hands (the thumb is on the inner side, toward the body)
  const m = (dx: number, w = 1) => (x === 26 ? x + dx : x + 6 - dx - w);
  if (f.has('hand-synovitis')) {
    // puffy knuckles and middle finger joints without redness: the hand bulges out at both joint rows
    // (rows 58 and 60 stick out past the hand on both sides, row 59 between them does not: a knobbly outline)
    const outer = x === 26 ? x - 1 : x + 6;
    const inner = x === 26 ? x + 6 : x - 1;
    const shine = blend(t.skin, '#ffffff', 0.28);
    for (const y of [58, 60]) {
      p.rect(x - 1, y, 8, 1, t.skin);
      p.px(outer, y, t.skinShade); // outer side in shade
      p.px(inner, y, t.skinLight);
      for (const dx of [0, 2, 4]) p.px(m(dx), y, shine); // round shiny swelling over each joint
    }
    for (const dx of [1, 3, 5]) p.px(m(dx), 59, t.skinShade); // dips between the swellings
  }
  if (f.has('hyperpigmentation')) {
    // darker skin over the knuckles and in the finger creases
    const dark = shade(t.skin, -0.42);
    for (const dx of [1, 3, 5]) p.px(m(dx), 58, dark); // knuckles
    p.rect(x, 60, 6, 1, shade(t.skin, -0.25)); // crease across the fingers
    for (const dx of [1, 3, 5]) p.px(m(dx), 60, dark);
    for (const dx of [2, 4]) p.px(m(dx), 61, shade(t.fingertips, -0.4)); // creases between the fingers
  }
  if (f.has('vitiligo-hands')) {
    // (after hyperpigmentation: the white patches have no pigment, so they stay clean)
    // vitiligo: sharply outlined milk-white patches on the backs of the hands, reaching onto the fingers
    const white = blend(t.skin, '#fdf9f3', 0.92);
    p.rect(m(1, 3), 58, 3, 2, white); // big patch on the back of the hand
    p.px(m(1), 60, white);
    p.px(m(3), 59, t.skin); // ragged edge
    p.rect(m(4, 2), 60, 2, 2, white); // second patch over the index finger and thumb side
    p.px(m(5), 59, white);
  }
  if (x === 60 && f.has('hand-dressing-left')) {
    // gauze dressing over the back of the patient's left hand, taped at the wrist; fingertips free
    p.rect(x, 57, 6, 3, WHITE);
    p.rect(x, 59, 6, 1, GAUZE_SHADE);
    p.rect(x, 57, 6, 1, TAPE);
  }
  if (x === 60 && f.has('thumb-spica-left')) {
    // thumb spica: the cast wraps the wrist and the thumb (inner side of the patient's left hand); fingers free
    p.rect(x, 57, 3, 4, '#f3f1ea');
    p.rect(x + 2, 57, 1, 4, '#d9d6cc');
    p.px(x, 61, '#e2dfd6');
  }
  if (f.has('paint-stained-hands')) {
    // blue spray paint on the fingertips and smeared across the back of the hand
    const paint = '#3f6fc4';
    p.rect(x, 61, 6, 1, paint);
    p.px(x + 1, 59, paint);
    p.px(x + 2, 59, blend(t.skin, paint, 0.5));
    p.px(x + 4, 58, paint);
  }
  if (f.has('raynaud-fingers')) {
    // Raynaud attack: the fingers chalk-white, two fingertips dusky blue, sharply cut off from the normal hand
    p.rect(x, 60, 6, 2, '#faf7f2');
    p.px(m(1), 61, '#5d66b8');
    p.px(m(3), 61, '#5d66b8');
    p.px(m(3), 60, '#9aa1d8');
    p.rect(x, 59, 6, 1, shade(t.skin, -0.12)); // sharp line where the white starts
  }
  if (f.has('sclerodactyly')) {
    // tight, shiny skin over thin, tapered fingers that stay a little bent, a pitted scar on one fingertip
    // (with raynaud-fingers the fingers keep their white and blue; only the gaps between them are added)
    const shine = blend(t.skin, '#ffffff', 0.45);
    const white = f.has('raynaud-fingers');
    p.rect(m(1, 4), white ? 58 : 59, 4, 1, shine); // shiny, stretched skin
    for (const dx of [0, 2, 4]) p.px(m(dx), 61, t.skinDark); // gaps: thin, separate fingers
    if (!white) {
      for (const dx of [1, 3, 5]) {
        p.px(m(dx), 60, shine); // shine down each finger
        p.px(m(dx), 61, shade(t.fingertips, -0.12)); // tapered fingertip, curled under
      }
      p.px(m(1), 61, '#e9ddd6'); // small pitted scar on a fingertip
    }
  }
  if (f.has('digital-ulcers')) {
    // painful ulcers on the fingertips: a dark scab ringed with red, on two fingers of each hand
    // (with sclerodactyly the red only runs up and down the finger, so the gaps between the thin fingers stay)
    const red = blend(t.skin, '#c3262c', 0.75);
    const thin = f.has('sclerodactyly');
    for (const dx of thin ? [1, 5] : [1, 4]) {
      if (!thin) p.rect(m(dx) - 1, 61, 3, 1, red);
      p.px(m(dx), 60, red);
      p.px(m(dx), 62, red);
      p.px(m(dx), 61, '#331010');
    }
  }
  if (f.has('raw-hands')) {
    // red, chapped backs of the hands with dark cracks over the knuckles and dry flakes (from constant washing)
    const red = blend(t.skin, '#d0453a', 0.55);
    p.rect(x, 58, 6, 3, red);
    p.rect(m(0), 58, 1, 3, shade(red, -0.15));
    const crack = shade(t.skin, -0.55);
    p.px(m(1), 58, crack);
    p.px(m(2), 59, crack);
    p.px(m(4), 58, crack);
    p.px(m(3), 60, crack);
    p.px(m(5), 59, crack);
    p.px(m(3), 58, blend(t.skin, '#ffffff', 0.45)); // dry flakes
    p.px(m(1), 60, blend(t.skin, '#ffffff', 0.45));
  }
  if (x === 26 && f.has('hand-wasting-right')) {
    // wasted small hand muscles: a deep hollow between thumb and index finger, grooves between the bones
    p.rect(x + 4, 58, 2, 2, t.skinDark); // the hollow (thumb side, toward the body)
    p.rect(x + 5, 58, 1, 2, shade(t.skin, -0.4));
    for (const gx of [1, 3]) p.rect(x + gx, 58, 1, 2, t.skinShade); // grooves between the bones
    p.rect(x + 2, 58, 1, 2, t.skinLight); // a bone standing out
    p.px(x + 5, 60, t.skinShade); // thin thumb
  }
  if (f.has('actinic-keratoses')) {
    // rough pink scaly spots on the backs of the hands (sun damage): pink patches topped with pale scale
    const pink = blend(t.skin, '#d0606a', 0.7);
    const scale = blend(t.skin, '#f4e6d0', 0.75);
    p.rect(m(1, 2), 58, 2, 1, pink);
    p.px(m(1), 59, pink);
    p.px(m(2), 58, scale);
    p.rect(m(4), 59, 1, 2, pink);
    p.px(m(5), 59, pink);
    p.px(m(4), 59, scale);
  }
  if (f.has('clubbing')) {
    // rounded, bulging fingertips (drumsticks) with shiny bluish nail beds, wider than the fingers above them:
    // three 2 x 2 bulbs with gaps between, spreading one pixel past the hand on each side
    const nail = blend(t.fingertips, '#9a7ab8', 0.55);
    p.rect(x, 60, 6, 1, t.skin); // the fingers above the bulbs
    for (const bx of [x - 1, x + 2, x + 5]) {
      p.px(bx, 61, nail); // curved nail
      p.px(bx + 1, 61, blend(nail, '#ffffff', 0.45)); // shiny
      p.px(bx, 62, t.fingertips);
      p.px(bx + 1, 62, t.skinDark); // round underside
    }
    for (const gx of [x + 1, x + 4]) p.px(gx, 61, t.skinDark); // gaps between the bulbs
  }
  if (f.has('limb-chorea')) {
    // brief irregular movements: fingers flicked out from one hand, the other turned at the wrist, faint motion marks
    const motion = 'rgba(60,72,84,0.5)';
    if (x === 60) {
      p.px(x + 6, 57, t.skin); // finger flicked outward
      p.px(x + 7, 56, t.fingertips);
      p.px(x + 2, 57, t.skin); // splayed finger
      p.line([[x + 8, 59], [x + 9, 57]], motion);
      p.line([[x + 8, 62], [x + 10, 61]], motion);
    } else {
      p.rect(x - 1, 59, 1, 2, t.skin); // hand turned outward at the wrist
      p.px(x - 1, 61, t.fingertips);
      p.line([[x - 3, 57], [x - 4, 59]], motion);
      p.line([[x - 3, 61], [x - 4, 63]], motion);
    }
  }
  if (f.has('wrist-restraints')) {
    // soft padded wrist cuff with a strap running out to the bed frame
    p.rect(x - 1, 56, 8, 2, '#dfe7ee');
    p.rect(x - 1, 57, 8, 1, '#b7c4cf');
    p.px(x + 2, 56, '#8fa1b0'); // buckle
    if (x === 26) p.line([[x - 2, 57], [x - 6, 59]], '#c9a77c');
    else p.line([[x + 7, 57], [x + 11, 59]], '#c9a77c');
  }
  if (x === 26 && f.has('knuckle-calluses')) {
    // patient's right hand: thick pale calluses and small dark scars over the knuckles
    const callus = blend(t.skin, '#f2e6b8', 0.65);
    p.rect(x + 1, 58, 4, 1, callus);
    p.px(x + 2, 58, blend(callus, '#ffffff', 0.4)); // raised, thick skin
    p.px(x + 4, 58, blend(callus, '#ffffff', 0.4));
    p.px(x + 2, 59, shade(t.skin, -0.45));
    p.px(x + 4, 59, shade(t.skin, -0.45));
  }
}

/** carpal-spasm (low calcium): wrist and knuckles bent, fingers held straight and pressed together into a point, thumb folded in. */
function paintSpasmHand(p: Painter, t: Tones, x: number): void {
  const { rect, px } = p;
  rect(x, 57, 6, 3, t.skin); // back of the hand, raised by the bent wrist
  rect(x, 57, 6, 1, t.skinLight);
  rect(x + 1, 60, 4, 2, t.skin); // straight fingers drawn together
  rect(x + 2, 62, 2, 1, t.fingertips); // fingertips meeting in a point
  px(x + 2, 60, t.skinShade); // creases between the pressed fingers
  px(x + 3, 61, t.skinShade);
  const thumb = x === 26 ? x + 4 : x + 1; // thumb folded across the palm, toward the body
  px(thumb, 59, t.skinShade);
  px(thumb, 60, t.fingertips);
  rect(x === 26 ? x : x + 5, 57, 1, 3, t.skinShade);
}
