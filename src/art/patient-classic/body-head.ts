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
// This is the game's original case-screen picture. The look options added later (more hair styles, head
// coverings, glasses, facial hair, freckles, eye colour) are drawn here in the same simple style.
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

/** Head coverings that hide the hair. */
export function hairCovered(a: Appearance): boolean {
  return ['hijab', 'turban', 'scrub-cap'].includes(a.headwear.style);
}

/** Hair (or a hijab) that hangs behind the head and shoulders (drawn first, before the torso). */
export function paintBackHair({ rect, px }: Painter, a: Appearance, { hair, hairDark, hairLight }: HairTones): void {
  if (a.headwear.style === 'hijab') {
    const c = a.headwear.color;
    rect(36, 7, 20, 3, c);
    rect(34, 10, 24, 30, c);
    rect(33, 30, 26, 10, c);
    rect(34, 39, 24, 2, shade(c, -0.25));
    return;
  }
  if (hairCovered(a)) return;
  const style = a.hair.style;
  if (style === 'long') {
    rect(35, 13, 22, 28, hair);
    rect(36, 40, 20, 2, hairDark);
  }
  if (style === 'wavy') {
    rect(35, 13, 22, 20, hair);
    for (let x = 35; x < 57; x += 4) rect(x, 33, 2, 1, hair); // wavy ends
    rect(36, 32, 20, 1, hairDark);
  }
  if (style === 'braids' || style === 'locs') {
    rect(36, 13, 20, 24, hair);
    for (let x = 37; x < 56; x += style === 'locs' ? 3 : 2) rect(x, 15, 1, 22, hairDark);
  }
  if (style === 'ponytail') {
    rect(54, 12, 4, 15, hair); // the tail hangs behind the head, showing on one side
    rect(54, 13, 4, 1, hairDark); // hair tie
    rect(55, 16, 1, 9, hairLight);
  }
  if (style === 'afro') {
    rect(37, 3, 18, 2, hair);
    rect(35, 5, 22, 2, hair);
    rect(34, 7, 24, 17, hair);
    rect(36, 24, 20, 2, hair);
    for (const [x, y] of [[36, 9], [40, 5], [52, 6], [56, 14], [35, 19], [55, 21], [47, 4]]) px(x, y, hairDark);
  }
  if (style === 'curly') {
    rect(36, 8, 20, 16, hair);
    for (const [x, y] of [[37, 12], [54, 15], [36, 19], [55, 21]]) px(x, y, hairDark);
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
    // round, full face from long-term steroids: wide round cheeks that hide the ears, a full jaw and
    // a double chin, and ruddy (plethoric) cheeks
    head.rect(37, 15, 18, 3, t.skin);
    head.rect(35, 18, 22, 8, t.skin);
    head.rect(36, 26, 20, 1, t.skin);
    head.rect(37, 27, 18, 1, t.skin);
    head.rect(38, 28, 16, 1, t.skin);
    head.rect(39, 29, 14, 1, t.skin);
    head.rect(41, 30, 10, 1, t.skin);
    head.rect(55, 16, 2, 10, t.skinShade); // shade on the far side
    head.rect(54, 26, 2, 2, t.skinShade);
    head.rect(52, 28, 2, 2, t.skinShade);
    head.rect(42, 30, 8, 1, t.skinShade); // under the chin
    head.rect(42, 28, 8, 1, t.skinShade); // the double-chin crease
    head.rect(35, 18, 1, 1, t.skinShade);
    head.rect(56, 18, 1, 1, t.skinShade);
    const ruddy = blend(t.skin, '#d65a50', 0.4);
    head.rect(37, 21, 4, 3, ruddy);
    head.rect(51, 21, 4, 3, ruddy);
    head.rect(40, 13, 4, 2, t.skinLight); // forehead highlight
  }
}

/** Hair on top of the head in each style, then any head covering. */
export function paintHair(head: Painter, a: Appearance, tones: HairTones, t: Tones): void {
  if (!hairCovered(a)) paintFrontHair(head, a.hair.style, tones, t);
  paintHeadwear(head, a);
}

function paintFrontHair(head: Painter, style: string, { hair, hairDark, hairLight }: HairTones, t: Tones): void {
  if (style === 'bald') {
    head.rect(41, 12, 3, 1, t.skinLight); // shine on the scalp
    return;
  }
  if (style === 'afro' || style === 'curly') {
    // a thick, rounded hairline with curls in it (the rest is behind the head: paintBackHair)
    head.rect(39, 8, 14, 2, hair);
    head.rect(38, 10, 16, 4, hair);
    head.rect(37, 12, 2, 7, hair);
    head.rect(53, 12, 2, 7, hair);
    for (const x of [39, 42, 45, 48, 51]) head.px(x, 14, hair); // curly fringe
    for (const [x, y] of [[40, 10], [44, 9], [49, 11], [38, 15], [53, 13], [46, 12]]) head.px(x, y, hairDark);
    head.rect(42, 8, 3, 1, hairLight);
    return;
  }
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
    if (style === 'wavy') {
      // like long hair, but shorter and waving
      head.rect(36, 12, 3, 19, hair);
      head.rect(53, 12, 3, 19, hair);
      for (let y = 15; y < 30; y += 4) {
        head.px(36, y, hairLight);
        head.px(37, y + 1, hairLight);
        head.px(54, y, hairLight);
        head.px(55, y + 1, hairLight);
      }
      head.rect(35, 29, 2, 2, hair);
      head.rect(55, 29, 2, 2, hair);
    }
    if (style === 'bob') {
      head.rect(36, 12, 3, 14, hair); // chin-length sides
      head.rect(53, 12, 3, 14, hair);
      head.rect(39, 14, 14, 1, hair); // straight fringe
      head.rect(36, 25, 3, 1, hairDark);
      head.rect(53, 25, 3, 1, hairDark);
    }
    if (style === 'pixie') {
      head.rect(39, 14, 8, 1, hair); // fringe swept to one side
      head.rect(39, 15, 4, 1, hair);
      head.rect(37, 16, 2, 2, t.skin); // short at the sides
      head.rect(53, 16, 2, 2, t.skinShade);
    }
    if (style === 'side-part') {
      head.rect(44, 14, 4, 1, t.skin); // fringe swept off the forehead
      head.rect(41, 9, 1, 3, hairDark); // the parting
      head.rect(42, 10, 9, 2, hairLight);
    }
    if (style === 'ponytail' || style === 'bun') head.rect(39, 14, 14, 1, hair); // combed back: no gap in the fringe
    if (style === 'braids' || style === 'locs') {
      for (const x of [41, 44, 47, 50]) head.rect(x, 9, 1, 4, hairDark); // rows parted front to back
      const w = style === 'locs' ? 3 : 2;
      for (const x of [36 - (w - 2), 54]) {
        head.rect(x, 12, w, 26, hair); // plaits falling over the shoulders, in front
        for (let y = 14; y < 38; y += 2) head.px(x + (y % 4 === 0 ? 0 : w - 1), y, hairDark);
      }
    }
  }
}

/** Head coverings: hijab (round the face, under the chin and over the shoulders), turban, scrub cap, headband. */
function paintHeadwear(head: Painter, a: Appearance): void {
  const { style, color: c } = a.headwear;
  if (style === 'none') return;
  const dark = shade(c, -0.25);
  const light = shade(c, 0.2);
  const { rect, px } = head;
  if (style === 'headband') {
    rect(38, 12, 16, 2, c);
    rect(38, 12, 16, 1, light);
    return;
  }
  if (style === 'scrub-cap') {
    rect(40, 8, 12, 2, c);
    rect(38, 10, 16, 4, c);
    rect(38, 13, 16, 1, dark); // the band
    for (const [x, y] of [[42, 9], [47, 11], [51, 10], [40, 11]]) px(x, y, light); // print
    return;
  }
  if (style === 'turban') {
    rect(40, 4, 12, 2, c);
    rect(38, 6, 16, 8, c);
    rect(37, 8, 1, 5, c);
    rect(54, 8, 1, 5, c);
    for (let i = 0; i < 5; i++) {
      px(39 + i, 12 - i, dark); // wrapped folds crossing at the front
      px(52 - i, 12 - i, light);
    }
    rect(42, 5, 4, 1, light);
    return;
  }
  // hijab: frames the face, wraps under the chin and drapes over the neck and shoulders
  rect(40, 8, 12, 2, c);
  rect(38, 10, 16, 3, c);
  rect(36, 12, 3, 17, c);
  rect(53, 12, 3, 17, c);
  rect(37, 28, 18, 3, c);
  rect(36, 31, 20, 6, c);
  rect(38, 37, 16, 2, c);
  rect(36, 14, 1, 14, dark);
  rect(55, 14, 1, 14, dark);
  rect(45, 31, 2, 7, dark); // the fold at the front
  rect(42, 9, 5, 1, light);
}

/** Glasses over the eyes (round: rims without corners; square: full boxes), with arms to the ears. */
function paintGlasses({ rect, px }: Painter, glasses: string): void {
  if (glasses === 'none') return;
  const frame = '#3a4050';
  for (const x of [40, 47]) {
    rect(x + 1, 17, 3, 1, frame);
    rect(x + 1, 20, 3, 1, frame);
    rect(x, 18, 1, 2, frame);
    rect(x + 4, 18, 1, 2, frame);
    if (glasses === 'square') {
      px(x, 17, frame);
      px(x + 4, 17, frame);
      px(x, 20, frame);
      px(x + 4, 20, frame);
    }
  }
  rect(45, 18, 2, 1, frame); // bridge
  rect(38, 18, 2, 1, frame); // arms to the ears
  rect(52, 18, 2, 1, frame);
}

/** Facial hair in the hair colour (grey-brown for bald patients). */
function paintFacialHair({ rect, px }: Painter, a: Appearance, t: Tones): void {
  const fh = a.facialHair;
  if (fh === 'none') return;
  const c = a.hair.style === 'bald' ? '#5a4a3c' : a.hair.color;
  if (fh === 'stubble') {
    const dot = blend(t.skin, c, 0.45);
    for (let y = 22; y <= 28; y++) {
      for (let x = 39; x <= 52; x++) {
        if ((x + y) % 2 || (y >= 24 && y <= 26 && x >= 43 && x <= 48) || (y === 22 && x > 41 && x < 50)) continue;
        if (y === 28 && (x < 40 || x > 51)) continue;
        px(x, y, dot);
      }
    }
    return;
  }
  rect(43, 23, 6, 1, c); // mustache
  if (fh === 'goatee') rect(44, 27, 4, 2, c);
  if (fh === 'beard') {
    rect(38, 20, 2, 7, c);
    rect(52, 20, 2, 7, c);
    rect(39, 26, 4, 2, c);
    rect(49, 26, 4, 2, c);
    rect(40, 27, 12, 1, c);
    rect(41, 28, 10, 1, c);
    rect(43, 27, 6, 1, c);
  }
}

/** The face: findings first get a chance to change each part (see findings/face.ts), then the plain mood face. */
export function paintFace(p: Painter, t: Tones, look: BodyLook, brow: string, a: Appearance): void {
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
    px(42, 19, shade(a.eyes, -0.35)); // the eye colour, in the lower half of the pupil
    px(49, 19, shade(a.eyes, -0.35));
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

  if (a.freckles) for (const [x, y] of [[40, 21], [42, 22], [50, 21], [49, 22], [41, 23], [51, 23]]) p.px(x, y, t.skinShade);
  paintFacialHair(p, a, t);
  paintGlasses(p, a.glasses);
}
