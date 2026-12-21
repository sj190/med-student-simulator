import type { Appearance } from '../../content';
import { dots, limpArm, tones, type Painter, type Pens, type Tones } from './common';
import { paintHandFindings, paintHandOverride } from './findings/hands';

// Hands layer (shakes when "tremor" is visible): both hands resting on the mattress edge.
//
// Findings that change the plain hands' shape or position are drawn here, not as overlays:
//   arm-weakness-left / arm-weakness-right (an open hand hanging limp below the mattress edge).
//
// Hook points into findings/hands.ts, for each hand that is not limp:
//   paintHandOverride   instead of the plain hand (returns true if it drew one)
//   paintHandFindings   after the plain hand
// Drawn with the legacy painter (old 92 x 102 grid); x = 26 is the patient's right hand, 60 the left.

export function paintHands(pens: Pens, a: Appearance, f: ReadonlySet<string>): void {
  const p = pens.legacy;
  const t = tones(a, f);
  for (const x of [26, 60]) {
    if (limpArm(f, x)) {
      paintLimpHand(p, t, x);
      if (x === 26 && f.has('hand-wasting-right')) paintWastedLimpHand(p, t);
      continue;
    }
    if (paintHandOverride(p, t, f, x)) continue;
    p.rect(x, 58, 6, 3, t.skin);
    p.rect(x, 61, 6, 1, t.fingertips);
    p.rect(x === 26 ? x : x + 5, 58, 1, 3, t.skinShade);
    paintHandFindings(p, t, f, x);
  }
}

/** hand-wasting-right on a limp hand: a deep hollow beside the thumb and grooves between the bones. */
function paintWastedLimpHand({ rect, px }: Painter, t: Tones): void {
  rect(30, 62, 2, 2, t.skinDark);
  rect(28, 62, 1, 3, t.skinShade);
  rect(29, 62, 1, 3, t.skinLight); // a bone standing out
  px(32, 63, t.skinDark); // thin thumb
}

/** arm-weakness: an open hand hanging limp below the mattress edge, fingers down. */
function paintLimpHand(p: Painter, t: Tones, x: number): void {
  const { rect, px } = p;
  const hx = x === 26 ? 27 : 60;
  rect(hx, 62, 5, 5, t.skin);
  rect(x === 26 ? hx : hx + 4, 62, 1, 5, t.skinShade);
  px(hx + 1, 65, t.skinShade); // gaps between the fingers
  px(hx + 3, 65, t.skinShade);
  px(hx + 1, 66, t.skinShade);
  px(hx + 3, 66, t.skinShade);
  dots(p, [[hx, 67], [hx + 2, 67], [hx + 4, 67]], t.fingertips);
  const thumb = x === 26 ? hx + 5 : hx - 1; // thumb on the side toward the body
  px(thumb, 63, t.skin);
  px(thumb, 64, t.fingertips);
}
