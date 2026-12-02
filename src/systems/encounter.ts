import { fill, ui, type PatientInfo } from '../content';
import type { DialogueBox } from './DialogueBox';

export interface EncounterContext {
  dialogue: DialogueBox;
  patient: PatientInfo;
}

/**
 * >>> M2 HOOK <<<
 * Called the first time the player talks to a patient. The floor marks the patient as "seen"
 * once the returned Promise resolves.
 *
 * Today it only shows a "coming soon" message. In M2, replace the body with:
 *   1. the battle-style transition (screen flash + wipe), then
 *   2. launch the Encounter scene for `patientId`, and resolve when that scene closes.
 */
export async function startEncounter(ctx: EncounterContext, patientId: string): Promise<void> {
  const name = ctx.patient.name;
  await ctx.dialogue.show(ui.encounterComingSoon.map((text) => ({ text: fill(text, { name, patientId }) })));
}
