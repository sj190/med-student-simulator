import type * as Phaser from 'phaser';
import { settings, type Appearance } from '../content';
import * as classic from './patient-classic';
import * as detailed from './patient-detailed';

// The case-screen patient, in the style picked by "characterStyle" in content/settings.json (the same
// setting as the map characters):
//   "classic"  the game's original picture (patient-classic/)
//   "detailed" the shaded, full-detail picture from the art revamp (patient-detailed/)
// Both draw the same 184 x 204 layers with the same findings, so the encounter screen works with either.

export { BODY_H, BODY_W, HIP_Y, LAYER_NAMES, blend, shade, type BodyLook, type LayerName } from './patient-classic';

const art = settings.characterStyle === 'detailed' ? detailed : classic;

/** Paints every layer into its own texture: `${prefix}-room`, `${prefix}-upper`... */
export function buildPatientBody(scene: Phaser.Scene, prefix: string, a: Appearance, look: classic.BodyLook): Record<classic.LayerName, string> {
  return art.buildPatientBody(scene, prefix, a, look);
}
