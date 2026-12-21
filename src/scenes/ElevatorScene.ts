import * as Phaser from 'phaser';
import { elevatorFloors, elevatorText as t, fill, isWard, levelText, type FloorInfo } from '../content';
import { poolFor } from '../systems/casePool';
import { defaultSetup, matchingCases } from '../systems/study';
import { floorProgress } from '../systems/progress';
import { ScreenTransition } from '../systems/transitions';
import { DomOverlay } from '../ui/DomOverlay';
import { h } from '../ui/dom';
import '../ui/encounter/encounter.css';
import { useLogicalView } from '../systems/view';

export interface ElevatorSceneData {
  /** The floor the player is on now. */
  currentFloorId: string;
  /** Filled in before closing: the floor picked, or undefined to stay. */
  result: { floorId?: string };
  onClose: () => void;
}

/**
 * The elevator's floor menu: one button per floor in content/floors/elevator.json, with how many cases
 * are ready there and whether a shift is in progress. Up/Down (or the floor's number key) and Enter, or
 * a click; Esc stays on this floor. Runs on top of the paused floor.
 */
export class ElevatorScene extends Phaser.Scene {
  private data_!: ElevatorSceneData;
  private overlay?: DomOverlay;
  private root?: HTMLElement;
  private buttons: HTMLButtonElement[] = [];
  private selected = 0;
  private transition!: ScreenTransition;
  private closing = false;

  constructor() {
    super('Elevator');
  }

  create(data: ElevatorSceneData): void {
    useLogicalView(this);
    this.data_ = data;
    this.closing = false;
    this.transition = new ScreenTransition(this);
    this.input.keyboard?.disableGlobalCapture();
    this.overlay = new DomOverlay(this.game, 'elevator-overlay');
    this.root = this.build();
    this.overlay.stage.append(this.root);
    window.addEventListener('keydown', this.onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', this.onKey);
      this.overlay?.destroy();
      this.overlay = undefined;
      this.input.keyboard?.enableGlobalCapture();
    });
    requestAnimationFrame(() => {
      this.root?.classList.add('shown');
      this.focus(this.selected);
    });
  }

  private status(f: FloorInfo): string {
    if (f.id === this.data_.currentFloorId) return t.here;
    if (f.kind === 'study') return fill(t.studyCases, { n: matchingCases(defaultSetup()).length });
    if (!isWard(f)) return '';
    const shift = floorProgress(f.id).shift;
    if (shift && !shift.over) {
      return fill(t.shiftInProgress, { done: shift.finishedCount, total: shift.casePatients.length });
    }
    const n = poolFor(f).length;
    return n === 0 ? t.noCases : n === 1 ? t.oneCaseReady : fill(t.casesReady, { n });
  }

  private build(): HTMLElement {
    this.buttons = elevatorFloors.map((f, i) => {
      const here = f.id === this.data_.currentFloorId;
      if (here) this.selected = i;
      const b = h(
        'button',
        { class: `floor-btn${here ? ' here' : ''}`, onclick: () => this.go(i), onmouseenter: () => this.focus(i) },
        h('span', { class: 'level', style: `background:${f.accent}` }, levelText(f)),
        h('span', { class: 'fname' }, h('b', {}, f.name), h('span', { class: 'muted' }, f.description ?? '')),
        h('span', { class: 'fstatus' }, this.status(f)),
      ) as HTMLButtonElement;
      return b;
    });
    const box = h(
      'div',
      { class: 'box elevator' },
      h('div', { class: 'head' }, h('div', { class: 'title' }, t.title), h('div', { class: 'muted' }, t.subtitle)),
      h('div', { class: 'qbody scroll floors' }, this.buttons),
      h(
        'div',
        { class: 'qfoot' },
        h('span', { class: 'muted' }, t.keyHint),
        h('button', { class: 'leave', onclick: () => void this.close() }, t.stay),
      ),
    );
    return h('div', { class: 'enc elevator-screen' }, box);
  }

  private focus(i: number): void {
    this.selected = i;
    this.buttons.forEach((b, k) => b.classList.toggle('selected', k === i));
    this.buttons[i]?.focus({ preventScroll: false });
  }

  private onKey = (e: KeyboardEvent): void => {
    const n = this.buttons.length;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') this.focus((this.selected + n - 1) % n);
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') this.focus((this.selected + 1) % n);
    else if (e.key === 'Enter' || e.key === ' ') this.go(this.selected);
    else if (e.key === 'Escape') void this.close();
    else if (/^[0-9a-z]$/i.test(e.key)) {
      // a floor's number, or its label ("L" for the lobby, "E" for the ED)
      const key = e.key.toUpperCase();
      const at = (test: (f: FloorInfo) => boolean) => elevatorFloors.findIndex(test);
      let i = at((f) => levelText(f).toUpperCase() === key);
      if (i < 0) i = at((f) => levelText(f).toUpperCase().startsWith(key));
      if (i < 0) i = at((f) => f.level === Number(key) && f.levelLabel?.length === 1);
      if (i >= 0) this.go(i);
      else return;
    } else return;
    e.preventDefault();
  };

  private go(i: number): void {
    const f = elevatorFloors[i];
    if (!f) return;
    void this.close(f.id === this.data_.currentFloorId ? undefined : f.id);
  }

  private async close(floorId?: string): Promise<void> {
    if (this.closing) return;
    this.closing = true;
    this.data_.result.floorId = floorId;
    this.root?.classList.remove('shown');
    if (floorId) await this.transition.cover('fade');
    const done = this.data_.onClose;
    this.scene.stop();
    done();
  }
}
