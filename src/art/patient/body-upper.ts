import type { Appearance } from '../../content';
import { Canvas, ramp, shade } from '../character/paint';
import { limpArm, tones, GOWN, type BodyLook, type Pens, type Tones } from './common';
import { fillPart, line, mask, pair } from './draw';
import { hairTones, moveHead, paintBackHair, paintFace, paintHair, paintHead, paintHeadwearBack, paintHeadwearFront } from './body-head';
import { paintArmFindings } from './findings/arms';
import { paintHeadAfterFace, paintHeadAfterHair, paintTubesAndMasks } from './findings/head';
import { paintNeckFindings, paintNeckOverFace } from './findings/neck';
import { paintChestOverArms, paintTorsoBulges, paintTorsoFindings } from './findings/torso';

// Upper layer (rises and falls with breathing, scaled from the hips): torso in the gown, arms, neck, and
// the head (drawn by body-head.ts). This file sets the drawing order for the whole layer. Full size.
//
// Findings that change the outline of the plain body are drawn here, not as overlays:
//   ascites / distended-abdomen (round, swollen belly), gravid-abdomen (large, low pregnant belly),
//   arm-weakness-left / arm-weakness-right (the limp arm sags and hangs lower), thin-wasted (bony shoulders).
//
// Drawing order and hook points (base parts in CAPITALS):
//   BACK HAIR > TORSO, BELLY > paintTorsoBulges > GOWN PATTERN, NECKLINE > paintTorsoFindings >
//   ARMS > paintArmFindings > paintChestOverArms > NECK (+ hijab drape) > paintNeckFindings > HEAD >
//   FACE (with the findings/face.ts hooks) > paintHeadAfterFace > paintNeckOverFace >
//   HAIR, HEADWEAR, GLASSES > paintHeadAfterHair > paintTubesAndMasks
// drowsy (head bowed) and head-tilt move everything above the neck at the end (moveHead in body-head.ts).

export function paintUpper(pens: Pens, a: Appearance, look: BodyLook): void {
  const p = pens.legacy;
  const c = pens.canvas;
  const f = look.findings;
  const t = tones(a, f);
  const hair = hairTones(a);
  const style = a.hair.style;

  paintBackHair(c, a);
  paintHeadwearBack(c, a);
  paintTorso(pens, t, f);
  paintArms(c, t, f);
  paintArmFindings(p, t, f);
  paintChestOverArms(p, f);
  paintNeck(c, t);
  paintHeadwearFront(c, a);
  paintNeckFindings(p, t, f);
  paintHead(c, t, f, a);
  paintFace(pens, t, look, a);
  paintHeadAfterFace(p, f);
  paintNeckOverFace(p, t, f);
  paintHair(c, a);
  paintHeadAfterHair(p, t, f, style, hair);
  paintTubesAndMasks(p, p, f);
  moveHead(c, f);
}

/** Torso in the gown (with the belly shapes), the gown pattern and neckline, and the torso finding hooks. */
function paintTorso(pens: Pens, t: Tones, f: ReadonlySet<string>): void {
  const c = pens.canvas;
  const p = pens.legacy;
  const g = ramp(GOWN);
  const belly = f.has('ascites') || f.has('distended-abdomen'); // fluid or gas-filled bowel: same round, swollen belly
  const gravid = f.has('gravid-abdomen');
  // shoulders rounded, a little wider at the hips
  const torso = mask().rows(66, [[70, 113], [67, 116], [65, 118], [64, 119], [63, 120]]).rect(62, 71, 60, 55);
  fillPart(c, torso, g, { open: { bottom: true }, shadow: 2 });
  if (belly) paintSwollenBelly(c);
  if (gravid) paintGravidBelly(c);
  paintTorsoBulges(p, f);
  // gown pattern: small dots in offset rows, then a few folds
  for (let y = 80; y < 122; y += 10) {
    for (let x = 68 + ((y / 10) % 2) * 5; x < 118; x += 10) {
      if (!torso.has(x, y) || (gravid && (x - 92) ** 2 / 1089 + (y - 107) ** 2 / 625 < 1)) continue;
      c.set(x, y, '#c6e4df');
      c.set(x + 1, y, '#b9dcd6');
      c.set(x, y + 1, '#b9dcd6');
    }
  }
  if (!belly && !gravid) {
    line(c, [78, 96], [82, 118], g.dark);
    line(c, [105, 96], [102, 118], g.dark);
  }
  c.rect(62, 124, 60, 2, g.dark);
  // neckline: a V of skin, edged by the gown
  const skinV = shade(t.skin, -0.12);
  for (let y = 66; y < 76; y++) {
    const half = Math.max(1, 8 - Math.floor((y - 66) * 0.8));
    c.rect(92 - half, y, half * 2, 1, skinV);
    c.set(91 - half, y, g.outline);
    c.set(92 + half, y, g.outline);
  }
  if (f.has('thin-wasted')) {
    pair(c, 66, 68, g.outline); // bony shoulder tips
    pair(c, 67, 67, g.outline);
  }
  paintTorsoFindings(p, t, f);
}

/** ascites / distended-abdomen: a round, tight belly pushing the gown out between the arms (higher and wider than a pregnancy). */
function paintSwollenBelly(c: Canvas): void {
  const g = ramp(GOWN);
  const dome = mask().ellipse(92, 107, 27, 17).clipRows(0, 124);
  fillPart(c, dome, g, { shadow: 3, open: { bottom: true } });
  c.rect(74, 96, 9, 5, g.hi, 0.5); // light on the upper left of the dome
  c.rect(71, 100, 5, 6, g.hi, 0.35);
  c.rect(90, 109, 4, 2, g.dark); // umbilicus pushed flat
  c.rect(66, 121, 52, 2, g.outline, 0.6); // shadow under the belly
}

/** gravid-abdomen: a large, round, low pregnant belly under the gown (bigger and lower than ascites). */
function paintGravidBelly(c: Canvas): void {
  const g = ramp(GOWN);
  const dome = mask().ellipse(92, 107, 33, 25);
  fillPart(c, dome, g, { shadow: 3 });
  c.rect(78, 92, 10, 8, g.hi, 0.5); // light on the upper left of the dome
  c.rect(76, 96, 6, 6, g.hi, 0.35);
  c.rect(91, 114, 4, 2, g.dark); // umbilicus pushing through
}

/** Gown sleeves, then bare forearms reaching down to the mattress (a limp arm sags and hangs lower). */
function paintArms(c: Canvas, t: Tones, f: ReadonlySet<string>): void {
  const g = ramp(GOWN);
  const skin = ramp(t.skin);
  for (const side of [0, 1] as const) {
    const limp = limpArm(f, side === 0 ? 27 : 60);
    const drop = limp ? 2 : 0;
    const len = limp ? 32 : 26;
    const x0 = side === 0 ? 54 : 120;
    const fore = mask();
    for (let y = 89 + drop; y < 90 + drop + len; y++) {
      const narrow = y > 104 + drop ? 1 : 0; // the wrist is narrower than the forearm
      fore.rect(x0 + 1 + (side === 0 ? narrow : 0), y, 8 - narrow, 1);
    }
    fillPart(c, fore, skin, { outline: 'soft' });
    c.rect(x0 + (side === 0 ? 2 : 3), 92 + drop, 1, len - 8, skin.light);
    const sleeve = mask().rect(x0, 70 + drop, 10, 20).rows(68 + drop, [[x0 + 3, x0 + 9], [x0 + 1, x0 + 9]]);
    fillPart(c, sleeve, g, { shadow: 2 });
    c.rect(x0 + 1, 87 + drop, 8, 1, g.dark); // hem
    c.rect(x0 + 1, 88 + drop, 8, 1, g.light);
  }
  // where the arms meet the body
  c.rect(63, 72, 1, 44, g.outline);
  c.rect(120, 72, 1, 44, g.outline);
}

/** The plain neck, with the shadow under the jaw. */
function paintNeck(c: Canvas, t: Tones): void {
  const skin = ramp(t.skin);
  fillPart(c, mask().rect(84, 52, 16, 16), skin, { outline: 'soft', open: { top: true } });
  c.rect(85, 56, 14, 3, skin.dark, 0.5);
  c.rect(86, 60, 1, 6, skin.light);
}
