import * as Phaser from 'phaser';
import {
  attendingDialogue,
  fill,
  playerAppearance,
  settings,
  shifts,
  toAppearance,
  ui,
  type AttendingDialogue,
  type Facing,
  type PatientInfo,
  type ShiftInfo,
} from '../content';
import { buildAlertTexture, buildPatientInBedTexture } from '../art/characterArt';
import { Character } from '../entities/Character';
import { Player } from '../entities/Player';
import { Controls, OPPOSITE } from '../systems/Controls';
import { DIALOGUE_SCREEN_HEIGHT, type DialogueLine } from '../systems/DialogueBox';
import { runOverScene, startEncounter } from '../systems/encounter';
import { GridMap, TILE, type SpawnObject } from '../systems/GridMap';
import { ShiftState } from '../systems/ShiftState';
import type { HudScene } from './HudScene';
import type { SummarySceneData } from './SummaryScene';

export interface FloorSceneData {
  /** Shift file id (content/shifts/<id>.json); defaults to settings.startShift. */
  shiftId?: string;
}

/** Someone the player can talk to by facing them and pressing Space/Enter. */
interface Interactable {
  name: string;
  tiles: { x: number; y: number }[];
  alert: Phaser.GameObjects.Image;
  /** True while the player should come and talk to them (shows the "!" marker). */
  wantsVisit: () => boolean;
  talk: () => Promise<void>;
}

const FACINGS: Facing[] = ['down', 'up', 'left', 'right'];
const asFacing = (v: unknown, fallback: Facing): Facing =>
  FACINGS.includes(v as Facing) ? (v as Facing) : fallback;

/** Turns lines of text into dialogue. Lines written in (parentheses) are narration with no speaker. */
function toLines(texts: string[], speaker: string, values: Record<string, string | number>): DialogueLine[] {
  return texts.map((t) => {
    const text = fill(t, values);
    return text.startsWith('(') ? { text } : { speaker, text };
  });
}

/**
 * A hospital floor during one shift: walk around, see the patients, present them to the attending,
 * get the shift summary. Everything specific (map, attending, their lines, patients) comes from the
 * shift file, so another floor reuses this scene with a different shift id.
 */
export class FloorScene extends Phaser.Scene {
  private shift!: ShiftInfo;
  private lines!: AttendingDialogue;
  private grid!: GridMap;
  private player!: Player;
  private controls!: Controls;
  private hud!: HudScene;
  private state!: ShiftState;
  private interactables: Interactable[] = [];
  private busy = false;
  /** How far (world px) the camera may currently go below the map; grows while dialogue is open. */
  private extraBelow = 0;

  constructor() {
    super('Floor');
  }

  init(data: FloorSceneData): void {
    const id = data?.shiftId ?? settings.startShift;
    const s = shifts[id];
    if (!s) throw new Error(`Shift "${id}" not found in content/shifts/`);
    this.shift = s;
    this.lines = attendingDialogue(s);
  }

  preload(): void {
    this.load.tilemapTiledJSON(this.shift.floor, `assets/maps/${this.shift.floor}.tmj`);
    // texture keys = tileset names inside the map
    this.load.image('hospital-structure', 'assets/tiles/hospital-structure.png');
    this.load.image('hospital-props', 'assets/tiles/hospital-props.png');
  }

  create(): void {
    this.interactables = [];
    this.busy = false;
    this.state = new ShiftState(this.shift);
    this.controls = new Controls(this);
    this.grid = new GridMap(this, this.shift.floor);
    this.grid.addLabels(this, 'Labels');
    buildAlertTexture(this, 'alert');

    const spawns = this.grid.objects('Spawns');
    const playerSpawn = spawns.find((s) => s.type === 'player');
    if (!playerSpawn) throw new Error('Map has no player spawn');
    this.player = new Player(
      this,
      playerAppearance,
      playerSpawn.tileX,
      playerSpawn.tileY,
      asFacing(playerSpawn.props.facing, 'up'),
    );

    for (const s of spawns) {
      if (s.type === 'npc' && s.props.npcId === this.shift.attending.id) this.addAttending(s);
      if (s.type === 'bed') {
        const patient = this.state.patientInRoom(Number(s.props.room));
        if (patient) this.addPatient(s, patient);
      }
    }

    const cam = this.cameras.main;
    cam.setZoom(settings.cameraZoom);
    this.extraBelow = 0;
    this.fitCamera(0);
    cam.startFollow(this.player.sprite, true);
    cam.fadeIn(300, 0, 0, 0);

    this.scene.launch('Hud', { controlsHint: ui.controlsHint });
    this.hud = this.scene.get('Hud') as HudScene;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scene.stop('Hud'));
  }

  update(time: number, delta: number): void {
    const confirm = this.controls.confirmPressed();
    if (!this.hud.dialogue) return; // HUD starts one frame later
    this.refreshMarkers();
    this.fitCamera(delta);

    if (this.hud.dialogue.isOpen) {
      this.hud.setPrompt('');
      if (confirm) this.hud.dialogue.advance();
      return;
    }
    if (this.busy) return;

    this.player.update(time, this.controls, this.grid);
    if (this.player.isMoving) {
      this.hud.setPrompt('');
      return;
    }

    const target = this.facedInteractable();
    this.hud.setPrompt(target ? fill(ui.talkPrompt, { name: target.name }) : '');
    if (target && confirm) {
      this.busy = true;
      target
        .talk()
        .catch((err) => console.error(err))
        .finally(() => (this.busy = false));
    }
  }

  /**
   * Camera limits: the map, plus one tile above (so the objective panel never covers anyone).
   * While the dialogue box is open the camera may also go below the map, so people at the bottom
   * edge stay visible above the box. The limit slides (instead of jumping) when the box opens/closes.
   */
  private fitCamera(delta: number): void {
    const target = this.hud?.dialogue?.isOpen ? Math.ceil(DIALOGUE_SCREEN_HEIGHT / settings.cameraZoom) : 0;
    const step = delta * 0.25; // world px per ms
    const before = this.extraBelow;
    this.extraBelow =
      target > before ? Math.min(target, before + step) : Math.max(target, before - step);
    if (delta > 0 && this.extraBelow === before) return;
    const above = TILE;
    this.cameras.main.setBounds(0, -above, this.grid.widthPx, this.grid.heightPx + above + Math.round(this.extraBelow));
  }

  private facedInteractable(): Interactable | undefined {
    const { x, y } = this.player.facingTile();
    return this.interactables.find((it) => it.tiles.some((t) => t.x === x && t.y === y));
  }

  private makeAlert(x: number, y: number): Phaser.GameObjects.Image {
    const img = this.add.image(x, y, 'alert').setOrigin(0.5, 1).setDepth(9000).setVisible(false);
    this.tweens.add({ targets: img, y: y - 2, duration: 400, yoyo: true, repeat: -1 });
    return img;
  }

  private addAttending(s: SpawnObject): void {
    const info = this.shift.attending;
    const homeFacing = asFacing(s.props.facing, 'down');
    const npc = new Character(this, `char-${info.id}`, toAppearance(info.appearance), s.tileX, s.tileY, homeFacing);
    this.grid.occupy(s.tileX, s.tileY);
    this.interactables.push({
      name: info.shortName,
      tiles: [{ x: s.tileX, y: s.tileY }],
      alert: this.makeAlert(npc.sprite.x, npc.sprite.y - 20),
      wantsVisit: () =>
        !this.state.assigned || this.state.readyToPresent.length > 0 || (this.state.allPresented && !this.state.result),
      talk: async () => {
        npc.face(OPPOSITE[this.player.facing]);
        await this.talkToAttending();
        npc.face(homeFacing);
      },
    });
  }

  /** What happens when the player talks to the attending, depending on how far the shift is. */
  private async talkToAttending(): Promise<void> {
    const { state, lines } = this;
    const info = this.shift.attending;
    const say = (texts: string[], extra: Record<string, string | number> = {}) =>
      this.hud.dialogue.show(
        toLines(texts, info.shortName, {
          student: ui.studentTitle,
          count: state.patients.length,
          remaining: state.remainingRoomsText(),
          ...extra,
        }),
      );

    if (!state.assigned) {
      await say(lines.greeting);
      state.assigned = true;
      return;
    }
    const next = state.readyToPresent[0];
    if (next) {
      const enc = state.encounterFor(next)!;
      const started = enc.data.present.results.length > 0;
      await say(started ? lines.presentResume : lines.presentAsk, { name: next.name });
      await startEncounter({
        scene: this,
        dialogue: this.hud.dialogue,
        patient: next,
        attending: info,
        state: enc,
        track: 'present',
      });
      if (!state.presented(next)) return; // stepped away mid-presentation; pick up next time
      await say(lines.afterPresent, { name: next.name });
      if (state.allPresented) {
        await say(lines.allPresented);
        await this.showSummary();
      }
      return;
    }
    if (state.allPresented) {
      await say(lines.summaryAgain);
      await this.showSummary();
      return;
    }
    await say(lines.reminder);
  }

  /** End-of-shift summary (CES per patient, shift CES, grade). Kept in memory in the shift state. */
  private async showSummary(): Promise<void> {
    const result = this.state.computeResult();
    const data: Omit<SummarySceneData, 'onClose'> = { shift: this.shift, result };
    await runOverScene(this, 'Summary', data);
  }

  private addPatient(s: SpawnObject, patient: PatientInfo): void {
    const key = `patient-${patient.id}`;
    buildPatientInBedTexture(this, key, toAppearance(patient.appearance));
    const x = s.tileX * TILE + TILE / 2;
    const y = s.tileY * TILE;
    this.add.image(x, y, key).setOrigin(0.5, 0).setDepth(y + s.tileH * TILE);

    const tiles: { x: number; y: number }[] = [];
    for (let dy = 0; dy < s.tileH; dy++) for (let dx = 0; dx < s.tileW; dx++) tiles.push({ x: s.tileX + dx, y: s.tileY + dy });

    this.interactables.push({
      name: patient.name,
      tiles,
      alert: this.makeAlert(x, y + 2),
      wantsVisit: () => this.state.assigned && !this.state.caseFinished(patient),
      talk: async () => {
        const values = { name: patient.name, attending: this.shift.attending.shortName };
        const encounter = {
          scene: this,
          dialogue: this.hud.dialogue,
          patient,
          attending: this.shift.attending,
          state: this.state.encounterFor(patient),
        };
        if (!this.state.assigned) {
          await this.hud.dialogue.show(toLines(ui.patientBeforeAssigned, patient.name, values));
        } else if (!this.state.hasSeen(patient.id)) {
          await this.hud.dialogue.show(toLines([patient.greeting], patient.name, values));
          await startEncounter(encounter);
          this.state.markSeen(patient.id);
        } else if (encounter.state) {
          // patients with a case: reopen the chart where the player left off
          await startEncounter(encounter);
        } else {
          await this.hud.dialogue.show(toLines([patient.afterEncounter], patient.name, values));
        }
      },
    });
  }

  /** "!" over whoever the player should talk to next, plus the objective text in the corner. */
  private refreshMarkers(): void {
    const { state } = this;
    const attending = this.shift.attending.shortName;
    for (const it of this.interactables) {
      const show = it.wantsVisit();
      if (it.alert.visible !== show) it.alert.setVisible(show);
    }
    let objective: string;
    if (!state.assigned) objective = fill(ui.objectiveStart, { attending });
    else if (state.result) objective = fill(ui.objectiveShiftDone, { ces: state.result.ces, grade: state.result.grade });
    else if (state.allPresented) objective = fill(ui.objectiveSummary, { attending });
    else if (state.allFinished) objective = fill(ui.objectiveDone, { attending });
    else {
      const total = state.patients.length;
      objective = fill(ui.objective, { seen: state.finishedCount, presented: state.presentedCount, total });
      const ready = state.readyToPresent[0];
      if (ready) objective += `\n${fill(ui.objectivePresent, { name: ready.name, attending })}`;
    }
    this.hud.setObjective(objective);
  }
}
