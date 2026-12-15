import type { Appearance } from '../../content';
import { Canvas, ramp } from '../character/paint';
import { limpArm, tones, type Pens, type Tones } from './common';
import { fillPart, mask } from './draw';
import { paintHandFindings, paintHandOverride } from './findings/hands';

// Hands layer (shakes when "tremor" is visible): both hands resting on the mattress edge. Full size.
//
// Findings that change the plain hands' shape or position are drawn here, not as overlays:
//   arm-weakness-left / arm-weakness-right (an open hand hanging limp below the mattress edge).
//
// Hook points into findings/hands.ts, for each hand that is not limp:
//   paintHandOverride   instead of the plain hand (returns true if it drew one)
//   paintHandFindings   after the plain hand
// The hooks get x on the half-size grid: 26 = the patient's right hand, 60 = the left
// (full size: the right hand is x 53-63, the left 120-130, y 114-124).

export function paintHands(pens: Pens, a: Appearance, f: ReadonlySet<string>): void {
  const p = pens.legacy;
  const c = pens.canvas;
  const t = tones(a, f);
  for (const x of [26, 60]) {
    const side = x === 26 ? 0 : 1;
    if (limpArm(f, x)) {
      paintLimpHand(c, t, side);
      continue;
    }
    if (paintHandOverride(p, t, f, x)) continue;
    paintHand(c, t, side);
    paintHandFindings(p, t, f, x);
  }
}

/** A hand resting palm-down on the mattress, fingers toward the viewer, thumb on the side toward the body. */
function paintHand(c: Canvas, t: Tones, side: 0 | 1): void {
  const skin = ramp(t.skin);
  const x0 = side === 0 ? 53 : 120;
  fillPart(c, mask().rect(x0, 114, 11, 6).rows(120, [[x0, x0 + 10], [x0, x0 + 10], [x0 + 1, x0 + 9]]), skin, { outline: 'soft' });
  for (const dx of [3, 5, 7]) c.rect(x0 + (side === 0 ? dx : 10 - dx), 120, 1, 3, skin.dark, 0.7); // between the fingers
  c.rect(x0 + 1, 122, 9, 1, t.fingertips);
  const thumb = side === 0 ? x0 + 10 : x0 - 1;
  c.rect(thumb, 116, 2, 5, skin.base);
  c.set(thumb + (side === 0 ? 1 : 0), 121, skin.dark);
  c.rect(x0 + 2, 115, 6, 1, skin.light);
  for (const dx of [3, 5, 7]) c.set(x0 + dx, 118, skin.light); // knuckles
}

/** arm-weakness: an open hand hanging limp below the mattress edge, fingers down. */
function paintLimpHand(c: Canvas, t: Tones, side: 0 | 1): void {
  const skin = ramp(t.skin);
  const x0 = side === 0 ? 55 : 121;
  fillPart(c, mask().rect(x0, 122, 9, 10).rows(132, [[x0, x0 + 8], [x0 + 1, x0 + 7]]), skin, { outline: 'soft' });
  for (const dx of [2, 4, 6]) c.rect(x0 + dx, 128, 1, 6, skin.dark, 0.7); // gaps between the fingers
  c.rect(x0 + 1, 133, 7, 1, t.fingertips);
  const thumb = side === 0 ? x0 + 9 : x0 - 2; // thumb on the side toward the body
  c.rect(thumb, 124, 2, 5, skin.base);
  c.set(thumb, 128, t.fingertips);
}
