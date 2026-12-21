import * as Phaser from 'phaser';
import { settings, type Appearance, type Facing } from '../../content';
import { drawClassicFrame, drawClassicPatientInBed } from './classic';
import { drawFrame, type Step } from './figure';
import { CHAR_H, CHAR_W, type View } from './frame';
import { Canvas } from './paint';
import { drawPatientInBed, BED_W, BED_H } from './inBed';

// Characters for the game: turns an Appearance into a Phaser sprite sheet.
//
// Sheet layout: one 32 x 48 frame per (direction, step). Frame names: "down-0", "left-2", ...
//   step 0 = standing, step 1 = left foot forward, step 2 = right foot forward.
// Two styles, picked by "characterStyle" in content/settings.json:
//   "classic"  the game's original small, flat figures (classic.ts), drawn twice as big
//   "detailed" shaded figures with outlines: figure.ts (body, clothes, face) and hair.ts (hair, head coverings)

const classic = settings.characterStyle !== 'detailed';

export { CHAR_W, CHAR_H };
export type { Step };
export const DIRECTIONS: Facing[] = ['down', 'up', 'left', 'right'];
export const STEPS = [0, 1, 2] as const;

const VIEW_OF: Record<Facing, View> = { down: 'down', up: 'up', left: 'side', right: 'side' };

/** Draws every frame of a character into one canvas (3 steps across, 4 directions down). */
export function drawSheet(a: Appearance): Canvas {
  const sheet = new Canvas(CHAR_W * STEPS.length, CHAR_H * DIRECTIONS.length);
  DIRECTIONS.forEach((dir, row) => {
    STEPS.forEach((step) => {
      const frame = (classic ? drawClassicFrame : drawFrame)(a, VIEW_OF[dir], step as Step);
      sheet.draw(frame, step * CHAR_W, row * CHAR_H, dir === 'right');
    });
  });
  return sheet;
}

function toTexture(scene: Phaser.Scene, key: string, canvas: Canvas): Phaser.Textures.CanvasTexture {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, canvas.w, canvas.h);
  if (!tex) throw new Error(`Could not create texture ${key}`);
  tex.context.putImageData(new ImageData(new Uint8ClampedArray(canvas.data), canvas.w, canvas.h), 0, 0);
  return tex;
}

/**
 * Creates (or replaces) a sprite-sheet texture for a character.
 * Usage: `buildCharacterTexture(scene, 'char-player', appearance)` then `scene.add.sprite(x, y, 'char-player', 'down-0')`.
 */
export function buildCharacterTexture(scene: Phaser.Scene, key: string, a: Appearance): void {
  const tex = toTexture(scene, key, drawSheet(a));
  DIRECTIONS.forEach((dir, row) =>
    STEPS.forEach((step) => tex.add(`${dir}-${step}`, 0, step * CHAR_W, row * CHAR_H, CHAR_W, CHAR_H)),
  );
  tex.refresh();
}

/** A patient lying in bed, drawn over the two bed tiles (32 x 64). */
export function buildPatientInBedTexture(scene: Phaser.Scene, key: string, a: Appearance): void {
  const canvas = new Canvas(BED_W, BED_H);
  (classic ? drawClassicPatientInBed : drawPatientInBed)(canvas, a);
  toTexture(scene, key, canvas).refresh();
}

/** Small "!" speech bubble used to mark someone you should talk to (18 x 20). */
export function buildAlertTexture(scene: Phaser.Scene, key: string): void {
  if (scene.textures.exists(key)) return;
  const c = new Canvas(18, 20);
  const ink = '#1c2230';
  const paper = '#fbf8ec';
  const red = '#d94b4b';
  // bubble with a soft shadow and a tail
  c.rect(2, 2, 15, 14, '#000000', 0.18);
  c.rect(1, 0, 14, 15, ink);
  c.rect(0, 1, 16, 13, ink);
  c.rect(2, 1, 12, 13, paper);
  c.rect(1, 2, 14, 11, paper);
  c.rect(2, 1, 12, 1, '#ffffff');
  c.rect(6, 15, 4, 1, ink);
  c.rect(7, 14, 2, 1, paper);
  c.rect(7, 16, 2, 2, ink);
  c.set(7, 15, paper);
  // the "!"
  c.rect(6, 3, 4, 6, red);
  c.rect(7, 9, 2, 1, red);
  c.rect(6, 10, 4, 2, red);
  c.rect(7, 3, 1, 5, '#ff8a80');
  c.rect(6, 8, 4, 1, '#a83a3a');
  c.rect(6, 11, 4, 1, '#a83a3a');
  toTexture(scene, key, c).refresh();
}
