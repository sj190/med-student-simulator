import * as Phaser from 'phaser';
import { toAppearance, type AttendingInfo, type PatientInfo } from '../content';
import type { CaseFile } from '../content/catalogs';
import { BODY_H, BODY_W, buildPatientBody, HIP_Y, LAYER_NAMES, type LayerName } from '../art/patient';
import { buildCharacterTexture, CHAR_H, CHAR_W } from '../art/character';
import { breathingFor, patientAt } from '../systems/caseEngine';
import type { EncounterState } from '../systems/EncounterState';
import type { Track } from '../systems/scoring';
import { ScreenTransition } from '../systems/transitions';
import { DomOverlay } from '../ui/DomOverlay';
import { openEncounter } from '../systems/feedback';
import { EncounterView } from '../ui/encounter/EncounterView';
import { UI_ZOOM, useLogicalView, VIEW } from '../systems/view';

/**
 * Study sessions: what the "case complete" screen offers instead of "Back to the floor". Picking a button
 * sets `picked` to its id and closes the screen; leaving another way (Esc, Leave, or the pause menu) leaves it unset.
 */
export interface EncounterFinish {
  /** Replaces the "Next: walk back to the workroom..." line. */
  nextLine: string;
  /** Buttons, first = the one Enter presses. */
  actions: { id: string; label: string }[];
  /** Replaces the key hint on the finished screen. */
  keyHint?: string;
  picked?: string;
}

export interface EncounterSceneData {
  patient: PatientInfo;
  caseFile: CaseFile;
  state: EncounterState;
  /** 'case' = the patient encounter; 'present' = presenting the patient to the attending. */
  track: Track;
  attending: AttendingInfo;
  /** 'battle' the first time (flash + wipe), 'fade' when reopening. */
  transition: 'battle' | 'fade';
  /** Study sessions: the buttons on the finished screen (see EncounterFinish). */
  finish?: EncounterFinish;
  /** Called once the screen has closed again. */
  onClose: () => void;
}

// the patient picture (BODY_W x BODY_H texture pixels) is shown one texture pixel per game pixel
const SCALE = 1;
// patient frame in game pixels (the overlay's left column is laid out to match: see encounter.css)
const FRAME = { x: 12, y: 12, w: BODY_W * SCALE, h: BODY_H * SCALE };

/**
 * The patient encounter: full-body patient on the left (drawn here, in Phaser), question panel and
 * Chart on the right (EncounterView, web-page elements over the canvas). Runs on top of the paused
 * floor scene. The patient is redrawn whenever the case moves on, so findings appear and resolve.
 */
export class EncounterScene extends Phaser.Scene {
  private data_!: EncounterSceneData;
  private overlay?: DomOverlay;
  private view?: EncounterView;
  private transition!: ScreenTransition;
  private content!: Phaser.GameObjects.Container;
  private layers = {} as Record<LayerName, Phaser.GameObjects.Image>;
  private motion: Phaser.Tweens.Tween[] = [];
  private drawn = '';
  private build = 0;
  private closing = false;

  constructor() {
    super('Encounter');
  }

  create(data: EncounterSceneData): void {
    useLogicalView(this);
    this.data_ = data;
    this.closing = false;
    this.drawn = '';
    this.transition = new ScreenTransition(this);
    // let Space / arrows / letters reach the question panel instead of Phaser
    this.input.keyboard?.disableGlobalCapture();

    this.content = this.buildBackdrop().setVisible(false);
    if (data.track === 'present') this.drawAttending();
    else this.refreshPatient();

    data.state.open(data.track);
    openEncounter.now = { caseFile: data.caseFile, state: data.state, track: data.track }; // for feedback reports
    this.overlay = new DomOverlay(this.game, 'encounter-overlay');
    this.view = new EncounterView(
      data.caseFile,
      data.state,
      data.patient,
      data.track,
      data.attending,
      {
        onLeave: () => void this.close(),
        isPaused: () => this.scene.isPaused(),
        onStep: () => (data.track === 'case' ? this.refreshPatient() : undefined),
      },
      data.finish,
    );
    this.overlay.stage.append(this.view.el);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.view?.destroy();
      this.overlay?.destroy();
      this.view = undefined;
      this.overlay = undefined;
      this.input.keyboard?.enableGlobalCapture();
      openEncounter.now = undefined;
    });

    void this.open(data.transition);
  }

  /** The pause menu can open: the case is on screen and not already closing. */
  get canPause(): boolean {
    return !!this.view?.shown && !this.closing;
  }

  /** Leaves the case (from the pause menu); progress on it is kept. */
  stepAway(): void {
    void this.close();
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
    this.data_.state.leave(this.data_.track);
    this.view?.hide();
    await this.transition.cover('fade');
    const done = this.data_.onClose;
    this.scene.stop();
    done();
  }

  /** Dark background, chart-paper grid, frame for the patient. */
  private buildBackdrop(): Phaser.GameObjects.Container {
    const { width, height } = VIEW;
    const items: Phaser.GameObjects.GameObject[] = [];
    items.push(this.add.rectangle(0, 0, width, height, 0x10141f).setOrigin(0));
    const grid = this.add.graphics();
    grid.lineStyle(1, 0x1a2234, 1);
    for (let x = 0; x < width; x += 16) grid.lineBetween(x, 0, x, height);
    for (let y = 0; y < height; y += 16) grid.lineBetween(0, y, width, y);
    items.push(grid);

    for (const name of LAYER_NAMES) {
      const img = this.add.image(FRAME.x, FRAME.y, '__DEFAULT').setOrigin(0).setScale(SCALE);
      this.layers[name] = img;
      items.push(img);
    }
    // the upper body pivots on the hips when it breathes
    this.layers.upper.setOrigin(0, HIP_Y / BODY_H).setY(FRAME.y + HIP_Y * SCALE);

    const border = this.add.graphics();
    border.lineStyle(3, 0xf4f1de, 1).strokeRoundedRect(FRAME.x - 1, FRAME.y - 1, FRAME.w + 2, FRAME.h + 2, 4);
    border.lineStyle(1, 0x1f6f6b, 1).strokeRoundedRect(FRAME.x + 2, FRAME.y + 2, FRAME.w - 4, FRAME.h - 4, 3);
    items.push(border);
    return this.add.container(0, 0, items);
  }

  /** Presenting: the attending, standing in the workroom, instead of the patient. */
  private drawAttending(): void {
    const { attending } = this.data_;
    const key = `portrait-${attending.id}`;
    buildCharacterTexture(this, key, toAppearance(attending.appearance));
    const wall = this.add.graphics();
    wall.fillStyle(0xd9cbb0, 1).fillRect(FRAME.x, FRAME.y, FRAME.w, FRAME.h);
    wall.fillStyle(0xc4b394, 1).fillRect(FRAME.x, FRAME.y + FRAME.h * 0.62, FRAME.w, FRAME.h * 0.38);
    wall.fillStyle(0x8fa3ad, 1).fillRect(FRAME.x, FRAME.y + FRAME.h - 22, FRAME.w, 22);
    // whiteboard behind her
    wall.fillStyle(0x9aa7b1, 1).fillRect(FRAME.x + 18, FRAME.y + 18, FRAME.w - 36, 62);
    wall.fillStyle(0xf4f6f8, 1).fillRect(FRAME.x + 21, FRAME.y + 21, FRAME.w - 42, 56);
    wall.fillStyle(0x4a7fb0, 1).fillRect(FRAME.x + 30, FRAME.y + 32, 50, 3);
    wall.fillStyle(0x1f6f6b, 1).fillRect(FRAME.x + 30, FRAME.y + 42, 70, 3);
    wall.fillStyle(0xd94b4b, 1).fillRect(FRAME.x + 30, FRAME.y + 52, 36, 3);
    // largest size that is still a whole number of screen pixels per art pixel
    const scale = Math.floor(Math.min((FRAME.w - 40) / CHAR_W, (FRAME.h - 30) / CHAR_H) * UI_ZOOM) / UI_ZOOM;
    const figure = this.add
      .sprite(FRAME.x + FRAME.w / 2, FRAME.y + FRAME.h - 10, key, 'down-0')
      .setOrigin(0.5, 1)
      .setScale(scale);
    this.content.addAt([wall, figure], 2);
  }

  /** Redraws the patient for the current point in the case (findings, mood, breathing rate). */
  private refreshPatient(): void {
    const { patient, caseFile, state } = this.data_;
    const now = patientAt(caseFile, state.data.case.step);
    const findings = new Set(now.findings);
    const breathing = breathingFor(now);
    const signature = JSON.stringify([[...findings].sort(), now.mood, now.setting, breathing]);
    if (signature === this.drawn) return;
    this.drawn = signature;

    // new texture keys each time, so images never point at a texture that's being replaced
    const prefix = `body-${patient.id}-${++this.build}`;
    const keys = buildPatientBody(this, prefix, toAppearance(patient.appearance), { findings, mood: now.mood, setting: now.setting });
    for (const name of LAYER_NAMES) {
      const old = this.layers[name].texture.key;
      this.layers[name].setTexture(keys[name]);
      if (old.startsWith('body-') && this.textures.exists(old)) this.textures.remove(old);
    }

    for (const t of this.motion) t.remove();
    this.motion = [];
    const upper = this.layers.upper.setScale(SCALE);
    // breathing: the chest and shoulders rise at the current rate; depth from findings (Kussmaul = deep)
    const half = 60000 / breathing.rate / 2;
    this.motion.push(
      this.tweens.add({
        targets: upper,
        scaleY: SCALE * (1 + breathing.depth),
        scaleX: SCALE * (1 + breathing.depth * 0.35),
        duration: half,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      }),
    );
    const hands = this.layers.hands.setX(FRAME.x);
    if (findings.has('tremor')) {
      this.motion.push(
        this.tweens.add({ targets: hands, x: FRAME.x + 1, duration: 55, yoyo: true, repeat: -1, ease: 'Stepped' }),
      );
    }
  }
}
