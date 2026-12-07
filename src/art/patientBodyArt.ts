import * as Phaser from 'phaser';
import type { Appearance } from '../content';
import type { Mood } from '../content/catalogs';

// Full-body patient for the encounter screen: sitting on the edge of a hospital bed, in a gown and
// grip socks. Placeholder pixel art drawn in code from the same Appearance as the floor sprite.
//
// Visible findings (content/catalog/findings.json) are drawn as small overlays on top of the plain
// body: each finding id has one function below. A case lists the ids visible at each point, so a
// finding can appear, change or go away as the case moves on.
//
// The picture is split into layers so parts can move on their own:
//   room  (wall, window, monitor, bed)      static
//   equip (IV pole, bags, pump, basin)      static
//   lower (lap, legs, feet)                 static
//   upper (torso, arms, neck, head)         rises and falls with breathing (scaled from the hips)
//   hands                                   shakes when "tremor" is visible
// Every layer is a BODY_W x BODY_H canvas with the same origin, so they line up exactly.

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
  if (f.has('jaundice')) {
    skin = blend(skin, '#e2c13a', 0.32);
    eyeWhite = '#ecd56a';
  }
  if (f.has('cyanosis')) {
    skin = blend(skin, '#9aa6c8', 0.12);
    lips = '#6e70a6';
  }
  if (f.has('dry-mucosa')) lips = blend(lips, '#d8b7ae', 0.45);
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
  if (f.has('nasal-cannula')) {
    // oxygen tubing from the patient to the wall outlet behind the bed
    line([[33, 56], [26, 50], [22, 44], [21, 40]], '#cfeee6');
    rect(19, 38, 5, 3, '#4ade80');
  }
}

// ---------------------------------------------------------------- lower body

function paintLower(p: Painter, a: Appearance, f: ReadonlySet<string>): void {
  const { rect, px } = p;
  const t = tones(a, f);
  // leg-edema = both legs swollen; leg-swelling-left = only the patient's left leg (viewer's right), as in a DVT
  const both = f.has('leg-edema');
  const swollen = [both, both || f.has('leg-swelling-left')];
  // lap: gown over the thighs, knees at the front edge of the mattress
  rect(32, 61, 28, 9, GOWN);
  rect(33, 70, 11, 1, GOWN);
  rect(48, 70, 11, 1, GOWN);
  rect(45, 63, 2, 8, GOWN_DARK); // fold between the knees
  rect(32, 69, 28, 1, GOWN_DARK);
  for (let x = 34; x < 59; x += 5) px(x, 65, GOWN_DOT);
  // shins
  const legs = [swollen[0] ? 34 : 36, swollen[1] ? 48 : 49].map((x, i) => ({ x, w: swollen[i] ? 10 : 7, edema: swollen[i] }));
  for (const { x, w, edema } of legs) {
    rect(x, 71, w, 14, t.skin);
    rect(x + w - 2, 71, 2, 14, t.skinShade); // shade on the right
    rect(x, 71, w, 1, t.skinShade); // under the gown hem
    if (edema) {
      rect(x + 2, 74, 1, 9, t.skinLight); // shiny, tight skin
      rect(x + 3, 78, 2, 1, t.skinDark); // pitting dent
      rect(x - 1, 82, w + 2, 3, t.skin); // swollen ankle, spilling over the sock
      rect(x + w - 1, 82, 2, 3, t.skinShade);
    } else {
      rect(x + 1, 82, w - 2, 2, t.skinShade); // ankle
    }
  }
  if (f.has('petechiae')) {
    for (const [x, y] of [[37, 74], [40, 77], [38, 80], [41, 73], [50, 75], [53, 78], [51, 81], [54, 73], [52, 76]]) {
      px(x, y, '#b3262b');
    }
  }
  // grip socks
  for (const { x, w } of legs) {
    const sx = x - 1;
    const sw = w + 2;
    rect(sx, 85, sw, 5, SOCK);
    rect(sx, 85, sw, 1, SOCK_DARK);
    rect(sx, 89, sw, 1, SOCK_DARK);
    px(sx + 2, 87, WHITE);
    px(sx + 5, 87, WHITE);
  }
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

  // long hair hangs behind the shoulders
  if (style === 'long') {
    rect(35, 13, 22, 28, hair);
    rect(36, 40, 20, 2, hairDark);
  }

  // torso in a gown
  const belly = f.has('ascites');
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

  // arms: gown sleeves, then bare forearms reaching down to the mattress
  for (const x of [27, 60]) {
    rect(x, 35, 5, 10, GOWN);
    rect(x, 44, 5, 1, GOWN_DARK);
    rect(x, 45, 5, 13, t.skin);
    rect(x === 27 ? x : x + 4, 45, 1, 13, t.skinShade);
  }
  rect(31, 36, 1, 22, GOWN_DARK); // arm / body edges
  rect(60, 36, 1, 22, GOWN_DARK);
  if (f.has('petechiae')) {
    for (const [x, y] of [[28, 48], [30, 52], [29, 55], [61, 47], [63, 54]]) px(x, y, '#b3262b');
  }
  if (f.has('iv-line') || f.has('iv-bag') || f.has('insulin-drip')) {
    rect(60, 49, 5, 4, '#e9f1f5'); // clear dressing
    rect(61, 50, 3, 2, WHITE);
    px(64, 51, '#7cc4ff'); // hub
  }

  // neck
  rect(42, 28, 8, 7, t.skinShade);
  rect(43, 28, 6, 4, t.skin);
  if (f.has('jvd')) {
    // full jugular vein on the side of the neck
    p.line([[43, 34], [43, 31], [44, 28]], '#7d6aa8');
    px(42, 33, shade(t.skinShade, -0.15));
  }

  // head
  rect(41, 11, 10, 1, t.skin);
  rect(39, 12, 14, 1, t.skin);
  rect(38, 13, 16, 14, t.skin);
  rect(39, 27, 14, 1, t.skin);
  rect(40, 28, 12, 1, t.skin);
  rect(52, 14, 2, 13, t.skinShade); // shade on the far side
  rect(41, 28, 10, 1, t.skinShade);
  rect(37, 18, 1, 4, t.skinShade); // ears
  rect(54, 18, 1, 4, t.skinShade);
  rect(40, 13, 4, 2, t.skinLight); // forehead highlight

  paintFace(p, t, look, hairDark);

  // hair on top
  if (style === 'buzz') {
    rect(40, 10, 12, 2, hair);
    rect(38, 12, 16, 2, hair);
    rect(37, 14, 1, 3, hair);
    rect(54, 14, 1, 3, hair);
  } else {
    rect(40, 8, 12, 2, hair);
    rect(38, 10, 16, 4, hair);
    rect(37, 12, 2, 6, hair);
    rect(53, 12, 2, 6, hair);
    rect(39, 14, 5, 1, hair); // fringe
    rect(48, 14, 5, 1, hair);
    rect(42, 9, 6, 1, hairLight);
    px(38, 13, hairDark);
    if (style === 'bun') {
      rect(42, 3, 8, 5, hair);
      rect(43, 2, 6, 1, hair);
      rect(44, 3, 3, 1, hairLight);
    }
    if (style === 'long') {
      rect(36, 12, 3, 26, hair); // falls over the shoulders, in front
      rect(53, 12, 3, 26, hair);
      rect(36, 36, 3, 2, hairDark);
      rect(53, 36, 3, 2, hairDark);
      rect(36, 16, 1, 18, hairDark);
      rect(55, 16, 1, 18, hairDark);
    }
  }

  if (f.has('nasal-cannula')) {
    const c = '#cfeee6';
    rect(44, 23, 4, 1, c); // prongs under the nose
    p.line([[44, 23], [40, 22], [38, 21]], c); // over the cheeks to the ears
    p.line([[48, 23], [52, 22], [54, 21]], c);
    p.line([[37, 22], [38, 27], [42, 32], [45, 36]], c); // down to the chin slider
    p.line([[55, 22], [53, 27], [49, 32], [46, 36]], c);
    rect(44, 36, 3, 2, '#9fd8c9');
    p.line([[45, 38], [40, 46], [34, 56]], c);
  }
}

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

  // eyes
  if (unwell) {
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
  // nose
  rect(45, 20, 1, 3, t.skinShade);
  rect(45, 23, 2, 1, t.skinDark);

  // mouth
  const lipsDark = shade(t.lips, -0.3);
  if (breathingHard) {
    rect(44, 25, 4, 2, '#4a2222'); // open, breathing hard
    rect(44, 24, 4, 1, t.lips);
    rect(44, 27, 4, 1, t.lips);
  } else if (unwell) {
    rect(44, 25, 4, 1, t.lips);
    px(43, 26, t.lips);
    px(48, 26, t.lips);
  } else {
    rect(44, 25, 4, 1, t.lips);
    px(43, 24, t.lips);
    px(48, 24, t.lips);
  }
  if (f.has('dry-mucosa')) {
    // dry, cracked lips
    px(45, breathingHard ? 24 : 25, lipsDark);
    px(47, breathingHard ? 27 : 25, lipsDark);
    px(46, breathingHard ? 24 : 26, shade(t.lips, 0.25));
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
}

// ---------------------------------------------------------------- hands

function paintHands(p: Painter, a: Appearance, f: ReadonlySet<string>): void {
  const t = tones(a, f);
  for (const x of [26, 60]) {
    p.rect(x, 58, 6, 3, t.skin);
    p.rect(x, 61, 6, 1, t.fingertips);
    p.rect(x === 26 ? x : x + 5, 58, 1, 3, t.skinShade);
  }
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
