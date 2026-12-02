import * as Phaser from 'phaser';
import type { Appearance } from '../content';

// Patient portrait for the encounter screen: a close-up of the patient propped up in bed.
// Placeholder pixel art drawn in code, from the same Appearance as the floor sprite (skin, hair).
// Two textures: the room behind (static) and the patient (animated: breathes at the patient's
// respiratory rate). Drawn small (PORTRAIT_W x PORTRAIT_H) and shown scaled up, so it stays pixel art.

export const PORTRAIT_W = 58;
export const PORTRAIT_H = 48;

export type Mood = 'neutral' | 'unwell';

type Rect = (x: number, y: number, w: number, h: number, color: string) => void;

const EYES = '#1c2230';
const WHITE = '#f4f6f8';
const GOWN = '#9cc9c1';
const GOWN_DARK = '#7fb0a8';
const GOWN_DOT = '#b9dcd6';
const BLANKET = '#6fa8dc';
const BLANKET_DARK = '#4f86b8';

/** Mixes a colour toward black (amount < 0) or white (amount > 0). */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const target = amount < 0 ? 0 : 255;
  const t = Math.abs(amount);
  const mix = (c: number) => Math.round(c + (target - c) * t);
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

/** Mixes two colours (t = 0 -> a, 1 -> b). */
function blend(a: string, b: string, t: number): string {
  const p = (h: string) => parseInt(h.replace('#', ''), 16);
  const x = p(a);
  const y = p(b);
  const ch = (s: number) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}

function canvas(scene: Phaser.Scene, key: string): { rect: Rect; done: () => void } {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, PORTRAIT_W, PORTRAIT_H);
  if (!tex) throw new Error(`Could not create texture ${key}`);
  const ctx = tex.context;
  return {
    rect: (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    },
    done: () => tex.refresh(),
  };
}

/** The hospital room behind the patient: wall, window light, monitor, headboard and pillow. */
export function buildPortraitBackground(scene: Phaser.Scene, key: string): void {
  const { rect, done } = canvas(scene, key);
  rect(0, 0, PORTRAIT_W, PORTRAIT_H, '#c9d8de'); // wall
  rect(0, 30, PORTRAIT_W, 18, '#b4c6cd'); // lower wall
  rect(0, 29, PORTRAIT_W, 1, '#9fb3bb'); // rail
  // window light, top left
  rect(2, 3, 11, 13, '#e6f0f3');
  rect(2, 9, 11, 1, '#c9d8de');
  rect(7, 3, 1, 13, '#c9d8de');
  // monitor on the right wall
  rect(46, 4, 10, 8, '#2b3440');
  rect(47, 5, 8, 6, '#13211e');
  rect(48, 8, 2, 1, '#4ade80');
  rect(50, 7, 1, 1, '#4ade80');
  rect(51, 6, 1, 3, '#4ade80');
  rect(52, 8, 2, 1, '#4ade80');
  rect(50, 12, 2, 3, '#7d8b96'); // arm
  // headboard
  rect(9, 6, 40, 4, '#7d8b96');
  rect(9, 6, 40, 1, '#9aa7b1');
  rect(9, 10, 2, 24, '#7d8b96');
  rect(47, 10, 2, 24, '#7d8b96');
  // pillow
  rect(13, 8, 32, 22, '#eef2f5');
  rect(12, 10, 34, 18, '#eef2f5');
  rect(13, 28, 32, 2, '#cfd8df');
  rect(44, 10, 2, 18, '#dbe2e8');
  done();
}

/** The patient: shoulders in a gown, head on the pillow, hands on the blanket. */
export function buildPortraitPatient(scene: Phaser.Scene, key: string, a: Appearance, mood: Mood = 'neutral'): void {
  const { rect, done } = canvas(scene, key);
  const unwell = mood === 'unwell';
  const skin = unwell ? blend(a.skin, '#c9cfc4', 0.22) : a.skin; // a little pale when unwell
  const skinShade = shade(skin, -0.14);
  const skinLight = shade(skin, 0.12);
  const hair = a.hair.color;
  const hairDark = shade(hair, -0.3);
  const hairLight = shade(hair, 0.18);
  const style = a.hair.style;

  // --- hair behind the head (long hair falls onto the pillow and shoulders)
  if (style === 'long') {
    rect(16, 12, 6, 24, hair);
    rect(36, 12, 6, 24, hair);
    rect(17, 34, 4, 3, hairDark);
    rect(37, 34, 4, 3, hairDark);
  }

  // --- neck and shoulders
  rect(25, 30, 8, 5, skinShade);
  rect(9, 35, 40, 13, GOWN);
  rect(11, 34, 36, 1, GOWN);
  rect(8, 37, 1, 11, GOWN);
  rect(49, 37, 1, 11, GOWN);
  for (let y = 37; y < 46; y += 4) for (let x = 11 + (y % 8 === 1 ? 2 : 0); x < 48; x += 5) rect(x, y, 1, 1, GOWN_DOT);
  rect(24, 34, 10, 2, skin); // neckline
  rect(25, 36, 8, 1, skin);
  rect(26, 37, 6, 1, skin);
  rect(23, 34, 1, 3, GOWN_DARK);
  rect(34, 34, 1, 3, GOWN_DARK);
  rect(9, 44, 40, 1, GOWN_DARK);

  // --- blanket and hands
  rect(3, 43, 52, 5, BLANKET);
  rect(3, 42, 52, 2, '#f5f7f9');
  rect(3, 44, 52, 1, '#d5dbe2');
  rect(3, 47, 52, 1, BLANKET_DARK);
  rect(12, 40, 6, 3, skin);
  rect(40, 40, 6, 3, skin);
  rect(12, 42, 6, 1, skinShade);
  rect(40, 42, 6, 1, skinShade);
  rect(40, 39, 6, 1, WHITE); // ID band
  rect(13, 39, 3, 1, WHITE); // IV dressing
  rect(14, 36, 1, 3, '#d5dbe2'); // IV line

  // --- head
  rect(21, 9, 16, 22, skin);
  rect(20, 11, 18, 18, skin);
  rect(22, 31, 14, 1, skin);
  rect(36, 12, 2, 17, skinShade); // shading on the far side (light from top-left)
  rect(23, 31, 12, 1, skinShade);
  rect(19, 18, 1, 4, skinShade); // ears
  rect(38, 18, 1, 4, skinShade);
  rect(22, 10, 4, 2, skinLight); // forehead highlight

  // --- hair on top
  if (style === 'buzz') {
    rect(21, 8, 16, 3, hair);
    rect(20, 10, 1, 5, hair);
    rect(37, 10, 1, 5, hair);
  } else {
    rect(21, 6, 16, 2, hair);
    rect(20, 7, 18, 5, hair);
    rect(19, 9, 2, 9, hair);
    rect(37, 9, 2, 9, hair);
    rect(22, 12, 5, 2, hair); // fringe
    rect(31, 12, 5, 1, hair);
    rect(24, 7, 7, 1, hairLight);
    rect(20, 11, 1, 1, hairDark);
    if (style === 'bun') {
      rect(25, 2, 8, 5, hair);
      rect(26, 1, 6, 1, hair);
      rect(27, 2, 3, 1, hairLight);
    }
    if (style === 'long') {
      rect(19, 12, 2, 18, hair);
      rect(37, 12, 2, 18, hair);
    }
  }

  // --- face
  const brow = hairDark;
  if (unwell) {
    // worried brows (inner ends raised), heavy lids, dark circles, open mouth, sweat drop
    rect(23, 16, 3, 1, brow);
    rect(26, 15, 1, 1, brow);
    rect(32, 15, 1, 1, brow);
    rect(33, 16, 3, 1, brow);
    rect(23, 19, 4, 1, skinShade); // lids
    rect(32, 19, 4, 1, skinShade);
    rect(23, 20, 4, 1, WHITE);
    rect(32, 20, 4, 1, WHITE);
    rect(25, 20, 2, 1, EYES);
    rect(32, 20, 2, 1, EYES);
    rect(23, 21, 4, 1, shade(skin, -0.22)); // dark circles
    rect(32, 21, 4, 1, shade(skin, -0.22));
    rect(28, 27, 3, 2, '#6b3434');
    rect(28, 27, 3, 1, '#4a2222');
    rect(37, 13, 1, 2, '#cfeeff');
    rect(37, 15, 1, 1, '#9fd8f5');
  } else {
    rect(23, 16, 4, 1, brow);
    rect(32, 16, 4, 1, brow);
    rect(23, 19, 4, 2, WHITE);
    rect(32, 19, 4, 2, WHITE);
    rect(25, 19, 2, 2, EYES);
    rect(32, 19, 2, 2, EYES);
    rect(23, 18, 4, 1, skinShade);
    rect(32, 18, 4, 1, skinShade);
    rect(27, 28, 5, 1, '#9c4f4f');
    rect(23, 23, 2, 1, shade(skin, -0.05)); // cheeks
    rect(34, 23, 2, 1, shade(skin, -0.05));
  }
  rect(29, 21, 1, 4, skinShade); // nose
  rect(28, 25, 3, 1, skinShade);
  done();
}
