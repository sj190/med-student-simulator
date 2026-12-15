import { Canvas, Mask, lightness, ramp, seeded } from '../../character/paint';
import { blend, shade, BLOODY_TUBE, GAUZE_SHADE, GOWN, TAPE, WHITE, WIRE, type Painter, type Tones } from '../common';
import { fillPart, line, mask, polyline } from '../draw';

// Torso finding overlays (upper layer: chest, belly and flanks over or under the gown). Full size, drawn
// on the canvas with the character toolkit (see the geometry at the top of draw.ts: torso x 62-121,
// y 66-125, neckline V x 84-99 y 66-75; the arms are drawn after these overlays and cover x <= 63 and
// x >= 120). The belly shapes for ascites, distended-abdomen and gravid-abdomen are part of the plain
// torso in body-upper.ts.
// Hooks, called by body-upper.ts in this order:
//   paintTorsoBulges     after the gown and belly, before the gown dots: flank-mass-right
//   paintTorsoFindings   after the neckline: flushing (neckline), hypopigmented-macules-trunk (chest),
//                        unkempt (crooked gown), rash-vesicular-band, abdominal-dressing, rlq-dressing,
//                        gastrostomy-tube, flank-bruise, chest-dressing, ecg-leads, sternotomy-dressing,
//                        colostomy-bag, percutaneous-drain, nephrostomy-tube(-right) (flank dressings),
//                        fetal-monitor (belts)
//   paintChestOverArms   after the arms: chest-tube (the tube; its dressing and the window are drawn earlier),
//                        nephrostomy tubing where it comes out from behind each arm
// Where a finding needs bare skin, the gown is drawn pulled aside or lifted: a "window" of skin edged by
// the gown's folded hem. All the windows of one picture are opened together, then filled.

const G = ramp(GOWN);
const GAUZE = ramp(WHITE);
const TAPE_R = ramp(TAPE);

/** Hook: after the gown and belly, before the gown dots. */
export function paintTorsoBulges(p: Painter, f: ReadonlySet<string>): void {
  // a firm, round bulge pushing the gown out on the patient's right side of the belly (viewer's left)
  if (f.has('flank-mass-right')) paintDome(p.canvas, 74, 105, 10, 11);
}

/** Hook: after the neckline. */
export function paintTorsoFindings(p: Painter, t: Tones, f: ReadonlySet<string>): void {
  const c = p.canvas;
  if (f.has('flushing')) paintFlushedNeckline(c, t);
  if (f.has('hypopigmented-macules-trunk')) paintPalePatches(c, t);
  if (f.has('unkempt')) paintUnevenGown(c, t);

  // open every window of bare skin first, so two windows that touch share one edge
  const windows: Mask[] = [];
  if (f.has('rash-vesicular-band')) windows.push(mask().ellipse(64, 92, 21, 14).clipCols(64, 121));
  if (f.has('flank-bruise')) windows.push(mask().ellipse(121, 96, 19, 12).clipCols(62, 119));
  if (f.has('chest-dressing')) windows.push(mask().ellipse(106, 75, 10, 8).clipRows(67, 125));
  if (f.has('sternotomy-dressing')) windows.push(sternumSlit());
  if (f.has('abdominal-dressing')) windows.push(hemArch(92, 18, 12));
  if (f.has('rlq-dressing')) windows.push(hemArch(75, 12, 12).clipCols(64, 121));
  if (f.has('gastrostomy-tube')) windows.push(hemArch(106, 10, 19).clipCols(62, 119));
  if (f.has('colostomy-bag')) windows.push(hemArch(107, 12, 18).clipCols(62, 119));
  if (f.has('percutaneous-drain')) windows.push(hemArch(99, 10, 11));
  if (f.has('nephrostomy-tube-right')) windows.push(mask().ellipse(64, 113, 8, 6).clipCols(64, 121));
  if (f.has('chest-tube') || f.has('chest-wall-dressing-right')) windows.push(mask().ellipse(64, 92, 11, 9).clipCols(64, 121));
  if (f.has('nephrostomy-tube')) windows.push(mask().ellipse(119, 113, 8, 6).clipCols(62, 119));
  if (windows.length) {
    const all = mask();
    for (const w of windows) all.or(w);
    paintGownWindow(c, t, all);
  }

  if (f.has('rash-vesicular-band')) paintZosterBand(c, t);
  if (f.has('flank-bruise')) paintFlankBruise(c, t);
  if (f.has('chest-dressing')) paintDressing(c, 101, 70, 11, 9, 'sides');
  if (f.has('sternotomy-dressing')) paintSternotomyDressing(c);
  if (f.has('abdominal-dressing')) paintDressing(c, 82, 114, 20, 8, 'sides');
  if (f.has('rlq-dressing')) paintDressing(c, 69, 114, 10, 7, 'sides'); // over a kidney graft or appendix site
  if (f.has('gastrostomy-tube')) paintGastrostomy(c);
  if (f.has('colostomy-bag')) paintColostomyBag(c);
  if (f.has('percutaneous-drain')) paintPercutaneousDrain(c);
  if (f.has('nephrostomy-tube-right')) paintFlankDressing(c, 0);
  if (f.has('nephrostomy-tube')) paintFlankDressing(c, 1);
  if (f.has('chest-tube')) paintDressing(c, 65, 87, 9, 9, 'top-bottom'); // the tube itself is drawn after the arms
  else if (f.has('chest-wall-dressing-right')) {
    // square gauze dressing where a chest drain came out, a faint old stain in the middle
    paintDressing(c, 65, 88, 8, 8, 'top-bottom');
    c.rect(68, 91, 2, 2, '#e2c4b4');
    c.set(69, 92, '#d6ad9c');
  }
  if (f.has('ecg-leads')) paintTelemetry(c, f.has('sternotomy-dressing'));
  if (f.has('fetal-monitor')) paintFetalBelts(c, f.has('gravid-abdomen'));
}

/** Hook: after the arms (the chest tube runs down past the hand). */
export function paintChestOverArms(p: Painter, f: ReadonlySet<string>): void {
  const c = p.canvas;
  if (f.has('chest-tube')) paintChestTube(p.canvas);
  // nephrostomy tubing: comes out from behind the arm on its outer side and runs down to the bag
  if (f.has('nephrostomy-tube-right')) drawTube(c, [[54, 106], [53, 112], [51, 120], [50, 127]], NEPHRO_TUBE);
  if (f.has('nephrostomy-tube')) drawTube(c, [[129, 106], [130, 112], [132, 120], [133, 127]], NEPHRO_TUBE);
}

// ---------------------------------------------------------------- the gown pulled aside

/** The skin span of the neckline V on row y (66..75), as body-upper.ts draws it. */
function neckSpan(y: number): [number, number] {
  const half = Math.max(1, 8 - Math.floor((y - 66) * 0.8));
  return [92 - half, 91 + half];
}


/** A window rising from the gown's hem: the hem lifted in an arch, centred at x, half as wide as rx, ry tall. */
function hemArch(x: number, rx: number, ry: number): Mask {
  return mask().ellipse(x, 123, rx, ry).clipRows(0, 122);
}

/** The gown opened down the front from the neckline to the lower chest (for the sternotomy dressing). */
function sternumSlit(): Mask {
  const m = mask();
  for (let y = 66; y <= 100; y++) {
    const half = y < 76 ? Math.max(5, 8 - Math.floor((y - 66) * 0.8)) : y < 94 ? 5 : 4;
    m.rect(92 - half, y, half * 2, 1);
  }
  return m;
}

/**
 * Bare skin where the gown is pulled aside: shaded skin, the gown's cut edge around it, and the folded
 * hem just outside (lit where it faces up or left, shadowed where it faces down or right). The hem's
 * edge along the bottom of the torso stays open (the gown is lifted from there).
 */
function paintGownWindow(c: Canvas, t: Tones, m: Mask): void {
  const s = ramp(t.skin);
  m.each((x, y) => {
    // the gown edge casts a shadow on the skin just inside the top and left edges
    const shadowed = !m.has(x, y - 1) || !m.has(x, y - 2) || !m.has(x - 1, y);
    c.set(x, y, shadowed ? s.dark : s.base);
  });
  m.each((x, y) => {
    // a soft sheen on the skin a little below the shadow
    if (m.has(x, y - 3) && !m.has(x, y - 5) && m.has(x - 2, y) && m.has(x + 3, y)) c.set(x, y, s.light, 0.5);
  });
  const ring1 = ring(m);
  const grown = m.clone().or(ring1);
  const ring2 = ring(grown);
  ring1.each((x, y) => {
    if (y >= 123) return;
    c.set(x, y, G.outline);
  });
  ring2.each((x, y) => {
    if (y >= 123 || !torsoHas(x, y)) return;
    const above = m.has(x, y + 2) || m.has(x + 1, y + 2) || m.has(x - 1, y + 2);
    const left = m.has(x + 2, y);
    c.set(x, y, above || left ? G.hi : G.dark);
  });
}

/** Pixels next to (but outside) a shape. */
function ring(m: Mask): Mask {
  const r = mask();
  m.each((x, y) => {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!m.has(x + dx, y + dy)) r.put(x + dx, y + dy);
  });
  return r;
}

/** Inside the plain torso (without belly shapes), where window edges may be drawn. */
function torsoHas(x: number, y: number): boolean {
  return x >= 62 && x <= 121 && y >= 66 && y <= 125;
}

// ---------------------------------------------------------------- dressings and tubes

/** A white gauze pad with a faint weave, taped down on two sides ('sides' = left and right, or top and bottom). */
function paintDressing(c: Canvas, x: number, y: number, w: number, h: number, tape: 'sides' | 'top-bottom'): void {
  fillPart(c, mask().rect(x, y, w, h), GAUZE, { outline: 'soft' });
  for (let j = y + 2; j < y + h - 1; j += 2) for (let i = x + 2 + (j % 4 === 0 ? 1 : 0); i < x + w - 1; i += 3) c.set(i, j, GAUZE_SHADE, 0.6);
  if (tape === 'sides') {
    fillPart(c, mask().rect(x - 2, y - 1, 4, h + 2), TAPE_R, { outline: 'soft' });
    fillPart(c, mask().rect(x + w - 2, y - 1, 4, h + 2), TAPE_R, { outline: 'soft' });
  } else {
    fillPart(c, mask().rect(x - 1, y - 2, w + 2, 4), TAPE_R, { outline: 'soft' });
    fillPart(c, mask().rect(x - 1, y + h - 2, w + 2, 4), TAPE_R, { outline: 'soft' });
  }
}

interface TubeTones {
  hi: string;
  base: string;
  edge: string;
}
const NEPHRO_TUBE: TubeTones = { hi: '#f6fbfd', base: '#d7e6ec', edge: '#93b3bf' };
const FEED_TUBE: TubeTones = { hi: '#faf6ea', base: '#e8e0c6', edge: '#b3a77f' };

/** A 2-pixel plastic tube through points: lit on its upper-left side, an edge on the other. */
function drawTube(c: Canvas, pts: [number, number][], tt: TubeTones): void {
  polyline(c, pts.map(([x, y]) => [x + 1, y + 1] as [number, number]), tt.edge);
  polyline(c, pts.map(([x, y]) => [x + 1, y] as [number, number]), tt.base);
  polyline(c, pts, tt.hi);
}

/** chest tube: out of the chest-wall dressing, down past the hand to the drain box. */
function paintChestTube(c: Canvas): void {
  // a wide tube with blood-tinged fluid: dark rim, fluid, a light streak on the plastic
  const pts: [number, number][] = [[68, 95], [68, 104], [67, 112], [64, 118], [60, 124], [59, 126]];
  for (const [dx, col] of [[-1, '#a76262'], [2, '#9a5656'], [0, '#c98f8f'], [1, '#b87474']] as [number, string][])
    polyline(c, pts.map(([x, y]) => [x + dx, y] as [number, number]), col);
  polyline(c, pts.slice(0, 3).map(([x, y]) => [x, y + 1] as [number, number]), BLOODY_TUBE);
  for (const y of [99, 107]) c.set(69, y, '#7d3a3a'); // darker clots in the fluid
  fillPart(c, mask().rect(65, 100, 8, 3), TAPE_R, { outline: 'soft' }); // tape anchoring the tube to the skin
}

/** nephrostomy: a small dressing at the side of the back (only its front edge shows), the tube going behind the arm. */
function paintFlankDressing(c: Canvas, side: 0 | 1): void {
  const x = side === 0 ? 64 : 114;
  paintDressing(c, x, 110, 6, 6, 'top-bottom');
  c.set(x + (side === 0 ? 1 : 4), 113, '#c9b98e'); // where the tube goes in
  drawTube(c, side === 0 ? [[65, 113], [62, 112]] : [[118, 113], [121, 112]], NEPHRO_TUBE);
}

/** gastrostomy: a round flat disc on the upper left belly, the tube looping down past the hem to a purple feeding cap. */
function paintGastrostomy(c: Canvas): void {
  fillPart(c, mask().ellipse(106, 108, 4, 3.5), ramp('#eeebe0'), { outline: 'soft' }); // the disc (external bumper)
  fillPart(c, mask().ellipse(106, 108, 1.6, 1.6), ramp('#d6cfb4'), { outline: 'soft' });
  c.set(105, 107, '#fffdf4');
  drawTube(c, [[107, 109], [109, 113], [110, 118], [111, 123], [112, 127]], FEED_TUBE);
  // the feeding port: a Y with a purple cap (enteral connector) resting on the lap
  fillPart(c, mask().rect(110, 127, 5, 4), ramp('#e5dcc0'), { outline: 'soft' });
  fillPart(c, mask().rect(110, 131, 4, 4), ramp('#8a63b8'));
  fillPart(c, mask().rect(115, 128, 3, 3), ramp('#8a63b8'));
}

/** colostomy: a skin barrier ring on the lower left belly with a pale drainable pouch hanging from it. */
function paintColostomyBag(c: Canvas): void {
  // the skin barrier (wafer): a tan square stuck to the skin, the pouch hanging from its round coupling ring
  fillPart(c, mask().rect(101, 107, 12, 9), ramp('#d9c39a'), { outline: 'soft' });
  const pouch = mask().rows(110, [[102, 112]]).rect(101, 111, 13, 9).rows(120, [[101, 113], [102, 112], [103, 111], [104, 110]]);
  fillPart(c, pouch, ramp('#efe7d3'), { shadow: 2 });
  for (let y = 117; y < 123; y++) for (let x = 102; x <= 112; x++) if (pouch.has(x, y) && pouch.has(x + 1, y) && pouch.has(x, y + 1) && pouch.has(x - 1, y)) c.set(x, y, '#ddd0ae', 0.8); // contents settle low
  const ringM = mask().ellipse(107, 112, 3.5, 3).minus(mask().ellipse(107, 112, 2, 1.6));
  ringM.each((x, y) => c.set(x, y, y < 112 ? '#f7f1e2' : '#c8b88f')); // coupling ring, lit on top
  c.rect(102, 113, 1, 4, '#ffffff', 0.6); // shine on the plastic
  fillPart(c, mask().rect(104, 123, 7, 3), ramp('#c9bea0'), { outline: 'soft' }); // the closed outlet clip at the bottom
}

/** percutaneous drain: a small split-gauze dressing low on the left belly, the tube to a squeeze bulb of cloudy fluid on the lap. */
function paintPercutaneousDrain(c: Canvas): void {
  paintDressing(c, 95, 115, 7, 6, 'top-bottom');
  c.set(98, 117, '#c9b98e');
  drawTube(c, [[99, 118], [104, 121], [109, 124], [112, 127]], NEPHRO_TUBE);
  const bulb = mask().ellipse(114, 134, 4.5, 6);
  fillPart(c, bulb, ramp('#e4edf1'));
  bulb.each((x, y) => {
    if (y >= 133 && !ring(bulb).has(x, y) && bulb.has(x - 1, y) && bulb.has(x + 1, y) && bulb.has(x, y + 1))
      c.set(x, y, (x * 3 + y) % 5 === 0 ? '#ead9a0' : '#d4b86a'); // cloudy fluid in the bottom half
  });
  c.rect(112, 130, 1, 3, '#ffffff'); // shine on the plastic
  fillPart(c, mask().rect(112, 126, 4, 3), ramp('#c3ced6'), { outline: 'soft' }); // plug where the tube goes in
}

/** sternotomy: a long narrow dressing down the middle of the chest, held with strips of tape. */
function paintSternotomyDressing(c: Canvas): void {
  fillPart(c, mask().rect(89, 67, 6, 32), GAUZE, { outline: 'soft' });
  c.rect(91, 69, 1, 28, GAUZE_SHADE, 0.6); // the pad's fold along the incision
  for (const y of [70, 78, 86, 94]) fillPart(c, mask().rect(86, y, 12, 3), TAPE_R, { outline: 'soft' });
}

// ---------------------------------------------------------------- skin findings

/** flushing: the skin of the upper chest at the neckline turns blotchy red (the face is in findings/face.ts). */
function paintFlushedNeckline(c: Canvas, t: Tones): void {
  const dark = lightness(t.skin) < 0.45;
  const rnd = seeded(7);
  for (let y = 66; y < 76; y++) {
    const [x0, x1] = neckSpan(y);
    for (let x = x0; x <= x1; x++) {
      const a = (dark ? 0.5 : 0.42) - (y - 66) * 0.025 + (rnd() - 0.5) * 0.16;
      c.set(x, y, dark ? '#b8333c' : '#e0524f', a);
    }
  }
}

/** hypopigmented macules: a few pale, faintly scaly patches on the upper chest (the neck patches are in findings/neck.ts). */
function paintPalePatches(c: Canvas, t: Tones): void {
  const pale = blend(t.skin, '#f7efe3', lightness(t.skin) < 0.45 ? 0.42 : 0.6);
  const rim = blend(t.skin, '#f7efe3', 0.25);
  const patches = [mask().ellipse(87.5, 69.5, 2.6, 2), mask().ellipse(96.5, 71, 2.2, 1.7), mask().ellipse(91, 74, 1.5, 1.1)];
  for (const m of patches) {
    m.each((x, y) => {
      const [x0, x1] = neckSpan(y);
      if (y < 66 || y > 75 || x < x0 || x > x1) return;
      const edge = !m.has(x - 1, y) || !m.has(x + 1, y) || !m.has(x, y - 1) || !m.has(x, y + 1);
      c.set(x, y, edge ? rim : pale);
    });
  }
  for (const [x, y] of [[86, 69], [88, 70], [96, 71]]) c.set(x, y, '#fbf6ee', 0.7); // fine scale
}

/** zoster: a stripe of clustered blisters on red skin, wrapping round the patient's right chest and sloping down toward the front. */
function paintZosterBand(c: Canvas, t: Tones): void {
  const dark = lightness(t.skin) < 0.45;
  const win = mask().ellipse(64, 92, 21, 14).clipCols(64, 121);
  const rnd = seeded(31);
  const mid = (x: number) => 86 + (x - 64) * 0.42; // the band follows one rib dermatome down toward the midline
  const base = dark ? '#a8333a' : '#d8473e';
  // clusters of blisters sit on patches of red skin that join into a band
  const clusters: [number, number][] = [[66, -1], [71, 1], [77, -1], [82, 1]];
  win.each((x, y) => {
    let d = Math.abs(y - mid(x)) / 4.2;
    for (const [cx, dy] of clusters) d = Math.min(d, Math.hypot((x - cx) / 3.6, (y - mid(cx) - dy) / 3.2));
    d += (rnd() - 0.5) * 0.3;
    if (d < 1) c.set(x, y, base, d < 0.6 ? (dark ? 0.62 : 0.55) : 0.32);
  });
  // grouped vesicles: small clear-yellow domes with a lit top and a shadow under each
  const fluid = '#fbf1d6';
  const shadow = blend(base, '#3a1a1a', 0.4);
  const offsets: [number, number][][] = [
    [[0, 0], [2, -1], [1, 2], [-1, 1]],
    [[0, -1], [2, 0], [-1, 1], [1, 2], [3, 2]],
    [[0, 0], [-2, 0], [1, -2], [2, 1]],
    [[0, 0], [2, -1], [-1, 2], [1, 2], [-2, -1]],
  ];
  clusters.forEach(([cx, dy], i) => {
    const cy = Math.round(mid(cx) + dy);
    for (const [ox, oy] of offsets[i]) {
      const x = cx + ox;
      const y = cy + oy;
      if (!win.has(x, y) || !win.has(x, y + 1)) continue;
      c.set(x, y, fluid);
      c.set(x, y + 1, shadow, 0.8);
    }
  });
  for (const [x, y] of [[73, 88], [80, 93]]) if (win.has(x, y)) c.set(x, y, '#c9a05a'); // a couple starting to crust
}

/** flank bruise: the gown pulled aside on the patient's left lower ribs: a purple bruise, yellow-green rim, and a scrape. */
function paintFlankBruise(c: Canvas, t: Tones): void {
  const dark = lightness(t.skin) < 0.45;
  const win = mask().ellipse(121, 96, 19, 12).clipCols(62, 119);
  const rnd = seeded(12);
  const core = blend(t.skin, '#3c1f5c', dark ? 0.62 : 0.6);
  const mid = blend(t.skin, '#6a3f8c', dark ? 0.55 : 0.5);
  const rim = blend(t.skin, '#9a9a3a', dark ? 0.45 : 0.4);
  win.each((x, y) => {
    const d = Math.hypot((x - 112) / 6, (y - 95) / 5) + (rnd() - 0.5) * 0.3;
    if (d < 0.45) c.set(x, y, core);
    else if (d < 0.85) c.set(x, y, mid);
    else if (d < 1.15) c.set(x, y, rim, 0.85);
  });
  // a scrape: short parallel reddish lines with a few raw dots, across the lower ribs
  const scrape = dark ? '#b04a3c' : blend(t.skin, '#b8443a', 0.6);
  for (const k of [0, 2]) line(c, [105 + k, 103], [111 + k, 99], scrape);
  for (const [x, y] of [[107, 101], [110, 100], [109, 102]]) c.set(x, y, '#8a2e26');
}

// ---------------------------------------------------------------- the gown itself

/** flank-mass: the gown rises over a round bulge (a dome lit from the top-left, shadowed lower-right). */
function paintDome(c: Canvas, cx: number, cy: number, rx: number, ry: number): void {
  const lx = -0.45;
  const ly = -0.55;
  const lz = 0.7;
  const flat = lz;
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      if (x < 64 || x > 119) continue;
      const nx = (x + 0.5 - cx) / rx;
      const ny = (y + 0.5 - cy) / ry;
      const r2 = nx * nx + ny * ny;
      if (r2 > 1) continue;
      const nz = Math.sqrt(1 - r2) * 0.9 + 0.1;
      const dot = (lx * nx + ly * ny + lz * nz) / Math.hypot(nx, ny, nz);
      const diff = dot - flat;
      if (diff < -0.3 && r2 > 0.75) c.set(x, y, G.dark);
      else if (diff < -0.16) c.set(x, y, G.dark, 0.6);
      else if (diff > 0.22) c.set(x, y, G.hi, 0.6);
      else if (diff > 0.1) c.set(x, y, G.light);
    }
  // the gown stretched over it: a shallow fold curving round its lower side
  polyline(c, [[cx + 3, cy + ry + 1], [cx + 7, cy + ry - 1], [cx + 9, cy + ry - 4]], G.dark);
}

/** unkempt: the gown thrown on askew: it gapes open low on one side and the hem hangs uneven. */
function paintUnevenGown(c: Canvas, t: Tones): void {
  // the neckline sags open on the patient's right: more skin shows, edged by the gown
  const gap = mask();
  for (let y = 66; y <= 82; y++) {
    const [x0] = y <= 75 ? neckSpan(y) : [92];
    const left = Math.round(84 - (y - 66) * 0.15 - Math.max(0, 6 - Math.abs(y - 73)) * 0.6);
    const right = y <= 75 ? x0 - 1 : 91 - Math.round((y - 75) * 0.9);
    if (left <= right) gap.rect(left, y, right - left + 1, 1);
  }
  const s = ramp(shade(t.skin, -0.12));
  gap.each((x, y) => c.set(x, y, !gap.has(x - 1, y) || !gap.has(x, y - 1) ? s.dark : s.base));
  ring(gap).each((x, y) => {
    if (y > 66 && !(y <= 75 && x >= neckSpan(y)[0] && x <= neckSpan(y)[1])) c.set(x, y, G.outline);
  });
  // the hem on the patient's left hangs lower than on the right, with a twisted fold
  const hem = mask().rect(93, 122, 28, 4).rows(126, [[96, 120], [101, 119]]);
  fillPart(c, hem, G, { open: { top: true } });
  line(c, [100, 112], [104, 125], G.dark);
  line(c, [101, 112], [105, 125], G.light);
}

/** ecg-leads: electrode pads in the neckline, wires to a telemetry box sitting in the gown's chest pocket. */
function paintTelemetry(c: Canvas, sternotomy: boolean): void {
  // beside a sternotomy dressing the pads sit further out, peeking from under the gown's edge
  const pads: [number, number][] = sternotomy ? [[85, 74], [98, 74]] : [[87, 70], [96, 70]];
  for (const [x, y] of pads) {
    fillPart(c, mask().ellipse(x, y, 2.6, 2.6), ramp('#f2f2ee'), { outline: 'soft' }); // foam pad
    c.rect(x - 1, y - 1, 2, 2, '#8d969e'); // metal snap
    c.set(x - 1, y - 1, '#d4dadf');
  }
  // lead wires: white (right arm), black (left arm), red (left leg, its pad hidden under the gown)
  const [[ax, ay], [bx, by]] = pads;
  wire(c, [[ax - 1, ay + 2], [ax, ay + 8], [92, 86], [100, 90], [104, 92]], '#eceeef', '#a8b0b6');
  wire(c, [[bx, by + 2], [bx + 3, by + 9], [104, 85], [106, 92]], '#3a3f48', '#22262c');
  wire(c, [[91, 75], [93, 82], [99, 88], [108, 92]], '#c8423e', '#8f2c2a');
  // the gown pocket with the transmitter standing in it
  const box = ramp('#eef1f3');
  fillPart(c, mask().rect(101, 92, 11, 14), box);
  c.rect(103, 94, 7, 4, '#1d3a4f'); // small screen with a heart trace
  for (const [x, y] of [[103, 96], [104, 96], [105, 95], [106, 97], [107, 96], [108, 96], [109, 96]]) c.set(x, y, '#5be08a');
  c.set(110, 99, '#4f9a5a'); // status light
  const pocket = mask().rect(98, 99, 17, 13).rows(112, [[99, 113]]);
  fillPart(c, pocket, G, { shading: false });
  c.rect(99, 100, 15, 1, G.hi); // the pocket's hem
  c.rect(99, 101, 15, 1, G.dark);
}

/** A thin wire through points, with a darker shade on the side away from the light. */
function wire(c: Canvas, pts: [number, number][], col: string, dark: string): void {
  polyline(c, pts.map(([x, y]) => [x + 1, y] as [number, number]), dark);
  polyline(c, pts, col);
}

/** fetal-monitor: two elastic belts round the belly, each with a round transducer; their cables run off toward the monitor. */
function paintFetalBelts(c: Canvas, gravid: boolean): void {
  const belly = gravid ? mask().ellipse(92, 107, 33, 25) : mask().rect(64, 66, 56, 60);
  belly.clipCols(64, 119);
  const belt = ramp('#efc0cc');
  for (const base of gravid ? [92, 113] : [96, 112]) {
    const m = mask();
    for (let x = 60; x <= 124; x++) {
      const u = (x - 92) / 33;
      const y = Math.round(base + (gravid ? 3 * (1 - u * u) : 0)); // sags a little round the front of the dome
      m.rect(x, y, 1, 5);
    }
    m.and(belly);
    fillPart(c, m, belt, { open: { left: true, right: true } });
    m.each((x, y) => {
      if ((x + y) % 4 === 0 && m.has(x, y - 1) && m.has(x, y + 1)) c.set(x, y, belt.light); // elastic weave
    });
  }
  // contraction sensor high on the fundus, heart-rate sensor low on the patient's right
  const disc = ramp('#eef2f5');
  const sensors: [number, number][] = gravid ? [[101, 96], [81, 117]] : [[101, 98], [81, 114]];
  for (const [x, y] of sensors) {
    fillPart(c, mask().ellipse(x, y, 4.5, 4.5), disc);
    fillPart(c, mask().ellipse(x, y, 1.8, 1.8), ramp('#b9c4cc'), { outline: 'soft' });
  }
  // cables down toward the patient's right side, where they leave for the monitor beside the bed
  const [[ax, ay], [bx, by]] = sensors;
  wire(c, [[ax - 2, ay + 4], [ax - 6, ay + 10], [ax - 14, ay + 16], [ax - 26, ay + 22], [63, 124]], WIRE, shade(WIRE, -0.3));
  wire(c, [[bx - 3, by + 4], [bx - 8, by + 6], [bx - 14, by + 7], [63, 125]], WIRE, shade(WIRE, -0.3));
}
