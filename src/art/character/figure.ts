import type { Appearance, OutfitStyle } from '../../content';
import { blend, Canvas, fillPart, lightness, Mask, ramp, shade, type Ramp } from './paint';
import { CHAR_H, CHAR_W, HEAD, type View } from './frame';
import { browColor, drawHairBack, drawHairFront, drawHeadwear, hairRamp } from './hair';

// The body, face and clothes of a 48 x 72 character frame, and the order everything is drawn in.
//
// Back to front:  back hair -> legs and shoes -> neck -> top -> white coat -> arms -> stethoscope and
// badge -> head and face -> facial hair -> glasses -> front hair -> head covering.
// (Seen from the side, the arm is drawn last so it swings in front of hair falling down the back.)
//
// The upper body is drawn on its own layer and moved down 1px on the walking frames (a small bob).

export type Step = 0 | 1 | 2;

const mask = () => new Mask(CHAR_W, CHAR_H);
const MIRROR = (x: number) => CHAR_W - 1 - x;
const COAT = '#f2f4f7';
const TUBING = '#3a404c';
const METAL = '#c9d2dc';
const FRAME_DARK = '#2a2833';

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

/** Rows of a shape given as half-widths around the centre line (facing-camera views). */
function centred(m: Mask, y: number, halfWidths: number[]): Mask {
  halfWidths.forEach((hw, j) => m.rows(y + j, [[Math.round(23.5 - hw), Math.round(23.5 + hw - 1)]]));
  return m;
}

// ---------------------------------------------------------------------------------------------
// Legs and shoes
// ---------------------------------------------------------------------------------------------
function shoeFront(x0: number, top: number): Mask {
  return mask().rows(top, [
    [x0 + 1, x0 + 7],
    [x0, x0 + 8],
    [x0, x0 + 8],
    [x0, x0 + 8],
    [x0 + 1, x0 + 7],
  ]);
}

/** A shoe seen from the side, toe pointing left; (ax, top) = ankle column, top row. */
function shoeSide(ax: number, top: number): Mask {
  return mask().rows(top, [
    [ax - 2, ax + 2],
    [ax - 4, ax + 3],
    [ax - 5, ax + 3],
    [ax - 5, ax + 3],
    [ax - 4, ax + 3],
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
      fillPart(c, mask().rect(bare ? 21 : 20, 52, bare ? 6 : 8, 15), legR);
      fillPart(c, shoeSide(23, 66), shoeR);
    } else {
      // far leg back, near leg forward (the two walking frames swap which leg is which shade)
      const [farR, nearR] = step === 1 ? [farLegR, legR] : [legR, farLegR];
      const w = bare ? 5 : 6;
      fillPart(c, mask().line(25, 54, 29, 63, w).rect(26, 60, w, 4), farR);
      fillPart(c, shoeSide(30, 65), step === 1 ? farShoeR : shoeR);
      fillPart(c, mask().line(22, 54, 18, 64, w).rect(15, 62, w, 4), nearR);
      fillPart(c, shoeSide(18, 66), step === 1 ? shoeR : farShoeR);
    }
    if (!bare) fillPart(c, mask().rect(18, 50, 12, 8), ramp(a.pants), { open: { bottom: true } });
    return;
  }

  const liftL = step === 1 ? 2 : 0;
  const liftR = step === 2 ? 2 : 0;
  const [lx, rx, lw] = bare ? [17, 25, 6] : [16, 24, 8];
  fillPart(c, mask().rect(lx, 53, lw, 14 - liftL), legR);
  fillPart(c, mask().rect(rx, 53, lw, 14 - liftR), legR);
  fillPart(c, shoeFront(15, 66 - liftL), shoeR);
  fillPart(c, shoeFront(24, 66 - liftR), shoeR);
  if (view === 'down') {
    // laces / toe shine
    c.set(18, 67 - liftL, shoeR.hi);
    c.set(27, 67 - liftR, shoeR.hi);
  }
  if (!bare) fillPart(c, mask().rect(15, 50, 18, 7), ramp(a.pants), { open: { bottom: true } });
}

// ---------------------------------------------------------------------------------------------
// Torso and outfits
// ---------------------------------------------------------------------------------------------
function torsoMask(view: View, info: OutfitInfo): Mask {
  const m = mask();
  if (view === 'side') {
    m.rows(35, [[19, 28]]).rect(18, 36, 12, 17);
  } else {
    centred(m, 35, [7, 9]);
    m.rect(14, 37, 20, 14).rect(15, 51, 18, 2);
  }
  if (info.skirt) {
    // skirt / dress: flares out from the waist
    for (let y = 50; y <= 62; y++) {
      const k = Math.min(3, Math.floor((y - 50) / 3));
      if (view === 'side') m.rows(y, [[17 - k, 30 + k]]);
      else m.rows(y, [[15 - k, 32 + k]]);
    }
  }
  return m;
}

function necklineMask(neck: OutfitInfo['neck']): Mask {
  const m = mask();
  if (neck === 'crew') m.ellipse(23.5, 35, 3.8, 1.8);
  if (neck === 'collar') m.rows(35, [[21, 26]]);
  if (neck === 'scoop') m.ellipse(23.5, 35, 4.8, 3);
  if (neck === 'v') centred(m, 34, [4, 4, 3, 3, 2, 2, 1]);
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
  if (view === 'side' && info.neck !== 'collar') body.minus(mask().rect(18, 35, 3, info.neck === 'v' ? 5 : 2));

  if (a.outfit === 'skirt') {
    // a top tucked into a skirt in the trouser colour
    const top = body.clone().clipRows(0, 50);
    const skirt = body.clone().clipRows(51, CHAR_H);
    fillPart(c, skirt, ramp(a.pants), { shadow: 3 });
    fillPart(c, top, r);
    const band = shade(a.pants, -0.3);
    for (let x = 0; x < CHAR_W; x++) if (top.has(x, 50)) c.set(x, 50, band);
    for (const x of view === 'side' ? [21, 26] : [19, 24, 29]) for (let y = 54; y <= 61; y++) c.tint(x, y, ramp(a.pants).dark, 1);
  } else {
    fillPart(c, body, r, { shadow: 3 });
  }

  if (view === 'up') {
    if (info.neck === 'collar') c.rect(18, 35, 12, 2, r.light);
    if (a.outfit === 'sweater') for (let x = 16; x <= 31; x += 2) c.tint(x, 52, r.dark, 1);
    if (a.outfit === 'dress') for (let x = 15; x <= 32; x++) c.tint(x, 50, r.dark, 1);
    return;
  }

  if (view === 'side') {
    if (a.outfit === 'shirt-tie') c.rect(18, 37, 1, 11, tieColor(a.shirt));
    if (a.outfit === 'sweater') for (let x = 19; x <= 28; x += 2) c.tint(x, 52, r.dark, 1);
    if (info.neck === 'collar') c.rect(19, 35, 5, 2, r.hi);
    if (a.outfit === 'dress') for (let x = 18; x <= 29; x++) c.tint(x, 50, r.dark, 1);
    return;
  }

  // facing the camera: neckline edge and the details that make each outfit
  switch (a.outfit) {
    case 'scrubs':
      fillPart(c, mask().rect(27, 42, 5, 5), r, { outline: 'soft', shading: false }); // chest pocket
      c.rect(28, 42, 3, 1, r.light);
      c.set(29, 41, '#3f6fb0'); // pen
      c.set(29, 40, '#3f6fb0');
      break;
    case 'shirt-tie': {
      const tie = tieColor(a.shirt);
      const tr = ramp(tie);
      fillPart(c, mask().rect(22, 36, 4, 2), tr, { outline: 'soft' }); // knot
      fillPart(c, centred(mask(), 38, [1, 1, 1, 1.5, 1.5, 1.5, 2, 2, 2, 2, 1]), tr, { outline: 'soft' });
      // collar points
      for (const [x, y] of [[19, 35], [20, 35], [20, 36], [21, 36], [21, 37]] as const) {
        c.set(x, y, r.hi);
        c.set(MIRROR(x), y, r.hi);
      }
      c.set(19, 36, r.outline);
      c.set(MIRROR(19), 36, r.outline);
      break;
    }
    case 'blouse':
      for (const y of [40, 44, 48]) c.set(23, y, r.hi);
      for (let x = 19; x <= 28; x++) if (!c.filled(x, 37) || x === 19 || x === 28) c.tint(x, 37, r.dark, 1);
      break;
    case 'sweater':
      for (let x = 15; x <= 32; x += 2) for (let y = 51; y <= 52; y++) c.tint(x, y, r.dark, 1);
      for (const [x, y] of [[20, 35], [21, 35], [21, 36]] as const) {
        c.set(x, y, '#eef0f2');
        c.set(MIRROR(x), y, '#eef0f2');
      }
      break;
    case 'polo':
      for (const [x0, x1] of [[18, 22], [25, 29]] as const) {
        c.rect(x0, 35, x1 - x0 + 1, 2, r.light);
        c.rect(x0, 37, x1 - x0 + 1, 1, r.dark);
      }
      c.rect(23, 37, 2, 5, r.dark);
      c.set(23, 38, r.hi);
      c.set(23, 40, r.hi);
      break;
    case 'dress':
      for (let x = 15; x <= 32; x++) c.tint(x, 50, r.dark, 1);
      for (const x of [19, 28]) for (let y = 54; y <= 61; y++) c.tint(x, y, r.dark, 1);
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
  const hem = a.coat === 'long' ? 63 : 57;
  const r = ramp(COAT);
  const m = mask();
  if (view === 'side') {
    m.rows(35, [[18, 29]]);
    for (let y = 36; y <= hem; y++) {
      const k = y > hem - 5 ? 1 : 0;
      m.rows(y, [[17 - k, 30 + k]]);
    }
    fillPart(c, m, r, { shadow: 3 });
    for (let y = 37; y <= hem - 1; y++) c.set(19, y, r.dark); // front edge
    c.rect(19, 35, 3, 2, r.hi); // collar
    return;
  }
  centred(m, 35, [8, 10]);
  for (let y = 37; y <= hem; y++) {
    const k = y > hem - 5 ? 1 : 0;
    m.rows(y, [[13 - k, 34 + k]]);
  }
  if (view === 'down') m.minus(centred(mask(), 35, [5, 4, 4, 3, 3]).rect(22, 40, 4, hem - 39));
  fillPart(c, m, r, { shadow: 3 });
  if (view === 'up') {
    for (let y = 44; y <= hem - 1; y++) c.set(23, y, r.dark); // back seam
    c.rect(17, 35, 14, 2, r.hi); // collar
    return;
  }
  // lapels
  for (const [x, y] of [[18, 36], [19, 37], [19, 38], [20, 39], [20, 40], [21, 41]] as const) {
    c.set(x, y, r.dark);
    c.set(MIRROR(x), y, r.dark);
  }
  // breast pocket with a pen, and two lower pockets
  c.rect(27, 42, 5, 1, r.dark);
  c.rect(28, 40, 1, 2, '#3f6fb0');
  c.set(28, 39, '#2a3a5a');
  for (const x of [15, 28]) c.rect(x, hem - 8, 5, 1, r.dark);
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
    const swing = step === 1 ? -4 : step === 2 ? 4 : 0;
    const arm = mask().line(24, 38, 24 + swing * 0.85, 49, 5).ellipse(24, 39, 3, 3);
    const sleeve = long ? arm.clone() : arm.clone().clipRows(0, 43);
    const fore = arm.clone().minus(sleeve);
    if (!fore.empty) fillPart(c, fore, skin);
    fillPart(c, sleeve, sleeveR);
    fillPart(c, mask().ellipse(24 + swing, 51, 2.6, 2.6), skin);
    return;
  }
  // facing the camera or away: arms hang at the sides and swing a little forward and back
  const swings: [number, number] = step === 1 ? [1, -1] : step === 2 ? [-1, 1] : [0, 0];
  swings.forEach((ds, i) => {
    const flip = (m: Mask) => (i === 0 ? m : mirrorMask(m));
    const arm = flip(mask().rows(36, [[12, 15]]).rect(11, 37, 5, 13 + ds));
    const sleeve = long ? arm.clone() : arm.clone().clipRows(0, 43);
    const fore = arm.clone().minus(sleeve);
    if (!fore.empty) fillPart(c, fore, skin);
    fillPart(c, sleeve, sleeveR);
    if (long) {
      const cuffY = 49 + ds;
      for (let x = 11; x <= 15; x++) c.tint(i === 0 ? x : MIRROR(x), cuffY, sleeveR.dark, 1);
    }
    fillPart(c, flip(mask().ellipse(13.5, 51.5 + ds, 2.6, 2.6)), skin);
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
      const ring = mask().ellipse(23.5, 34, 7.5, 4.5).minus(mask().ellipse(23.5, 33, 5.5, 3.5)).clipRows(34, 39);
      ring.line(17, 37, 18, 46, 2).line(30, 37, 29, 43, 2);
      fillPart(c, ring, tr, { outline: false, shading: false });
      ring.each((x, y) => {
        if (!ring.has(x - 1, y) && !ring.has(x, y - 1)) c.set(x, y, tr.light);
      });
      fillPart(c, mask().ellipse(18.5, 48, 2.2, 2.2), ramp(METAL));
      c.rect(29, 43, 2, 2, METAL);
    } else if (view === 'up') {
      const ring = mask().ellipse(23.5, 34, 7.5, 3.5).minus(mask().ellipse(23.5, 33, 5.8, 2.6)).clipRows(34, 37);
      fillPart(c, ring, tr, { outline: false });
    } else {
      const tube = mask().line(21, 35, 19, 45, 2).rect(20, 34, 6, 2);
      fillPart(c, tube, tr, { outline: false });
      fillPart(c, mask().ellipse(19.5, 47, 2, 2), ramp(METAL));
    }
  }
  if (a.badge && view !== 'up') {
    const [x, y] = view === 'side' ? [18, 42] : [16, 42];
    c.rect(x, y, 4, 5, '#f7f9fb');
    c.rect(x, y, 4, 1, '#2f7f7a');
    c.rect(x + 1, y + 2, 2, 2, shade(a.skin, -0.05));
    c.rect(x + 1, y - 1, 2, 1, METAL);
    c.set(x + 3, y + 4, '#c8ced6');
  }
}

// ---------------------------------------------------------------------------------------------
// Head and face
// ---------------------------------------------------------------------------------------------
function headMask(view: View): Mask {
  const h = HEAD[view];
  const m = mask().ellipse(h.x, h.y, h.rx, h.ry);
  if (view === 'side') m.rect(13, 25, 1, 3); // nose
  return m;
}

function drawNeck(c: Canvas, a: Appearance, view: View): void {
  const neckR = skinRamp(shade(a.skin, -0.1));
  fillPart(c, view === 'side' ? mask().rect(20, 29, 8, 9) : mask().rect(20, 29, 8, 12), neckR, { shading: false });
}

function drawHead(c: Canvas, a: Appearance, view: View): void {
  const skin = skinRamp(a.skin);
  if (view !== 'side') {
    // ears
    fillPart(c, mask().ellipse(13.5, 25, 2, 2.8), skin);
    fillPart(c, mask().ellipse(MIRROR(13.5), 25, 2, 2.8), skin);
  }
  fillPart(c, headMask(view), skin, { shadow: 3 });
  if (view === 'side') {
    fillPart(c, mask().ellipse(26, 25, 2, 2.8), skin, { outline: 'soft' });
    c.set(26, 25, skin.dark);
  }
  if (a.hair.style === 'bald' && a.headwear.style === 'none' && view !== 'side') {
    for (const [x, y] of [[18, 15], [19, 14], [20, 14]] as const) c.set(x, y, skin.hi);
  }
}

function drawFace(c: Canvas, a: Appearance, view: View): void {
  if (view === 'up') return;
  const skin = skinRamp(a.skin);
  const lash = '#1c1622';
  const brow = browColor(a);
  const iris = a.eyes;
  const irisDark = shade(a.eyes, -0.35);
  const lip = blend(shade(a.skin, -0.3), '#a0424a', 0.35);

  const eye = (x: number, outer: number) => {
    c.rect(x, 24, 3, 1, lash);
    c.set(outer, 25, lash);
    c.set(x, 25, '#ffffff');
    c.set(x + 1, 25, lash);
    c.set(x + 2, 25, irisDark);
    c.set(x, 26, iris);
    c.set(x + 1, 26, iris);
    c.set(x + 2, 26, irisDark);
  };

  if (view === 'side') {
    c.rect(14, 24, 3, 1, lash);
    c.set(14, 25, '#ffffff');
    c.set(15, 25, lash);
    c.set(14, 26, iris);
    c.set(15, 26, irisDark);
    c.rect(14, 21, 4, 1, brow);
    c.set(13, 28, skin.dark); // nostril shadow
    c.rect(14, 30, 3, 1, lip);
    c.set(18, 28, blend(a.skin, '#e0707a', 0.35));
    if (a.freckles) for (const [x, y] of [[16, 27], [18, 27], [17, 28]] as const) c.set(x, y, shade(a.skin, -0.28));
    return;
  }
  eye(17, 16);
  eye(27, 30);
  c.rect(17, 21, 3, 1, brow);
  c.rect(28, 21, 3, 1, brow);
  c.set(16, 22, brow);
  c.set(31, 22, brow);
  // nose: a lit side and a shadow underneath
  c.set(23, 27, skin.light);
  c.set(24, 28, skin.dark);
  c.set(23, 28, skin.dark);
  // mouth
  c.rect(22, 30, 4, 1, lip);
  c.set(21, 29, blend(lip, a.skin, 0.4));
  c.set(26, 29, blend(lip, a.skin, 0.4));
  // cheeks
  for (const x of [17, 18, 29, 30]) c.set(x, 28, '#e0707a', 0.22);
  if (a.freckles) for (const [x, y] of [[19, 27], [21, 28], [26, 28], [28, 27], [20, 29], [27, 29]] as const) c.set(x, y, shade(a.skin, -0.28));
}

function drawFacialHair(c: Canvas, a: Appearance, view: View): void {
  if (view === 'up' || a.facialHair === 'none') return;
  const hr = hairRamp(a.hair.color);
  const head = headMask(view);
  const side = view === 'side';
  const mouth = side ? mask().rect(14, 30, 3, 1) : mask().rect(22, 30, 4, 1);
  const lip = blend(shade(a.skin, -0.3), '#a0424a', 0.35);
  const redrawMouth = () => mouth.each((x, y) => c.set(x, y, lip));

  if (a.facialHair === 'stubble') {
    const area = head.clone().clipRows(26, 33);
    if (side) area.clipCols(0, 25);
    area.or(side ? mask().rect(22, 21, 2, 6) : mask().rect(14, 21, 2, 6).rect(32, 21, 2, 6)).and(head);
    area.minus(mouth).each((x, y) => {
      if ((x + y) % 2 === 0) c.set(x, y, hr.dark, 0.5);
    });
    return;
  }
  const mustache = side ? mask().rect(14, 28, 5, 2).put(13, 28) : mask().rows(28, [[20, 27], [19, 21]]).rows(29, [[26, 28]]);
  const shape = mustache.clone();
  if (a.facialHair === 'goatee') shape.or(side ? mask().rows(31, [[13, 18], [13, 18], [14, 18], [15, 17]]) : centred(mask(), 31, [3, 3, 3, 2, 1.5]));
  if (a.facialHair === 'beard') {
    const beard = head.clone().clipRows(23, CHAR_H);
    if (side) beard.clipCols(0, 25).minus(mask().ellipse(19, 25, 4.5, 3.4)).or(mask().rows(33, [[16, 22], [17, 20]]));
    else beard.minus(mask().ellipse(23.5, 25.5, 6.8, 4.4)).or(centred(mask(), 33, [5, 4, 3]));
    shape.or(beard);
  }
  shape.minus(mouth);
  fillPart(c, shape, hr, { outline: 'soft', shadow: 1 });
  redrawMouth();
}

function drawGlasses(c: Canvas, a: Appearance, view: View): void {
  if (view === 'up' || a.glasses === 'none') return;
  const frame = mask();
  const lens = mask();
  if (view === 'side') {
    if (a.glasses === 'round') {
      frame.ellipse(15.5, 25, 3, 3).minus(mask().ellipse(15.5, 25, 2, 2));
      lens.ellipse(15.5, 25, 2, 2);
    } else {
      frame.rect(12, 22, 7, 6).minus(mask().rect(13, 23, 5, 4));
      lens.rect(13, 23, 5, 4);
    }
    frame.rect(18, 24, 7, 1);
  } else {
    for (const cx of [18.5, 28.5]) {
      if (a.glasses === 'round') {
        frame.ellipse(cx, 25, 3.6, 3.4).minus(mask().ellipse(cx, 25, 2.6, 2.4));
        lens.ellipse(cx, 25, 2.6, 2.4);
      } else {
        frame.rect(Math.round(cx - 3.5), 22, 7, 6).minus(mask().rect(Math.round(cx - 2.5), 23, 5, 4));
        lens.rect(Math.round(cx - 2.5), 23, 5, 4);
      }
    }
    frame.rect(22, 24, 4, 1).rect(13, 24, 2, 1).rect(33, 24, 2, 1);
  }
  lens.each((x, y) => c.set(x, y, '#dff1ff', 0.18));
  frame.each((x, y) => c.set(x, y, FRAME_DARK));
  // a glint on each lens
  if (view === 'side') c.set(13, 23, '#ffffff', 0.8);
  else for (const x of [17, 27]) c.set(x, 23, '#ffffff', 0.8);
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
