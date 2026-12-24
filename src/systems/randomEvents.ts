// Random encounters: emergencies and curbside consults in the public areas (lobby, campus, Study Space).
// What can happen is data (content/events/, words in content/dialogue/events.json, step counts in
// content/settings.json "events"; see docs/EVENTS.md). This file decides when one starts, puts the
// people and things on the map, and plays the case followed by the follow-up questions.

import type * as Phaser from 'phaser';
import { fill, patientFromCase, settings, toAppearance, type Facing, type PartialAppearance } from '../content';
import { cases } from '../content/catalogs';
import { eventById, events, eventText, handoffFor, type EventInfo, type Pose } from '../content/events';
import { EVENT_PROPS, eventPropTexture } from '../art/eventProps';
import { Walker } from '../entities/Walker';
import type { EncounterFinish } from '../scenes/EncounterScene';
import { sfx } from './Audio';
import { OPPOSITE, STEP } from './Controls';
import type { DialogueBox, DialogueLine } from './DialogueBox';
import { runOverScene } from './encounter';
import { EncounterState } from './EncounterState';
import { TILE, type GridMap, type SpawnObject } from './GridMap';
import { progress } from './progress';
import { caseScore, gradeFor, questionsFor, type Track } from './scoring';

/** What the floor scene lends to the encounters. */
export interface EventHost {
  scene: Phaser.Scene;
  floorId: string;
  grid: GridMap;
  /** the map's "event" objects */
  spots: SpawnObject[];
  dialogue: () => DialogueBox;
  player: { tileX: number; tileY: number; facing: Facing };
  /** the floor's own people, by id (an encounter can happen to one of them) */
  person: (id: string) => Walker | undefined;
  makeAlert: (x: number, y: number) => Phaser.GameObjects.Image;
}

const DIRS: Facing[] = ['down', 'left', 'right', 'up'];

/** Encounter lines: "Name: words" is spoken, "(words)" is narration. */
export function eventLines(texts: string[], values: Record<string, string | number> = {}): DialogueLine[] {
  return texts.map((t) => {
    const text = fill(t, values);
    const m = text.startsWith('(') ? null : /^([^:]{1,40}): (.+)$/s.exec(text);
    return m ? { speaker: m[1], text: m[2] } : { text };
  });
}

const between = ([a, b]: [number, number]) => Math.round(a + Math.random() * (b - a));
const finished = (id: string) => !!progress.events.done[id];

/**
 * The next encounter for a floor: one the student hasn't played yet (at random), else the one played
 * longest ago. undefined = nothing can happen here.
 */
export function pickEvent(floorId: string, rng: () => number = Math.random): EventInfo | undefined {
  const here = events.filter((e) => e.floors.includes(floorId) && cases[e.caseId]);
  const fresh = here.filter((e) => !finished(e.id));
  if (fresh.length) return fresh[Math.floor(rng() * fresh.length)];
  return [...here].sort((a, b) => progress.events.done[a.id].last - progress.events.done[b.id].last)[0];
}

/** The encounter currently on the map (at most one). */
interface Stage {
  event: EventInfo;
  people: Walker[];
  images: Phaser.GameObjects.Image[];
  tiles: { x: number; y: number }[];
  alert?: Phaser.GameObjects.Image;
  /** the person whose place the patient took (hidden meanwhile) */
  borrowed?: Walker;
  /** consult: the student walking up to the player */
  asker?: Walker;
  arrived: boolean;
}

export class RandomEvents {
  private stage?: Stage;
  private nextWalk = 0;

  constructor(private readonly host: EventHost) {
    const ev = progress.events;
    ev.stepsLeft ??= between(settings.events.firstSteps);
    // an encounter that was started here and left halfway is still waiting
    if (ev.active?.floorId === host.floorId) {
      const e = eventById(ev.active.id);
      if (e) this.put(e, true);
    }
  }

  /** The line for the objective panel, if an encounter wants attention. */
  get objective(): string | undefined {
    return this.stage?.event.objective;
  }

  get current(): EventInfo | undefined {
    return this.stage?.event;
  }

  /** Leaving the floor: an encounter nobody started is over, and another comes along soon. */
  leave(): void {
    if (this.stage && !progress.events.active) progress.events.stepsLeft = between(settings.events.firstSteps);
    this.stage = undefined;
  }

  /** The player took a step. Returns the lines to show if an encounter starts now. */
  step(): DialogueLine[] | undefined {
    const ev = progress.events;
    if (!settings.events.on || this.stage || ev.active) return undefined;
    ev.stepsLeft = (ev.stepsLeft ?? between(settings.events.firstSteps)) - 1;
    if (ev.stepsLeft > 0) return undefined;
    const e = pickEvent(this.host.floorId);
    if (!e || !this.put(e, false)) {
      ev.stepsLeft = 10; // no room right now (someone in the way): try again in a moment
      return undefined;
    }
    sfx('encounter-start');
    return eventLines(e.alert);
  }

  /** Starts a given encounter now (testing). */
  force(id: string): DialogueLine[] | undefined {
    const e = eventById(id);
    return e && !this.stage && this.put(e, false) ? eventLines(e.alert) : undefined;
  }

  // ------------------------------------------------------------------ on the map

  private free(x: number, y: number): boolean {
    const p = this.host.player;
    return !this.host.grid.isBlocked(x, y) && !(p.tileX === x && p.tileY === y);
  }

  /** The free tile nearest to (x, y), looking outward up to 3 tiles. */
  private nearest(x: number, y: number): { x: number; y: number } | undefined {
    for (let r = 0; r <= 3; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++)
          if (Math.max(Math.abs(dx), Math.abs(dy)) === r && this.free(x + dx, y + dy)) return { x: x + dx, y: y + dy };
    return undefined;
  }

  private add(id: string, look: PartialAppearance | undefined, x: number, y: number, facing: Facing, pose: Pose = 'stand'): Walker {
    const { scene, grid, player } = this.host;
    const w = new Walker(scene, `char-event-${id}`, toAppearance(look), x, y, facing, { kind: 'stand' }, grid, () => ({ x: player.tileX, y: player.tileY }));
    w.paused = true;
    if (pose !== 'stand') w.setPose(pose);
    return w;
  }

  /** Puts an encounter on the map. false = it doesn't fit right now. */
  private put(e: EventInfo, resumed: boolean): boolean {
    const { scene, floorId, spots, player } = this.host;
    const stage: Stage = { event: e, people: [], images: [], tiles: [], arrived: true };

    if (e.kind === 'consult') {
      const spot = spots.find((s) => s.name === e.spots?.[floorId]);
      const start = resumed ? this.nearest(player.tileX + 2, player.tileY) : spot && this.nearest(spot.tileX, spot.tileY);
      if (!start || !e.asker) return false;
      const asker = this.add(e.asker.id, e.asker.look, start.x, start.y, 'down');
      stage.people.push(asker);
      stage.asker = asker;
      stage.arrived = resumed;
      stage.alert = this.host.makeAlert(0, 0);
      this.stage = stage;
      return true;
    }

    const c = cases[e.caseId];
    let ax: number;
    let ay: number;
    if (e.person) {
      const who = this.host.person(e.person);
      if (!who || who.hidden) return false;
      ax = who.tileX;
      ay = who.tileY;
      who.hide();
      stage.borrowed = who;
    } else {
      const spot = spots.find((s) => s.name === e.spot);
      if (!spot) return false;
      ax = spot.tileX;
      ay = spot.tileY;
      const inWay = !resumed && player.tileX >= ax && player.tileX < ax + spot.tileW && player.tileY >= ay && player.tileY < ay + spot.tileH;
      if (inWay) return false;
    }
    for (const p of e.props ?? []) {
      const art = EVENT_PROPS[p.art];
      const x = (ax + p.dx) * TILE;
      const y = (ay + p.dy) * TILE;
      stage.images.push(scene.add.image(x, y, eventPropTexture(scene, p.art)).setOrigin(0, 0).setDepth(y + art.h * TILE - 8));
      for (let ty = Math.floor(ay + p.dy); ty < Math.ceil(ay + p.dy + art.h); ty++)
        for (let tx = Math.floor(ax + p.dx); tx < Math.ceil(ax + p.dx + art.w); tx++)
          if (this.free(tx, ty)) {
            this.host.grid.occupy(tx, ty);
            stage.tiles.push({ x: tx, y: ty });
          }
    }
    const spotFor = (dx: number, dy: number) => this.nearest(ax + dx, ay + dy) ?? { x: ax + dx, y: ay + dy };
    const at = spotFor(e.patient?.dx ?? 0, e.patient?.dy ?? 0);
    const patient = this.add('patient', c.patient.appearance, at.x, at.y, e.patient?.facing ?? 'down', e.patient?.pose);
    stage.people.push(patient);
    for (const m of e.cast ?? []) {
      const t = spotFor(m.dx, m.dy);
      const w = this.add(m.id, m.look, t.x, t.y, m.facing ?? 'down', m.pose);
      if (!m.pose || m.pose === 'stand') w.face(Math.abs(at.x - t.x) >= Math.abs(at.y - t.y) ? (at.x < t.x ? 'left' : 'right') : at.y < t.y ? 'up' : 'down');
      stage.people.push(w);
    }
    stage.alert = this.host.makeAlert(patient.sprite.getCenter().x, at.y * TILE - (e.patient?.pose === 'lie' ? -4 : 10));
    this.stage = stage;
    return true;
  }

  /** Takes the encounter off the map. The person it happened to stays away (in the hospital) until the next visit. */
  private clear(): void {
    const s = this.stage;
    if (!s) return;
    this.stage = undefined;
    for (const w of s.people) w.destroy();
    for (const i of s.images) i.destroy();
    for (const t of s.tiles) this.host.grid.release(t.x, t.y);
    if (s.alert) {
      this.host.scene.tweens.killTweensOf(s.alert);
      s.alert.destroy();
    }
  }

  /** Every frame, also while the player walks or talks: the "!" stays over the student with a question. */
  followAlert(): void {
    const s = this.stage;
    if (s?.asker) s.alert?.setPosition(s.asker.sprite.x, s.asker.sprite.y - s.asker.sprite.displayHeight);
  }

  /**
   * While the player stands still. `walk` = the game isn't showing dialogue: a student with a question
   * walks up to the player. Returns true once, when they arrive (the conversation then starts by itself).
   */
  update(time: number, walk: boolean): boolean {
    const s = this.stage;
    if (!s) return false;
    if (s.alert && !s.alert.visible) s.alert.setVisible(true);
    const a = s.asker;
    if (!a) return false;
    if (s.arrived || !walk || a.isMoving || time < this.nextWalk) return false;
    const { player } = this.host;
    const dx = player.tileX - a.tileX;
    const dy = player.tileY - a.tileY;
    if (Math.abs(dx) + Math.abs(dy) === 1) {
      a.face(DIRS.find((d) => STEP[d].dx === dx && STEP[d].dy === dy)!);
      s.arrived = true;
      return true;
    }
    const dir = this.route(a.tileX, a.tileY, player.tileX, player.tileY);
    if (!dir || !a.step(dir)) this.nextWalk = time + 400;
    return false;
  }

  /** First step of the shortest way to stand next to (tx, ty). */
  private route(x: number, y: number, tx: number, ty: number): Facing | undefined {
    const seen = new Set([`${x},${y}`]);
    const queue: { x: number; y: number; first?: Facing }[] = [{ x, y }];
    for (let i = 0; i < queue.length && i < 6000; i++) {
      const n = queue[i];
      if (Math.abs(n.x - tx) + Math.abs(n.y - ty) === 1) return n.first;
      for (const d of DIRS) {
        const nx = n.x + STEP[d].dx;
        const ny = n.y + STEP[d].dy;
        const k = `${nx},${ny}`;
        if (seen.has(k) || !this.free(nx, ny)) continue;
        seen.add(k);
        queue.push({ x: nx, y: ny, first: n.first ?? d });
      }
    }
    return undefined;
  }

  /** True if someone from the encounter stands on (or lies across) this tile. */
  at(x: number, y: number): boolean {
    return !!this.stage?.people.some((w) => w.tileX === x && w.tileY === y);
  }

  get prompt(): string {
    const e = this.stage?.event;
    if (!e) return '';
    return fill(eventText.prompts[e.kind], { asker: e.asker?.name ?? '' });
  }

  // ------------------------------------------------------------------ playing it

  /** The player talks to someone in the encounter: "help?", then the case and the follow-up questions. */
  async use(): Promise<void> {
    const stage = this.stage;
    if (!stage) return;
    const { event: e } = stage;
    const ev = progress.events;
    const dialogue = this.host.dialogue();
    if (stage.asker) {
      stage.asker.face(OPPOSITE[this.host.player.facing]);
      stage.arrived = true;
    }

    const again = ev.active?.id === e.id;
    const pick = again
      ? await dialogue.choose(eventLines(eventText.resume), eventText.resumeChoices, 1)
      : await dialogue.choose(eventLines(e.intro), eventText.choices[e.kind], 1);
    if (pick !== 0) {
      if (!again) await dialogue.show(eventLines(e.decline));
      return;
    }

    const patient = cases[e.caseId].patient;
    if (!again && e.kind === 'emergency') {
      const said = patient.greeting;
      await dialogue.show([said.startsWith('(') ? { text: said } : { speaker: patient.name, text: said }]);
    }
    if (!again) ev.active = { id: e.id, floorId: this.host.floorId, encounter: new EncounterState(`event-${e.id}`, e.caseId) };
    progress.history.markSeen(e.caseId);
    if (!(await this.play(e, ev.active!.encounter))) {
      await dialogue.show(eventLines(eventText.stepAway));
      return;
    }

    const { ces } = caseScore(cases[e.caseId], { case: ev.active!.encounter.data.case.results, present: ev.active!.encounter.data.present.results });
    const grade = gradeFor(ces);
    const order = Math.max(0, ...Object.values(ev.done).map((d) => d.last)) + 1;
    ev.done[e.id] = { ces, grade, times: (ev.done[e.id]?.times ?? 0) + 1, last: order };
    ev.active = undefined;
    const allDone = events.filter((x) => x.floors.includes(this.host.floorId)).every((x) => finished(x.id));
    ev.stepsLeft = between(allDone ? settings.events.repeatSteps : settings.events.steps);
    if (e.kind === 'emergency') this.clear(); // they have been taken to the hospital
    await dialogue.show(eventLines([...e.after, ...eventText.result], { ces, grade }));
    this.clear();
  }

  /** The encounter screen: the case, then the follow-up questions. false = stepped away before the end. */
  private async play(e: EventInfo, state: EncounterState): Promise<boolean> {
    const c = cases[e.caseId];
    const patient = patientFromCase(`event-${e.id}`, e.caseId, 1, e.place);
    const attending = handoffFor(e);
    const values = { name: patient.name, attending: attending.shortName };
    const present = questionsFor(c, 'present').length;
    for (;;) {
      const caseDone = state.isDone('case', c.questions.length);
      if (caseDone && (!present || state.isDone('present', present))) return true;
      const track: Track = caseDone ? 'present' : 'case';
      const more = track === 'case' && present > 0;
      const finish: EncounterFinish = {
        nextLine: more ? fill(eventText.nextPresent[e.kind], values) : eventText.finishLine,
        actions: [{ id: 'go', label: more ? fill(eventText.toPresent[e.kind], values) : eventText.finish }],
        keyHint: eventText.doneKeyHint,
      };
      await runOverScene(this.host.scene, 'Encounter', {
        patient,
        caseFile: c,
        state,
        track,
        attending,
        transition: track === 'case' && state.firstVisit ? 'battle' : 'fade',
        finish,
      });
      const done = state.isDone(track, questionsFor(c, track).length);
      if (!finish.picked && !done) return false;
    }
  }
}
