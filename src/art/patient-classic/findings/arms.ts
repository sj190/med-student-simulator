import { blend, shade, dots, limpArm, paintBullseye, paintWelt, FOREARMS, GAUZE_SHADE, GOWN_DARK, WHITE, type Painter, type Tones } from '../common';

// Arm finding overlays (upper layer: gown sleeves and bare forearms; the hands are on their own layer,
// see findings/hands.ts). Drawn with the legacy painter (old grid). The limp arm position for
// arm-weakness-left/-right is part of the plain arms in body-upper.ts.
// Hook, called by body-upper.ts right after the plain arms:
//   paintArmFindings   thin-wasted (bony shoulders, thin forearms), petechiae (arms), burns-arms,
//                      psoriasis-plaques, bullae-forearms, excoriations, track-marks, rash-maculopapular,
//                      rash-linear-vesicles, urticaria, av-fistula-right, erythema-migrans (arm ring),
//                      ecchymoses (arms), forearm-bandage, forearm-bandage-right, cast-arm and
//                      thumb-spica-left (forearm cast), arm-sling-right/-left, iv-line / iv-bag /
//                      insulin-drip (IV dressing)

/** Hook: right after the plain arms. */
export function paintArmFindings(p: Painter, t: Tones, f: ReadonlySet<string>): void {
  const { rect, px } = p;
  if (f.has('thin-wasted')) {
    px(33, 34, GOWN_DARK); // bony shoulder tips
    px(58, 34, GOWN_DARK);
  }
  if (f.has('petechiae')) {
    // a scatter of tiny, sharp, deep purple-red pinpoint dots over both forearms (single pixels, darker than a rash)
    const dot = blend(t.skin, '#7a0a28', 0.85);
    for (const [x, y] of [[28, 46], [30, 47], [29, 49], [28, 51], [30, 52], [29, 54], [28, 56], [30, 56],
      [62, 46], [64, 47], [61, 49], [63, 50], [62, 52], [64, 54], [61, 55], [63, 56]]) px(x, y, dot);
  }
  paintForearmSkin(p, t, f);
  if (f.has('forearm-bandage')) paintForearmBandage(p);
  if (f.has('forearm-bandage-right')) {
    // white bandage wrapped around the patient's right forearm (mirror of forearm-bandage)
    rect(26, 46, 6, 10, WHITE);
    rect(26, 46, 1, 10, GAUZE_SHADE);
    for (const y of [48, 51, 54]) p.line([[26, y], [31, y + 1]], GAUZE_SHADE);
  }
  if (f.has('cast-arm') || f.has('thumb-spica-left')) paintCast(p, limpArm(f, 60) ? 62 : 58);
  // arm-sling-right/-left: a navy fabric pouch cradling the forearm, strap across the chest to the other shoulder
  for (const [id, x, strapTo] of [['arm-sling-right', 26, 54], ['arm-sling-left', 59, 38]] as [string, number, number][]) {
    if (!f.has(id)) continue;
    const sling = '#3d5a80';
    rect(x, 48, 7, 9, sling);
    rect(x, 56, 7, 1, shade(sling, -0.25));
    rect(x === 26 ? x + 6 : x, 48, 1, 9, shade(sling, -0.25));
    p.line([[x === 26 ? x + 6 : x, 48], [strapTo, 35]], shade(sling, 0.15));
  }
  if (f.has('iv-line') || f.has('iv-bag') || f.has('insulin-drip')) {
    rect(60, 49, 5, 4, '#e9f1f5'); // clear dressing
    rect(61, 50, 3, 2, WHITE);
    px(64, 51, '#7cc4ff'); // hub
  }
}

/** Skin findings on both forearms. */
function paintForearmSkin(p: Painter, t: Tones, f: ReadonlySet<string>): void {
  const { rect, px } = p;
  if (f.has('thin-wasted')) {
    // thin forearms: a shadow down the inner edge makes them narrower
    for (const a of FOREARMS) rect(a.inner, 46, 1, 11, t.skinShade);
  }
  if (f.has('burns-arms')) {
    // red, blistered skin with white patches on both forearms
    const burn = blend(t.skin, '#d0453a', 0.55);
    for (const a of FOREARMS) {
      rect(a.x, 47, 4, 9, burn);
      rect(a.outer, 47, 1, 9, blend(t.skinShade, '#a8302a', 0.55));
      rect(a.x + 1, 49, 2, 1, '#f1ebe2');
      px(a.x + 2, 53, '#f1ebe2');
      px(a.x + 1, 54, '#f1ebe2');
      px(a.x + 2, 51, '#f6e6bd'); // blister
    }
  }
  if (f.has('psoriasis-plaques')) {
    // thick, sharply outlined salmon-red plaques with silvery scale on the outer forearms below the elbows
    const plaque = blend(t.skin, '#d0505a', 0.6);
    const scale = '#e6e4de';
    for (const a of FOREARMS) {
      rect(a.x, 46, 4, 3, plaque);
      px(a.x + 1, 46, scale); px(a.x + 2, 47, scale); px(a.outer, 47, scale);
      rect(a.x + 1, 52, 2, 2, plaque);
      px(a.x + 1, 52, scale);
    }
  }
  if (f.has('bullae-forearms')) {
    // tense, dome-shaped blisters on red patches on the inner forearms (bullous pemphigoid)
    const base = blend(t.skin, '#d0505a', 0.45);
    const fluid = '#f1e2a6';
    const shine = '#fffbe6';
    for (const a of FOREARMS) {
      rect(a.inner - (a.inner > a.outer ? 2 : 0), 47, 3, 4, base);
      rect(a.x + 1, 48, 2, 2, fluid); px(a.x + 1, 48, shine);
      rect(a.x, 53, 3, 3, base);
      px(a.x + 1, 54, fluid); px(a.x + 2, 54, fluid); px(a.x + 1, 55, '#c79a6a');
    }
  }
  if (f.has('excoriations')) {
    // short red scratch lines with tiny scabs on both forearms (scratching an itch)
    const red = blend(t.skin, '#c0302c', 0.72);
    const scab = '#5e2420';
    for (const a of FOREARMS) {
      p.line([[a.x, 46], [a.x + 2, 48]], red); px(a.x + 2, 48, scab);
      p.line([[a.x + 1, 46], [a.x + 3, 48]], red);
      p.line([[a.x, 50], [a.x + 2, 53]], red); px(a.x + 1, 51, scab);
      p.line([[a.x + 1, 54], [a.x + 3, 56]], red); px(a.x + 3, 56, scab);
    }
  }
  if (f.has('track-marks')) {
    // dark marks and scabs along the vein on the inside of each forearm
    // a darkened vein line with a row of dark scabs, each with a pale scarred ring beside it
    for (const a of FOREARMS) {
      const toward = a.inner > a.outer ? -1 : 1; // one pixel in from the inner edge
      rect(a.inner, 46, 1, 11, blend(t.skin, '#4a3d8f', 0.45));
      for (const y of [47, 50, 53, 55]) {
        px(a.inner, y, '#4a1a16');
        px(a.inner + toward, y, blend(t.skin, '#f4e4da', 0.45));
      }
      px(a.inner, 52, '#8a3a2a');
      px(a.x + 1, 48, '#8a3a2a');
    }
  }
  if (f.has('rash-maculopapular')) {
    // flat red spots and slightly raised blotches, some running together (bigger and lighter than petechiae)
    const red = blend(t.skin, '#d8414a', 0.62);
    dots(p, [[30, 48], [27, 49], [30, 53], [28, 55], [30, 56], [64, 48], [61, 49], [63, 53], [64, 56], [61, 57]], red);
    for (const [x, y] of [[28, 46], [28, 51], [29, 54], [62, 46], [62, 51], [61, 54]]) rect(x, y, 2, 2, red);
  }
  if (f.has('rash-linear-vesicles')) {
    // streaks of red skin with small clear blisters where a plant brushed across both forearms
    const red = blend(t.skin, '#c43d3d', 0.7);
    const blister = '#fff6e0';
    p.line([[27, 47], [30, 52]], red);
    p.line([[28, 50], [30, 55]], red);
    p.line([[64, 46], [61, 51]], red);
    p.line([[63, 51], [61, 55]], red);
    dots(p, [[28, 48], [29, 50], [29, 53], [30, 55], [63, 47], [62, 49], [62, 52], [61, 54]], blister);
  }
  if (f.has('urticaria')) {
    for (const [x, y] of [[27, 47], [28, 53], [61, 46], [62, 54]]) paintWelt(p, t, x, y);
  }
  if (f.has('av-fistula-right')) {
    // healed radiocephalic fistula on the patient's right forearm: a raised, winding vein with a short scar near the wrist
    const vein = blend(t.skin, '#4a3d8f', 0.55);
    const veinLow = shade(vein, -0.2);
    for (const [vx, vy] of [[29, 46], [29, 47], [28, 48], [28, 49], [29, 50], [29, 51], [28, 52], [28, 53], [29, 54], [29, 55]]) px(vx, vy, vein);
    for (const [vx, vy] of [[30, 46], [29, 48], [29, 49], [30, 50], [29, 52], [29, 53]]) px(vx, vy, veinLow); // the vein is thick and winding
    for (const [vx, vy] of [[28, 46], [28, 47], [28, 50], [28, 51], [28, 54]]) px(vx, vy, t.skinLight); // light on the bulging vein
    rect(28, 56, 3, 1, blend(t.skin, '#d99a92', 0.6)); // healed incision near the wrist
    px(28, 57, shade(t.skin, -0.3)); // stitch marks
    px(30, 57, shade(t.skin, -0.3));
  }
  if (f.has('erythema-migrans')) paintBullseye(p, t, 61, 50, 4, 6); // a ring on the patient's left forearm, below where an IV sits
  if (f.has('ecchymoses')) {
    const bruise = blend(t.skin, '#5b3f86', 0.55);
    rect(28, 48, 3, 3, bruise);
    px(29, 49, blend(t.skin, '#3f2a66', 0.7));
    rect(29, 55, 2, 1, bruise);
    rect(61, 46, 2, 2, blend(t.skin, '#9a9a3a', 0.4)); // an older, yellow-green one
    rect(62, 54, 3, 2, bruise);
    px(63, 54, blend(t.skin, '#3f2a66', 0.7));
  }
}

/** forearm-bandage: white bandage wrapped around the patient's left forearm. */
function paintForearmBandage({ rect, line }: Painter): void {
  rect(60, 46, 6, 10, WHITE);
  rect(65, 46, 1, 10, GAUZE_SHADE);
  for (const y of [48, 51, 54]) line([[60, y + 1], [65, y]], GAUZE_SHADE); // the wraps
}

/** cast-arm: white cast on the patient's left forearm and wrist, down to `bottom`. */
function paintCast({ rect, px }: Painter, bottom: number): void {
  rect(60, 46, 6, 1, '#d9cfb9'); // padding at the top edge
  rect(60, 47, 6, bottom - 47, '#f3f1ea');
  rect(64, 47, 2, bottom - 47, '#d9d6cc');
  px(62, 50, '#e2dfd6');
  px(61, 54, '#e2dfd6');
}
