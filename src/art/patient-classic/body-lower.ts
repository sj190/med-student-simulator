import type { Appearance } from '../../content';
import { GOWN, GOWN_DARK, GOWN_DOT, SOCK, SOCK_DARK, WHITE, tones, type Leg, type Pens } from './common';
import { paintBareFoot, paintFootFindings, paintLapFindings, paintLegFindings } from './findings/lower';

// Lower layer (static): the lap in the gown, both shins and the grip socks.
//
// Findings that change the outline of the plain legs are drawn here, not as overlays:
//   leg-edema (both shins wider, pitting, ankles spilling over the socks),
//   leg-swelling-left and cellulitis-leg-left (the patient's left shin wider),
//   enlarged-calves (calves bulge out), thin-wasted (shadow down the shins).
//
// Hook points into findings/lower.ts, in drawing order:
//   paintLapFindings   after the lap, before the shins
//   paintLegFindings   after the shins, before the socks
//   paintBareFoot      instead of a sock (returns true if it drew a bare foot)
//   paintFootFindings  after the socks
// Drawn with the legacy painter (old 92 x 102 grid).

export function paintLower(pens: Pens, a: Appearance, f: ReadonlySet<string>, trousers = false): void {
  const p = pens.legacy;
  const { rect, px } = p;
  const t = tones(a, f);
  // leg-edema = both legs swollen; leg-swelling-left = only the patient's left leg (viewer's right), as in a DVT
  const both = f.has('leg-edema');
  const swollen = [both, both || f.has('leg-swelling-left') || f.has('cellulitis-leg-left')];
  // lap: gown over the thighs, knees at the front edge of the mattress
  rect(32, 61, 28, 9, GOWN);
  rect(33, 70, 11, 1, GOWN);
  rect(48, 70, 11, 1, GOWN);
  rect(45, 63, 2, 8, GOWN_DARK); // fold between the knees
  rect(32, 69, 28, 1, GOWN_DARK);
  for (let x = 34; x < 59; x += 5) px(x, 65, GOWN_DOT);
  paintLapFindings(p, f);
  // shins
  // thin-wasted: thin, bony shins (narrower than the plain leg)
  const thin = f.has('thin-wasted');
  const legs: Leg[] = [swollen[0] ? 34 : 36, swollen[1] ? 48 : 49].map((x, i) =>
    swollen[i] ? { x, w: 10, edema: true } : thin ? { x: x + 1, w: 5, edema: false } : { x, w: 7, edema: false });
  for (const { x, w, edema } of legs) {
    rect(x, 71, w, 14, t.skin);
    rect(x + w - 2, 71, 2, 14, t.skinShade); // shade on the right
    if (f.has('enlarged-calves')) {
      // big, firm calves (pseudohypertrophy): the upper shin bulges out on both sides, then narrows to the ankle
      rect(x - 1, 72, 1, 8, t.skin);
      rect(x - 2, 74, 1, 4, t.skin);
      rect(x + w, 72, 1, 8, t.skinShade);
      rect(x + w + 1, 74, 1, 4, t.skinShade);
      rect(x - 1, 74, 1, 4, t.skinLight);
      rect(x + 1, 81, w - 2, 1, t.skinShade); // narrow ankle under the bulge
    }
    rect(x, 71, w, 1, t.skinShade); // under the gown hem
    if (edema) {
      rect(x + 2, 74, 1, 9, t.skinLight); // shiny, tight skin
      rect(x + 3, 78, 2, 1, t.skinDark); // pitting dent
      rect(x - 1, 82, w + 2, 3, t.skin); // swollen ankle, spilling over the sock
      rect(x + w - 1, 82, 2, 3, t.skinShade);
    } else {
      rect(x + 1, 82, w - 2, 2, t.skinShade); // ankle
    }
    if (thin && !edema) {
      rect(x, 72, 1, 10, t.skinShade); // shadow down both edges of the bony shin
      rect(x + 1, 75, 1, 5, t.skinLight); // the shin bone catching the light
      rect(x, 82, w, 2, t.skinShade); // knobbly ankle
    }
  }
  paintLegFindings(p, t, f, legs);
  if (trousers) {
    // the patient's own clothes (outside the hospital rooms): trouser legs, with a strip of ankle showing
    // (drawn after the findings, so marks on the skin stay under the cloth)
    for (const { x, w } of legs) {
      rect(x - 1, 71, w + 2, 11, GOWN);
      rect(x + w - 1, 71, 2, 11, GOWN_DARK);
      rect(x - 1, 81, w + 2, 1, GOWN_DARK);
    }
  }
  // grip socks (a finding may show a bare foot instead)
  legs.forEach(({ x, w }, i) => {
    const sx = x - 1;
    const sw = w + 2;
    if (paintBareFoot(p, t, f, i, sx, sw)) return;
    rect(sx, 85, sw, 5, SOCK);
    rect(sx, 85, sw, 1, SOCK_DARK);
    rect(sx, 89, sw, 1, SOCK_DARK);
    px(sx + 2, 87, WHITE);
    px(sx + 5, 87, WHITE);
  });
  paintFootFindings(p, t, f, legs);
}
