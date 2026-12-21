import type { Appearance } from '../../content';
import { blend, limpArm, tones, GOWN, GOWN_DARK, GOWN_DOT, type BodyLook, type Painter, type Pens, type Tones } from './common';
import { hairCovered, hairTones, headPainters, paintBackHair, paintFace, paintHair, paintHead } from './body-head';
import { paintArmFindings } from './findings/arms';
import { paintHeadAfterFace, paintHeadAfterHair, paintTubesAndMasks } from './findings/head';
import { paintNeckFindings, paintNeckOverFace } from './findings/neck';
import { paintChestOverArms, paintTorsoBulges, paintTorsoFindings } from './findings/torso';

// Upper layer (rises and falls with breathing, scaled from the hips): torso in the gown, arms, neck, and
// the head (drawn by body-head.ts). This file sets the drawing order for the whole layer.
//
// Findings that change the outline of the plain body are drawn here, not as overlays:
//   ascites / distended-abdomen (round, swollen belly), gravid-abdomen (large, low pregnant belly),
//   arm-weakness-left / arm-weakness-right (the limp arm sags and hangs lower).
//
// Drawing order and hook points (base parts in CAPITALS):
//   BACK HAIR (body-head) > TORSO, BELLY > paintTorsoBulges > GOWN DOTS, NECKLINE > paintTorsoFindings >
//   ARMS > paintArmFindings > paintChestOverArms > NECK > paintNeckFindings > HEAD (body-head) >
//   FACE (body-head, with the findings/face.ts hooks) > paintHeadAfterFace > paintNeckOverFace >
//   HAIR (body-head) > paintHeadAfterHair > paintTubesAndMasks
// Drawn with the legacy painter (old 92 x 102 grid).

export function paintUpper(pens: Pens, a: Appearance, look: BodyLook): void {
  const p = pens.legacy;
  const f = look.findings;
  const t = tones(a, f);
  const hair = hairTones(a);
  const style = a.hair.style;
  // drowsy bows the head, head-tilt tilts it; everything on the head is drawn with these painters
  const { head, face } = headPainters(p, f);

  paintBackHair(p, a, hair);
  paintTorso(p, t, f);
  paintArms(p, t, f);
  paintArmFindings(p, t, f);
  paintChestOverArms(p, f);
  paintNeck(p, t);
  paintNeckFindings(p, t, f);
  paintHead(head, t, f);
  paintFace(face, t, look, hair.hairDark, a);
  paintHeadAfterFace(face, f);
  paintNeckOverFace(p, t, f);
  paintHair(head, a, hair, t);
  // under a hijab, turban or scrub cap the hair can't be seen, so findings drawn on the hair are skipped
  const onHair = ['frontal-balding', 'unkempt', 'facial-soot'];
  paintHeadAfterHair(head, t, hairCovered(a) ? new Set([...f].filter((id) => !onHair.includes(id))) : f, style, hair);
  paintTubesAndMasks(face, p, f);
}

/** Torso in the gown (with the belly shapes), gown dots and neckline, and the torso finding hooks. */
function paintTorso(p: Painter, t: Tones, f: ReadonlySet<string>): void {
  const { rect, px } = p;
  const belly = f.has('ascites') || f.has('distended-abdomen'); // fluid or gas-filled bowel: same round, swollen belly
  rect(33, 34, 26, 2, GOWN); // shoulders
  rect(31, 36, 30, 27, GOWN);
  if (belly) {
    rect(29, 47, 34, 15, GOWN); // swollen belly pushes the gown out
    rect(30, 45, 32, 2, GOWN);
    rect(31, 49, 4, 6, GOWN_DOT); // light on the curve
    rect(30, 61, 32, 2, GOWN_DARK); // shadow under the belly
    rect(45, 53, 2, 1, GOWN_DARK); // umbilicus pushing through
  }
  rect(31, 62, 30, 1, GOWN_DARK);
  if (f.has('gravid-abdomen')) paintGravidBelly(p);
  paintTorsoBulges(p, f);
  for (let y = 40; y < 60; y += 5) for (let x = 34 + ((y / 5) % 2) * 2; x < 59; x += 5) px(x, y, GOWN_DOT);
  // neckline
  rect(42, 34, 8, 2, t.skinShade);
  rect(43, 36, 6, 1, t.skinShade);
  rect(44, 37, 4, 1, t.skinShade);
  rect(41, 34, 1, 3, GOWN_DARK);
  rect(50, 34, 1, 3, GOWN_DARK);
  paintTorsoFindings(p, t, f);
}

/** Gown sleeves, then bare forearms reaching down to the mattress (a limp arm sags and hangs lower). */
function paintArms({ rect }: Painter, t: Tones, f: ReadonlySet<string>): void {
  for (const x of [27, 60]) {
    const limp = limpArm(f, x);
    const drop = limp ? 1 : 0;
    const len = limp ? 16 : 13;
    rect(x, 35 + drop, 5, 10, GOWN);
    rect(x, 44 + drop, 5, 1, GOWN_DARK);
    rect(x, 45 + drop, 5, len, t.skin);
    rect(x === 27 ? x : x + 4, 45 + drop, 1, len, t.skinShade);
  }
  rect(31, 36, 1, 22, GOWN_DARK); // arm / body edges
  rect(60, 36, 1, 22, GOWN_DARK);
}

/** The plain neck. */
function paintNeck({ rect }: Painter, t: Tones): void {
  rect(42, 28, 8, 7, t.skinShade);
  rect(43, 28, 6, 4, t.skin);
}

/** gravid-abdomen: a large, round, low pregnant belly under the gown (bigger and lower than ascites). */
function paintGravidBelly({ px }: Painter): void {
  // an oval dome: light on the upper left, shade on the right, a dark rim along the bottom over the lap
  const cx = 46;
  const cy = 53;
  const rx = 16.5;
  const ry = 12.5;
  const side = blend(GOWN, GOWN_DARK, 0.6);
  for (let y = 41; y <= 66; y++) {
    for (let x = 29; x <= 63; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const d = dx * dx + dy * dy;
      if (d > 1) continue;
      let c = GOWN;
      if (dy > 0.25 && d > 0.72) c = GOWN_DARK;
      else if (dx > 0.62) c = side;
      else if ((x - 38) ** 2 / 9 + (y - 48) ** 2 / 12 < 1) c = GOWN_DOT;
      px(x, y, c);
    }
  }
  px(46, 57, GOWN_DARK); // umbilicus pushing through
  px(47, 57, GOWN_DARK);
}
