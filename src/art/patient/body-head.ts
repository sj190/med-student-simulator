import type { Appearance } from '../../content';
import { blend, Canvas, Mask, ramp, seeded, shade, type Hex, type Ramp } from '../character/paint';
import { BODY_W, OUT, type BodyLook, type HairTones, type Pens, type Tones } from './common';
import { CX, fillPart, line, M, mask, mirrored, pair } from './draw';
import {
  paintEyeFindings,
  paintEyesOverride,
  paintFaceSkin,
  paintMouthFindings,
  paintMouthOverride,
  paintNoseFindings,
} from './findings/face';

// The plain head (upper layer), full size: head shape and ears, the plain face for each mood (neutral:
// open eyes and a slight smile; unwell: worried brows, heavy lids, tired circles, a frown), every hair
// style, headwear (hijab, turban, scrub cap, headband), glasses, facial hair and freckles, from the
// same Appearance as the map sprite (content/characters/*.json, case "appearance").
//
// Findings that change the head's shape or position are drawn here, not as overlays:
//   moon-face (round, full cheeks and jaw); drowsy (head bowed) and head-tilt: moveHead() moves
//   everything above the neck once the whole layer is drawn.
//
// Hook points into findings/face.ts, called from paintFace in this order:
//   paintFaceSkin, paintEyesOverride (instead of the plain eyes), paintEyeFindings,
//   paintNoseFindings, paintMouthOverride (instead of the plain mouth), paintMouthFindings.
// The other head hooks (findings/head.ts, findings/neck.ts) are called by body-upper.ts.

/** Hair colour with its dark and light shades (for findings drawn on the hair). */
export function hairTones(a: Appearance): HairTones {
  const hair = a.hair.color;
  return { hair, hairDark: shade(hair, -0.3), hairLight: shade(hair, 0.18) };
}

/** Head shape: rounded crown, full cheeks, a narrower chin (moon-face: rounder, fuller cheeks and jaw). */
export function headMask(moon = false): Mask {
  const m = mask();
  m.ellipse(91.5, 38, 16, 17).clipRows(0, 38);
  m.rect(76, 38, 32, 10);
  m.rows(48, [[76, 107], [77, 106], [77, 106], [78, 105], [79, 104], [80, 103], [82, 101], [84, 99], [86, 97], [88, 95]]);
  if (moon) m.ellipse(CX, 45, 19, 12);
  return m;
}

/** Everything above the neck moves when the head is bowed (drowsy) or tilted (head-tilt). */
export function moveHead(c: Canvas, f: ReadonlySet<string>): void {
  const bow = f.has('drowsy') ? 2 : 0;
  const tilt = f.has('head-tilt') ? 2 : 0;
  if (!bow && !tilt) return;
  const x0 = 58;
  const x1 = 126;
  const y1 = 57;
  const src = new Uint8ClampedArray(c.data);
  for (let y = 0; y <= y1; y++) for (let x = x0; x <= x1; x++) c.clear(x, y);
  // tilt: toward the viewer's right, sloping down on that side
  for (let y = 0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = (y * BODY_W + x) * 4;
      if (src[i + 3] === 0) continue;
      const tx = x + tilt;
      const ty = y + bow + (tilt ? Math.round((x - CX) * 0.15) : 0);
      if (!c.inside(tx, ty)) continue;
      const j = (ty * BODY_W + tx) * 4;
      c.data.set(src.subarray(i, i + 4), j);
    }
  }
  // fill the strip the head left behind with the untouched pixels from before (neck, hair below)
  for (let y = 0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = (y * BODY_W + x) * 4;
      if (c.data[i + 3] === 0 && src[i + 3] > 0 && y > y1 - bow - 6) c.data.set(src.subarray(i, i + 4), i);
    }
  }
}

/** Head, ears and the light on the forehead. */
export function paintHead(c: Canvas, t: Tones, f: ReadonlySet<string>, a: Appearance): void {
  const skin = ramp(t.skin);
  const moon = f.has('moon-face');
  if (a.headwear.style !== 'hijab') {
    const ear = mask().ellipse(moon ? 73 : 75, 40, 2.6, 5.2);
    fillPart(c, ear, skin, { outline: 'soft' });
    fillPart(c, mirrored(ear), skin, { outline: 'soft' });
    pair(c, moon ? 73 : 75, 39, skin.dark);
    pair(c, moon ? 73 : 75, 41, skin.dark);
  }
  fillPart(c, headMask(moon), skin, { shadow: 2 });
  for (let y = 30; y < 52; y++) c.tint(moon ? 107 : 104, y, skin.dark, 0.5); // the far cheek in shade
  c.rect(80, 26, 8, 2, skin.hi, 0.7); // forehead highlight
  c.rect(79, 28, 3, 1, skin.hi, 0.5);
  if (moon) {
    for (const [x, y] of [[78, 46], [79, 47], [78, 47]]) pair(c, x, y, blend(t.skin, '#d77a6a', 0.35)); // full, ruddy cheeks
  }
}

// ---- face ------------------------------------------------------------------------------------

/** The face: findings first get a chance to change each part (see findings/face.ts), then the plain mood face. */
export function paintFace(pens: Pens, t: Tones, look: BodyLook, a: Appearance): void {
  const c = pens.canvas;
  const p = pens.legacy;
  const f = look.findings;
  const unwell = look.mood === 'unwell';
  const skin = ramp(t.skin);
  const brow = browColor(a, t);
  const legacyBrow = shade(a.hair.color, -0.3);

  paintFaceSkin(p, t, f);

  // cheeks: a touch of warmth
  for (const [x, y] of [[80, 44], [81, 44], [80, 45]]) pair(c, x, y, blend(t.skin, '#d77a6a', 0.25));

  if (!paintEyesOverride(p, t, f, legacyBrow)) paintEyes(c, t, skin, brow, a.eyes, unwell);
  paintEyeFindings(p, t, look, legacyBrow);

  // nose: a shadow down the lit side, the tip and the nostrils
  c.rect(92, 38, 1, 7, skin.dark, 0.55);
  c.rect(90, 45, 4, 1, skin.light);
  c.set(89, 46, skin.dark);
  c.set(94, 46, skin.dark);
  c.rect(90, 47, 4, 1, skin.dark, 0.6);
  paintNoseFindings(p, t, f);

  if (!paintMouthOverride(p, t, f)) paintMouth(c, t, unwell);
  c.rect(90, 54, 4, 1, skin.dark, 0.35); // under the lower lip
  paintMouthFindings(p, t, look, legacyBrow);

  if (a.freckles) {
    for (const [x, y] of [[81, 43], [84, 44], [83, 42], [86, 43], [89, 41]]) pair(c, x, y, skin.dark, 0.8);
  }
  paintFacialHair(c, a);
}

function browColor(a: Appearance, t: Tones): Hex {
  return blend(shade(a.hair.color, -0.15), t.skin, a.hair.style === 'bald' ? 0.55 : 0.15);
}

function paintEyes(c: Canvas, t: Tones, skin: Ramp, brow: Hex, iris: Hex, unwell: boolean): void {
  for (const side of [0, 1] as const) {
    const X = (x: number) => (side === 0 ? x : M(x));
    const span = (a: number, b: number) => Math.min(X(a), X(b));
    if (unwell) {
      // worried brows: inner ends raised
      c.rect(span(82, 84), 33, 3, 1, brow);
      c.rect(span(85, 87), 32, 3, 1, brow);
      c.set(X(87), 31, brow);
    } else {
      c.rect(span(83, 87), 32, 5, 1, brow);
      c.set(X(82), 33, brow);
      c.rect(span(84, 86), 31, 3, 1, brow, 0.6);
    }
    c.rect(span(82, 87), 34, 6, 1, skin.dark, 0.55); // eye socket
    if (unwell) {
      c.rect(span(82, 87), 35, 6, 2, skin.dark, 0.7); // heavy lids
      c.rect(span(83, 86), 37, 4, 2, t.eyeWhite);
      c.rect(span(84, 85), 37, 2, 2, iris);
      c.set(X(84), 37, OUT);
      c.rect(span(82, 87), 37, 6, 1, OUT, 0.55);
      c.rect(span(82, 87), 40, 6, 1, blend(t.skin, skin.dark, 0.6)); // tired circles
      continue;
    }
    // open eye: white, iris with a pupil and a catchlight, lash line on top
    c.rect(span(83, 86), 36, 4, 3, t.eyeWhite);
    c.set(X(82), 37, t.eyeWhite);
    c.set(X(87), 37, blend(t.eyeWhite, skin.dark, 0.4));
    c.rect(span(84, 85), 36, 2, 3, iris);
    c.set(X(85), 37, shade(iris, -0.45));
    c.set(X(84), 37, shade(iris, -0.45));
    c.set(X(84), 36, '#ffffff');
    c.rect(span(82, 87), 35, 6, 1, OUT);
    c.set(X(88), 36, OUT, 0.6);
    c.rect(span(83, 86), 39, 4, 1, skin.dark, 0.5);
  }
}

function paintMouth(c: Canvas, t: Tones, unwell: boolean): void {
  const lipsDark = shade(t.lips, -0.3);
  c.rect(88, 50, 8, 1, lipsDark);
  c.set(87, unwell ? 51 : 49, lipsDark); // corners turned down (unwell) or up
  c.set(96, unwell ? 51 : 49, lipsDark);
  c.rect(89, 51, 6, 1, t.lips);
  if (!unwell) c.rect(90, 52, 4, 1, shade(t.lips, 0.15), 0.6);
}

function paintFacialHair(c: Canvas, a: Appearance): void {
  const fh = a.facialHair;
  if (fh === 'none') return;
  const r = ramp(a.hair.style === 'bald' ? '#5a4a3c' : a.hair.color);
  if (fh === 'stubble') {
    const rnd = seeded(21);
    const m = mask().rows(46, [[86, 97]]).rect(78, 47, 28, 9).minus(mask().rect(87, 49, 10, 4)).and(headMask());
    m.each((x, y) => {
      if (rnd() < 0.35) c.set(x, y, r.dark, 0.55);
    });
    return;
  }
  const m = mask().rows(47, [[87, 96], [86, 97], [86, 87], [96, 97]]); // mustache
  if (fh === 'goatee') m.rect(87, 52, 10, 5).rect(89, 57, 6, 1);
  if (fh === 'beard') {
    m.rect(76, 40, 4, 10).rect(104, 40, 4, 10);
    m.rows(50, [[77, 87], [77, 87], [78, 106], [79, 105], [80, 104], [81, 103], [83, 101], [85, 99], [87, 97], [89, 95]]);
    m.rect(96, 50, 10, 2);
  }
  fillPart(c, m, r, { outline: 'soft' });
  if (fh === 'beard') c.rect(88, 51, 8, 1, shade(r.base, -0.2)); // the mouth line shows through
}

// ---- hair ------------------------------------------------------------------------------------

const covered = (a: Appearance) => ['hijab', 'turban', 'scrub-cap'].includes(a.headwear.style);

/** The scalp-hugging part of the hair: everything above `hairline`, a little outside the head. */
function cap(hairline: number, pad = 1.5): Mask {
  return mask().ellipse(CX, 38, 16 + pad, 17 + pad).clipRows(0, hairline);
}

/** Hair that hangs beside the face from y0 to y1, `w` wide, on both sides. */
function sides(m: Mask, y0: number, y1: number, w: number, x = 74): Mask {
  m.rect(x, y0, w, y1 - y0);
  m.rect(M(x + w - 1), y0, w, y1 - y0);
  return m;
}

function strands(c: Canvas, m: Mask, r: Ramp, seed: number, n = 14): void {
  const rnd = seeded(seed);
  const pts: [number, number][] = [];
  m.each((x, y) => pts.push([x, y]));
  for (let i = 0; i < n && pts.length; i++) {
    const [x, y] = pts[Math.floor(rnd() * pts.length)];
    for (let k = 0; k < 4; k++) if (m.has(x, y + k)) c.set(x, y + k, i % 3 ? r.dark : r.light, 0.8);
  }
}

/** Hair behind the head and shoulders (drawn first, before the torso). */
export function paintBackHair(c: Canvas, a: Appearance): void {
  const s = a.hair.style;
  const r = ramp(a.hair.color);
  if (covered(a)) return;
  if (s === 'long') {
    fillPart(c, mask().ellipse(CX, 36, 21, 20).rect(70, 36, 44, 46).rows(82, [[72, 111]]), r, { shadow: 2 });
  } else if (s === 'wavy') {
    const m = mask().ellipse(CX, 36, 21, 20).rect(71, 36, 42, 30);
    for (let x = 71; x < 113; x += 6) m.ellipse(x + 3, 66, 3.5, 3);
    fillPart(c, m, r, { shadow: 2 });
  } else if (s === 'afro') {
    fillPart(c, mask().ellipse(CX, 34, 27, 26), r, { shadow: 2 });
    strands(c, mask().ellipse(CX, 34, 25, 24), r, 3, 40);
  } else if (s === 'curly') {
    const m = mask();
    for (const [x, y, rr] of [[76, 30, 7], [86, 22, 8], [98, 22, 8], [108, 30, 7], [73, 42, 6], [110, 42, 6], [76, 52, 5], [107, 52, 5]]) m.ellipse(x, y, rr, rr);
    fillPart(c, m, r, { shadow: 2 });
  } else if (s === 'braids' || s === 'locs') {
    const thick = s === 'locs' ? 4 : 3;
    for (let x = 70; x < 114; x += thick + 1) {
      const len = 78 + ((x * 7) % 9);
      fillPart(c, mask().rect(x, 36, thick, len - 36), r, { outline: 'soft' });
      if (s === 'braids') for (let y = 40; y < len; y += 3) c.set(x + 1, y, r.light);
    }
  } else if (s === 'ponytail') {
    fillPart(c, mask().ellipse(109, 52, 5, 14).ellipse(108, 38, 4, 6), r, { shadow: 2 });
  } else if (s === 'bob') {
    fillPart(c, mask().ellipse(CX, 38, 19.5, 19.5).rect(72, 38, 40, 17), r, { shadow: 2 });
  }
}

/** Hair over the head, then headwear and glasses (drawn after the face). */
export function paintHair(c: Canvas, a: Appearance): void {
  paintFrontHair(c, a);
  paintHeadwear(c, a);
  paintGlasses(c, a);
}

function paintFrontHair(c: Canvas, a: Appearance): void {
  const s = a.hair.style;
  if (covered(a) || s === 'bald') {
    if (s === 'bald' && a.headwear.style === 'none') c.rect(82, 23, 6, 2, '#ffffff', 0.25); // shine on the scalp
    return;
  }
  const r = ramp(a.hair.color);
  let m: Mask;
  switch (s) {
    case 'buzz': {
      m = sides(cap(30, 0.5), 30, 36, 2, 76);
      fillPart(c, m, r, { outline: 'soft' });
      const rnd = seeded(5);
      m.each((x, y) => {
        if (rnd() < 0.3) c.set(x, y, r.light, 0.6);
      });
      return;
    }
    case 'short':
    case 'pixie':
    case 'side-part': {
      m = sides(cap(28), 28, 39, 3, 76);
      // fringe: a ragged edge (pixie: swept to one side; side part: parted on the patient's right)
      for (let x = 78; x < 106; x++) {
        const drop = s === 'side-part' ? (x < 86 ? 1 : 3 - Math.floor((x - 86) / 8)) : s === 'pixie' ? Math.max(0, 5 - Math.floor((x - 78) / 5)) : x % 4 === 0 ? 3 : 1;
        m.rect(x, 28, 1, Math.max(0, drop));
      }
      fillPart(c, m, r, { shadow: 2 });
      strands(c, m, r, 11);
      if (s === 'side-part') line(c, [86, 20], [86, 25], r.outline);
      return;
    }
    case 'bun':
    case 'ponytail': {
      m = sides(cap(27, 1), 27, 34, 2, 76);
      fillPart(c, m, r, { shadow: 2 });
      // combed back: lines from the hairline over the crown
      for (const x of [82, 87, 92, 97, 102]) {
        const x1 = Math.round(CX + (x - CX) * 0.5);
        for (let y = 20; y <= 26; y++) {
          const px = Math.round(x1 + ((x - x1) * (y - 20)) / 6);
          if (m.has(px, y)) c.set(px, y, r.dark);
        }
      }
      if (s === 'bun') {
        fillPart(c, mask().ellipse(CX, 12, 8, 6.5), r, { shadow: 2 });
        c.rect(86, 9, 5, 1, r.hi);
        line(c, [85, 14], [97, 12], r.dark);
      }
      return;
    }
    case 'long':
    case 'wavy':
    case 'bob': {
      m = cap(29);
      const bottom = s === 'long' ? 78 : s === 'wavy' ? 64 : 54;
      // centre part with curtains falling past the cheeks
      sides(m, 28, bottom - 3, s === 'bob' ? 6 : 7, 71);
      sides(m, bottom - 3, bottom, s === 'bob' ? 6 : 5, s === 'bob' ? 71 : 72);
      if (s === 'bob') m.rect(76, 28, 32, 3);
      fillPart(c, m, r, { shadow: 2 });
      line(c, [91, 21], [91, 27], r.outline);
      strands(c, m, r, 13, 8);
      if (s === 'wavy') {
        for (let y = 34; y < bottom - 2; y += 6) {
          for (const x of [73, 110]) {
            c.set(x, y, r.light);
            c.set(x + 1, y + 1, r.light);
            c.set(x, y + 3, r.dark);
          }
        }
      }
      return;
    }
    case 'curly':
    case 'afro': {
      m = cap(28, 2);
      for (let x = 76; x < 108; x += 4) m.ellipse(x + 2, 28, 2.5, 2.5);
      sides(m, 28, 40, 3, 75);
      fillPart(c, m, r, { shadow: 2 });
      const rnd = seeded(9);
      m.each((x, y) => {
        if (rnd() < 0.18) c.set(x, y, rnd() < 0.5 ? r.light : r.dark);
      });
      return;
    }
    case 'braids':
    case 'locs': {
      m = cap(27, 1);
      fillPart(c, m, r, { shadow: 2 });
      // rows parted front to back
      for (const x of [80, 86, 92, 98, 104]) {
        const x1 = Math.round(CX + (x - CX) * 0.6);
        for (let y = 20; y <= 27; y++) {
          const px = Math.round(x1 + ((x - x1) * (y - 20)) / 7);
          if (m.has(px, y)) c.set(px, y, r.outline);
        }
      }
      // two plaits (or locs) on each side, framing the face
      const w = s === 'locs' ? 4 : 3;
      for (const x of [71, 71 + w + 1, M(71) - w + 1, M(71 + w + 1) - w + 1]) {
        const len = 74 + ((x * 5) % 7);
        fillPart(c, mask().rect(x, 28, w, len - 28).rows(len, [[x + 1, x + w - 2]]), r, { outline: 'soft' });
        for (let y = 31; y < len; y += 3) c.set(x + 1, y, r.light, 0.9);
      }
      return;
    }
  }
}

// ---- headwear and glasses ----------------------------------------------------------------------

/** The back of a hijab, behind the head and shoulders (drawn before the torso). */
export function paintHeadwearBack(c: Canvas, a: Appearance): void {
  if (a.headwear.style !== 'hijab') return;
  fillPart(c, mask().ellipse(CX, 38, 22, 22).rect(66, 40, 52, 44).rows(84, [[64, 119], [62, 121]]), ramp(a.headwear.color), { shadow: 2 });
}

/** The front of a hijab: cloth around the face and over the neck and upper chest (after the neck). */
export function paintHeadwearFront(c: Canvas, a: Appearance): void {
  if (a.headwear.style !== 'hijab') return;
  const r = ramp(a.headwear.color);
  const m = mask();
  for (let y = 48; y < 90; y++) {
    const half = y < 60 ? 17 : Math.min(26, 17 + Math.floor((y - 60) * 0.9));
    const hem = y >= 80 ? Math.floor((y - 80) * (y - 80) * 0.35) : 0; // rounded lower edge
    if (half - hem > 2) m.rect(Math.round(CX - half + hem), y, (half - hem) * 2, 1);
  }
  m.minus(mask().ellipse(CX, 41, 13.5, 15.5));
  fillPart(c, m, r, { shadow: 2 });
  line(c, [82, 64], [80, 84], r.dark);
  line(c, [101, 64], [103, 84], r.dark);
  line(c, [92, 60], [92, 88], r.dark);
}

function paintHeadwear(c: Canvas, a: Appearance): void {
  const { style, color } = a.headwear;
  const r = ramp(color);
  if (style === 'hijab') {
    // cloth over the crown, leaving the face open
    const m = mask().ellipse(CX, 38, 19, 21).clipRows(0, 56).minus(mask().ellipse(CX, 41, 13.5, 15.5));
    fillPart(c, m, r, { shadow: 2 });
    line(c, [80, 24], [76, 50], r.dark);
    line(c, [103, 24], [107, 50], r.dark);
    c.rect(84, 22, 8, 1, r.hi);
  } else if (style === 'turban') {
    fillPart(c, mask().ellipse(CX, 26, 19, 14).clipRows(0, 33), r, { shadow: 2 });
    // wrapped folds crossing at the front
    for (let i = 0; i < 4; i++) {
      line(c, [74 + i, 30 - i * 4], [92, 18 + i * 3], r.dark);
      line(c, [109 - i, 30 - i * 4], [92, 18 + i * 3], r.light);
    }
    c.rect(84, 14, 6, 1, r.hi);
  } else if (style === 'scrub-cap') {
    fillPart(c, mask().ellipse(CX, 33, 18, 16).clipRows(0, 30), r, { shadow: 2 });
    c.rect(75, 29, 34, 2, r.dark);
    c.rect(76, 28, 32, 1, r.light);
    for (const [x, y] of [[82, 22], [90, 19], [98, 23], [86, 26], [101, 27]]) c.set(x, y, r.hi);
  } else if (style === 'headband') {
    const m = mask().ellipse(CX, 38, 17, 19).clipRows(25, 28).minus(mask().ellipse(CX, 38, 15, 17).clipRows(0, 24));
    fillPart(c, m, r, { outline: 'soft' });
    c.rect(78, 25, 28, 1, r.hi);
  }
}

function paintGlasses(c: Canvas, a: Appearance): void {
  if (a.glasses === 'none') return;
  const frame = '#2b2f3a';
  for (const side of [0, 1] as const) {
    const X = (x: number) => (side === 0 ? x : M(x));
    if (a.glasses === 'round') {
      mask()
        .ellipse(X(85), 37.5, 4.6, 4.2)
        .minus(mask().ellipse(X(85), 37.5, 3.6, 3.2))
        .each((x, y) => c.set(x, y, frame));
    } else {
      const x0 = Math.min(X(80), X(89));
      c.rect(x0, 34, 10, 1, frame);
      c.rect(x0, 41, 10, 1, frame);
      c.rect(x0, 34, 1, 8, frame);
      c.rect(x0 + 9, 34, 1, 8, frame);
    }
    c.set(X(84), 35, '#ffffff', 0.5); // lens glint
    c.set(X(83), 36, '#ffffff', 0.35);
    c.rect(Math.min(X(76), X(79)), 37, 4, 1, frame); // arm to the ear
  }
  c.rect(90, 37, 4, 1, frame); // bridge
}
