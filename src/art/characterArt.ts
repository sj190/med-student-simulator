import * as Phaser from 'phaser';
import type { Appearance, Facing } from '../content';

// Placeholder character art, drawn in code.
//
// A character is painted in LAYERS, back to front: body (skin) -> clothes -> coat -> hair -> face.
// Each layer only needs the Appearance values it cares about, so M5's character creator can swap
// any one layer (or replace a layer with a drawn PNG) without touching the others.
//
// Sprite sheet layout: one 16x20 frame per (direction, step).  Frame names: "down-0", "left-2", ...
//   step 0 = standing, step 1 = left foot forward, step 2 = right foot forward.

export const CHAR_W = 16;
export const CHAR_H = 20;
export const DIRECTIONS: Facing[] = ['down', 'up', 'left', 'right'];
export const STEPS = [0, 1, 2] as const;
export type Step = (typeof STEPS)[number];

type Rect = (x: number, y: number, w: number, h: number, color: string) => void;

interface Pose {
  dir: Facing;
  step: Step;
}

type Layer = (rect: Rect, a: Appearance, pose: Pose) => void;

const OUTLINE = '#1c2230';
const EYES = '#1c2230';
const COAT_WHITE = '#f4f6f8';
const COAT_SHADE = '#cfd6de';

/** Right-facing frames are the left-facing ones mirrored, so only 3 directions are drawn. */
const side = (dir: Facing) => dir === 'left' || dir === 'right';

const bodyLayer: Layer = (rect, a, { dir, step }) => {
  // head
  rect(4, 2, 8, 8, a.skin);
  rect(4, 10, 8, 1, OUTLINE); // chin shadow line
  // hands
  if (side(dir)) {
    const swing = step === 1 ? -1 : step === 2 ? 1 : 0;
    rect(7 + swing, 15, 2, 1, a.skin);
  } else {
    const l = step === 1 ? -1 : 0;
    const r = step === 2 ? -1 : 0;
    rect(3, 15 + l, 1, 1, a.skin);
    rect(12, 15 + r, 1, 1, a.skin);
  }
};

const clothesLayer: Layer = (rect, a, { dir, step }) => {
  if (side(dir)) {
    rect(5, 10, 6, 6, a.shirt);
    // legs: spread apart on step frames
    if (step === 0) {
      rect(6, 16, 4, 3, a.pants);
      rect(6, 19, 4, 1, a.shoes);
    } else {
      const front = step === 1 ? 4 : 8;
      const back = step === 1 ? 8 : 4;
      rect(back, 16, 3, 2, a.pants);
      rect(back, 18, 3, 1, a.shoes);
      rect(front, 16, 3, 3, a.pants);
      rect(front, 19, 3, 1, a.shoes);
    }
    rect(7, 11, 2, 4, a.shirt); // arm
  } else {
    rect(4, 10, 8, 6, a.shirt);
    rect(3, 10, 1, 5, a.shirt); // sleeves
    rect(12, 10, 1, 5, a.shirt);
    // legs: one foot lifted on step frames
    const lLift = step === 1 ? 1 : 0;
    const rLift = step === 2 ? 1 : 0;
    rect(5, 16, 3, 3 - lLift, a.pants);
    rect(5, 19 - lLift, 3, 1, a.shoes);
    rect(8, 16, 3, 3 - rLift, a.pants);
    rect(8, 19 - rLift, 3, 1, a.shoes);
  }
};

const coatLayer: Layer = (rect, a, { dir }) => {
  if (a.coat === 'none') return;
  const len = a.coat === 'long' ? 7 : 5; // long coat reaches the knees
  if (side(dir)) {
    rect(5, 10, 6, len, COAT_WHITE);
    rect(dir === 'left' ? 5 : 10, 10, 1, len, COAT_SHADE);
    rect(7, 11, 2, 4, COAT_WHITE); // sleeve
  } else if (dir === 'down') {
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
};

const hairLayer: Layer = (rect, a, { dir }) => {
  const c = a.hair.color;
  const style = a.hair.style;
  // every style covers the top of the head
  const top = style === 'buzz' ? 1 : 2;
  rect(4, 2, 8, top, c);
  rect(3, 3, 1, 2, c);
  rect(12, 3, 1, 2, c);
  if (style === 'buzz') return;

  if (dir === 'up') {
    rect(4, 2, 8, 7, c); // back of the head
    if (style === 'long') rect(3, 4, 10, 8, c);
    if (style === 'bun') rect(6, 0, 4, 3, c);
    return;
  }
  if (side(dir)) {
    // hair at the back of the head (right side of a left-facing frame)
    rect(8, 2, 4, 5, c);
    if (style === 'long') rect(9, 4, 4, 8, c);
    if (style === 'bun') rect(11, 1, 3, 3, c);
    return;
  }
  // facing down: fringe and sides
  rect(4, 4, 1, 3, c);
  rect(11, 4, 1, 3, c);
  if (style === 'long') {
    rect(3, 4, 1, 8, c);
    rect(12, 4, 1, 8, c);
  }
  if (style === 'bun') rect(6, 0, 4, 2, c);
};

const faceLayer: Layer = (rect, _a, { dir }) => {
  if (dir === 'up') return;
  if (side(dir)) {
    rect(5, 6, 1, 2, EYES);
    return;
  }
  rect(6, 6, 1, 2, EYES);
  rect(9, 6, 1, 2, EYES);
};

/** Back-to-front drawing order. M5: insert accessory layers (glasses, stethoscope...) here. */
export const LAYERS: Layer[] = [bodyLayer, clothesLayer, coatLayer, hairLayer, faceLayer];

function makeRect(ctx: CanvasRenderingContext2D, ox: number, oy: number, mirror: boolean): Rect {
  return (x, y, w, h, color) => {
    ctx.fillStyle = color;
    const fx = mirror ? CHAR_W - x - w : x;
    ctx.fillRect(ox + fx, oy + y, w, h);
  };
}

/**
 * Creates (or replaces) a sprite-sheet texture for a character.
 * Usage: `buildCharacterTexture(scene, 'char-player', appearance)` then `scene.add.sprite(x, y, 'char-player', 'down-0')`.
 */
export function buildCharacterTexture(scene: Phaser.Scene, key: string, a: Appearance): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, CHAR_W * STEPS.length, CHAR_H * DIRECTIONS.length);
  if (!tex) throw new Error(`Could not create texture ${key}`);
  const ctx = tex.context;
  DIRECTIONS.forEach((dir, row) => {
    STEPS.forEach((step) => {
      const ox = step * CHAR_W;
      const oy = row * CHAR_H;
      // right = mirrored left
      const drawDir: Facing = dir === 'right' ? 'left' : dir;
      const rect = makeRect(ctx, ox, oy, dir === 'right');
      for (const layer of LAYERS) layer(rect, a, { dir: drawDir, step });
      tex.add(`${dir}-${step}`, 0, ox, oy, CHAR_W, CHAR_H);
    });
  });
  tex.refresh();
}

/**
 * A patient lying in bed: head on the pillow, gown, blanket over the body. Drawn on top of the
 * two bed tiles (16x32); transparent elsewhere so the bed frame and rails show through.
 */
export function buildPatientInBedTexture(scene: Phaser.Scene, key: string, a: Appearance): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, 16, 32);
  if (!tex) throw new Error(`Could not create texture ${key}`);
  const rect = makeRect(tex.context, 0, 0, false);
  const gown = '#9cc9c1';
  const gownDark = '#7fb0a8';
  const blanket = '#6fa8dc';
  // head on the pillow
  rect(5, 4, 6, 6, a.skin);
  rect(5, 3, 6, 2, a.hair.color);
  rect(4, 4, 1, 3, a.hair.color);
  rect(11, 4, 1, 3, a.hair.color);
  if (a.hair.style === 'long') {
    rect(3, 5, 2, 6, a.hair.color);
    rect(11, 5, 2, 6, a.hair.color);
  }
  rect(6, 7, 1, 1, EYES);
  rect(9, 7, 1, 1, EYES);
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
  tex.refresh();
}

/** Small "!" speech bubble used to mark someone you should talk to. */
export function buildAlertTexture(scene: Phaser.Scene, key: string): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, 9, 11);
  if (!tex) return;
  const rect = makeRect(tex.context, 0, 0, false);
  rect(1, 0, 7, 8, OUTLINE);
  rect(0, 1, 9, 6, OUTLINE);
  rect(1, 1, 7, 6, '#f4f1de');
  rect(4, 2, 1, 3, '#d94b4b');
  rect(4, 6, 1, 1, '#d94b4b');
  rect(3, 8, 3, 1, OUTLINE);
  rect(4, 9, 1, 1, OUTLINE);
  tex.refresh();
}
