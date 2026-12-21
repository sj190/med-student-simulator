import type { Appearance } from '../../content';
import type { Mood, Setting } from '../../content/catalogs';

// Shared pieces for the case-screen patient picture: sizes, painters, palette, skin tones and the
// geometry several body regions agree on (where the forearms and the IV are).
//
// Painters and coordinates: the picture is BODY_W x BODY_H (184 x 204) texture pixels. The first
// drawings were made on a half-size 92 x 102 grid; they still draw through a LEGACY painter (scale 2),
// which turns every old pixel into a 2 x 2 block, so their numbers stay exactly as they were. New,
// finer drawings use a NATIVE painter (scale 1) with full-size coordinates. Every drawing function is
// handed the painter it draws with, so one file at a time can move from legacy to native.

/** Width of the patient picture, in texture pixels. */
export const BODY_W = 184;
/** Height of the patient picture, in texture pixels. */
export const BODY_H = 204;
/** Row the upper body pivots on when it breathes (the hips), in texture pixels. */
export const HIP_Y = 126;
/** How many texture pixels one legacy (old 92 x 102 grid) pixel covers, each way. */
export const LEGACY_SCALE = 2;
/** Picture width on the legacy grid (92). */
export const LEGACY_W = BODY_W / LEGACY_SCALE;
/** Picture height on the legacy grid (102). */
export const LEGACY_H = BODY_H / LEGACY_SCALE;

/** What the patient shows right now: the visible findings (content/catalog/findings.json) and mood. */
export interface BodyLook {
  findings: ReadonlySet<string>;
  mood: Mood;
  /** Where the patient is (room.ts draws it). Default: a ward room. */
  setting?: Setting;
}

/** Outside the hospital rooms the patient wears their own clothes instead of a gown and grip socks. */
export function ownClothes(setting: Setting | undefined): boolean {
  return setting === 'street' || setting === 'campus' || setting === 'lobby';
}

export type Rect = (x: number, y: number, w: number, h: number, color: string) => void;

export interface Painter {
  rect: Rect;
  px: (x: number, y: number, color: string) => void;
  /** 1-pixel line through a list of points */
  line: (points: [number, number][], color: string) => void;
}

/** The two painters for one layer: `legacy` (old half-size grid, scale 2) and `native` (full size, scale 1). */
export interface Pens {
  legacy: Painter;
  native: Painter;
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

/**
 * A painter on a canvas where each of its pixels is `scale` x `scale` texture pixels
 * (scale 2 = legacy painter, scale 1 = native painter). Lines are stepped in the painter's own pixels.
 * `recolor` swaps colours as they are drawn (the gown for the patient's own clothes).
 */
export function painter(ctx: CanvasRenderingContext2D, scale: number, recolor?: Record<string, string>): Painter {
  const rect: Rect = (x, y, w, h, color) => {
    ctx.fillStyle = recolor?.[color] ?? color;
    ctx.fillRect(x * scale, y * scale, w * scale, h * scale);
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

/** Both painters for one canvas. */
export function pens(ctx: CanvasRenderingContext2D, recolor?: Record<string, string>): Pens {
  return { legacy: painter(ctx, LEGACY_SCALE, recolor), native: painter(ctx, 1, recolor) };
}

/**
 * A painter that draws every pixel of `p` moved by `move` (used to bow or tilt the head).
 * The move works in `p`'s own coordinates (legacy pixels for a legacy painter).
 */
export function movedPainter(p: Painter, move: (x: number, y: number) => [number, number]): Painter {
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
export function dots(p: Painter, points: number[][], color: string): void {
  for (const [x, y] of points) p.px(x, y, color);
}

// ---------------------------------------------------------------- palette

export const OUT = '#1c2230';
export const WHITE = '#f4f6f8';
export const GOWN = '#9cc9c1';
export const GOWN_DARK = '#7fb0a8';
export const GOWN_DOT = '#b9dcd6';
export const SOCK = '#e9c46a';
export const SOCK_DARK = '#c9a54e';
export const TUBE = '#f2fbff';
export const TUBE_SHADE = '#a9cbd6';
export const O2_TUBE = '#cfeee6';
export const TAPE = '#efe6d0';
export const GAUZE_SHADE = '#d3dae0';
export const WIRE = '#4a5560';
export const BLOODY_TUBE = '#e6b8b8';
export const URINE_TUBE = '#efe3b0';

/** Swaps the gown for clothes of one colour (a shirt, or trousers) and the grip socks for shoes. */
export function clothesColors(cloth: string, shoes: string): Record<string, string> {
  return {
    [GOWN]: cloth,
    [GOWN_DARK]: shade(cloth, -0.22),
    [GOWN_DOT]: cloth, // plain cloth: no dots
    [blend(GOWN, GOWN_DARK, 0.55)]: shade(cloth, -0.12), // shaded side of a swollen belly
    [SOCK]: shoes,
    [SOCK_DARK]: shade(shoes, -0.25),
  };
}

// ---------------------------------------------------------------- skin tones

/** Skin, lip and eye colours after colour-changing findings. */
export interface Tones {
  skin: string;
  skinShade: string;
  skinDark: string;
  skinLight: string;
  lips: string;
  eyeWhite: string;
  fingertips: string;
}

/** Colour-changing findings live here: pallor, skin-bronzing, jaundice, cyanosis, dry-mucosa, red-cracked-lips, conjunctival-injection. */
export function tones(a: Appearance, f: ReadonlySet<string>): Tones {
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
  if (f.has('red-cracked-lips')) lips = '#cc2f35'; // bright red (cracks are drawn with the mouth, findings/face.ts)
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

// ---------------------------------------------------------------- shared geometry (legacy pixels)

/** True when that arm hangs limp (x = where the arm is drawn, legacy pixels; the patient's left arm is on the viewer's right). */
export function limpArm(f: ReadonlySet<string>, x: number): boolean {
  return x > 45 ? f.has('arm-weakness-left') : f.has('arm-weakness-right');
}

/** Where the IV enters the left forearm (viewer's right), in legacy pixels. */
export const IV_SITE: [number, number] = [63, 51];

/** The bare skin of each forearm as it shows (legacy pixels): x of its 4-pixel strip, inner (body-side) and outer edge. */
export const FOREARMS = [
  { x: 27, inner: 30, outer: 27 }, // patient's right
  { x: 61, inner: 61, outer: 64 }, // patient's left
];

/** One shin as drawn by body-lower.ts (legacy pixels): left edge, width, and whether it is swollen. */
export interface Leg {
  x: number;
  w: number;
  edema: boolean;
}

/** Hair colours for the head and its findings. */
export interface HairTones {
  hair: string;
  hairDark: string;
  hairLight: string;
}

// ---------------------------------------------------------------- shared finding shapes

/** erythema migrans: an oval red ring with a paler inner band and a dusky centre, w x h pixels at (x, y). */
export function paintBullseye({ rect, px }: Painter, t: Tones, x: number, y: number, w: number, h: number): void {
  const red = blend(t.skin, '#c8423e', 0.6);
  rect(x + 1, y, w - 2, 1, red);
  rect(x + 1, y + h - 1, w - 2, 1, red);
  rect(x, y + 1, 1, h - 2, red);
  rect(x + w - 1, y + 1, 1, h - 2, red);
  rect(x + 1, y + 1, w - 2, h - 2, blend(t.skin, '#f3d9d4', 0.35)); // paler inner band
  px(x + Math.floor(w / 2) - 1 + (w % 2), y + Math.floor(h / 2), blend(t.skin, '#8a3a4a', 0.6)); // dusky centre
  if (h > 5) px(x + Math.floor(w / 2) - 1 + (w % 2), y + Math.floor(h / 2) - 1, blend(t.skin, '#a8465a', 0.5));
}

/** One hive (urticaria): a raised red welt with a pale centre. */
export function paintWelt({ rect, px }: Painter, t: Tones, x: number, y: number): void {
  rect(x, y, 3, 3, blend(t.skin, '#d9534f', 0.45));
  px(x + 1, y + 1, blend(t.skin, '#ffffff', 0.4));
}
