import { Canvas, Mask, lightness, ramp, seeded } from '../../character/paint';
import { blend, limpArm, shade, GAUZE_SHADE, GOWN, TUBE, TUBE_SHADE, WHITE, type Painter, type Tones } from '../common';
import { M, fillPart, line, mask, mirrored, polyline } from '../draw';

// Arm finding overlays (upper layer: gown sleeves and bare forearms; the hands are on their own layer,
// see findings/hands.ts). Full size, drawn on the canvas with the character toolkit. The limp arm position
// for arm-weakness-left/-right is part of the plain arms in body-upper.ts.
// Forearms (as body-upper.ts draws them): the patient's right x 55-62, left x 121-128 (mirror images),
// bare from y 90 (below the sleeve hem) to the hand at y 114; the wrist narrows on the outer side from
// y 105. A limp arm hangs 2 px lower and reaches y 122. The side toward the body (thumb side) is "inner".
// Hook, called by body-upper.ts right after the plain arms:
//   paintArmFindings   thin-wasted (thin forearms in loose sleeves), petechiae (arms), burns-arms,
//                      psoriasis-plaques, bullae-forearms, excoriations, track-marks, rash-maculopapular,
//                      rash-linear-vesicles, urticaria, av-fistula-right, erythema-migrans (arm ring),
//                      ecchymoses (arms), forearm-bandage, forearm-bandage-right, cast-arm and
//                      thumb-spica-left (forearm cast), arm-sling-right/-left, iv-line / iv-bag /
//                      insulin-drip / heparin-drip (IV dressing on the left forearm)

/** One forearm as it shows on screen. */
interface Fore {
  side: 0 | 1;
  /** how far a limp arm hangs lower */
  drop: number;
  /** first bare row (just below the sleeve hem) and last row above the hand */
  top: number;
  bottom: number;
  thin: boolean;
}

function forearm(f: ReadonlySet<string>, side: 0 | 1): Fore {
  const limp = limpArm(f, side === 0 ? 27 : 60);
  const drop = limp ? 2 : 0;
  return { side, drop, top: 90 + drop, bottom: limp ? 121 : 113, thin: f.has('thin-wasted') };
}

/** x for this forearm, given x on the patient's right forearm (the left one is its mirror image). */
const X = (a: Fore, x: number): number => (a.side === 0 ? x : M(x));

/** The skin of the forearm on row y, outline included: [left, right], or null above or below it. */
function span(a: Fore, y: number): [number, number] | null {
  if (y < a.top || y > a.bottom) return null;
  const wrist = y > 104 + a.drop ? 1 : 0;
  const thin = a.thin ? 1 : 0;
  const x0 = 55 + wrist + thin;
  const x1 = 62 - thin;
  return a.side === 0 ? [x0, x1] : [M(x1), M(x0)];
}

/** True inside the forearm's skin, away from its outline. */
function inside(a: Fore, x: number, y: number): boolean {
  const s = span(a, y);
  return !!s && x > s[0] && x < s[1];
}

/** True on the forearm's skin, outline included. */
function onArm(a: Fore, x: number, y: number): boolean {
  const s = span(a, y);
  return !!s && x >= s[0] && x <= s[1];
}

/** Paints a pixel only where the forearm's skin is. */
function skinSet(c: Canvas, a: Fore, x: number, y: number, hex: string, alpha = 1): void {
  if (onArm(a, x, y)) c.set(x, y, hex, alpha);
}

/** A shape, given on the patient's right forearm, placed on this forearm (mirrored for the left). */
function place(a: Fore, m: Mask): Mask {
  return a.side === 0 ? m : mirrored(m);
}

/** A colour mixed into the skin, a little stronger on dark skin so it still shows. */
function onSkin(t: Tones, hex: string, amount: number): string {
  return blend(t.skin, hex, lightness(t.skin) < 0.45 ? Math.min(1, amount + 0.15) : amount);
}

/** Hook: right after the plain arms. */
export function paintArmFindings(p: Painter, t: Tones, f: ReadonlySet<string>): void {
  const c = p.canvas;
  const arms = [forearm(f, 0), forearm(f, 1)];
  if (f.has('thin-wasted')) for (const a of arms) paintThinForearm(c, t, a);
  for (const a of arms) paintForearmSkin(c, t, f, a);
  if (f.has('forearm-bandage')) paintBandage(c, arms[1]);
  if (f.has('forearm-bandage-right')) paintBandage(c, arms[0]);
  if (f.has('cast-arm') || f.has('thumb-spica-left')) paintCast(c, arms[1]);
  if (f.has('arm-sling-right')) paintSling(c, arms[0]);
  if (f.has('arm-sling-left')) paintSling(c, arms[1]);
  const tubing = f.has('iv-bag') || f.has('insulin-drip') || f.has('heparin-drip');
  if (tubing || f.has('iv-line')) paintIvSite(c, arms[1], tubing);
}

/** Skin findings on one forearm. */
function paintForearmSkin(c: Canvas, t: Tones, f: ReadonlySet<string>, a: Fore): void {
  if (f.has('burns-arms')) paintBurns(c, t, a);
  if (f.has('psoriasis-plaques')) paintPsoriasis(c, t, a);
  if (f.has('bullae-forearms')) paintBullae(c, t, a);
  if (f.has('excoriations')) paintExcoriations(c, t, a);
  if (f.has('track-marks')) paintTrackMarks(c, t, a);
  if (f.has('rash-maculopapular')) paintSpots(c, t, a);
  if (f.has('rash-linear-vesicles')) paintLinearVesicles(c, t, a);
  if (f.has('urticaria')) {
    const d = a.drop;
    const welts: [number, number, number, number][] =
      a.side === 0 ? [[58.5, 95 + d, 2.6, 2.2], [59, 105 + d, 2.4, 2.8], [57, 110 + d, 1.6, 1.4]] : [[124.5, 99 + d, 2.8, 2.6], [125, 108 + d, 2, 1.8], [123.5, 93 + d, 1.6, 1.5]];
    for (const [x, y, rx, ry] of welts) paintWelt(c, t, a, x, y, rx, ry);
  }
  if (f.has('petechiae')) paintPetechiae(c, t, a);
  if (f.has('av-fistula-right') && a.side === 0) paintFistula(c, t, a);
  // erythema migrans: on the patient's left forearm, low enough to stay clear of an IV dressing
  if (f.has('erythema-migrans') && a.side === 1) paintBullseye(c, t, a, 124.5, 107.5 + a.drop, 4, 5.5);
  if (f.has('ecchymoses')) paintBruises(c, t, a);
}

// ---------------------------------------------------------------- the forearm's shape

/** thin-wasted: the forearm is a pixel narrower on each side, swimming in a loose sleeve, the wrist bone showing. */
function paintThinForearm(c: Canvas, t: Tones, a: Fore): void {
  const skin = ramp(t.skin);
  const g = ramp(GOWN);
  for (let y = a.top; y <= a.bottom + 1; y++) {
    const wrist = y > 104 + a.drop ? 1 : 0;
    const outer = X(a, 55 + wrist);
    const inner = X(a, 62);
    c.clear(outer, y); // the outer edge: the background shows through
    c.set(inner, y, g.dark); // the inner edge: the gown's shadow beside a thinner arm
    const [l, r] = span(a, y) ?? [0, 0];
    c.set(l, y, skin.dark);
    c.set(r, y, skin.dark);
  }
  c.set(X(a, 63), a.top, g.outline);
  // the sleeve hangs loose: a dark gap inside the hem round the thin arm
  c.set(X(a, 55), a.top - 1, g.outline);
  c.set(X(a, 62), a.top - 1, g.outline);
  // knobbly wrist: the end of the ulna stands out above the hand
  c.set(X(a, 57), 110 + a.drop, skin.light);
  c.set(X(a, 57), 111 + a.drop, skin.dark);
}

// ---------------------------------------------------------------- skin findings

/** petechiae: tiny pinpoint dark-red dots scattered over the forearm. */
function paintPetechiae(c: Canvas, t: Tones, a: Fore): void {
  const dot = lightness(t.skin) < 0.45 ? '#c0283a' : '#a3202c';
  const rnd = seeded(a.side === 0 ? 41 : 77);
  for (let i = 0; i < 16; i++) {
    const x = X(a, 56 + Math.floor(rnd() * 6));
    const y = a.top + 1 + Math.floor(rnd() * (a.bottom - a.top - 2));
    if (inside(a, x, y)) c.set(x, y, dot);
  }
}

/** burns: red, raw, blistered skin with white patches (deeper burn) and peeling edges. */
function paintBurns(c: Canvas, t: Tones, a: Fore): void {
  const rnd = seeded(a.side === 0 ? 5 : 9);
  const raw = blend(t.skin, '#d65a50', 0.75); // the raw wound bed is red on any skin
  const deep = blend(t.skin, '#b8352f', 0.8);
  const y0 = a.top + 2;
  const y1 = a.bottom - 3;
  for (let y = y0; y <= y1; y++) {
    const s = span(a, y);
    if (!s) continue;
    // the burn's edge wanders a little at the top and bottom
    const ragged = (y < y0 + 2 || y > y1 - 2) && rnd() < 0.45;
    for (let x = s[0]; x <= s[1]; x++) {
      if (ragged && rnd() < 0.5) continue;
      const edge = x === s[0] || x === s[1];
      c.set(x, y, edge ? deep : rnd() < 0.18 ? shade(raw, 0.12) : raw);
    }
  }
  // peeling skin curling up along the top edge of the burn
  for (let x = 56; x <= 61; x += 2) skinSet(c, a, X(a, x), y0 - 1, '#efdcc8');
  // white patches where the burn goes deeper
  const white = place(a, mask().rect(57, y0 + 5, 2, 3).rect(58, y0 + 6, 2, 1).rect(59, y0 + 14, 2, 2).put(60, y0 + 13));
  white.each((x, y) => skinSet(c, a, x, y, (x + y) % 3 === 0 ? '#ddd6cc' : '#f1ebe2'));
  // blisters: pale yellow domes with a shine
  for (const [x, y] of [[60, y0 + 2], [57, y0 + 10], [60, y0 + 18]]) {
    const bx = X(a, x);
    const dx = a.side === 0 ? 1 : -1;
    skinSet(c, a, bx, y, '#fff8e0');
    skinSet(c, a, bx + dx, y, '#f3e2aa');
    skinSet(c, a, bx, y + 1, '#f3e2aa');
    skinSet(c, a, bx + dx, y + 1, '#d8bf7e');
  }
}

/** psoriasis: thick, sharply outlined salmon-red plaques with silvery scale on the outer forearm below the elbow. */
function paintPsoriasis(c: Canvas, t: Tones, a: Fore): void {
  const plaque = onSkin(t, '#e2736a', 0.6);
  const border = onSkin(t, '#b8443c', 0.65);
  const scale = ['#eef0f2', '#d9dde2', '#c4cad1'];
  const rnd = seeded(a.side === 0 ? 3 : 8);
  const d = a.drop;
  for (const m of [place(a, mask().ellipse(58, 95 + d, 3.2, 4)), place(a, mask().ellipse(57.5, 105 + d, 2.6, 2.5).put(56, 103 + d))]) {
    m.each((x, y) => {
      if (!onArm(a, x, y)) return;
      const edge = !m.has(x - 1, y) || !m.has(x + 1, y) || !m.has(x, y - 1) || !m.has(x, y + 1);
      if (edge) return c.set(x, y, border);
      // silvery scale piled on the plaque, heavier toward its middle
      const r = rnd();
      c.set(x, y, r < 0.42 ? scale[Math.floor(rnd() * 3)] : plaque);
    });
  }
}

/** bullae: tense, dome-shaped blisters of clear yellow fluid on red patches, on the inner forearm. */
function paintBullae(c: Canvas, t: Tones, a: Fore): void {
  const base = onSkin(t, '#d0505a', 0.45);
  const fluid = ramp('#efd98e');
  const d = a.drop;
  const blisters: [number, number, number][] = a.side === 0 ? [[60, 95 + d, 2.4], [59.5, 105 + d, 2], [61, 100 + d, 1.3]] : [[60, 97 + d, 2.2], [59.5, 107 + d, 2.4], [61, 102 + d, 1.3]];
  for (const [x, y, r] of blisters) {
    const halo = place(a, mask().ellipse(x, y + 0.5, r + 1.4, r + 1.2));
    halo.each((hx, hy) => skinSet(c, a, hx, hy, base, 0.8));
  }
  for (const [x, y, r] of blisters) {
    const dome = place(a, mask().ellipse(x, y, r, r));
    dome.each((bx, by) => {
      if (!onArm(a, bx, by)) return;
      const low = !dome.has(bx, by + 1) || !dome.has(bx + 1, by);
      const lit = !dome.has(bx, by - 1) || !dome.has(bx - 1, by);
      c.set(bx, by, low ? fluid.dark : lit ? fluid.light : fluid.base);
    });
    const [cx, cy] = [Math.round(a.side === 0 ? x - r / 3 : M(x) - r / 3), Math.round(y - r / 3)];
    skinSet(c, a, cx, cy, '#fffbe8'); // shine on the tense dome
  }
}

/** excoriations: short red scratch lines, often in parallel pairs, with small dark scabs. */
function paintExcoriations(c: Canvas, t: Tones, a: Fore): void {
  const red = onSkin(t, '#c8343a', 0.65);
  const scab = lightness(t.skin) < 0.45 ? '#7a2622' : '#6e2a24';
  const d = a.drop;
  const marks: [number, number, number, number][] = [[57, 93, 59, 97], [59, 93, 61, 97], [56, 102, 58, 105], [59, 108, 61, 111], [57, 109, 58, 111]];
  for (const [x0, y0, x1, y1] of marks) {
    const m = place(a, mask().line(x0, y0 + d, x1, y1 + d));
    m.each((x, y) => skinSet(c, a, x, y, red));
  }
  for (const [x, y] of [[59, 97], [58, 105], [61, 111], [60, 93]]) skinSet(c, a, X(a, x), y + d, scab);
}

/** track marks: needle marks, scabs and darker or paler scars along the vein on the inside of the forearm. */
function paintTrackMarks(c: Canvas, t: Tones, a: Fore): void {
  const dark = lightness(t.skin) < 0.45;
  const vein = blend(t.skin, '#4d5f96', dark ? 0.2 : 0.28);
  const d = a.drop;
  const path: [number, number][] = [[60, 90], [60, 96], [61, 102], [60, 108], [60, 112]];
  const veinM = place(a, mask());
  for (let i = 1; i < path.length; i++) veinM.or(place(a, mask().line(path[i - 1][0], path[i - 1][1] + d, path[i][0], path[i][1] + d)));
  veinM.each((x, y) => skinSet(c, a, x, y, vein));
  // darkened skin along the most used stretch, near the elbow
  for (let y = 91; y < 99; y++) skinSet(c, a, X(a, 61), y + d, shade(t.skin, -0.2), 0.6);
  const scab = dark ? '#1c0d0a' : '#5a3128';
  const fresh = dark ? '#c8584a' : '#9a3a2c';
  const scar = blend(t.skin, '#f2e4da', dark ? 0.45 : 0.4);
  for (const [x, y, col] of [
    [60, 92, scab], [61, 94, fresh], [60, 96, scab], [61, 98, scar], [61, 100, scab], [60, 103, fresh],
    [61, 105, scar], [60, 107, scab], [60, 110, scar], [59, 94, scar],
  ] as [number, number, string][])
    skinSet(c, a, X(a, x), y + d, col);
}

/** maculopapular rash: many small red spots, some joining into patches; a few raised spots catch the light. */
function paintSpots(c: Canvas, t: Tones, a: Fore): void {
  const red = onSkin(t, '#c8404a', 0.55);
  const pale = onSkin(t, '#d86a6a', 0.4);
  const rnd = seeded(a.side === 0 ? 17 : 23);
  for (let i = 0; i < 18; i++) {
    const x = X(a, 56 + Math.floor(rnd() * 6));
    const y = a.top + 1 + Math.floor(rnd() * (a.bottom - a.top - 1));
    skinSet(c, a, x, y, red);
    if (rnd() < 0.35) skinSet(c, a, x + 1, y, pale); // patches where spots join
    if (rnd() < 0.25) skinSet(c, a, x, y + 1, pale);
  }
}

/** linear vesicles (plant contact): red streaks across the forearm with tiny clear blisters along them. */
function paintLinearVesicles(c: Canvas, t: Tones, a: Fore): void {
  const red = onSkin(t, '#c43d3d', 0.6);
  const d = a.drop;
  const streaks: [number, number, number, number][] = a.side === 0 ? [[56, 93, 61, 101], [56, 101, 61, 108], [57, 107, 60, 112]] : [[56, 95, 61, 103], [55, 104, 60, 111]];
  for (const [x0, y0, x1, y1] of streaks) {
    const m = place(a, mask().line(x0, y0 + d, x1, y1 + d));
    m.each((x, y) => skinSet(c, a, x, y, red));
    const pts: [number, number][] = [];
    m.each((x, y) => pts.push([x, y]));
    pts.forEach(([x, y], i) => {
      if (i % 3 !== 1) return;
      skinSet(c, a, x, y, '#fff6e0'); // a small clear blister
      skinSet(c, a, x, y + 1, blend(red, '#3a1a1a', 0.3));
    });
  }
}

/** One hive: a raised welt, pale and swollen in the middle, red round it, the redness fading out into a flare. */
function paintWelt(c: Canvas, t: Tones, a: Fore, x: number, y: number, rx: number, ry: number): void {
  const red = onSkin(t, '#d9534f', 0.5);
  const centre = blend(t.skin, '#fff1ec', 0.32);
  const rnd = seeded(Math.round(x * 7 + y));
  for (let py = Math.floor(y - ry - 2); py <= Math.ceil(y + ry + 2); py++)
    for (let px = Math.floor(x - rx - 2); px <= Math.ceil(x + rx + 2); px++) {
      const r = Math.hypot((px + 0.5 - x) / rx, (py + 0.5 - y) / ry) + (rnd() - 0.5) * 0.25;
      if (r < 0.5) skinSet(c, a, px, py, px + 0.5 < x && py + 0.5 < y ? shade(centre, 0.1) : centre);
      else if (r < 1) skinSet(c, a, px, py, px > x && py > y ? shade(red, -0.1) : red);
      else if (r < 1.45) skinSet(c, a, px, py, red, 0.4); // flare
    }
}

/** erythema migrans: an oval red ring, a paler band inside it, and a dusky centre where the tick bit. */
function paintBullseye(c: Canvas, t: Tones, a: Fore, x: number, y: number, rx: number, ry: number): void {
  const red = onSkin(t, '#c8423e', 0.6);
  const pale = blend(t.skin, '#f3d9d4', 0.25);
  const inner = onSkin(t, '#c8423e', 0.35);
  const centre = onSkin(t, '#8a3a4a', 0.55);
  for (let py = Math.floor(y - ry); py <= Math.ceil(y + ry); py++)
    for (let px = Math.floor(x - rx); px <= Math.ceil(x + rx); px++) {
      const r = Math.hypot((px + 0.5 - x) / rx, (py + 0.5 - y) / ry);
      if (r > 1) continue;
      const col = r > 0.72 ? red : r > 0.42 ? pale : r > 0.22 ? inner : centre;
      skinSet(c, a, px, py, onArm(a, px, py) && !inside(a, px, py) ? shade(col, -0.18) : col);
    }
}

/** ecchymoses: purple-blue bruises of different sizes and ages, darkest in the middle (one older, yellow-green). */
function paintBruises(c: Canvas, t: Tones, a: Fore): void {
  const d = a.drop;
  const rnd = seeded(a.side === 0 ? 61 : 67);
  const fresh = [onSkin(t, '#2f1f5a', 0.7), onSkin(t, '#4a3384', 0.6), onSkin(t, '#6a4a9a', 0.42)];
  const old = [onSkin(t, '#6a4a6a', 0.45), onSkin(t, '#8a8a3a', 0.45), onSkin(t, '#a8a048', 0.3)];
  const blot = (cx: number, cy: number, rx: number, ry: number, tones: string[]) => {
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++)
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        const r = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy - d) / ry) + (rnd() - 0.5) * 0.35;
        if (r > 1.1) continue;
        skinSet(c, a, X(a, x), y, r < 0.45 ? tones[0] : r < 0.8 ? tones[1] : tones[2], r < 0.8 ? 1 : 0.8);
      }
  };
  if (a.side === 0) {
    blot(59, 97, 2.8, 3.6, fresh);
    blot(57.5, 107.5, 2, 1.6, fresh);
  } else {
    blot(58.5, 108, 2.8, 2.8, old); // older: fading purple middle, yellow-green edge
    blot(59.5, 93.5, 1.8, 1.6, fresh);
  }
}

/** AV fistula: a raised, winding vein up the thumb side of the right forearm, a healed scar near the wrist. */
function paintFistula(c: Canvas, t: Tones, a: Fore): void {
  const skin = ramp(t.skin);
  const vein = blend(t.skin, '#5d6fa3', lightness(t.skin) < 0.45 ? 0.22 : 0.35);
  const d = a.drop;
  const path: [number, number][] = [[60, 109], [59, 106], [60, 103], [61, 100], [60, 97], [58, 94], [58, 91]];
  const m = mask();
  for (let i = 1; i < path.length; i++) m.line(path[i - 1][0], path[i - 1][1] + d, path[i][0], path[i][1] + d, 2);
  m.or(mask().ellipse(60.5, 101.5 + d, 1.6, 2)); // a bulge where the vein has widened
  m.each((x, y) => {
    if (!inside(a, x, y)) return;
    const lit = !m.has(x - 1, y) || !m.has(x, y - 1);
    const low = !m.has(x + 1, y);
    c.set(x, y, lit ? skin.hi : low ? skin.dark : vein);
  });
  // the shadow the raised vein casts on its lower-right side
  m.each((x, y) => {
    if (!m.has(x + 1, y) && inside(a, x + 1, y)) c.set(x + 1, y, skin.dark, 0.5);
  });
  // healed incision near the wrist: a short pale line with faint stitch marks
  const scar = blend(t.skin, '#e8c4bc', 0.55);
  c.rect(58, 111 + d, 4, 1, scar);
  for (const x of [58, 60]) {
    c.set(x, 110 + d, scar, 0.6);
    c.set(x + 1, 112 + d, scar, 0.6);
  }
}

// ---------------------------------------------------------------- dressings, casts and slings

/** forearm bandage: white crepe bandage wrapped round the lower forearm and wrist (thicker than the arm). */
function paintBandage(c: Canvas, a: Fore): void {
  const y0 = 101 + a.drop;
  const y1 = (a.drop ? 121 : 113);
  const m = place(a, mask().rect(54, y0, 10, y1 - y0 + 1));
  const r = ramp(WHITE);
  fillPart(c, m, r, { outline: 'soft' });
  // the turns of the bandage: slanted edges, each lit above and shaded below
  for (let y = y0 + 3; y < y1; y += 4) {
    const l = place(a, mask().line(55, y + 1, 62, y - 1));
    l.each((x, ly) => {
      c.set(x, ly, GAUZE_SHADE);
      if (m.has(x, ly - 1)) c.set(x, ly - 1, r.hi);
    });
  }
  // the loose end tucked in, with a small clip
  c.rect(X(a, 59), y0 + 1, 1, 1, '#c9a54e');
  c.set(X(a, a.side === 0 ? 60 : 58), y0 + 1, '#e9c46a');
}

/** cast: a white plaster cast on the patient's left forearm and wrist, its padding rolled over at the top. */
function paintCast(c: Canvas, a: Fore): void {
  const top = a.top + 1;
  const bottom = a.drop ? 124 : 116;
  const body = place(a, mask().rect(54, top + 2, 10, bottom - top - 2));
  const cast = ramp('#f3f1ea');
  fillPart(c, body, cast, { shadow: 2 });
  // the plaster's wraps: faint ridges, and a little speckle
  for (let y = top + 5; y < bottom - 1; y += 4) {
    const l = place(a, mask().line(55, y, 62, y + 1));
    l.each((x, ly) => c.set(x, ly, '#e2dfd6'));
  }
  const rnd = seeded(29);
  body.each((x, y) => {
    if (rnd() < 0.05 && body.has(x - 1, y) && body.has(x + 1, y)) c.set(x, y, '#e7e4dc');
  });
  // the soft padding (stockinette) folded over the top edge
  const pad = place(a, mask().rect(55, top, 8, 3));
  fillPart(c, pad, ramp('#ddd5c4'), { outline: 'soft' });
}

/** arm sling: a navy fabric pouch cradling the forearm, its strap across the chest to the other side of the neck. */
function paintSling(c: Canvas, a: Fore): void {
  const navy = ramp('#3d5a80');
  const strapR = ramp('#4a6a93');
  const d = a.drop;
  // the strap first, so the pouch sits over its end
  const strap = mask().line(X(a, 63), 96 + d, X(a, 103), 67, 3);
  fillPart(c, strap, strapR, { shading: false });
  strap.each((x, y) => {
    if (!strap.has(x, y - 1) || !strap.has(x, y + 1)) return;
    if ((x + y) % 3 === 0) c.set(x, y, strapR.light); // woven texture
  });
  const pouch = place(a, mask().rect(52, 93 + d, 14, 20).rows(113 + d, [[52, 65], [53, 64]]));
  fillPart(c, pouch, navy, { shadow: 2 });
  // stitched hem along the top and fabric folds
  for (let x = 53; x < 65; x += 2) c.set(X(a, x), 95 + d, navy.hi);
  for (const [x0, y0, x1, y1] of [[55, 100, 58, 108], [60, 99, 62, 106], [54, 109, 63, 111]]) {
    const fold = place(a, mask().line(x0, y0 + d, x1, y1 + d));
    fold.each((x, y) => c.set(x, y, navy.dark));
  }
  // a metal ring where the strap is fastened
  const ringX = X(a, 63);
  c.set(ringX, 94 + d, '#d6dde3');
  c.set(ringX, 95 + d, '#9aa7b1');
}

/** IV site on the left forearm: a clear film dressing over the cannula and its hub; tubing to it when fluids run, else a cap. */
function paintIvSite(c: Canvas, a: Fore, tubing: boolean): void {
  const d = a.drop;
  const film = mask().rect(121, 95 + d, 8, 8);
  film.each((x, y) => {
    if (!onArm(a, x, y) && x < 129) return;
    const edge = !film.has(x - 1, y) || !film.has(x + 1, y) || !film.has(x, y - 1) || !film.has(x, y + 1);
    c.set(x, y, edge ? '#dfe9ee' : '#ffffff', edge ? 0.85 : 0.3);
  });
  // the cannula: a thin tube under the film pointing up the arm, then the coloured hub with little wings
  line(c, [124, 96 + d], [124, 98 + d], '#d2dbe1');
  c.rect(123, 99 + d, 3, 1, '#4f8fd6');
  c.rect(124, 100 + d, 2, 2, '#4f8fd6');
  c.set(124, 100 + d, '#9cc6f2');
  c.rect(122, 102 + d, 1, 1, '#f4f6f8', 0.8);
  if (tubing) {
    // the line from the pole comes in from the patient's left (the rest of it is drawn with the IV pole)
    polyline(c, [[125, 101 + d], [127, 101], [129, 100]], TUBE);
    polyline(c, [[125, 102 + d], [127, 102], [129, 101]], TUBE_SHADE);
  } else {
    c.rect(125, 101 + d, 2, 2, '#f2f5f7'); // capped port (saline lock)
    c.set(126, 102 + d, '#b8c4cc');
  }
  // tape strip across the hub
  c.rect(121, 103 + d, 8, 1, '#efe6d0');
}
