import * as Phaser from 'phaser';
import {
  attendingDialogue,
  countText,
  elevatorFloors,
  fill,
  floors,
  isWard,
  levelText,
  settings,
  studyText,
  toAppearance,
  ui,
  worldText,
  type AttendingDialogue,
  type Facing,
  type FloorInfo,
  type PatientInfo,
  type WardFloor,
  type WorldText,
} from '../content';
import { eventById, eventText } from '../content/events';
import { buildAlertTexture, buildPatientInBedTexture } from '../art/character';
import { Character } from '../entities/Character';
import { Player } from '../entities/Player';
import { Walker, routeFrom } from '../entities/Walker';
import { drawShift, poolFor, type Bed } from '../systems/casePool';
import { Controls, OPPOSITE, STEP } from '../systems/Controls';
import { enteredFloor, saves } from '../systems/saves';
import { DIALOGUE_SCREEN_HEIGHT, type DialogueLine } from '../systems/DialogueBox';
import { runOverScene, startEncounter } from '../systems/encounter';
import { GridMap, PX, TILE, type SpawnObject } from '../systems/GridMap';
import { UI_ZOOM } from '../systems/view';
import { floorProgress, playerLook, progress, type FloorProgress } from '../systems/progress';
import { RandomEvents } from '../systems/randomEvents';
import { ShiftState } from '../systems/ShiftState';
import { runStudySession } from '../systems/study';
import type { StudyMenuSceneData } from './StudyMenuScene';
import type { ElevatorSceneData } from './ElevatorScene';
import type { HudScene } from './HudScene';
import type { SummarySceneData } from './SummaryScene';

export interface FloorSceneData {
  /** Floor id (content/floors/<id>.json); defaults to settings.startFloor. */
  floorId?: string;
  /**
   * Which player spawn in the map to appear at: "start" (new game), "elevator" (stepping out of the
   * elevator) or the spawn named by the door you came through (e.g. "from-lobby").
   */
  arrival?: string;
}

/** Someone or something the player can use by facing it and pressing Space/Enter. */
interface Interactable {
  /** True if this thing stands on tile (x, y). */
  at: (x: number, y: number) => boolean;
  /** "SPACE: talk to Dr. Hale" */
  prompt: string;
  alert?: Phaser.GameObjects.Image;
  /** True while the player should come and talk to them (shows the "!" marker). */
  wantsVisit: () => boolean;
  use: () => Promise<void>;
}

/** A doorway to another map: stepping onto it takes you there. */
interface Exit {
  tiles: { x: number; y: number }[];
  to: string;
  arrival: string;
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
    return text.startsWith('(') || !speaker ? { text } : { speaker, text };
  });
}

const onTiles = (tiles: { x: number; y: number }[]) => (x: number, y: number) =>
  tiles.some((t) => t.x === x && t.y === y);

/**
 * Any place in the game world: a hospital floor, the lobby or the campus. On a ward you check in with
 * the attending to start a shift (10 patients drawn from the floor's case pool), see the patients,
 * present them and get the shift summary. Every map can also have people who work there, things to
 * look at, the elevator and doors to other maps. Everything specific comes from
 * content/floors/<id>.json, content/dialogue/<id>-world.json and the map, so every place uses this one scene.
 */
export class FloorScene extends Phaser.Scene {
  private floor!: FloorInfo;
  /** Set when this floor runs shifts (it has an attending and a case pool). */
  private ward?: WardFloor;
  private arrival = 'start';
  private lines?: AttendingDialogue;
  private world!: WorldText;
  private grid!: GridMap;
  private player!: Player;
  private controls!: Controls;
  private hud!: HudScene;
  private interactables: Interactable[] = [];
  private walkers: Walker[] = [];
  private exits: Exit[] = [];
  /** Who is who among the walkers (random encounters can happen to them). */
  private people = new Map<string, Walker>();
  /** Random encounters (public areas only). */
  private encounters?: RandomEvents;
  private lastTile = '';
  private beds: (Bed & { spawn: SpawnObject })[] = [];
  private bedPatients: BedPatient[] = [];
  private busy = false;
  private leaving = false;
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
    this.ward = isWard(f) ? f : undefined;
    this.arrival = data?.arrival ?? 'start';
    this.lines = this.ward ? attendingDialogue(this.ward) : undefined;
    this.world = worldText(f.id);
  }

  preload(): void {
    const key = this.floor.map;
    // Each tileset named in the map is loaded from public/assets/tiles/<name>.png (key = its name).
    const loadTilesets = () => {
      const data = this.cache.tilemap.get(key)?.data as { tilesets?: { name: string }[] } | undefined;
      for (const ts of data?.tilesets ?? []) {
        if (!this.textures.exists(ts.name)) this.load.image(ts.name, `assets/tiles/${ts.name}.png?v=${__BUILD__}`);
      }
    };
    if (this.cache.tilemap.exists(key)) loadTilesets();
    else {
      this.load.once(`filecomplete-tilemapJSON-${key}`, loadTilesets);
      this.load.tilemapTiledJSON(key, `assets/maps/${key}.tmj?v=${__BUILD__}`);
    }
  }

  create(): void {
    enteredFloor(this.floor.id); // the game reopens here next time
    this.interactables = [];
    this.walkers = [];
    this.exits = [];
    this.people.clear();
    this.encounters = undefined;
    this.bedPatients = [];
    this.beds = [];
    this.busy = false;
    this.leaving = false;
    this.bannerShown = false;
    this.controls = new Controls(this);
    this.grid = new GridMap(this, this.floor.map);
    this.grid.addLabels(this, 'Labels');
    buildAlertTexture(this, 'alert');

    const spawns = this.grid.objects('Spawns');
    const playerSpawn =
      spawns.find((s) => s.type === 'player' && s.name === this.arrival) ??
      spawns.find((s) => s.type === 'player' && s.name === 'start') ??
      spawns.find((s) => s.type === 'player');
    if (!playerSpawn) throw new Error(`Map ${this.floor.map} has no player spawn`);
    this.player = new Player(this, playerLook(), playerSpawn.tileX, playerSpawn.tileY, asFacing(playerSpawn.props.facing, 'up'));
    this.lastTile = `${this.player.tileX},${this.player.tileY}`;

    if (this.ward) {
      this.beds = spawns
        .filter((s) => s.type === 'bed')
        .map((s) => ({ spawn: s, bed: Number(s.props.bed), place: String(s.props.place ?? `Bed ${s.props.bed}`) }))
        .sort((a, b) => a.bed - b.bed);
    }
    for (const s of spawns) {
      if (this.ward && s.type === 'npc' && s.props.npcId === this.ward.attending.id) this.addAttending(s, this.ward);
      if (s.type === 'elevator') this.addElevator(s);
      if (s.type === 'person') this.addPerson(s);
      if (s.type === 'look') this.addThing(s);
      if (s.type === 'station' && this.floor.kind === 'study') this.addStation(s);
      if (s.type === 'exit') this.exits.push({ tiles: this.tilesOf(s), to: String(s.props.to), arrival: String(s.props.arrival ?? 'start') });
    }
    if (this.ward) this.fillBeds();
    else this.addEvents(spawns);

    const cam = this.cameras.main;
    cam.setZoom(settings.cameraZoom);
    this.extraBelow = 0;
    this.fitCamera(0);
    cam.startFollow(this.player.sprite, true);
    cam.fadeIn(300, 0, 0, 0);

    this.scene.launch('Hud', { controlsHint: this.arrival === 'start' ? ui.controlsHint : undefined });
    this.hud = this.scene.get('Hud') as HudScene;
    // a new look chosen from the pause menu
    const newLook = () => this.player.setAppearance(playerLook());
    this.game.events.on('look-changed', newLook);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off('look-changed', newLook);
      this.scene.stop('Hud');
    });
  }

  update(time: number, delta: number): void {
    const confirm = this.controls.confirmPressed();
    if (!this.hud.dialogue) return; // HUD starts one frame later
    if (!this.bannerShown) {
      this.bannerShown = true;
      this.hud.dialogue.setChoiceHint(ui.choiceHint);
      this.hud.showBanner(this.placeText(ui.floorBanner, ui.areaBanner), this.floor.accent);
    }
    this.refreshMarkers();
    this.fitCamera(delta);
    for (const w of this.walkers) w.update(time);
    this.encounters?.followAlert();

    if (this.hud.dialogue.isOpen) {
      this.hud.setPrompt('');
      if (confirm) this.hud.dialogue.advance();
      return;
    }
    if (this.busy || this.leaving) return;

    // first what the tile just reached does, then the next step (a held key keeps the player walking)
    if (!this.player.isMoving && this.reachedTile()) return;
    this.player.update(time, this.controls, this.grid);
    if (this.player.isMoving) {
      this.hud.setPrompt('');
      return;
    }
    // a student with a question has walked up to the player
    if (this.encounters?.update(time, true)) {
      this.player.face(this.towards(this.encounters) ?? this.player.facing);
      this.run(() => this.encounters!.use());
      return;
    }

    const target = this.facedInteractable();
    this.hud.setPrompt(target ? target.prompt : '');
    if (target && confirm) this.run(() => target.use());
  }

  /** The player finished a step onto a new tile: a door leads out, or a random encounter starts. true = something happened. */
  private reachedTile(): boolean {
    const here = `${this.player.tileX},${this.player.tileY}`;
    if (here === this.lastTile) return false;
    this.lastTile = here;
    const exit = this.exits.find((e) => e.tiles.some((t) => t.x === this.player.tileX && t.y === this.player.tileY));
    if (exit) {
      this.leave({ floorId: exit.to, arrival: exit.arrival }, 250);
      return true;
    }
    const alert = this.encounters?.step();
    if (!alert) return false;
    this.hud.setPrompt('');
    this.run(() => this.hud.dialogue.show(alert));
    return true;
  }

  // ---- pause menu (src/ui/PauseMenu.ts)

  get canPause(): boolean {
    return !!this.hud?.dialogue && !this.leaving;
  }

  /** Not in the middle of a conversation. */
  get canQuit(): boolean {
    return this.canPause && !this.busy;
  }

  /** Back to the title screen (the game reopens on this floor). */
  quitToTitle(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.encounters?.leave();
    this.hud.setPrompt('');
    saves.saveNow();
    const cam = this.cameras.main;
    cam.resetFX();
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Title'));
    cam.fadeOut(250, 16, 20, 31);
  }

  /** Runs a conversation; the player can't walk or start another until it is over. */
  private run(talk: () => Promise<void>): void {
    this.busy = true;
    talk()
      .catch((err) => console.error(err))
      .finally(() => (this.busy = false));
  }

  /** The direction from the player to someone in the encounter on a neighbouring tile. */
  private towards(ev: RandomEvents): Facing | undefined {
    return FACINGS.find((d) => ev.at(this.player.tileX + STEP[d].dx, this.player.tileY + STEP[d].dy));
  }

  /** "Floor 5 · Internal Medicine" on numbered floors, just "Lobby" / "Campus" elsewhere. */
  private placeText(withLevel: string, withoutLevel: string): string {
    const numbered = this.floor.level !== undefined && !this.floor.levelLabel;
    return fill(numbered ? withLevel : withoutLevel, { level: levelText(this.floor), name: this.floor.name });
  }

  /** Fades out and opens another map (or this one again, at another spot). */
  private leave(next: FloorSceneData, fadeMs: number): void {
    if (this.leaving) return;
    this.leaving = true;
    this.encounters?.leave();
    this.hud.setPrompt('');
    const cam = this.cameras.main;
    cam.resetFX();
    const go = () => this.scene.restart(next);
    if (fadeMs <= 1) {
      cam.fadeOut(1, 16, 20, 31);
      go();
      return;
    }
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, go);
    cam.fadeOut(fadeMs, 16, 20, 31);
  }

  /**
   * Camera limits: the map, plus one tile above (so the objective panel never covers anyone).
   * While the dialogue box is open the camera may also go below the map, so people at the bottom
   * edge stay visible above the box. The limit slides (instead of jumping) when the box opens/closes.
   */
  private fitCamera(delta: number): void {
    const target = this.hud?.dialogue?.isOpen ? Math.ceil((DIALOGUE_SCREEN_HEIGHT * UI_ZOOM) / settings.cameraZoom) : 0;
    const step = delta * 0.25 * PX; // world px per ms
    const before = this.extraBelow;
    this.extraBelow =
      target > before ? Math.min(target, before + step) : Math.max(target, before - step);
    if (delta > 0 && this.extraBelow === before) return;
    const above = TILE;
    this.cameras.main.setBounds(0, -above, this.grid.widthPx, this.grid.heightPx + above + Math.round(this.extraBelow));
  }

  private facedInteractable(): Interactable | undefined {
    const { x, y } = this.player.facingTile();
    return this.interactables.find((it) => it.at(x, y));
  }

  private makeAlert(x: number, y: number): Phaser.GameObjects.Image {
    const img = this.add.image(x, y, 'alert').setOrigin(0.5, 1).setDepth(9000).setVisible(false);
    // bob by moving the drawing's anchor, not its position, so it can follow someone who walks
    this.tweens.add({ targets: img, displayOriginY: img.displayOriginY + 2 * PX, duration: 400, yoyo: true, repeat: -1 });
    return img;
  }

  private tilesOf(s: SpawnObject): { x: number; y: number }[] {
    const tiles: { x: number; y: number }[] = [];
    for (let dy = 0; dy < s.tileH; dy++) for (let dx = 0; dx < s.tileW; dx++) tiles.push({ x: s.tileX + dx, y: s.tileY + dy });
    return tiles;
  }

  private values(extra: Record<string, string | number> = {}): Record<string, string | number> {
    const shift = this.shift;
    return {
      student: ui.studentTitle,
      patients: countText(shift?.casePatients.length ?? 0, ui.patient, ui.patients),
      remaining: shift?.remainingText() ?? '',
      done: countText(shift?.finishedCount ?? 0, ui.patient, ui.patients),
      floor: this.floor.name,
      ...extra,
    };
  }

  // ---------------------------------------------------------------------------------------------
  // People who work here or visit, and things to look at (content/dialogue/<floor>-world.json)
  // ---------------------------------------------------------------------------------------------

  private addPerson(s: SpawnObject): void {
    const id = String(s.props.personId ?? s.name);
    const info = this.world.people[id];
    if (!info) {
      console.warn(`${this.floor.id}: person "${id}" is in the map but not in content/dialogue/${this.floor.id}-world.json`);
      return;
    }
    const walker = new Walker(
      this,
      `char-${this.floor.id}-${id}`,
      toAppearance(info.look),
      s.tileX,
      s.tileY,
      asFacing(s.props.facing, 'down'),
      routeFrom(s.props),
      this.grid,
      () => ({ x: this.player.tileX, y: this.player.tileY }),
    );
    this.walkers.push(walker);
    this.people.set(id, walker);
    // someone behind a counter can be talked to across it (the tile in front of them)
    const across = s.props.counter ? STEP[walker.facing] : undefined;
    const counterX = s.tileX + (across?.dx ?? 0);
    const counterY = s.tileY + (across?.dy ?? 0);
    let said = 0;
    this.interactables.push({
      at: (x, y) => !walker.hidden && ((walker.tileX === x && walker.tileY === y) || (!!across && x === counterX && y === counterY)),
      prompt: fill(ui.talkPrompt, { name: info.name }),
      wantsVisit: () => false,
      use: async () => {
        if (!info.lines.length) return;
        walker.paused = true;
        walker.face(OPPOSITE[this.player.facing]);
        const line = info.lines[said++ % info.lines.length];
        await this.hud.dialogue.show(toLines([line], info.name, this.values()));
        walker.faceHome();
        walker.paused = false;
      },
    });
  }

  private addThing(s: SpawnObject): void {
    const id = String(s.props.lookId ?? s.name);
    const texts = this.world.things[id];
    if (!texts) {
      console.warn(`${this.floor.id}: thing "${id}" is in the map but not in content/dialogue/${this.floor.id}-world.json`);
      return;
    }
    // "{floors}" lists every floor the elevator stops at, top to bottom
    // (no-break spaces keep a floor's number and name on one line when the text wraps)
    const floorList = elevatorFloors.map((f) => `${levelText(f)}\u00a0\u00a0${f.name.replace(/ /g, '\u00a0')}`).join('   ·   ');
    this.interactables.push({
      at: onTiles(this.tilesOf(s)),
      prompt: String(s.props.prompt ?? ui.lookPrompt),
      wantsVisit: () => false,
      use: () => this.hud.dialogue.show(toLines(texts, '', this.values({ floors: floorList }))),
    });
  }

  /** Random encounters: emergencies and curbside consults (content/events/). */
  private addEvents(spawns: SpawnObject[]): void {
    const ev = new RandomEvents({
      scene: this,
      floorId: this.floor.id,
      grid: this.grid,
      spots: spawns.filter((s) => s.type === 'event'),
      dialogue: () => this.hud.dialogue,
      player: this.player,
      person: (id) => this.people.get(id),
      makeAlert: (x, y) => this.makeAlert(x, y),
    });
    this.encounters = ev;
    this.interactables.unshift({
      at: (x, y) => ev.at(x, y),
      get prompt() {
        return ev.prompt;
      },
      wantsVisit: () => true,
      use: () => ev.use(),
    });
  }

  // ---------------------------------------------------------------------------------------------
  // Study stations (the Study Space): open the session menu, then play the chosen cases back to back
  // ---------------------------------------------------------------------------------------------

  private addStation(s: SpawnObject): void {
    const stations = studyText.stations as Record<string, string>;
    this.interactables.push({
      at: onTiles(this.tilesOf(s)),
      prompt: stations[String(s.props.stationId)] ?? stations.computer,
      wantsVisit: () => false,
      use: async () => {
        const result: StudyMenuSceneData['result'] = {};
        await runOverScene(this, 'StudyMenu', { result } satisfies Omit<StudyMenuSceneData, 'onClose'>);
        if (result.setup) await runStudySession(this, this.hud.dialogue, result.setup);
      },
    });
  }

  // ---------------------------------------------------------------------------------------------
  // Attending (wards only)
  // ---------------------------------------------------------------------------------------------

  private addAttending(s: SpawnObject, ward: WardFloor): void {
    const info = ward.attending;
    const homeFacing = asFacing(s.props.facing, 'down');
    const npc = new Character(this, `char-${this.floor.id}-${info.id}`, toAppearance(info.appearance), s.tileX, s.tileY, homeFacing);
    this.grid.occupy(s.tileX, s.tileY);
    this.interactables.push({
      at: onTiles([{ x: s.tileX, y: s.tileY }]),
      prompt: fill(ui.talkPrompt, { name: info.shortName }),
      alert: this.makeAlert(npc.sprite.x, npc.sprite.y - npc.sprite.displayHeight),
      wantsVisit: () => {
        const shift = this.shift;
        if (shift) return shift.readyToPresent.length > 0;
        return !this.fp.met || poolFor(this.floor).length > 0;
      },
      use: async () => {
        npc.face(OPPOSITE[this.player.facing]);
        await this.talkToAttending(ward, this.lines!);
        npc.face(homeFacing);
      },
    });
  }

  private say(texts: string[], extra: Record<string, string | number> = {}): Promise<void> {
    return this.hud.dialogue.show(toLines(texts, this.ward!.attending.shortName, this.values(extra)));
  }

  private ask(texts: string[], options: string[], cancel: number, extra: Record<string, string | number> = {}): Promise<number> {
    return this.hud.dialogue.choose(toLines(texts, this.ward!.attending.shortName, this.values(extra)), options, cancel);
  }

  /** What happens when the player talks to the attending, depending on how far the shift is. */
  private async talkToAttending(ward: WardFloor, lines: AttendingDialogue): Promise<void> {
    const { fp } = this;
    const shift = this.shift;
    const c = ui.choices;

    if (!shift) {
      if (!fp.met) {
        await this.say(lines.greeting);
        fp.met = true;
        await this.startShift(ward, lines);
        return;
      }
      if (poolFor(ward).length === 0) {
        await this.say(lines.noCases);
        return;
      }
      const last = fp.shift?.result ? fp.shift : undefined;
      const options = last ? [c.newShift, c.lastSummary, c.notNow] : [c.newShift, c.notNow];
      const pick = await this.ask(lines.newShiftAsk, options, options.length - 1);
      if (pick === 0) await this.startShift(ward, lines);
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
        await this.offerEndEarly(shift, lines);
        return;
      }
      if (pick !== 0) return;
      await startEncounter({
        scene: this,
        dialogue: this.hud.dialogue,
        patient: next,
        attending: ward.attending,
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
    if (pick === 1) await this.offerEndEarly(shift, lines);
  }

  /** "End the shift?" with the attending's confirmation; grades the patients finished so far. */
  private async offerEndEarly(shift: ShiftState, lines: AttendingDialogue): Promise<void> {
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
  private async startShift(ward: WardFloor, lines: AttendingDialogue): Promise<void> {
    if (poolFor(ward).length === 0) {
      await this.say(lines.noCases);
      return;
    }
    const fp = this.fp;
    fp.shiftsStarted++;
    const info = drawShift(ward, this.beds, progress.history, fp.shiftsStarted);
    fp.shift = new ShiftState(info);
    this.fillBeds();
    await this.say(lines.shiftStart);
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
    this.addFloorDisplay(s);
    this.interactables.push({
      at: onTiles(this.tilesOf(s)),
      prompt: ui.elevatorPrompt,
      wantsVisit: () => false,
      use: async () => {
        const result: ElevatorSceneData['result'] = {};
        const data: Omit<ElevatorSceneData, 'onClose'> = { currentFloorId: this.floor.id, result };
        await runOverScene(this, 'Elevator', data);
        if (!result.floorId) return;
        this.leave({ floorId: result.floorId, arrival: 'elevator' }, 1);
      },
    });
  }

  /** The little lit floor-number display over the elevator doors. */
  private addFloorDisplay(s: SpawnObject): void {
    const level = levelText(this.floor);
    if (!level) return;
    const cx = (s.tileX + s.tileW / 2) * TILE;
    const y = (s.tileY - 1) * TILE + PX;
    const accent = Phaser.Display.Color.HexStringToColor(this.floor.accent).color;
    const w = 14 * PX;
    const g = this.add.graphics().setDepth(-50);
    g.fillStyle(0x10151f, 1).fillRect(cx - w / 2, y, w, 7 * PX);
    g.lineStyle(PX, accent, 1).strokeRect(cx - w / 2 + PX / 2, y + PX / 2, w - PX, 6 * PX);
    this.add
      .text(cx, y + 3.5 * PX, level, { fontFamily: 'monospace', fontSize: `${6 * PX}px`, color: '#ffcf5a', resolution: 2 })
      .setOrigin(0.5)
      .setDepth(-49);
  }

  // ---------------------------------------------------------------------------------------------
  // Patients (wards only)
  // ---------------------------------------------------------------------------------------------

  /**
   * Puts the shift's patients in their beds (or empties the beds when no shift is running). A floor with
   * no cases at all shows "case coming soon" patients so it doesn't look empty.
   */
  private fillBeds(): void {
    const ward = this.ward;
    if (!ward) return;
    for (const bp of this.bedPatients) {
      bp.image.destroy();
      bp.interactable.alert?.destroy();
      this.interactables = this.interactables.filter((it) => it !== bp.interactable);
    }
    this.bedPatients = [];
    const shift = this.shift;
    let patients: PatientInfo[] = [];
    if (shift) patients = shift.patients;
    else if (poolFor(ward).length === 0) patients = drawShift(ward, this.beds, progress.history, 0).patients;
    for (const p of patients) {
      const bed = this.beds.find((b) => b.bed === p.bed);
      if (bed) this.addPatient(bed.spawn, p, shift, ward);
    }
  }

  private addPatient(s: SpawnObject, patient: PatientInfo, shift: ShiftState | undefined, ward: WardFloor): void {
    const key = `patient-${patient.id}`;
    buildPatientInBedTexture(this, key, toAppearance(patient.appearance));
    const x = s.tileX * TILE + TILE / 2;
    const y = s.tileY * TILE;
    const image = this.add.image(x, y, key).setOrigin(0.5, 0).setDepth(y + s.tileH * TILE);

    const interactable: Interactable = {
      at: onTiles(this.tilesOf(s)),
      prompt: fill(ui.talkPrompt, { name: patient.name }),
      alert: this.makeAlert(x, y + 2 * PX),
      wantsVisit: () => !!shift && !shift.over && !!patient.caseId && !shift.caseFinished(patient),
      use: async () => {
        const values = { name: patient.name, attending: ward.attending.shortName };
        const encounter = {
          scene: this,
          dialogue: this.hud.dialogue,
          patient,
          attending: ward.attending,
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
    for (const it of this.interactables) {
      if (!it.alert) continue;
      const show = it.wantsVisit();
      if (it.alert.visible !== show) it.alert.setVisible(show);
    }
    const header = this.placeText(ui.floorHeader, ui.areaHeader);
    const ward = this.ward;
    if (!ward) {
      let objective = this.floor.objective ?? '';
      const last = this.floor.kind === 'study' ? progress.study.last?.result : undefined;
      if (last?.patients.length) objective += `${objective ? '\n' : ''}${fill(studyText.objectiveLast, { ces: last.ces, grade: last.grade })}`;
      const active = progress.events.active;
      if (this.encounters?.objective) objective = this.encounters.objective;
      else if (active && active.floorId !== this.floor.id) {
        const e = eventById(active.id);
        if (e) objective += `${objective ? '\n' : ''}${fill(eventText.objectiveResume, { title: e.title, floor: floors[active.floorId]?.name ?? '' })}`;
      }
      this.hud.setObjective(objective ? `${header}\n${objective}` : header);
      return;
    }
    const attending = ward.attending.shortName;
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
    else if (poolFor(ward).length === 0) objective = ui.objectiveNoCases;
    else {
      const r = this.fp.shift?.result;
      objective = '';
      if (r) objective = r.patients.length ? fill(ui.objectiveShiftDone, { ces: r.ces, grade: r.grade }) : ui.objectiveShiftEnded;
      objective += `${objective ? '\n' : ''}${fill(ui.objectiveNoShift, { attending })}`;
    }
    this.hud.setObjective(`${header}\n${objective}`);
  }
}
