import { Canvas, Mask, blend, ramp, seeded, shade, type Hex, type Ramp } from '../../character/paint';
import { O2_TUBE, TAPE, WHITE, type HairTones, type Painter, type Tones } from '../common';
import { CX, M, mask } from '../draw';
import { curve, fillPart2, fillPartFlat, gauze, hose, swell, tapeFill, tube } from './neck';

// Head finding overlays (upper layer): things worn on or added to the head, drawn over the plain head
// and hair from body-head.ts. Drawn natively at full size on the painter's canvas (geometry at the top
// of draw.ts: head x 76-107, y 21-57, ears x 72-78 / 105-111, eyes y 35-39, nose x 89-94 y 38-47,
// mouth x 87-96 y 49-52). A bowed or tilted head is moved afterwards by moveHead() in body-head.ts, so
// everything here is drawn on the plain, upright head.
// Hooks, called by body-upper.ts in this order:
//   paintHeadAfterFace   (notes whether the ears show, for the hearing aids)
//   paintHeadAfterHair   frontal-balding, unkempt (hair tufts), facial-soot (singed fringe),
//                        parotid-swelling, head-bandage, phototherapy-eye-shields, hearing-aid-right,
//                        hearing-aid-left (these last three sit over the hair, as they are worn)
//   paintTubesAndMasks   ng-tube, face-mask, surgical-mask, nippv-mask, psg-sensors, cpap-mask,
//                        nasal-packing, endotracheal-tube, nasal-cannula
// Oxygen tubing (nasal-cannula, face-mask) ends at (66, 112), where findings/equipment.ts takes it to the wall.

type Pt = [number, number];

/** Set by paintHeadAfterFace: the ears are drawn (a hijab hides them, and the hearing aids with them). */
let earsShow = true;

/** Hook: right after the face (before the hair). */
export function paintHeadAfterFace(face: Painter, f: ReadonlySet<string>): void {
  earsShow = earsVisible(face.canvas, f);
}

/** Hook: right after the hair on top of the head. */
export function paintHeadAfterHair(head: Painter, t: Tones, f: ReadonlySet<string>, style: string, hair: HairTones): void {
  const c = head.canvas;
  const hr = ramp(hair.hair);
  if (f.has('frontal-balding')) paintFrontalBalding(c, t, style, hr);
  if (f.has('unkempt')) paintUnkemptHair(c, hr);
  if (f.has('facial-soot')) paintSingedFringe(c, hr);
  if (f.has('parotid-swelling')) paintParotids(c, t, f.has('moon-face'), earsShow);
  if (f.has('head-bandage')) paintHeadBandage(c);
  if (f.has('phototherapy-eye-shields')) paintEyeShields(c);
  if (earsShow) {
    const ear = f.has('moon-face') ? 73 : 75;
    if (f.has('hearing-aid-right')) paintHearingAid(c, ear, false);
    if (f.has('hearing-aid-left')) paintHearingAid(c, ear, true);
  }
}

/** Hook: last thing on the upper layer: tubes and masks on the face. */
export function paintTubesAndMasks(face: Painter, _body: Painter, f: ReadonlySet<string>): void {
  const c = face.canvas;
  if (f.has('ng-tube')) paintNgTube(c);
  if (f.has('face-mask')) paintFaceMask(c, f.has('laryngectomy-stoma'));
  if (f.has('surgical-mask')) paintSurgicalMask(c);
  if (f.has('nippv-mask')) paintNippvMask(c);
  if (f.has('psg-sensors')) paintPsgSensors(c);
  if (f.has('cpap-mask')) paintCpapMask(c);
  if (f.has('nasal-packing')) paintNasalPacking(c);
  if (f.has('endotracheal-tube')) paintBreathingTube(c);
  if (f.has('nasal-cannula')) paintNasalCannula(c);
}

// ---- small helpers -----------------------------------------------------------------------------

function hexAt(c: Canvas, x: number, y: number): string {
  const i = (y * c.w + x) * 4;
  if (c.data[i + 3] === 0) return '';
  return '#' + [0, 1, 2].map((k) => c.data[i + k].toString(16).padStart(2, '0')).join('');
}

/** True where the pixel is one of the hair's own colours (so headwear, skin and background are left alone). */
function isHair(c: Canvas, x: number, y: number, r: Ramp): boolean {
  const h = hexAt(c, x, y);
  return h !== '' && [r.hi, r.light, r.base, r.dark, r.outline].includes(h);
}

/** The ears are drawn when the ear's edge and its inner fold have the same shade and the middle differs. */
function earsVisible(c: Canvas, f: ReadonlySet<string>): boolean {
  const ear = f.has('moon-face') ? 73 : 75;
  const rim = hexAt(c, ear - 3, 40);
  return rim !== '' && rim === hexAt(c, ear, 39) && hexAt(c, ear, 40) !== rim;
}

/** Clear plastic in a shape: a faint tint, a rim, and a shine on the upper left. */
function clearPlastic(c: Canvas, m: Mask, tint: Hex, rim: Hex, rimShade: Hex): void {
  m.each((x, y) => {
    const out = (dx: number, dy: number) => !m.has(x + dx, y + dy);
    if (out(-1, 0) || out(0, -1)) c.set(x, y, rim, 0.9);
    else if (out(1, 0) || out(0, 1)) c.set(x, y, rimShade, 0.9);
    else if (out(2, 0) || out(0, 2)) c.set(x, y, rimShade, 0.35);
    else c.set(x, y, tint, 0.22);
  });
}

/** A symmetric shape centred on the face: half-width `half(y)` for each row y0..y1. */
function faceShape(y0: number, y1: number, half: (y: number) => number): Mask {
  const m = mask();
  for (let y = y0; y <= y1; y++) {
    const h = Math.round(half(y));
    if (h > 0) m.rect(92 - h, y, h * 2, 1);
  }
  return m;
}

/** A strap or elastic: a line `w` pixels thick, lit on top. */
function strap(c: Canvas, pts: Pt[], hex: Hex, w = 2): void {
  for (const [x, y] of curve(pts)) {
    c.set(x, y, shade(hex, 0.25));
    for (let k = 1; k < w; k++) c.set(x, y + k, hex);
  }
}

// ---- after the hair ----------------------------------------------------------------------------

/** frontal-balding: the hairline receded far back: bare, shiny scalp over the front and top, hair left at the sides. */
function paintFrontalBalding(c: Canvas, t: Tones, style: string, hr: Ramp): void {
  let hasHair = false;
  for (let x = 86; x <= 97; x++) if (isHair(c, x, 23, hr)) hasHair = true;
  if (!hasHair) return; // bald already, or the head is covered
  const pad = style === 'buzz' ? 0.5 : ['curly', 'afro'].includes(style) ? 2 : ['bun', 'ponytail', 'braids', 'locs'].includes(style) ? 1 : 1.5;
  const bare = mask().ellipse(CX, 38, 16 + pad, 17 + pad).clipRows(0, 31);
  for (let y = 24; y <= 31; y++) {
    const keep = 13.5 - (y - 24) * 0.55; // the hair at the temples comes further in lower down
    for (let x = 70; x < 114; x++) if (Math.abs(x + 0.5 - CX - 0.5) > keep) bare.put(x, y, false);
  }
  const skin = ramp(t.skin);
  const whole = bare.clone().or(mask().ellipse(CX, 38, 16, 17)).or(mask().rect(76, 38, 32, 10));
  const out = (x: number, y: number) => !whole.has(x, y);
  bare.each((x, y) => {
    if (out(x, y - 1) || out(x - 1, y) || out(x + 1, y)) return c.set(x, y, skin.outline);
    let dark = false;
    for (let k = 1; k <= 3; k++) if (out(x + k, y)) dark = true;
    const light = out(x - 2, y) || out(x, y - 2);
    c.set(x, y, dark && !light ? skin.dark : light && !dark ? skin.light : t.skin);
  });
  // shine on the bare scalp
  c.rect(84, 23, 6, 1, skin.hi, 0.8);
  c.rect(83, 24, 4, 1, skin.hi, 0.5);
  // a soft, thinning edge where the hair starts
  const rnd = seeded(7);
  bare.each((x, y) => {
    if (y < 24) return;
    const nearHair = [-1, 1].some((d) => !bare.has(x + d, y) && whole.has(x + d, y));
    if (nearHair && rnd() < 0.7) c.set(x, y, blend(t.skin, hr.dark, 0.45));
  });
}

/** unkempt: uncombed hair with stray tufts sticking out all round. */
function paintUnkemptHair(c: Canvas, hr: Ramp): void {
  const rnd = seeded(23);
  for (const deg of [-168, -140, -116, -96, -74, -50, -22, 4, 176]) {
    // walk out from the middle of the head to the edge of the hair
    const a = (deg * Math.PI) / 180;
    let ex = -1;
    let ey = -1;
    for (let s = 0; s < 40; s += 0.5) {
      const x = Math.round(CX + Math.cos(a) * s);
      const y = Math.round(38 + Math.sin(a) * s);
      if (!c.filled(x, y)) break;
      ex = x;
      ey = y;
    }
    if (ex < 0 || !isHair(c, ex, ey, hr)) continue; // no hair at that edge (bald, ear or headwear)
    for (let k = 0; k < 3; k++) {
      const b = a + (rnd() - 0.5) * 0.9;
      const len = 3 + Math.floor(rnd() * 3);
      const bend = (rnd() - 0.5) * 0.5;
      for (let i = 1; i <= len; i++) {
        const ang = b + bend * i;
        const x = Math.round(ex + Math.cos(ang) * i);
        const y = Math.round(ey + Math.sin(ang) * i);
        c.set(x, y, i === len ? hr.base : hr.dark);
      }
    }
  }
  // a few strands lying the wrong way across the hair
  for (let i = 0; i < 7; i++) {
    const x0 = 78 + Math.floor(rnd() * 27);
    const y0 = 20 + Math.floor(rnd() * 8);
    const dir = rnd() < 0.5 ? -1 : 1;
    for (let k = 0; k < 4; k++) if (isHair(c, x0 + k * dir, y0 + (k >> 1), hr)) c.set(x0 + k * dir, y0 + (k >> 1), k % 2 ? hr.light : hr.dark);
  }
}

/** facial-soot: the front of the hair singed: charred, frizzled tips along the fringe. */
function paintSingedFringe(c: Canvas, hr: Ramp): void {
  const rnd = seeded(31);
  for (let x = 78; x <= 105; x++) {
    let edge = -1;
    for (let y = 36; y >= 22; y--) {
      if (isHair(c, x, y, hr)) {
        edge = y;
        break;
      }
    }
    if (edge < 25) continue;
    // scorched, frizzled tips: rusty brown crinkles and grey ash, lighter than the hair so they show on dark hair too
    const r = rnd();
    c.set(x, edge, r < 0.45 ? '#8a5a32' : r < 0.7 ? '#1a1412' : '#a89f92');
    if (rnd() < 0.55) c.set(x, edge + 1, rnd() < 0.6 ? '#a8733e' : '#9a948a', 0.9);
    if (rnd() < 0.25) c.set(x + (rnd() < 0.5 ? -1 : 1), edge + 2, '#7d5a3c', 0.8); // a curled, crisped end
    if (rnd() < 0.3) c.set(x, edge - 1, '#5a3c26');
  }
}

/** parotid-swelling: puffy swelling of both cheeks in front of and below the ears, over the angle of the jaw. */
function paintParotids(c: Canvas, t: Tones, moon: boolean, ears: boolean): void {
  const skin = ramp(t.skin);
  const shift = moon ? -2 : 0;
  const head = mask().ellipse(CX, 38, 16, 17).rect(76 + shift, 38, 32 - 2 * shift, 12);
  head.rows(48, [[76, 107], [77, 106], [77, 106], [78, 105], [79, 104], [80, 103], [82, 101], [84, 99], [86, 97], [88, 95]]);
  for (const side of [0, 1]) {
    const X = (x: number) => (side ? M(x) : x);
    const bulge = mask().ellipse(X(78 + shift), 48.5, 4, 6.2);
    if (!ears) bulge.and(mask().ellipse(CX, 41, 13.5, 15.5)); // a hijab: only the part inside the face opening shows
    swell(c, bulge, head, skin);
    // a soft crease where the swelling meets the cheek, and the light on its outer curve
    for (let y = 46; y <= 52; y++) c.set(X(81 + shift) + (side ? -1 : 0), y, skin.dark, 0.35);
    c.rect(Math.min(X(75 + shift), X(76 + shift)), 45, 2, 3, side ? skin.base : skin.light, 0.8);
    if (side) for (let y = 42; y < 56; y++) for (let x = 101; x < 112; x++) if (bulge.has(x, y)) c.tint(x, y, skin.dark, 0.3);
  }
}

/** head-bandage: white gauze wrapped around the head above the ears, with an overlap, a taped end and a spot of blood. */
function paintHeadBandage(c: Canvas): void {
  const band = mask();
  for (let x = 72; x <= 111; x++) {
    const u = (x + 0.5 - CX - 0.5) / 17.5;
    const top = Math.round(23 + 6.5 * u * u);
    const bottom = Math.round(30 + 5 * u * u);
    band.rect(x, top, 1, bottom - top + 1);
  }
  band.and(mask().ellipse(CX, 38, 18, 19));
  gauze(c, band, 3, '#f6f7f8');
  // the edge of the next turn of gauze, running across at a slant
  for (const [x, y] of curve([[96, 23], [93, 27], [90, 31]])) {
    if (!band.has(x, y)) continue;
    c.set(x, y, '#c4ccd3');
    c.set(x - 1, y, '#ffffff');
  }
  // a little blood soaked through on the patient's right (viewer's left)
  for (const [x, y, a] of [[82, 26, 0.5], [83, 26, 0.6], [81, 27, 0.45], [82, 27, 0.9], [83, 27, 0.75], [84, 27, 0.4], [82, 28, 0.5], [83, 28, 0.45]] as [number, number, number][]) {
    c.set(x, y, '#b4473f', a);
  }
  // tape holding the end, and a short loose tail on the patient's left
  tapeFill(c, mask().rect(103, 27, 3, 6));
  const tail = mask().rows(32, [[106, 108], [106, 108], [107, 109], [107, 109], [108, 109]]);
  fillPart2(c, tail, { ...ramp('#f2f4f6'), outline: '#b8c2ca' }, 0);
}

/** phototherapy-eye-shields: two soft padded shields over the closed eyes, held by a band around the head. */
function paintEyeShields(c: Canvas): void {
  const bandR = ramp('#a9c4e4');
  const band = mask().rect(72, 34, 40, 6).and(mask().ellipse(CX, 37, 20, 12));
  fillPart2(c, band, bandR, 0);
  c.rect(73, 35, 38, 1, bandR.hi, 0.6);
  const padR = ramp('#3a4c78');
  for (const side of [0, 1]) {
    const X = (x: number) => (side ? M(x) : x);
    const pad = mask().ellipse(X(84.5), 37, 6, 4.6);
    fillPart2(c, pad, padR, 1);
    // soft felt: a little speckle and a highlight on the padding
    const rnd = seeded(side + 3);
    pad.each((x, y) => {
      if (rnd() < 0.18 && pad.has(x - 1, y) && pad.has(x + 1, y) && pad.has(x, y - 1) && pad.has(x, y + 1)) c.set(x, y, padR.light, 0.7);
    });
    c.rect(X(84.5) - 3, 34, 4, 1, padR.light);
    c.set(X(84.5) - 4, 35, padR.light);
  }
}

/** A behind-the-ear hearing aid: a beige case curving over the back of the ear, a clear tube into the ear canal. */
function paintHearingAid(c: Canvas, ear: number, left: boolean): void {
  const X = (x: number) => (left ? M(x) : x);
  const r = ramp('#cbb596');
  const body = mask().ellipse(X(ear - 3.3), 38.5, 1.9, 5).ellipse(X(ear - 2.5), 34.5, 1.8, 1.6);
  fillPart2(c, body, r, 0);
  c.set(X(ear - 3), 35, r.hi);
  c.set(X(ear - 4), 37, r.hi, 0.7);
  c.set(X(ear - 2), 33, '#7a6a55'); // the microphone opening on top
  // clear tube over the top of the ear, down into the canal, ending in a small dome
  for (const [x, y] of curve([[ear - 1, 32], [ear + 1, 32], [ear + 2, 34], [ear + 2, 37], [ear + 1, 39]])) {
    c.set(X(x), y, '#f4fbfd', 0.9);
    c.set(X(x) + (left ? -1 : 1), y, '#9fb6be', 0.7);
  }
  c.set(X(ear + 1), 40, '#7c6b5c');
  c.set(X(ear), 40, '#a08e7a');
}

// ---- tubes and masks ---------------------------------------------------------------------------

/** ng-tube: a thin tube out of the patient's left nostril, taped to the nose and the cheek, over the shoulder. */
function paintNgTube(c: Canvas): void {
  tube(c, [[94, 46], [96, 48], [100, 49], [103, 51], [104, 55], [106, 59], [110, 63], [115, 66], [120, 68]], '#ece5bd', '#b7aa76');
  // tape on the nose: a strip down the nose, its split end wrapped round the tube
  tapeFill(c, mask().rect(90, 41, 5, 4).put(90, 41, false).put(94, 41, false));
  c.set(93, 45, shade(TAPE, -0.12));
  c.set(94, 45, shade(TAPE, -0.12));
  // tape holding it on the cheek
  tapeFill(c, mask().rect(99, 47, 4, 4));
  c.set(100, 48, '#ffffff', 0.5);
}

/** face-mask: a non-rebreather: clear mask over nose and mouth with side valves, a reservoir bag below the chin, oxygen tubing. */
function paintFaceMask(c: Canvas, keepNeckClear: boolean): void {
  const dx = keepNeckClear ? -10 : 0; // with a stoma in the neck, the bag hangs to one side so the stoma shows
  const shape = faceShape(37, 59, (y) => (y <= 45 ? 2.5 + (y - 37) * 0.85 : y <= 53 ? 10 : 10 - (y - 53) ** 2 * 0.18));
  clearPlastic(c, shape, '#dff3f8', '#a9cdd8', '#7fa7b5');
  // shine on the plastic, the metal nose clip and a little fog from breathing
  for (let y = 41; y <= 49; y++) c.set(85 + Math.max(0, 45 - y) * 0.5, y, '#ffffff', 0.55);
  c.rect(89, 38, 6, 1, '#c3ccd3');
  c.rect(88, 52, 8, 2, '#ffffff', 0.2);
  // one-way valves on the sides of the mask
  for (const side of [0, 1]) {
    const X = (x: number) => (side ? M(x) : x);
    fillPartFlat(c, mask().ellipse(X(83.5), 49.5, 1.9, 1.9), '#e3e9ec');
    c.set(X(83), 49, '#7d8b96');
    // elastic strap back to the ear
    strap(c, [[X(83), 45], [X(79), 43], [X(76), 42]], '#7fb3a3', 1);
  }
  // the clear connector down to the reservoir bag
  for (const [x, y] of curve([[91, 59], [91, 62], [91 + dx * 0.6, 64], [91 + dx, 66]])) {
    c.set(x - 1, y, '#8ec3a8', 0.9);
    c.rect(x, y, 2, 1, '#d9f1e3', 0.55);
    c.set(x + 2, y, '#6ea58a', 0.9);
  }
  // oxygen tubing joins at the bag, then runs down to the wall
  tube(c, [[89 + dx, 66], [84 + dx, 69], [78 + dx / 2, 77], [72, 90], [68, 102], [66, 112]], O2_TUBE, '#88bfb1');
  // reservoir bag: soft green plastic, puffed up, with creases
  const bagR = ramp('#bfe6cf');
  const bag = mask().rect(86, 66, 12, 15).rect(84, 68, 16, 11).rect(85, 67, 14, 13).shift(dx, 0);
  fillPart2(c, bag, bagR, 1);
  c.rect(88 + dx, 65, 8, 2, bagR.dark);
  c.rect(86 + dx, 68, 3, 4, bagR.hi, 0.8);
  for (const [x, y0, y1] of [[90, 70, 77], [95, 69, 74], [93, 75, 78]]) for (let y = y0; y <= y1; y++) c.set(x + dx, y, bagR.dark, 0.7);
}

/** surgical-mask: a pale blue pleated mask over nose and mouth, a wire across the nose, loops to the ears. */
function paintSurgicalMask(c: Canvas): void {
  const r = ramp('#b9d6ea');
  const shape = faceShape(39, 56, (y) => (y === 39 ? 4 : y === 40 ? 9 : y <= 52 ? 12.5 : y === 53 ? 11 : y === 54 ? 10 : y === 55 ? 8 : 5));
  fillPart2(c, shape, r, 1);
  // bound top edge with the nose wire, and three pleats
  for (let x = 80; x < 104; x++) for (let y = 39; y < 44; y++) if (shape.has(x, y) && !shape.has(x, y - 1)) c.set(x, y + 1, '#eef5fa');
  c.rect(87, 40, 10, 1, '#ffffff');
  for (const y of [44, 48, 52]) {
    for (let x = 80; x < 104; x++) {
      if (!shape.has(x - 1, y) || !shape.has(x + 1, y)) continue;
      c.set(x, y, r.dark);
      c.set(x, y + 1, r.hi, 0.8);
    }
  }
  // ear loops
  for (const side of [0, 1]) {
    const X = (x: number) => (side ? M(x) : x);
    strap(c, [[X(80), 42], [X(77), 40], [X(75), 39]], '#e6edf2', 1);
    strap(c, [[X(80), 52], [X(77), 48], [X(75), 45]], '#e6edf2', 1);
    c.set(X(80), 42, '#9fb9cc');
    c.set(X(80), 52, '#9fb9cc');
  }
}

/** nippv-mask: a BiPAP mask: a snug, gray-cushioned mask over nose AND mouth, four head straps, a wide hose (no bag). */
function paintNippvMask(c: Canvas): void {
  const shape = faceShape(35, 57, (y) => (y <= 45 ? 2.5 + (y - 35) * 0.8 : y <= 52 ? 10.5 : 10.5 - (y - 52) * 1.1));
  // head straps first, so the mask sits on them
  for (const side of [0, 1]) {
    const X = (x: number) => (side ? M(x) : x);
    strap(c, [[X(84), 42], [X(80), 41], [X(76), 39], [X(72), 37]], '#3d4a56');
    strap(c, [[X(83), 53], [X(79), 51], [X(75), 49], [X(72), 48]], '#3d4a56');
  }
  // thick gray silicone cushion all round, a clear shell inside
  const inner = faceShape(37, 55, (y) => (y <= 45 ? 1 + (y - 37) * 0.8 : y <= 52 ? 8.5 : 8.5 - (y - 52) * 1.4));
  fillPart2(c, shape.clone().minus(inner), ramp('#8a99a5'), 0);
  clearPlastic(c, inner, '#d6ecf2', '#c4d6de', '#9fb3bf');
  for (let y = 40; y <= 48; y++) c.set(86 + Math.max(0, 44 - y) * 0.5, y, '#ffffff', 0.5);
  // strap clips on the mask
  for (const side of [0, 1]) {
    const X = (x: number) => (side ? M(x) : x);
    fillPartFlat(c, mask().rect(Math.min(X(82), X(84)), 41, 3, 2), '#9aa7b1');
    fillPartFlat(c, mask().rect(Math.min(X(81), X(83)), 52, 3, 2), '#9aa7b1');
  }
  // elbow connector at the front and the wide ribbed hose down to the machine beside the bed
  hose(c, [[91.5, 55], [92, 64], [90, 72], [82, 82], [72, 92], [64, 98]], 6, ramp('#b8c4cc'), 2);
  fillPartFlat(c, mask().ellipse(91.5, 51.5, 3.4, 3.4), '#8e9ca6');
  c.set(90, 50, '#dfe7ec');
  c.rect(90, 55, 4, 3, '#7a8893');
}

/** cpap-mask: a small nasal CPAP mask over the nose only (mouth uncovered), a forehead rest, head straps, a slim hose. */
function paintCpapMask(c: Canvas): void {
  const shape = faceShape(35, 48, (y) => (y <= 44 ? 1.5 + (y - 35) * 0.6 : 7));
  // forehead rest with its own strap, then lower straps passing under the ears
  for (const side of [0, 1]) {
    const X = (x: number) => (side ? M(x) : x);
    strap(c, [[X(87), 29], [X(83), 27], [X(79), 26], [X(76), 27]], '#3d4a56');
    strap(c, [[X(86), 45], [X(81), 46], [X(76), 47], [X(73), 47]], '#3d4a56');
  }
  for (let y = 30; y < 36; y++) {
    c.set(91, y, '#8e9ca6');
    c.set(92, y, '#6b7c89');
  }
  fillPartFlat(c, mask().rect(87, 28, 10, 3).put(87, 28, false).put(96, 28, false), '#7a8c99');
  // the nasal mask: gray cushion on the face, clear shell
  const inner = faceShape(37, 47, (y) => (y <= 44 ? 0.5 + (y - 37) * 0.6 : 5.5));
  fillPart2(c, shape.clone().minus(inner), ramp('#7a8c99'), 0);
  clearPlastic(c, inner, '#d6ecf2', '#c4d6de', '#9fb3bf');
  c.set(89, 42, '#ffffff', 0.6);
  // swivel elbow at the front, then the slim hose down past the chin to the machine
  tube(c, [[91, 48], [91, 55], [91, 63], [89, 70], [82, 80], [73, 90], [65, 98]], '#c9d3da', '#8e9ca6');
  tube(c, [[92, 48], [92, 55], [92, 63], [90, 70], [83, 80], [74, 90], [66, 98]], '#b8c4cc', '#8e9ca6');
  fillPartFlat(c, mask().rect(89, 47, 5, 3), '#9aa7b1');
}

/** psg-sensors: small taped electrodes on the forehead, beside the eyes and on the chin, wires running up over the head. */
function paintPsgSensors(c: Canvas): void {
  const pads: { at: Pt; wire: Pt[]; color: Hex }[] = [];
  for (const side of [0, 1]) {
    const X = (x: number) => (side ? M(x) : x);
    pads.push(
      { at: [X(85), 24], wire: [[X(85), 23], [X(86), 21], [X(88), 19]], color: side ? '#3a3f47' : '#c94a4a' },
      { at: [X(79), 38], wire: [[X(78), 37], [X(76), 32], [X(77), 26], [X(81), 21], [X(84), 19]], color: side ? '#3d6fb6' : '#c94a4a' },
      { at: [X(87), 55], wire: [[X(86), 55], [X(82), 54], [X(78), 51], [X(75), 47]], color: '#5d6a76' },
    );
  }
  for (const { wire, color } of pads) for (const [x, y] of curve(wire)) c.set(x, y, color);
  for (const { at, color } of pads) {
    const [x, y] = at;
    const disc = mask().ellipse(x + 0.5, y + 0.5, 2.3, 2.3);
    fillPart2(c, disc, { ...ramp('#f4f1e8'), outline: '#b3aa96' }, 0);
    c.rect(x, y, 2, 2, '#a3acb4'); // the metal cup under the tape
    c.set(x, y, '#d9dee2');
    c.set(x + 1, y - 1, color);
  }
}

/** nasal-packing: gauze packed into the patient's right nostril, and a gauze drip pad taped under the nose. */
function paintNasalPacking(c: Canvas): void {
  c.set(89, 46, WHITE);
  c.set(90, 46, '#d3dae0');
  c.set(89, 45, '#e6ebee', 0.8);
  // tape across the cheeks, then the folded pad over the upper lip
  for (const side of [0, 1]) {
    const X = (x: number) => (side ? M(x) : x);
    tapeFill(c, mask().rect(Math.min(X(80), X(87)), 47, 8, 2));
  }
  gauze(c, mask().rect(87, 46, 10, 4), 5);
  for (const [x, y, a] of [[91, 47, 0.45], [92, 47, 0.6], [91, 48, 0.7], [92, 48, 0.85], [93, 48, 0.4]] as [number, number, number][]) c.set(x, y, '#b8443a', a);
}

/** endotracheal-tube: a clear tube out of the mouth, taped across the lip, its pilot balloon, and ribbed ventilator
 * tubing running off over the patient's right shoulder (above a neck line, if there is one). Eyes closed: face.ts. */
function paintBreathingTube(c: Canvas): void {
  // the tube out of the mouth, with a depth mark
  for (let y = 48; y <= 56; y++) {
    c.set(89, y, '#b9d3e0');
    c.set(90, y, '#eef7fb');
    c.set(91, y, '#d4e7f0');
    c.set(92, y, '#8fb0c2');
  }
  c.rect(89, 53, 4, 1, '#2b3440', 0.8);
  // tape: across the upper lip from cheek to cheek, and wrapped round the tube
  const tape = mask().rect(80, 47, 24, 2).rect(87, 49, 7, 2);
  tapeFill(c, tape);
  c.rect(81, 47, 22, 1, '#fffaf0', 0.6);
  // pilot balloon line and its little balloon
  for (const [x, y] of curve([[93, 51], [96, 54], [98, 58], [99, 61]])) c.set(x, y, '#d8e8f0');
  fillPartFlat(c, mask().ellipse(99.5, 63.5, 1.7, 2.3), '#a8d6f0');
  c.set(99, 66, '#e9eef1');
  // ventilator circuit: corrugated tubing out to the side, then the connector and elbow on the tube
  hose(c, [[89, 59], [82, 59], [74, 60], [64, 63], [54, 67], [46, 71]], 6, ramp('#8fb4d9'), 2);
  fillPartFlat(c, mask().rect(88, 56, 6, 3), '#e6edf1');
  c.rect(88, 58, 6, 1, '#4a7fb0');
  fillPartFlat(c, mask().rect(87, 59, 7, 3), '#b7c3cc');
}

/** nasal-cannula: prongs in both nostrils, the tubing over both ears, joined at a slider under the chin, down to the wall. */
function paintNasalCannula(c: Canvas): void {
  const light = O2_TUBE;
  const dark = '#88bfb1';
  // the tube runs down the chest first, so the loops sit on top of it
  tube(c, [[91, 63], [90, 69], [83, 80], [74, 94], [69, 104], [66, 112]], light, dark);
  for (const side of [0, 1]) {
    const X = (x: number) => (side ? M(x) : x);
    const flip = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [X(x), y]);
    // across the cheek and up over the ear
    tube(c, flip([[87, 47], [83, 46], [79, 44], [77, 40], [76, 36], [74, 33], [72, 34]]), light, dark);
    // from behind the ear lobe, along the jaw to the slider
    tube(c, flip([[72, 45], [74, 50], [78, 54], [84, 58], [89, 61]]), light, dark);
  }
  // the piece under the nose with its two prongs
  c.rect(87, 47, 10, 1, light);
  c.rect(87, 48, 10, 1, dark);
  c.set(89, 46, light);
  c.set(94, 46, light);
  // slider under the chin
  fillPartFlat(c, mask().rect(89, 60, 6, 3), '#9fd8c9');
}
