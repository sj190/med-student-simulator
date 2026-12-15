import { blend, lightness, ramp, seeded, shade, type Canvas, type Mask } from '../../character/paint';
import { GAUZE_SHADE, GOWN, SOCK, TAPE, URINE_TUBE, WHITE, type Leg, type Painter, type Tones } from '../common';
import { fillPart, line, mask, polyline, type Hex } from '../draw';

// Lower-layer finding overlays: hips, lap, shins and feet. Full size (drawn on p.canvas with full-size
// coordinates; the hooks still receive `legs` on the half-size grid: a shin is x*2 .. (x+w)*2 - 1).
// Owns: pelvic-binder, external-fixator-pelvis, suprapubic-catheter (dressing + tube), cellulitis-leg-left
// (colour; the wider shin is in body-lower.ts), erythema-migrans (leg ring), knee-swelling-right,
// knee-effusion-right, ankle-swelling-left, thigh-mass-right, crutches, ischemic-leg-right,
// leg-splint-right, hip-spica-cast, necrotizing-leg-left, leg-dressing-left, knee-dressing-right, afo-right,
// leg-dressing-right, erythema-nodosum, purpura-legs, petechiae (legs), ecchymoses (legs), podagra,
// tibia-bowed-right, leg-cast-right, leg-rotated-right, foley-catheter (tube on the lap).
//
// Where each one is drawn:
//   paintLapFindings   pelvic-binder, external-fixator-pelvis, suprapubic-catheter
//   paintLegFindings   shape changes first (bowed tibia, swollen knee/ankle, thigh mass), then skin
//                      colours and spots, then dressings and the hip spica over the lap, then crutches
//   paintBareFoot      everything that replaces the patient's right sock: leg-cast-right, hip-spica-cast
//                      and leg-splint-right (the whole right leg and foot, toes showing), leg-rotated-right
//                      (the sock turned outward, higher up), podagra (bare foot)
//   paintFootFindings  afo-right (worn over the sock), foley-catheter tube

// ---------------------------------------------------------------- shared helpers

/** One shin on the full-size canvas: left and right edge (inclusive), width and middle. */
interface Shin {
  x0: number;
  x1: number;
  w: number;
  cx: number;
}

const shinOf = (l: Leg): Shin => ({ x0: l.x * 2, x1: (l.x + l.w) * 2 - 1, w: l.w * 2, cx: l.x * 2 + l.w - 0.5 });

/** The skin of one shin as it is drawn right now (rows y0..y1), read from the canvas. */
function skinMask(c: Canvas, l: Leg, y0 = 143, y1 = 171): Mask {
  const { x0, x1 } = shinOf(l);
  const m = mask();
  for (let y = y0; y <= y1; y++) for (let x = x0 - 6; x <= x1 + 6; x++) if (c.filled(x, y)) m.put(x, y);
  return m;
}

/** True for dark skin, where colour changes need to be stronger to show. */
const darkSkin = (t: Tones): boolean => lightness(t.skin) < 0.42;

/** A colour change strong enough to read on this skin: light skin uses `a`, dark skin `a + more`. */
const strength = (t: Tones, a: number, more = 0.12): number => (darkSkin(t) ? Math.min(1, a + more) : a);

/** Lightens a finding colour a little on dark skin, so a dark mark still stands out. */
const onSkin = (t: Tones, hex: Hex, lift = 0.18): Hex => (darkSkin(t) ? shade(hex, lift) : hex);

/** A soft round spot: full colour in the middle, fading out to the edge. Clipped to `clip`. */
function softSpot(c: Canvas, clip: Mask, cx: number, cy: number, rx: number, ry: number, hex: Hex, alpha: number): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
      if (d > 1 || !clip.has(x, y)) continue;
      c.set(x, y, hex, alpha * (d < 0.55 ? 1 : 1 - (d - 0.55) / 0.45 * 0.7));
    }
}

/** A gown hem arching over something that pokes out below the lap (a swollen or dressed knee). */
function hemOver(c: Canvas, m: Mask): void {
  const g = ramp(GOWN);
  const tops = new Map<number, number>();
  m.each((x, y) => {
    if (!tops.has(x) || y < (tops.get(x) as number)) tops.set(x, y);
  });
  for (const [x, top] of tops) {
    if (!c.filled(x, top - 1)) continue;
    c.set(x, top - 1, g.outline);
    c.set(x, top - 2, g.dark);
  }
}

/** A rounded rectangle shape. */
function roundRect(x: number, y: number, w: number, h: number): Mask {
  const m = mask().rect(x, y, w, h);
  for (const [cx, cy] of [[x, y], [x + w - 1, y], [x, y + h - 1], [x + w - 1, y + h - 1]]) m.put(cx, cy, false);
  return m;
}

/** A 2-pixel tube along a path: the tube colour with a shaded underside. */
function tube(c: Canvas, points: [number, number][], hex: Hex): void {
  polyline(c, points.map(([x, y]) => [x, y + 1] as [number, number]), shade(hex, -0.3));
  polyline(c, points, hex);
}

/** Wrapped bandage (gauze or elastic): the shape filled, with the wraps slanting across it. */
function paintWrap(c: Canvas, m: Mask, base: Hex, wrap: Hex, step: number, slant: number, seed: number): void {
  const r = ramp(base);
  fillPart(c, m, r, { outline: 'soft' });
  let minY = 999;
  let maxY = 0;
  let minX = 999;
  let maxX = 0;
  m.each((x, y) => {
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
  });
  for (let y0 = minY + 2; y0 < maxY + slant; y0 += step) {
    for (let x = minX + 1; x < maxX; x++) {
      const y = Math.round(y0 - ((x - minX) * slant) / (maxX - minX));
      if (m.has(x, y) && m.has(x, y + 1) && m.has(x, y - 1)) {
        c.set(x, y, wrap);
        c.set(x, y + 1, r.light, 0.8);
      }
    }
  }
  const rnd = seeded(seed);
  m.each((x, y) => {
    if (rnd() < 0.08 && m.has(x - 1, y) && m.has(x + 1, y) && m.has(x, y + 1)) c.set(x, y, wrap, 0.45); // weave
  });
}

/**
 * The toes of the patient's right foot seen from the front, rows `top`..179, across x0..x1: the big toe on
 * the larger-x side (toward the other foot), each toe rounded at the tip with its nail showing.
 * Returns the big toe's left and right edge.
 */
function paintToes(c: Canvas, skin: Hex, x0: number, x1: number, top: number): [number, number] {
  const r = ramp(skin);
  const nail = blend(skin, '#f6e4dc', 0.55);
  const span = x1 - x0 + 1;
  const big = Math.max(4, Math.round(span * 0.3));
  const small = (span - big) / 4;
  // toe edges, from the big toe outward
  const edges = [x1 + 1];
  for (let i = 0; i < 4; i++) edges.push(Math.round(x1 - big + 1 - small * i));
  edges.push(x0);
  const strip = mask().rect(x0, top, span, 180 - top);
  strip.put(x0, 179, false).put(x0, 178, false).put(x1, 179, false); // rounded ends, the little toe shorter
  for (const e of edges.slice(1, 5)) strip.put(e, 179, false); // a notch between the tips
  fillPart(c, strip, r, { outline: 'soft', open: { top: true } });
  for (let i = 0; i < 5; i++) {
    const right = edges[i] - 1;
    const left = edges[i + 1];
    if (i < 4) for (let y = top + 1; y < 179; y++) c.set(left, y, r.dark, 0.85); // the cleft between two toes
    const nl = left + (i < 4 ? 1 : 1);
    const nw = right - nl;
    if (nw >= 1) c.rect(nl, 177, nw, i === 0 ? 2 : 1, nail); // toenail
  }
  return [edges[1], x1];
}

// ---------------------------------------------------------------- hooks

/** Hook: after the lap, before the shins. */
export function paintLapFindings(p: Painter, f: ReadonlySet<string>): void {
  const c = p.canvas;
  if (f.has('pelvic-binder')) {
    // pelvic binder: a wide dark strap pulled tight around the hips over the gown, buckled at the front
    c.rect(64, 135, 56, 2, '#000000', 0.12); // shadow on the lap below it
    const strap = roundRect(61, 126, 62, 10);
    fillPart(c, strap, ramp('#3a4552'));
    for (let x = 63; x < 121; x += 2) {
      c.set(x, 128, '#66727e'); // stitching along both edges
      c.set(x, 133, '#66727e');
    }
    for (const x of [64, 119]) c.rect(x, 127, 1, 8, '#262d36', 0.7); // the strap turning round the hips
    fillPart(c, roundRect(84, 126, 16, 10), ramp('#c3cad1')); // buckle
    c.rect(87, 128, 10, 6, '#2c343e');
    c.rect(88, 129, 8, 4, '#3a4552'); // strap through the buckle
    c.rect(88, 129, 8, 1, '#56626e');
    c.rect(85, 127, 6, 1, '#eef2f5'); // shine
  }
  if (f.has('external-fixator-pelvis')) {
    // anterior pelvic external fixator: two pins into each hip bone, clamped to a bar across the front of the hips
    const metal = ramp('#c3ccd3');
    c.rect(64, 137, 56, 2, '#000000', 0.12); // shadow of the frame on the gown
    for (const [sx, dir] of [[68, 1], [115, -1]] as const) {
      // two pins from the hip bone (gauze at the skin) forward and down to a clamp
      for (const k of [0, 4 * dir]) {
        line(c, [sx + k, 126], [sx + k + dir, 133], metal.outline);
        line(c, [sx + k + 1, 126], [sx + k + 1 + dir, 133], metal.hi);
      }
      fillPart(c, mask().rect(sx - 3 + dir, 126, 9, 2), ramp(WHITE), { outline: 'soft' }); // gauze round the pins
    }
    fillPart(c, mask().rect(62, 132, 60, 4), ramp('#30363d')); // carbon-fibre bar across the front of the hips
    c.rect(63, 133, 58, 1, '#7a838c');
    for (const [sx, dir] of [[68, 1], [115, -1]] as const) {
      const cl = sx - 3 + dir * 3;
      fillPart(c, roundRect(cl, 130, 8, 8), ramp('#8a949d')); // clamp holding pins and bar
      c.rect(cl + 2, 132, 4, 1, '#d8dee3');
      c.set(cl + 3, 135, '#4a5158'); // clamp bolt
    }
  }
  if (f.has('suprapubic-catheter')) {
    // suprapubic catheter: a small dressing low on the belly; the tube runs over the lap to the bag on the bed frame
    fillPart(c, roundRect(86, 126, 11, 6), ramp(WHITE), { outline: 'soft' });
    c.rect(86, 127, 2, 4, TAPE);
    c.rect(95, 127, 2, 4, TAPE);
    c.set(91, 128, '#e9eef2');
    tube(c, [[92, 129], [98, 130], [106, 131], [113, 133], [119, 136], [124, 139], [128, 141], [131, 144]], URINE_TUBE);
    c.set(92, 129, '#c9d3da'); // where it leaves the dressing
  }
}

/** Hook: after the plain shins, before the socks. `legs` = [patient's right, patient's left]. */
export function paintLegFindings(p: Painter, t: Tones, f: ReadonlySet<string>, legs: Leg[]): void {
  const c = p.canvas;
  const [right, left] = legs;

  // shape changes first, so colours and spots land on the new outline
  if (f.has('tibia-bowed-right')) paintBowedTibia(c, t, right);
  if (f.has('knee-swelling-right')) paintSwollenKnee(c, t, right, true);
  else if (f.has('knee-effusion-right')) paintSwollenKnee(c, t, right, false);
  if (f.has('ankle-swelling-left')) paintSwollenAnkle(c, t, left);
  if (f.has('thigh-mass-right')) paintThighMass(c);
  if (f.has('leg-rotated-right')) {
    // the shin rolls outward: its bony front edge turns toward the outer side, the inner side falls into shadow
    const { x0, x1 } = shinOf(right);
    const skin = ramp(t.skin);
    for (let y = 145; y < 166; y++) {
      c.tint(x0 + 2, y, skin.hi, 0.6);
      c.tint(x1 - 2, y, skin.dark, 0.6);
      c.tint(x1 - 3, y, skin.dark, 0.3);
    }
  }

  // skin colour
  if (f.has('cellulitis-leg-left')) paintCellulitis(c, t, left);
  if (f.has('ischemic-leg-right')) paintIschemicLeg(c, t, right);
  if (f.has('necrotizing-leg-left')) paintNecrotizing(c, t, left);

  // spots and rashes
  if (f.has('erythema-nodosum')) legs.forEach((l, i) => paintNodosum(c, t, l, i));
  if (f.has('ecchymoses')) legs.forEach((l, i) => paintBruises(c, t, l, i));
  if (f.has('purpura-legs')) legs.forEach((l, i) => paintPurpura(c, t, l, i));
  if (f.has('petechiae')) legs.forEach((l, i) => paintPetechiae(c, t, l, i));
  if (f.has('erythema-migrans')) paintMigrans(c, t, right);

  // dressings and casts over the skin
  if (f.has('leg-dressing-left')) {
    // bulky gauze wrapped round the patient's left lower leg (after surgery), taped
    const { x0, x1 } = shinOf(left);
    const m = roundRect(x0 - 2, 143, x1 - x0 + 5, 28);
    paintWrap(c, m, WHITE, GAUZE_SHADE, 4, 2, 11);
    c.rect(x0, 146, x1 - x0 + 1, 2, TAPE);
    c.rect(x0, 146, x1 - x0 + 1, 1, shade(TAPE, 0.3));
  }
  if (f.has('leg-dressing-right')) {
    // gauze wrapped round the patient's right shin (wound or fasciotomy dressing)
    const { x0, x1 } = shinOf(right);
    paintWrap(c, roundRect(x0 - 1, 145, x1 - x0 + 3, 21), WHITE, GAUZE_SHADE, 3, 2, 12);
  }
  if (f.has('knee-dressing-right')) {
    // bulky gauze wrapped round the patient's right knee (after a washout); the gown hem rides up over it
    const { x0, x1 } = shinOf(right);
    const m = mask().ellipse((x0 + x1 + 1) / 2, 141.5, (x1 - x0 + 1) / 2 + 3.5, 8);
    hemOver(c, m);
    paintWrap(c, m, WHITE, GAUZE_SHADE, 3, 3, 13);
    c.rect(x0 + 2, 139, 3, 7, TAPE);
  }
  if (f.has('hip-spica-cast')) paintSpicaLap(c, legs);

  if (f.has('crutches')) paintCrutches(c);
}

/** Hook: draws the patient's right foot itself instead of sock `i` and returns true, or returns false for a sock. */
export function paintBareFoot(p: Painter, t: Tones, f: ReadonlySet<string>, i: number, sx: number, sw: number): boolean {
  if (i !== 0) return false;
  const c = p.canvas;
  const leg: Leg = { x: sx + 1, w: sw - 2, edema: false };
  if (f.has('leg-cast-right')) {
    paintLegCast(c, t, leg, '#4f7fb8', 142, true);
    return true;
  }
  if (f.has('hip-spica-cast')) {
    paintLegCast(c, t, leg, '#f1efe7', 136, false);
    paintSpicaBar(c, leg);
    return true;
  }
  if (f.has('leg-splint-right')) {
    paintSplint(c, t, leg);
    return true;
  }
  if (f.has('leg-rotated-right')) {
    paintTurnedFoot(c, leg);
    return true;
  }
  if (f.has('podagra')) {
    paintPodagraFoot(c, t, leg);
    return true;
  }
  return false;
}

/** Hook: after the socks. */
export function paintFootFindings(p: Painter, _t: Tones, f: ReadonlySet<string>, legs: Leg[]): void {
  const c = p.canvas;
  if (f.has('afo-right') && !f.has('leg-cast-right') && !f.has('hip-spica-cast')) paintAfo(c, legs[0]);
  if (f.has('foley-catheter')) {
    // catheter tubing coming out from under the gown at the side of the lap, down to the bag on the bed frame
    tube(c, [[119, 132], [122, 134], [125, 137], [128, 140], [130, 142], [131, 144]], URINE_TUBE);
    c.set(119, 132, shade(GOWN, -0.3));
  }
}

// ---------------------------------------------------------------- shapes

/** tibia-bowed-right (Paget disease): the right shin thicker and bowed outward in a smooth arc, the skin a little pink and warm. */
function paintBowedTibia(c: Canvas, t: Tones, l: Leg): void {
  const { x0, x1 } = shinOf(l);
  const warm = ramp(blend(t.skin, '#e0706a', strength(t, 0.2, 0.1)));
  const m = mask();
  for (let y = 141; y <= 171; y++) {
    const k = Math.sin(Math.PI * Math.min(1, (y - 141) / 29));
    const out = Math.round(k * 4.5); // outward = toward the patient's right = smaller x
    const thick = Math.round(k * 1.5);
    const inset = y > 160 ? 1 : 0;
    const a = x0 + inset - out;
    const b = x1 - inset - out + thick;
    for (let x = b + 1; x <= x1 + 1; x++) c.clear(x, y); // the inner edge moves outward too
    m.rect(a, y, b - a + 1, 1);
  }
  fillPart(c, m, warm, { outline: 'soft', open: { top: true } });
  for (let y = 144; y < 167; y++) {
    const k = Math.sin(Math.PI * ((y - 141) / 29));
    c.set(x0 + 4 - Math.round(k * 4.5), y, warm.hi, 0.85); // the curved front edge of the bone catching the light
  }
}

/** knee-swelling-right (red, warm) or knee-effusion-right (same shape, normal skin): the right knee swollen, the gown hem riding up over it. */
function paintSwollenKnee(c: Canvas, t: Tones, l: Leg, inflamed: boolean): void {
  const { x0, x1 } = shinOf(l);
  const cx = (x0 + x1 + 1) / 2;
  const base = inflamed ? blend(t.skin, '#de4a3a', strength(t, 0.36, 0.14)) : t.skin;
  const r = ramp(base);
  const m = mask().ellipse(cx, 144, (x1 - x0 + 1) / 2 + 3.5, 6.5);
  m.or(mask().rect(x0, 147, x1 - x0 + 1, 6)); // blends into the shin below
  hemOver(c, m);
  fillPart(c, m, r, { outline: 'soft', open: { bottom: true } });
  // round, tense swelling bulging out on both sides: a soft highlight up and to the left, the kneecap lost in the puffiness
  softSpot(c, m, cx - 3, 142, 4.5, 2.5, r.hi, 0.7);
  c.set(Math.round(cx - 4), 141, '#ffffff', inflamed ? 0.5 : 0.4); // shine of tight skin
  for (let x = x0 + 1; x <= x1 - 1; x++) c.set(x, 150, r.dark, 0.3); // lower edge of the swelling
  if (inflamed) softSpot(c, m, cx + 1, 145, 6.5, 4.5, onSkin(t, '#c8302a', 0.1), strength(t, 0.25, 0.1)); // redder in the middle
}

/** ankle-swelling-left: the left ankle puffy on both sides above the sock, without redness. */
function paintSwollenAnkle(c: Canvas, t: Tones, l: Leg): void {
  const { x0, x1 } = shinOf(l);
  const cx = (x0 + x1 + 1) / 2;
  const r = ramp(t.skin);
  const m = mask().ellipse(cx, 166, (x1 - x0 + 1) / 2 + 3, 6).clipRows(158, 171);
  m.or(mask().rect(x0 + 1, 156, x1 - x0 - 1, 4));
  fillPart(c, m, r, { outline: 'soft', open: { top: true } });
  softSpot(c, m, x0 + 1, 163, 2, 2.5, r.hi, 0.6); // puffs over the inner and outer ankle bones
  softSpot(c, m, x1 - 1, 163, 2, 2.5, r.light, 0.5);
  for (let x = x0; x <= x1; x++) c.set(x, 167, r.dark, 0.4); // fold where the puffy skin meets the sock
}

/** thigh-mass-right: a firm bulge above the right knee lifting the gown (skin not red, only the gown shows). */
function paintThighMass(c: Canvas): void {
  const g = ramp(GOWN);
  const m = mask().ellipse(76, 131, 13.5, 7).clipRows(126, 140);
  for (let x = 66; x < 92; x++) c.set(x, 138, '#000000', 0.14); // its shadow on the lap below
  fillPart(c, m, g, { shadow: 2 });
  softSpot(c, m, 72, 129, 7, 3, g.hi, 0.9); // light on the top of the dome
  c.rect(68, 128, 5, 1, '#ffffff', 0.35);
  for (const [x, y] of [[66, 133], [80, 129], [74, 134]]) c.rect(x, y, 2, 2, '#b9dcd6'); // gown dots, stretched apart
  // tension folds pulled toward the bulge
  line(c, [90, 133], [94, 137], g.dark);
  line(c, [88, 137], [91, 140], g.dark);
}

// ---------------------------------------------------------------- skin colour

/** cellulitis-leg-left: the left shin red, swollen and shiny, the redness ending in a sharp, irregular edge. */
function paintCellulitis(c: Canvas, t: Tones, l: Leg): void {
  const m = skinMask(c, l, 143);
  const { x0 } = shinOf(l);
  const edge = (x: number) => 149 + Math.round(1.6 * Math.sin((x - x0) * 0.9) + 0.8 * Math.sin((x - x0) * 2.3));
  const red = onSkin(t, '#e2483a', 0.12);
  m.each((x, y) => {
    const e = edge(x);
    if (y < e) return;
    c.set(x, y, red, strength(t, 0.5, 0.12) * (y > 165 ? 1 : 0.9));
    if (y === e) c.set(x, y, onSkin(t, '#a52420', 0.08), 0.75); // the clear border
  });
  // tight, shiny skin
  for (let y = 153; y < 165; y++) c.tint(x0 + 3, y, '#ffffff', 0.32);
  for (let y = 155; y < 162; y++) c.tint(x0 + 4, y, '#ffffff', 0.18);
}

/** ischemic-leg-right: the right shin pale and waxy, with blue-purple mottling growing toward the foot. */
function paintIschemicLeg(c: Canvas, t: Tones, l: Leg): void {
  const m = skinMask(c, l, 141);
  const pale = darkSkin(t) ? '#b6aba6' : '#f0ebe6';
  m.each((x, y) => c.set(x, y, pale, darkSkin(t) ? 0.45 : 0.55));
  const { x0 } = shinOf(l);
  for (let y = 146; y < 166; y++) c.tint(x0 + 3, y, '#ffffff', 0.25); // waxy sheen
  // mottling: a lacy net of blue-purple, thicker toward the foot
  const mottle = darkSkin(t) ? '#4c3f78' : '#7a68b0';
  const rnd = seeded(31);
  m.each((x, y) => {
    if (y < 148) return;
    const v = Math.sin(x * 1.25 + Math.sin(y * 0.55) * 2.2) + Math.sin(y * 0.95 - x * 0.45);
    const depth = (y - 148) / 23;
    if (Math.abs(v) < 0.25 + depth * 0.35 && rnd() < 0.45 + depth * 0.5) c.set(x, y, mottle, 0.4 + depth * 0.3);
  });
}

/** necrotizing-leg-left: the left shin dusky purple-grey with dark fluid-filled blisters, a red rim where it spreads. */
function paintNecrotizing(c: Canvas, t: Tones, l: Leg): void {
  const m = skinMask(c, l, 143);
  const { x0, x1 } = shinOf(l);
  const edge = (x: number) => 148 + Math.round(1.5 * Math.sin((x - x0) * 0.7));
  m.each((x, y) => {
    const e = edge(x);
    if (y < e - 2) return;
    if (y < e + 1) c.set(x, y, onSkin(t, '#c8443a', 0.12), strength(t, 0.4)); // spreading red margin
    else c.set(x, y, darkSkin(t) ? '#8a7c98' : '#6d5d7c', darkSkin(t) ? 0.6 : 0.62); // dusky purple-grey
  });
  // a few dark patches of dying skin
  for (const [dx, y] of [[2, 158], [8, 166], [11, 152]]) {
    c.tint(x0 + dx, y, '#2e2230', 0.6);
    c.tint(x0 + dx + 1, y, '#2e2230', 0.4);
  }
  // tense, fluid-filled (blood-tinged) blisters with a shine
  const w = x1 - x0 + 1;
  for (const [fx, y, rx, ry] of [[0.32, 154, 2.6, 2.1], [0.68, 160, 2.2, 1.8], [0.4, 165, 1.8, 1.5]]) {
    const bx = x0 + w * fx;
    const b = mask().ellipse(bx, y, rx, ry).and(m);
    fillPart(c, b, ramp('#5b2c42'), { outline: true });
    c.set(Math.round(bx - rx / 2), Math.round(y - ry / 2), '#c79ab0'); // shine
  }
}

// ---------------------------------------------------------------- spots and rashes

/** erythema-nodosum: tender, raised red bumps with soft edges on the front of both shins. */
function paintNodosum(c: Canvas, t: Tones, l: Leg, i: number): void {
  const m = skinMask(c, l, 143);
  const { cx } = shinOf(l);
  const red = onSkin(t, '#d2463e', 0.12);
  const spots = i === 0 ? [[-2.5, 148, 3.4], [2.5, 156, 3], [-1.5, 163, 2.6]] : [[2, 147, 3], [-2.5, 154, 3.4], [2, 162, 2.8]];
  for (const [dx, y, r] of spots) {
    const x = cx + dx;
    softSpot(c, m, x, y, r + 1.5, r + 0.5, red, strength(t, 0.32, 0.12)); // soft red halo
    softSpot(c, m, x, y, r, r - 0.6, red, strength(t, 0.42, 0.15)); // the nodule
    c.tint(Math.round(x - 1), Math.round(y - 1), '#ffffff', 0.35); // raised: light on top
    c.tint(Math.round(x - 1) + 1, Math.round(y - 1), '#ffffff', 0.2);
    c.tint(Math.round(x + 1), Math.round(y + r - 1), shade(red, -0.4), 0.35); // shadow under it
  }
}

/** purpura-legs: raised red-purple spots of different sizes all over both shins, thickest at the ankles. */
function paintPurpura(c: Canvas, t: Tones, l: Leg, i: number): void {
  const m = skinMask(c, l, 143);
  const { x0, x1 } = shinOf(l);
  const spot = onSkin(t, '#952050', 0.22);
  const rnd = seeded(101 + i * 17);
  for (let n = 0; n < 26; n++) {
    const y = Math.round(143 + 28 * Math.sqrt(rnd()));
    const x = Math.round(x0 + 1 + rnd() * (x1 - x0 - 2));
    const s = rnd();
    const size = s < 0.45 ? 1 : s < 0.82 ? 2 : 3;
    if (size === 3) {
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]) c.tint(x + dx, y + dy, spot, 0.9);
      c.tint(x + 1, y + 1, shade(spot, 0.3), 0.6); // raised: catches the light
    } else {
      for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) if (m.has(x + dx, y + dy)) c.set(x + dx, y + dy, spot, 0.88);
      if (size === 2) c.tint(x, y, shade(spot, 0.3), 0.6);
    }
  }
}

/** petechiae: tiny pinpoint red dots on both lower legs, more toward the ankles. */
function paintPetechiae(c: Canvas, t: Tones, l: Leg, i: number): void {
  const m = skinMask(c, l, 143);
  const { x0, x1 } = shinOf(l);
  const dot = onSkin(t, '#c4202a', 0.2);
  const rnd = seeded(7 + i * 13);
  for (let n = 0; n < 30; n++) {
    const y = Math.round(144 + 27 * Math.sqrt(rnd()));
    const x = Math.round(x0 + 1 + rnd() * (x1 - x0 - 2));
    if (m.has(x, y)) c.set(x, y, dot, 0.95);
  }
}

/** ecchymoses: purple-blue bruises of different sizes and ages on both shins. */
function paintBruises(c: Canvas, t: Tones, l: Leg, i: number): void {
  const m = skinMask(c, l, 143);
  const { cx } = shinOf(l);
  const fresh = onSkin(t, '#4b3a8c', 0.25);
  const deep = onSkin(t, '#33245e', 0.25);
  const old = onSkin(t, '#8d913c', 0.15);
  const fade = darkSkin(t) ? 0.75 : 0.62;
  if (i === 0) {
    softSpot(c, m, cx - 1.5, 150, 4.5, 3.5, fresh, fade); // large fresh bruise
    softSpot(c, m, cx + 1.5, 152, 3, 2.5, fresh, fade * 0.8);
    softSpot(c, m, cx - 1, 150.5, 1.8, 1.4, deep, 0.6);
    softSpot(c, m, cx + 2.5, 163, 3, 2.5, old, 0.55); // older, yellow-green
    softSpot(c, m, cx + 2.5, 163, 1.3, 1, fresh, 0.45);
  } else {
    softSpot(c, m, cx + 1.5, 157, 3.5, 3, fresh, fade); // medium fresh bruise
    softSpot(c, m, cx + 1.5, 157, 1.5, 1.2, deep, 0.55);
    softSpot(c, m, cx - 2.5, 147, 2.5, 2, old, 0.55);
    softSpot(c, m, cx - 3, 165, 1.8, 1.5, fresh, fade * 0.9); // small one
  }
}

/** erythema-migrans: a red oval ring with a paler centre just below the patient's right knee. */
function paintMigrans(c: Canvas, t: Tones, l: Leg): void {
  const m = skinMask(c, l, 143);
  const { cx } = shinOf(l);
  const ring = onSkin(t, '#d83e38', 0.12);
  const ox = cx + 0.5;
  const oy = 150;
  for (let y = oy - 6; y <= oy + 6; y++)
    for (let x = Math.floor(ox - 7); x <= Math.ceil(ox + 7); x++) {
      if (!m.has(x, y)) continue;
      const d = Math.hypot((x + 0.5 - ox) / 6.2, (y + 0.5 - oy) / 5);
      if (d > 1) continue;
      if (d > 0.68) c.set(x, y, ring, strength(t, d > 0.92 ? 0.5 : 0.72, 0.15)); // the red ring
      else if (d < 0.25) c.set(x, y, ring, strength(t, 0.28, 0.1)); // faint red centre
      else c.set(x, y, darkSkin(t) ? shade(t.skin, 0.12) : blend(t.skin, '#f6e2da', 0.5), 0.5); // paler band
    }
}

// ---------------------------------------------------------------- dressings, casts and devices

/** hip-spica-cast, the lap and left-knee part: white cast over the hips and lap and the left leg down to the knee. */
function paintSpicaLap(c: Canvas, legs: Leg[]): void {
  const cast = ramp('#f1efe7');
  const l = shinOf(legs[1]);
  const lap = mask().rect(61, 126, 62, 12).ellipse(77.5, 137.5, 15, 5).ellipse(106.5, 137.5, 15, 5);
  lap.or(roundRect(l.x0 - 2, 136, l.w + 4, 14)); // the left leg to just below the knee
  fillPart(c, lap, cast, { open: { top: true } });
  // wraps of cast tape
  for (const [a, b] of [[[66, 130], [88, 128]], [[96, 128], [118, 130]], [[66, 135], [86, 134]], [[98, 134], [118, 135]]] as [number, number][][])
    line(c, a, b, shade(cast.base, -0.08));
  for (let x = l.x0 - 1; x < l.x1 + 2; x++) c.set(x, 147, shade(cast.base, -0.08));
  c.rect(l.x0 - 1, 148, l.w + 2, 1, '#fbfaf4'); // padding rolled over the cast edge
  // the cut-out at the groin between the thighs, edged with padding
  const hole = mask().rows(126, [[88, 95], [88, 95], [89, 94], [89, 94], [90, 93]]);
  hole.each((x, y) => c.set(x, y, '#b8b2a2'));
  for (let y = 126; y < 131; y++) c.set(y < 128 ? 87 : y < 130 ? 88 : 89, y, '#fbfaf4');
  for (let y = 126; y < 131; y++) c.set(y < 128 ? 96 : y < 130 ? 95 : 94, y, '#fbfaf4');
  c.rect(90, 131, 4, 1, '#fbfaf4');
  line(c, [91, 132], [91, 140], shade(cast.base, -0.12)); // the seam between the thighs
}

/** hip-spica-cast: the bar between the legs, joining the right leg cast to the left knee. */
function paintSpicaBar(c: Canvas, rightLeg: Leg): void {
  const r = shinOf(rightLeg);
  const wood = ramp('#b9935f');
  fillPart(c, mask().rect(r.x1 + 2, 143, 98 - r.x1, 4), wood);
  c.rect(r.x1 + 3, 143, 98 - r.x1 - 2, 1, wood.hi);
  for (const x of [r.x1 + 1, 96]) fillPart(c, mask().rect(x, 141, 3, 8), ramp('#e6e2d6')); // cast wrapped round each end
}

/** leg-cast-right (blue fiberglass, below the knee over the foot) or the right leg of a hip spica (white, the whole leg). */
function paintLegCast(c: Canvas, t: Tones, l: Leg, color: Hex, top: number, fiberglass: boolean): void {
  const { x0, x1 } = shinOf(l);
  const r = ramp(color);
  // toes peeking out at the front, then the cast over the leg and foot
  paintToes(c, t.skin, x0 - 1, x1 + 1, 176);
  const m = roundRect(x0 - 2, top, x1 - x0 + 5, 172 - top);
  m.or(roundRect(x0 - 3, 166, x1 - x0 + 7, 11));
  fillPart(c, m, r);
  // wraps of cast tape, slanting across
  for (let y = top + 4; y < 178; y += 5)
    for (let x = x0 - 1; x <= x1 + 1; x++) {
      const yy = y - Math.round(((x - x0) * 2) / (x1 - x0));
      if (m.has(x, yy + 1) && m.has(x, yy - 1)) {
        c.set(x, yy, r.dark, 0.8);
        c.set(x, yy + 1, r.light, 0.7);
      }
    }
  if (fiberglass) {
    // woven fiberglass texture
    m.each((x, y) => {
      if ((x + y * 2) % 4 === 0 && m.has(x - 1, y) && m.has(x + 1, y) && m.has(x, y + 1) && m.has(x, y - 1)) c.set(x, y, r.hi, 0.35);
    });
    c.rect(x0 - 1, top, x1 - x0 + 3, 2, '#ece6d6'); // padding rolled over the top edge
    c.rect(x0 - 1, top + 2, x1 - x0 + 3, 1, '#c9c2b0');
  }
  c.rect(x0 - 2, 176, x1 - x0 + 5, 1, shade(color, -0.3)); // front edge of the cast over the toes
}

/** leg-splint-right: a padded splint along the right leg, held on with a tan elastic wrap down over the foot. */
function paintSplint(c: Canvas, t: Tones, l: Leg): void {
  const { x0, x1 } = shinOf(l);
  paintToes(c, t.skin, x0 - 1, x1 + 1, 176);
  const m = roundRect(x0 - 2, 142, x1 - x0 + 5, 30);
  m.or(roundRect(x0 - 3, 166, x1 - x0 + 7, 11));
  paintWrap(c, m, '#c9a476', '#a07c52', 5, 6, 21);
  fillPart(c, roundRect(x0 - 3, 140, x1 - x0 + 7, 4), ramp('#f5f2ea'), { outline: 'soft' }); // cotton padding at the top
  c.rect(x0 - 2, 176, x1 - x0 + 5, 1, '#efe9db'); // padding at the toes
}

/** leg-rotated-right (hip fracture): the right leg shorter, the foot turned outward so the sock points to the side. */
function paintTurnedFoot(c: Canvas, l: Leg): void {
  const { x0, x1 } = shinOf(l);
  const sock = ramp(SOCK);
  // the foot lies on its outer edge pointing outward (toward the viewer's left), higher than the other foot
  const m = roundRect(x0 - 2, 163, x1 - x0 + 5, 9); // ankle cuff, raised (shorter leg)
  m.or(mask().ellipse(x0 - 1, 171, 10, 4).clipCols(x0 - 12, x1));
  m.or(roundRect(x0 - 2, 167, x1 - x0 + 5, 8));
  fillPart(c, m, sock);
  c.rect(x0 - 1, 165, x1 - x0 + 3, 1, shade(SOCK, -0.18)); // ribbed cuff
  c.rect(x0 - 1, 167, x1 - x0 + 3, 1, shade(SOCK, 0.18));
  for (let gx = x0 - 9; gx < x1; gx += 4) c.rect(gx, 173, 2, 1, '#f8f3e3'); // grip dots along the sole, now facing sideways
  c.set(x0 - 10, 170, sock.dark); // toes at the tip
  c.rect(x0 - 8, 176, x1 - x0 + 9, 1, '#000000', 0.15); // its shadow on the floor, short
}

/** podagra: bare right foot with the big-toe joint (first MTP, on the inner side toward the other foot) red, swollen and shiny. */
function paintPodagraFoot(c: Canvas, t: Tones, l: Leg): void {
  const { x0, x1 } = shinOf(l);
  const skin = ramp(t.skin);
  // ankle, then the top of the foot widening toward the toes; the swollen big-toe joint bulges out on the inner side
  const foot = mask().rect(x0 - 1, 163, x1 - x0 + 3, 5).rect(x0 - 2, 168, x1 - x0 + 5, 8);
  foot.or(mask().ellipse(x1 + 2, 173, 2.6, 2.6));
  c.rect(x0 - 4, 180, x1 - x0 + 10, 1, '#000000', 0.12); // shadow on the floor
  fillPart(c, foot, skin, { outline: 'soft', open: { top: true, bottom: true } });
  for (const dx of [2, 5, 8]) c.rect(x0 + dx, 170, 1, 4, skin.light, 0.7); // tendons on the top of the foot
  c.set(x0, 165, skin.dark); // ankle bones
  c.set(x1, 165, skin.dark);
  const [bl, br] = paintToes(c, t.skin, x0 - 2, x1 + 2, 176);
  // the big-toe joint (first MTP), at the base of the big toe: red, swollen, tense and shiny
  const red = onSkin(t, '#e2443a', 0.12);
  softSpot(c, foot, x1 + 1, 173, 6, 3.8, red, strength(t, 0.55, 0.15));
  softSpot(c, foot, x1 + 2, 173, 2.6, 2.2, shade(red, -0.15), strength(t, 0.4, 0.1));
  c.set(x1 + 1, 171, '#ffffff', 0.6); // shine of tight skin
  c.set(x1 + 2, 171, '#ffffff', 0.35);
  for (let x = bl; x <= br; x++) c.set(x, 176, red, strength(t, 0.35, 0.1)); // the base of the big toe pink too
}

/** afo-right: a plastic ankle-foot brace behind the right calf and under the foot, strapped on over the sock. */
function paintAfo(c: Canvas, l: Leg): void {
  const { x0, x1 } = shinOf(l);
  const shell = ramp('#eef0ea');
  // the leg's own edges, row by row (calves may bulge), so the shell hugs it
  const leg = skinMask(c, l, 143, 166);
  const edge = (y: number): [number, number] => {
    let a = x0;
    let b = x1;
    for (let x = x0 - 6; x <= x1 + 6; x++)
      if (leg.has(x, y)) {
        a = Math.min(a, x);
        b = Math.max(b, x);
      }
    return [a, b];
  };
  // the shell's edges show on both sides of the calf, cup the heel and run under the foot as a footplate
  const sides = mask().rect(x0 - 3, 167, 2, 12).rect(x1 + 2, 167, 2, 12);
  for (let y = 144; y <= 166; y++) {
    const [a, b] = edge(y);
    sides.rect(a - 2, y, 2, 1).rect(b + 1, y, 2, 1);
  }
  fillPart(c, sides, shell, { outline: 'soft' });
  fillPart(c, mask().rect(x0 - 3, 178, x1 - x0 + 7, 3), shell, { outline: 'soft' });
  c.rect(x0 - 2, 178, x1 - x0 + 5, 1, shell.hi);
  // velcro straps across the front: below the knee and over the ankle
  const strap = ramp('#3b4a68');
  for (const y of [147, 164]) {
    const [a, b] = edge(y + 1);
    fillPart(c, mask().rect(a - 2, y, b - a + 5, 3), strap, { outline: 'soft' });
    c.rect(a - 1, y + 1, b - a + 3, 1, strap.light);
    c.rect(b - 1, y, 2, 3, '#b8c1c8'); // D-ring
  }
}

/** crutches: a pair of underarm crutches leaning against the bed on the patient's left. */
function paintCrutches(c: Canvas): void {
  const metal = ramp('#aeb8c0');
  const rubber = ramp('#3f454c');
  for (const ox of [0, 9]) {
    const lean = (y: number) => Math.round(((y - 76) * 4) / 104); // the feet stand out a little from the bed
    const top = 76;
    const join = 146;
    const at = (x: number, y: number): [number, number] => [x + ox + lean(y), y];
    // two side rails from the underarm pad down to where they join, then a single leg
    for (const [ax, bx] of [[140, 144], [148, 146]]) {
      line(c, at(ax, top + 3), at(bx, join), metal.base);
      line(c, at(ax + 1, top + 3), at(bx + 1, join), metal.dark);
    }
    line(c, at(145, join), at(145, 177), metal.base);
    line(c, at(146, join), at(146, 177), metal.dark);
    for (let y = 152; y < 172; y += 5) c.set(...at(145, y), metal.outline); // adjustment holes
    fillPart(c, roundRect(...at(138, top), 12, 4), rubber); // underarm pad
    c.rect(...at(140, top + 1), 7, 1, rubber.hi);
    fillPart(c, roundRect(...at(141, 114), 7, 3), rubber); // hand grip
    fillPart(c, roundRect(...at(144, 177), 4, 4), rubber); // rubber tip
  }
  c.rect(146, 181, 22, 1, '#000000', 0.15);
}
