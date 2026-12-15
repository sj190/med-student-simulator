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
  if (f.has('vitiligo-hands')) {
    // vitiligo: sharply outlined milk-white patches on the backs of the hands and around the knuckles
    const white = blend(t.skin, '#fbf4ec', 0.8);
    p.rect(x + 1, 58, 2, 2, white);
    p.px(x + 3, 58, white);
    p.px(x + 4, 60, white);
    p.px(x + (x === 26 ? 4 : 1), 61, blend(t.fingertips, '#fbf4ec', 0.7));
  }
  if (f.has('hand-synovitis')) {
    // puffy knuckles without redness: the hand widens at the joints
    const puff = shade(t.skin, 0.08);
    p.rect(x - 1, 58, 1, 2, puff);
    p.rect(x + 6, 58, 1, 2, puff);
    p.rect(x, 58, 6, 1, puff);
    for (const dx of [1, 3, 5]) p.px(x + dx - (x === 26 ? 0 : 1), 58, t.skinLight); // shine on each swollen knuckle
    p.rect(x, 60, 6, 1, puff); // swollen middle finger joints
  }
  if (f.has('hyperpigmentation')) {
    // darker skin over the knuckles and in the finger creases
    const dark = shade(t.skin, -0.4);
    for (const dx of [0, 2, 4]) p.px(x + dx + (x === 26 ? 1 : 0), 59, dark);
    p.px(x + (x === 26 ? 2 : 3), 61, shade(t.fingertips, -0.35));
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
    // Raynaud attack: the fingertips turn chalk-white, two of them dusky blue, sharply cut off from the normal hand
    p.rect(x, 60, 6, 2, '#f1ece6');
    p.px(x + (x === 26 ? 1 : 4), 61, '#8b93c4');
    p.px(x + (x === 26 ? 3 : 2), 61, '#8b93c4');
    p.rect(x, 60, 6, 1, blend(t.skin, '#f1ece6', 0.5));
  }
  if (f.has('sclerodactyly')) {
    // tight, shiny skin over tapered fingers that cannot fully straighten
    p.rect(x, 61, 6, 1, t.fingertips);
    p.px(x, 61, t.skinShade);
    p.px(x + 5, 61, t.skinShade);
    p.px(x + 2, 59, t.skinLight);
    p.px(x + 3, 60, t.skinLight);
    p.px(x + 1, 61, '#d9c9c0'); // small pitted scar on a fingertip
  }
  if (f.has('digital-ulcers')) {
    // small painful ulcers on the fingertips: a dark scab ringed with red
    const tip = x === 26 ? x + 2 : x + 3;
    p.rect(tip - 1, 61, 3, 1, '#b0484a');
    p.px(tip, 61, '#4a1c1c');
    p.px(x === 26 ? x + 5 : x, 61, '#b0484a');
  }
  if (f.has('raw-hands')) {
    // red, chapped backs of the hands with dark cracks over the knuckles (from constant washing)
    p.rect(x, 58, 6, 2, blend(t.skin, '#d0574a', 0.4));
    p.px(x + 1, 59, shade(t.skin, -0.45));
    p.px(x + 3, 58, shade(t.skin, -0.45));
    p.px(x + 4, 59, shade(t.skin, -0.45));
  }
  if (x === 26 && f.has('hand-wasting-right')) {
    // wasted small hand muscles: a hollow between thumb and index finger and grooves between the bones
    p.rect(x + 4, 58, 2, 2, t.skinDark);
    p.px(x + 2, 58, t.skinShade);
    p.px(x + 2, 59, t.skinShade);
    p.px(x + 5, 60, t.skinShade);
  }
  if (f.has('actinic-keratoses')) {
    // rough pink scaly spots on the backs of the hands (sun damage)
    p.px(x + 1, 58, blend(t.skin, '#d98a7a', 0.6));
    p.px(x + 4, 59, blend(t.skin, '#d98a7a', 0.6));
    p.px(x + 2, 60, blend(t.skin, '#e8c9a8', 0.5));
  }
  if (f.has('clubbing')) {
    // rounded, bulging fingertips with shiny bluish-pink nail beds
    p.rect(x, 61, 6, 2, t.fingertips);
    p.px(x + 1, 61, blend(t.fingertips, '#c07a9a', 0.35));
    p.px(x + 3, 61, blend(t.fingertips, '#c07a9a', 0.35));
    p.px(x + 5, 62, t.skinShade);
    p.px(x, 62, t.skinShade);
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
    const callus = blend(t.skin, '#e8d8a8', 0.45);
    p.rect(x + 1, 58, 2, 1, callus);
    p.rect(x + 4, 58, 1, 1, callus);
    p.px(x + 2, 59, shade(t.skin, -0.35));
    p.px(x + 4, 59, shade(t.skin, -0.35));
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
