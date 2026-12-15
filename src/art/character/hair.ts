import type { Appearance, HairStyle } from '../../content';
import { blend, Canvas, fillPart, Mask, ramp, seeded, shade, type Ramp } from './paint';
import { CHAR_H, CHAR_W, HEAD, type View } from './frame';

// Hair and head coverings.
//
// Every hair style is two shapes:
//   back  - drawn BEHIND the head and body (long hair behind the neck, the far side of an afro)
//   front - drawn OVER the face and body (fringe, side curtains, braids hanging in front)
// `texture` then adds strands, curls or braid crossings on top.
// Shapes are given for three views: 'down' (facing the camera), 'up' (back of the head), and 'side'
// (facing left; right-facing frames are mirrored copies).
//
// Head geometry (frame.ts HEAD): facing the camera the head is an oval centred on (23.5, 22.5), about
// 20px wide (x 14..33) and 21px tall (rows 12..32). The hairline sits around row 17, eyes at rows 24..26.

const mask = () => new Mask(CHAR_W, CHAR_H);

/** A span and its mirror image (facing-camera views are symmetric around x = 23.5). */
function sym(m: Mask, y: number, x0: number, x1: number): Mask {
  m.rows(y, [[x0, x1]]);
  m.rows(y, [[CHAR_W - 1 - x1, CHAR_W - 1 - x0]]);
  return m;
}
function symRect(m: Mask, x: number, y: number, w: number, h: number): Mask {
  m.rect(x, y, w, h);
  m.rect(CHAR_W - x - w, y, w, h);
  return m;
}

/** The top of the head: an oval slightly bigger than the skull, cut off at `lowest` row. */
function crown(view: View, puff = 0.6, lowest = 18): Mask {
  const h = HEAD[view];
  return mask()
    .ellipse(h.x, h.y - 0.8, h.rx + puff, h.ry + puff)
    .clipRows(0, lowest);
}

/** The whole head shape, slightly enlarged (for hair seen from behind). */
function skull(view: View, puff = 0.6): Mask {
  const h = HEAD[view];
  return mask().ellipse(h.x, h.y - 0.5, h.rx + puff, h.ry + puff);
}

/** Face area that hair must not cover when seen from the side (forehead down, front half). */
function sideFace(fromRow = 17, toCol = 22): Mask {
  return mask().rect(0, fromRow, toCol + 1, CHAR_H - fromRow);
}

export interface HairShapes {
  back?: Mask;
  front?: Mask;
  /** extra detail on top of the filled shapes */
  texture?: (c: Canvas, r: Ramp, front: Mask) => void;
  /** outline style for the front shape */
  soft?: boolean;
}

// ---------------------------------------------------------------------------------------------
// Texture helpers
// ---------------------------------------------------------------------------------------------
/** A few darker strand lines running down the hair. */
function strands(c: Canvas, r: Ramp, m: Mask, xs: number[], y0: number, y1: number): void {
  for (const x of xs) for (let y = y0; y <= y1; y++) if (m.has(x, y) && m.has(x, y - 1) && m.has(x, y + 1)) c.set(x, y, r.dark);
}
/** A short bright streak where light catches the hair (top-left). */
function shine(c: Canvas, r: Ramp, m: Mask, pts: [number, number][]): void {
  for (const [x, y] of pts) if (m.has(x, y) && m.has(x - 1, y) && m.has(x + 1, y)) c.set(x, y, r.hi);
}
/** Light and dark speckles for curly / coily hair. */
function coils(c: Canvas, r: Ramp, m: Mask, seed: number, density = 0.22): void {
  const rnd = seeded(seed);
  m.each((x, y) => {
    if (!m.has(x - 1, y) || !m.has(x + 1, y) || !m.has(x, y - 1) || !m.has(x, y + 1)) return;
    const v = rnd();
    if (v < density * 0.5) c.set(x, y, r.dark);
    else if (v < density && y < 24) c.set(x, y, r.light);
  });
}
/** Braid crossings: little diagonal stripes every 3 rows. */
function plait(c: Canvas, r: Ramp, x0: number, x1: number, y0: number, y1: number): void {
  for (let y = y0; y <= y1; y++) {
    const k = (y - y0) % 3;
    for (let x = x0 + 1; x < x1; x++) {
      if (k === 0) c.set(x, y, r.dark);
      else if (k === 1 && x === x0 + 1) c.set(x, y, r.light);
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------------------------
type StyleFn = (view: View) => HairShapes;

/** Hair down to the shoulders or below, shared by long / wavy / locs. */
function curtains(view: View, bottom: number, outer = 12, inner = 17): HairShapes {
  if (view === 'down') {
    const front = crown('down', 0.8);
    for (let y = 17; y <= bottom; y++) {
      const taper = y > bottom - 3 ? bottom - 3 - y : 0; // rounded ends
      sym(front, y, outer - taper, inner + (y < 22 ? -1 : 0) + taper);
    }
    const back = mask().rect(15, 20, 18, Math.min(bottom, 40) - 20 + 1).ellipse(23.5, 22, 12, 12);
    return { back, front };
  }
  if (view === 'up') {
    const front = skull('up', 0.8);
    for (let y = 22; y <= bottom; y++) {
      const taper = y > bottom - 3 ? bottom - 3 - y : 0;
      sym(front, y, outer - taper, 23);
    }
    return { front };
  }
  // side: over the back of the head and down behind the shoulder
  const front = skull('side', 0.8).minus(sideFace(17, 22));
  for (let y = 18; y <= bottom; y++) {
    const taper = y > bottom - 3 ? bottom - 3 - y : 0;
    front.rows(y, [[25 - taper, 33 + taper]]);
  }
  return { front };
}

const STYLES: Record<HairStyle, StyleFn> = {
  short(view) {
    if (view === 'down') {
      const front = crown('down', 1);
      // a fringe with a few uneven tips, swept slightly to one side
      front.rows(17, [[14, 33]]).rows(18, [[15, 18]]).rows(18, [[20, 25]]).rows(18, [[28, 32]]);
      front.rows(19, [[16, 17]]).rows(19, [[21, 23]]).rows(19, [[30, 31]]);
      symRect(front, 13, 17, 2, 6); // temples
      return {
        front,
        texture: (c, r, m) => {
          strands(c, r, m, [19, 26, 30], 13, 18);
          shine(c, r, m, [[17, 14], [18, 14], [19, 13]]);
        },
      };
    }
    if (view === 'up') {
      const front = skull('up', 0.7).clipRows(0, 29);
      return { front, texture: (c, r, m) => strands(c, r, m, [18, 23, 28], 15, 27) };
    }
    const front = crown('side', 0.7).or(mask().rect(24, 14, 10, 13).and(skull('side', 0.7))).minus(mask().rect(24, 21, 3, 7));
    front.rows(17, [[14, 19]]);
    return { front, texture: (c, r, m) => strands(c, r, m, [20, 27], 13, 20) };
  },

  buzz(view) {
    if (view === 'down') {
      const front = crown('down', 0.2, 16);
      symRect(front, 14, 17, 1, 3);
      return { front, soft: true };
    }
    if (view === 'up') return { front: skull('up', 0.2).clipRows(0, 27), soft: true };
    return { front: crown('side', 0.2, 16).or(mask().rect(27, 16, 7, 10).and(skull('side', 0.2))), soft: true };
  },

  long(view) {
    const s = curtains(view, 44);
    s.texture = (c, r, m) => {
      if (view === 'down') {
        for (let y = 12; y <= 16; y++) c.set(23, y, r.dark); // centre part
        strands(c, r, m, [14, 16, 31, 33], 20, 42);
        shine(c, r, m, [[17, 14], [18, 14], [19, 13], [28, 14], [29, 14]]);
      } else if (view === 'up') strands(c, r, m, [16, 20, 23, 27, 31], 16, 42);
      else strands(c, r, m, [27, 30], 18, 42);
    };
    return s;
  },

  wavy(view) {
    const s = curtains(view, 40);
    // wavy edges: nudge the outer edge in and out every few rows
    const f = s.front;
    if (f) {
      for (let y = 22; y <= 40; y++) {
        const wave = Math.round(Math.sin(y / 2.2));
        if (view !== 'side') {
          if (wave > 0) sym(f, y, 11, 11);
          else if (wave < 0) sym(f, y, 12, 12).put(12, y, false).put(35, y, false);
        } else if (wave > 0) f.put(34, y);
      }
    }
    s.texture = (c, r, m) => {
      for (let y = 18; y <= 40; y++) {
        const off = Math.round(Math.sin(y / 2.2));
        for (const x of view === 'side' ? [28, 31] : [14, 16, 31, 33, 19, 28]) if (m.has(x + off, y) && y > 19) c.set(x + off, y, r.dark);
      }
      if (view === 'down') shine(c, r, m, [[17, 14], [18, 14], [28, 14]]);
    };
    return s;
  },

  bob(view) {
    if (view === 'down') {
      const front = crown('down', 0.9);
      for (let y = 17; y <= 19; y++) front.rows(y, [[15, 32]]); // blunt fringe
      for (let y = 17; y <= 31; y++) sym(front, y, 12, y < 20 ? 15 : 16);
      sym(front, 32, 13, 16);
      const back = mask().rect(14, 20, 20, 12);
      return {
        back,
        front,
        texture: (c, r, m) => {
          for (let x = 16; x <= 31; x += 3) c.set(x, 19, r.dark);
          strands(c, r, m, [14, 33], 21, 30);
          shine(c, r, m, [[17, 14], [18, 14], [19, 14], [20, 13]]);
        },
      };
    }
    if (view === 'up') {
      const front = skull('up', 0.9);
      for (let y = 22; y <= 32; y++) front.rows(y, [[12, 35]]);
      return { front, texture: (c, r, m) => strands(c, r, m, [16, 20, 24, 28, 32], 18, 31) };
    }
    const front = skull('side', 0.9).minus(sideFace(20, 21));
    front.rows(18, [[14, 22]]).rows(19, [[14, 21]]);
    for (let y = 20; y <= 32; y++) front.rows(y, [[24, 34]]);
    return { front, texture: (c, r, m) => strands(c, r, m, [27, 30], 20, 31) };
  },

  pixie(view) {
    if (view === 'down') {
      const front = crown('down', 0.5);
      // fringe swept across the forehead from the right
      front.rows(17, [[15, 31]]).rows(18, [[15, 27]]).rows(19, [[15, 23]]).rows(20, [[15, 19]]);
      symRect(front, 14, 17, 1, 5);
      return {
        front,
        texture: (c, r, m) => {
          for (const [x, y] of [[26, 17], [24, 18], [22, 18], [20, 19], [18, 19]] as const) c.set(x, y, r.dark);
          shine(c, r, m, [[20, 14], [21, 14], [22, 13]]);
        },
      };
    }
    if (view === 'up') return { front: skull('up', 0.5).clipRows(0, 27), texture: (c, r, m) => strands(c, r, m, [19, 23, 27], 14, 26) };
    const front = crown('side', 0.5).or(mask().rect(25, 15, 9, 10).and(skull('side', 0.5))).minus(mask().rect(24, 21, 3, 6));
    front.rows(17, [[14, 21]]).rows(18, [[14, 18]]);
    return { front };
  },

  'side-part'(view) {
    if (view === 'down') {
      const front = crown('down', 0.8);
      front.rows(17, [[18, 33]]).rows(18, [[22, 33]]).rows(19, [[27, 33]]); // swoop to the right
      symRect(front, 13, 17, 2, 6);
      return {
        front,
        texture: (c, r, m) => {
          for (let y = 12; y <= 16; y++) c.set(19, y, r.dark); // the part
          strands(c, r, m, [25, 29], 13, 18);
          shine(c, r, m, [[21, 14], [22, 14], [23, 13], [16, 15]]);
        },
      };
    }
    if (view === 'up') return { front: skull('up', 0.8).clipRows(0, 28), texture: (c, r, m) => strands(c, r, m, [19, 24, 28], 14, 27) };
    const front = crown('side', 0.8).or(mask().rect(24, 14, 10, 13).and(skull('side', 0.8))).minus(mask().rect(24, 21, 3, 7));
    front.rows(17, [[14, 20]]).rows(18, [[14, 16]]);
    return { front, texture: (c, r, m) => strands(c, r, m, [21, 27], 12, 20) };
  },

  bun(view) {
    if (view === 'down') {
      const front = crown('down', 0.3, 17);
      symRect(front, 14, 17, 1, 4);
      front.ellipse(23.5, 10, 5, 4);
      return {
        front,
        texture: (c, r) => {
          c.set(21, 9, r.dark);
          c.set(22, 8, r.dark);
          c.set(25, 11, r.dark);
          c.set(21, 10, r.hi);
          for (let x = 19; x <= 28; x++) if (x % 3 === 0) c.set(x, 15, r.dark); // pulled-back lines
        },
      };
    }
    if (view === 'up') {
      const front = skull('up', 0.3).clipRows(0, 28).ellipse(23.5, 12, 5.5, 4.5);
      return { front, texture: (c, r) => [21, 24, 27].forEach((x) => c.set(x, 12, r.dark)) };
    }
    const front = crown('side', 0.3, 17).or(mask().rect(25, 15, 9, 11).and(skull('side', 0.3))).minus(mask().rect(24, 21, 3, 6));
    front.ellipse(32, 13, 4.5, 4);
    return { front, texture: (c, r) => c.set(32, 12, r.dark) };
  },

  ponytail(view) {
    if (view === 'down') {
      const front = crown('down', 0.4, 17);
      symRect(front, 14, 17, 1, 4);
      const back = mask().line(33.5, 24, 34.5, 33, 3); // tail peeking out behind the head
      return { back, front, texture: (c, r, m) => strands(c, r, m, [20, 23, 27], 13, 16) };
    }
    if (view === 'up') {
      const front = skull('up', 0.4).clipRows(0, 28);
      const tail = mask().rows(18, [[21, 26]]).line(23.5, 19, 23.5, 40, 6).ellipse(23.5, 38, 3, 4);
      front.or(tail);
      return {
        front,
        texture: (c, r, m) => {
          c.rect(21, 18, 6, 2, shade(r.base, -0.45)); // hair tie
          strands(c, r, m, [22, 25], 21, 40);
        },
      };
    }
    const front = crown('side', 0.4, 17).or(mask().rect(25, 15, 9, 11).and(skull('side', 0.4))).minus(mask().rect(24, 21, 3, 6));
    front.line(33, 17, 37, 36, 5).ellipse(36.5, 34, 2.5, 4);
    return {
      front,
      texture: (c, r, m) => {
        c.rect(32, 16, 3, 3, shade(r.base, -0.45));
        strands(c, r, m, [35], 20, 36);
      },
    };
  },

  curly(view) {
    const h = HEAD[view];
    const front = mask();
    // a ring of curls around the top and sides of the head
    for (let a = 0; a <= 360; a += 22) {
      const rad = (a * Math.PI) / 180;
      const x = h.x + Math.cos(rad) * (h.rx + 0.5);
      const y = h.y - 2 + Math.sin(rad) * (h.ry + 0.5);
      const keep = view === 'up' ? y < h.y + 9 : view === 'down' ? y < h.y + 5 : y < h.y + 7 && (x > h.x - 3 || y < h.y - 4);
      if (keep) front.ellipse(x, y, 3.3, 3.3);
    }
    front.or(crown(view, 1, view === 'up' ? 29 : 17));
    if (view === 'down') {
      front.minus(mask().rect(16, 19, 16, 20)); // keep the face clear
      symRect(front, 12, 18, 3, 9);
    }
    if (view === 'side') front.minus(mask().rect(0, 19, 22, 30)).minus(mask().rect(24, 21, 3, 6));
    return { front, texture: (c, r, m) => coils(c, r, m, 17, 0.32) };
  },

  afro(view) {
    const h = HEAD[view];
    const big = mask().ellipse(h.x + (view === 'side' ? 2 : 0), h.y - 4, h.rx + 5.5, h.ry + 3.5);
    if (view === 'up') return { front: big, texture: (c, r, m) => coils(c, r, m, 23, 0.3) };
    if (view === 'down') {
      const face = mask().ellipse(23.5, 26, 8.6, 9).rect(15, 26, 18, 10);
      return { back: big.clone(), front: big.minus(face), texture: (c, r, m) => coils(c, r, m, 29, 0.3) };
    }
    const face = mask().rect(0, 17, 22, 30).ellipse(20, 26, 6, 8).rect(24, 21, 3, 6);
    return { back: big.clone(), front: big.minus(face), texture: (c, r, m) => coils(c, r, m, 31, 0.3) };
  },

  braids(view) {
    if (view === 'down') {
      const front = crown('down', 0.5);
      symRect(front, 14, 17, 1, 4);
      symRect(front, 12, 22, 5, 24); // two plaits in front of the shoulders
      return {
        front,
        texture: (c, r, m) => {
          for (let y = 12; y <= 16; y++) c.set(23, y, r.dark);
          plait(c, r, 12, 16, 23, 44);
          plait(c, r, 31, 35, 23, 44);
          for (const x of [12, 31]) c.rect(x + 1, 44, 3, 1, shade(r.base, -0.5)); // ties
          strands(c, r, m, [19, 28], 13, 16);
        },
      };
    }
    if (view === 'up') {
      const front = skull('up', 0.5).clipRows(0, 28);
      symRect(front, 14, 26, 5, 20);
      return {
        front,
        texture: (c, r) => {
          for (let y = 12; y <= 27; y++) c.set(23, y, r.dark);
          plait(c, r, 14, 18, 27, 45);
          plait(c, r, 29, 33, 27, 45);
        },
      };
    }
    const front = crown('side', 0.5).or(mask().rect(25, 15, 9, 11).and(skull('side', 0.5))).minus(mask().rect(24, 21, 3, 6));
    front.rect(27, 24, 5, 21);
    return { front, texture: (c, r) => plait(c, r, 27, 31, 25, 44) };
  },

  locs(view) {
    const s = curtains(view, 42, 11, 18);
    s.texture = (c, r, m) => {
      // separate the locs with dark gaps every 3 columns
      m.each((x, y) => {
        if (y < 19) return;
        if (x % 3 === 0 && m.has(x, y - 1)) c.set(x, y, r.dark);
        else if (x % 3 === 1 && y % 4 === 0) c.set(x, y, r.light);
      });
      if (view === 'down') for (let y = 12; y <= 16; y++) c.set(23, y, r.dark);
    };
    return s;
  },

  bald() {
    return {};
  },
};

// ---------------------------------------------------------------------------------------------
// Head coverings
// ---------------------------------------------------------------------------------------------
export interface HeadwearShapes {
  shape: Mask;
  /** also hide the back hair (hijab, turban) */
  hidesHair: 'all' | 'top' | 'none';
  texture?: (c: Canvas, r: Ramp, m: Mask) => void;
}

function headwearShapes(style: Appearance['headwear']['style'], view: View): HeadwearShapes | undefined {
  const h = HEAD[view];
  switch (style) {
    case 'hijab': {
      if (view === 'down') {
        const shape = mask().ellipse(h.x, h.y - 0.5, h.rx + 2.6, h.ry + 2.4);
        for (let y = 28; y <= 44; y++) {
          const w = Math.min(13 + Math.floor((y - 28) / 2), 14);
          shape.rows(y, [[Math.round(23.5 - w), Math.round(23.5 + w - 1)]]);
        }
        shape.minus(mask().ellipse(23.5, 25, 8.2, 8.8));
        return {
          shape,
          hidesHair: 'all',
          texture: (c, r, m) => {
            for (let y = 34; y <= 43; y++) {
              for (const x of [15 + Math.floor((y - 34) / 3), 32 - Math.floor((y - 34) / 3)]) if (m.has(x, y)) c.set(x, y, r.dark);
            }
            for (let x = 17; x <= 30; x++) if (m.has(x, 15)) c.set(x, 15, r.light);
          },
        };
      }
      if (view === 'up') {
        const shape = mask().ellipse(h.x, h.y - 0.5, h.rx + 2.6, h.ry + 2.4);
        for (let y = 28; y <= 46; y++) shape.rows(y, [[Math.max(10, 13 - (y - 28)), Math.min(37, 34 + (y - 28))]]);
        return { shape, hidesHair: 'all', texture: (c, r) => { for (let y = 30; y <= 45; y++) c.set(23, y, r.dark); } };
      }
      const shape = mask().ellipse(h.x + 1.5, h.y - 0.5, h.rx + 2.6, h.ry + 2.4);
      for (let y = 28; y <= 46; y++) shape.rows(y, [[17, Math.min(36, 31 + (y - 28))]]);
      shape.minus(mask().ellipse(17.5, 25, 6.2, 8.4).rect(10, 20, 6, 12));
      return { shape, hidesHair: 'all', texture: (c, r, m) => { for (let y = 32; y <= 45; y++) if (m.has(27, y)) c.set(27 + Math.floor((y - 32) / 4), y, r.dark); } };
    }
    case 'turban': {
      const shape = mask().ellipse(h.x + (view === 'side' ? 1.5 : 0), h.y - 5.5, h.rx + 2, h.ry - 1).clipRows(0, 19);
      if (view === 'down') shape.rows(18, [[14, 33]]).rows(19, [[14, 33]]);
      if (view === 'side') shape.minus(mask().rect(0, 18, 15, 3));
      return {
        shape,
        hidesHair: 'all',
        texture: (c, r, m) => {
          // diagonal wraps
          for (let i = 0; i < 4; i++)
            for (let k = 0; k < 14; k++) {
              const x = (view === 'side' ? 17 : 15) + i * 5 + k;
              const y = 18 - k;
              if (m.has(x, y) && m.has(x + 1, y) && m.has(x - 1, y)) c.set(x, y, r.dark);
            }
          if (view === 'down') for (let y = 9; y <= 18; y++) c.set(23 + ((y % 2) as number), y, r.light);
        },
      };
    }
    case 'scrub-cap': {
      const shape = mask().ellipse(h.x + (view === 'side' ? 0.8 : 0), h.y - 2.5, h.rx + 1.2, h.ry - 0.5).clipRows(0, 17);
      if (view === 'up') shape.rect(20, 17, 8, 2).line(21, 18, 19, 23, 2).line(26, 18, 28, 23, 2); // ties at the back
      if (view === 'side') shape.rect(30, 15, 4, 3).line(33, 16, 35, 21, 2);
      return {
        shape,
        hidesHair: 'top',
        texture: (c, r, m) => {
          m.each((x, y) => {
            if ((x * 7 + y * 3) % 11 === 0 && m.has(x - 1, y) && m.has(x + 1, y) && m.has(x, y + 1)) c.set(x, y, r.hi);
          });
          for (let x = 0; x < CHAR_W; x++) if (m.has(x, 16) && m.has(x, 15)) c.set(x, 16, r.dark); // hem
        },
      };
    }
    case 'headband': {
      // a band across the hairline, wide enough to sit on top of big hair
      const band = mask().ellipse(h.x, h.y - 1, h.rx + 2.2, h.ry + 2).clipRows(14, 16);
      if (view === 'side') band.clipCols(14, 33);
      return { shape: band, hidesHair: 'none', texture: (c, r, m) => m.each((x, y) => { if (y === 14 && m.has(x, 15)) c.set(x, y, r.light); }) };
    }
    default:
      return undefined;
  }
}

// ---------------------------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------------------------
export function hairRamp(color: string): Ramp {
  return ramp(color);
}

/** Hair behind the head and body. */
export function drawHairBack(c: Canvas, a: Appearance, view: View): void {
  const cover = headwearShapes(a.headwear.style, view);
  if (cover?.hidesHair === 'all') return;
  const s = STYLES[a.hair.style](view);
  if (!s.back) return;
  const back = s.back.clone();
  if (cover?.hidesHair === 'top') back.minus(cover.shape);
  const r = hairRamp(shade(a.hair.color, -0.12));
  fillPart(c, back, r, { shadow: 3 });
}

/** Hair over the face and body. */
export function drawHairFront(c: Canvas, a: Appearance, view: View): void {
  const cover = headwearShapes(a.headwear.style, view);
  if (cover?.hidesHair === 'all') return;
  const s = STYLES[a.hair.style](view);
  if (!s.front) return;
  const front = s.front.clone();
  if (cover?.hidesHair === 'top') front.minus(mask().rect(0, 0, CHAR_W, 19)).minus(cover.shape);
  if (front.empty) return;
  const r = hairRamp(a.hair.color);
  fillPart(c, front, r, { outline: s.soft ? 'soft' : true });
  s.texture?.(c, r, front);
  if (a.hair.style === 'buzz') front.each((x, y) => c.set(x, y, a.skin, 0.28)); // scalp shows through
}

/** Hijab, turban, scrub cap or headband. */
export function drawHeadwear(c: Canvas, a: Appearance, view: View): void {
  const cover = headwearShapes(a.headwear.style, view);
  if (!cover) return;
  const r = ramp(a.headwear.color);
  fillPart(c, cover.shape, r, { shadow: 3 });
  cover.texture?.(c, r, cover.shape);
}

/** Hair colour for eyebrows. */
export function browColor(a: Appearance): string {
  if (a.hair.style === 'bald' || a.hair.style === 'buzz') return blend(shade(a.skin, -0.45), a.hair.color, 0.5);
  return shade(a.hair.color, -0.15);
}
