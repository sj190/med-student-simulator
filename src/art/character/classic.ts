import type { Appearance } from '../../content';
import type { Step } from './figure';
import { CHAR_H, CHAR_W, type View } from './frame';
import { Canvas, shade } from './paint';

// The game's ORIGINAL character style: small, flat-coloured figures with a big head and dot eyes, drawn
// on a 16 x 20 grid. Every grid pixel is painted as a 2 x 2 block, so the figures stand at the right size
// on the 32 px map tiles. Used when content/settings.json has "characterStyle": "classic".
//
// The first version of the game had 4 hair styles, a shirt, trousers, shoes and a white coat. The options
// added later (more hair styles, head coverings, glasses, facial hair, freckles, outfits, stethoscope,
// badge) are drawn here in the same simple style.
//
// Grid (facing the camera): head x 4-11, y 2-9; chin line y 10; body y 10-15; legs y 16-19.
// 'side' frames face left; right-facing frames are mirrored by index.ts.

const G = 2; // screen pixels per grid pixel
const OX = (CHAR_W - 16 * G) / 2;
const OY = CHAR_H - 1 - 20 * G; // feet touch row 46, like the detailed style

const OUTLINE = '#1c2230';
const EYES = '#1c2230';
const COAT_WHITE = '#f4f6f8';
const COAT_SHADE = '#cfd6de';
const FRAME = '#56606e';
const STETH = '#3b4250';
const STETH_METAL = '#c3cad1';

type Rect = (x: number, y: number, w: number, h: number, color: string, alpha?: number) => void;

function grid(c: Canvas, ox: number, oy: number): Rect {
  return (x, y, w, h, color, alpha = 1) => c.rect(ox + x * G, oy + y * G, w * G, h * G, color, alpha);
}

const LONG = ['long', 'wavy', 'braids', 'locs'];
/** Head coverings that hide the hair. */
const COVERS = ['hijab', 'turban', 'scrub-cap'];

/** One animation frame (32 x 48) in the original style. */
export function drawClassicFrame(a: Appearance, view: View, step: Step): Canvas {
  const c = new Canvas(CHAR_W, CHAR_H);
  const rect = grid(c, OX, OY);
  body(rect, a, view, step);
  clothes(rect, a, view, step);
  coat(rect, a, view);
  accessories(rect, a, view);
  if (!COVERS.includes(a.headwear.style)) hair(rect, a, view);
  face(rect, a, view);
  headwear(rect, a, view);
  return c;
}

function body(rect: Rect, a: Appearance, view: View, step: Step): void {
  rect(4, 2, 8, 8, a.skin); // head
  rect(4, 10, 8, 1, OUTLINE); // chin shadow line
  if (view === 'side') {
    const swing = step === 1 ? -1 : step === 2 ? 1 : 0;
    rect(7 + swing, 15, 2, 1, a.skin);
  } else {
    rect(3, 15 - (step === 1 ? 1 : 0), 1, 1, a.skin);
    rect(12, 15 - (step === 2 ? 1 : 0), 1, 1, a.skin);
  }
}

function clothes(rect: Rect, a: Appearance, view: View, step: Step): void {
  const o = a.outfit;
  const top = a.shirt;
  // scrubs and dresses are one colour; a skirt and a dress show bare legs below the hem
  const bottom = o === 'scrubs' || o === 'dress' ? a.shirt : a.pants;
  const skirted = o === 'dress' || o === 'skirt';
  const legs = skirted ? a.skin : bottom;
  const dark = shade(top, -0.25);
  const light = shade(top, 0.25);
  if (view === 'side') {
    rect(5, 10, 6, 6, top);
    if (step === 0) {
      rect(6, 16, 4, 3, legs);
      rect(6, 19, 4, 1, a.shoes);
    } else {
      const front = step === 1 ? 4 : 8;
      const back = step === 1 ? 8 : 4;
      rect(back, 16, 3, 2, legs);
      rect(back, 18, 3, 1, a.shoes);
      rect(front, 16, 3, 3, legs);
      rect(front, 19, 3, 1, a.shoes);
    }
    if (skirted) rect(5, 15, 6, o === 'dress' ? 3 : 2, bottom);
    rect(7, 11, 2, 4, top); // arm
    if (o === 'sweater') rect(7, 14, 2, 1, dark);
    return;
  }
  rect(4, 10, 8, 6, top);
  rect(3, 10, 1, 5, top); // sleeves
  rect(12, 10, 1, 5, top);
  const lLift = step === 1 ? 1 : 0;
  const rLift = step === 2 ? 1 : 0;
  rect(5, 16, 3, 3 - lLift, legs);
  rect(5, 19 - lLift, 3, 1, a.shoes);
  rect(8, 16, 3, 3 - rLift, legs);
  rect(8, 19 - rLift, 3, 1, a.shoes);
  if (skirted) rect(4, 15, 8, o === 'dress' ? 3 : 2, bottom); // skirt over the knees
  if (view === 'up') return;
  // the details on the front of each outfit
  if (o === 'scrubs') rect(7, 10, 2, 1, shade(a.skin, -0.1)); // V-neck
  if (o === 'shirt-tie') {
    rect(6, 10, 4, 1, light); // collar
    rect(7, 11, 2, 3, a.pants === a.shirt ? dark : a.pants); // tie
  }
  if (o === 'polo') {
    rect(6, 10, 1, 1, light);
    rect(9, 10, 1, 1, light);
    rect(7, 11, 2, 1, dark); // buttons
  }
  if (o === 'blouse' || o === 'dress') rect(6, 10, 4, 1, light); // round neckline
  if (o === 'sweater') {
    rect(4, 15, 8, 1, dark); // ribbed hem and cuffs
    rect(3, 14, 1, 1, dark);
    rect(12, 14, 1, 1, dark);
  }
}

function coat(rect: Rect, a: Appearance, view: View): void {
  if (a.coat === 'none') return;
  const len = a.coat === 'long' ? 7 : 5; // long coat reaches the knees
  if (view === 'side') {
    rect(5, 10, 6, len, COAT_WHITE);
    rect(5, 10, 1, len, COAT_SHADE);
    rect(7, 11, 2, 4, COAT_WHITE); // sleeve
  } else if (view === 'down') {
    rect(3, 10, 3, len, COAT_WHITE);
    rect(10, 10, 3, len, COAT_WHITE);
    rect(6, 10, 4, 1, COAT_WHITE); // collar
    rect(5, 11, 1, len - 1, COAT_SHADE);
    rect(10, 11, 1, len - 1, COAT_SHADE);
    rect(11, 12, 1, 1, '#4a7fb0'); // pen in pocket
  } else {
    rect(3, 10, 10, len, COAT_WHITE);
    rect(8, 12, 1, len - 2, COAT_SHADE);
  }
}

function accessories(rect: Rect, a: Appearance, view: View): void {
  if (a.stethoscope) {
    if (view === 'up') rect(5, 10, 6, 1, STETH); // round the back of the neck
    else if (view === 'side') rect(4, 10, 1, 3, STETH);
    else {
      rect(5, 10, 1, 2, STETH);
      rect(10, 10, 1, 2, STETH);
      rect(6, 12, 1, 1, STETH);
      rect(6, 13, 1, 1, STETH_METAL); // chest piece
    }
  }
  if (a.badge && view === 'down') {
    rect(9, 12, 1, 2, '#eef3f7');
    rect(9, 12, 1, 1, '#4a7fb0');
  }
}

function hair(rect: Rect, a: Appearance, view: View): void {
  const c = a.hair.color;
  const dark = shade(c, -0.3);
  const s = a.hair.style;
  if (s === 'bald') {
    if (view !== 'up') rect(view === 'side' ? 6 : 5, 3, 1, 1, '#ffffff', 0.35); // shine
    return;
  }
  if (s === 'afro') {
    if (view === 'up') {
      rect(2, 0, 12, 9, c);
      rect(1, 1, 14, 7, c);
    } else if (view === 'side') {
      rect(3, 0, 11, 4, c);
      rect(2, 1, 13, 2, c);
      rect(7, 4, 7, 5, c);
    } else {
      rect(2, 0, 12, 3, c);
      rect(1, 1, 14, 3, c);
      rect(1, 4, 3, 4, c);
      rect(12, 4, 3, 4, c);
    }
    rect(view === 'side' ? 10 : 5, 1, 1, 1, dark);
    rect(view === 'side' ? 6 : 10, 2, 1, 1, dark);
    return;
  }
  // every other style covers the top of the head
  const top = s === 'buzz' ? 1 : 2;
  if (s === 'curly') {
    rect(3, 1, 10, 3, c);
    rect(2, 2, 1, 3, c);
    rect(13, 2, 1, 3, c);
    rect(5, 1, 1, 1, dark);
    rect(9, 2, 1, 1, dark);
  } else {
    rect(4, 2, 8, top, c);
    rect(3, 3, 1, 2, c);
    rect(12, 3, 1, 2, c);
  }
  if (s === 'buzz') return;

  if (view === 'up') {
    rect(4, 2, 8, 7, c); // back of the head
    if (s === 'curly') rect(3, 2, 10, 7, c);
    if (s === 'bob') rect(3, 3, 10, 6, c);
    if (LONG.includes(s)) rect(3, 4, 10, s === 'wavy' ? 7 : 8, c);
    if (s === 'braids' || s === 'locs') for (const x of [4, 6, 8, 10]) rect(x, 5, 1, 7, dark);
    if (s === 'bun') rect(6, 0, 4, 3, c);
    if (s === 'ponytail') {
      rect(7, 8, 2, 4, c);
      rect(7, 8, 2, 1, dark); // hair tie
    }
    return;
  }
  if (view === 'side') {
    // hair at the back of the head (right side of a left-facing frame)
    rect(8, 2, 4, 5, c);
    if (s === 'curly') rect(8, 2, 5, 6, c);
    if (s === 'bob') rect(8, 2, 5, 7, c);
    if (LONG.includes(s)) rect(9, 4, 4, s === 'wavy' ? 7 : 8, c);
    if (s === 'braids' || s === 'locs') for (const y of [6, 8, 10]) rect(9, y, 4, 1, dark);
    if (s === 'bun') rect(11, 1, 3, 3, c);
    if (s === 'ponytail') {
      rect(12, 3, 2, 6, c);
      rect(12, 3, 2, 1, dark);
    }
    if (s === 'pixie' || s === 'side-part') rect(4, 4, 2, 1, c); // fringe over the brow
    return;
  }
  // facing down: fringe and sides
  rect(4, 4, 1, 3, c);
  rect(11, 4, 1, 3, c);
  if (s === 'curly') {
    rect(3, 4, 1, 4, c);
    rect(12, 4, 1, 4, c);
  }
  if (s === 'bob') {
    rect(4, 4, 8, 1, c); // straight fringe
    rect(3, 4, 1, 5, c);
    rect(12, 4, 1, 5, c);
  }
  if (s === 'pixie') rect(5, 4, 3, 1, c); // fringe swept to one side
  if (s === 'side-part') {
    rect(5, 4, 4, 1, c);
    rect(6, 2, 1, 1, dark); // the parting
  }
  if (LONG.includes(s)) {
    const len = s === 'wavy' ? 6 : 8;
    rect(3, 4, 1, len, c);
    rect(12, 4, 1, len, c);
    if (s === 'wavy') {
      rect(2, 9, 1, 1, c);
      rect(13, 9, 1, 1, c);
    }
    if (s === 'locs') {
      rect(2, 5, 1, 7, c);
      rect(13, 5, 1, 7, c);
    }
    if (s === 'braids' || s === 'locs') {
      for (const y of [6, 8, 10]) {
        rect(3, y, 1, 1, dark);
        rect(12, y, 1, 1, dark);
      }
    }
  }
  if (s === 'bun') rect(6, 0, 4, 2, c);
  if (s === 'ponytail') rect(12, 5, 1, 4, c); // the tail shows past one ear
}

function face(rect: Rect, a: Appearance, view: View): void {
  if (view === 'up') return;
  const fh = a.facialHair;
  const beard = a.hair.style === 'bald' ? '#5a4a3c' : a.hair.color;
  const iris = shade(a.eyes, -0.35); // the lower half of each dot eye shows the eye colour
  if (view === 'side') {
    rect(5, 6, 1, 2, EYES);
    rect(5, 7, 1, 1, iris);
    if (a.freckles) rect(6, 8, 1, 1, shade(a.skin, -0.2));
    if (fh === 'stubble') rect(4, 8, 4, 2, beard, 0.35);
    if (fh === 'mustache') rect(4, 9, 2, 1, beard);
    if (fh === 'goatee') rect(4, 8, 2, 2, beard);
    if (fh === 'beard') {
      rect(4, 8, 5, 2, beard);
      rect(7, 6, 2, 2, beard);
    }
    if (a.glasses !== 'none') {
      rect(4, 5, 2, 1, FRAME);
      rect(6, 6, 3, 1, FRAME); // arm to the ear
    }
    return;
  }
  rect(6, 6, 1, 2, EYES);
  rect(9, 6, 1, 2, EYES);
  rect(6, 7, 1, 1, iris);
  rect(9, 7, 1, 1, iris);
  if (a.freckles) {
    rect(5, 8, 1, 1, shade(a.skin, -0.2));
    rect(10, 8, 1, 1, shade(a.skin, -0.2));
  }
  if (fh === 'stubble') rect(4, 8, 8, 2, beard, 0.35);
  if (fh === 'mustache') rect(6, 9, 4, 1, beard);
  if (fh === 'goatee') rect(7, 8, 2, 2, beard);
  if (fh === 'beard') {
    rect(4, 7, 1, 3, beard);
    rect(11, 7, 1, 3, beard);
    rect(5, 8, 6, 2, beard);
  }
  // glasses: thin frames round the dot eyes (square: a straight top bar; round: rims and a low bridge)
  if (a.glasses === 'square') {
    rect(5, 5, 6, 1, FRAME);
    rect(5, 6, 1, 1, FRAME);
    rect(10, 6, 1, 1, FRAME);
  } else if (a.glasses === 'round') {
    rect(6, 5, 1, 1, FRAME);
    rect(9, 5, 1, 1, FRAME);
    rect(5, 6, 1, 2, FRAME);
    rect(10, 6, 1, 2, FRAME);
    rect(7, 6, 2, 1, FRAME);
  }
}

function headwear(rect: Rect, a: Appearance, view: View): void {
  const { style, color: c } = a.headwear;
  if (style === 'none') return;
  const dark = shade(c, -0.25);
  if (style === 'headband') {
    rect(view === 'side' ? 5 : 4, 3, view === 'side' ? 7 : 8, 1, c);
    return;
  }
  if (style === 'scrub-cap') {
    if (view === 'up') rect(4, 1, 8, 6, c);
    else rect(4, 1, 8, 3, c);
    if (view !== 'up') rect(4, 3, 8, 1, dark); // the band
    if (view === 'side') rect(9, 4, 3, 2, c);
    return;
  }
  if (style === 'turban') {
    rect(3, 0, 10, 4, c);
    if (view === 'up') rect(4, 4, 8, 3, c);
    if (view === 'side') rect(8, 4, 4, 2, c);
    else {
      rect(5, 1, 3, 1, dark); // wrapped folds crossing at the front
      rect(8, 2, 3, 1, dark);
    }
    return;
  }
  // hijab: round the head and down over the shoulders, leaving the face open
  if (view === 'up') {
    rect(3, 1, 10, 11, c);
    rect(4, 0, 8, 1, c);
    rect(7, 3, 1, 8, dark);
    return;
  }
  if (view === 'side') {
    rect(4, 1, 8, 2, c);
    rect(7, 2, 6, 10, c);
    rect(3, 10, 6, 2, c);
    rect(12, 4, 1, 6, dark);
    return;
  }
  rect(4, 1, 8, 2, c);
  rect(3, 2, 1, 10, c);
  rect(12, 2, 1, 10, c);
  rect(4, 3, 1, 7, c);
  rect(11, 3, 1, 7, c);
  rect(3, 10, 10, 2, c); // drape over the shoulders
  rect(7, 11, 2, 1, dark);
}

// ---- patient lying in bed (32 x 64, over the bed's two tiles) ----------------------------------

/** A patient in bed in the original style: head on the pillow, gown, blanket over the body. */
export function drawClassicPatientInBed(c: Canvas, a: Appearance): void {
  const rect = grid(c, 0, 0);
  const gown = '#9cc9c1';
  const gownDark = '#7fb0a8';
  const blanket = '#6fa8dc';
  const h = a.hair.color;
  const hw = a.headwear.style;
  // head on the pillow
  rect(5, 4, 6, 6, a.skin);
  if (hw === 'hijab') {
    rect(4, 3, 8, 2, a.headwear.color);
    rect(3, 4, 2, 7, a.headwear.color);
    rect(11, 4, 2, 7, a.headwear.color);
  } else if (hw === 'turban' || hw === 'scrub-cap') {
    rect(4, 2, 8, 3, a.headwear.color);
  } else if (a.hair.style !== 'bald') {
    if (a.hair.style === 'afro') rect(3, 1, 10, 5, h);
    rect(5, 3, 6, 2, h);
    rect(4, 4, 1, 3, h);
    rect(11, 4, 1, 3, h);
    if (LONG.includes(a.hair.style)) {
      rect(3, 5, 2, 6, h);
      rect(11, 5, 2, 6, h);
    }
    if (a.hair.style === 'bun') rect(6, 1, 4, 2, h);
    if (hw === 'headband') rect(5, 4, 6, 1, a.headwear.color);
  }
  rect(6, 7, 1, 1, EYES);
  rect(9, 7, 1, 1, EYES);
  if (a.glasses !== 'none') rect(5, 6, 6, 1, FRAME);
  if (a.facialHair === 'beard' || a.facialHair === 'goatee') rect(a.facialHair === 'beard' ? 5 : 7, 9, a.facialHair === 'beard' ? 6 : 2, 1, a.hair.style === 'bald' ? '#5a4a3c' : h);
  rect(5, 10, 6, 1, '#d5dbe2'); // pillow shadow under the head
  // gown shoulders
  rect(3, 10, 10, 3, gown);
  rect(7, 10, 2, 1, a.skin);
  rect(3, 12, 10, 1, gownDark);
  // blanket, folded at the top, ending where the bed's footboard starts
  rect(2, 12, 12, 15, blanket);
  rect(2, 12, 12, 2, '#f5f7f9');
  rect(2, 14, 12, 1, '#d5dbe2');
  rect(13, 14, 1, 13, '#4f86b8');
  rect(2, 26, 12, 1, '#4f86b8');
  rect(6, 19, 1, 7, '#5f98cc'); // legs under the blanket
  rect(9, 19, 1, 7, '#5f98cc');
  // arms resting on top
  rect(3, 14, 2, 4, gown);
  rect(11, 14, 2, 4, gown);
  rect(3, 18, 2, 1, a.skin);
  rect(11, 18, 2, 1, a.skin);
  rect(12, 17, 1, 1, '#ffffff'); // IV site dressing
}
