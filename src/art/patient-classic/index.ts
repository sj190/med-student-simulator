import * as Phaser from 'phaser';
import type { Appearance } from '../../content';
import { BODY_H, BODY_W, clothesColors, ownClothes, pens, type BodyLook } from './common';
import { paintRoom } from './room';
import { paintEquipment } from './findings/equipment';
import { paintLower } from './body-lower';
import { paintUpper } from './body-upper';
import { paintHands } from './body-hands';

// Full-body patient for the encounter screen: sitting on the edge of a hospital bed, in a gown and
// grip socks. Pixel art drawn in code from the same Appearance as the floor sprite.
//
// Visible findings (content/catalog/findings.json) are drawn as overlays on top of the plain body. A case
// lists the ids visible at each point, so a finding can appear, change or go away as the case moves on.
// The plain body is in the body-*.ts files; the finding overlays are in findings/, one file per body
// region. Each base file calls its region's findings at fixed points (listed at the top of each file),
// so the drawing order is set by the base files.
//
// The picture is split into layers so parts can move on their own:
//   room  (wall, window, monitor, bed)      static              room.ts
//   equip (IV pole, bags, pump, basin)      static              findings/equipment.ts
//   lower (lap, legs, feet)                 static              body-lower.ts + findings/lower.ts
//   upper (torso, arms, neck, head)         rises and falls with breathing (scaled from the hips)
//                                           body-upper.ts, body-head.ts + findings/torso, arms, neck, head, face
//   hands                                   shakes when "tremor" is visible
//                                           body-hands.ts + findings/hands.ts
// Every layer is a BODY_W x BODY_H canvas with the same origin, so they line up exactly.
// Sizes and painters (legacy half-size grid vs native full size): see common.ts.
//
// Sides: the patient faces the viewer, so the patient's LEFT is on the viewer's RIGHT (larger x).

export { BODY_H, BODY_W, HIP_Y, blend, shade, type BodyLook } from './common';
export const LAYER_NAMES = ['room', 'equip', 'lower', 'upper', 'hands'] as const;
export type LayerName = (typeof LAYER_NAMES)[number];

/** Paints every layer into its own texture: `${prefix}-room`, `${prefix}-upper`... */
export function buildPatientBody(scene: Phaser.Scene, prefix: string, a: Appearance, look: BodyLook): Record<LayerName, string> {
  const keys = {} as Record<LayerName, string>;
  for (const name of LAYER_NAMES) {
    const key = `${prefix}-${name}`;
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const tex = scene.textures.createCanvas(key, BODY_W, BODY_H);
    if (!tex) throw new Error(`Could not create texture ${key}`);
    const clothes = ownClothes(look.setting) ? clothesColors(name === 'lower' ? a.pants : a.shirt, a.shoes) : undefined;
    const p = pens(tex.context, name === 'lower' || name === 'upper' ? clothes : undefined);
    if (name === 'room') paintRoom(p.legacy, look.setting);
    if (name === 'equip') paintEquipment(p.legacy, look.findings);
    if (name === 'lower') paintLower(p, a, look.findings, !!clothes);
    if (name === 'upper') paintUpper(p, a, look);
    if (name === 'hands') paintHands(p, a, look.findings);
    tex.refresh();
    keys[name] = key;
  }
  return keys;
}
