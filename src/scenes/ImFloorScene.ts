import * as Phaser from 'phaser';
import {
  attendingDialogue,
  fill,
  floorNpcs,
  floorObjects,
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

/** Someone (or something) the player can talk to or look at by facing it and pressing Space/Enter. */
interface Interactable {
  name: string;
  tiles: { x: number; y: number }[];
  /** "!" marker; people the player must visit have one, flavor objects don't. */
  alert?: Phaser.GameObjects.Image;
  /** True while the player should come and talk to them (shows the "!" marker). */
  wantsVisit: () => boolean;
  /** 'look' for objects (changes the on-screen prompt). */
  verb?: 'talk' | 'look';
  talk: () => Promise<void>;
}

/** Tiles covered by a map object (people and objects can be more than one tile, e.g. across a counter). */
const tilesOf = (s: SpawnObject) => {
  const tiles: { x: number; y: number }[] = [];
  for (let dy = 0; dy < s.tileH; dy++) for (let dx = 0; dx < s.tileW; dx++) tiles.push({ x: s.tileX + dx, y: s.tileY + dy });
  return tiles;
};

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
  /** How many times each kind of object has been looked at (picks the next joke). */
  private objectLooks: Record<string, number> = {};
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
    this.objectLooks = {};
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
      else if (s.type === 'npc') this.addNpc(s);
      if (s.type === 'object') this.addObject(s);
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
    const prompt = target?.verb === 'look' ? ui.lookPrompt : ui.talkPrompt;
    this.hud.setPrompt(target ? fill(prompt, { name: target.name }) : '');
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

    const tiles = tilesOf(s);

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

  /** Other people on the floor (content/dialogue/npcs.json): each talk shows their next set of lines. */
  private addNpc(s: SpawnObject): void {
    const id = String(s.props.npcId);
    const info = floorNpcs[id];
    if (!info) {
      console.warn(`Map npc "${id}" has no entry in content/dialogue/npcs.json`);
      return;
    }
    const homeFacing = asFacing(s.props.facing, 'down');
    const npc = new Character(this, `char-${id}`, toAppearance(info.appearance), s.tileX, s.tileY, homeFacing);
    this.grid.occupy(s.tileX, s.tileY);
    let next = 0;
    this.interactables.push({
      name: info.name,
      tiles: tilesOf(s),
      wantsVisit: () => false,
      talk: async () => {
        const values = { student: ui.studentTitle, attending: shift.attending.shortName };
        npc.face(OPPOSITE[this.player.facing]);
        let lines: string[];
        if (!this.state.assigned && info.beforeAssigned) lines = info.beforeAssigned;
        else {
          lines = info.lines[next % info.lines.length] ?? [];
          next++;
        }
        await this.hud.dialogue.show(toLines(lines, info.name, values));
        npc.face(homeFacing);
      },
    });
  }

  /** Things to look at (content/dialogue/objects.json): each look shows the next set of lines. */
  private addObject(s: SpawnObject): void {
    const id = String(s.props.objectId);
    const info = floorObjects[id];
    if (!info) {
      console.warn(`Map object "${id}" has no entry in content/dialogue/objects.json`);
      return;
    }
    // objects with the same id (e.g. every desk computer) share one place in the joke rotation
    this.objectLooks[id] ??= 0;
    this.interactables.push({
      name: info.name,
      tiles: tilesOf(s),
      verb: 'look',
      wantsVisit: () => false,
      talk: async () => {
        const n = this.objectLooks[id]++;
        await this.hud.dialogue.show(toLines(info.lines[n % info.lines.length] ?? [], info.name, {}));
      },
    });
  }

  /** "!" over whoever the player should talk to next, plus the objective text in the corner. */
  private refreshMarkers(): void {
    const { state } = this;
    const attending = shift.attending.shortName;
    for (const it of this.interactables) {
      if (!it.alert) continue;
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
