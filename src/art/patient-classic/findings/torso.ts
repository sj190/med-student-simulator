import { blend, shade, dots, BLOODY_TUBE, GAUZE_SHADE, GOWN, GOWN_DARK, TAPE, WHITE, WIRE, type Painter, type Tones } from '../common';

// Torso finding overlays (upper layer: chest, belly and flanks over or under the gown). Drawn with the
// legacy painter (old grid). The belly shapes for ascites, distended-abdomen and gravid-abdomen are part
// of the plain torso in body-upper.ts.
// Hooks, called by body-upper.ts in this order:
//   paintTorsoBulges     after the gown and belly, before the gown dots: flank-mass-right
//   paintTorsoFindings   after the neckline: flushing (neckline), hypopigmented-macules-trunk (chest),
//                        unkempt (crooked gown), rash-vesicular-band, abdominal-dressing, rlq-dressing,
//                        gastrostomy-tube, flank-bruise, chest-dressing, ecg-leads, sternotomy-dressing,
//                        colostomy-bag, percutaneous-drain, nephrostomy-tube(-right) (flank dressings),
//                        fetal-monitor (belts)
//   paintChestOverArms   after the arms: chest-wall-dressing-right, chest-tube (dressing and tube)

/** Hook: after the gown and belly, before the gown dots. */
export function paintTorsoBulges(p: Painter, f: ReadonlySet<string>): void {
  const { rect } = p;
  if (f.has('flank-mass-right')) {
    // a firm, round bulge under the gown on the patient's right side of the belly (viewer's left): a dark outline,
    // light on its upper left and shade on its lower right, like the swollen bellies
    const lit = blend(GOWN, '#ffffff', 0.35);
    const side = blend(GOWN, GOWN_DARK, 0.6);
    const cx = 37;
    const cy = 53;
    const inside = (x: number, y: number) => ((x - cx) / 5.5) ** 2 + ((y - cy) / 5.5) ** 2 <= 1;
    for (let y = 47; y <= 59; y++) {
      for (let x = 31; x <= 43; x++) {
        if (!inside(x, y)) continue;
        const rim = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
        const dx = (x - cx) / 5.5;
        const dy = (y - cy) / 5.5;
        let c = GOWN;
        if (rim) c = GOWN_DARK;
        else if (dx + dy > 0.6) c = side;
        else if ((dx + 0.4) ** 2 + (dy + 0.4) ** 2 < 0.12) c = lit;
        p.px(x, y, c);
      }
    }
    rect(cx - 3, cy + 6, 7, 1, GOWN_DARK); // shadow under the bulge
  }
}

/** Hook: after the neckline. */
export function paintTorsoFindings(p: Painter, t: Tones, f: ReadonlySet<string>): void {
  const { rect, px } = p;
  if (f.has('flushing')) {
    // the whole upper chest in the neckline is red, joining the red neck (findings/neck.ts) and face
    const red = blend(t.skinShade, '#d9534f', 0.48);
    rect(42, 34, 8, 2, red);
    rect(43, 36, 6, 1, red);
    rect(44, 37, 4, 1, red);
  }
  if (f.has('hypopigmented-macules-trunk')) {
    // pale, slightly scaly patches on the upper chest at the neckline (the neck patches are painted with the neck)
    const pale = blend(t.skin, '#f4ece2', 0.6);
    rect(42, 34, 3, 2, pale);
    rect(47, 35, 3, 1, pale);
    rect(45, 36, 2, 2, pale);
  }
  if (f.has('unkempt')) paintUnevenGown(p);
  if (f.has('rash-vesicular-band')) paintZosterBand(p, t);
  if (f.has('abdominal-dressing')) paintAbdominalDressing(p, t);
  if (f.has('rlq-dressing')) {
    // small square dressing low on the patient's right belly (viewer's left), over a kidney graft or appendix site
    rect(35, 56, 9, 1, GOWN_DARK); // gown edge lifted
    rect(36, 57, 8, 4, t.skin);
    rect(37, 57, 5, 3, WHITE);
    rect(37, 59, 5, 1, GAUZE_SHADE);
    rect(36, 57, 1, 2, TAPE);
    rect(42, 57, 1, 2, TAPE);
    rect(36, 61, 8, 1, t.skinShade);
  }
  if (f.has('gastrostomy-tube')) {
    // feeding tube out of the upper belly on the patient's left: round skin disc, tube with a capped end
    rect(49, 52, 8, 5, t.skin);
    rect(48, 51, 10, 1, GOWN_DARK); // gown edge lifted
    rect(51, 53, 3, 3, WHITE); // disc at the skin
    px(52, 54, '#c9b98e');
    p.line([[53, 55], [55, 58], [56, 62]], '#e3dcb2');
    rect(55, 62, 3, 2, '#7d8b96'); // capped port
  }
  if (f.has('flank-bruise')) paintFlankBruise(p, t);
  if (f.has('chest-dressing')) paintChestDressing(p, t);
  if (f.has('ecg-leads')) {
    // telemetry: electrode pads peeking out at the neckline, wires running to a small transmitter in the gown pocket
    rect(42, 34, 2, 2, WHITE);
    rect(48, 34, 2, 2, WHITE);
    px(43, 35, '#5a5a5a');
    px(48, 35, '#5a5a5a');
    p.line([[43, 36], [47, 40], [51, 45]], '#f2f2f2');
    p.line([[48, 36], [51, 40], [53, 45]], '#c8423e');
    p.line([[46, 37], [49, 41], [52, 45]], '#3f8a52');
    rect(50, 45, 7, 7, '#f4f4f4'); // transmitter
    rect(50, 51, 7, 1, '#9aa7b1');
    rect(56, 45, 1, 7, '#c4ccd2');
    rect(51, 46, 4, 2, '#2f6fb3'); // small screen
    px(54, 49, '#4f9a5a'); // status light
  }
  if (f.has('sternotomy-dressing')) {
    // long narrow dressing down the middle of the chest, showing in a V where the gown is opened
    rect(43, 33, 6, 12, t.skin);
    rect(42, 33, 1, 12, GOWN_DARK);
    rect(49, 33, 1, 12, GOWN_DARK);
    rect(44, 34, 4, 11, WHITE);
    rect(47, 34, 1, 11, GAUZE_SHADE);
    for (const y of [35, 39, 43]) rect(43, y, 6, 1, TAPE);
  }
  if (f.has('colostomy-bag')) paintColostomyBag(p, t);
  if (f.has('percutaneous-drain')) paintPercutaneousDrain(p, t);
  // nephrostomy-tube(-right): the gown is lifted low on that flank, just inside the arm, to show a taped dressing with
  // the tube coming out of it and running off behind the arm (to the bag on the bed frame, findings/equipment.ts)
  if (f.has('nephrostomy-tube-right')) paintFlankDressing(p, t, 32, -1);
  if (f.has('nephrostomy-tube')) paintFlankDressing(p, t, 59, 1);
  if (f.has('fetal-monitor')) paintFetalBelts(p, f.has('gravid-abdomen'));
}

/** Hook: after the arms (the chest tube runs down past the hand). */
export function paintChestOverArms(p: Painter, f: ReadonlySet<string>): void {
  const { rect, px } = p;
  if (f.has('chest-wall-dressing-right') && !f.has('chest-tube')) {
    // square gauze dressing on the right side of the chest where a chest tube was removed, with a small old stain
    rect(32, 45, 5, 5, WHITE);
    rect(32, 49, 5, 1, GAUZE_SHADE);
    rect(36, 45, 1, 5, GAUZE_SHADE);
    px(34, 47, '#c99a92'); // spot of old drainage on the gauze
    rect(32, 44, 5, 1, TAPE);
    rect(32, 50, 5, 1, TAPE);
    rect(37, 46, 1, 3, TAPE);
  }
  if (f.has('chest-tube')) {
    // tube out of a dressing on the side of the chest, down past the hand to the drain on the floor
    rect(32, 46, 4, 4, WHITE);
    rect(32, 49, 4, 1, GAUZE_SHADE);
    p.line([[33, 50], [33, 57], [30, 62]], BLOODY_TUBE);
    p.line([[34, 50], [34, 57], [31, 62]], '#c98f8f');
  }
}

/**
 * Flank dressing for a nephrostomy tube: a 5-wide window of skin low on the flank where the gown is lifted, a taped
 * white dressing, and the tube running out sideways behind the arm. `edgeX` is the column beside the arm,
 * `dir` -1 for the patient's right flank (arm on the viewer's left), 1 for the left flank.
 */
function paintFlankDressing({ rect, px }: Painter, t: Tones, edgeX: number, dir: number): void {
  const x0 = dir < 0 ? edgeX : edgeX - 4;
  const tube = '#e6d9a0'; // urine-tinted tube
  rect(x0, 54, 5, 6, t.skin);
  rect(x0, 53, 5, 1, GOWN_DARK); // lifted gown edge
  rect(dir < 0 ? x0 + 5 : x0 - 1, 53, 1, 7, GOWN_DARK);
  rect(x0, 59, 5, 1, t.skinShade);
  rect(x0 + 1, 55, 3, 3, WHITE);
  rect(x0 + 1, 57, 3, 1, GAUZE_SHADE);
  rect(x0 + 1, 54, 3, 1, TAPE);
  rect(x0 + 1, 58, 3, 1, TAPE);
  rect(dir < 0 ? x0 : x0 + 3, 56, 2, 1, tube); // the tube leaves the dressing towards the arm
  px(x0 + 2, 56, '#b8a56a'); // where it enters the skin
}

/**
 * fetal-monitor: two belts around the belly, each with a round transducer; wires lead off to the monitor.
 * Kept inside the body edges (x 32..59); with gravid-abdomen the belts follow the pregnant dome drawn in
 * body-upper.ts (centre 46,54, 16 x 12.5 legacy pixels), drooping at the sides as they wrap around it.
 */
function paintFetalBelts({ rect, px, line }: Painter, gravid: boolean): void {
  const cx = 46;
  for (const base of gravid ? [48, 57] : [50, 57]) {
    for (let x = 32; x <= 59; x++) {
      let y = base;
      if (gravid) {
        const dy = (base - 54) / 12.5;
        const half = 16 * Math.sqrt(Math.max(0, 1 - dy * dy));
        if (Math.abs(x - cx) > half - 0.5) continue; // stay on the dome
        y = base + Math.round(2 * ((x - cx) / 16) ** 2);
      }
      px(x, y, '#f0c6cf');
      px(x, y + 1, '#d79aa8');
    }
  }
  const [top, low] = gravid ? [[38, 46], [49, 55]] : [[38, 49], [49, 56]];
  for (const [x, y] of [top, low]) {
    rect(x + 1, y, 2, 1, '#eef2f5');
    rect(x, y + 1, 4, 2, '#eef2f5');
    rect(x + 1, y + 3, 2, 1, '#c3ced6');
    px(x + 1, y + 1, '#9aa7b1');
  }
  line([[top[0] + 1, top[1] + 4], [35, 58], [32, 62]], WIRE);
  line([[low[0] + 1, low[1] + 4], [42, 62], [33, 62]], WIRE);
}

/** unkempt: gown buttoned unevenly; one side of the collar rides higher than the other. */
function paintUnevenGown({ rect, px, line }: Painter): void {
  const seam = shade(GOWN_DARK, -0.2);
  rect(50, 31, 3, 4, GOWN); // one side of the collar sticks up
  rect(52, 31, 1, 4, GOWN_DARK);
  px(50, 31, GOWN_DARK);
  line([[48, 37], [43, 50]], seam); // the front closes crooked
  rect(47, 41, 3, 1, seam); // ties done up at mismatched heights
  rect(41, 47, 3, 1, seam);
}

/** rash-vesicular-band: the gown is pulled aside on the patient's right flank to show a band of blisters on red skin. */
function paintZosterBand(p: Painter, t: Tones): void {
  const { rect, px, line } = p;
  const rows: [number, number][] = [[40, 4], [41, 5], [42, 6], [43, 7], [44, 8], [45, 8], [46, 8], [47, 8], [48, 7], [49, 6], [50, 5]];
  for (const [y, w] of rows) {
    rect(32, y, w, 1, t.skin);
    px(32 + w, y, GOWN_DARK); // edge of the gown
  }
  rect(32, 40, 1, 11, t.skinShade);
  const red = blend(t.skin, '#d0453a', 0.5);
  line([[32, 42], [38, 46]], red);
  line([[32, 43], [39, 47]], red);
  line([[32, 44], [38, 48]], red);
  dots(p, [[33, 43], [35, 44], [36, 46], [38, 47], [34, 45]], '#fbf1d6');
}

/** abdominal-dressing: the gown edge is lifted a little, showing a white dressing taped on the belly. */
function paintAbdominalDressing({ rect }: Painter, t: Tones): void {
  rect(38, 57, 16, 5, t.skin);
  rect(37, 56, 18, 1, GOWN_DARK); // gown edge
  rect(41, 57, 10, 4, WHITE);
  rect(41, 60, 10, 1, GAUZE_SHADE);
  rect(40, 57, 1, 3, TAPE);
  rect(51, 57, 1, 3, TAPE);
  rect(38, 61, 16, 1, t.skinShade);
}

/** flank-bruise: the gown is pulled aside on the patient's left lower ribs to show a purple bruise with a scrape. */
function paintFlankBruise(p: Painter, t: Tones): void {
  const { rect, px, line } = p;
  const rows: [number, number][] = [[44, 4], [45, 5], [46, 6], [47, 7], [48, 7], [49, 7], [50, 7], [51, 6], [52, 5], [53, 4]];
  for (const [y, w] of rows) {
    rect(60 - w, y, w, 1, t.skin);
    px(59 - w, y, GOWN_DARK); // edge of the gown
  }
  rect(59, 44, 1, 10, t.skinShade);
  const bruise = blend(t.skin, '#5b3f8c', 0.55);
  const bruiseEdge = blend(t.skin, '#8a7a3c', 0.35); // yellow-green rim
  rect(55, 47, 4, 4, bruise);
  rect(54, 48, 1, 2, bruiseEdge);
  rect(55, 46, 3, 1, bruiseEdge);
  rect(55, 51, 3, 1, bruiseEdge);
  px(56, 48, shade(bruise, -0.2));
  line([[54, 52], [57, 49]], blend(t.skin, '#b8443a', 0.5)); // handlebar scrape
}

/** colostomy-bag: the gown is lifted on the patient's lower left belly to show a pale pouch stuck on with a round flange. */
function paintColostomyBag({ rect, px }: Painter, t: Tones): void {
  rect(48, 54, 10, 8, t.skin);
  rect(47, 53, 12, 1, GOWN_DARK); // gown edge
  rect(50, 55, 6, 6, '#e7dcc2'); // pouch
  rect(50, 60, 6, 1, '#cbbf9f');
  rect(56, 55, 1, 6, '#cbbf9f');
  rect(51, 55, 3, 2, '#d9c9a3'); // round flange where it sticks to the skin
  px(52, 56, '#b98a6a');
}

/** percutaneous-drain: a small dressing low on the patient's left belly with a thin tube running out to a collection bulb. */
function paintPercutaneousDrain({ rect, px, line }: Painter, t: Tones): void {
  rect(47, 56, 8, 5, t.skin);
  rect(46, 55, 10, 1, GOWN_DARK); // gown edge
  rect(48, 57, 4, 3, WHITE); // small square dressing
  rect(48, 59, 4, 1, GAUZE_SHADE);
  px(50, 58, '#c9b98e'); // tube exits through the dressing
  line([[51, 58], [55, 60], [57, 64]], '#d8d2b8');
  rect(55, 64, 5, 6, '#e9dfb8'); // collection bulb
  rect(56, 66, 3, 3, '#c9a65a'); // cloudy fluid inside
  rect(59, 64, 1, 6, '#cbbf9f');
  rect(55, 69, 5, 1, '#cbbf9f');
}

/** chest-dressing: a square white dressing high on the patient's left chest, edge showing at the gown's neckline. */
function paintChestDressing({ rect }: Painter, t: Tones): void {
  rect(50, 36, 8, 6, t.skin);
  rect(50, 42, 8, 1, GOWN_DARK); // gown edge folded back
  rect(51, 37, 6, 4, WHITE);
  rect(51, 40, 6, 1, GAUZE_SHADE);
  rect(50, 37, 1, 3, TAPE);
  rect(57, 37, 1, 3, TAPE);
}
