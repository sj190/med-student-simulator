import * as Phaser from 'phaser';
import { toAppearance, type PatientInfo } from '../content';
import type { CaseFile } from '../content/catalogs';
import { buildPortraitBackground, buildPortraitPatient, PORTRAIT_H, PORTRAIT_W } from '../art/portraitArt';
import { respiratoryRate } from '../systems/caseEngine';
import type { EncounterState } from '../systems/EncounterState';
import { ScreenTransition } from '../systems/transitions';
import { DomOverlay } from '../ui/DomOverlay';
import { EncounterView } from '../ui/encounter/EncounterView';

export interface EncounterSceneData {
  patient: PatientInfo;
  caseFile: CaseFile;
  state: EncounterState;
  /** 'battle' the first time (flash + wipe), 'fade' when reopening. */
  transition: 'battle' | 'fade';
  /** Called once the screen has closed again. */
  onClose: () => void;
}

const PORTRAIT_SCALE = 3;
// portrait frame in game pixels (the chart overlay is laid out to match: see encounter.css)
const FRAME = { x: 12, y: 12, w: 184, h: 152 };

/**
 * The patient encounter: portrait on the left (drawn here, in Phaser), chart on the right
 * (EncounterView, web-page elements over the canvas). Runs on top of the paused floor scene.
 */
export class EncounterScene extends Phaser.Scene {
  private data_!: EncounterSceneData;
  private overlay?: DomOverlay;
  private view?: EncounterView;
  private transition!: ScreenTransition;
  private content!: Phaser.GameObjects.Container;
  private closing = false;

  constructor() {
    super('Encounter');
  }

  create(data: EncounterSceneData): void {
    this.data_ = data;
    this.closing = false;
    this.transition = new ScreenTransition(this);
    // let Space / arrows reach the chart's buttons instead of Phaser
    this.input.keyboard?.disableGlobalCapture();

    this.content = this.buildBackdrop().setVisible(false);

    data.state.open();
    this.overlay = new DomOverlay(this.game, 'encounter-overlay');
    this.view = new EncounterView(data.caseFile, data.state, data.patient, () => void this.close());
    this.overlay.stage.append(this.view.el);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.view?.destroy();
      this.overlay?.destroy();
      this.view = undefined;
      this.overlay = undefined;
      this.input.keyboard?.enableGlobalCapture();
    });

    void this.open(data.transition);
  }

  private async open(mode: 'battle' | 'fade'): Promise<void> {
    await this.transition.cover(mode);
    this.content.setVisible(true);
    this.view?.show();
    await this.transition.uncover();
  }

  private async close(): Promise<void> {
    if (this.closing) return;
    this.closing = true;
    this.data_.state.leave();
    this.view?.hide();
    await this.transition.cover('fade');
    const done = this.data_.onClose;
    this.scene.stop();
    done();
  }

  /** Dark background, framed portrait with a breathing patient. */
  private buildBackdrop(): Phaser.GameObjects.Container {
    const { width, height } = this.scale;
    const { patient, caseFile } = this.data_;
    const items: Phaser.GameObjects.GameObject[] = [];

    items.push(this.add.rectangle(0, 0, width, height, 0x10141f).setOrigin(0));
    // faint grid, like chart paper
    const grid = this.add.graphics();
    grid.lineStyle(1, 0x1a2234, 1);
    for (let x = 0; x < width; x += 16) grid.lineBetween(x, 0, x, height);
    for (let y = 0; y < height; y += 16) grid.lineBetween(0, y, width, y);
    items.push(grid);

    const frame = this.add.graphics();
    frame.fillStyle(0xc9d8de, 1).fillRoundedRect(FRAME.x, FRAME.y, FRAME.w, FRAME.h, 4);
    items.push(frame);

    const bgKey = 'portrait-bg';
    const ptKey = `portrait-${patient.id}`;
    buildPortraitBackground(this, bgKey);
    buildPortraitPatient(this, ptKey, toAppearance(patient.appearance), caseFile.patient.mood ?? 'neutral');
    const px = FRAME.x + (FRAME.w - PORTRAIT_W * PORTRAIT_SCALE) / 2;
    const py = FRAME.y + (FRAME.h - PORTRAIT_H * PORTRAIT_SCALE) / 2;
    items.push(this.add.image(px, py, bgKey).setOrigin(0).setScale(PORTRAIT_SCALE));
    const body = this.add.image(px, py, ptKey).setOrigin(0).setScale(PORTRAIT_SCALE);
    items.push(body);

    // breathing: chest rises and falls at the patient's respiratory rate (fast + deep in DKA)
    // (moves down a little, so the room behind never shows a gap under the blanket)
    const breathMs = 60000 / respiratoryRate(caseFile);
    this.tweens.add({
      targets: body,
      y: py + 2,
      duration: breathMs / 2,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // frame border drawn last, on top of the portrait edges
    const border = this.add.graphics();
    border.lineStyle(3, 0xf4f1de, 1).strokeRoundedRect(FRAME.x + 0.5, FRAME.y + 0.5, FRAME.w - 1, FRAME.h - 1, 4);
    border.lineStyle(1, 0x1f6f6b, 1).strokeRoundedRect(FRAME.x + 3, FRAME.y + 3, FRAME.w - 6, FRAME.h - 6, 3);
    items.push(border);

    return this.add.container(0, 0, items);
  }
}
