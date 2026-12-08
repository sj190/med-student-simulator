import * as Phaser from 'phaser';
import {
  attendingDialogue,
  countText,
  fill,
  floors,
  playerAppearance,
  settings,
  toAppearance,
  ui,
  type AttendingDialogue,
  type Facing,
  type FloorInfo,
  type PatientInfo,
} from '../content';
import { buildAlertTexture, buildPatientInBedTexture } from '../art/characterArt';
import { Character } from '../entities/Character';
import { Player } from '../entities/Player';
import { drawShift, poolFor, type Bed } from '../systems/casePool';
import { Controls, OPPOSITE } from '../systems/Controls';
import { DIALOGUE_SCREEN_HEIGHT, type DialogueLine } from '../systems/DialogueBox';
import { runOverScene, startEncounter } from '../systems/encounter';
import { GridMap, TILE, type SpawnObject } from '../systems/GridMap';
import { floorProgress, progress, type FloorProgress } from '../systems/progress';
import { ShiftState } from '../systems/ShiftState';
import type { ElevatorSceneData } from './ElevatorScene';
import type { HudScene } from './HudScene';
import type { SummarySceneData } from './SummaryScene';

export interface FloorSceneData {
  /** Floor id (content/floors/<id>.json); defaults to settings.startFloor. */
  floorId?: string;
  /** Where the player appears: the map's "start" spawn (new game) or in front of the elevator. */
  arrival?: 'start' | 'elevator';
}

/** Someone or something the player can use by facing it and pressing Space/Enter. */
interface Interactable {
  tiles: { x: number; y: number }[];
  /** "SPACE: talk to Dr. Hale" */
  prompt: string;
  alert?: Phaser.GameObjects.Image;
  /** True while the player should come and talk to them (shows the "!" marker). */
  wantsVisit: () => boolean;
  use: () => Promise<void>;
}

/** A patient lying in a bed during a shift (removed when the shift ends). */
interface BedPatient {
  image: Phaser.GameObjects.Image;
  interactable: Interactable;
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
 * Any hospital floor: walk around, check in with the attending to start a shift (10 patients drawn
 * from the floor's case pool), see the patients, present them, get the shift summary, ride the
 * elevator. Everything specific (map, attending, lines, case pool) comes from content/floors/<id>.json,
 * so every floor uses this one scene.
 */
export class FloorScene extends Phaser.Scene {
  private floor!: FloorInfo;
  private arrival: 'start' | 'elevator' = 'start';
  private lines!: AttendingDialogue;
  private grid!: GridMap;
  private player!: Player;
  private controls!: Controls;
  private hud!: HudScene;
  private interactables: Interactable[] = [];
  private beds: (Bed & { spawn: SpawnObject })[] = [];
  private bedPatients: BedPatient[] = [];
  private busy = false;
  private bannerShown = false;
  /** How far (world px) the camera may currently go below the map; grows while dialogue is open. */
  private extraBelow = 0;

  constructor() {
    super('Floor');
  }

  private get fp(): FloorProgress {
    return floorProgress(this.floor.id);
  }

  /** The shift running on this floor (undefined if none, or if the last one is over). */
  private get shift(): ShiftState | undefined {
    const s = this.fp.shift;
    return s && !s.over ? s : undefined;
  }

  init(data: FloorSceneData): void {
    const id = data?.floorId ?? settings.startFloor;
    const f = floors[id];
    if (!f) throw new Error(`Floor "${id}" not found in content/floors/`);
    this.floor = f;
    this.arrival = data?.arrival ?? 'start';
    this.lines = attendingDialogue(f);
  }

  preload(): void {
    const key = this.floor.map;
    // Each tileset named in the map is loaded from public/assets/tiles/<name>.png (key = its name).
    const loadTilesets = () => {
      const data = this.cache.tilemap.get(key)?.data as { tilesets?: { name: string }[] } | undefined;
      for (const ts of data?.tilesets ?? []) {
        if (!this.textures.exists(ts.name)) this.load.image(ts.name, `assets/tiles/${ts.name}.png`);
      }
    };
    if (this.cache.tilemap.exists(key)) loadTilesets();
    else {
      this.load.once(`filecomplete-tilemapJSON-${key}`, loadTilesets);
      this.load.tilemapTiledJSON(key, `assets/maps/${key}.tmj`);
    }
  }

  create(): void {
    this.interactables = [];
    this.bedPatients = [];
    this.busy = false;
    this.bannerShown = false;
    this.controls = new Controls(this);
    this.grid = new GridMap(this, this.floor.map);
    this.grid.addLabels(this, 'Labels');
    buildAlertTexture(this, 'alert');

    const spawns = this.grid.objects('Spawns');
    const spawnName = this.arrival === 'elevator' ? 'elevator' : 'start';
    const playerSpawn =
      spawns.find((s) => s.type === 'player' && s.name === spawnName) ?? spawns.find((s) => s.type === 'player');
    if (!playerSpawn) throw new Error(`Map ${this.floor.map} has no player spawn`);
    this.player = new Player(this, playerAppearance, playerSpawn.tileX, playerSpawn.tileY, asFacing(playerSpawn.props.facing, 'up'));

    this.beds = spawns
      .filter((s) => s.type === 'bed')
      .map((s) => ({ spawn: s, bed: Number(s.props.bed), place: String(s.props.place ?? `Bed ${s.props.bed}`) }))
      .sort((a, b) => a.bed - b.bed);
    for (const s of spawns) {
      if (s.type === 'npc' && s.props.npcId === this.floor.attending.id) this.addAttending(s);
      if (s.type === 'elevator') this.addElevator(s);
    }
    this.fillBeds();

    const cam = this.cameras.main;
    cam.setZoom(settings.cameraZoom);
    this.extraBelow = 0;
    this.fitCamera(0);
    cam.startFollow(this.player.sprite, true);
    cam.fadeIn(300, 0, 0, 0);

    this.scene.launch('Hud', { controlsHint: this.arrival === 'start' ? ui.controlsHint : undefined });
    this.hud = this.scene.get('Hud') as HudScene;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scene.stop('Hud'));
  }

  update(time: number, delta: number): void {
    const confirm = this.controls.confirmPressed();
    if (!this.hud.dialogue) return; // HUD starts one frame later
    if (!this.bannerShown) {
      this.bannerShown = true;
      this.hud.dialogue.setChoiceHint(ui.choiceHint);
      this.hud.showBanner(fill(ui.floorBanner, { level: this.floor.level, name: this.floor.name }), this.floor.accent);
    }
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
    this.hud.setPrompt(target ? target.prompt : '');
    if (target && confirm) {
      this.busy = true;
      target
        .use()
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

  private tilesOf(s: SpawnObject): { x: number; y: number }[] {
    const tiles: { x: number; y: number }[] = [];
    for (let dy = 0; dy < s.tileH; dy++) for (let dx = 0; dx < s.tileW; dx++) tiles.push({ x: s.tileX + dx, y: s.tileY + dy });
    return tiles;
  }

  // ---------------------------------------------------------------------------------------------
  // Attending
  // ---------------------------------------------------------------------------------------------

  private addAttending(s: SpawnObject): void {
    const info = this.floor.attending;
    const homeFacing = asFacing(s.props.facing, 'down');
    const npc = new Character(this, `char-${this.floor.id}-${info.id}`, toAppearance(info.appearance), s.tileX, s.tileY, homeFacing);
    this.grid.occupy(s.tileX, s.tileY);
    this.interactables.push({
      tiles: [{ x: s.tileX, y: s.tileY }],
      prompt: fill(ui.talkPrompt, { name: info.shortName }),
      alert: this.makeAlert(npc.sprite.x, npc.sprite.y - 20),
      wantsVisit: () => {
        const shift = this.shift;
        if (shift) return shift.readyToPresent.length > 0;
        return !this.fp.met || poolFor(this.floor).length > 0;
      },
      use: async () => {
        npc.face(OPPOSITE[this.player.facing]);
        await this.talkToAttending();
        npc.face(homeFacing);
      },
    });
  }

  private say(texts: string[], extra: Record<string, string | number> = {}): Promise<void> {
    return this.hud.dialogue.show(toLines(texts, this.floor.attending.shortName, this.values(extra)));
  }

  private ask(texts: string[], options: string[], cancel: number, extra: Record<string, string | number> = {}): Promise<number> {
    return this.hud.dialogue.choose(toLines(texts, this.floor.attending.shortName, this.values(extra)), options, cancel);
  }

  private values(extra: Record<string, string | number>): Record<string, string | number> {
    const shift = this.shift;
    return {
      student: ui.studentTitle,
      patients: countText(shift?.casePatients.length ?? 0, ui.patient, ui.patients),
      remaining: shift?.remainingText() ?? '',
      done: countText(shift?.finishedCount ?? 0, ui.patient, ui.patients),
      ...extra,
    };
  }

  /** What happens when the player talks to the attending, depending on how far the shift is. */
  private async talkToAttending(): Promise<void> {
    const { lines, fp } = this;
    const shift = this.shift;
    const c = ui.choices;

    if (!shift) {
      if (!fp.met) {
        await this.say(lines.greeting);
        fp.met = true;
        await this.startShift();
        return;
      }
      if (poolFor(this.floor).length === 0) {
        await this.say(lines.noCases);
        return;
      }
      const last = fp.shift?.result ? fp.shift : undefined;
      const options = last ? [c.newShift, c.lastSummary, c.notNow] : [c.newShift, c.notNow];
      const pick = await this.ask(lines.newShiftAsk, options, options.length - 1);
      if (pick === 0) await this.startShift();
      else if (last && pick === 1) {
        await this.say(lines.summaryAgain);
        await this.showSummary(last);
      }
      return;
    }

    const next = shift.readyToPresent[0];
    if (next) {
      const enc = shift.encounterFor(next)!;
      const started = enc.data.present.results.length > 0;
      const options = [fill(c.present, { name: next.name }), c.endEarly, c.notNow];
      const pick = await this.ask(started ? lines.presentResume : lines.presentAsk, options, 2, { name: next.name });
      if (pick === 1) {
        await this.offerEndEarly(shift);
        return;
      }
      if (pick !== 0) return;
      await startEncounter({
        scene: this,
        dialogue: this.hud.dialogue,
        patient: next,
        attending: this.floor.attending,
        state: enc,
        track: 'present',
      });
      if (!shift.presented(next)) return; // stepped away mid-presentation; pick up next time
      await this.say(lines.afterPresent, { name: next.name });
      if (shift.allPresented) {
        await this.say(lines.allPresented);
        this.endShift(false);
        await this.showSummary(shift);
      }
      return;
    }

    // nothing to present yet: remind, and offer to end the shift early
    const pick = await this.ask(lines.reminder, [c.keepWorking, c.endEarly], 0);
    if (pick === 1) await this.offerEndEarly(shift);
  }

  /** "End the shift?" with the attending's confirmation; grades the patients finished so far. */
  private async offerEndEarly(shift: ShiftState): Promise<void> {
    const { lines } = this;
    const c = ui.choices;
    const done = shift.finishedCount;
    const confirm = await this.ask(done ? lines.endEarlyConfirm : lines.endEarlyNone, [c.confirmEnd, c.cancelEnd], 1);
    if (confirm !== 0) return;
    this.endShift(true);
    if (done) {
      await this.say(lines.endedEarly);
      await this.showSummary(shift);
    } else {
      await this.say(lines.endedEarlyNone);
    }
  }

  /** Draws 10 patients from the floor's case pool into the beds and tells the student about them. */
  private async startShift(): Promise<void> {
    if (poolFor(this.floor).length === 0) {
      await this.say(this.lines.noCases);
      return;
    }
    const fp = this.fp;
    fp.shiftsStarted++;
    const info = drawShift(this.floor, this.beds, progress.history, fp.shiftsStarted);
    fp.shift = new ShiftState(info);
    this.fillBeds();
    await this.say(this.lines.shiftStart);
  }

  /** Ends the shift (works out the result) and empties the beds. */
  private endShift(early: boolean): void {
    const shift = this.shift;
    if (!shift) return;
    this.fp.results.push(shift.finish(early));
    this.fillBeds();
  }

  /** Shift summary (CES per patient, shift CES, grade). */
  private async showSummary(shift: ShiftState): Promise<void> {
    if (!shift.result) return;
    const data: Omit<SummarySceneData, 'onClose'> = { shift: shift.info, result: shift.result };
    await runOverScene(this, 'Summary', data);
  }

  // ---------------------------------------------------------------------------------------------
  // Elevator
  // ---------------------------------------------------------------------------------------------

  private addElevator(s: SpawnObject): void {
    this.interactables.push({
      tiles: this.tilesOf(s),
      prompt: ui.elevatorPrompt,
      wantsVisit: () => false,
      use: async () => {
        const result: ElevatorSceneData['result'] = {};
        const data: Omit<ElevatorSceneData, 'onClose'> = { currentFloorId: this.floor.id, result };
        await runOverScene(this, 'Elevator', data);
        if (!result.floorId) return;
        const cam = this.cameras.main;
        cam.resetFX();
        cam.fadeOut(1, 16, 20, 31);
        const next: FloorSceneData = { floorId: result.floorId, arrival: 'elevator' };
        this.scene.restart(next);
      },
    });
  }

  // ---------------------------------------------------------------------------------------------
  // Patients
  // ---------------------------------------------------------------------------------------------

  /**
   * Puts the shift's patients in their beds (or empties the beds when no shift is running). A floor with
   * no cases at all shows "case coming soon" patients so it doesn't look empty.
   */
  private fillBeds(): void {
    for (const bp of this.bedPatients) {
      bp.image.destroy();
      bp.interactable.alert?.destroy();
      this.interactables = this.interactables.filter((it) => it !== bp.interactable);
    }
    this.bedPatients = [];
    const shift = this.shift;
    let patients: PatientInfo[] = [];
    if (shift) patients = shift.patients;
    else if (poolFor(this.floor).length === 0) patients = drawShift(this.floor, this.beds, progress.history, 0).patients;
    for (const p of patients) {
      const bed = this.beds.find((b) => b.bed === p.bed);
      if (bed) this.addPatient(bed.spawn, p, shift);
    }
  }

  private addPatient(s: SpawnObject, patient: PatientInfo, shift: ShiftState | undefined): void {
    const key = `patient-${patient.id}`;
    buildPatientInBedTexture(this, key, toAppearance(patient.appearance));
    const x = s.tileX * TILE + TILE / 2;
    const y = s.tileY * TILE;
    const image = this.add.image(x, y, key).setOrigin(0.5, 0).setDepth(y + s.tileH * TILE);

    const interactable: Interactable = {
      tiles: this.tilesOf(s),
      prompt: fill(ui.talkPrompt, { name: patient.name }),
      alert: this.makeAlert(x, y + 2),
      wantsVisit: () => !!shift && !shift.over && !!patient.caseId && !shift.caseFinished(patient),
      use: async () => {
        const values = { name: patient.name, attending: this.floor.attending.shortName };
        const encounter = {
          scene: this,
          dialogue: this.hud.dialogue,
          patient,
          attending: this.floor.attending,
          state: shift?.encounterFor(patient),
        };
        const firstTalk = !shift || !shift.hasSeen(patient.id);
        if (firstTalk) await this.hud.dialogue.show(toLines([patient.greeting], patient.name, values));
        if (shift && patient.caseId) progress.history.markSeen(patient.caseId);
        shift?.markSeen(patient.id);
        await startEncounter(encounter); // patients without a case show the "case coming soon" note
      },
    };
    this.interactables.push(interactable);
    this.bedPatients.push({ image, interactable });
  }

  /** "!" over whoever the player should talk to next, plus the objective text in the corner. */
  private refreshMarkers(): void {
    const attending = this.floor.attending.shortName;
    for (const it of this.interactables) {
      if (!it.alert) continue;
      const show = it.wantsVisit();
      if (it.alert.visible !== show) it.alert.setVisible(show);
    }
    const shift = this.shift;
    let objective: string;
    if (shift) {
      if (shift.allFinished) objective = fill(ui.objectiveDone, { attending });
      else {
        const total = shift.casePatients.length;
        objective = fill(ui.objective, { seen: shift.finishedCount, presented: shift.presentedCount, total });
      }
      const ready = shift.readyToPresent[0];
      if (ready) objective += `\n${fill(ui.objectivePresent, { name: ready.name, attending })}`;
    } else if (!this.fp.met) objective = fill(ui.objectiveStart, { attending });
    else if (poolFor(this.floor).length === 0) objective = ui.objectiveNoCases;
    else {
      const r = this.fp.shift?.result;
      objective = '';
      if (r) objective = r.patients.length ? fill(ui.objectiveShiftDone, { ces: r.ces, grade: r.grade }) : ui.objectiveShiftEnded;
      objective += `${objective ? '\n' : ''}${fill(ui.objectiveNoShift, { attending })}`;
    }
    const header = fill(ui.floorHeader, { name: this.floor.name, level: this.floor.level });
    this.hud.setObjective(`${header}\n${objective}`);
  }
}
