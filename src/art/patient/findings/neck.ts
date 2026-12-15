import { Canvas, Mask, blend, ramp, seeded, shade, type Hex, type Ramp } from '../../character/paint';
import { GAUZE_SHADE, GOWN, TAPE, WHITE, type Painter, type Tones } from '../common';
import { CX, M, mask, mirrored } from '../draw';

// Neck finding overlays (upper layer). Drawn natively at full size on the painter's canvas (the
// geometry is listed at the top of draw.ts: neck x 84-99, y 52-67; the gown's V neckline shows skin
// down to y 75). The neck stays put when the head bows or tilts (moveHead in body-head.ts only moves
// what is above y 57).
// Hooks, called by body-upper.ts:
//   paintNeckFindings   right after the plain neck (the head is drawn after, so the chin covers the top):
//                       jvd, thin-wasted (tendons, collarbones), thyroid-nodule-right, goiter, retractions,
//                       acanthosis-nigricans, webbed-neck, head-tilt (tight neck muscle), rash-maculopapular,
//                       urticaria, central-line-site-red, port-right, central-line-right, dialysis-catheter
//   paintNeckOverFace   after the face and head extras, before the hair: rash-trunk,
//                       hypopigmented-macules-trunk (neck patches), neck-lymph-nodes, cervical-collar,
//                       laryngectomy-stoma, neck-dressing-left
// The small drawing helpers at the bottom (curve, tube, hose, swell...) are shared with findings/head.ts.

/** The skin of the neck and of the gown's V neckline (see paintNeck and the neckline in body-upper.ts). */
function neckSkin(): Mask {
  const m = mask().rect(84, 52, 16, 16);
  for (let y = 66; y < 76; y++) {
    const half = Math.max(1, 8 - Math.floor((y - 66) * 0.8));
    m.rect(92 - half, y, half * 2, 1);
  }
  return m;
}

/** Hook: right after the plain neck. */
export function paintNeckFindings(p: Painter, t: Tones, f: ReadonlySet<string>): void {
  const c = p.canvas;
  const skin = ramp(t.skin);
  const neck = neckSkin();
  if (f.has('jvd')) paintJvd(c, t, skin);
  if (f.has('thin-wasted')) paintWastedNeck(c, skin);
  if (f.has('thyroid-nodule-right')) {
    // a single round lump low on the patient's right side of the neck (viewer's left)
    swell(c, mask().ellipse(87.5, 62, 3.6, 3.2), mask(), skin, 1);
    c.rect(86, 60, 2, 1, skin.hi, 0.9);
    c.set(85, 61, skin.hi, 0.6);
  }
  if (f.has('goiter')) {
    // smooth swelling across the lower front of the neck: two lobes joined in the middle, wider than the neck
    const g = mask().ellipse(87, 62, 4.8, 4.2).ellipse(96, 62, 4.8, 4.2).rect(88, 59, 8, 6);
    swell(c, g, mask().rect(84, 52, 16, 14), skin, 2);
    for (let y = 61; y <= 64; y++) c.set(92, y, skin.dark, 0.35); // faint dip between the lobes
    c.rect(85, 59, 3, 1, skin.hi, 0.7);
    c.rect(94, 59, 2, 1, skin.hi, 0.5);
  }
  if (f.has('retractions')) {
    // skin sucked in above the breastbone and above both collarbones
    hollow(c, 91.5, 65.5, 3.2, 2.2, skin);
    hollow(c, 86.5, 64.5, 2.6, 1.4, skin);
    hollow(c, M(86.5), 64.5, 2.6, 1.4, skin);
  }
  if (f.has('acanthosis-nigricans')) paintAcanthosis(c, t, neck);
  if (f.has('webbed-neck')) paintWebbedNeck(c, skin, neck);
  if (f.has('head-tilt')) {
    // the tight neck muscle (sternocleidomastoid) on the side the head tilts toward: a lit ridge from
    // behind the patient's left ear (viewer's right) down to the breastbone
    const path = curve([[100, 53], [98, 58], [96, 62], [93, 66]]);
    for (const [x, y] of path) {
      c.set(x - 1, y, skin.hi, 0.85);
      c.set(x, y, skin.light);
      c.set(x + 1, y, skin.dark, 0.8);
      c.set(x + 2, y, skin.dark, 0.4);
    }
  }
  if (f.has('rash-maculopapular')) {
    // many small red spots and blotches, some running together
    const rnd = seeded(61);
    for (let i = 0; i < 26; i++) {
      const x = 84 + Math.floor(rnd() * 16);
      const y = 57 + Math.floor(rnd() * 18);
      const red = blend(t.skin, '#c8423e', 0.45 + rnd() * 0.2);
      const big = rnd() < 0.4;
      for (const [dx, dy] of big ? [[0, 0], [1, 0], [0, 1], [1, 1]] : [[0, 0]]) if (neck.has(x + dx, y + dy)) c.set(x + dx, y + dy, red);
      if (big && neck.has(x, y)) c.set(x, y, blend(red, '#ffffff', 0.18)); // raised papule catches the light
    }
  }
  if (f.has('urticaria')) {
    for (const [x, y, s] of [[88, 61, 1], [96, 63, 0.85], [91, 71, 0.9]] as [number, number, number][]) welt(c, t, x, y, s, neck);
  }
  if (f.has('central-line-site-red')) {
    // redness spreading around the line's insertion site (under the dressing, patient's right neck)
    const rnd = seeded(17);
    for (let y = 55; y < 70; y++) {
      for (let x = 80; x < 95; x++) {
        const d = Math.hypot((x + 0.5 - 87.5) / 6, (y + 0.5 - 62.5) / 5.5);
        if (d >= 1 || !neck.has(x, y)) continue;
        c.set(x, y, '#d0453a', (0.62 - 0.12 * rnd()) * (1 - d * d * 0.85));
      }
    }
  }
  if (f.has('port-right')) paintPort(c, t);
  if (f.has('central-line-right')) paintCentralLine(c, 3);
  if (f.has('dialysis-catheter')) paintCentralLine(c, 2);
}

/** Hook: after the face and head extras, before the hair on top. */
export function paintNeckOverFace(p: Painter, t: Tones, f: ReadonlySet<string>): void {
  const c = p.canvas;
  const skin = ramp(t.skin);
  const neck = neckSkin();
  if (f.has('rash-trunk')) {
    // small rosy spots on the neck and upper chest (the face is clear)
    const rnd = seeded(29);
    for (let i = 0; i < 28; i++) {
      const x = 84 + Math.floor(rnd() * 16);
      const y = 57 + Math.floor(rnd() * 18);
      const rose = blend(t.skin, '#e0566a', 0.5 + rnd() * 0.15);
      if (neck.has(x, y)) c.set(x, y, rose);
      if (rnd() < 0.35 && neck.has(x + 1, y)) c.set(x + 1, y, rose, 0.6);
    }
  }
  if (f.has('hypopigmented-macules-trunk')) {
    // pale, flat patches with soft edges
    const pale = blend(t.skin, '#f4e9dc', 0.42);
    for (const [x, y, rx, ry] of [[87, 60, 2.6, 2], [95.5, 63, 2.2, 2.6], [90, 70, 3, 1.8], [97, 58.5, 1.6, 1.4]]) {
      const m = mask().ellipse(x, y, rx, ry).ellipse(x + 1, y + 1, rx * 0.7, ry * 0.8).and(neck);
      m.each((px, py) => {
        const edge = !m.has(px - 1, py) || !m.has(px + 1, py) || !m.has(px, py - 1) || !m.has(px, py + 1);
        c.set(px, py, pale, edge ? 0.55 : 1);
      });
    }
  }
  if (f.has('neck-lymph-nodes')) {
    // a chain of lumps down both sides of the neck under the jaw
    const base = neck.clone().or(mask().rect(76, 40, 32, 18));
    for (const side of [0, 1]) {
      const X = (x: number) => (side ? M(x) : x);
      for (const [x, y, rx, ry] of [[85, 57.5, 2.4, 2], [84.5, 61.5, 2.2, 1.9], [85.5, 65, 2, 1.7]]) {
        swell(c, mask().ellipse(X(x), y, rx, ry), base, skin);
      }
      if (side) for (let y = 55; y < 67; y++) for (let x = 96; x < 101; x++) c.tint(x, y, skin.dark, 0.18); // far side in shade
    }
  }
  if (f.has('cervical-collar')) paintCollar(c, skin);
  if (f.has('laryngectomy-stoma')) {
    // a curved (apron) scar across the neck, and the round stoma low in the middle: pink rim, dark airway
    const scar = curve([[84, 57], [87, 59.5], [91.5, 60.5], [96, 59.5], [99, 57]]);
    scar.forEach(([x, y], i) => {
      c.set(x, y, blend(t.skin, '#e9a6a2', 0.45));
      c.set(x, y + 1, skin.dark, 0.5);
      if (i % 3 === 1) c.set(x, y - 1, skin.dark, 0.45); // healed stitch marks
    });
    const rim = mask().ellipse(91.5, 64.5, 3.8, 3);
    swell(c, rim, mask(), ramp(blend(t.skin, '#d77d7d', 0.6)));
    fillPartFlat(c, mask().ellipse(91.5, 64.8, 2.3, 1.7), '#3a1f22');
    c.rect(90, 63, 3, 1, '#200f12'); // deeper shadow under the top rim
    c.set(93, 65, '#9a5a5e'); // wet glint at the edge of the airway
  }
  if (f.has('neck-dressing-left')) {
    // taped gauze on the patient's left side of the neck (viewer's right), along the neck muscle
    const pad = mask();
    for (let y = 57; y <= 64; y++) pad.rect(96 - Math.floor((y - 57) / 3), y, 6, 1);
    gauze(c, pad, 7);
    for (const y of [56, 65]) {
      const x0 = 95 - Math.floor((y - 56) / 3);
      tapeFill(c, mask().rect(x0, y, 8, 1));
    }
  }
}

// ---- neck findings ---------------------------------------------------------------------------

/** jvd: the jugular vein stands out as a raised, bluish cord up the patient's right side of the neck. */
function paintJvd(c: Canvas, t: Tones, skin: Ramp): void {
  const vein = curve([[85, 55], [85, 59], [86, 63], [87, 67], [88, 70]]);
  for (const [x, y] of vein) {
    c.set(x - 1, y, skin.hi, 0.75); // lit edge of the raised cord
    c.set(x, y, blend(t.skin, '#7d6aa8', 0.38));
    c.set(x + 1, y, blend(t.skin, '#4f3f80', 0.48));
    c.set(x + 2, y, skin.dark, 0.55); // its shadow
  }
  // a fuller bulge where the vein is distended most
  c.set(84, 60, skin.hi, 0.6);
  c.set(87, 60, blend(t.skin, '#4f3f80', 0.4));
}

/** thin-wasted: neck tendons standing out, hollows above the collarbones, collarbones showing in the neckline. */
function paintWastedNeck(c: Canvas, skin: Ramp): void {
  for (const side of [0, 1]) {
    const X = (x: number) => (side ? M(x) : x);
    for (const [x, y] of curve([[86, 55], [87, 59], [88, 63], [89, 66]])) {
      c.set(X(x), y, skin.light, 0.9);
      c.set(X(x) + 1, y, skin.dark, 0.75);
    }
    c.rect(Math.min(X(84), X(86)), 64, 3, 2, skin.dark, 0.5); // hollow above the collarbone
    c.rect(Math.min(X(84), X(88)), 67, 5, 1, skin.hi, 0.85); // collarbone
    c.rect(Math.min(X(85), X(88)), 68, 4, 1, skin.dark, 0.55);
  }
  c.rect(91, 65, 2, 2, skin.dark, 0.7); // deep notch above the breastbone
  c.rect(91, 67, 2, 1, skin.light, 0.7);
}

/** acanthosis-nigricans: dark, velvety, thickened skin in the folds at the sides of the neck (off the chin). */
function paintAcanthosis(c: Canvas, t: Tones, neck: Mask): void {
  const dark = blend(t.skin, '#2a1d14', 0.42);
  const rnd = seeded(43);
  for (const side of [0, 1]) {
    const X = (x: number) => (side ? M(x) : x);
    for (let y = 55; y <= 67; y++) {
      const w = y < 58 ? 3 : y < 64 ? 5 : 4;
      for (let i = 0; i < w; i++) {
        const x = X(84 + i);
        if (!neck.has(x, y)) continue;
        const r = rnd();
        const hex = r < 0.25 ? shade(dark, -0.12) : r < 0.4 ? blend(dark, t.skin, 0.3) : dark; // velvety mottling
        c.set(x, y, hex, i === w - 1 ? 0.55 : 0.95); // soft inner edge
      }
    }
    for (const y of [58, 61, 64]) {
      // thick skin creases
      for (let i = 0; i < 4; i++) {
        c.set(X(84 + i), y, shade(dark, -0.3));
        c.set(X(84 + i), y + 1, blend(dark, t.skin, 0.35), 0.8);
      }
    }
  }
}

/** webbed-neck: broad folds of skin from the sides of the neck out to the shoulders. */
function paintWebbedNeck(c: Canvas, skin: Ramp, neck: Mask): void {
  const web = mask();
  for (let y = 54; y <= 65; y++) {
    const dx = Math.round(14 * Math.pow((y - 54) / 11, 1.8));
    web.rect(84 - dx, y, dx + 1, 1);
  }
  const base = neck.clone().or(mask().rect(60, 66, 64, 4));
  for (const m of [web, mirrored(web)]) swell(c, m, base, skin);
  for (const side of [0, 1]) {
    const X = (x: number) => (side ? M(x) : x);
    for (const [x, y] of curve([[83, 57], [80, 61], [75, 65]])) {
      c.set(X(x), y, skin.light); // the ridge of the fold
      c.set(X(x), y + 1, skin.dark, 0.6);
    }
  }
  for (let y = 54; y < 66; y++) for (let x = 99; x < 114; x++) if (web.has(M(x), y)) c.tint(x, y, skin.dark, 0.25); // far side in shade
}

/** port-right: the gown folded back below the right collarbone, an implanted port under a clear dressing,
 * the needle in it, and its line running up over the shoulder. */
function paintPort(c: Canvas, t: Tones): void {
  const g = ramp(GOWN);
  const skin = ramp(t.skin);
  const skinV = shade(t.skin, -0.12);
  const open = poly([[85, 66], [74, 68], [72, 74], [77, 80], [86, 75]]);
  const edge = grow(open, 1).minus(open).minus(neckSkin());
  const fold = grow(open, 2).minus(open).minus(edge).minus(neckSkin());
  outline(c, fold, g.hi); // the folded-back edge of the gown catches the light
  outline(c, edge, g.outline);
  open.each((x, y) => c.set(x, y, skinV));
  for (let x = 73; x < 85; x++) c.set(x, 69, skin.light, 0.5); // the collarbone above it
  swell(c, mask().ellipse(78.5, 75, 3.4, 2.8), open, ramp(skinV)); // the port bulging under the skin
  // the needle's hub, then its line up over the shoulder (with a clamp)
  fillPartFlat(c, mask().rect(77, 73, 4, 3), '#e9eef1');
  c.rect(77, 75, 4, 1, '#aab6bf');
  c.set(78, 74, '#7f8c96');
  tube(c, [[77, 73], [75, 70], [72, 67], [69, 64], [66, 61]], '#f4f6f8', '#aab6bf');
  fillPartFlat(c, mask().rect(73, 68, 2, 2), '#4f74a8');
  // clear dressing over it all
  const film = mask().rect(73, 70, 11, 9).put(73, 70, false).put(83, 70, false).put(73, 78, false).put(83, 78, false);
  film.each((x, y) => {
    const edge = !film.has(x - 1, y) || !film.has(x + 1, y) || !film.has(x, y - 1) || !film.has(x, y + 1);
    c.set(x, y, '#ffffff', edge ? 0.7 : 0.16);
  });
  c.set(75, 72, '#ffffff', 0.7); // shine on the film
  c.set(76, 72, '#ffffff', 0.45);
}

/** central-line-right (lumens = 3) or dialysis-catheter (2): a line in the patient's right neck under a clear
 * dressing, sutured at a small hub, splitting into capped limbs on the upper chest. */
function paintCentralLine(c: Canvas, lumens: 2 | 3): void {
  const dialysis = lumens === 2;
  const cath = '#f4f6f8';
  const cathShade = '#b9c4cc';
  // catheter from the insertion site down to where it splits
  for (let y = 60; y <= 68; y++) {
    c.set(87, y, cath);
    c.set(88, y, cathShade);
    if (dialysis) c.set(86, y, cath); // a dialysis catheter is wider
  }
  // suture wings near the skin, with two stitch holes
  fillPartFlat(c, mask().rect(84, 63, 7, 2), '#e9eef1');
  c.rect(84, 64, 7, 1, '#c3ccd3');
  c.set(85, 63, '#4f74a8');
  c.set(89, 63, '#4f74a8');
  // clear dressing over the site
  const film = mask().rect(83, 58, 9, 9).put(83, 58, false).put(91, 58, false).put(83, 66, false).put(91, 66, false);
  film.each((x, y) => {
    const edge = !film.has(x - 1, y) || !film.has(x + 1, y) || !film.has(x, y - 1) || !film.has(x, y + 1);
    c.set(x, y, '#ffffff', edge ? 0.75 : 0.18);
  });
  c.set(85, 59, '#ffffff', 0.75);
  // the hub where the limbs split
  fillPartFlat(c, mask().rect(85, 68, 5, 2), '#dfe5ea');
  c.rect(85, 69, 5, 1, '#aab6bf');
  const limbs: { to: [number, number]; cap: Hex }[] = dialysis
    ? [
        { to: [82, 77], cap: '#c0392b' }, // arterial: red
        { to: [91, 78], cap: '#2f6fb3' }, // venous: blue
      ]
    : [
        { to: [81, 77], cap: '#8a5a3a' }, // distal: brown
        { to: [86, 79], cap: '#2f6fb3' }, // medial: blue
        { to: [91, 77], cap: '#eef1f3' }, // proximal: white
      ];
  for (const { to, cap } of limbs) {
    const path = curve([[87, 70], [(87 + to[0]) / 2, 73], to]);
    for (const [x, y] of path) {
      c.set(x, y, cath);
      if (dialysis) c.set(x + 1, y, cathShade);
    }
    // a slide clamp part way down, then the cap
    const [mx, my] = path[Math.floor(path.length / 2)];
    c.rect(mx - 1, my, 3, 1, dialysis ? '#ffffff' : '#d9dee2');
    const cw = dialysis ? 3 : 2;
    fillPartFlat(c, mask().rect(to[0] - (cw >> 1), to[1] + 1, cw, 3), cap);
    c.rect(to[0] - (cw >> 1), to[1] + 3, cw, 1, shade(cap, -0.3));
    c.set(to[0] - (cw >> 1), to[1] + 1, shade(cap, 0.35));
  }
}

/** cervical-collar: a rigid two-piece neck brace from under the chin to the collarbones, chin rest in front,
 * a window over the windpipe and velcro straps at the sides. */
function paintCollar(c: Canvas, skin: Ramp): void {
  const r = ramp('#e8e0cb');
  const m = mask();
  for (let x = 77; x <= 106; x++) {
    const u = (x - CX) / 15;
    const top = Math.round(55 - 6 * u * u); // rises toward the jaw at the sides
    const bottom = Math.round(69 + 5 * Math.max(0, 1 - Math.abs(u) * 1.6)); // a tab down onto the breastbone
    m.rect(x, top, 1, bottom - top + 1);
  }
  fillPart2(c, m, r, 2);
  // padded top rim and the chin rest cupping the chin
  for (let x = 78; x <= 105; x++) {
    for (let y = 48; y < 60; y++) {
      if (m.has(x, y) && !m.has(x, y - 1)) {
        c.set(x, y + 1, '#c9d3da');
        c.set(x, y + 2, '#aebbc4', 0.6);
        break;
      }
    }
  }
  c.rect(86, 56, 12, 1, r.dark, 0.6);
  // seams where the front piece overlaps the back piece
  for (const x of [80, 103]) for (let y = 55; y < 71; y++) if (m.has(x, y)) c.set(x, y, r.dark);
  // the window over the windpipe, showing the neck in shadow
  const hole = mask().ellipse(91.5, 64, 3, 3.8);
  hole.each((x, y) => c.set(x, y, y < 62 ? blend(skin.dark, '#1a1430', 0.3) : skin.dark));
  c.set(91, 65, skin.base); // the windpipe showing through
  outline(c, grow(hole, 1).minus(hole), r.outline);
  // velcro straps
  for (const side of [0, 1]) {
    const X = (x: number) => (side ? M(x) : x);
    const strap = mask().rect(Math.min(X(77), X(80)), 59, 4, 6);
    fillPart2(c, strap, ramp('#4f74a8'), 1);
  }
}

// ---- shared drawing helpers (also used by findings/head.ts) ----------------------------------

type Pt = [number, number];

/** A smooth curve through the points (Catmull-Rom), as whole pixels. */
export function curve(pts: Pt[]): Pt[] {
  const out: Pt[] = [];
  const push = (x: number, y: number) => {
    const q: Pt = [Math.round(x), Math.round(y)];
    const last = out[out.length - 1];
    if (!last || last[0] !== q[0] || last[1] !== q[1]) out.push(q);
  };
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const n = Math.max(Math.abs(p2[0] - p1[0]), Math.abs(p2[1] - p1[1]), 1) * 3;
    for (let k = 0; k < n; k++) {
      const s = k / n;
      const s2 = s * s;
      const s3 = s2 * s;
      const at = (j: 0 | 1) =>
        0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * s + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * s2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * s3);
      push(at(0), at(1));
    }
  }
  const end = pts[pts.length - 1];
  push(end[0], end[1]);
  return out;
}

/** A 2-pixel tube along a smooth curve: lit pixel on the path, its shadow below (or right of) it. */
export function tube(c: Canvas, pts: Pt[], light: Hex, dark: Hex, alpha = 1): Pt[] {
  const path = curve(pts);
  path.forEach(([x, y], i) => {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(path.length - 1, i + 1)];
    if (Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1])) c.set(x, y + 1, dark, alpha);
    else c.set(x + 1, y, dark, alpha);
  });
  for (const [x, y] of path) c.set(x, y, light, alpha);
  return path;
}

/** A wide round hose along a smooth curve, lit on its upper-left side; `ribs` darkens every few pixels (corrugated). */
export function hose(c: Canvas, pts: Pt[], width: number, r: Ramp, ribs = 0): void {
  const path = curve(pts);
  const h = (width - 1) / 2;
  const seen = new Set<number>();
  path.forEach(([x, y], i) => {
    const a = path[Math.max(0, i - 2)];
    const b = path[Math.min(path.length - 1, i + 2)];
    let tx = b[0] - a[0];
    let ty = b[1] - a[1];
    const len = Math.hypot(tx, ty) || 1;
    tx /= len;
    ty /= len;
    let nx = -ty;
    let ny = tx;
    if (nx + ny > 0) {
      nx = -nx;
      ny = -ny; // n points toward the light (up-left)
    }
    const rib = ribs > 0 && i % ribs === 0;
    for (let s = -h - 0.5; s <= h + 0.5; s += 0.5) {
      const px = Math.round(x + nx * s);
      const py = Math.round(y + ny * s);
      const key = py * 1000 + px;
      const edge = Math.abs(s) > h - 0.5;
      let hex = s > h * 0.35 ? r.light : s < -h * 0.35 ? r.dark : r.base;
      if (s > h * 0.6 && !edge) hex = r.hi;
      if (rib && !edge) hex = shade(hex, -0.16);
      if (edge) hex = r.outline;
      if (seen.has(key) && edge) continue; // inner pixels win over edges of the next step
      c.set(px, py, hex);
      if (!edge) seen.add(key);
    }
  });
}

/** A swelling or lump on the skin: shaded like fillPart, but outlined only where it sticks out past `base`. */
export function swell(c: Canvas, shape: Mask, base: Mask, r: Ramp, shadow = 1): void {
  const out = (x: number, y: number) => !shape.has(x, y);
  shape.each((x, y) => {
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => out(x + dx, y + dy) && !base.has(x + dx, y + dy));
    if (edge) {
      c.set(x, y, r.dark);
      return;
    }
    let dark = false;
    for (let k = 1; k <= shadow; k++) if (out(x + k, y) || out(x, y + k)) dark = true;
    const light = out(x - 1, y) || out(x, y - 1) || out(x - 2, y) || out(x, y - 2);
    c.set(x, y, dark && !light ? r.dark : light && !dark ? r.light : r.base);
  });
}

/** A dip in the skin: shadow on its upper-left inside, light on its lower-right rim. */
export function hollow(c: Canvas, cx: number, cy: number, rx: number, ry: number, r: Ramp): void {
  mask()
    .ellipse(cx, cy, rx, ry)
    .each((x, y) => {
      const d = (x + 0.5 - cx) / rx + (y + 0.5 - cy) / ry;
      if (d < -0.1) c.set(x, y, r.dark, 0.85);
      else if (d > 0.7) c.set(x, y, r.light, 0.8);
      else c.set(x, y, r.dark, 0.4);
    });
}

/** White gauze in a shape: shaded, with a faint woven texture. */
export function gauze(c: Canvas, m: Mask, seed: number, hex: Hex = WHITE): void {
  fillPart2(c, m, { ...ramp(hex), dark: GAUZE_SHADE, outline: shade(GAUZE_SHADE, -0.18) }, 1);
  const rnd = seeded(seed);
  m.each((x, y) => {
    const inner = m.has(x - 1, y) && m.has(x + 1, y) && m.has(x, y - 1) && m.has(x, y + 1);
    if (inner && ((x + y) % 3 === 0 || (x - y) % 4 === 0) && rnd() < 0.55) c.set(x, y, GAUZE_SHADE, 0.45);
  });
}

/** fillPart (outline and light-from-top-left shading) with a chosen shadow width. */
export function fillPart2(c: Canvas, m: Mask, r: Ramp, shadow: number): void {
  const out = (x: number, y: number) => !m.has(x, y);
  m.each((x, y) => {
    if (out(x - 1, y) || out(x + 1, y) || out(x, y - 1) || out(x, y + 1)) {
      c.set(x, y, r.outline);
      return;
    }
    let dark = false;
    for (let k = 1; k <= shadow + 1; k++) if (out(x + k, y) || out(x, y + k)) dark = true;
    const light = out(x - 2, y) || out(x, y - 2);
    c.set(x, y, dark && !light ? r.dark : light && !dark ? r.light : r.base);
  });
}

/** A small part filled with its own ramp (outline, lit top-left, shaded bottom-right). */
export function fillPartFlat(c: Canvas, m: Mask, base: Hex): void {
  fillPart2(c, m, ramp(base), 0);
}

/** Medical tape: pale, with a soft edge (no hard outline). */
export function tapeFill(c: Canvas, m: Mask): void {
  m.each((x, y) => {
    const hex = !m.has(x, y + 1) ? shade(TAPE, -0.16) : !m.has(x, y - 1) ? shade(TAPE, 0.35) : !m.has(x - 1, y) || !m.has(x + 1, y) ? shade(TAPE, -0.08) : TAPE;
    c.set(x, y, hex);
  });
}

/** Paints every pixel of a shape one colour. */
export function outline(c: Canvas, m: Mask, hex: Hex): void {
  m.each((x, y) => c.set(x, y, hex));
}

/** The shape grown by `n` pixels in every direction. */
export function grow(m: Mask, n: number): Mask {
  let g = m.clone();
  for (let i = 0; i < n; i++) g = g.clone().or(g.shift(1, 0)).or(g.shift(-1, 0)).or(g.shift(0, 1)).or(g.shift(0, -1));
  return g;
}

/** A filled polygon (pixel centres inside the outline). */
export function poly(pts: Pt[]): Mask {
  const m = mask();
  const ys = pts.map((q) => q[1]);
  const xs = pts.map((q) => q[0]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
    for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if (yi > y + 0.5 !== yj > y + 0.5 && x + 0.5 < ((xj - xi) * (y + 0.5 - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) m.put(x, y);
    }
  }
  return m;
}

/** One hive: a raised, irregular red welt with a pale centre (size `s` about 1). */
function welt(c: Canvas, t: Tones, x: number, y: number, s: number, only: Mask): void {
  const m = mask()
    .ellipse(x, y, 2.8 * s, 2.1 * s)
    .ellipse(x + 1.5 * s, y + 0.8, 1.8 * s, 1.6 * s)
    .and(only);
  const red = blend(t.skin, '#d9534f', 0.5);
  m.each((px, py) => {
    const edge = !m.has(px - 1, py) || !m.has(px + 1, py) || !m.has(px, py - 1) || !m.has(px, py + 1);
    const lowerRight = !m.has(px + 1, py) || !m.has(px, py + 1);
    c.set(px, py, edge ? (lowerRight ? shade(red, -0.12) : red) : blend(t.skin, '#fff1ea', 0.32));
  });
}
