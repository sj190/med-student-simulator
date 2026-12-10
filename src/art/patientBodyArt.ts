import * as Phaser from 'phaser';
import type { Appearance } from '../content';
import type { Mood } from '../content/catalogs';

// Full-body patient for the encounter screen: sitting on the edge of a hospital bed, in a gown and
// grip socks. Placeholder pixel art drawn in code from the same Appearance as the floor sprite.
//
// Visible findings (content/catalog/findings.json) are drawn as small overlays on top of the plain
// body: each finding id has one function or block below. A case lists the ids visible at each point, so a
// finding can appear, change or go away as the case moves on.
//
// The picture is split into layers so parts can move on their own:
//   room  (wall, window, monitor, bed)      static
//   equip (IV pole, bags, pump, basin)      static
//   lower (lap, legs, feet)                 static
//   upper (torso, arms, neck, head)         rises and falls with breathing (scaled from the hips)
//   hands                                   shakes when "tremor" is visible
// Every layer is a BODY_W x BODY_H canvas with the same origin, so they line up exactly.
//
// Sides: the patient faces the viewer, so the patient's LEFT is on the viewer's RIGHT (larger x).

export const BODY_W = 92;
export const BODY_H = 102;
/** Row the upper body pivots on when it breathes (the hips). */
export const HIP_Y = 63;
export const LAYER_NAMES = ['room', 'equip', 'lower', 'upper', 'hands'] as const;
export type LayerName = (typeof LAYER_NAMES)[number];

export interface BodyLook {
  findings: ReadonlySet<string>;
  mood: Mood;
}

type Rect = (x: number, y: number, w: number, h: number, color: string) => void;

interface Painter {
  rect: Rect;
  px: (x: number, y: number, color: string) => void;
  /** 1-pixel line through a list of points */
  line: (points: [number, number][], color: string) => void;
}

/** Mixes a colour toward black (amount < 0) or white (amount > 0). */
export function shade(hex: string, amount: number): string {
  return blend(hex, amount < 0 ? '#000000' : '#ffffff', Math.abs(amount));
}

/** Mixes two colours (t = 0 -> a, 1 -> b). */
export function blend(a: string, b: string, t: number): string {
  const p = (h: string) => parseInt(h.replace('#', ''), 16);
  const x = p(a);
  const y = p(b);
  const ch = (s: number) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}

function painter(ctx: CanvasRenderingContext2D): Painter {
  const rect: Rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const px = (x: number, y: number, color: string) => rect(x, y, 1, 1, color);
  const line = (points: [number, number][], color: string) => {
    for (let i = 1; i < points.length; i++) {
      let [x0, y0] = points[i - 1];
      const [x1, y1] = points[i];
      const dx = Math.abs(x1 - x0);
      const dy = -Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1;
      const sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        px(x0, y0, color);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) {
          err += dy;
          x0 += sx;
        }
        if (e2 <= dx) {
          err += dx;
          y0 += sy;
        }
      }
    }
  };
  return { rect, px, line };
}

/** A painter that draws every pixel moved by `move` (used to bow or tilt the head). */
function movedPainter(p: Painter, move: (x: number, y: number) => [number, number]): Painter {
  const px = (x: number, y: number, color: string) => {
    const [mx, my] = move(x, y);
    p.px(mx, my, color);
  };
  const rect: Rect = (x, y, w, h, color) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, color);
  };
  const line = (points: [number, number][], color: string) => p.line(points.map(([x, y]) => move(x, y)), color);
  return { rect, px, line };
}

/** Draws one pixel of `color` at each point. */
function dots(p: Painter, points: number[][], color: string): void {
  for (const [x, y] of points) p.px(x, y, color);
}

// ---------------------------------------------------------------- palette

const OUT = '#1c2230';
const WHITE = '#f4f6f8';
const GOWN = '#9cc9c1';
const GOWN_DARK = '#7fb0a8';
const GOWN_DOT = '#b9dcd6';
const SOCK = '#e9c46a';
const SOCK_DARK = '#c9a54e';
const TUBE = '#f2fbff';
const TUBE_SHADE = '#a9cbd6';
const O2_TUBE = '#cfeee6';
const TAPE = '#efe6d0';
const GAUZE_SHADE = '#d3dae0';
const WIRE = '#4a5560';
const BLOODY_TUBE = '#e6b8b8';
const URINE_TUBE = '#efe3b0';

/** Skin, lip and eye colours after colour-changing findings. */
interface Tones {
  skin: string;
  skinShade: string;
  skinDark: string;
  skinLight: string;
  lips: string;
  eyeWhite: string;
  fingertips: string;
}

function tones(a: Appearance, f: ReadonlySet<string>): Tones {
  let skin = a.skin;
  let lips = blend(a.skin, '#b5534f', 0.55);
  let eyeWhite = '#f4f6f8';
  if (f.has('pallor')) {
    skin = blend(skin, '#e9e6de', 0.38);
    lips = blend(lips, '#d9c4bf', 0.6);
  }
  if (f.has('skin-bronzing')) skin = blend(skin, '#8a6a52', 0.3); // grey-bronze tint all over (iron overload)
  if (f.has('jaundice')) {
    skin = blend(skin, '#e2c13a', 0.32);
    eyeWhite = '#ecd56a';
  }
  if (f.has('cyanosis')) {
    skin = blend(skin, '#9aa6c8', 0.12);
    lips = '#6e70a6';
  }
  if (f.has('dry-mucosa')) lips = blend(lips, '#d8b7ae', 0.45);
  if (f.has('red-cracked-lips')) lips = '#cc2f35'; // bright red (cracks are drawn in paintFace)
  if (f.has('conjunctival-injection')) eyeWhite = blend(eyeWhite, '#e0605a', 0.45); // pink-red whites
  return {
    skin,
    skinShade: shade(skin, -0.14),
    skinDark: shade(skin, -0.28),
    skinLight: shade(skin, 0.12),
    lips,
    eyeWhite,
    fingertips: f.has('cyanosis') ? '#8287bd' : shade(skin, -0.06),
  };
}

/** True when that arm hangs limp (x = where the arm is drawn; the patient's left arm is on the viewer's right). */
function limpArm(f: ReadonlySet<string>, x: number): boolean {
  return x > 45 ? f.has('arm-weakness-left') : f.has('arm-weakness-right');
}

// ---------------------------------------------------------------- room

function paintRoom({ rect, px }: Painter): void {
  rect(0, 0, BODY_W, 58, '#c9d8de'); // wall
  rect(0, 40, BODY_W, 18, '#b4c6cd'); // lower wall
  rect(0, 39, BODY_W, 1, '#9fb3bb'); // rail
  // window, top left
  rect(4, 4, 20, 20, '#9fb3bb');
  rect(5, 5, 18, 18, '#e6f0f3');
  rect(5, 5, 18, 6, '#f2f8fa');
  rect(5, 13, 18, 1, '#b4c6cd');
  rect(13, 5, 1, 18, '#b4c6cd');
  // monitor on the left wall
  rect(5, 26, 15, 11, '#2b3440');
  rect(6, 27, 13, 9, '#13211e');
  rect(7, 31, 3, 1, '#4ade80');
  rect(10, 29, 1, 4, '#4ade80');
  rect(11, 32, 1, 2, '#4ade80');
  rect(12, 31, 4, 1, '#4ade80');
  rect(15, 28, 3, 1, '#f4a261');
  rect(11, 37, 2, 3, '#7d8b96');
  // floor
  rect(0, 90, BODY_W, 12, '#8fa3ad');
  for (let x = 0; x < BODY_W; x += 12) rect(x, 90, 1, 12, '#82959f');
  rect(0, 96, BODY_W, 1, '#82959f');
  // bed: pillow, mattress, frame, wheels
  rect(3, 49, 19, 8, '#eef2f5');
  rect(3, 56, 19, 1, '#cfd8df');
  rect(2, 56, 88, 4, '#eef2f5'); // sheet on top
  rect(2, 60, 88, 8, '#dfe7ec'); // sheet over the side
  rect(2, 67, 88, 1, '#c3ced6');
  rect(70, 56, 20, 12, '#6fa8dc'); // folded blanket at the foot
  rect(70, 56, 20, 2, '#8fbde6');
  rect(70, 67, 20, 1, '#4f86b8');
  rect(1, 68, 90, 4, '#7d8b96'); // frame
  rect(1, 68, 90, 1, '#9aa7b1');
  rect(2, 72, 88, 16, '#5d6b75'); // shadow under the bed
  rect(5, 72, 3, 16, '#7d8b96'); // legs
  rect(84, 72, 3, 16, '#7d8b96');
  rect(3, 87, 7, 3, '#2b3440'); // wheels
  rect(82, 87, 7, 3, '#2b3440');
  px(6, 88, '#5d6b75');
  px(85, 88, '#5d6b75');
  rect(30, 90, 32, 2, '#7f939d'); // shadow under the feet
}

// ---------------------------------------------------------------- equipment (behind the patient)

/** Where the IV enters the left forearm (viewer's right), in layer pixels. */
const IV_SITE: [number, number] = [63, 51];

function paintEquipment(p: Painter, f: ReadonlySet<string>): void {
  const { rect, px, line } = p;
  const bag = f.has('iv-bag');
  // infusion pump with a syringe: insulin (orange label) or heparin (blue label)
  const pump = f.has('insulin-drip') || f.has('heparin-drip');
  const syringeLabel = f.has('insulin-drip') ? '#f4a261' : '#4a7fb0';
  if (bag || pump) {
    // pole
    rect(78, 3, 2, 87, '#9aa7b1');
    rect(78, 3, 1, 87, '#c3ced6');
    rect(73, 3, 12, 1, '#9aa7b1');
    rect(71, 89, 16, 2, '#7d8b96');
    px(71, 91, '#2b3440');
    px(86, 91, '#2b3440');
  }
  if (bag) {
    rect(74, 4, 10, 1, '#a9cbd6'); // hanger
    rect(73, 5, 12, 15, TUBE_SHADE);
    rect(74, 6, 10, 13, '#e4f4f9');
    rect(74, 9, 10, 10, '#cfeaf3'); // fluid
    rect(75, 11, 8, 5, WHITE); // label
    rect(76, 12, 6, 1, '#4a7fb0');
    rect(76, 14, 4, 1, '#9fb3bb');
    rect(78, 20, 2, 4, '#e4f4f9'); // drip chamber
    px(78, 22, '#7cc4ff');
  }
  if (pump) {
    rect(72, 31, 14, 3, WHITE); // syringe
    rect(72, 31, 3, 3, syringeLabel); // drug label
    rect(86, 32, 2, 1, '#9aa7b1');
    rect(71, 34, 16, 11, '#c3ced6'); // pump body
    rect(71, 34, 16, 1, '#dfe7ec');
    rect(73, 36, 8, 4, '#1d3a2f');
    rect(74, 37, 3, 1, '#4ade80');
    rect(78, 37, 2, 2, '#4ade80');
    rect(82, 36, 3, 2, '#e9c46a');
    rect(82, 39, 3, 2, '#7d8b96');
    rect(73, 42, 12, 1, '#9aa7b1');
  }
  // tubing to the IV in the forearm
  if (bag && pump) {
    line([[79, 24], [79, 30]], TUBE);
    line([[72, 44], [70, 47], [66, 50], IV_SITE], TUBE);
    line([[72, 45], [70, 48], [66, 51]], TUBE_SHADE);
  } else if (bag) {
    line([[79, 24], [77, 34], [72, 44], [67, 49], IV_SITE], TUBE);
    line([[78, 34], [73, 44], [68, 49]], TUBE_SHADE);
  } else if (pump) {
    line([[72, 44], [70, 47], [66, 50], IV_SITE], TUBE);
  }
  if (f.has('emesis-basin')) {
    // kidney-shaped basin on the bed, left of the patient
    rect(12, 54, 13, 3, '#d98aa0');
    rect(13, 53, 11, 1, '#e9a3b5');
    rect(11, 55, 1, 1, '#d98aa0');
    rect(25, 55, 1, 1, '#d98aa0');
    rect(17, 54, 3, 1, '#c27088'); // the dip in the kidney shape
    rect(12, 57, 13, 1, '#b25f77');
  }
  if (f.has('nasal-cannula') || f.has('face-mask')) {
    // oxygen tubing from the patient to the wall outlet behind the bed
    line([[33, 56], [26, 50], [22, 44], [21, 40]], O2_TUBE);
    rect(19, 38, 5, 3, '#4ade80');
  }
  if (f.has('fetal-monitor')) paintFetalMonitorCart(p);
  if (f.has('foley-catheter') || f.has('suprapubic-catheter')) paintUrineBag(p);
  if (f.has('chest-tube')) paintChestDrain(p);
  if (f.has('nephrostomy-tube')) paintNephrostomyBag(p);
  if (f.has('nephrostomy-tube-right')) paintNephrostomyBagRight(p);
  if (f.has('cane')) {
    // a wooden walking cane leaning against the wall at the foot of the bed, crook handle at the top
    line([[88, 92], [86, 76], [85, 62]], '#7a5230');
    line([[89, 92], [87, 76], [86, 63]], '#5a3a20'); // shaded side
    line([[85, 62], [84, 60], [82, 60], [81, 62]], '#7a5230');
    px(88, 92, '#2b3440'); // rubber tip
  }
}

/** fetal-monitor: a small monitor on a wheeled stand beside the bed, with a paper strip; the belt wires run to it. */
function paintFetalMonitorCart({ rect, px, line }: Painter): void {
  rect(8, 69, 2, 21, '#9aa7b1'); // stand
  rect(3, 89, 13, 2, '#7d8b96'); // base and wheels
  px(3, 91, '#2b3440');
  px(15, 91, '#2b3440');
  rect(2, 57, 15, 12, '#dfe3e6'); // monitor box
  rect(2, 68, 15, 1, '#b4bec6');
  rect(3, 58, 9, 6, '#13211e'); // screen: baby's heart rate (green) and contractions (orange)
  line([[4, 60], [6, 59], [7, 60], [9, 59], [10, 60]], '#4ade80');
  line([[4, 62], [6, 62], [8, 61], [10, 62]], '#f4a261');
  px(14, 59, '#4ade80'); // buttons
  px(14, 61, '#9aa7b1');
  rect(4, 69, 7, 4, WHITE); // paper strip with a trace
  line([[4, 70], [6, 71], [8, 70], [10, 71]], '#d98aa0');
  line([[31, 62], [24, 64], [17, 63]], WIRE); // wires from the belts
}

/** foley-catheter: a urine bag hanging from the bed frame (its tubing from the patient is on the lower layer). */
function paintUrineBag({ rect, px }: Painter): void {
  rect(66, 69, 1, 3, '#2b3440'); // hook on the frame
  rect(63, 72, 10, 12, TUBE_SHADE);
  rect(64, 73, 8, 10, '#eef4f6');
  rect(64, 76, 8, 7, '#e3c75a'); // urine
  rect(64, 76, 8, 1, '#efd87a');
  rect(65, 79, 3, 2, WHITE); // label
  px(67, 84, '#9aa7b1'); // drain spout
}

/** nephrostomy-tube: tubing from the patient's left flank down to a small urine bag hanging on the bed frame (right of the Foley bag). */
function paintNephrostomyBag({ rect, px, line }: Painter): void {
  line([[66, 64], [70, 67], [75, 70]], TUBE_SHADE); // emerges from behind the left arm
  rect(76, 69, 1, 3, '#2b3440'); // hook on the frame
  rect(73, 72, 8, 10, TUBE_SHADE);
  rect(74, 73, 6, 8, '#eef4f6');
  rect(74, 76, 6, 5, '#e8d36a'); // clear yellow urine
  rect(74, 76, 6, 1, '#f2e08a');
  px(77, 82, '#9aa7b1'); // drain spout
}

/** nephrostomy-tube-right: mirror of the left one: tubing from the patient's right flank to a urine bag on the near bed frame. */
function paintNephrostomyBagRight({ rect, px, line }: Painter): void {
  line([[25, 64], [21, 67], [16, 70]], TUBE_SHADE); // emerges from behind the right arm
  rect(15, 69, 1, 3, '#2b3440'); // hook on the frame
  rect(11, 72, 8, 10, TUBE_SHADE);
  rect(12, 73, 6, 8, '#eef4f6');
  rect(12, 76, 6, 5, '#e8d36a'); // clear yellow urine
  rect(12, 76, 6, 1, '#f2e08a');
  px(14, 82, '#9aa7b1'); // drain spout
}

/** chest-tube: a drainage box standing on the floor beside the bed (tubing up to the chest). */
function paintChestDrain({ rect, line }: Painter): void {
  line([[29, 63], [24, 70], [19, 78]], BLOODY_TUBE);
  line([[30, 63], [25, 70], [20, 78]], '#c98f8f');
  rect(14, 77, 8, 2, '#9aa7b1'); // handle
  rect(11, 79, 14, 15, '#9aa7b1');
  rect(12, 80, 12, 13, '#eef2f5');
  rect(12, 82, 3, 10, '#d9e2e8'); // three chambers: collection (blood), water seal, suction
  rect(12, 87, 3, 5, '#b23b3b');
  rect(16, 82, 3, 10, '#d9e2e8');
  rect(16, 88, 3, 4, '#7cc4ff');
  rect(20, 82, 3, 10, '#d9e2e8');
  rect(20, 85, 3, 7, '#a7d3f5');
  rect(11, 94, 14, 1, '#7f939d'); // shadow on the floor
}

// ---------------------------------------------------------------- lower body

function paintLower(p: Painter, a: Appearance, f: ReadonlySet<string>): void {
  const { rect, px } = p;
  const t = tones(a, f);
  // leg-edema = both legs swollen; leg-swelling-left = only the patient's left leg (viewer's right), as in a DVT
  const both = f.has('leg-edema');
  const swollen = [both, both || f.has('leg-swelling-left') || f.has('cellulitis-leg-left')];
  // lap: gown over the thighs, knees at the front edge of the mattress
  rect(32, 61, 28, 9, GOWN);
  rect(33, 70, 11, 1, GOWN);
  rect(48, 70, 11, 1, GOWN);
  rect(45, 63, 2, 8, GOWN_DARK); // fold between the knees
  rect(32, 69, 28, 1, GOWN_DARK);
  for (let x = 34; x < 59; x += 5) px(x, 65, GOWN_DOT);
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
  // shins
  const legs = [swollen[0] ? 34 : 36, swollen[1] ? 48 : 49].map((x, i) => ({ x, w: swollen[i] ? 10 : 7, edema: swollen[i] }));
  for (const { x, w, edema } of legs) {
    rect(x, 71, w, 14, t.skin);
    rect(x + w - 2, 71, 2, 14, t.skinShade); // shade on the right
    if (f.has('enlarged-calves')) {
      // big, firm calves (pseudohypertrophy): the upper shin bulges out on both sides, then narrows to the ankle
      rect(x - 1, 72, 1, 8, t.skin);
      rect(x - 2, 74, 1, 4, t.skin);
      rect(x + w, 72, 1, 8, t.skinShade);
      rect(x + w + 1, 74, 1, 4, t.skinShade);
      rect(x - 1, 74, 1, 4, t.skinLight);
      rect(x + 1, 81, w - 2, 1, t.skinShade); // narrow ankle under the bulge
    }
    rect(x, 71, w, 1, t.skinShade); // under the gown hem
    if (edema) {
      rect(x + 2, 74, 1, 9, t.skinLight); // shiny, tight skin
      rect(x + 3, 78, 2, 1, t.skinDark); // pitting dent
      rect(x - 1, 82, w + 2, 3, t.skin); // swollen ankle, spilling over the sock
      rect(x + w - 1, 82, 2, 3, t.skinShade);
    } else {
      rect(x + 1, 82, w - 2, 2, t.skinShade); // ankle
    }
    if (f.has('thin-wasted') && !edema) rect(x, 72, 1, 10, t.skinShade); // thin shins: shadow on both edges
  }
  if (f.has('cellulitis-leg-left')) paintCellulitis(p, t, legs[1]);
  if (f.has('erythema-migrans')) paintBullseye(p, t, legs[0].x, 73, 5, 6); // a ring just below the patient's right knee
  if (f.has('knee-swelling-right')) paintSwollenKnee(p, t, legs[0]);
  else if (f.has('knee-effusion-right')) paintSwollenKnee(p, t, legs[0], false);
  if (f.has('ankle-swelling-left')) {
    // puffy left ankle without redness (arthritis): the ankle bulges out on both sides above the sock
    const { x, w } = legs[1];
    rect(x - 1, 80, w + 2, 5, t.skin);
    rect(x + w - 1, 80, 2, 5, t.skinShade);
    rect(x, 81, 1, 3, t.skinLight);
    rect(x - 1, 79, 1, 1, t.skinShade);
  }
  if (f.has('thigh-mass-right')) {
    // firm bulge above the patient's right knee, lifting the gown, with normal-coloured skin
    const lit = blend(GOWN, '#ffffff', 0.3);
    rect(29, 63, 3, 7, GOWN); // the thigh bulges outward past the lap
    px(30, 62, GOWN_DARK);
    px(29, 63, GOWN_DARK);
    rect(28, 64, 1, 5, GOWN_DARK);
    px(29, 69, GOWN_DARK);
    rect(32, 62, 9, 1, lit);
    rect(31, 63, 4, 3, lit);
    rect(33, 68, 9, 1, GOWN_DARK);
    rect(41, 63, 1, 5, GOWN_DARK);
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
    for (const [mx, my] of [[1, 76], [4, 78], [2, 80], [5, 81], [1, 83], [4, 83]]) rect(x + mx, my, 2, 1, blend(pale, '#7d6aa8', 0.45));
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
    // palpable purpura: raised red-purple spots of different sizes on both shins and around the ankles
    const spot = blend(t.skin, '#8e1f4a', 0.75);
    const dark = blend(t.skin, '#5e1236', 0.8);
    for (const [x, y, s] of [[37, 73, 2], [40, 76, 1], [38, 79, 2], [41, 81, 1], [37, 83, 1], [39, 72, 1], [50, 74, 2], [53, 77, 1], [51, 80, 2], [54, 82, 1], [49, 83, 1], [52, 72, 1]]) {
      rect(x, y, s, s, spot);
      px(x + s - 1, y + s - 1, dark);
    }
  }
  if (f.has('petechiae')) {
    for (const [x, y] of [[37, 74], [40, 77], [38, 80], [41, 73], [50, 75], [53, 78], [51, 81], [54, 73], [52, 76]]) {
      px(x, y, '#b3262b');
    }
  }
  if (f.has('ecchymoses')) {
    // bruises of different sizes and ages on both shins
    const bruise = blend(t.skin, '#5b3f86', 0.55);
    const core = blend(t.skin, '#3f2a66', 0.7);
    const old = blend(t.skin, '#9a9a3a', 0.4);
    rect(37, 74, 3, 2, bruise);
    px(38, 74, core);
    rect(39, 80, 2, 2, old);
    rect(50, 77, 3, 3, bruise);
    px(51, 78, core);
    px(53, 82, bruise);
  }
  // grip socks (podagra: the patient's right foot is bare)
  legs.forEach(({ x, w }, i) => {
    const sx = x - 1;
    const sw = w + 2;
    if (i === 0 && f.has('podagra')) {
      paintPodagraFoot(p, t, sx, sw);
      return;
    }
    rect(sx, 85, sw, 5, SOCK);
    rect(sx, 85, sw, 1, SOCK_DARK);
    rect(sx, 89, sw, 1, SOCK_DARK);
    px(sx + 2, 87, WHITE);
    px(sx + 5, 87, WHITE);
  });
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
    // hip fracture: the patient's right leg lies shorter and turned outward, the foot pointing to the side
    const { x, w } = legs[0];
    const sx = x - 1;
    rect(sx, 83, w + 2, 2, SOCK);
    rect(sx, 83, w + 2, 1, SOCK_DARK);
    rect(sx - 3, 85, 3, 3, SOCK); // toes turned out
    rect(sx - 3, 87, 3, 1, SOCK_DARK);
    rect(sx - 3, 85, 1, 1, SOCK_DARK);
    rect(x + w - 2, 74, 2, 9, t.skinShade); // the shin rolls outward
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
  const red = inflamed ? blend(t.skin, '#d0453a', 0.25) : t.skin;
  const redShade = inflamed ? blend(t.skinShade, '#b0302a', 0.25) : t.skinShade;
  rect(kx + 1, 65, kw - 2, 1, GOWN_DARK); // gown hem riding up
  rect(kx + 2, 66, kw - 4, 1, red);
  rect(kx + 1, 67, kw - 2, 4, red);
  rect(kx + 2, 71, kw - 4, 1, redShade);
  rect(kx + kw - 3, 67, 2, 4, redShade);
  rect(kx + 3, 67, 3, 1, blend(red, '#ffffff', 0.3)); // shine
}

/** podagra: bare right foot with a red, swollen big-toe joint (big toe on the inner side, toward the other foot). */
function paintPodagraFoot({ rect, px }: Painter, t: Tones, sx: number, sw: number): void {
  rect(sx, 85, sw, 4, t.skin);
  rect(sx, 85, 1, 4, t.skinShade);
  rect(sx, 89, sw, 1, t.skin); // toes
  for (const dx of [1, 3, 5]) px(sx + dx, 89, t.skinShade);
  const red = blend(t.skin, '#d0453a', 0.6);
  rect(sx + sw - 3, 86, 3, 3, red);
  px(sx + sw, 87, red); // joint bulging out
  px(sx + sw - 2, 86, blend(red, '#ffffff', 0.35));
  px(sx + sw - 2, 89, shade(t.skin, 0.3)); // toenail
}

// ---------------------------------------------------------------- upper body

function paintUpper(p: Painter, a: Appearance, look: BodyLook): void {
  const { rect, px } = p;
  const f = look.findings;
  const t = tones(a, f);
  const hair = a.hair.color;
  const hairDark = shade(hair, -0.3);
  const hairLight = shade(hair, 0.18);
  const style = a.hair.style;
  // drowsy bows the head, head-tilt tilts it; everything on the head is drawn with these painters
  const { head, face } = headPainters(p, f);

  // long hair hangs behind the shoulders
  if (style === 'long') {
    rect(35, 13, 22, 28, hair);
    rect(36, 40, 20, 2, hairDark);
  }

  // torso in a gown
  const belly = f.has('ascites') || f.has('distended-abdomen'); // fluid or gas-filled bowel: same round, swollen belly
  rect(33, 34, 26, 2, GOWN); // shoulders
  rect(31, 36, 30, 27, GOWN);
  if (belly) {
    rect(29, 47, 34, 15, GOWN); // swollen belly pushes the gown out
    rect(30, 45, 32, 2, GOWN);
    rect(31, 49, 4, 6, GOWN_DOT); // light on the curve
    rect(30, 61, 32, 2, GOWN_DARK); // shadow under the belly
    rect(45, 53, 2, 1, GOWN_DARK); // umbilicus pushing through
  }
  rect(31, 62, 30, 1, GOWN_DARK);
  if (f.has('gravid-abdomen')) paintGravidBelly(p);
  if (f.has('flank-mass-right')) {
    // a firm bulge under the gown on the patient's right side of the belly (viewer's left)
    const lit = blend(GOWN, '#ffffff', 0.3);
    rect(32, 49, 7, 9, GOWN);
    rect(31, 51, 1, 5, GOWN_DARK);
    rect(32, 49, 7, 1, GOWN_DARK);
    rect(32, 58, 7, 1, GOWN_DARK);
    rect(33, 50, 3, 3, lit);
    rect(39, 51, 1, 5, GOWN_DARK);
  }
  for (let y = 40; y < 60; y += 5) for (let x = 34 + ((y / 5) % 2) * 2; x < 59; x += 5) px(x, y, GOWN_DOT);
  // neckline
  rect(42, 34, 8, 2, t.skinShade);
  rect(43, 36, 6, 1, t.skinShade);
  rect(44, 37, 4, 1, t.skinShade);
  rect(41, 34, 1, 3, GOWN_DARK);
  rect(50, 34, 1, 3, GOWN_DARK);
  if (f.has('flushing')) {
    rect(42, 34, 8, 2, blend(t.skinShade, '#d9534f', 0.4));
    rect(43, 36, 6, 1, blend(t.skinShade, '#d9534f', 0.4));
  }
  if (f.has('hypopigmented-macules-trunk')) {
    // pale, slightly scaly patches on the upper chest at the neckline (the neck patches are painted with the neck)
    const pale = blend(t.skin, '#f4e9dc', 0.45);
    rect(42, 34, 3, 2, pale);
    rect(47, 35, 2, 1, pale);
    px(45, 36, pale);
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
  if (f.has('nephrostomy-tube-right')) { rect(33, 57, 3, 3, WHITE); rect(33, 59, 3, 1, GAUZE_SHADE); px(33, 58, '#c9b98e'); } // dressing low on the right flank, just inside the arm
  if (f.has('nephrostomy-tube')) { rect(56, 57, 3, 3, WHITE); rect(56, 59, 3, 1, GAUZE_SHADE); px(58, 58, '#c9b98e'); } // dressing low on the left flank, just inside the arm; the tube runs behind the arm
  if (f.has('fetal-monitor')) paintFetalBelts(p, f.has('gravid-abdomen'));

  // arms: gown sleeves, then bare forearms reaching down to the mattress (a limp arm sags and hangs lower)
  for (const x of [27, 60]) {
    const limp = limpArm(f, x);
    const drop = limp ? 1 : 0;
    const len = limp ? 16 : 13;
    rect(x, 35 + drop, 5, 10, GOWN);
    rect(x, 44 + drop, 5, 1, GOWN_DARK);
    rect(x, 45 + drop, 5, len, t.skin);
    rect(x === 27 ? x : x + 4, 45 + drop, 1, len, t.skinShade);
  }
  rect(31, 36, 1, 22, GOWN_DARK); // arm / body edges
  rect(60, 36, 1, 22, GOWN_DARK);
  if (f.has('thin-wasted')) {
    px(33, 34, GOWN_DARK); // bony shoulder tips
    px(58, 34, GOWN_DARK);
  }
  if (f.has('petechiae')) {
    for (const [x, y] of [[28, 48], [30, 52], [29, 55], [61, 47], [63, 54]]) px(x, y, '#b3262b');
  }
  paintArmFindings(p, t, f);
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
  if (f.has('chest-wall-dressing-right') && !f.has('chest-tube')) {
    // square gauze dressing on the right side of the chest where a chest tube was removed
    rect(32, 46, 4, 4, WHITE);
    rect(32, 49, 4, 1, GAUZE_SHADE);
    rect(31, 47, 1, 2, TAPE);
    rect(36, 47, 1, 2, TAPE);
  }
  if (f.has('chest-tube')) {
    // tube out of a dressing on the side of the chest, down past the hand to the drain on the floor
    rect(32, 46, 4, 4, WHITE);
    rect(32, 49, 4, 1, GAUZE_SHADE);
    p.line([[33, 50], [33, 57], [30, 62]], BLOODY_TUBE);
    p.line([[34, 50], [34, 57], [31, 62]], '#c98f8f');
  }

  // neck
  rect(42, 28, 8, 7, t.skinShade);
  rect(43, 28, 6, 4, t.skin);
  if (f.has('jvd')) {
    // full jugular vein on the side of the neck
    p.line([[43, 34], [43, 31], [44, 28]], '#7d6aa8');
    px(42, 33, shade(t.skinShade, -0.15));
  }
  paintNeckFindings(p, t, f);
  if (f.has('central-line-site-red')) {
    // redness of the skin around a central line's insertion site
    const red = blend(t.skin, '#d0453a', 0.45);
    rect(41, 30, 5, 5, red);
    px(41, 30, t.skin);
    px(45, 34, t.skin);
  }
  if (f.has('port-right')) {
    // implanted port below the right collarbone, accessed: a clear dressing over the needle, one line running up and over the shoulder
    rect(37, 37, 5, 4, '#eef4f6');
    rect(37, 37, 5, 1, '#d4dde2');
    rect(38, 38, 3, 2, '#c9d3da');
    px(39, 38, '#7f8c96');
    p.line([[38, 37], [36, 35], [35, 33]], '#f2f2f2');
  }
  if (f.has('central-line-right')) {
    // central venous catheter in the right side of the neck: clear dressing, a single line, then three thin limbs with caps on the upper chest
    rect(42, 31, 3, 3, '#eef4f6');
    px(43, 32, '#9aa7b1');
    p.line([[43, 34], [43, 36]], '#f2f2f2');
    p.line([[43, 37], [41, 39]], '#f2f2f2');
    p.line([[43, 37], [43, 39]], '#f2f2f2');
    p.line([[43, 37], [45, 39]], '#f2f2f2');
    px(41, 40, '#e8e8e8');
    px(43, 40, '#2f6fb3');
    px(45, 40, '#8a5a3a');
  }
  if (f.has('dialysis-catheter')) {
    // temporary dialysis line in the right side of the neck: clear dressing, then two limbs with red and blue caps on the upper chest
    rect(42, 31, 3, 3, '#eef4f6');
    px(43, 32, '#9aa7b1');
    p.line([[43, 34], [42, 37], [41, 39]], '#f2f2f2');
    p.line([[44, 34], [44, 37], [44, 39]], '#f2f2f2');
    rect(40, 39, 2, 2, '#c0392b');
    rect(43, 39, 2, 2, '#2f6fb3');
  }

  // head
  head.rect(41, 11, 10, 1, t.skin);
  head.rect(39, 12, 14, 1, t.skin);
  head.rect(38, 13, 16, 14, t.skin);
  head.rect(39, 27, 14, 1, t.skin);
  head.rect(40, 28, 12, 1, t.skin);
  head.rect(52, 14, 2, 13, t.skinShade); // shade on the far side
  head.rect(41, 28, 10, 1, t.skinShade);
  head.rect(37, 18, 1, 4, t.skinShade); // ears
  head.rect(54, 18, 1, 4, t.skinShade);
  head.rect(40, 13, 4, 2, t.skinLight); // forehead highlight
  if (f.has('moon-face')) {
    // round, full face from long-term steroids: cheeks bulge past the ears and the jaw line fills out
    head.rect(36, 20, 2, 6, t.skin);
    head.rect(54, 20, 2, 6, t.skinShade);
    head.rect(37, 26, 2, 1, t.skin);
    head.rect(53, 26, 2, 1, t.skinShade);
    head.rect(39, 28, 14, 1, t.skin);
    head.rect(40, 29, 12, 1, t.skinShade);
    head.rect(36, 19, 1, 1, t.skinShade);
    head.rect(55, 19, 1, 1, t.skinShade);
  }

  paintFace(face, t, look, hairDark);
  if (f.has('phototherapy-eye-shields')) {
    // soft eye shields for phototherapy: a padded band over both eyes held by a strap around the head
    face.rect(39, 16, 14, 4, '#3d4f7a');
    face.rect(40, 17, 4, 2, '#4f6496');
    face.rect(48, 17, 4, 2, '#4f6496');
    face.rect(37, 17, 2, 2, '#e8eef4');
    face.rect(53, 17, 2, 2, '#e8eef4');
  }
  if (f.has('hearing-aid-right')) {
    // behind-the-ear hearing aid on the patient's right ear (viewer's left), mirror of hearing-aid-left
    face.rect(36, 16, 2, 5, '#cbb8a0');
    face.rect(36, 16, 1, 5, '#a8957e');
    face.px(37, 16, '#e3d4bf');
    face.px(38, 16, '#dfe7ea');
    face.px(38, 17, '#dfe7ea');
    face.px(38, 19, '#5a4a3c');
  }
  if (f.has('hearing-aid-left')) {
    // behind-the-ear hearing aid on the patient's left ear (viewer's right): a beige case with a clear tube into the ear
    face.rect(55, 16, 2, 5, '#cbb8a0');
    face.rect(56, 16, 1, 5, '#a8957e');
    face.px(55, 16, '#e3d4bf');
    face.px(54, 16, '#dfe7ea');
    face.px(54, 17, '#dfe7ea');
    face.px(54, 19, '#5a4a3c');
  }

  if (f.has('rash-trunk')) {
    // small rosy blanching spots on the neck and upper chest; the face is spared
    const rose = blend(t.skin, '#e0566a', 0.45);
    for (const [x, y] of [[42, 30], [45, 31], [48, 30], [43, 33], [47, 33], [44, 35], [46, 36], [49, 32], [42, 34]]) px(x, y, rose);
  }
  if (f.has('hypopigmented-macules-trunk')) {
    const pale = blend(t.skin, '#f4e9dc', 0.45);
    rect(43, 30, 2, 2, pale);
    rect(47, 32, 2, 2, pale);
    px(46, 29, pale);
  }
  if (f.has('neck-lymph-nodes')) {
    // lumps under the jaw along both sides of the neck
    for (const [x, y] of [[41, 29], [41, 32]]) {
      rect(x, y, 2, 2, t.skin);
      px(x, y, t.skinLight);
    }
    for (const [x, y] of [[49, 29], [49, 32]]) {
      rect(x, y, 2, 2, t.skinShade);
      px(x + 1, y + 1, t.skinDark);
    }
  }
  if (f.has('cervical-collar')) paintCollar(p);
  if (f.has('laryngectomy-stoma')) {
    // total laryngectomy: a round opening in the lower front of the neck, pink rim around a dark airway, a curved scar above it
    rect(44, 32, 4, 3, blend(t.skin, '#c46a6a', 0.5));
    rect(45, 33, 2, 1, '#3a1f22');
    px(45, 32, blend(t.skin, '#d98a8a', 0.6));
    p.line([[42, 30], [44, 31], [48, 31], [50, 30]], shade(t.skin, -0.3));
  }
  if (f.has('neck-dressing-left')) {
    // gauze dressing taped along the left side of the neck (viewer's right), along the front edge of the neck muscle
    rect(48, 29, 3, 5, WHITE);
    rect(48, 33, 3, 1, GAUZE_SHADE);
    px(50, 29, GAUZE_SHADE);
    rect(48, 28, 3, 1, '#e8dcc0'); // tape
    rect(48, 34, 3, 1, '#e8dcc0');
  }

  // hair on top
  if (style === 'buzz') {
    head.rect(40, 10, 12, 2, hair);
    head.rect(38, 12, 16, 2, hair);
    head.rect(37, 14, 1, 3, hair);
    head.rect(54, 14, 1, 3, hair);
  } else {
    head.rect(40, 8, 12, 2, hair);
    head.rect(38, 10, 16, 4, hair);
    head.rect(37, 12, 2, 6, hair);
    head.rect(53, 12, 2, 6, hair);
    head.rect(39, 14, 5, 1, hair); // fringe
    head.rect(48, 14, 5, 1, hair);
    head.rect(42, 9, 6, 1, hairLight);
    head.px(38, 13, hairDark);
    if (style === 'bun') {
      head.rect(42, 3, 8, 5, hair);
      head.rect(43, 2, 6, 1, hair);
      head.rect(44, 3, 3, 1, hairLight);
    }
    if (style === 'long') {
      head.rect(36, 12, 3, 26, hair); // falls over the shoulders, in front
      head.rect(53, 12, 3, 26, hair);
      head.rect(36, 36, 3, 2, hairDark);
      head.rect(53, 36, 3, 2, hairDark);
      head.rect(36, 16, 1, 18, hairDark);
      head.rect(55, 16, 1, 18, hairDark);
    }
  }
  if (f.has('frontal-balding')) {
    // receding hairline: bare skin over the front and top of the scalp, hair left at the sides
    head.rect(41, 8, 10, 7, t.skin);
    head.rect(40, 10, 1, 4, t.skin);
    head.rect(51, 10, 1, 4, t.skin);
    head.rect(43, 9, 4, 1, t.skinLight); // shine on the bare scalp
    head.px(44, 10, t.skinLight);
    head.rect(41, 8, 10, 1, blend(t.skin, OUT, 0.35)); // top edge of the head
  }
  if (f.has('unkempt')) {
    // messy, uncombed hair: stray tufts sticking out
    const top = style === 'buzz' ? 9 : 7;
    for (const [x, y] of [[41, top], [46, top], [50, top + 1], [36, 13], [55, 15]]) head.px(x, y, hair);
    head.px(45, top, hairDark);
  }
  if (f.has('facial-soot')) {
    // singed fringe: charred tips and frizzled ends
    const y = style === 'buzz' ? 13 : 14;
    dots(head, [[40, y], [42, y], [49, y], [51, y]], '#2a211c');
    dots(head, [[41, y + 1], [50, y + 1]], '#8a5a2e');
  }
  if (f.has('parotid-swelling')) paintParotids(head, t);
  if (f.has('head-bandage')) paintHeadBandage(head);

  // tubes and masks on the face
  if (f.has('ng-tube')) {
    // tube out of one nostril, taped to the nose, over the cheek and the shoulder
    face.rect(45, 21, 3, 2, TAPE);
    face.line([[47, 23], [49, 24], [51, 26], [53, 29], [56, 33], [58, 35]], '#e3dcb2');
  }
  if (f.has('face-mask')) paintFaceMask(face, p);
  if (f.has('surgical-mask')) {
    // pale blue pleated mask over the nose and mouth, loops running back to the ears
    const blue = '#b9d6ea';
    const pleat = '#93b6cf';
    face.rect(41, 21, 10, 6, blue);
    face.rect(42, 27, 8, 1, blue);
    face.rect(41, 21, 10, 1, '#e8f1f7'); // wire edge over the nose
    face.rect(41, 23, 10, 1, pleat);
    face.rect(41, 25, 10, 1, pleat);
    face.line([[41, 22], [38, 20]], '#e8f1f7');
    face.line([[50, 22], [53, 20]], '#e8f1f7');
  }
  if (f.has('nippv-mask')) paintNippvMask(face, p);
  if (f.has('psg-sensors')) {
    // sleep-study sensors: small electrodes on the forehead, beside the eyes and on the chin, wires gathered over the head
    const pad = '#e8e2d0';
    const wire = '#5a6470';
    for (const [x, y] of [[43, 12], [48, 12], [39, 18], [52, 18], [45, 27]] as [number, number][]) {
      face.rect(x, y, 2, 1, pad);
      face.px(x, y + 1, wire);
    }
    face.line([[44, 11], [44, 7]], wire);
    face.line([[49, 11], [49, 7]], wire);
    face.line([[39, 17], [37, 12]], wire);
    face.line([[53, 17], [55, 12]], wire);
  }
  if (f.has('cpap-mask')) paintCpapMask(face, p);
  if (f.has('nasal-packing')) {
    // gauze packing showing at the patient's right nostril, with a small gauze pad taped under the nose
    face.px(44, 22, WHITE);
    face.px(45, 22, GAUZE_SHADE);
    face.rect(43, 23, 5, 1, WHITE);
    face.px(43, 23, TAPE);
    face.px(47, 23, TAPE);
    face.px(45, 23, blend(WHITE, '#b8443a', 0.35)); // a little old blood on the pad
  }
  if (f.has('endotracheal-tube')) paintBreathingTube(face, p);
  if (f.has('nasal-cannula')) {
    const c = O2_TUBE;
    face.rect(44, 23, 4, 1, c); // prongs under the nose
    face.line([[44, 23], [40, 22], [38, 21]], c); // over the cheeks to the ears
    face.line([[48, 23], [52, 22], [54, 21]], c);
    face.line([[37, 22], [38, 27], [42, 32], [45, 36]], c); // down to the chin slider
    face.line([[55, 22], [53, 27], [49, 32], [46, 36]], c);
    face.rect(44, 36, 3, 2, '#9fd8c9');
    face.line([[45, 38], [40, 46], [34, 56]], c);
  }
}

/** Painters for the head (outline, hair) and the face; plain painters unless drowsy or head-tilt is visible. */
function headPainters(p: Painter, f: ReadonlySet<string>): { head: Painter; face: Painter } {
  const bow = f.has('drowsy') ? 1 : 0;
  const tilt = f.has('head-tilt') ? 1 : 0;
  if (!bow && !tilt) return { head: p, face: p };
  // tilt: one pixel to the viewer's right, sloping down toward that side
  const head = movedPainter(p, (x, y) => [x + tilt, y + bow + tilt * Math.round((x - 46) * 0.15)]);
  // bowed: the face sits one pixel lower again (more forehead shows); tilted: the face turns back toward the viewer's left
  const face = movedPainter(head, (x, y) => [x - tilt, y + bow]);
  return { head, face };
}

/** gravid-abdomen: a large, round, low pregnant belly under the gown (bigger and lower than ascites). */
function paintGravidBelly({ px }: Painter): void {
  // an oval dome: light on the upper left, shade on the right, a dark rim along the bottom over the lap
  const cx = 46;
  const cy = 53;
  const rx = 16.5;
  const ry = 12.5;
  const side = blend(GOWN, GOWN_DARK, 0.6);
  for (let y = 41; y <= 66; y++) {
    for (let x = 29; x <= 63; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const d = dx * dx + dy * dy;
      if (d > 1) continue;
      let c = GOWN;
      if (dy > 0.25 && d > 0.72) c = GOWN_DARK;
      else if (dx > 0.62) c = side;
      else if ((x - 38) ** 2 / 9 + (y - 48) ** 2 / 12 < 1) c = GOWN_DOT;
      px(x, y, c);
    }
  }
  px(46, 57, GOWN_DARK); // umbilicus pushing through
  px(47, 57, GOWN_DARK);
}

/** fetal-monitor: two belts around the belly, each with a round transducer; wires lead off to the monitor. */
function paintFetalBelts({ rect, px, line }: Painter, gravid: boolean): void {
  const x0 = gravid ? 28 : 31;
  const w = gravid ? 36 : 30;
  for (const y of [50, 57]) {
    rect(x0, y, w, 2, '#f0c6cf');
    rect(x0, y + 1, w, 1, '#d79aa8');
  }
  for (const [x, y] of [[38, 49], [49, 56]]) {
    rect(x + 1, y, 2, 1, '#eef2f5');
    rect(x, y + 1, 4, 2, '#eef2f5');
    rect(x + 1, y + 3, 2, 1, '#c3ced6');
    px(x + 1, y + 1, '#9aa7b1');
  }
  line([[39, 53], [35, 58], [32, 62]], WIRE);
  line([[50, 60], [42, 62], [33, 62]], WIRE);
}

/** unkempt: gown buttoned unevenly; one side of the collar rides higher than the other. */
function paintUnevenGown({ rect, px, line }: Painter): void {
  rect(50, 32, 2, 3, GOWN); // one side of the collar sticks up
  px(51, 32, GOWN_DARK);
  line([[48, 37], [43, 50]], GOWN_DARK); // the front closes crooked
  rect(47, 41, 2, 1, GOWN_DARK); // ties done up at mismatched heights
  rect(42, 47, 2, 1, GOWN_DARK);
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

// ---------------------------------------------------------------- arms (upper layer)

/** The bare skin of each forearm as it shows: x of its 4-pixel strip, inner (body-side) and outer edge. */
const FOREARMS = [
  { x: 27, inner: 30, outer: 27 }, // patient's right
  { x: 61, inner: 61, outer: 64 }, // patient's left
];

function paintArmFindings(p: Painter, t: Tones, f: ReadonlySet<string>): void {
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

/** erythema migrans: an oval red ring with a paler inner band and a dusky centre, w x h pixels at (x, y). */
function paintBullseye({ rect, px }: Painter, t: Tones, x: number, y: number, w: number, h: number): void {
  const red = blend(t.skin, '#c8423e', 0.6);
  rect(x + 1, y, w - 2, 1, red);
  rect(x + 1, y + h - 1, w - 2, 1, red);
  rect(x, y + 1, 1, h - 2, red);
  rect(x + w - 1, y + 1, 1, h - 2, red);
  rect(x + 1, y + 1, w - 2, h - 2, blend(t.skin, '#f3d9d4', 0.35)); // paler inner band
  px(x + Math.floor(w / 2) - 1 + (w % 2), y + Math.floor(h / 2), blend(t.skin, '#8a3a4a', 0.6)); // dusky centre
  if (h > 5) px(x + Math.floor(w / 2) - 1 + (w % 2), y + Math.floor(h / 2) - 1, blend(t.skin, '#a8465a', 0.5));
}

/** One hive: a raised red welt with a pale centre. */
function paintWelt({ rect, px }: Painter, t: Tones, x: number, y: number): void {
  rect(x, y, 3, 3, blend(t.skin, '#d9534f', 0.45));
  px(x + 1, y + 1, blend(t.skin, '#ffffff', 0.4));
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

// ---------------------------------------------------------------- neck (upper layer)

function paintNeckFindings(p: Painter, t: Tones, f: ReadonlySet<string>): void {
  const { rect, px, line } = p;
  if (f.has('thin-wasted')) {
    rect(44, 29, 1, 4, t.skinShade); // neck tendons
    rect(47, 29, 1, 4, t.skinShade);
    rect(42, 35, 2, 1, t.skin); // collarbones showing
    rect(48, 35, 2, 1, t.skin);
  }
  if (f.has('thyroid-nodule-right')) {
    // a single round lump on the right side of the lower neck (patient's right = viewer's left)
    rect(41, 30, 4, 3, t.skin);
    px(42, 29, t.skin); px(43, 29, t.skin);
    px(42, 30, t.skinLight); px(43, 30, t.skinLight);
    px(40, 31, t.skinShade); px(41, 33, t.skinShade); px(42, 33, t.skinShade); px(43, 33, t.skinShade); px(44, 32, t.skinShade);
  }
  if (f.has('goiter')) {
    // smooth swelling across the front of the lower neck
    rect(42, 29, 8, 1, t.skin);
    rect(41, 30, 10, 4, t.skin);
    rect(49, 30, 2, 4, t.skinShade);
    rect(42, 34, 8, 1, t.skinShade);
    rect(43, 30, 4, 1, t.skinLight);
    px(45, 33, t.skinShade); // faint dip between the two lobes
  }
  if (f.has('retractions')) {
    // skin sucked in above the breastbone and along the collarbones with each breath
    rect(45, 33, 2, 2, t.skinDark);
    px(44, 34, t.skinShade);
    px(47, 34, t.skinShade);
    rect(42, 34, 2, 1, t.skinDark);
    rect(48, 34, 2, 1, t.skinDark);
  }
  if (f.has('acanthosis-nigricans')) {
    // dark, velvety skin in the folds on the sides of the lower neck (kept off the chin so it can't read as a beard)
    const dark = blend(t.skin, '#2a1d14', 0.4);
    rect(42, 31, 1, 4, dark);
    rect(49, 31, 1, 4, dark);
    px(43, 33, dark);
    px(48, 33, dark);
    px(43, 34, shade(dark, -0.15));
    px(48, 34, shade(dark, -0.15));
  }
  if (f.has('webbed-neck')) {
    // pterygium colli: broad folds of skin running from the sides of the neck out to the shoulders
    for (let y = 29; y < 34; y++) {
      const w = y - 28;
      rect(42 - w, y, w, 1, t.skin);
      rect(50, y, w, 1, t.skin);
      px(42 - w, y, t.skinShade); // outer edge of each fold
      px(49 + w, y, t.skinShade);
    }
    line([[41, 29], [37, 33]], t.skinShade); // crease where each fold meets the neck
    line([[50, 29], [54, 33]], t.skinShade);
  }
  if (f.has('head-tilt')) {
    // tight neck muscle running from behind the ear down to the breastbone
    line([[48, 29], [48, 30], [47, 32], [46, 34]], t.skinLight);
    line([[49, 29], [49, 30], [48, 32], [47, 34]], t.skinDark);
  }
  if (f.has('rash-maculopapular')) {
    dots(p, [[43, 30], [47, 29], [46, 32], [43, 35], [44, 35], [47, 36], [45, 37]], blend(t.skin, '#c84a4a', 0.55));
  }
  if (f.has('urticaria')) {
    paintWelt(p, t, 45, 29);
    paintWelt(p, t, 44, 35);
  }
}

/** cervical-collar: rigid neck brace from under the chin to the collarbones, with a front opening. */
function paintCollar({ rect }: Painter): void {
  rect(41, 28, 10, 1, '#a8987a'); // chin rest
  rect(39, 29, 14, 6, '#ece4cf');
  rect(38, 31, 16, 4, '#ece4cf');
  rect(39, 29, 14, 1, '#d8ccb0');
  rect(50, 29, 3, 6, '#cdbf9e'); // shade on the far side
  rect(52, 31, 2, 4, '#cdbf9e');
  rect(38, 35, 16, 1, '#a8987a');
  rect(44, 31, 4, 2, '#4a4a52'); // front opening
  rect(38, 32, 1, 2, '#5d7fa8'); // straps
  rect(53, 32, 1, 2, '#5d7fa8');
}

// ---------------------------------------------------------------- head extras (upper layer)

/** parotid-swelling: puffy swelling in front of and below both ears. */
function paintParotids({ rect, px }: Painter, t: Tones): void {
  rect(37, 21, 1, 7, t.skin); // patient's right
  rect(36, 23, 1, 3, t.skin);
  px(38, 27, t.skin);
  px(37, 23, t.skinLight);
  rect(54, 21, 1, 7, t.skinShade); // patient's left
  rect(55, 23, 1, 3, t.skinShade);
  px(53, 27, t.skinShade);
  px(55, 25, t.skinDark);
  rect(37, 18, 1, 3, shade(t.skinShade, -0.1)); // ears pushed out a little
  rect(54, 18, 1, 3, shade(t.skinShade, -0.1));
}

/** head-bandage: white gauze wrapped around the head. */
function paintHeadBandage({ rect, px }: Painter): void {
  rect(38, 11, 16, 1, WHITE);
  rect(37, 12, 18, 3, WHITE);
  rect(37, 14, 18, 1, GAUZE_SHADE);
  for (let x = 38; x < 54; x += 3) {
    px(x, 12, GAUZE_SHADE); // gauze weave
    px(x + 1, 13, GAUZE_SHADE);
  }
  rect(55, 13, 1, 3, WHITE); // loose end
  px(55, 15, GAUZE_SHADE);
  px(41, 13, '#d9a0a0'); // a little blood showing through
}

/** face-mask: clear mask over nose and mouth (on the face), reservoir bag and tubing below the chin (on the body). */
function paintFaceMask(face: Painter, body: Painter): void {
  const rows: [number, number, number][] = [[20, 44, 47], [21, 43, 48], [22, 42, 49], [23, 41, 50], [24, 41, 50], [25, 41, 50], [26, 41, 50], [27, 42, 49], [28, 43, 48]];
  for (const [y, x0, x1] of rows) {
    face.rect(x0, y, x1 - x0 + 1, 1, 'rgba(214, 240, 246, 0.5)'); // see-through plastic
    face.px(x0, y, '#9fc9d4');
    face.px(x1, y, '#9fc9d4');
  }
  face.rect(44, 20, 4, 1, '#9fc9d4');
  face.rect(43, 28, 6, 1, '#9fc9d4');
  face.px(41, 24, '#7d8b96'); // side valves
  face.px(50, 24, '#7d8b96');
  face.line([[41, 22], [38, 20]], '#7d8b96'); // elastic strap
  face.line([[50, 22], [53, 20]], '#7d8b96');
  // reservoir bag hanging under the chin, oxygen tubing down to the wall outlet
  body.rect(45, 29, 2, 2, '#9fc9d4');
  body.rect(43, 31, 6, 1, '#bfe6cf');
  body.rect(42, 32, 8, 6, '#bfe6cf');
  body.rect(43, 38, 6, 1, '#a3d3b8');
  body.rect(48, 32, 2, 6, '#a3d3b8');
  body.rect(43, 32, 2, 2, '#dcf3e5');
  body.line([[42, 37], [38, 46], [34, 56]], O2_TUBE);
}

/** nippv-mask: a snug bilevel (BiPAP) mask over nose and mouth with head straps and a wide hose to the machine; no reservoir bag. */
function paintNippvMask(face: Painter, body: Painter): void {
  const rows: [number, number, number][] = [[20, 44, 47], [21, 43, 48], [22, 42, 49], [23, 41, 50], [24, 41, 50], [25, 41, 50], [26, 41, 50], [27, 42, 49]];
  for (const [y, x0, x1] of rows) {
    face.rect(x0, y, x1 - x0 + 1, 1, 'rgba(214, 240, 246, 0.45)');
    face.px(x0, y, '#5d6f7d'); // firm gray cushion around the edge
    face.px(x1, y, '#5d6f7d');
  }
  face.rect(44, 20, 4, 1, '#5d6f7d');
  face.rect(42, 27, 8, 1, '#5d6f7d');
  face.line([[41, 21], [38, 16]], '#3d4a56'); // upper straps toward the crown
  face.line([[50, 21], [53, 16]], '#3d4a56');
  face.line([[41, 26], [38, 27]], '#3d4a56'); // lower straps behind the neck
  face.line([[50, 26], [53, 27]], '#3d4a56');
  face.rect(45, 27, 2, 2, '#9aa7b1'); // elbow connector
  // wide hose down over the chest to the machine beside the bed
  body.line([[45, 29], [44, 34], [40, 42], [34, 52]], '#b8c4cc');
  body.line([[46, 29], [45, 34], [41, 42], [35, 52]], '#8e9ca6');
}

/** cpap-mask: a small nasal CPAP mask over the nose with head straps and a slim hose to the machine. */
function paintCpapMask(face: Painter, body: Painter): void {
  const rows: [number, number, number][] = [[19, 45, 46], [20, 44, 47], [21, 44, 47], [22, 43, 48], [23, 43, 48]];
  for (const [y, x0, x1] of rows) {
    face.rect(x0, y, x1 - x0 + 1, 1, 'rgba(214, 240, 246, 0.5)');
    face.px(x0, y, '#6b7c89'); // soft cushion edge
    face.px(x1, y, '#6b7c89');
  }
  face.rect(44, 23, 4, 1, '#6b7c89');
  face.line([[43, 21], [38, 20]], '#3d4a56'); // straps toward the temples, below the eyes
  face.line([[48, 21], [53, 20]], '#3d4a56');
  face.line([[43, 23], [39, 24]], '#3d4a56'); // lower straps under the ears
  face.line([[48, 23], [52, 24]], '#3d4a56');
  face.px(45, 24, '#9aa7b1'); // swivel connector
  face.px(46, 24, '#9aa7b1');
  // slim hose down over the chest to the bedside machine
  body.line([[45, 25], [44, 30], [41, 38], [36, 48]], '#b8c4cc');
}

/** endotracheal-tube: tube taped at the mouth (on the face), ventilator tubing over the shoulder (on the body). */
function paintBreathingTube(face: Painter, body: Painter): void {
  face.rect(40, 24, 12, 2, TAPE); // tape over the upper lip and cheeks
  face.rect(45, 24, 2, 4, TUBE); // tube out of the mouth
  face.rect(46, 24, 1, 4, TUBE_SHADE);
  face.rect(44, 28, 4, 2, '#d9e2e8'); // connector
  face.rect(44, 28, 4, 1, '#4a7fb0');
  face.line([[47, 26], [50, 29]], '#cfe8f5'); // cuff line and pilot balloon
  face.px(50, 30, '#7cc4ff');
  // corrugated ventilator tubing, away over the patient's right shoulder
  for (let i = 0; i < 8; i++) body.rect(44 - i * 2, 30 + Math.round(i * 0.75), 2, 2, i % 2 ? '#a8c8e8' : '#7fa6cc');
}

// ---------------------------------------------------------------- face

function paintFace(p: Painter, t: Tones, look: BodyLook, brow: string): void {
  const { rect, px } = p;
  const f = look.findings;
  const unwell = look.mood === 'unwell';
  const breathingHard = f.has('kussmaul') || f.has('tachypnea');

  if (f.has('flushing')) {
    rect(39, 21, 4, 3, blend(t.skin, '#d9534f', 0.35));
    rect(49, 21, 4, 3, blend(t.skin, '#d9534f', 0.35));
  }
  if (f.has('malar-rash')) {
    const red = blend(t.skin, '#c2413f', 0.5);
    rect(40, 21, 4, 2, red); // butterfly: both cheeks and the bridge of the nose
    rect(41, 23, 2, 1, red);
    rect(48, 21, 4, 2, red);
    rect(49, 23, 2, 1, red);
    rect(44, 20, 4, 1, red);
  }
  paintSkinMarks(p, t, f);

  // eyes
  if (f.has('drowsy') || f.has('endotracheal-tube')) {
    for (const x of [41, 48]) {
      rect(x, 16, 3, 1, brow);
      rect(x, 18, 3, 1, t.skinShade); // closed lids
      rect(x, 19, 3, 1, blend(t.skinDark, OUT, 0.5)); // lash line
    }
  } else if (f.has('ptosis')) {
    for (const x of [41, 48]) {
      rect(x, 15, 3, 1, brow); // brows lifted, trying to raise the lids
      rect(x, 17, 3, 1, t.skinShade); // lids hang over the top half of the eyes
      rect(x, 18, 3, 1, blend(t.skinShade, OUT, 0.35));
      rect(x, 19, 3, 1, t.eyeWhite);
      px(x + 1, 19, OUT);
    }
  } else if (f.has('proptosis')) {
    for (const x of [41, 48]) {
      rect(x, 15, 3, 1, brow);
      rect(x, 16, 3, 1, t.skinShade); // lids pulled back
      rect(x, 17, 3, 3, t.eyeWhite); // wide eyes, white showing above the iris
      rect(x + 1, 18, 1, 2, OUT);
    }
  } else if (f.has('masked-face')) {
    for (const x of [41, 48]) {
      rect(x, 16, 3, 1, brow); // brows flat and still
      rect(x, 17, 3, 3, t.eyeWhite); // fixed, rarely blinking stare
      px(x + 1, 18, OUT);
      px(x + 1, 19, OUT);
    }
  } else if (f.has('flat-affect')) {
    for (const x of [41, 48]) {
      rect(x, 16, 3, 1, brow);
      rect(x, 17, 3, 2, t.skinShade); // heavy lids, looking down
      rect(x, 19, 3, 1, t.eyeWhite);
      px(x + 1, 19, OUT);
    }
  } else if (unwell) {
    rect(41, 17, 1, 1, brow); // worried brows: inner ends raised
    rect(42, 17, 1, 1, brow);
    rect(43, 16, 1, 1, brow);
    rect(48, 16, 1, 1, brow);
    rect(49, 17, 1, 1, brow);
    rect(50, 17, 1, 1, brow);
    rect(41, 18, 3, 1, t.skinShade); // heavy lids
    rect(48, 18, 3, 1, t.skinShade);
    rect(41, 19, 3, 1, t.eyeWhite);
    rect(48, 19, 3, 1, t.eyeWhite);
    px(42, 19, OUT);
    px(49, 19, OUT);
    rect(41, 20, 3, 1, blend(t.skin, t.skinDark, 0.5)); // tired circles
    rect(48, 20, 3, 1, blend(t.skin, t.skinDark, 0.5));
  } else {
    rect(41, 16, 3, 1, brow);
    rect(48, 16, 3, 1, brow);
    rect(41, 18, 3, 2, t.eyeWhite);
    rect(48, 18, 3, 2, t.eyeWhite);
    rect(42, 18, 1, 2, OUT);
    rect(49, 18, 1, 2, OUT);
    rect(41, 17, 3, 1, t.skinShade);
    rect(48, 17, 3, 1, t.skinShade);
  }
  if (f.has('ptosis-right') && !f.has('drowsy') && !f.has('endotracheal-tube') && !f.has('ptosis')) {
    // Horner syndrome on the patient's right (viewer's left): the upper lid droops and the pupil is small
    rect(41, 17, 3, 1, t.skinShade);
    rect(41, 18, 3, 1, blend(t.skinShade, OUT, 0.35));
    rect(41, 19, 3, 1, t.eyeWhite);
    px(42, 19, OUT);
  }
  if (f.has('mydriasis') && !f.has('drowsy') && !f.has('endotracheal-tube') && !f.has('flat-affect') && !f.has('ptosis')) {
    // dilated pupils: the dark centre fills most of each eye, with a small catchlight
    for (const x of [41, 48]) {
      rect(x, 18, 3, 2, t.eyeWhite);
      rect(x + 1, 18, 2, 2, OUT);
      px(x + 1, 18, '#3a4250');
    }
  }
  if (f.has('angle-closure-left') && !f.has('drowsy') && !f.has('endotracheal-tube')) {
    // acute angle closure in the patient's left eye (viewer's right): red white of the eye, hazy cornea, mid-dilated pupil
    rect(48, 18, 3, 2, '#e3a0a0');
    rect(49, 18, 2, 2, '#4a5260');
    px(49, 18, '#8a96a6'); // cloudy cornea dulls the catchlight
    px(48, 19, '#c86a6a');
  }
  if (f.has('cataracts') && !f.has('drowsy') && !f.has('endotracheal-tube') && !f.has('mydriasis')) {
    // cloudy grey-white pupils
    const fullEye = !f.has('ptosis') && !f.has('flat-affect') && !unwell;
    for (const x of [42, 49]) {
      px(x, 19, '#c4ced6');
      if (fullEye) px(x, 18, '#9aa6b0');
    }
  }
  if (f.has('tearful') && !f.has('drowsy') && !f.has('endotracheal-tube')) {
    // red-rimmed lower lids, a tear welling at each eye and one running down the patient's right cheek
    const rim = blend(t.skin, '#d0453a', 0.35);
    const tear = '#cfe8f5';
    rect(41, 20, 3, 1, rim);
    rect(48, 20, 3, 1, rim);
    px(43, 19, '#ffffff');
    px(48, 19, '#ffffff');
    px(42, 21, tear);
    px(42, 22, tear);
    px(41, 23, tear);
    px(49, 21, tear);
  }
  if (f.has('periorbital-edema')) {
    // puffy upper lids and bags under both eyes
    const lid = f.has('proptosis') ? 16 : 17;
    const puff = shade(t.skin, 0.22);
    for (const x of [40, 47]) {
      rect(x, lid, 5, 1, puff);
      rect(x, 20, 5, 1, puff);
      rect(x + 1, 21, 3, 1, t.skinDark);
    }
  }
  if (f.has('eyes-up')) {
    // oculogyric crisis: both eyes fixed upward, white showing below the irises, brows raised
    for (const x of [41, 48]) {
      rect(x, 15, 3, 1, brow);
      rect(x, 16, 3, 1, t.skin);
      rect(x, 17, 3, 3, t.eyeWhite);
      rect(x + 1, 17, 1, 1, OUT);
      rect(x, 20, 3, 1, t.skin);
    }
  }
  // esotropia-right/-left: one eye turned in toward the nose (the pupil sits at the inner corner)
  for (const [id, x, inner] of [['esotropia-right', 41, 43], ['esotropia-left', 48, 48]] as [string, number, number][]) {
    if (!f.has(id)) continue;
    rect(x, 18, 3, 2, t.eyeWhite);
    rect(inner, 18, 1, 2, OUT);
  }
  // orbital-swelling-right/-left: one eye only, red-purple swollen lids narrowing the eye to a slit, red white
  for (const [id, x] of [['orbital-swelling-right', 40], ['orbital-swelling-left', 47]] as [string, number][]) {
    if (!f.has(id)) continue;
    const swollen = blend(shade(t.skin, 0.15), '#b0405a', 0.4);
    rect(x, 16, 5, 2, swollen); // puffy upper lid
    rect(x, 18, 5, 1, blend(t.skinShade, OUT, 0.3)); // lid edge
    rect(x + 1, 19, 3, 1, blend(t.eyeWhite, '#e0605a', 0.5)); // narrowed, red eye
    px(x + 2, 19, OUT);
    rect(x, 20, 5, 2, swollen); // puffy lower lid
    px(x, 19, swollen);
    px(x + 4, 19, swollen);
  }
  // nose
  rect(45, 20, 1, 3, t.skinShade);
  rect(45, 23, 2, 1, t.skinDark);
  if (f.has('saddle-nose')) {
    // collapsed bridge of the nose: the upper ridge sinks flat, leaving a dip above an upturned tip
    rect(45, 20, 1, 2, t.skin);
    px(44, 21, t.skinShade);
    px(46, 21, t.skinShade);
    px(45, 22, t.skinShade);
    px(45, 23, t.skinDark);
    px(46, 23, t.skinDark);
  }
  if (f.has('nose-papule')) {
    // pearly, shiny pink bump on the left side of the nose with a tiny red vessel across it (basal cell carcinoma)
    px(47, 21, blend(t.skin, '#f6e6e0', 0.6));
    px(47, 22, blend(t.skin, '#e0a8a0', 0.45));
    px(48, 21, blend(t.skin, '#c0505a', 0.5));
  }
  if (f.has('nose-dressing')) {
    // small square dressing on the left side of the nose (after skin surgery)
    rect(46, 20, 3, 3, WHITE);
    px(48, 22, GAUZE_SHADE);
    px(46, 20, TAPE);
  }
  if (f.has('retractions')) {
    // nostrils flaring out with each breath
    px(44, 23, t.skinDark);
    px(47, 23, t.skinDark);
  }

  // mouth
  const lipsDark = shade(t.lips, -0.3);
  if (breathingHard) {
    rect(44, 25, 4, 2, '#4a2222'); // open, breathing hard
    rect(44, 24, 4, 1, t.lips);
    rect(44, 27, 4, 1, t.lips);
  } else if (f.has('masked-face')) {
    rect(44, 25, 4, 1, t.lips); // straight, slightly parted lips that don't move
    rect(45, 25, 2, 1, '#4a2222');
  } else if (unwell || f.has('flat-affect')) {
    rect(44, 25, 4, 1, t.lips);
    px(43, 26, t.lips);
    px(48, 26, t.lips);
  } else {
    rect(44, 25, 4, 1, t.lips);
    px(43, 24, t.lips);
    px(48, 24, t.lips);
  }
  if (f.has('orofacial-dyskinesia')) {
    // puckered, pursed lips with the tongue tip pushing out and one cheek bulging (lip smacking, tongue movements)
    rect(43, 24, 6, 3, t.skin);
    rect(44, 24, 3, 2, t.lips);
    px(45, 25, lipsDark);
    px(47, 25, '#d0606a'); // tongue tip at the corner
    px(49, 24, shade(t.skin, 0.12)); // cheek pushed out from inside
    px(49, 25, t.skinShade);
  }
  if (f.has('gingival-hypertrophy')) {
    // lips parted over swollen, dusky red gums that bulge down over the teeth
    rect(43, 24, 6, 1, t.lips);
    rect(43, 25, 6, 2, '#b8505e');
    rect(44, 25, 4, 1, '#9c3d4c');
    px(45, 26, '#f1ece2'); // tips of teeth showing under the swollen gum
    px(47, 26, '#f1ece2');
    rect(43, 27, 6, 1, t.lips);
  }
  if (f.has('taut-face')) {
    // tight, shiny facial skin: a small pursed mouth with fine lines running out from the lips
    rect(43, 24, 6, 3, t.skin);
    rect(45, 25, 2, 1, t.lips);
    px(44, 24, t.skinShade);
    px(47, 24, t.skinShade);
    px(44, 26, t.skinShade);
    px(47, 26, t.skinShade);
    px(43, 25, t.skinShade);
    px(48, 25, t.skinShade);
    px(40, 21, t.skinLight); // shine over the cheeks
    px(51, 21, t.skinLight);
  }
  if (f.has('drooling')) {
    // saliva running from the corner of the mouth down the chin
    const spit = blend(t.skin, '#e8f2f8', 0.6);
    rect(48, 26, 1, 3, spit);
    px(48, 29, '#e8f2f8');
    px(47, 26, shade(t.lips, -0.3));
  }
  if (f.has('angioedema')) {
    // swollen lips and puffy cheeks bulging past the outline of the face
    rect(43, 24, 6, 3, t.lips);
    px(42, 25, t.lips);
    px(49, 25, t.lips);
    rect(43, 25, 6, 1, breathingHard ? '#4a2222' : lipsDark);
    rect(44, 24, 2, 1, shade(t.lips, 0.25));
    rect(37, 22, 1, 5, t.skin);
    rect(54, 22, 1, 5, t.skinShade);
    px(38, 27, t.skin);
    px(53, 27, t.skinShade);
    rect(40, 22, 2, 1, t.skinLight);
    rect(49, 22, 2, 1, t.skinLight);
  }
  if (f.has('dry-mucosa') || f.has('red-cracked-lips')) {
    // dry, cracked lips
    px(45, breathingHard ? 24 : 25, lipsDark);
    px(47, breathingHard ? 27 : 25, lipsDark);
    px(46, breathingHard ? 24 : 26, shade(t.lips, 0.25));
  }
  if (f.has('facial-droop-left')) paintFacialDroop(p, t, 'left', breathingHard);
  if (f.has('facial-droop-right')) paintFacialDroop(p, t, 'right', breathingHard);
  // facial-palsy-left/-right: the whole side of the face is weak (Bell palsy pattern): lower brow,
  // eye that stays wide open with the lower lid sagging, flat cheek and sagging mouth corner
  for (const [id, x, side] of [['facial-palsy-left', 48, 'left'], ['facial-palsy-right', 41, 'right']] as [string, number, 'left' | 'right'][]) {
    if (!f.has(id)) continue;
    rect(x, 16, 3, 1, t.skin);
    rect(x, 17, 3, 1, brow);
    rect(x, 18, 3, 3, t.eyeWhite);
    rect(x + 1, 18, 1, 2, OUT);
    rect(x, 21, 3, 1, t.skinShade);
    paintFacialDroop(p, t, side, breathingHard);
  }
  // red-eye-left/-right: redness of one eye only (the whites on either side of the iris)
  for (const [id, x, palsy] of [['red-eye-left', 48, 'facial-palsy-left'], ['red-eye-right', 41, 'facial-palsy-right']] as [string, number, string][]) {
    if (!f.has(id)) continue;
    const red = blend(t.eyeWhite, '#e0605a', 0.5);
    const h = f.has(palsy) ? 3 : 2;
    rect(x, 18, 1, h, red);
    rect(x + 2, 18, 1, h, red);
  }
  if (f.has('facial-hair')) {
    // dark hair on the upper lip and chin
    const h = blend(blend(brow, '#1d1510', 0.4), t.skin, 0.35);
    const lipY = breathingHard ? 23 : 24;
    rect(44, lipY, 4, 1, h);
    if (!breathingHard) rect(44, 26, 4, 1, blend(h, t.skin, 0.5));
    rect(breathingHard ? 42 : 43, 27, breathingHard ? 2 : 6, 1, h);
    if (breathingHard) rect(48, 27, 2, 1, h);
    rect(43, 28, 6, 1, blend(h, t.skinShade, 0.3));
  }
  if (f.has('unkempt')) {
    // stubble on the upper lip, jaw and chin
    const stubble = blend(t.skin, brow, 0.35);
    dots(p, [[43, 24], [48, 24], [40, 25], [51, 25], [39, 26], [41, 26], [50, 26], [52, 26], [40, 27], [42, 27], [44, 27], [46, 27], [48, 27], [50, 27], [43, 28], [47, 28]], stubble);
  }

  if (f.has('diaphoresis')) {
    const drop = '#dff4ff';
    const edge = '#8ccbea';
    for (const [x, y] of [[41, 15], [46, 14], [50, 15], [52, 19], [39, 20]]) {
      px(x, y, drop);
      px(x, y + 1, edge);
    }
    px(51, 23, drop);
    px(51, 24, edge);
    px(44, 30, drop); // on the neck
    px(44, 31, edge);
  }
  if (f.has('facial-soot')) {
    // soot around the nostrils and mouth
    dots(p, [[44, 23], [47, 23]], '#2b2b2b');
    dots(p, [[44, 22], [47, 22], [43, 23], [42, 25], [49, 25], [45, 26], [46, 27], [41, 24], [50, 23]], blend(t.skin, '#2b2b2b', 0.55));
  }
}

/** Spots and shading on the skin of the face: thin-wasted, temporal-wasting, acne, rash-maculopapular. */
function paintSkinMarks(p: Painter, t: Tones, f: ReadonlySet<string>): void {
  if (f.has('thin-wasted')) {
    dots(p, [[40, 23], [40, 24], [40, 25], [51, 23], [51, 24], [51, 25], [39, 15], [39, 16]], t.skinShade); // hollow cheeks, temples
    dots(p, [[52, 15], [52, 16]], t.skinDark);
    dots(p, [[40, 21], [51, 21]], t.skinLight); // cheekbones
  }
  if (f.has('temporal-wasting')) {
    // long, narrow face: hollow temples and thin jaw muscles, with the face otherwise normal
    dots(p, [[38, 15], [38, 16], [39, 15], [39, 16], [39, 17], [52, 15], [52, 16], [52, 17], [53, 15], [53, 16]], t.skinShade);
    dots(p, [[40, 24], [40, 25], [40, 26], [51, 24], [51, 25], [51, 26]], t.skinShade);
    dots(p, [[39, 16], [52, 16]], t.skinDark);
  }
  if (f.has('acne')) {
    dots(p, [[43, 15], [49, 15], [46, 14], [40, 22], [42, 23], [50, 23], [51, 21], [44, 27], [47, 27], [39, 24]], blend(t.skin, '#c0453f', 0.6));
    dots(p, [[40, 21], [50, 22]], blend(t.skin, '#f4e6c8', 0.5)); // whiteheads
  }
  if (f.has('acne-severe')) {
    // severe nodular acne: larger deep-red nodules on the cheeks and jaw with small pitted scars
    const nodule = blend(t.skin, '#a8332e', 0.65);
    for (const [x, y] of [[39, 22], [51, 22], [40, 25], [50, 25], [42, 27]]) {
      p.rect(x, y, 2, 2, nodule);
      p.px(x, y, blend(nodule, '#ffffff', 0.25)); // shine on the raised nodule
    }
    dots(p, [[41, 21], [49, 21], [44, 15], [48, 14]], blend(t.skin, '#c0453f', 0.6));
    dots(p, [[42, 20], [51, 20], [40, 23]], shade(t.skin, -0.25)); // small pitted scars
  }
  if (f.has('rash-maculopapular')) {
    dots(p, [[44, 14], [40, 15], [50, 15], [51, 15], [39, 22], [42, 22], [50, 21], [52, 24], [40, 26], [41, 26], [49, 27]], blend(t.skin, '#c84a4a', 0.55));
  }
  if (f.has('perioral-paint-rash')) {
    // inhalant use: red, chapped skin in a ring around the mouth and under the nose, with flecks of blue paint
    const red = blend(t.skin, '#c0443f', 0.45);
    p.rect(43, 24, 7, 1, red);
    p.rect(43, 27, 7, 1, red);
    p.rect(42, 25, 1, 2, red);
    p.rect(50, 25, 1, 2, red);
    const paint = '#3f6fc4';
    dots(p, [[45, 23], [48, 24], [43, 27], [49, 27], [46, 28]], paint);
  }
  if (f.has('scalp-psoriasis')) {
    // silvery-white scale over pink skin along the front hairline, just reaching onto the forehead
    const pink = blend(t.skin, '#d0606a', 0.5);
    const scale = '#e8e6e0';
    p.rect(41, 13, 4, 1, pink);
    p.rect(47, 13, 4, 1, pink);
    p.rect(41, 14, 3, 1, scale);
    p.rect(48, 14, 3, 1, scale);
    p.px(42, 13, scale); p.px(49, 13, scale);
    p.px(39, 15, pink); p.px(52, 15, pink);
  }
  if (f.has('rash-face-confluent')) {
    // blotchy red rash that runs together along the hairline, in front of the ears and over the cheeks
    const red = blend(t.skin, '#c0443f', 0.55);
    const deep = blend(t.skin, '#a8302e', 0.65);
    p.rect(40, 13, 12, 1, red);
    p.rect(39, 14, 3, 1, red);
    p.rect(46, 14, 2, 1, red);
    p.rect(50, 14, 3, 1, red);
    p.rect(38, 19, 2, 4, red);
    p.rect(52, 19, 2, 4, red);
    p.rect(39, 21, 4, 3, red);
    p.rect(49, 21, 4, 3, red);
    p.rect(40, 25, 3, 2, red);
    p.rect(49, 25, 3, 2, red);
    dots(p, [[41, 13], [45, 13], [50, 13], [39, 20], [52, 20], [40, 22], [51, 22], [41, 25], [50, 26], [44, 26], [47, 25]], deep);
  }
}

/** Facial droop: drawn for the patient's left (viewer's right) and mirrored for the right. */
function paintFacialDroop({ px }: Painter, t: Tones, side: 'left' | 'right', open: boolean): void {
  const m = (x: number) => (side === 'left' ? x : 91 - x);
  if (open) {
    px(m(47), 24, t.skin);
    px(m(48), 27, t.lips);
  } else {
    px(m(48), 24, t.skin); // no lift on this side
    px(m(47), 25, t.skin);
    px(m(47), 26, t.lips); // the corner sags
    px(m(48), 26, t.lips);
  }
  px(m(50), 25, t.skinShade); // the cheek hangs a little lower
  px(m(50), 26, t.skinShade);
  px(m(42), 23, t.skinShade); // the other side keeps its smile line
  px(m(42), 24, t.skinShade);
}

// ---------------------------------------------------------------- hands

function paintHands(p: Painter, a: Appearance, f: ReadonlySet<string>): void {
  const t = tones(a, f);
  for (const x of [26, 60]) {
    if (limpArm(f, x)) {
      paintLimpHand(p, t, x);
      continue;
    }
    if (f.has('carpal-spasm')) {
      paintSpasmHand(p, t, x);
      continue;
    }
    p.rect(x, 58, 6, 3, t.skin);
    p.rect(x, 61, 6, 1, t.fingertips);
    p.rect(x === 26 ? x : x + 5, 58, 1, 3, t.skinShade);
    if (f.has('vitiligo-hands')) {
      // vitiligo: sharply outlined milk-white patches on the backs of the hands and around the knuckles
      const white = blend(t.skin, '#fbf4ec', 0.8);
      p.rect(x + 1, 58, 2, 2, white);
      p.px(x + 3, 58, white);
      p.px(x + 4, 60, white);
      p.px(x + (x === 26 ? 4 : 1), 61, blend(t.fingertips, '#fbf4ec', 0.7));
    }
    if (f.has('hand-synovitis')) {
      // puffy knuckles without redness: the hand widens at the joints
      const puff = shade(t.skin, 0.08);
      p.rect(x - 1, 58, 1, 2, puff);
      p.rect(x + 6, 58, 1, 2, puff);
      p.rect(x, 58, 6, 1, puff);
      for (const dx of [1, 3, 5]) p.px(x + dx - (x === 26 ? 0 : 1), 58, t.skinLight); // shine on each swollen knuckle
      p.rect(x, 60, 6, 1, puff); // swollen middle finger joints
    }
    if (f.has('hyperpigmentation')) {
      // darker skin over the knuckles and in the finger creases
      const dark = shade(t.skin, -0.4);
      for (const dx of [0, 2, 4]) p.px(x + dx + (x === 26 ? 1 : 0), 59, dark);
      p.px(x + (x === 26 ? 2 : 3), 61, shade(t.fingertips, -0.35));
    }
    if (x === 60 && f.has('hand-dressing-left')) {
      // gauze dressing over the back of the patient's left hand, taped at the wrist; fingertips free
      p.rect(x, 57, 6, 3, WHITE);
      p.rect(x, 59, 6, 1, GAUZE_SHADE);
      p.rect(x, 57, 6, 1, TAPE);
    }
    if (x === 60 && f.has('thumb-spica-left')) {
      // thumb spica: the cast wraps the wrist and the thumb (inner side of the patient's left hand); fingers free
      p.rect(x, 57, 3, 4, '#f3f1ea');
      p.rect(x + 2, 57, 1, 4, '#d9d6cc');
      p.px(x, 61, '#e2dfd6');
    }
    if (f.has('paint-stained-hands')) {
      // blue spray paint on the fingertips and smeared across the back of the hand
      const paint = '#3f6fc4';
      p.rect(x, 61, 6, 1, paint);
      p.px(x + 1, 59, paint);
      p.px(x + 2, 59, blend(t.skin, paint, 0.5));
      p.px(x + 4, 58, paint);
    }
    if (f.has('raynaud-fingers')) {
      // Raynaud attack: the fingertips turn chalk-white, two of them dusky blue, sharply cut off from the normal hand
      p.rect(x, 60, 6, 2, '#f1ece6');
      p.px(x + (x === 26 ? 1 : 4), 61, '#8b93c4');
      p.px(x + (x === 26 ? 3 : 2), 61, '#8b93c4');
      p.rect(x, 60, 6, 1, blend(t.skin, '#f1ece6', 0.5));
    }
    if (f.has('sclerodactyly')) {
      // tight, shiny skin over tapered fingers that cannot fully straighten
      p.rect(x, 61, 6, 1, t.fingertips);
      p.px(x, 61, t.skinShade);
      p.px(x + 5, 61, t.skinShade);
      p.px(x + 2, 59, t.skinLight);
      p.px(x + 3, 60, t.skinLight);
      p.px(x + 1, 61, '#d9c9c0'); // small pitted scar on a fingertip
    }
    if (f.has('digital-ulcers')) {
      // small painful ulcers on the fingertips: a dark scab ringed with red
      const tip = x === 26 ? x + 2 : x + 3;
      p.rect(tip - 1, 61, 3, 1, '#b0484a');
      p.px(tip, 61, '#4a1c1c');
      p.px(x === 26 ? x + 5 : x, 61, '#b0484a');
    }
    if (f.has('raw-hands')) {
      // red, chapped backs of the hands with dark cracks over the knuckles (from constant washing)
      p.rect(x, 58, 6, 2, blend(t.skin, '#d0574a', 0.4));
      p.px(x + 1, 59, shade(t.skin, -0.45));
      p.px(x + 3, 58, shade(t.skin, -0.45));
      p.px(x + 4, 59, shade(t.skin, -0.45));
    }
    if (x === 26 && f.has('hand-wasting-right')) {
      // wasted small hand muscles: a hollow between thumb and index finger and grooves between the bones
      p.rect(x + 4, 58, 2, 2, t.skinDark);
      p.px(x + 2, 58, t.skinShade);
      p.px(x + 2, 59, t.skinShade);
      p.px(x + 5, 60, t.skinShade);
    }
    if (f.has('actinic-keratoses')) {
      // rough pink scaly spots on the backs of the hands (sun damage)
      p.px(x + 1, 58, blend(t.skin, '#d98a7a', 0.6));
      p.px(x + 4, 59, blend(t.skin, '#d98a7a', 0.6));
      p.px(x + 2, 60, blend(t.skin, '#e8c9a8', 0.5));
    }
    if (f.has('clubbing')) {
      // rounded, bulging fingertips with shiny bluish-pink nail beds
      p.rect(x, 61, 6, 2, t.fingertips);
      p.px(x + 1, 61, blend(t.fingertips, '#c07a9a', 0.35));
      p.px(x + 3, 61, blend(t.fingertips, '#c07a9a', 0.35));
      p.px(x + 5, 62, t.skinShade);
      p.px(x, 62, t.skinShade);
    }
    if (f.has('limb-chorea')) {
      // brief irregular movements: fingers flicked out from one hand, the other turned at the wrist, faint motion marks
      const motion = 'rgba(60,72,84,0.5)';
      if (x === 60) {
        p.px(x + 6, 57, t.skin); // finger flicked outward
        p.px(x + 7, 56, t.fingertips);
        p.px(x + 2, 57, t.skin); // splayed finger
        p.line([[x + 8, 59], [x + 9, 57]], motion);
        p.line([[x + 8, 62], [x + 10, 61]], motion);
      } else {
        p.rect(x - 1, 59, 1, 2, t.skin); // hand turned outward at the wrist
        p.px(x - 1, 61, t.fingertips);
        p.line([[x - 3, 57], [x - 4, 59]], motion);
        p.line([[x - 3, 61], [x - 4, 63]], motion);
      }
    }
    if (f.has('wrist-restraints')) {
      // soft padded wrist cuff with a strap running out to the bed frame
      p.rect(x - 1, 56, 8, 2, '#dfe7ee');
      p.rect(x - 1, 57, 8, 1, '#b7c4cf');
      p.px(x + 2, 56, '#8fa1b0'); // buckle
      if (x === 26) p.line([[x - 2, 57], [x - 6, 59]], '#c9a77c');
      else p.line([[x + 7, 57], [x + 11, 59]], '#c9a77c');
    }
    if (x === 26 && f.has('knuckle-calluses')) {
      // patient's right hand: thick pale calluses and small dark scars over the knuckles
      const callus = blend(t.skin, '#e8d8a8', 0.45);
      p.rect(x + 1, 58, 2, 1, callus);
      p.rect(x + 4, 58, 1, 1, callus);
      p.px(x + 2, 59, shade(t.skin, -0.35));
      p.px(x + 4, 59, shade(t.skin, -0.35));
    }
  }
}

/** carpal-spasm (low calcium): wrist and knuckles bent, fingers held straight and pressed together into a point, thumb folded in. */
function paintSpasmHand(p: Painter, t: Tones, x: number): void {
  const { rect, px } = p;
  rect(x, 57, 6, 3, t.skin); // back of the hand, raised by the bent wrist
  rect(x, 57, 6, 1, t.skinLight);
  rect(x + 1, 60, 4, 2, t.skin); // straight fingers drawn together
  rect(x + 2, 62, 2, 1, t.fingertips); // fingertips meeting in a point
  px(x + 2, 60, t.skinShade); // creases between the pressed fingers
  px(x + 3, 61, t.skinShade);
  const thumb = x === 26 ? x + 4 : x + 1; // thumb folded across the palm, toward the body
  px(thumb, 59, t.skinShade);
  px(thumb, 60, t.fingertips);
  rect(x === 26 ? x : x + 5, 57, 1, 3, t.skinShade);
}

/** arm-weakness: an open hand hanging limp below the mattress edge, fingers down. */
function paintLimpHand(p: Painter, t: Tones, x: number): void {
  const { rect, px } = p;
  const hx = x === 26 ? 27 : 60;
  rect(hx, 62, 5, 5, t.skin);
  rect(x === 26 ? hx : hx + 4, 62, 1, 5, t.skinShade);
  px(hx + 1, 65, t.skinShade); // gaps between the fingers
  px(hx + 3, 65, t.skinShade);
  px(hx + 1, 66, t.skinShade);
  px(hx + 3, 66, t.skinShade);
  dots(p, [[hx, 67], [hx + 2, 67], [hx + 4, 67]], t.fingertips);
  const thumb = x === 26 ? hx + 5 : hx - 1; // thumb on the side toward the body
  px(thumb, 63, t.skin);
  px(thumb, 64, t.fingertips);
}

// ---------------------------------------------------------------- build

/** Paints every layer into its own texture: `${prefix}-room`, `${prefix}-upper`... */
export function buildPatientBody(scene: Phaser.Scene, prefix: string, a: Appearance, look: BodyLook): Record<LayerName, string> {
  const keys = {} as Record<LayerName, string>;
  for (const name of LAYER_NAMES) {
    const key = `${prefix}-${name}`;
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const tex = scene.textures.createCanvas(key, BODY_W, BODY_H);
    if (!tex) throw new Error(`Could not create texture ${key}`);
    const p = painter(tex.context);
    if (name === 'room') paintRoom(p);
    if (name === 'equip') paintEquipment(p, look.findings);
    if (name === 'lower') paintLower(p, a, look.findings);
    if (name === 'upper') paintUpper(p, a, look);
    if (name === 'hands') paintHands(p, a, look.findings);
    tex.refresh();
    keys[name] = key;
  }
  return keys;
}
