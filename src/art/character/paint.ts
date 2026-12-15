// Drawing toolkit for the 2x character art (no Phaser here, so the same code can draw anywhere).
//
// Each body part has two steps:
//   1. Build its SHAPE as a Mask (rectangles, ellipses, rows of spans).
//   2. Fill the shape with fillPart(). This shades it automatically: a dark outline at the edge, a lit
//      band on the top-left and a shadow band on the bottom-right, because light comes from the top-left
//      as it does on the map tiles.
// Then small details (eyes, buttons, strands) are drawn as single pixels on top.

export type Hex = string;

/** Mixes two colours (t = 0 -> a, 1 -> b). */
export function blend(a: Hex, b: Hex, t: number): Hex {
  const p = (h: string) => parseInt(h.replace('#', ''), 16);
  const x = p(a);
  const y = p(b);
  const ch = (s: number) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}

/** Mixes a colour toward black (amount < 0) or white (amount > 0). */
export function shade(hex: Hex, amount: number): Hex {
  return blend(hex, amount < 0 ? '#000000' : '#ffffff', Math.abs(amount));
}

/** How bright a colour is, 0..1. */
export function lightness(hex: Hex): number {
  const n = parseInt(hex.replace('#', ''), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

/** The five tones a part is painted with. Shadows lean cool and highlights lean warm. */
export interface Ramp {
  hi: Hex;
  light: Hex;
  base: Hex;
  dark: Hex;
  outline: Hex;
}

export function ramp(base: Hex): Ramp {
  const dim = lightness(base) < 0.2; // very dark colours need lifted highlights to show any shape
  return {
    hi: blend(shade(base, dim ? 0.38 : 0.32), '#fff4dc', 0.15),
    light: blend(shade(base, dim ? 0.2 : 0.14), '#fff4dc', 0.1),
    base,
    dark: blend(shade(base, -0.24), '#2a2350', 0.12),
    outline: blend(shade(base, dim ? -0.45 : -0.55), '#1a1430', 0.3),
  };
}

// ---------------------------------------------------------------------------------------------
// Pixel canvas
// ---------------------------------------------------------------------------------------------
export class Canvas {
  readonly data: Uint8ClampedArray;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }

  inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  /** Paints one pixel (alpha < 1 blends with what is already there). */
  set(x: number, y: number, hex: Hex, alpha = 1): void {
    x = Math.round(x);
    y = Math.round(y);
    if (!this.inside(x, y) || alpha <= 0) return;
    const n = parseInt(hex.slice(1), 16);
    const i = (y * this.w + x) * 4;
    const d = this.data;
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    if (alpha >= 1 || d[i + 3] === 0) {
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
      d[i + 3] = alpha >= 1 ? 255 : Math.round(alpha * 255);
      return;
    }
    d[i] = d[i] * (1 - alpha) + r * alpha;
    d[i + 1] = d[i + 1] * (1 - alpha) + g * alpha;
    d[i + 2] = d[i + 2] * (1 - alpha) + b * alpha;
    d[i + 3] = Math.max(d[i + 3], Math.round(alpha * 255));
  }

  /** Paints only where something is already drawn (for shading on top of a part). */
  tint(x: number, y: number, hex: Hex, alpha: number): void {
    if (this.filled(x, y)) this.set(x, y, hex, alpha);
  }

  filled(x: number, y: number): boolean {
    return this.inside(x, y) && this.data[(y * this.w + x) * 4 + 3] > 0;
  }

  rect(x: number, y: number, w: number, h: number, hex: Hex, alpha = 1): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, hex, alpha);
  }

  clear(x: number, y: number): void {
    if (!this.inside(x, y)) return;
    this.data.fill(0, (y * this.w + x) * 4, (y * this.w + x) * 4 + 4);
  }

  /** Copies another canvas on top of this one, optionally mirrored left-right. */
  draw(src: Canvas, ox: number, oy: number, mirror = false): void {
    for (let y = 0; y < src.h; y++)
      for (let x = 0; x < src.w; x++) {
        const i = (y * src.w + x) * 4;
        if (src.data[i + 3] === 0) continue;
        const tx = ox + (mirror ? src.w - 1 - x : x);
        const ty = oy + y;
        if (!this.inside(tx, ty)) continue;
        const j = (ty * this.w + tx) * 4;
        const a = src.data[i + 3] / 255;
        for (let k = 0; k < 3; k++) this.data[j + k] = this.data[j + k] * (1 - a) + src.data[i + k] * a;
        this.data[j + 3] = Math.max(this.data[j + 3], src.data[i + 3]);
      }
  }
}

// ---------------------------------------------------------------------------------------------
// Shapes
// ---------------------------------------------------------------------------------------------
export class Mask {
  readonly bits: Uint8Array;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.bits = new Uint8Array(w * h);
  }

  has(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h && this.bits[y * this.w + x] === 1;
  }

  put(x: number, y: number, on = true): this {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.bits[y * this.w + x] = on ? 1 : 0;
    return this;
  }

  rect(x: number, y: number, w: number, h: number, on = true): this {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(x + i, y + j, on);
    return this;
  }

  /** Filled ellipse; centre and radii can be fractional (x.5 centres sit between two pixels). */
  ellipse(cx: number, cy: number, rx: number, ry: number, on = true): this {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.put(x, y, on);
      }
    return this;
  }

  /** One span [x0, x1] (inclusive) per row, starting at row y. */
  rows(y: number, spans: [number, number][], on = true): this {
    spans.forEach(([x0, x1], j) => {
      for (let x = x0; x <= x1; x++) this.put(x, y + j, on);
    });
    return this;
  }

  /** A line of pixels from (x0, y0) to (x1, y1), `width` pixels wide. */
  line(x0: number, y0: number, x1: number, y1: number, width = 1, on = true): this {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = y0 + ((y1 - y0) * i) / n;
      this.rect(Math.round(x - (width - 1) / 2), Math.round(y - (width - 1) / 2), width, width, on);
    }
    return this;
  }

  /** Keeps only the part inside `other`. */
  and(other: Mask): this {
    for (let i = 0; i < this.bits.length; i++) this.bits[i] &= other.bits[i];
    return this;
  }

  /** Adds `other`. */
  or(other: Mask): this {
    for (let i = 0; i < this.bits.length; i++) this.bits[i] |= other.bits[i];
    return this;
  }

  /** Removes `other`. */
  minus(other: Mask): this {
    for (let i = 0; i < this.bits.length; i++) if (other.bits[i]) this.bits[i] = 0;
    return this;
  }

  /** Keeps rows y0..y1 (inclusive) only. */
  clipRows(y0: number, y1: number): this {
    for (let y = 0; y < this.h; y++) if (y < y0 || y > y1) this.bits.fill(0, y * this.w, (y + 1) * this.w);
    return this;
  }

  /** Keeps columns x0..x1 (inclusive) only. */
  clipCols(x0: number, x1: number): this {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (x < x0 || x > x1) this.bits[y * this.w + x] = 0;
    return this;
  }

  /** Moves the whole shape. */
  shift(dx: number, dy: number): Mask {
    const m = new Mask(this.w, this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.has(x, y)) m.put(x + dx, y + dy);
    return m;
  }

  clone(): Mask {
    const m = new Mask(this.w, this.h);
    m.bits.set(this.bits);
    return m;
  }

  get empty(): boolean {
    return !this.bits.some((b) => b === 1);
  }

  each(fn: (x: number, y: number) => void): void {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.bits[y * this.w + x]) fn(x, y);
  }
}

export interface FillOptions {
  /** Draw the dark edge (default true). 'soft' uses the dark tone instead of the outline tone. */
  outline?: boolean | 'soft';
  /** Leave out the edge on these sides (where the part meets another part of the same colour). */
  open?: { top?: boolean; bottom?: boolean; left?: boolean; right?: boolean };
  /** Add the lit and shadow bands (default true). */
  shading?: boolean;
  /** Width of the shadow band on the bottom-right (default 1). */
  shadow?: number;
}

/** Paints a shape with automatic outline and light-from-top-left shading. */
export function fillPart(c: Canvas, m: Mask, r: Ramp, opts: FillOptions = {}): void {
  const outline = opts.outline ?? true;
  const shading = opts.shading ?? true;
  const sw = opts.shadow ?? 1;
  const open = opts.open ?? {};
  const out = (x: number, y: number) => !m.has(x, y);
  m.each((x, y) => {
    const up = out(x, y - 1) && !open.top;
    const down = out(x, y + 1) && !open.bottom;
    const left = out(x - 1, y) && !open.left;
    const right = out(x + 1, y) && !open.right;
    if (outline && (up || down || left || right)) {
      c.set(x, y, outline === 'soft' ? r.dark : r.outline);
      return;
    }
    if (!shading) {
      c.set(x, y, r.base);
      return;
    }
    let darkBand = false;
    for (let k = 1; k <= sw + 1; k++) if (out(x + k, y) || out(x, y + k)) darkBand = true;
    const lightBand = out(x - 2, y) || out(x, y - 2);
    if (darkBand && !lightBand) c.set(x, y, r.dark);
    else if (lightBand && !darkBand) c.set(x, y, r.light);
    else c.set(x, y, r.base);
  });
}

/** Small deterministic random numbers, so a look always draws the same way. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
