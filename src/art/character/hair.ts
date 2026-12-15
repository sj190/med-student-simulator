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
// Head geometry (frame.ts HEAD): facing the camera the head is an oval about 14px wide (x 9..22) and
// 15px tall (rows 8..22). The hairline sits around row 12, brows on row 14, eyes on rows 16..17.

const mask = () => new Mask(CHAR_W, CHAR_H);
const MIRROR = (x: number) => CHAR_W - 1 - x;

/** A span and its mirror image (facing-camera views are symmetric around x = 15.5). */
function sym(m: Mask, y: number, x0: number, x1: number, on = true): Mask {
  m.rows(y, [[x0, x1]], on);
  m.rows(y, [[MIRROR(x1), MIRROR(x0)]], on);
  return m;
}
function symRect(m: Mask, x: number, y: number, w: number, h: number): Mask {
  m.rect(x, y, w, h);
  m.rect(CHAR_W - x - w, y, w, h);
  return m;
}

/** The top of the head: an oval slightly bigger than the skull, cut off at `lowest` row. */
function crown(view: View, puff = 0.6, lowest = 12): Mask {
  const h = HEAD[view];
  return mask()
    .ellipse(h.x, h.y - 0.6, h.rx + puff, h.ry + puff)
    .clipRows(0, lowest);
}

/** The whole head shape, slightly enlarged (for hair seen from behind). */
function skull(view: View, puff = 0.6): Mask {
  const h = HEAD[view];
  return mask().ellipse(h.x, h.y - 0.4, h.rx + puff, h.ry + puff);
}

/** Face area that hair must not cover when seen from the side (forehead down, front half). */
function sideFace(fromRow = 12, toCol = 14): Mask {
  return mask().rect(0, fromRow, toCol + 1, CHAR_H - fromRow);
}

/** Back of the head seen from the side, behind the ear (short styles). */
function sideBack(view: View, puff: number): Mask {
  return mask().rect(16, 9, 7, 9).and(skull(view, puff)).minus(mask().rect(16, 14, 3, 5));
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
    else if (v < density && y < 16) c.set(x, y, r.light);
  });
}
/** Braid crossings: a dark stripe every 2 rows, with a lit pixel between. */
function plait(c: Canvas, r: Ramp, x0: number, x1: number, y0: number, y1: number): void {
  for (let y = y0; y <= y1; y++) {
    const k = (y - y0) % 2;
    for (let x = x0 + 1; x < x1; x++) {
      if (k === 0) c.set(x, y, r.dark);
      else if (x === x0 + 1) c.set(x, y, r.light);
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------------------------
type StyleFn = (view: View) => HairShapes;

/** Hair down to the shoulders or below, shared by long / wavy / locs. */
function curtains(view: View, bottom: number, outer = 7, inner = 10): HairShapes {
  if (view === 'down') {
    const front = crown('down', 0.8);
    for (let y = 12; y <= bottom; y++) {
      const taper = y > bottom - 2 ? bottom - 2 - y : 0; // rounded ends
      sym(front, y, outer - taper, inner + (y < 14 ? -1 : 0) + taper);
    }
    const back = mask().rect(10, 13, 12, Math.min(bottom, 27) - 13 + 1).ellipse(16, 14.5, 8, 8);
    return { back, front };
  }
  if (view === 'up') {
    const front = skull('up', 0.8);
    for (let y = 15; y <= bottom; y++) {
      const taper = y > bottom - 2 ? bottom - 2 - y : 0;
      sym(front, y, outer - taper, 15);
    }
    return { front };
  }
  // side: over the back of the head and down behind the shoulder
  const front = skull('side', 0.8).minus(sideFace(12, 14));
  for (let y = 12; y <= bottom; y++) {
    const taper = y > bottom - 2 ? bottom - 2 - y : 0;
    front.rows(y, [[17 - taper, 22 + taper]]);
  }
  return { front };
}

const STYLES: Record<HairStyle, StyleFn> = {
  short(view) {
    if (view === 'down') {
      const front = crown('down', 1);
      // a fringe with a few uneven tips
      front.rows(12, [[9, 22]]).rows(13, [[10, 12]]).rows(13, [[14, 17]]).rows(13, [[20, 21]]);
      symRect(front, 9, 12, 1, 4); // sideburns
      return {
        front,
        texture: (c, r, m) => {
          strands(c, r, m, [12, 17, 20], 8, 12);
          shine(c, r, m, [[11, 9], [12, 9], [13, 8]]);
        },
      };
    }
    if (view === 'up') {
      const front = skull('up', 0.7).clipRows(0, 19);
      return { front, texture: (c, r, m) => strands(c, r, m, [12, 16, 19], 10, 18) };
    }
    const front = crown('side', 0.7).or(sideBack('side', 0.7));
    front.rows(12, [[9, 13]]);
    return { front, texture: (c, r, m) => strands(c, r, m, [13, 18], 8, 13) };
  },

  buzz(view) {
    if (view === 'down') {
      const front = crown('down', 0.2, 11);
      symRect(front, 9, 12, 1, 2);
      return { front, soft: true };
    }
    if (view === 'up') return { front: skull('up', 0.2).clipRows(0, 18), soft: true };
    return { front: crown('side', 0.2, 11).or(mask().rect(18, 11, 5, 7).and(skull('side', 0.2))), soft: true };
  },

  long(view) {
    const s = curtains(view, 30);
    s.texture = (c, r, m) => {
      if (view === 'down') {
        for (let y = 8; y <= 11; y++) c.set(15, y, r.dark); // centre part
        strands(c, r, m, [8, 23], 14, 29);
        shine(c, r, m, [[12, 9], [13, 9], [14, 8], [18, 9], [19, 9]]);
      } else if (view === 'up') strands(c, r, m, [11, 14, 17, 20], 10, 29);
      else strands(c, r, m, [19, 21], 12, 29);
    };
    return s;
  },

  wavy(view) {
    const s = curtains(view, 27);
    // wavy edges: nudge the outer edge in and out every few rows
    const f = s.front;
    const wave = (y: number) => Math.round(Math.sin(y / 1.5));
    if (f) {
      for (let y = 15; y <= 27; y++) {
        if (view !== 'side') {
          if (wave(y) > 0) sym(f, y, 6, 6);
          else if (wave(y) < 0) sym(f, y, 7, 7, false);
        } else if (wave(y) > 0) f.put(23, y);
      }
    }
    s.texture = (c, r, m) => {
      for (let y = 14; y <= 27; y++) {
        const off = wave(y);
        for (const x of view === 'side' ? [19, 21] : [8, 23, 12, 19]) if (m.has(x + off, y)) c.set(x + off, y, r.dark);
      }
      if (view === 'down') shine(c, r, m, [[12, 9], [13, 9], [18, 9]]);
    };
    return s;
  },

  bob(view) {
    if (view === 'down') {
      const front = crown('down', 0.9);
      front.rows(12, [[10, 21], [10, 21]]); // blunt fringe
      for (let y = 12; y <= 21; y++) sym(front, y, 8, y < 14 ? 9 : 10);
      sym(front, 22, 9, 10);
      const back = mask().rect(9, 13, 14, 8);
      return {
        back,
        front,
        texture: (c, r, m) => {
          for (let x = 11; x <= 20; x += 2) c.set(x, 13, r.dark);
          strands(c, r, m, [9, 22], 14, 20);
          shine(c, r, m, [[12, 9], [13, 9], [14, 9], [14, 8]]);
        },
      };
    }
    if (view === 'up') {
      const front = skull('up', 0.9);
      for (let y = 15; y <= 22; y++) front.rows(y, [[8, 23]]);
      return { front, texture: (c, r, m) => strands(c, r, m, [10, 13, 16, 19, 22], 11, 21) };
    }
    const front = skull('side', 0.9).minus(sideFace(14, 14));
    front.rows(12, [[9, 15], [9, 14]]);
    for (let y = 14; y <= 22; y++) front.rows(y, [[16, 23]]);
    return { front, texture: (c, r, m) => strands(c, r, m, [18, 20], 13, 21) };
  },

  pixie(view) {
    if (view === 'down') {
      const front = crown('down', 0.5);
      // fringe swept across the forehead
      front.rows(12, [[10, 21], [10, 17]]);
      symRect(front, 9, 12, 1, 3);
      return {
        front,
        texture: (c, r, m) => {
          for (const [x, y] of [[19, 12], [16, 13], [13, 13]] as const) c.set(x, y, r.dark);
          shine(c, r, m, [[14, 9], [15, 9], [15, 8]]);
        },
      };
    }
    if (view === 'up') return { front: skull('up', 0.5).clipRows(0, 18), texture: (c, r, m) => strands(c, r, m, [13, 16, 18], 9, 17) };
    const front = crown('side', 0.5).or(sideBack('side', 0.5));
    front.rows(12, [[9, 14], [9, 12]]);
    return { front };
  },

  'side-part'(view) {
    if (view === 'down') {
      const front = crown('down', 0.8);
      front.rows(12, [[12, 22], [16, 22]]); // swoop to the right
      symRect(front, 9, 12, 1, 4);
      return {
        front,
        texture: (c, r, m) => {
          for (let y = 8; y <= 11; y++) c.set(12, y, r.dark); // the part
          strands(c, r, m, [17, 20], 8, 12);
          shine(c, r, m, [[14, 9], [15, 9], [15, 8], [10, 10]]);
        },
      };
    }
    if (view === 'up') return { front: skull('up', 0.8).clipRows(0, 19), texture: (c, r, m) => strands(c, r, m, [12, 16, 19], 9, 18) };
    const front = crown('side', 0.8).or(sideBack('side', 0.8));
    front.rows(12, [[9, 13], [9, 10]]);
    return { front, texture: (c, r, m) => strands(c, r, m, [14, 18], 8, 13) };
  },

  bun(view) {
    if (view === 'down') {
      const front = crown('down', 0.3);
      symRect(front, 9, 12, 1, 3);
      front.ellipse(16, 6.5, 3.4, 2.8);
      return {
        front,
        texture: (c, r) => {
          c.set(14, 6, r.dark);
          c.set(15, 5, r.dark);
          c.set(17, 7, r.dark);
          c.set(14, 5, r.hi);
          for (let x = 12; x <= 20; x += 3) c.set(x, 10, r.dark); // pulled-back lines
        },
      };
    }
    if (view === 'up') {
      const front = skull('up', 0.3).clipRows(0, 19).ellipse(16, 8, 3.7, 3);
      return { front, texture: (c, r) => [14, 16, 18].forEach((x) => c.set(x, 8, r.dark)) };
    }
    const front = crown('side', 0.3).or(sideBack('side', 0.3));
    front.ellipse(21.5, 8.5, 3, 2.7);
    return { front, texture: (c, r) => c.set(21, 8, r.dark) };
  },

  ponytail(view) {
    if (view === 'down') {
      const front = crown('down', 0.4);
      symRect(front, 9, 12, 1, 3);
      const back = mask().line(22.5, 16, 23, 22, 2); // tail peeking out behind the head
      return { back, front, texture: (c, r, m) => strands(c, r, m, [13, 15, 18], 8, 11) };
    }
    if (view === 'up') {
      const front = skull('up', 0.4).clipRows(0, 19);
      front.rows(12, [[14, 17]]).line(15.5, 13, 15.5, 26, 4).ellipse(16, 25.5, 2, 2.7);
      return {
        front,
        texture: (c, r, m) => {
          c.rect(14, 12, 4, 1, shade(r.base, -0.45)); // hair tie
          strands(c, r, m, [15, 17], 14, 27);
        },
      };
    }
    const front = crown('side', 0.4).or(sideBack('side', 0.4));
    front.line(22, 11, 24, 23, 3).ellipse(24.5, 22.5, 1.7, 2.7);
    return {
      front,
      texture: (c, r, m) => {
        c.rect(21, 11, 2, 2, shade(r.base, -0.45));
        strands(c, r, m, [24], 14, 24);
      },
    };
  },

  curly(view) {
    const h = HEAD[view];
    const front = mask();
    // a ring of curls around the top and sides of the head
    for (let a = 0; a <= 360; a += 22) {
      const rad = (a * Math.PI) / 180;
      const x = h.x + Math.cos(rad) * (h.rx + 0.4);
      const y = h.y - 1.4 + Math.sin(rad) * (h.ry + 0.4);
      const keep = view === 'up' ? y < h.y + 6 : view === 'down' ? y < h.y + 3.5 : y < h.y + 5 && (x > h.x - 2 || y < h.y - 3);
      if (keep) front.ellipse(x, y, 2.3, 2.3);
    }
    front.or(crown(view, 0.7, view === 'up' ? 19 : 12));
    if (view === 'down') {
      front.minus(mask().rect(11, 13, 10, 14)); // keep the face clear
      symRect(front, 8, 12, 2, 6);
    }
    if (view === 'side') front.minus(mask().rect(0, 13, 15, 20)).minus(mask().rect(16, 14, 3, 4));
    return { front, texture: (c, r, m) => coils(c, r, m, 17, 0.32) };
  },

  afro(view) {
    const h = HEAD[view];
    const big = mask().ellipse(h.x + (view === 'side' ? 1.3 : 0), h.y - 2.7, h.rx + 3.7, h.ry + 2.3);
    if (view === 'up') return { front: big, texture: (c, r, m) => coils(c, r, m, 23, 0.3) };
    if (view === 'down') {
      const face = mask().ellipse(16, 17.3, 5.7, 6).rect(10, 17, 12, 7);
      return { back: big.clone(), front: big.minus(face), texture: (c, r, m) => coils(c, r, m, 29, 0.3) };
    }
    const face = mask().rect(0, 12, 15, 20).ellipse(13.5, 17.3, 4, 5.3).rect(16, 14, 3, 4);
    return { back: big.clone(), front: big.minus(face), texture: (c, r, m) => coils(c, r, m, 31, 0.3) };
  },

  braids(view) {
    if (view === 'down') {
      const front = crown('down', 0.5);
      symRect(front, 9, 12, 1, 3);
      symRect(front, 6, 15, 4, 16); // two plaits in front of the shoulders
      return {
        front,
        texture: (c, r, m) => {
          for (let y = 8; y <= 11; y++) c.set(15, y, r.dark);
          plait(c, r, 6, 9, 16, 29);
          plait(c, r, 22, 25, 16, 29);
          for (const x of [7, 23]) c.rect(x, 30, 2, 1, shade(r.base, -0.5)); // ties
          strands(c, r, m, [13, 18], 8, 11);
        },
      };
    }
    if (view === 'up') {
      const front = skull('up', 0.5).clipRows(0, 19);
      symRect(front, 9, 17, 4, 14);
      return {
        front,
        texture: (c, r) => {
          for (let y = 8; y <= 18; y++) c.set(15, y, r.dark);
          plait(c, r, 9, 12, 18, 30);
          plait(c, r, 19, 22, 18, 30);
        },
      };
    }
    const front = crown('side', 0.5).or(sideBack('side', 0.5));
    front.rect(18, 16, 4, 14);
    return { front, texture: (c, r) => plait(c, r, 18, 21, 17, 29) };
  },

  locs(view) {
    const s = curtains(view, 28, 6, 10);
    s.texture = (c, r, m) => {
      // separate the locs with dark gaps every 3 columns
      m.each((x, y) => {
        if (y < 13) return;
        if (x % 3 === 0 && m.has(x, y - 1)) c.set(x, y, r.dark);
        else if (x % 3 === 1 && y % 3 === 0) c.set(x, y, r.light);
      });
      if (view === 'down') for (let y = 8; y <= 11; y++) c.set(15, y, r.dark);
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
  /** fill flat (a thin band has no room for an outline) */
  flat?: boolean;
}

function headwearShapes(style: Appearance['headwear']['style'], view: View): HeadwearShapes | undefined {
  const h = HEAD[view];
  switch (style) {
    case 'hijab': {
      if (view === 'down') {
        const shape = mask().ellipse(h.x, h.y - 0.4, h.rx + 1.8, h.ry + 1.6);
        for (let y = 19; y <= 30; y++) {
          const x0 = 7 - Math.min(1, Math.floor((y - 19) / 4));
          shape.rows(y, [[x0, MIRROR(x0)]]);
        }
        shape.minus(mask().ellipse(16, 17, 5.5, 5.9));
        return {
          shape,
          hidesHair: 'all',
          texture: (c, r, m) => {
            for (let y = 23; y <= 29; y++) {
              const d = Math.floor((y - 23) / 3);
              for (const x of [9 + d, MIRROR(9 + d)]) if (m.has(x, y)) c.set(x, y, r.dark);
            }
            for (let x = 11; x <= 20; x++) if (m.has(x, 9) && m.has(x, 8)) c.set(x, 9, r.light);
          },
        };
      }
      if (view === 'up') {
        const shape = mask().ellipse(h.x, h.y - 0.4, h.rx + 1.8, h.ry + 1.6);
        for (let y = 19; y <= 31; y++) {
          const x0 = Math.max(6, 9 - (y - 19));
          shape.rows(y, [[x0, MIRROR(x0)]]);
        }
        return { shape, hidesHair: 'all', texture: (c, r) => { for (let y = 20; y <= 30; y++) c.set(15, y, r.dark); } };
      }
      const shape = mask().ellipse(h.x + 1, h.y - 0.4, h.rx + 1.8, h.ry + 1.6);
      for (let y = 19; y <= 31; y++) shape.rows(y, [[11, Math.min(24, 21 + (y - 19))]]);
      shape.minus(mask().ellipse(11.7, 17, 4.1, 5.6).rect(6, 13, 4, 8));
      return {
        shape,
        hidesHair: 'all',
        texture: (c, r, m) => {
          for (let y = 22; y <= 30; y++) {
            const x = 18 + Math.floor((y - 22) / 3);
            if (m.has(x, y)) c.set(x, y, r.dark);
          }
        },
      };
    }
    case 'turban': {
      const shape = mask().ellipse(h.x + (view === 'side' ? 1 : 0), h.y - 3.7, h.rx + 1.3, h.ry - 0.7).clipRows(0, 12);
      if (view === 'down') shape.rows(12, [[9, 22], [9, 22]]);
      if (view === 'side') shape.minus(mask().rect(0, 12, 10, 2));
      return {
        shape,
        hidesHair: 'all',
        texture: (c, r, m) => {
          // diagonal wraps
          for (let i = 0; i < 4; i++)
            for (let k = 0; k < 10; k++) {
              const x = (view === 'side' ? 11 : 10) + i * 3 + k;
              const y = 12 - k;
              if (m.has(x, y) && m.has(x + 1, y) && m.has(x - 1, y)) c.set(x, y, r.dark);
            }
          if (view === 'down') for (let y = 6; y <= 12; y++) c.set(15 + (y % 2), y, r.light);
        },
      };
    }
    case 'scrub-cap': {
      const shape = mask().ellipse(h.x + (view === 'side' ? 0.5 : 0), h.y - 1.7, h.rx + 0.8, h.ry - 0.3).clipRows(0, 11);
      if (view === 'up') shape.rect(13, 11, 6, 1).line(14, 12, 13, 15, 2).line(17, 12, 18, 15, 2); // ties at the back
      if (view === 'side') shape.rect(20, 10, 3, 2).line(22, 11, 23, 14, 2);
      return {
        shape,
        hidesHair: 'top',
        texture: (c, r, m) => {
          m.each((x, y) => {
            if ((x * 7 + y * 3) % 11 === 0 && m.has(x - 1, y) && m.has(x + 1, y) && m.has(x, y + 1)) c.set(x, y, r.hi);
          });
          for (let x = 0; x < CHAR_W; x++) if (m.has(x, 11) && m.has(x, 10)) c.set(x, 11, r.dark); // hem
        },
      };
    }
    case 'headband': {
      // a band across the hairline, wide enough to sit on top of big hair
      const band = mask().ellipse(h.x, h.y - 0.7, h.rx + 1.5, h.ry + 1.3).clipRows(10, 11);
      if (view === 'side') band.clipCols(9, 22);
      return {
        shape: band,
        hidesHair: 'none',
        flat: true,
        texture: (c, r, m) =>
          m.each((x, y) => {
            if (y === 10) c.set(x, y, r.light);
            else c.set(x, y, r.dark);
          }),
      };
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
  fillPart(c, back, r, { shadow: 2 });
}

/** Hair over the face and body. */
export function drawHairFront(c: Canvas, a: Appearance, view: View): void {
  const cover = headwearShapes(a.headwear.style, view);
  if (cover?.hidesHair === 'all') return;
  const s = STYLES[a.hair.style](view);
  if (!s.front) return;
  const front = s.front.clone();
  if (cover?.hidesHair === 'top') front.minus(mask().rect(0, 0, CHAR_W, 13)).minus(cover.shape);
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
  if (!cover.flat) fillPart(c, cover.shape, r, { shadow: 2 });
  cover.texture?.(c, r, cover.shape);
}

/** Hair colour for eyebrows. */
export function browColor(a: Appearance): string {
  if (a.hair.style === 'bald' || a.hair.style === 'buzz') return blend(shade(a.skin, -0.45), a.hair.color, 0.5);
  return shade(a.hair.color, -0.15);
}
