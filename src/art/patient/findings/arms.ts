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
    for (const [x, y] of [[28, 48], [30, 52], [29, 55], [61, 47], [63, 54]]) px(x, y, '#b3262b');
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
    const red = blend(t.skin, '#c0403c', 0.6);
    for (const a of FOREARMS) {
      px(a.x + 1, 47, red); px(a.x + 2, 48, red);
      px(a.x, 51, red); px(a.x + 1, 52, red); px(a.x + 2, 53, '#6e2a24');
      px(a.x + 2, 55, red); px(a.x + 3, 56, red);
    }
  }
  if (f.has('track-marks')) {
    // dark marks and scabs along the vein on the inside of each forearm
    for (const a of FOREARMS) {
      rect(a.inner, 46, 1, 11, blend(t.skin, '#5d6fa3', 0.3));
      dots(p, [[a.inner, 47], [a.inner, 50], [a.inner, 53], [a.inner, 55]], '#5a3b33');
      px(a.inner, 52, '#8a3a2a');
      px(a.x + 1, 48, '#8a3a2a');
    }
  }
  if (f.has('rash-maculopapular')) {
    const red = blend(t.skin, '#c84a4a', 0.55);
    dots(p, [[28, 46], [29, 46], [30, 48], [29, 51], [28, 54], [28, 55], [30, 56], [62, 46], [64, 48], [63, 53], [62, 55], [63, 55], [61, 57]], red);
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
    const vein = blend(t.skin, '#5d6fa3', 0.35);
    for (const [vx, vy] of [[29, 46], [29, 47], [28, 48], [28, 49], [29, 50], [29, 51], [28, 52], [28, 53], [29, 54]]) px(vx, vy, vein);
    for (const [vx, vy] of [[30, 47], [29, 49], [30, 51], [29, 53]]) px(vx, vy, t.skinLight); // highlight on the bulging vein
    rect(28, 56, 3, 1, blend(t.skin, '#c98b84', 0.5)); // healed incision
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
