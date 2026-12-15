import * as Phaser from 'phaser';
import { fill, studyText } from '../content';
import { progress } from '../systems/progress';
import {
  choicesFor,
  defaultSetup,
  matchingCases,
  studySizes,
  type FilterGroup,
  type StudySetup,
} from '../systems/study';
import { DomOverlay } from '../ui/DomOverlay';
import { h } from '../ui/dom';
import '../ui/encounter/encounter.css';
import { useLogicalView } from '../systems/view';

export interface StudyMenuSceneData {
  /** Filled in before closing: the choices, or undefined if the student closed the menu. */
  result: { setup?: StudySetup };
  onClose: () => void;
}

const t = studyText.menu;
const GROUPS: { group: FilterGroup; label: string }[] = [
  { group: 'shelves', label: t.shelf },
  { group: 'systems', label: t.system },
  { group: 'subjects', label: t.subject },
];
type Toggle = 'unseenFirst' | 'random' | 'presentation';
const TOGGLES: { key: Toggle; label: string }[] = [
  { key: 'unseenFirst', label: t.unseenFirst },
  { key: 'random', label: t.random },
  { key: 'presentation', label: t.presentation },
];

/**
 * The Study Space's session menu (opened from a study computer): pick shelves, organ systems
 * and subjects (any number in each; none = all), see how many cases match, set the session's size and
 * options, and start. Arrow keys move, Space picks, Enter starts, Esc closes. Runs on top of the paused floor.
 */
export class StudyMenuScene extends Phaser.Scene {
  private data_!: StudyMenuSceneData;
  private overlay?: DomOverlay;
  private root?: HTMLElement;
  private setup!: StudySetup;
  private closing = false;

  constructor() {
    super('StudyMenu');
  }

  create(data: StudyMenuSceneData): void {
    useLogicalView(this);
    this.data_ = data;
    this.closing = false;
    const last = progress.study.setup;
    this.setup = last ? { ...last, shelves: [...last.shelves], systems: [...last.systems], subjects: [...last.subjects] } : defaultSetup();
    this.input.keyboard?.disableGlobalCapture();
    this.overlay = new DomOverlay(this.game, 'study-overlay');
    this.root = h('div', { class: 'enc study-screen' });
    this.overlay.stage.append(this.root);
    this.render();
    window.addEventListener('keydown', this.onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', this.onKey);
      this.overlay?.destroy();
      this.overlay = undefined;
      this.input.keyboard?.enableGlobalCapture();
    });
    requestAnimationFrame(() => {
      this.root?.classList.add('shown');
      this.focus('start');
    });
  }

  private get matches(): string[] {
    return matchingCases(this.setup);
  }

  /** Cases the session would get: the matches, cut to the chosen size. */
  private get sessionCount(): number {
    const n = this.matches.length;
    return this.setup.size > 0 ? Math.min(n, this.setup.size) : n;
  }

  private toggleChoice(group: FilterGroup, id: string): void {
    const list = this.setup[group];
    const i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1);
    else list.push(id);
    this.render();
  }

  private render(): void {
    const root = this.root;
    if (!root) return;
    const active = document.activeElement as HTMLElement | null;
    const focusKey = active && root.contains(active) ? active.dataset.key : undefined;
    const scroll = root.querySelector<HTMLElement>('.qbody')?.scrollTop ?? 0;

    const groups = GROUPS.map(({ group, label }) => {
      const chips = choicesFor(group).map((ch) => {
        const on = this.setup[group].includes(ch.id);
        // how many cases this button gives on its own in its group (with the other groups as they are)
        const n = matchingCases(this.setup, { group, picked: [ch.id] }).length;
        return h(
          'button',
          {
            class: `pick${on ? ' on' : ''}${n === 0 && !on ? ' empty' : ''}`,
            'data-nav': true,
            'data-key': `${group}:${ch.id}`,
            'aria-pressed': String(on),
            onclick: () => this.toggleChoice(group, ch.id),
          },
          h('span', {}, ch.name),
          h('span', { class: 'count' }, String(n)),
        );
      });
      return h(
        'div',
        { class: 'study-group' },
        h('div', { class: 'glabel' }, h('b', {}, label), h('span', { class: 'muted' }, t.groupHint)),
        h('div', { class: 'picks' }, chips),
      );
    });

    const sizes = studySizes.map((size) =>
      h(
        'button',
        {
          class: `pick${this.setup.size === size ? ' on' : ''}`,
          'data-nav': true,
          'data-key': `size:${size}`,
          'aria-pressed': String(this.setup.size === size),
          onclick: () => {
            this.setup.size = size;
            this.render();
          },
        },
        size === 0 ? t.all : String(size),
      ),
    );
    const toggles = TOGGLES.map(({ key, label }) =>
      h(
        'button',
        {
          class: `pick toggle${this.setup[key] ? ' on' : ''}`,
          'data-nav': true,
          'data-key': `opt:${key}`,
          'aria-pressed': String(this.setup[key]),
          onclick: () => {
            this.setup[key] = !this.setup[key];
            this.render();
          },
        },
        h('span', { class: 'box-mark' }, this.setup[key] ? '✓' : ''),
        label,
      ),
    );
    const options = h(
      'div',
      { class: 'study-group' },
      h('div', { class: 'glabel' }, h('b', {}, t.options)),
      h('div', { class: 'picks' }, h('span', { class: 'muted inline' }, `${t.size}:`), sizes),
      h('div', { class: 'picks' }, toggles),
    );

    const matches = this.matches;
    const n = matches.length;
    const seen = matches.filter((id) => progress.history.hasSeen(id)).length;
    const count = this.sessionCount;
    const summary = n === 0 ? t.noMatch : `${n === 1 ? t.oneMatch : fill(t.matches, { n })}${seen ? ` · ${fill(t.seen, { seen, n })}` : ''}`;

    const box = h(
      'div',
      { class: 'box study' },
      h('div', { class: 'head' }, h('div', { class: 'title' }, t.title), h('div', { class: 'muted' }, t.subtitle)),
      h('div', { class: 'qbody scroll' }, groups, options),
      h(
        'div',
        { class: 'qfoot' },
        h('span', { class: `match${n === 0 ? ' none' : ''}` }, summary),
        h(
          'div',
          { class: 'foot-buttons' },
          h('button', { class: 'leave', 'data-nav': true, 'data-key': 'cancel', onclick: () => void this.close() }, t.cancel),
          h('button', { class: 'leave', 'data-nav': true, 'data-key': 'clear', onclick: () => this.clear() }, t.clear),
          h(
            'button',
            { class: 'primary', 'data-nav': true, 'data-key': 'start', disabled: count === 0, onclick: () => void this.start() },
            count === 1 ? t.startOne : fill(t.start, { n: count }),
          ),
        ),
      ),
      h('div', { class: 'keyhint' }, t.keyHint),
    );
    root.replaceChildren(box);
    const body = root.querySelector<HTMLElement>('.qbody');
    if (body) body.scrollTop = scroll;
    if (focusKey) this.focus(focusKey);
  }

  private clear(): void {
    this.setup.shelves = [];
    this.setup.systems = [];
    this.setup.subjects = [];
    this.render();
  }

  private focus(key: string): void {
    this.root?.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: false });
  }

  /** Arrow keys: Left/Right = previous/next button; Up/Down = the nearest button in the row above/below. */
  private move(dx: number, dy: number): void {
    const all = [...(this.root?.querySelectorAll<HTMLElement>('[data-nav]:not(:disabled)') ?? [])];
    if (!all.length) return;
    const cur = document.activeElement as HTMLElement | null;
    const i = cur ? all.indexOf(cur) : -1;
    if (i < 0) return all[0].focus();
    if (dx) return all[(i + dx + all.length) % all.length].focus();
    const r = cur!.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    let best: HTMLElement | undefined;
    let bestScore = Infinity;
    for (const el of all) {
      if (el === cur) continue;
      const b = el.getBoundingClientRect();
      const ahead = dy > 0 ? b.top - r.bottom : r.top - b.bottom;
      if (ahead < -2) continue;
      const score = ahead * 4 + Math.abs(b.left + b.width / 2 - cx);
      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    }
    (best ?? all[dy > 0 ? all.length - 1 : 0]).focus();
  }

  private onKey = (e: KeyboardEvent): void => {
    if (this.closing) return;
    if (e.key === 'Escape') void this.close();
    else if (e.key === 'Enter') void this.start();
    else if (e.key === 'ArrowLeft') this.move(-1, 0);
    else if (e.key === 'ArrowRight') this.move(1, 0);
    else if (e.key === 'ArrowUp') this.move(0, -1);
    else if (e.key === 'ArrowDown') this.move(0, 1);
    else return;
    e.preventDefault();
  };

  private async start(): Promise<void> {
    if (this.sessionCount === 0) return;
    await this.close(this.setup);
  }

  private async close(setup?: StudySetup): Promise<void> {
    if (this.closing) return;
    this.closing = true;
    this.data_.result.setup = setup;
    progress.study.setup = this.setup; // the menu reopens with these choices
    this.root?.classList.remove('shown');
    await new Promise((r) => setTimeout(r, 180));
    const done = this.data_.onClose;
    this.scene.stop();
    done();
  }
}
