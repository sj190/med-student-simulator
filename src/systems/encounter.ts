import * as Phaser from 'phaser';
import { encounterText, fill, type AttendingInfo, type PatientInfo } from '../content';
import { cases } from '../content/catalogs';
import type { DialogueBox } from './DialogueBox';
import type { EncounterState } from './EncounterState';
import type { Track } from './scoring';
import type { EncounterSceneData } from '../scenes/EncounterScene';

export interface EncounterContext {
  /** The floor scene (paused while the encounter is open). */
  scene: Phaser.Scene;
  dialogue: DialogueBox;
  patient: PatientInfo;
  attending: AttendingInfo;
  /** Saved progress for this patient; undefined if the patient has no case yet. */
  state?: EncounterState;
  /** 'case' = see the patient (default); 'present' = present the patient to the attending. */
  track?: Track;
}

/**
 * Pauses the floor (and its HUD), runs another scene on top and resolves once that scene calls the
 * `onClose` it is given. Used for the encounter screen and the shift summary.
 */
export function runOverScene<T extends object>(floor: Phaser.Scene, key: string, data: T): Promise<void> {
  const sceneKeys = [floor.scene.key, 'Hud'];
  return new Promise<void>((resolve) => {
    const full = {
      ...data,
      onClose: () => {
        for (const k of sceneKeys) floor.scene.resume(k);
        floor.input.keyboard?.resetKeys(); // forget keys pressed meanwhile
        floor.cameras.main.fadeIn(250, 16, 20, 31);
        resolve();
      },
    };
    for (const k of sceneKeys) floor.scene.pause(k);
    floor.scene.launch(key, full);
    floor.scene.bringToTop(key);
  });
}

/**
 * Opens the encounter screen for a patient and resolves when the player leaves it.
 * - First visit: battle-style transition (flash + wipe). Later visits and presenting: a short fade.
 * - Patients without a case file show a short "case coming soon" note instead.
 */
export async function startEncounter(ctx: EncounterContext): Promise<void> {
  const { patient, state } = ctx;
  const track = ctx.track ?? 'case';
  const caseFile = patient.caseId ? cases[patient.caseId] : undefined;
  if (!caseFile || !state) {
    await ctx.dialogue.show(encounterText.comingSoon.map((text) => ({ text: fill(text, { name: patient.name }) })));
    return;
  }
  const data: Omit<EncounterSceneData, 'onClose'> = {
    patient,
    caseFile,
    state,
    track,
    attending: ctx.attending,
    transition: track === 'case' && state.firstVisit ? 'battle' : 'fade',
  };
  await runOverScene(ctx.scene, 'Encounter', data);
}
