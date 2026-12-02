import * as Phaser from 'phaser';
import { encounterText, fill, type PatientInfo } from '../content';
import { cases } from '../content/catalogs';
import type { DialogueBox } from './DialogueBox';
import type { EncounterState } from './EncounterState';
import type { EncounterSceneData } from '../scenes/EncounterScene';

export interface EncounterContext {
  /** The floor scene (paused while the encounter is open). */
  scene: Phaser.Scene;
  dialogue: DialogueBox;
  patient: PatientInfo;
  /** Saved progress for this patient; undefined if the patient has no case yet. */
  state?: EncounterState;
}

/**
 * Opens the encounter screen for a patient and resolves when the player leaves it.
 * - First visit: battle-style transition (flash + wipe). Later visits: a short fade, progress kept.
 * - Patients without a case file show a short "case coming soon" note instead.
 */
export async function startEncounter(ctx: EncounterContext): Promise<void> {
  const { patient, state } = ctx;
  const caseFile = patient.caseId ? cases[patient.caseId] : undefined;
  if (!caseFile || !state) {
    await ctx.dialogue.show(encounterText.comingSoon.map((text) => ({ text: fill(text, { name: patient.name }) })));
    return;
  }

  const floor = ctx.scene;
  const sceneKeys = [floor.scene.key, 'Hud'];
  await new Promise<void>((resolve) => {
    const data: EncounterSceneData = {
      patient,
      caseFile,
      state,
      transition: state.firstVisit ? 'battle' : 'fade',
      onClose: () => {
        for (const key of sceneKeys) floor.scene.resume(key);
        floor.input.keyboard?.resetKeys(); // forget keys pressed during the encounter
        floor.cameras.main.fadeIn(250, 16, 20, 31);
        resolve();
      },
    };
    for (const key of sceneKeys) floor.scene.pause(key);
    floor.scene.launch('Encounter', data);
    floor.scene.bringToTop('Encounter');
  });
}
