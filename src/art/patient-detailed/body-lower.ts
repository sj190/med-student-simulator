import type { Appearance } from '../../content';
import { ramp, shade } from '../character/paint';
import { GOWN, SOCK, tones, type Leg, type Pens } from './common';
import { fillPart, mask } from './draw';
import { paintBareFoot, paintFootFindings, paintLapFindings, paintLegFindings } from './findings/lower';

// Lower layer (static): both shins, the lap in the gown, and the grip socks. Full size.
//
// Findings that change the outline of the plain legs are drawn here, not as overlays:
//   leg-edema (both shins wider, shiny and pitting, ankles spilling over the socks),
//   leg-swelling-left and cellulitis-leg-left (the patient's left shin wider),
//   enlarged-calves (calves bulge out, narrow ankles), thin-wasted (thin shins with bony edges).
//
// Hook points into findings/lower.ts, in drawing order:
//   paintLapFindings   after the lap
//   paintLegFindings   after the lap and shins, before the socks
//   paintBareFoot      instead of a sock (returns true if it drew the foot itself: bare, cast, splint, turned out)
//   paintFootFindings  after the socks
// The hooks get `legs` on the half-size grid (x, w); on the full-size canvas a shin is x*2 .. (x+w)*2.

export function paintLower(pens: Pens, a: Appearance, f: ReadonlySet<string>): void {
  const c = pens.canvas;
  const p = pens.legacy;
  const t = tones(a, f);
  const skin = ramp(t.skin);
  // leg-edema = both legs swollen; leg-swelling-left = only the patient's left leg (viewer's right), as in a DVT
  const both = f.has('leg-edema');
  const swollen = [both, both || f.has('leg-swelling-left') || f.has('cellulitis-leg-left')];
  const legs: Leg[] = [swollen[0] ? 34 : 36, swollen[1] ? 48 : 49].map((x, i) => ({ x, w: swollen[i] ? 10 : 7, edema: swollen[i] }));
  const calves = f.has('enlarged-calves');
  const thin = f.has('thin-wasted');

  // shins (first, so the gown hem overlaps their tops)
  for (const { x: lx, w: lw, edema } of legs) {
    const x = lx * 2;
    const w = lw * 2;
    const m = mask();
    for (let y = 140; y < 172; y++) {
      let inset = y > 156 ? 1 : 0; // the shin narrows toward the ankle
      if (thin && !edema) inset += 1;
      let bulge = 0;
      if (calves) bulge = y < 146 ? 2 : y < 158 ? 4 : y < 162 ? 0 : -1; // big calves, narrow ankles
      if (edema) inset = 0;
      m.rect(x + inset - bulge, y, w - (inset - bulge) * 2, 1);
    }
    if (edema) m.rect(x - 2, 162, w + 4, 10); // swollen ankle spilling over the sock
    fillPart(c, m, skin, { outline: 'soft' });
    if (edema) {
      c.rect(x + 4, 148, 2, 16, skin.hi, 0.8); // tight, shiny skin
      c.rect(x + 6, 156, 4, 2, skin.dark); // pitting dent
      c.rect(x + 7, 156, 2, 1, skin.outline, 0.5);
    } else {
      c.rect(x + 3 + (thin ? 1 : 0), 145, 1, 14, skin.light); // shin bone catching the light
      c.rect(x + 2, 164, w - 4, 2, skin.dark, 0.5); // ankle bones
      if (thin) c.rect(x + w - 4, 144, 1, 18, skin.dark);
    }
    if (calves) c.rect(x - 2, 147, 2, 9, skin.light);
  }

  // lap: the gown over both thighs, knees at the front edge of the mattress
  const g = ramp(GOWN);
  const lap = mask().rect(64, 122, 56, 16).ellipse(77.5, 137, 13.5, 4).ellipse(106.5, 137, 13.5, 4);
  fillPart(c, lap, g, { open: { top: true } });
  c.rect(90, 126, 4, 15, g.dark); // fold between the knees
  c.rect(91, 128, 1, 11, g.outline, 0.5);
  for (const [x, y] of [[69, 130], [79, 128], [100, 130], [111, 128], [74, 135], [106, 135]]) c.rect(x, y, 2, 2, '#b9dcd6');
  c.rect(66, 123, 52, 1, g.light);
  paintLapFindings(p, f);
  paintLegFindings(p, t, f, legs);

  // grip socks (a finding may show a bare foot instead)
  const sock = ramp(SOCK);
  legs.forEach(({ x: lx, w: lw }, i) => {
    if (paintBareFoot(p, t, f, i, lx - 1, lw + 2)) return;
    const sx = lx * 2 - 2;
    const sw = lw * 2 + 4;
    fillPart(c, mask().rect(sx, 170, sw, 10).rect(sx + 1, 168, sw - 2, 2), sock);
    c.rect(sx + 1, 170, sw - 2, 1, shade(SOCK, -0.18)); // ribbed cuff
    c.rect(sx + 1, 172, sw - 2, 1, shade(SOCK, 0.18));
    for (let gx = sx + 3; gx < sx + sw - 2; gx += 4) c.rect(gx, 175, 2, 2, '#f8f3e3'); // grip dots
  });
  c.rect(60, 180, 64, 2, '#000000', 0.12); // shadow under the feet
  paintFootFindings(p, t, f, legs);
}
