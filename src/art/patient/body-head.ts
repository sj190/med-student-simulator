import type { Appearance } from '../../content';
import { blend, movedPainter, shade, OUT, type BodyLook, type HairTones, type Painter, type Tones } from './common';
import {
  paintEyeFindings,
  paintEyesOverride,
  paintFaceSkin,
  paintMouthFindings,
  paintMouthOverride,
  paintNoseFindings,
} from './findings/face';

// The plain head (upper layer): head shape, ears, hair styles, and the plain face for each mood
// (neutral: open eyes and a slight smile; unwell: worried brows, heavy lids, tired circles, a frown).
//
// Findings that change the head's shape or position are drawn here, not as overlays:
//   drowsy (head bowed) and head-tilt (head tilted): headPainters() moves everything on the head,
//   moon-face (round, full cheeks and jaw).
//
// Hook points into findings/face.ts, called from paintFace in this order:
//   paintFaceSkin, paintEyesOverride (instead of the plain eyes), paintEyeFindings,
//   paintNoseFindings, paintMouthOverride (instead of the plain mouth), paintMouthFindings.
// The other head hooks (findings/head.ts, findings/neck.ts) are called by body-upper.ts.
// Drawn with the legacy painter (old 92 x 102 grid).

/** Hair colour with its dark and light shades. */
export function hairTones(a: Appearance): HairTones {
  const hair = a.hair.color;
  return { hair, hairDark: shade(hair, -0.3), hairLight: shade(hair, 0.18) };
}

/** Painters for the head (outline, hair) and the face; plain painters unless drowsy or head-tilt is visible. */
export function headPainters(p: Painter, f: ReadonlySet<string>): { head: Painter; face: Painter } {
  const bow = f.has('drowsy') ? 1 : 0;
  const tilt = f.has('head-tilt') ? 1 : 0;
  if (!bow && !tilt) return { head: p, face: p };
  // tilt: one pixel to the viewer's right, sloping down toward that side
  const head = movedPainter(p, (x, y) => [x + tilt, y + bow + tilt * Math.round((x - 46) * 0.15)]);
  // bowed: the face sits one pixel lower again (more forehead shows); tilted: the face turns back toward the viewer's left
  const face = movedPainter(head, (x, y) => [x - tilt, y + bow]);
  return { head, face };
}

/** Long hair that hangs behind the shoulders (drawn first, before the torso). */
export function paintBackHair({ rect }: Painter, style: string, { hair, hairDark }: HairTones): void {
  if (style === 'long') {
    rect(35, 13, 22, 28, hair);
    rect(36, 40, 20, 2, hairDark);
  }
}

/** Head shape, ears and forehead highlight (moon-face rounds it out). */
export function paintHead(head: Painter, t: Tones, f: ReadonlySet<string>): void {
  head.rect(41, 11, 10, 1, t.skin);
  head.rect(39, 12, 14, 1, t.skin);
  head.rect(38, 13, 16, 14, t.skin);
  head.rect(39, 27, 14, 1, t.skin);
  head.rect(40, 28, 12, 1, t.skin);
  head.rect(52, 14, 2, 13, t.skinShade); // shade on the far side
  head.rect(41, 28, 10, 1, t.skinShade);
  head.rect(37, 18, 1, 4, t.skinShade); // ears
  head.rect(54, 18, 1, 4, t.skinShade);
  head.rect(40, 13, 4, 2, t.skinLight); // forehead highlight
  if (f.has('moon-face')) {
    // round, full face from long-term steroids: cheeks bulge past the ears and the jaw line fills out
    head.rect(36, 20, 2, 6, t.skin);
    head.rect(54, 20, 2, 6, t.skinShade);
    head.rect(37, 26, 2, 1, t.skin);
    head.rect(53, 26, 2, 1, t.skinShade);
    head.rect(39, 28, 14, 1, t.skin);
    head.rect(40, 29, 12, 1, t.skinShade);
    head.rect(36, 19, 1, 1, t.skinShade);
    head.rect(55, 19, 1, 1, t.skinShade);
  }
}

/** Hair on top of the head, in each style. */
export function paintHair(head: Painter, style: string, { hair, hairDark, hairLight }: HairTones): void {
  if (style === 'buzz') {
    head.rect(40, 10, 12, 2, hair);
    head.rect(38, 12, 16, 2, hair);
    head.rect(37, 14, 1, 3, hair);
    head.rect(54, 14, 1, 3, hair);
  } else {
    head.rect(40, 8, 12, 2, hair);
    head.rect(38, 10, 16, 4, hair);
    head.rect(37, 12, 2, 6, hair);
    head.rect(53, 12, 2, 6, hair);
    head.rect(39, 14, 5, 1, hair); // fringe
    head.rect(48, 14, 5, 1, hair);
    head.rect(42, 9, 6, 1, hairLight);
    head.px(38, 13, hairDark);
    if (style === 'bun') {
      head.rect(42, 3, 8, 5, hair);
      head.rect(43, 2, 6, 1, hair);
      head.rect(44, 3, 3, 1, hairLight);
    }
    if (style === 'long') {
      head.rect(36, 12, 3, 26, hair); // falls over the shoulders, in front
      head.rect(53, 12, 3, 26, hair);
      head.rect(36, 36, 3, 2, hairDark);
      head.rect(53, 36, 3, 2, hairDark);
      head.rect(36, 16, 1, 18, hairDark);
      head.rect(55, 16, 1, 18, hairDark);
    }
  }
}

/** The face: findings first get a chance to change each part (see findings/face.ts), then the plain mood face. */
export function paintFace(p: Painter, t: Tones, look: BodyLook, brow: string): void {
  const { rect, px } = p;
  const f = look.findings;
  const unwell = look.mood === 'unwell';

  paintFaceSkin(p, t, f);

  // eyes
  if (paintEyesOverride(p, t, f, brow)) {
    // drawn by a finding
  } else if (unwell) {
    rect(41, 17, 1, 1, brow); // worried brows: inner ends raised
    rect(42, 17, 1, 1, brow);
    rect(43, 16, 1, 1, brow);
    rect(48, 16, 1, 1, brow);
    rect(49, 17, 1, 1, brow);
    rect(50, 17, 1, 1, brow);
    rect(41, 18, 3, 1, t.skinShade); // heavy lids
    rect(48, 18, 3, 1, t.skinShade);
    rect(41, 19, 3, 1, t.eyeWhite);
    rect(48, 19, 3, 1, t.eyeWhite);
    px(42, 19, OUT);
    px(49, 19, OUT);
    rect(41, 20, 3, 1, blend(t.skin, t.skinDark, 0.5)); // tired circles
    rect(48, 20, 3, 1, blend(t.skin, t.skinDark, 0.5));
  } else {
    rect(41, 16, 3, 1, brow);
    rect(48, 16, 3, 1, brow);
    rect(41, 18, 3, 2, t.eyeWhite);
    rect(48, 18, 3, 2, t.eyeWhite);
    rect(42, 18, 1, 2, OUT);
    rect(49, 18, 1, 2, OUT);
    rect(41, 17, 3, 1, t.skinShade);
    rect(48, 17, 3, 1, t.skinShade);
  }
  paintEyeFindings(p, t, look, brow);

  // nose
  rect(45, 20, 1, 3, t.skinShade);
  rect(45, 23, 2, 1, t.skinDark);
  paintNoseFindings(p, t, f);

  // mouth
  if (paintMouthOverride(p, t, f)) {
    // drawn by a finding
  } else if (unwell) {
    rect(44, 25, 4, 1, t.lips); // corners turned down
    px(43, 26, t.lips);
    px(48, 26, t.lips);
  } else {
    rect(44, 25, 4, 1, t.lips);
    px(43, 24, t.lips);
    px(48, 24, t.lips);
  }
  paintMouthFindings(p, t, look, brow);
}
