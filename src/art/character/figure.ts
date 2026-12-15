import type { Appearance, OutfitStyle } from '../../content';
import { blend, Canvas, fillPart, lightness, Mask, ramp, shade, type Ramp } from './paint';
import { CHAR_H, CHAR_W, HEAD, type View } from './frame';
import { browColor, drawHairBack, drawHairFront, drawHeadwear, hairRamp } from './hair';

// The body, face and clothes of a 32 x 48 character frame, and the order everything is drawn in.
//
// Back to front:  back hair -> legs and shoes -> neck -> top -> white coat -> arms -> stethoscope and
// badge -> head and face -> facial hair -> glasses -> front hair -> head covering.
// (Seen from the side, the arm is drawn last so it swings in front of hair falling down the back.)
//
// The upper body is drawn on its own layer and moved down 1px on the walking frames (a small bob).
// Facing the camera, the frame is symmetric: column x mirrors column MIRROR(x) = 31 - x.

export type Step = 0 | 1 | 2;

const mask = () => new Mask(CHAR_W, CHAR_H);
const MIRROR = (x: number) => CHAR_W - 1 - x;
const COAT = '#f2f4f7';
const TUBING = '#3a404c';
const METAL = '#c9d2dc';
const FRAME_DARK = '#2a2833';
const PEN = '#3f6fb0';

interface OutfitInfo {
  sleeves: 'short' | 'long';
  neck: 'crew' | 'v' | 'collar' | 'scoop';
  /** legs show below a skirt instead of trousers */
  skirt?: 'dress' | 'skirt';
}
const OUTFITS: Record<OutfitStyle, OutfitInfo> = {
  tee: { sleeves: 'short', neck: 'crew' },
  scrubs: { sleeves: 'short', neck: 'v' },
  'shirt-tie': { sleeves: 'long', neck: 'collar' },
  blouse: { sleeves: 'long', neck: 'scoop' },
  sweater: { sleeves: 'long', neck: 'crew' },
  polo: { sleeves: 'short', neck: 'collar' },
  dress: { sleeves: 'short', neck: 'scoop', skirt: 'dress' },
  skirt: { sleeves: 'short', neck: 'scoop', skirt: 'skirt' },
};

export function skinRamp(skin: string): Ramp {
  return {
    hi: blend(shade(skin, 0.22), '#fff0e0', 0.2),
    light: blend(shade(skin, 0.1), '#fff0e0', 0.12),
    base: skin,
    dark: blend(shade(skin, -0.15), '#8a3a3a', 0.1),
    outline: blend(shade(skin, -0.5), '#3a1a18', 0.35),
  };
}

/** Rows of a symmetric shape, given as half-widths around the centre line (facing-camera views). */
function centred(m: Mask, y: number, halfWidths: number[]): Mask {
  halfWidths.forEach((hw, j) => {
    const x0 = Math.round(16 - hw);
    m.rows(y + j, [[x0, MIRROR(x0)]]);
  });
  return m;
}

/** Sets a pixel and its mirror image. */
function pair(c: Canvas, x: number, y: number, hex: string, alpha = 1): void {
  c.set(x, y, hex, alpha);
  c.set(MIRROR(x), y, hex, alpha);
}

// ---------------------------------------------------------------------------------------------
// Legs and shoes
// ---------------------------------------------------------------------------------------------
function shoeFront(x0: number, top: number): Mask {
  return mask().rows(top, [
    [x0 + 1, x0 + 5],
    [x0, x0 + 6],
    [x0, x0 + 6],
  ]);
}

/** A shoe seen from the side, toe pointing left; (ax, top) = ankle column, top row. */
function shoeSide(ax: number, top: number): Mask {
  return mask().rows(top, [
    [ax - 1, ax + 1],
    [ax - 3, ax + 2],
    [ax - 3, ax + 2],
  ]);
}

function drawLower(c: Canvas, a: Appearance, view: View, step: Step): void {
  const info = OUTFITS[a.outfit];
  const bare = !!info.skirt;
  const legR = bare ? skinRamp(shade(a.skin, -0.04)) : ramp(a.pants);
  const farLegR = bare ? skinRamp(shade(a.skin, -0.16)) : ramp(shade(a.pants, -0.16));
  const shoeR = ramp(a.shoes);
  const farShoeR = ramp(shade(a.shoes, -0.15));

  if (view === 'side') {
    if (step === 0) {
      fillPart(c, bare ? mask().rect(14, 35, 4, 10) : mask().rect(13, 35, 5, 10), legR);
      fillPart(c, shoeSide(15, 44), shoeR);
    } else {
      // far leg back, near leg forward (the two walking frames swap which leg is which shade)
      const [farR, nearR] = step === 1 ? [farLegR, legR] : [legR, farLegR];
      const w = bare ? 3 : 4;
      fillPart(c, mask().line(16, 36, 19, 42, w), farR);
      fillPart(c, shoeSide(20, 43), step === 1 ? farShoeR : shoeR);
      fillPart(c, mask().line(15, 36, 11, 42, w), nearR);
      fillPart(c, shoeSide(11, 44), step === 1 ? shoeR : farShoeR);
    }
    if (!bare) fillPart(c, mask().rect(12, 33, 8, 5), ramp(a.pants), { open: { bottom: true } });
    return;
  }

  const liftL = step === 1 ? 2 : 0;
  const liftR = step === 2 ? 2 : 0;
  const [lx, rx, lw] = bare ? [11, 17, 4] : [10, 16, 6];
  fillPart(c, mask().rect(lx, 35, lw, 9 - liftL), legR);
  fillPart(c, mask().rect(rx, 35, lw, 9 - liftR), legR);
  fillPart(c, shoeFront(9, 44 - liftL), shoeR);
  fillPart(c, shoeFront(16, 44 - liftR), shoeR);
  if (view === 'down') {
    // toe shine
    c.set(11, 45 - liftL, shoeR.hi);
    c.set(18, 45 - liftR, shoeR.hi);
  }
  if (!bare) fillPart(c, mask().rect(10, 33, 12, 5), ramp(a.pants), { open: { bottom: true } });
}

// ---------------------------------------------------------------------------------------------
// Torso and outfits
// ---------------------------------------------------------------------------------------------
function torsoMask(view: View, info: OutfitInfo): Mask {
  const m = mask();
  if (view === 'side') {
    m.rows(23, [[13, 18]]).rect(12, 24, 8, 11);
  } else {
    centred(m, 23, [5, 6]);
    m.rect(10, 25, 12, 10);
  }
  if (info.skirt) {
    // skirt / dress: flares out from the waist
    for (let y = 33; y <= 41; y++) {
      const k = Math.min(2, Math.floor((y - 33) / 3));
      if (view === 'side') m.rows(y, [[11 - k, 20 + k]]);
      else m.rows(y, [[10 - k, 21 + k]]);
    }
  }
  return m;
}

function necklineMask(neck: OutfitInfo['neck']): Mask {
  const m = mask();
  if (neck === 'crew') m.rows(23, [[14, 17]]);
  if (neck === 'collar') m.rows(23, [[14, 17]]);
  if (neck === 'scoop') m.rows(23, [[13, 18], [14, 17]]);
  if (neck === 'v') centred(m, 23, [3, 2, 1]);
  return m;
}

function tieColor(shirt: string): string {
  return lightness(shirt) > 0.35 ? blend(shade(shirt, -0.55), '#5a1f2e', 0.4) : '#a8424f';
}

function drawTorso(c: Canvas, a: Appearance, view: View): void {
  const info = OUTFITS[a.outfit];
  const r = ramp(a.shirt);
  const body = torsoMask(view, info);
  if (view === 'down') body.minus(necklineMask(info.neck));
  if (view === 'side' && info.neck !== 'collar') body.minus(mask().rect(13, 23, 2, info.neck === 'v' ? 3 : 1));

  if (a.outfit === 'skirt') {
    // a top tucked into a skirt in the trouser colour
    const top = body.clone().clipRows(0, 33);
    const skirt = body.clone().clipRows(34, CHAR_H);
    fillPart(c, skirt, ramp(a.pants), { shadow: 2 });
    fillPart(c, top, r);
    const band = shade(a.pants, -0.3);
    for (let x = 0; x < CHAR_W; x++) if (top.has(x, 33)) c.set(x, 33, band);
    for (const x of view === 'side' ? [14, 17] : [12, 19]) for (let y = 36; y <= 40; y++) c.tint(x, y, ramp(a.pants).dark, 1);
  } else {
    fillPart(c, body, r, { shadow: 2 });
  }

  if (view === 'up') {
    if (info.neck === 'collar') c.rect(12, 23, 8, 1, r.light);
    if (a.outfit === 'sweater') for (let x = 11; x <= 20; x += 2) c.tint(x, 34, r.dark, 1);
    if (a.outfit === 'dress') for (let x = 10; x <= 21; x++) c.tint(x, 33, r.dark, 1);
    return;
  }

  if (view === 'side') {
    if (a.outfit === 'shirt-tie') c.rect(12, 25, 1, 7, tieColor(a.shirt));
    if (a.outfit === 'sweater') for (let x = 13; x <= 19; x += 2) c.tint(x, 34, r.dark, 1);
    if (info.neck === 'collar') c.rect(13, 23, 3, 1, r.hi);
    if (a.outfit === 'dress') for (let x = 12; x <= 19; x++) c.tint(x, 33, r.dark, 1);
    return;
  }

  // facing the camera: the details that make each outfit
  switch (a.outfit) {
    case 'scrubs':
      fillPart(c, mask().rect(18, 28, 3, 3), r, { outline: 'soft', shading: false }); // chest pocket
      c.set(19, 27, PEN);
      break;
    case 'shirt-tie': {
      const tie = tieColor(a.shirt);
      const tr = ramp(tie);
      c.rect(15, 24, 2, 1, tr.light); // knot
      for (let y = 25; y <= 31; y++) {
        c.set(15, y, tr.base);
        c.set(16, y, tr.dark);
      }
      c.set(15, 32, tr.dark);
      c.set(16, 32, tr.outline);
      // collar points
      for (const [x, y] of [[12, 23], [13, 23], [13, 24]] as const) pair(c, x, y, r.hi);
      pair(c, 12, 24, r.outline);
      break;
    }
    case 'blouse':
      for (const y of [27, 30]) c.set(16, y, r.hi);
      for (let x = 13; x <= 18; x++) c.tint(x, 25, r.dark, 1);
      break;
    case 'sweater':
      for (let x = 10; x <= 21; x += 2) for (let y = 33; y <= 34; y++) c.tint(x, y, r.dark, 1);
      pair(c, 13, 23, '#eef0f2');
      pair(c, 14, 24, '#eef0f2');
      break;
    case 'polo':
      for (const x of [12, 13]) {
        pair(c, x, 23, r.light);
        pair(c, x, 24, r.dark);
      }
      c.rect(15, 24, 2, 3, r.dark);
      c.set(15, 25, r.hi);
      break;
    case 'dress':
      for (let x = 10; x <= 21; x++) c.tint(x, 33, r.dark, 1);
      for (const x of [12, 19]) for (let y = 36; y <= 40; y++) c.tint(x, y, r.dark, 1);
      break;
    default:
      break;
  }
}

// ---------------------------------------------------------------------------------------------
// White coat
// ---------------------------------------------------------------------------------------------
function drawCoat(c: Canvas, a: Appearance, view: View): void {
  if (a.coat === 'none') return;
  const hem = a.coat === 'long' ? 42 : 38;
  const r = ramp(COAT);
  const m = mask();
  if (view === 'side') {
    m.rows(23, [[12, 19]]);
    for (let y = 24; y <= hem; y++) {
      const k = y > hem - 3 ? 1 : 0;
      m.rows(y, [[11 - k, 20 + k]]);
    }
    fillPart(c, m, r, { shadow: 2 });
    for (let y = 25; y <= hem - 1; y++) c.set(13, y, r.dark); // front edge
    c.rect(13, 23, 2, 1, r.hi); // collar
    return;
  }
  centred(m, 23, [6, 7]);
  for (let y = 25; y <= hem; y++) {
    const k = y > hem - 3 ? 1 : 0;
    m.rows(y, [[9 - k, MIRROR(9 - k)]]);
  }
  if (view === 'down') m.minus(centred(mask(), 23, [3, 3, 2, 2]).rect(14, 27, 4, hem - 26));
  fillPart(c, m, r, { shadow: 2 });
  if (view === 'up') {
    for (let y = 30; y <= hem - 1; y++) c.set(15, y, r.dark); // back seam
    c.rect(11, 23, 10, 1, r.hi); // collar
    return;
  }
  // lapels
  for (const [x, y] of [[12, 24], [13, 25], [13, 26]] as const) pair(c, x, y, r.dark);
  // breast pocket with a pen, and two lower pockets
  c.rect(18, 28, 3, 1, r.dark);
  c.set(19, 27, PEN);
  c.set(19, 26, '#2a3a5a');
  c.rect(10, hem - 5, 3, 1, r.dark);
  c.rect(19, hem - 5, 3, 1, r.dark);
}

// ---------------------------------------------------------------------------------------------
// Arms
// ---------------------------------------------------------------------------------------------
function drawArms(c: Canvas, a: Appearance, view: View, step: Step): void {
  const info = OUTFITS[a.outfit];
  const coat = a.coat !== 'none';
  const sleeveR = ramp(coat ? COAT : a.shirt);
  const long = coat || info.sleeves === 'long';
  const skin = skinRamp(a.skin);

  if (view === 'side') {
    const swing = step === 1 ? -3 : step === 2 ? 3 : 0;
    const arm = mask().line(16, 26, 16 + swing * 0.8, 31, 4).ellipse(16.5, 26, 2, 2);
    const sleeve = long ? arm.clone() : arm.clone().clipRows(0, 28);
    const fore = arm.clone().minus(sleeve);
    if (!fore.empty) fillPart(c, fore, skin);
    fillPart(c, sleeve, sleeveR);
    fillPart(c, mask().ellipse(16.5 + swing, 33.5, 1.8, 1.8), skin);
    return;
  }
  // facing the camera or away: arms hang at the sides and swing a little forward and back
  const swings: [number, number] = step === 1 ? [1, -1] : step === 2 ? [-1, 1] : [0, 0];
  swings.forEach((ds, i) => {
    const flip = (m: Mask) => (i === 0 ? m : mirrorMask(m));
    const arm = flip(mask().rows(24, [[8, 10]]).rect(7, 25, 4, 7 + ds));
    const sleeve = long ? arm.clone() : arm.clone().clipRows(0, 28);
    const fore = arm.clone().minus(sleeve);
    if (!fore.empty) fillPart(c, fore, skin);
    fillPart(c, sleeve, sleeveR);
    if (long) for (let x = 7; x <= 10; x++) c.tint(i === 0 ? x : MIRROR(x), 31 + ds, sleeveR.dark, 1);
    fillPart(c, flip(mask().ellipse(9, 33.5 + ds, 1.8, 1.7)), skin);
  });
}

function mirrorMask(m: Mask): Mask {
  const out = mask();
  m.each((x, y) => out.put(MIRROR(x), y));
  return out;
}

// ---------------------------------------------------------------------------------------------
// Stethoscope and ID badge
// ---------------------------------------------------------------------------------------------
function drawAccessories(c: Canvas, a: Appearance, view: View): void {
  if (a.stethoscope) {
    const tr = ramp(TUBING);
    if (view === 'down') {
      const ring = mask().ellipse(16, 23, 5.4, 3.2).minus(mask().ellipse(16, 22.4, 4, 2.4)).clipRows(23, 26);
      ring.line(11, 25, 12, 30).line(20, 25, 20, 28);
      ring.each((x, y) => c.set(x, y, !ring.has(x, y - 1) ? tr.light : tr.base));
      fillPart(c, mask().ellipse(12.5, 32, 1.5, 1.5), ramp(METAL));
      c.set(20, 29, METAL);
    } else if (view === 'up') {
      const ring = mask().ellipse(16, 23, 5.4, 2.6).minus(mask().ellipse(16, 22.4, 4.2, 1.9)).clipRows(23, 25);
      ring.each((x, y) => c.set(x, y, tr.base));
    } else {
      const tube = mask().line(14, 24, 12, 30).rect(13, 23, 4, 1);
      tube.each((x, y) => c.set(x, y, tr.base));
      fillPart(c, mask().ellipse(12.5, 31.5, 1.5, 1.5), ramp(METAL));
    }
  }
  if (a.badge && view !== 'up') {
    const [x, y] = view === 'side' ? [13, 28] : [11, 28];
    c.rect(x, y, 3, 4, '#f7f9fb');
    c.rect(x, y, 3, 1, '#2f7f7a');
    c.set(x + 1, y + 2, shade(a.skin, -0.05));
    c.set(x + 1, y - 1, METAL);
    c.set(x + 2, y + 3, '#c8ced6');
  }
}

// ---------------------------------------------------------------------------------------------
// Head and face
// ---------------------------------------------------------------------------------------------
function headMask(view: View): Mask {
  const h = HEAD[view];
  const m = mask().ellipse(h.x, h.y, h.rx, h.ry);
  if (view === 'side') m.rect(8, 17, 1, 2); // nose
  return m;
}

function drawNeck(c: Canvas, a: Appearance, view: View): void {
  const neckR = skinRamp(shade(a.skin, -0.1));
  fillPart(c, view === 'side' ? mask().rect(13, 20, 5, 5) : mask().rect(13, 20, 6, 6), neckR, { shading: false });
}

function drawHead(c: Canvas, a: Appearance, view: View): void {
  const skin = skinRamp(a.skin);
  if (view !== 'side') {
    // ears
    fillPart(c, mask().ellipse(9, 17, 1.5, 2), skin);
    fillPart(c, mask().ellipse(23, 17, 1.5, 2), skin);
  }
  fillPart(c, headMask(view), skin, { shadow: 2 });
  if (view === 'side') {
    fillPart(c, mask().ellipse(18, 17, 1.5, 2), skin, { outline: 'soft' });
  }
  if (a.hair.style === 'bald' && a.headwear.style === 'none' && view !== 'side') {
    for (const [x, y] of [[12, 10], [13, 9], [14, 9]] as const) c.set(x, y, skin.hi);
  }
}

function drawFace(c: Canvas, a: Appearance, view: View): void {
  if (view === 'up') return;
  const skin = skinRamp(a.skin);
  const lash = '#1c1622';
  const brow = browColor(a);
  const iris = a.eyes;
  const lip = blend(shade(a.skin, -0.3), '#a0424a', 0.35);
  const blush = '#e0707a';

  if (view === 'side') {
    c.rect(10, 16, 2, 1, lash);
    c.set(10, 17, iris);
    c.set(11, 17, '#ffffff');
    c.rect(10, 14, 3, 1, brow);
    c.set(9, 19, skin.dark); // under the nose
    c.rect(9, 20, 2, 1, lip);
    c.set(12, 19, blush, 0.3);
    if (a.freckles) for (const [x, y] of [[11, 18], [13, 18]] as const) c.set(x, y, shade(a.skin, -0.28));
    return;
  }
  // eyes: lashes on top, iris below with a white corner toward the outside
  for (const [x, outer] of [[12, 12], [18, 19]] as const) {
    c.rect(x, 16, 2, 1, lash);
    c.rect(x, 17, 2, 1, iris);
    c.set(outer, 17, shade(iris, -0.3));
    c.set(outer === 12 ? 11 : 20, 16, lash);
  }
  c.set(13, 17, '#ffffff', 0.55);
  c.set(18, 17, '#ffffff', 0.55);
  c.rect(11, 14, 3, 1, brow);
  c.rect(18, 14, 3, 1, brow);
  // nose: a shadow under the lit side
  c.set(16, 19, skin.dark);
  // mouth
  c.rect(15, 20, 2, 1, lip);
  pair(c, 14, 20, blend(lip, a.skin, 0.45));
  // cheeks
  for (const x of [11, 12]) pair(c, x, 19, blush, 0.25);
  if (a.freckles) for (const [x, y] of [[12, 18], [13, 19], [18, 19], [19, 18]] as const) c.set(x, y, shade(a.skin, -0.3));
}

function drawFacialHair(c: Canvas, a: Appearance, view: View): void {
  if (view === 'up' || a.facialHair === 'none') return;
  const hr = hairRamp(a.hair.color);
  const head = headMask(view);
  const side = view === 'side';
  const mouth = side ? mask().rect(9, 20, 2, 1) : mask().rect(14, 20, 4, 1);
  const lip = blend(shade(a.skin, -0.3), '#a0424a', 0.35);

  if (a.facialHair === 'stubble') {
    const area = head.clone().clipRows(18, 23);
    if (side) area.clipCols(0, 16);
    area.or(side ? mask().rect(15, 14, 1, 4) : mask().rect(9, 14, 1, 4).rect(22, 14, 1, 4)).and(head);
    area.minus(mouth).each((x, y) => {
      if ((x + y) % 2 === 0) c.set(x, y, hr.dark, 0.5);
    });
    return;
  }
  const mustache = side ? mask().rect(9, 19, 3, 1) : mask().rows(19, [[13, 18]]).put(13, 20).put(18, 20);
  const shape = mustache.clone();
  if (a.facialHair === 'goatee') shape.or(side ? mask().rows(21, [[8, 12], [9, 11]]) : centred(mask(), 21, [2, 2, 1]));
  if (a.facialHair === 'beard') {
    const beard = head.clone().clipRows(16, CHAR_H);
    if (side) beard.clipCols(0, 16).minus(mask().ellipse(13, 17, 3, 2.3)).or(mask().rows(22, [[9, 14], [10, 13]]));
    else beard.minus(mask().ellipse(16, 17.2, 4.8, 2.8)).or(centred(mask(), 22, [3.5, 2.5, 1.5]));
    shape.or(beard);
  }
  shape.minus(mouth);
  fillPart(c, shape, hr, { outline: 'soft', shadow: 1 });
  mouth.each((x, y) => c.set(x, y, lip));
}

function drawGlasses(c: Canvas, a: Appearance, view: View): void {
  if (view === 'up' || a.glasses === 'none') return;
  const frame = mask();
  const lens = mask();
  const ring = (x: number, w: number) => {
    frame.rect(x, 15, w, 4).minus(mask().rect(x + 1, 16, w - 2, 2));
    lens.rect(x + 1, 16, w - 2, 2);
    if (a.glasses === 'round') frame.put(x, 15, false).put(x + w - 1, 15, false).put(x, 18, false).put(x + w - 1, 18, false);
  };
  if (view === 'side') {
    ring(9, 4);
    frame.rect(13, 16, 4, 1);
  } else if (a.glasses === 'round') {
    ring(11, 4);
    ring(17, 4);
    frame.rect(15, 16, 2, 1).put(10, 16).put(21, 16);
  } else {
    ring(10, 5);
    ring(17, 5);
    frame.rect(15, 16, 2, 1).put(9, 16).put(22, 16);
  }
  lens.each((x, y) => c.set(x, y, '#dff1ff', 0.2));
  frame.each((x, y) => c.set(x, y, FRAME_DARK));
}

// ---------------------------------------------------------------------------------------------
// One frame
// ---------------------------------------------------------------------------------------------
/** Draws one frame of a character: view = which way they face ('side' = left), step = walk pose. */
export function drawFrame(a: Appearance, view: View, step: Step): Canvas {
  const out = new Canvas(CHAR_W, CHAR_H);
  const upper = new Canvas(CHAR_W, CHAR_H);
  drawHairBack(upper, a, view);
  drawLower(out, a, view, step);
  drawNeck(upper, a, view);
  drawTorso(upper, a, view);
  drawCoat(upper, a, view);
  if (view !== 'side') drawArms(upper, a, view, step);
  drawAccessories(upper, a, view);
  drawHead(upper, a, view);
  drawFace(upper, a, view);
  drawFacialHair(upper, a, view);
  drawGlasses(upper, a, view);
  drawHairFront(upper, a, view);
  drawHeadwear(upper, a, view);
  if (view === 'side') drawArms(upper, a, view, step);
  out.draw(upper, 0, step === 0 ? 0 : 1);
  return out;
}
