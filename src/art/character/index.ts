import * as Phaser from 'phaser';
import type { Appearance, Facing } from '../../content';
import { drawFrame, type Step } from './figure';
import { CHAR_H, CHAR_W, type View } from './frame';
import { Canvas } from './paint';
import { drawPatientInBed, BED_W, BED_H } from './inBed';

// Characters for the game: turns an Appearance into a Phaser sprite sheet.
//
// Sheet layout: one 48 x 72 frame per (direction, step). Frame names: "down-0", "left-2", ...
//   step 0 = standing, step 1 = left foot forward, step 2 = right foot forward.
// The drawing itself lives in figure.ts (body, clothes, face) and hair.ts (hair, head coverings).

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
      const frame = drawFrame(a, VIEW_OF[dir], step as Step);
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

/** A patient lying in bed, drawn over the two bed tiles (48 x 96). */
export function buildPatientInBedTexture(scene: Phaser.Scene, key: string, a: Appearance): void {
  const canvas = new Canvas(BED_W, BED_H);
  drawPatientInBed(canvas, a);
  toTexture(scene, key, canvas).refresh();
}

/** Small "!" speech bubble used to mark someone you should talk to (27 x 33). */
export function buildAlertTexture(scene: Phaser.Scene, key: string): void {
  if (scene.textures.exists(key)) return;
  const c = new Canvas(27, 33);
  const ink = '#1c2230';
  const paper = '#fbf8ec';
  const red = '#d94b4b';
  // bubble with a soft shadow and a tail
  c.rect(3, 2, 22, 22, '#000000', 0.18);
  c.rect(2, 0, 21, 22, ink);
  c.rect(0, 2, 25, 18, ink);
  c.rect(3, 1, 19, 20, paper);
  c.rect(1, 3, 23, 16, paper);
  c.rect(3, 3, 19, 2, '#ffffff');
  c.rect(9, 22, 7, 2, ink);
  c.rect(10, 22, 5, 1, paper);
  c.rect(11, 24, 3, 3, ink);
  c.rect(12, 24, 1, 1, paper);
  // the "!"
  c.rect(10, 4, 5, 9, red);
  c.rect(11, 13, 3, 1, red);
  c.rect(10, 15, 5, 4, red);
  c.rect(11, 4, 2, 7, '#ff8a80');
  c.rect(10, 12, 5, 1, '#a83a3a');
  c.rect(10, 18, 5, 1, '#a83a3a');
  toTexture(scene, key, c).refresh();
}
