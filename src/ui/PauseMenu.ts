import * as Phaser from 'phaser';
import { settings, ui } from '../content';
import type { CreatorSceneData } from '../scenes/CreatorScene';
import type { EncounterScene } from '../scenes/EncounterScene';
import type { FloorScene } from '../scenes/FloorScene';
import { sfx, type AudioEngine } from '../systems/Audio';
import { preferences, setPreferences, TEXT_SPEEDS } from '../systems/preferences';
import { saves } from '../systems/saves';
import { DomOverlay } from './DomOverlay';
import { h } from './dom';
import type { FeedbackForm } from './FeedbackForm';
import './encounter/encounter.css';
import './pause.css';

const t = ui.pause;
const SEGMENTS = 10;
const has = (list: string, key: string) => list.split(/\s+/).some((k) => k && k.toLowerCase() === key.toLowerCase());
const isMenuKey = (e: KeyboardEvent) => has(settings.pause.keys, e.key);
const isSoundKey = (e: KeyboardEvent) => Object.values(settings.audio.keys).some((list) => has(list, e.key));
const isField = (el: EventTarget | null) => el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;

/**
 * The pause menu: Esc, P (settings.json → pause.keys) or the pause button in the top-right corner.
 * Opens while walking around or in a patient case, and stops the game underneath. The small menus
 * (elevator, study menu, summary, creator) keep using Esc to close themselves.
 * Texts: content/dialogue/ui.json → pause.
 *
 * Keys: Up/Down (or Tab) = move, Left/Right = change a setting, Enter = pick, Esc = back.
 * They are caught before the game or the case screen sees them.
 */
export class PauseMenu {
  private overlay: DomOverlay;
  private button: HTMLButtonElement;
  private root: HTMLDivElement;
  private engine?: AudioEngine;
  private page: 'main' | 'help' = 'main';
  private open = false;
  /** The character creator is open on top; the menu waits for it. */
  private away = false;
  /** The scenes this menu stopped (and starts again). */
  private paused: string[] = [];
  private focusBefore?: HTMLElement;
  /** A key held down while the menu closed must not also act in the game. */
  private ignoreHeld = false;

  constructor(private game: Phaser.Game, private feedback: FeedbackForm) {
    this.overlay = new DomOverlay(game, 'pause-overlay');
    this.button = h(
      'button',
      {
        class: 'pause-btn',
        title: t.button,
        'aria-label': t.button,
        onmousedown: (e: MouseEvent) => e.preventDefault(), // don't take keyboard focus from the game
        onclick: () => this.show(),
      },
      h('span', {}),
      h('span', {}),
    );
    this.root = h('div', { class: 'enc pause-screen', role: 'dialog', 'aria-label': t.title });
    this.overlay.stage.append(this.button, this.root);
    window.addEventListener('keydown', this.onKeyDown, true);
    window.addEventListener('keyup', this.onKeyUp, true);
    document.addEventListener('fullscreenchange', () => this.render());
    saves.onStatus(() => this.render());
    game.events.on(Phaser.Core.Events.STEP, () => {
      this.button.classList.toggle('available', !this.open && !!this.playing());
    });
  }

  /** Called once sound is ready (without it, the menu has no sound settings). */
  setAudio(engine: AudioEngine): void {
    this.engine = engine;
    engine.onChange(() => this.render());
  }

  // ---------------------------------------------------------------- opening and closing

  private get floor(): FloorScene {
    return this.game.scene.getScene('Floor') as FloorScene;
  }
  private get encounter(): EncounterScene {
    return this.game.scene.getScene('Encounter') as EncounterScene;
  }

  /** What the player is in the middle of, if it can be paused right now. */
  private playing(): 'Encounter' | 'Floor' | undefined {
    const { scene } = this.game;
    if (scene.isActive('Encounter')) return this.encounter.canPause ? 'Encounter' : undefined;
    return scene.isActive('Floor') && scene.isActive('Hud') && this.floor.canPause ? 'Floor' : undefined;
  }

  private show(): void {
    const where = this.playing();
    if (this.open || !where) return;
    this.paused = where === 'Floor' ? ['Floor', 'Hud'] : ['Encounter'];
    for (const key of this.paused) this.game.scene.getScene(key).scene.pause();
    this.focusBefore = (document.activeElement as HTMLElement | null) ?? undefined;
    this.open = true;
    this.page = 'main';
    this.render();
    this.focus('resume');
    sfx('menu-select');
  }

  private close(): void {
    if (!this.open) return;
    this.open = false;
    this.ignoreHeld = true;
    this.render();
    for (const key of this.paused) {
      const { scene, input } = this.game.scene.getScene(key);
      scene.resume();
      input.keyboard?.resetKeys(); // forget keys pressed meanwhile
    }
    this.paused = [];
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (this.focusBefore?.isConnected) this.focusBefore.focus({ preventScroll: true });
    this.focusBefore = undefined;
  }

  // ---------------------------------------------------------------- what the buttons do

  private stepAway(): void {
    this.close();
    this.encounter.stepAway();
  }

  private toTitle(): void {
    this.close();
    this.floor.quitToTitle();
  }

  private changeLook(): void {
    this.away = true;
    this.render();
    const under = this.game.scene.getScene(this.paused[0]);
    const data: CreatorSceneData = {
      mode: 'pause',
      onClose: () => {
        this.away = false;
        this.ignoreHeld = true;
        this.render();
        this.focus('look');
      },
    };
    under.scene.launch('Creator', data);
    under.scene.bringToTop('Creator');
  }

  private setPage(page: 'main' | 'help'): void {
    this.page = page;
    this.render();
    this.focus(page === 'help' ? 'back' : 'help');
  }

  private async toggleFullscreen(): Promise<void> {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else {
        await document.documentElement.requestFullscreen();
        // where the browser allows it, Esc then still opens this menu (holding it leaves full screen)
        const kb = (navigator as { keyboard?: { lock?: (keys: string[]) => Promise<void> } }).keyboard;
        await kb?.lock?.(['Escape']);
      }
    } catch {
      // not allowed here: nothing changes
    }
  }

  // ---------------------------------------------------------------- settings

  private setLevel(which: 'music' | 'sfx', value: number): void {
    this.engine?.setLevels({ [which]: value, muted: false });
    sfx('menu-move');
  }

  /** Left/Right (or Enter) on a setting. */
  private adjust(key: string, dir: -1 | 1): boolean {
    if ((key === 'music' || key === 'sfx') && this.engine) {
      this.setLevel(key, this.engine.getLevels()[key] + dir * this.engine.step);
    } else if (key === 'textSpeed') {
      const n = TEXT_SPEEDS.length;
      this.setOption({ textSpeed: TEXT_SPEEDS[(TEXT_SPEEDS.indexOf(preferences.textSpeed) + dir + n) % n] });
    } else if (key === 'flashes') this.setOption({ flashes: !preferences.flashes });
    else return false;
    return true;
  }

  private setOption(change: Parameters<typeof setPreferences>[0]): void {
    setPreferences(change);
    sfx('menu-move');
    this.render();
  }

  // ---------------------------------------------------------------- keyboard

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat && this.ignoreHeld) return stop(e);
    if (!e.repeat) this.ignoreHeld = false;
    if (this.feedback.isOpen) {
      // the form handles its own keys; if it lost the focus, Esc still closes it
      if (this.feedback.contains(e.target)) return;
      if (e.key === 'Escape') {
        stop(e);
        this.feedback.close();
      } else if (this.open) e.stopPropagation();
      return;
    }
    if (this.away || e.ctrlKey || e.altKey || e.metaKey) return;

    if (!this.open) {
      if (!isMenuKey(e) || e.repeat || isField(e.target)) return;
      const where = this.playing();
      // Esc on a question from someone picks "not now" (DialogueBox)
      if (!where || (e.key === 'Escape' && where === 'Floor' && this.floor.answering)) return;
      stop(e);
      this.show();
      return;
    }

    if (isSoundKey(e)) return; // the sound keys keep working (Audio.ts)
    e.stopPropagation();
    if (isMenuKey(e)) {
      e.preventDefault();
      if (e.repeat) return;
      if (this.page === 'help') this.setPage('main');
      else this.close();
      return;
    }
    const all = [...this.root.querySelectorAll<HTMLElement>('[data-nav]')];
    const at = all.indexOf(document.activeElement as HTMLElement);
    const key = all[at]?.dataset.key ?? '';
    const move = (by: number) => all[at < 0 ? 0 : (at + by + all.length) % all.length]?.focus();
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === 'ArrowUp' || k === 'w' || (k === 'Tab' && e.shiftKey)) move(-1);
    else if (k === 'ArrowDown' || k === 's' || k === 'Tab') move(1);
    else if (k === 'ArrowLeft' || k === 'a') {
      if (!this.adjust(key, -1)) all[0]?.focus();
    } else if (k === 'ArrowRight' || k === 'd') {
      if (!this.adjust(key, 1)) this.root.querySelector<HTMLElement>('.pause-settings [data-nav]')?.focus();
    } else if ((k === 'Enter' || k === ' ') && (key === 'textSpeed' || key === 'flashes')) this.adjust(key, 1);
    else return; // Enter and Space press the focused button by themselves
    e.preventDefault();
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    if (this.open && !this.away && !this.feedback.isOpen) e.stopPropagation();
  };

  private focus(key: string): void {
    this.root.querySelector<HTMLElement>(`[data-key="${key}"]`)?.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- drawing

  private render(): void {
    const visible = this.open && !this.away;
    document.body.classList.toggle('game-paused', this.open);
    this.root.classList.toggle('shown', visible);
    if (!visible) return this.root.replaceChildren();
    const key = (document.activeElement as HTMLElement | null)?.dataset?.key;
    this.root.replaceChildren(this.page === 'help' ? this.helpPage() : this.mainPage());
    if (key) this.focus(key);
  }

  private item(key: string, label: string, onclick: () => void, cls = ''): HTMLElement {
    return h('button', { class: `pause-item ${cls}`, 'data-nav': true, 'data-key': key, onclick }, label);
  }

  private mainPage(): HTMLElement {
    const inCase = this.paused[0] === 'Encounter';
    return h(
      'div',
      { class: 'box pause-box' },
      h('div', { class: 'head' }, h('div', { class: 'title' }, t.title), this.saveStatus()),
      h(
        'div',
        { class: 'pause-body' },
        h(
          'div',
          { class: 'pause-items' },
          this.item('resume', t.resume, () => this.close(), 'go'),
          inCase ? this.item('stepAway', t.stepAway, () => this.stepAway()) : null,
          this.item('look', t.look, () => this.changeLook()),
          this.feedback.available ? this.item('feedback', t.feedback, () => this.feedback.show(() => this.focus('feedback'))) : null,
          this.item('help', t.help, () => this.setPage('help')),
          document.fullscreenEnabled
            ? this.item('fullscreen', document.fullscreenElement ? t.fullscreenOff : t.fullscreenOn, () => void this.toggleFullscreen())
            : null,
          !inCase && this.floor.canQuit ? this.item('title', t.toTitle, () => this.toTitle()) : null,
        ),
        h('div', { class: 'pause-settings' }, this.soundSettings(), this.optionSettings()),
      ),
      h('div', { class: 'keyhint' }, t.keyHint),
    );
  }

  /** Where progress is saved and, for a guest on the website, a way to sign in. */
  private saveStatus(): HTMLElement {
    const s = saves.status;
    const text = s.notice === 'newer' ? ui.saves.newer
      : s.notice ? ui.saves[s.notice]
      : s.mode === 'parent' ? (s.signedIn && s.where !== 'device' ? ui.saves.account : ui.saves.guest)
      : ui.saves.local;
    return h(
      'div',
      { class: `pause-save${s.notice ? ' problem' : ''}` },
      text,
      saves.canSignIn ? h('button', { class: 'link', 'data-nav': true, 'data-key': 'signIn', onclick: () => saves.signIn() }, ui.saves.signIn) : null,
    );
  }

  private soundSettings(): HTMLElement | null {
    if (!this.engine) return null;
    const lv = this.engine.getLevels();
    const slider = (which: 'music' | 'sfx', label: string) => {
      const percent = Math.round(lv[which] * 100);
      const filled = Math.round(lv[which] * SEGMENTS);
      const step = this.engine!.step;
      const nudge = (text: string, by: number) =>
        h('button', { class: 'step', tabindex: -1, 'aria-hidden': 'true', onclick: () => this.setLevel(which, lv[which] + by) }, text);
      return h(
        'div',
        {
          class: `pause-row${lv.muted ? ' muted-row' : ''}`,
          'data-nav': true,
          'data-key': which,
          tabindex: 0,
          role: 'slider',
          'aria-label': label,
          'aria-valuemin': '0',
          'aria-valuemax': '100',
          'aria-valuenow': String(percent),
        },
        h('span', { class: 'label' }, label),
        nudge('−', -step),
        h(
          'span',
          { class: 'bars' },
          Array.from({ length: SEGMENTS }, (_, i) =>
            h('span', { class: `seg${i < filled ? ' on' : ''}`, onclick: () => this.setLevel(which, (i + 1) / SEGMENTS) }),
          ),
        ),
        nudge('+', step),
        h('span', { class: 'pct' }, `${percent}%`),
      );
    };
    return h(
      'section',
      {},
      h('h3', {}, ui.audio.title, lv.muted ? h('span', { class: 'flag' }, ` (${ui.audio.muted})`) : null),
      slider('music', ui.audio.music),
      slider('sfx', ui.audio.sfx),
      h(
        'button',
        { class: 'pick', 'data-nav': true, 'data-key': 'mute', onclick: () => this.engine?.setLevels({ muted: !lv.muted }) },
        lv.muted ? ui.audio.unmute : ui.audio.mute,
      ),
    );
  }

  private optionSettings(): HTMLElement {
    const row = (key: string, label: string, options: { name: string; on: boolean; pick: () => void }[]) =>
      h(
        'div',
        {
          class: 'pause-row',
          'data-nav': true,
          'data-key': key,
          tabindex: 0,
          role: 'group',
          'aria-label': `${label}: ${options.find((o) => o.on)?.name ?? ''}`,
        },
        h('span', { class: 'label wide' }, label),
        options.map((o) =>
          h('button', { class: `pick${o.on ? ' on' : ''}`, tabindex: -1, 'aria-pressed': String(o.on), onclick: o.pick }, o.name),
        ),
      );
    return h(
      'section',
      {},
      h('h3', {}, t.options),
      row('textSpeed', t.textSpeed, TEXT_SPEEDS.map((s) => ({
        name: t.textSpeeds[s],
        on: preferences.textSpeed === s,
        pick: () => this.setOption({ textSpeed: s }),
      }))),
      row('flashes', t.flashes, [true, false].map((v) => ({
        name: v ? t.on : t.off,
        on: preferences.flashes === v,
        pick: () => this.setOption({ flashes: v }),
      }))),
      h('p', { class: 'hint' }, t.flashesHint),
    );
  }

  private helpPage(): HTMLElement {
    return h(
      'div',
      { class: 'box pause-box' },
      h('div', { class: 'head' }, h('div', { class: 'title' }, t.help)),
      h(
        'div',
        { class: 'pause-help scroll' },
        t.helpSections.map((s) =>
          h('section', {}, h('h3', {}, s.title), h('dl', {}, s.rows.map(([keys, what]) => [h('dt', {}, keys), h('dd', {}, what)]))),
        ),
      ),
      h('div', { class: 'qfoot' }, h('span', { class: 'muted' }, t.helpKeyHint), this.item('back', t.back, () => this.setPage('main'), 'go')),
    );
  }
}

function stop(e: KeyboardEvent): void {
  e.stopPropagation();
  e.preventDefault();
}
