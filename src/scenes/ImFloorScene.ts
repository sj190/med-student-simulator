import * as Phaser from 'phaser';
import {
  attendingDialogue,
  fill,
  playerAppearance,
  settings,
  shift,
  toAppearance,
  ui,
  type Facing,
  type PatientInfo,
} from '../content';
import { buildAlertTexture, buildPatientInBedTexture } from '../art/characterArt';
import { Character } from '../entities/Character';
import { Player } from '../entities/Player';
import { Controls, OPPOSITE } from '../systems/Controls';
import { DIALOGUE_SCREEN_HEIGHT, type DialogueLine } from '../systems/DialogueBox';
import { startEncounter } from '../systems/encounter';
import { GridMap, TILE, type SpawnObject } from '../systems/GridMap';
import { ShiftState } from '../systems/ShiftState';
import type { HudScene } from './HudScene';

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

/** The Internal Medicine inpatient floor: walk around, talk to the attending and the patients. */
export class ImFloorScene extends Phaser.Scene {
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
    super('ImFloor');
  }

  preload(): void {
    this.load.tilemapTiledJSON('im-floor', 'assets/maps/im-floor.tmj');
    // texture keys = tileset names inside the map
    this.load.image('hospital-structure', 'assets/tiles/hospital-structure.png');
    this.load.image('hospital-props', 'assets/tiles/hospital-props.png');
  }

  create(): void {
    this.interactables = [];
    this.busy = false;
    this.state = new ShiftState(shift);
    this.controls = new Controls(this);
    this.grid = new GridMap(this, 'im-floor');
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
      if (s.type === 'npc' && s.props.npcId === shift.attending.id) this.addAttending(s);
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
    const info = shift.attending;
    const homeFacing = asFacing(s.props.facing, 'down');
    const npc = new Character(this, `char-${info.id}`, toAppearance(info.appearance), s.tileX, s.tileY, homeFacing);
    this.grid.occupy(s.tileX, s.tileY);
    const values = () => ({
      student: ui.studentTitle,
      count: this.state.patients.length,
      remaining: this.state.remainingRoomsText(),
    });
    this.interactables.push({
      name: info.shortName,
      tiles: [{ x: s.tileX, y: s.tileY }],
      alert: this.makeAlert(npc.sprite.x, npc.sprite.y - 20),
      wantsVisit: () => !this.state.assigned || this.state.allSeen,
      talk: async () => {
        npc.face(OPPOSITE[this.player.facing]);
        if (!this.state.assigned) {
          await this.hud.dialogue.show(toLines(attendingDialogue.greeting, info.shortName, values()));
          this.state.assigned = true;
        } else if (!this.state.allSeen) {
          await this.hud.dialogue.show(toLines(attendingDialogue.reminder, info.shortName, values()));
        } else {
          await this.hud.dialogue.show(toLines(attendingDialogue.allSeen, info.shortName, values()));
        }
        npc.face(homeFacing);
      },
    });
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
      wantsVisit: () => this.state.assigned && !this.state.hasSeen(patient.id),
      talk: async () => {
        const values = { name: patient.name, attending: shift.attending.shortName };
        const encounter = { scene: this, dialogue: this.hud.dialogue, patient, state: this.state.encounterFor(patient) };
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
    const attending = shift.attending.shortName;
    for (const it of this.interactables) {
      const show = it.wantsVisit();
      if (it.alert.visible !== show) it.alert.setVisible(show);
    }
    const objective = !state.assigned
      ? fill(ui.objectiveStart, { attending })
      : state.allSeen
        ? fill(ui.objectiveDone, { attending })
        : fill(ui.objective, { seen: state.seenCount, total: state.patients.length });
    this.hud.setObjective(objective);
  }
}
