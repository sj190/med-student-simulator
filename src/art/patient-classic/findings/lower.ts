import { blend, shade, paintBullseye, GAUZE_SHADE, GOWN, GOWN_DARK, SOCK, SOCK_DARK, URINE_TUBE, WHITE, type Leg, type Painter, type Tones } from '../common';

// Lower-layer finding overlays: hips, lap, shins and feet. Drawn with the legacy painter (old grid).
// Owns: pelvic-binder, external-fixator-pelvis, suprapubic-catheter (dressing + tube), cellulitis-leg-left
// (colour; the wider shin is in body-lower.ts), erythema-migrans (leg ring), knee-swelling-right,
// knee-effusion-right, ankle-swelling-left, thigh-mass-right, crutches, ischemic-leg-right,
// leg-splint-right, hip-spica-cast, necrotizing-leg-left, leg-dressing-left, knee-dressing-right, afo-right,
// leg-dressing-right, erythema-nodosum, purpura-legs, petechiae (legs), ecchymoses (legs), podagra,
// tibia-bowed-right, leg-cast-right, leg-rotated-right, foley-catheter (tube on the lap).

/** Hook: after the lap, before the shins. */
export function paintLapFindings(p: Painter, f: ReadonlySet<string>): void {
  const { rect } = p;
  if (f.has('pelvic-binder')) {
    // pelvic binder: a wide dark strap wrapped around the hips over the gown, with a buckle at the front
    rect(31, 63, 30, 5, '#3c4650');
    rect(31, 63, 30, 1, '#59636d');
    rect(31, 67, 30, 1, '#2a3138');
    rect(43, 63, 5, 5, '#b8bec4');
    rect(44, 64, 3, 3, '#3c4650');
  }
  if (f.has('external-fixator-pelvis')) {
    // anterior pelvic external fixator: pins into each hip bone joined by a metal bar across the front of the hips
    const metal = '#9aa4ad';
    const dark = '#4a5158';
    for (const x of [34, 36, 55, 57]) rect(x, 63, 1, 6, dark);
    rect(30, 65, 32, 2, metal);
    rect(30, 66, 32, 1, dark);
    for (const x of [33, 54]) rect(x, 64, 5, 4, '#5f6870');
  }
  if (f.has('suprapubic-catheter')) {
    // suprapubic catheter: a small dressing low on the belly, the tube running to the bag on the bed frame
    rect(44, 63, 4, 3, WHITE);
    rect(44, 65, 4, 1, GAUZE_SHADE);
    p.line([[47, 64], [53, 65], [59, 68], [62, 71], [66, 72]], URINE_TUBE);
  }
}

/** Hook: after the plain shins, before the socks. `legs` = [patient's right, patient's left]. */
export function paintLegFindings(p: Painter, t: Tones, f: ReadonlySet<string>, legs: Leg[]): void {
  const { rect, px } = p;
  if (f.has('cellulitis-leg-left')) paintCellulitis(p, t, legs[1]);
  if (f.has('erythema-migrans')) paintBullseye(p, t, legs[0].x, 73, 5, 6); // a ring just below the patient's right knee
  if (f.has('knee-swelling-right')) paintSwollenKnee(p, t, legs[0]);
  else if (f.has('knee-effusion-right')) paintSwollenKnee(p, t, legs[0], false);
  if (f.has('ankle-swelling-left')) {
    // puffy left ankle without redness (arthritis): a round swelling bulging out on both sides above the sock
    const { x, w } = legs[1];
    rect(x - 1, 78, w + 2, 7, t.skin);
    rect(x - 2, 80, w + 4, 4, t.skin);
    rect(x + w, 78, 1, 7, t.skinShade); // shaded outer side
    rect(x + w + 1, 80, 1, 4, t.skinDark);
    rect(x - 1, 80, 1, 3, t.skinLight); // shine on the tight skin
    px(x + 1, 79, t.skinLight);
    rect(x, 77, w, 1, t.skinShade); // the narrower shin above the swelling
  }
  if (f.has('thigh-mass-right')) {
    // firm, rounded bulge above the patient's right knee, lifting the gown and pushing out past the lap; skin not red
    const lit = blend(GOWN, '#ffffff', 0.35);
    const edge = shade(GOWN_DARK, -0.25);
    rect(30, 62, 12, 7, GOWN); // the dome
    rect(31, 61, 9, 1, GOWN);
    rect(32, 62, 6, 1, lit); // light on its top
    rect(31, 63, 4, 2, lit);
    rect(29, 63, 1, 5, edge); // outline round the outer and lower side
    px(30, 62, edge);
    px(30, 68, edge);
    rect(31, 69, 10, 1, edge);
    rect(42, 63, 1, 5, edge);
    px(41, 62, edge);
    px(41, 68, edge);
    rect(38, 64, 3, 4, GOWN_DARK); // shade on the far side of the bulge
  }
  if (f.has('crutches')) {
    // a pair of crutches leaning against the bed on the patient's left
    const metal = '#8a949d';
    const dark = '#3a3f44';
    for (const cx of [70, 74]) {
      p.line([[cx, 40], [cx + 2, 88]], metal);
      p.line([[cx + 3, 40], [cx + 3, 88]], metal);
      rect(cx - 1, 38, 5, 2, dark); // underarm pad
      rect(cx + 1, 60, 3, 1, dark); // hand grip
      rect(cx + 1, 88, 3, 2, dark); // rubber tip
    }
  }
  if (f.has('ischemic-leg-right')) {
    // the patient's right shin pale and waxy with blue-purple mottling toward the foot
    const { x, w } = legs[0];
    const pale = blend(t.skin, '#e8e4e0', 0.55);
    rect(x, 72, w - 2, 12, pale);
    rect(x + w - 2, 72, 2, 12, blend(t.skinShade, '#d8d4d0', 0.5));
    const mottle = blend(pale, '#6a55a0', 0.6);
    for (const [mx, my] of [[3, 75], [1, 77], [4, 78], [2, 80], [0, 81], [4, 81], [1, 83], [3, 83]]) rect(x + mx, my, 2, 1, mottle);
    for (const [mx, my] of [[2, 79], [5, 82], [0, 83], [2, 82]]) px(x + mx, my, mottle);
  }
  if (f.has('leg-splint-right')) {
    // padded splint along the patient's right leg, held with a tan elastic wrap
    const { x, w } = legs[0];
    rect(x - 1, 72, w + 2, 11, '#efe9da');
    for (let y = 73; y < 83; y += 3) rect(x - 1, y, w + 2, 1, '#c9a77c');
    rect(x + w, 72, 1, 11, '#d9d0bb');
  }
  if (f.has('hip-spica-cast')) {
    // hip spica cast: white cast over the hips and lap, the whole right leg and the left leg to the knee, with a bar between
    const cast = '#f3f1ea';
    const castShade = '#d9d6cc';
    rect(32, 59, 28, 11, cast);
    rect(32, 69, 28, 1, castShade);
    rect(44, 63, 4, 6, '#e4e1d8'); // opening at the diaper area
    const [r, l] = legs;
    rect(r.x - 1, 70, r.w + 2, 14, cast);
    rect(r.x + r.w - 1, 70, 2, 14, castShade);
    rect(l.x - 1, 70, l.w + 2, 6, cast);
    rect(l.x + l.w - 1, 70, 2, 6, castShade);
    rect(r.x + r.w + 1, 74, l.x - r.x - r.w - 2, 2, '#c9b98e'); // wooden bar between the legs
  }
  if (f.has('necrotizing-leg-left')) {
    // the patient's left shin dusky purple-gray with a few dark fluid-filled blisters (late necrotizing infection)
    const { x, w } = legs[1];
    const dusky = blend(t.skin, '#6e5a78', 0.5);
    rect(x, 74, w, 9, dusky);
    rect(x + w - 2, 74, 2, 9, shade(dusky, -0.2));
    for (const [bx, by] of [[1, 76], [4, 79], [2, 81]]) {
      rect(x + bx, by, 2, 2, '#5a3a4a');
      px(x + bx, by, '#8a6a7a'); // shine on the blister
    }
  }
  if (f.has('leg-dressing-left')) {
    // bulky gauze dressing wrapped around the patient's left lower leg (after surgery)
    const { x, w } = legs[1];
    rect(x - 1, 72, w + 2, 11, WHITE);
    for (let y = 74; y < 83; y += 2) rect(x - 1, y, w + 2, 1, GAUZE_SHADE);
  }
  if (f.has('knee-dressing-right')) {
    // bulky gauze dressing wrapped around the patient's right knee (after a washout)
    const { x, w } = legs[0];
    rect(x - 2, 65, w + 4, 1, GOWN_DARK); // gown hem pushed up
    rect(x - 1, 66, w + 2, 7, WHITE);
    for (const y of [68, 70]) rect(x - 1, y, w + 2, 1, GAUZE_SHADE);
    rect(x + w, 66, 1, 7, GAUZE_SHADE);
  }
  if (f.has('afo-right')) {
    // plastic ankle-foot orthosis on the patient's right leg: off-white shell edges along the calf, held by dark straps
    const { x, w } = legs[0];
    const shell = '#eef0ee';
    rect(x - 1, 73, 1, 12, shell);
    rect(x + w, 73, 1, 12, '#c9ccc9');
    rect(x - 1, 84, w + 2, 1, shell); // footplate edge under the heel
    rect(x - 1, 74, w + 2, 2, '#34415a'); // strap below the knee
    px(x + w - 1, 74, '#56637c');
    rect(x - 1, 81, w + 2, 1, '#34415a'); // strap over the ankle
  }
  if (f.has('leg-dressing-right')) {
    // gauze wrapped around the patient's right shin (fasciotomy or wound dressing)
    const { x, w } = legs[0];
    rect(x - 1, 73, w + 2, 9, WHITE);
    for (let y = 75; y < 82; y += 2) rect(x - 1, y, w + 2, 1, GAUZE_SHADE);
  }
  if (f.has('erythema-nodosum')) {
    // tender red bumps with soft edges on the front of both shins
    const red = blend(t.skin, '#c8504a', 0.45);
    const core = blend(t.skin, '#b03a3a', 0.6);
    const halo = blend(t.skin, '#c8504a', 0.22);
    for (const { x, w } of legs) {
      for (const [dx, y] of [[1, 73], [w - 4, 77], [2, 80]]) {
        rect(x + dx - 1, y - 1, 5, 4, halo);
        rect(x + dx, y, 3, 2, red);
        px(x + dx + 1, y, core);
      }
    }
  }
  if (f.has('purpura-legs')) {
    // palpable purpura: raised red-purple spots of different sizes all over both shins, crowded toward the ankles
    const spot = blend(t.skin, '#a3195a', 0.8);
    const dark = blend(t.skin, '#4e0c2c', 0.85);
    for (const { x, w } of legs) {
      for (const [dx, y, s] of [[1, 72, 1], [w - 3, 73, 2], [0, 75, 1], [2, 76, 2], [w - 2, 77, 1], [0, 79, 2], [w - 3, 79, 1], [3, 80, 1], [w - 2, 81, 1], [1, 82, 2], [4, 83, 1], [w - 3, 83, 2]]) {
        rect(x + dx, y, s, s, spot);
        px(x + dx + s - 1, y + s - 1, dark);
      }
    }
  }
  if (f.has('petechiae')) {
    // tiny pinpoint red dots scattered over both shins
    const dot = blend(t.skin, '#d0161f', 0.85);
    for (const { x, w } of legs) {
      for (const [dx, y] of [[1, 73], [w - 3, 72], [3, 75], [0, 77], [w - 2, 76], [2, 79], [w - 3, 80], [0, 81], [4, 82], [1, 84], [w - 2, 83], [3, 77]]) px(x + dx, y, dot);
    }
  }
  if (f.has('ecchymoses')) {
    // bruises of different sizes and ages on both shins: fresh purple-blue with a dark centre, an older yellow-green one
    const bruise = blend(t.skin, '#4f3b8c', 0.65);
    const core = blend(t.skin, '#2e2060', 0.8);
    const old = blend(t.skin, '#8f9a2e', 0.5);
    const blob = (bx: number, by: number, big: boolean) => {
      // a rounded bruise: 2 wide on the top and bottom rows, 4 wide in the middle, dark in the centre
      const h = big ? 2 : 1;
      rect(bx + 1, by, 2, 1, bruise);
      rect(bx, by + 1, 4, h, bruise);
      rect(bx + 1, by + 1 + h, 2, 1, bruise);
      rect(bx + 1, by + 1, 2, h, core);
    };
    const [r, l] = legs;
    blob(r.x + 1, 73, false);
    rect(r.x + 1, 80, 3, 2, old); // older, yellow-green bruise
    px(r.x + 2, 79, old);
    blob(l.x + 2, 76, true);
    rect(l.x + 1, 82, 2, 2, bruise);
    px(l.x + 1, 82, core);
  }
}

/** Hook: draws a bare foot instead of sock `i` (0 = patient's right) and returns true, or returns false for a sock. */
export function paintBareFoot(p: Painter, t: Tones, f: ReadonlySet<string>, i: number, sx: number, sw: number): boolean {
  if (i === 0 && f.has('podagra')) {
    paintPodagraFoot(p, t, sx, sw);
    return true;
  }
  if (i === 0 && f.has('leg-rotated-right')) {
    paintRotatedFoot(p, sx, sw);
    return true;
  }
  return false;
}

/** Hook: after the socks. */
export function paintFootFindings(p: Painter, t: Tones, f: ReadonlySet<string>, legs: Leg[]): void {
  const { rect, px } = p;
  if (f.has('tibia-bowed-right')) {
    // Paget disease: the patient's right shin thickened and curved outward in a smooth arc, the skin over it a little pink and warm
    const { x, w } = legs[0];
    const warm = blend(t.skin, '#d86a6a', 0.25);
    rect(x, 74, w, 12, warm);
    rect(x - 1, 75, 1, 10, warm); // outward bulge, widest at mid-shin
    rect(x - 2, 78, 1, 4, warm);
    rect(x - 3, 78, 1, 4, t.skinShade);
    px(x - 2, 77, t.skinShade); px(x - 2, 82, t.skinShade);
    px(x - 2, 75, t.skinShade); px(x - 2, 84, t.skinShade);
    rect(x - 2, 76, 1, 1, t.skinShade); rect(x - 2, 83, 1, 1, t.skinShade);
  }
  if (f.has('leg-cast-right')) {
    // below-knee cast on the patient's right leg (total contact cast): blue fiberglass from below the knee over the foot, toes peeking out
    const { x, w } = legs[0];
    const cast = '#4f7fb8';
    const castShade = '#3d6596';
    rect(x - 1, 73, w + 2, 16, cast);
    rect(x + w - 1, 73, 2, 16, castShade);
    rect(x - 1, 73, w + 2, 1, '#e8e2d4'); // padding at the top edge
    for (let y = 76; y < 88; y += 3) rect(x - 1, y, w + 2, 1, castShade);
    rect(x, 89, w, 1, t.skin); // toes
  }
  if (f.has('leg-rotated-right')) {
    // hip fracture: the patient's right shin rolls outward (its foot is drawn short and turned out, paintRotatedFoot)
    const { x, w } = legs[0];
    rect(x + w - 2, 74, 2, 7, t.skinShade);
  }
  if (f.has('foley-catheter')) {
    // catheter tubing from under the gown to the bag on the bed frame
    p.line([[59, 68], [62, 71], [66, 72]], URINE_TUBE);
  }
}

/** cellulitis-leg-left: the patient's left shin red, swollen and shiny, the redness ending in a clear edge. */
function paintCellulitis({ rect, px }: Painter, t: Tones, leg: { x: number; w: number }): void {
  const red = blend(t.skin, '#d0453a', 0.4);
  const redShade = blend(t.skinShade, '#b0302a', 0.4);
  const edge = [0, 1, 1, 0, -1, 0, 1, 0, -1, 0]; // wavy but sharp upper border
  for (let i = 0; i < leg.w; i++) {
    const top = 75 + edge[i % edge.length];
    rect(leg.x + i, top, 1, 85 - top, i >= leg.w - 2 ? redShade : red);
    px(leg.x + i, top, blend(t.skin, '#a82a24', 0.5));
  }
  rect(leg.x - 1, 82, leg.w + 1, 3, red); // swollen ankle
  rect(leg.x + leg.w - 1, 82, 2, 3, redShade);
  for (let y = 78; y < 82; y++) px(leg.x + 2, y, blend(red, '#ffffff', 0.3)); // shine
}

/** knee-swelling-right: the patient's right knee swollen and red, pushing the gown hem up. */
function paintSwollenKnee({ rect }: Painter, t: Tones, leg: { x: number; w: number }, inflamed = true): void {
  const kx = leg.x - 2;
  const kw = leg.w + 4;
  // knee-effusion-right uses the same shape in normal skin colour (swollen but not red)
  const red = inflamed ? blend(t.skin, '#d0453a', 0.42) : t.skin;
  const redShade = inflamed ? blend(t.skinShade, '#b0302a', 0.42) : t.skinShade;
  rect(kx + 1, 65, kw - 2, 1, GOWN_DARK); // gown hem riding up
  rect(kx + 2, 66, kw - 4, 1, red);
  rect(kx + 1, 67, kw - 2, 4, red);
  rect(kx + 2, 71, kw - 4, 1, redShade);
  rect(kx + kw - 3, 67, 2, 4, redShade);
  rect(kx + 3, 67, 3, 1, blend(red, '#ffffff', 0.3)); // shine
}

/** leg-rotated-right (hip fracture): the right foot sits higher than the left (shorter leg) and points outward. */
function paintRotatedFoot({ rect, px }: Painter, sx: number, sw: number): void {
  rect(sx, 80, sw, 3, SOCK); // sock cuff, four pixels higher than the other foot
  rect(sx, 80, sw, 1, SOCK_DARK);
  rect(sx - 5, 82, sw + 4, 3, SOCK); // the foot lying on its side, toes pointing out to the patient's right
  rect(sx - 5, 84, sw + 4, 1, SOCK_DARK); // sole
  rect(sx - 5, 82, 1, 2, SOCK_DARK); // toes
  px(sx - 4, 82, SOCK_DARK);
  px(sx - 2, 84, WHITE); // grip dots on the sole
  px(sx + 1, 84, WHITE);
}

/** podagra: bare right foot with a red, swollen big-toe joint (big toe on the inner side, toward the other foot). */
function paintPodagraFoot({ rect, px }: Painter, t: Tones, sx: number, sw: number): void {
  rect(sx, 85, sw, 4, t.skin);
  rect(sx, 85, 1, 4, t.skinShade);
  rect(sx, 89, sw, 1, t.skin); // toes
  for (const dx of [1, 3, 5]) px(sx + dx, 89, t.skinShade);
  const red = blend(t.skin, '#d6302a', 0.7);
  rect(sx + sw - 4, 85, 4, 4, red); // the hot, swollen joint at the base of the big toe
  rect(sx + sw, 86, 1, 3, red); // bulging out past the foot
  px(sx + sw, 86, blend(t.skin, '#d6302a', 0.45));
  rect(sx + sw - 4, 89, 4, 1, blend(t.skin, '#d6302a', 0.45)); // redness spreading onto the big toe
  rect(sx + sw - 3, 86, 2, 1, blend(red, '#ffffff', 0.4)); // shiny, tight skin
  px(sx + sw - 1, 88, shade(red, -0.25));
  px(sx + sw - 2, 89, shade(t.skin, 0.3)); // toenail
}
