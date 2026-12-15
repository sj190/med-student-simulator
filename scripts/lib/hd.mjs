// Drawing helpers for full-resolution (32px) tiles. Use them inside hd((d) => ...) drawings
// (see scripts/lib/pixels.mjs and docs/ART.md). All coordinates are tile pixels, 0..31.
//
// House style:
//   - light comes from the top-left: top and left edges are lit, bottom and right edges are darker
//   - objects get a dark outline in a deep shade of their own colour, never pure black
//   - objects standing on the floor cast a soft shadow down and to the right (softShadow)
//   - surfaces get a little texture (speckle) so large areas don't look flat

import { rand } from './pixels.mjs';

/** Mixes two colours (t = 0 -> a, 1 -> b). */
export function mix(a, b, t) {
  const p = (h) => parseInt(h.slice(1), 16);
  const x = p(a), y = p(b);
  const ch = (s) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}

/** Lighter (amount > 0) or darker (amount < 0); shadows lean slightly blue, highlights slightly warm. */
export function tone(c, amount) {
  if (amount >= 0) return mix(mix(c, '#ffffff', amount), '#fff6e6', amount * 0.25);
  return mix(mix(c, '#000000', -amount), '#24204a', -amount * 0.3);
}

/** A filled box with a 1px outline, a lit top-left edge and a shaded bottom-right edge. */
export function panel(d, x, y, w, h, base, opts = {}) {
  const outline = opts.outline ?? tone(base, -0.5);
  const light = opts.light ?? tone(base, 0.2);
  const dark = opts.dark ?? tone(base, -0.16);
  const bevel = opts.bevel ?? 1;
  d.r(x, y, w, h, base);
  d.r(x + 1, y + 1, w - 2, bevel, light);
  d.r(x + 1, y + 1, bevel, h - 2, light);
  d.r(x + 1, y + h - 1 - bevel, w - 2, bevel, dark);
  d.r(x + w - 1 - bevel, y + 1, bevel, h - 2, dark);
  if (opts.outline !== false) d.box(x, y, w, h, outline);
  if (opts.round) {
    // knock off the corners
    for (const [cx, cy] of [[x, y], [x + w - 1, y], [x, y + h - 1], [x + w - 1, y + h - 1]]) d.p(cx, cy, opts.round, 1);
  }
}

/** Same as panel, but corners are left empty (needs nothing behind them). */
export function roundPanel(d, x, y, w, h, base, opts = {}) {
  panel(d, x, y, w, h, base, opts);
  const outline = opts.outline ?? tone(base, -0.5);
  // redraw the corners: transparent corner pixel + outline diagonal
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w - 1, y, -1, 1], [x, y + h - 1, 1, -1], [x + w - 1, y + h - 1, -1, -1]]) {
    d.erase(cx, cy);
    d.p(cx + dx, cy + dy, outline);
  }
}

/** Soft elliptical shadow on the floor (several rings, darker in the middle). */
export function softShadow(d, cx, cy, rx, ry, strength = 0.2) {
  for (let i = 0; i < 4; i++) {
    const k = 1 - i * 0.22;
    d.ellipse(cx, cy, rx * k, ry * k, '#0b0f1e', strength * 0.32);
  }
}

/** Random pixels of the given colours over an area (seeded: always the same). */
export function speckle(d, x, y, w, h, colors, count, seed, alpha = 1) {
  const rnd = rand(seed);
  for (let i = 0; i < count; i++) {
    const px = x + Math.floor(rnd() * w);
    const py = y + Math.floor(rnd() * h);
    d.p(px, py, colors[Math.floor(rnd() * colors.length)], alpha);
  }
}

/** Vertical gradient from colour a (top) to b (bottom). */
export function vgrad(d, x, y, w, h, a, b, alpha = 1) {
  for (let j = 0; j < h; j++) d.r(x, y + j, w, 1, mix(a, b, h > 1 ? j / (h - 1) : 0), alpha);
}

/** A straight line of pixels. */
export function line(d, x0, y0, x1, y1, c, a = 1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) d.p(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c, a);
}

/** An outlined, shaded ellipse (light from the top-left). */
export function ball(d, cx, cy, rx, ry, base, outline = tone(base, -0.5)) {
  d.ellipse(cx, cy, rx, ry, outline);
  d.ellipse(cx, cy, rx - 1, ry - 1, tone(base, -0.14));
  d.ellipse(cx - 0.6, cy - 0.6, rx - 1.6, ry - 1.6, base);
  d.ellipse(cx - rx * 0.35, cy - ry * 0.35, Math.max(1, rx * 0.35), Math.max(1, ry * 0.3), tone(base, 0.22));
}

/** A painter that only draws inside the rectangle x0..x1, y0..y1 (inclusive), e.g. a picture inside its frame. */
export function clip(d, x0, y0, x1, y1) {
  const c = {
    p(x, y, col, a = 1) {
      if (x >= x0 && x <= x1 && y >= y0 && y <= y1) d.p(x, y, col, a);
    },
    r(x, y, w, h, col, a = 1) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) c.p(x + i, y + j, col, a);
    },
    ellipse(cx, cy, rx, ry, col, a = 1) {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
          const dx = (x + 0.5 - cx) / rx;
          const dy = (y + 0.5 - cy) / ry;
          if (dx * dx + dy * dy <= 1) c.p(x, y, col, a);
        }
    },
  };
  return c;
}
