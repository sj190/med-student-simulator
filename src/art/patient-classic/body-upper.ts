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
//   BACK HAIR (body-head) > TORSO > paintTorsoBulges > GOWN DOTS, NECKLINE > ARMS >
//   BELLY (ascites, distended-abdomen, gravid-abdomen) > paintTorsoFindings > paintArmFindings >
//   (with a swollen belly, paintArmFindings comes before BELLY) >
//   paintChestOverArms > NECK > paintNeckFindings > HEAD (body-head) >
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
  // a swollen belly bulges in front of the arms, so then the arm findings go under it
  const belly = f.has('gravid-abdomen') || f.has('ascites') || f.has('distended-abdomen');
  if (belly) paintArmFindings(p, t, f);
  paintBelly(p, f);
  paintTorsoFindings(p, t, f); // after the belly, so belly findings sit on it
  if (!belly) paintArmFindings(p, t, f);
  paintChestOverArms(p, f);
  paintNeck(p, t);
  paintNeckFindings(p, t, f);
  paintHead(head, t, f);
  paintFace(face, t, look, hair.hairDark, a);
  paintHeadAfterFace(face, f);
  paintNeckOverFace(p, t, f);
  paintHair(head, a, hair, t);
  // under a hijab, turban or scrub cap the hair can't be seen, so findings drawn on the hair are skipped
  const onHair = ['frontal-balding', 'unkempt', 'facial-soot', 'scalp-psoriasis'];
  paintHeadAfterHair(head, t, hairCovered(a) ? new Set([...f].filter((id) => !onHair.includes(id))) : f, style, hair);
  paintTubesAndMasks(face, p, f);
}

/** Torso in the gown (with the belly shapes), gown dots and neckline, and the torso finding hooks. */
function paintTorso(p: Painter, t: Tones, f: ReadonlySet<string>): void {
  const { rect, px } = p;
  rect(33, 34, 26, 2, GOWN); // shoulders
  rect(31, 36, 30, 27, GOWN);
  rect(31, 62, 30, 1, GOWN_DARK);
  paintTorsoBulges(p, f);
  for (let y = 40; y < 60; y += 5) for (let x = 34 + ((y / 5) % 2) * 2; x < 59; x += 5) px(x, y, GOWN_DOT);
  // neckline
  rect(42, 34, 8, 2, t.skinShade);
  rect(43, 36, 6, 1, t.skinShade);
  rect(44, 37, 4, 1, t.skinShade);
  rect(41, 34, 1, 3, GOWN_DARK);
  rect(50, 34, 1, 3, GOWN_DARK);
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

/**
 * The swollen bellies, drawn over the inner edge of the forearms so the bulge reads from the front:
 * ascites / distended-abdomen (fluid or gas: a wide, round belly that bulges out at the flanks) and
 * gravid-abdomen (a bigger, taller dome that sits low over the lap). Gown colours with a dark rim, light on
 * the upper left, shade on the far side and the navel pushed out.
 */
function paintBelly(p: Painter, f: ReadonlySet<string>): void {
  if (f.has('gravid-abdomen')) paintDome(p, 46, 54, 16, 12.5);
  else if (f.has('ascites') || f.has('distended-abdomen')) paintDome(p, 46, 53, 16.5, 9.5);
}

function paintDome({ px, rect }: Painter, cx: number, cy: number, rx: number, ry: number): void {
  const side = blend(GOWN, GOWN_DARK, 0.55);
  const inside = (x: number, y: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      if (!inside(x, y)) continue;
      const rim = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      let c = GOWN;
      if (rim || (dy > 0.55 && !inside(x, y + 2))) c = GOWN_DARK; // outline, thicker underneath
      else if (dx > 0.55) c = side;
      else if ((dx + 0.42) ** 2 + (dy + 0.42) ** 2 < 0.07) c = GOWN_DOT; // light on the upper left
      else if ((x + y * 2) % 5 === 0 && y % 5 === 0) c = GOWN_DOT; // gown dots
      px(x, y, c);
    }
  }
  rect(cx - 1, Math.round(cy + ry * 0.25), 2, 1, GOWN_DARK); // navel pushed out
}
