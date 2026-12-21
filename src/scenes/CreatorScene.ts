import * as Phaser from 'phaser';
import { creatorChoices, ui, type Appearance, type ColorChoice, type Facing, type StyleChoice } from '../content';
import { buildCharacterTexture } from '../art/character';
import { playerLook, progress } from '../systems/progress';
import { saves } from '../systems/saves';
import { DomOverlay } from '../ui/DomOverlay';
import { h } from '../ui/dom';
import '../ui/encounter/encounter.css';
import '../ui/creator.css';
import { UI_ZOOM, useLogicalView, VIEW } from '../systems/view';

export interface CreatorSceneData {
  /**
   * 'first' = a new player, then the game starts on this floor; 'change' = from the title screen, back to it;
   * 'pause' = from the pause menu, on top of the stopped game (calls onClose when done).
   */
  mode: 'first' | 'change' | 'pause';
  floorId?: string;
  onClose?: () => void;
}

const t = ui.creator;
const TEXTURE = 'char-creator';
/** The preview: drawn by Phaser inside the left panel (game coordinates; the panel is in creator.css). */
/** scale 4 / UI_ZOOM = exactly 4 screen pixels per art pixel */
const PREVIEW = { x: 110, y: 262, scale: 4 / UI_ZOOM };
const TURN: Facing[] = ['down', 'left', 'up', 'right'];
const WALK = [1, 0, 2, 0];

/** One row of choices: what it shows, and how it reads and changes the look. */
interface Row {
  key: string;
  label: string;
  options: { name: string; color?: string }[];
  get: (a: Appearance) => number;
  set: (a: Appearance, i: number) => void;
  /** hide the row when it doesn't apply (e.g. hair style under a hijab) */
  show?: (a: Appearance) => boolean;
  /** chance that "Random" leaves this on its first option ("none"), so random looks stay plausible */
  keepFirst?: number;
}

const colorIndex = (list: ColorChoice[], color: string) => list.findIndex((c) => c.color.toLowerCase() === color.toLowerCase());

function colorRow(key: string, label: string, list: ColorChoice[], read: (a: Appearance) => string, write: (a: Appearance, c: string) => void, more: Partial<Row> = {}): Row {
  return { key, label, options: list, get: (a) => colorIndex(list, read(a)), set: (a, i) => write(a, list[i].color), ...more };
}
function styleRow<T extends string>(key: string, label: string, list: StyleChoice<T>[], read: (a: Appearance) => T, write: (a: Appearance, id: T) => void, more: Partial<Row> = {}): Row {
  return { key, label, options: list, get: (a) => list.findIndex((s) => s.id === read(a)), set: (a, i) => write(a, list[i].id), ...more };
}
function yesNoRow(key: 'freckles' | 'stethoscope' | 'badge', label: string, keepFirst: number): Row {
  return {
    key,
    label,
    options: [{ name: t.no }, { name: t.yes }],
    get: (a) => (a[key] ? 1 : 0),
    set: (a, i) => (a[key] = i === 1),
    keepFirst,
  };
}
const hairHidden = (a: Appearance) => a.headwear.style === 'hijab' || a.headwear.style === 'turban';
const c = creatorChoices;

const ALL_ROWS: Row[] = [
  colorRow('skin', t.skin, c.skin, (a) => a.skin, (a, v) => (a.skin = v)),
  colorRow('eyes', t.eyes, c.eyeColors, (a) => a.eyes, (a, v) => (a.eyes = v)),
  styleRow('hairStyle', t.hairStyle, c.hairStyles, (a) => a.hair.style, (a, v) => (a.hair.style = v), { show: (a) => !hairHidden(a) }),
  colorRow('hairColor', t.hairColor, c.hairColors, (a) => a.hair.color, (a, v) => (a.hair.color = v)),
  styleRow('headwear', t.headwear, c.headwear, (a) => a.headwear.style, (a, v) => (a.headwear.style = v), { keepFirst: 0.7 }),
  colorRow('headwearColor', t.headwearColor, c.headwearColors, (a) => a.headwear.color, (a, v) => (a.headwear.color = v), {
    show: (a) => a.headwear.style !== 'none',
  }),
  styleRow('facialHair', t.facialHair, c.facialHair, (a) => a.facialHair, (a, v) => (a.facialHair = v), { keepFirst: 0.6 }),
  styleRow('glasses', t.glasses, c.glasses, (a) => a.glasses, (a, v) => (a.glasses = v), { keepFirst: 0.6 }),
  yesNoRow('freckles', t.freckles, 0.75),
  styleRow('outfit', t.outfit, c.outfits, (a) => a.outfit, (a, v) => (a.outfit = v)),
  colorRow('shirt', t.shirt, c.shirts, (a) => a.shirt, (a, v) => (a.shirt = v)),
  colorRow('pants', t.pants, c.pants, (a) => a.pants, (a, v) => (a.pants = v), { show: (a) => a.outfit !== 'dress' }),
  colorRow('shoes', t.shoes, c.shoes, (a) => a.shoes, (a, v) => (a.shoes = v)),
  styleRow('coat', t.coat, c.coats, (a) => a.coat, (a, v) => (a.coat = v)),
  yesNoRow('stethoscope', t.stethoscope, 0.3),
  yesNoRow('badge', t.badge, 0.3),
].filter((r) => r.options.length > 0);

/**
 * The character creator: pick skin tone, hair, clothes and coat, with a large turning preview.
 * Opens before the first floor for a new player, and from the title screen and the pause menu ("Change your look").
 * Choices: content/characters/creator.json. Texts: content/dialogue/ui.json → creator.
 * Keys: Up/Down = row, Left/Right = change it, R = random, Enter = done, Esc = cancel (when changing).
 */
export class CreatorScene extends Phaser.Scene {
  private data_!: CreatorSceneData;
  private look!: Appearance;
  private overlay?: DomOverlay;
  private root?: HTMLElement;
  private sprite?: Phaser.GameObjects.Sprite;
  private facing = 0;
  private frame = 0;
  private closing = false;

  /** The rows that apply to the current look. */
  private get rows(): Row[] {
    return ALL_ROWS.filter((r) => !r.show || r.show(this.look));
  }

  constructor() {
    super('Creator');
  }

  create(data: CreatorSceneData): void {
    useLogicalView(this);
    this.data_ = data;
    this.closing = false;
    const start = playerLook();
    this.look = copyLook(start);

    // backdrop (the chart-paper grid of the encounter screen) and the preview figure
    const { width, height } = VIEW;
    this.add.rectangle(0, 0, width, height, 0x10141f).setOrigin(0);
    const grid = this.add.graphics();
    grid.lineStyle(1, 0x1a2234, 1);
    for (let x = 0; x < width; x += 16) grid.lineBetween(x, 0, x, height);
    for (let y = 0; y < height; y += 16) grid.lineBetween(0, y, width, y);
    this.add.ellipse(PREVIEW.x + 2, PREVIEW.y - 3, 36 * PREVIEW.scale, 12 * PREVIEW.scale, 0x000000, 0.3);
    buildCharacterTexture(this, TEXTURE, this.look);
    this.sprite = this.add.sprite(PREVIEW.x, PREVIEW.y, TEXTURE, 'down-0').setOrigin(0.5, 1).setScale(PREVIEW.scale);
    // walks in place and turns around, so every side of the look can be seen
    this.time.addEvent({
      delay: 220,
      loop: true,
      callback: () => {
        this.frame = (this.frame + 1) % (WALK.length * 3);
        if (this.frame === 0) this.facing = (this.facing + 1) % TURN.length;
        this.showFrame();
      },
    });

    this.input.keyboard?.disableGlobalCapture();
    this.overlay = new DomOverlay(this.game, 'creator-overlay');
    this.root = h('div', { class: 'enc creator-screen' });
    this.overlay.stage.append(this.root);
    this.render();
    window.addEventListener('keydown', this.onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', this.onKey);
      this.overlay?.destroy();
      this.overlay = undefined;
      // a case waiting underneath still needs Space, arrows and letters for itself
      if (!this.scene.isPaused('Encounter')) this.input.keyboard?.enableGlobalCapture();
    });
    this.cameras.main.fadeIn(250, 0, 0, 0);
    requestAnimationFrame(() => {
      this.root?.classList.add('shown');
      this.focusRow(0);
    });
  }

  private showFrame(): void {
    this.sprite?.setFrame(`${TURN[this.facing]}-${WALK[this.frame % WALK.length]}`);
  }

  private redraw(): void {
    buildCharacterTexture(this, TEXTURE, this.look);
    this.sprite?.setTexture(TEXTURE);
    this.showFrame();
  }

  private choose(row: number, i: number): void {
    const r = this.rows[row];
    const n = r.options.length;
    r.set(this.look, ((i % n) + n) % n);
    this.redraw();
    this.render();
    // the same row may have moved (rows above it can appear or disappear)
    const now = this.rows.indexOf(r);
    this.focusRow(now >= 0 ? now : row);
  }

  private randomize(): void {
    for (const r of ALL_ROWS) {
      const keep = r.keepFirst !== undefined && Math.random() < r.keepFirst;
      r.set(this.look, keep ? 0 : Math.floor(Math.random() * r.options.length));
    }
    this.redraw();
    this.render();
  }

  private render(): void {
    const root = this.root;
    if (!root) return;
    const active = document.activeElement as HTMLElement | null;
    const focusKey = active && root.contains(active) ? active.dataset.key : undefined;

    const rows = this.rows.map((r, row) => {
      const current = r.get(this.look);
      const options = r.options.map((o, i) => {
        const on = i === current;
        const props = {
          'data-nav': true,
          'data-row': row,
          'data-key': `${r.key}:${i}`,
          title: o.name,
          'aria-label': `${r.label}: ${o.name}`,
          'aria-pressed': String(on),
          onclick: () => this.choose(row, i),
        };
        return o.color
          ? h('button', { ...props, class: `swatch${on ? ' on' : ''}`, style: `background:${o.color}` })
          : h('button', { ...props, class: `pick${on ? ' on' : ''}` }, o.name);
      });
      return h(
        'div',
        { class: 'creator-row' },
        h('div', { class: 'rlabel' }, h('b', {}, r.label), h('span', { class: 'muted' }, current >= 0 ? r.options[current].name : '')),
        h('div', { class: 'picks' }, options),
      );
    });

    const change = this.data_.mode !== 'first';
    const footRow = this.rows.length;
    const foot = (key: string, cls: string, text: string, onclick: () => void) =>
      h('button', { class: cls, 'data-nav': true, 'data-row': footRow, 'data-key': key, onclick }, text);

    root.replaceChildren(
      h('div', { class: 'box creator-preview' }, foot('random', 'leave random', t.random, () => this.randomize())),
      h(
        'div',
        { class: 'box creator' },
        h('div', { class: 'head' }, h('div', { class: 'title' }, t.title), h('div', { class: 'muted' }, t.subtitle)),
        h('div', { class: 'qbody scroll' }, rows),
        h(
          'div',
          { class: 'qfoot' },
          h('span', {}),
          h(
            'div',
            { class: 'foot-buttons' },
            change ? foot('cancel', 'leave', t.cancel, () => void this.close(false)) : null,
            foot('done', 'primary', change ? t.save : t.start, () => void this.close(true)),
          ),
        ),
        h('div', { class: 'keyhint' }, t.keyHint),
      ),
    );
    if (focusKey) root.querySelector<HTMLElement>(`[data-key="${CSS.escape(focusKey)}"]`)?.focus();
  }

  /** Focuses a row's chosen option (or its first), or the Start button for the last row. */
  private focusRow(row: number): void {
    const root = this.root;
    if (!root) return;
    if (row >= this.rows.length) {
      root.querySelector<HTMLElement>('[data-key="done"]')?.focus();
      return;
    }
    const r = this.rows[row];
    const i = Math.max(0, r.get(this.look));
    const el = root.querySelector<HTMLElement>(`[data-key="${CSS.escape(`${r.key}:${i}`)}"]`);
    el?.focus();
    el?.scrollIntoView({ block: 'nearest' });
  }

  private onKey = (e: KeyboardEvent): void => {
    if (this.closing) return;
    const active = document.activeElement as HTMLElement | null;
    const row = active?.dataset.row !== undefined ? Number(active.dataset.row) : -1;
    if (e.key === 'Enter') void this.close(true);
    else if (e.key === 'Escape' && this.data_.mode !== 'first') void this.close(false);
    else if (e.key === 'r' || e.key === 'R') this.randomize();
    else if (e.key === 'ArrowUp') this.focusRow(Math.max(0, (row < 0 ? 1 : row) - 1));
    else if (e.key === 'ArrowDown') this.focusRow(Math.min(this.rows.length, row + 1));
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && row >= 0 && row < this.rows.length) {
      const r = this.rows[row];
      this.choose(row, Math.max(0, r.get(this.look)) + (e.key === 'ArrowLeft' ? -1 : 1));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      // on the bottom buttons: move between them
      const all = [...(this.root?.querySelectorAll<HTMLElement>(`[data-row="${this.rows.length}"]`) ?? [])];
      const i = active ? all.indexOf(active) : -1;
      all[(i + (e.key === 'ArrowLeft' ? -1 : 1) + all.length) % all.length]?.focus();
    } else return;
    e.preventDefault();
  };

  private async close(keep: boolean): Promise<void> {
    if (this.closing) return;
    this.closing = true;
    if (keep) {
      progress.appearance = copyLook(this.look);
      saves.requestSave();
      this.game.events.emit('look-changed');
    }
    this.root?.classList.remove('shown');
    this.cameras.main.fadeOut(250, 0, 0, 0);
    await new Promise((r) => this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, r));
    if (this.data_.mode === 'first') this.scene.start('Floor', { floorId: this.data_.floorId });
    else if (this.data_.mode === 'pause') {
      const done = this.data_.onClose;
      this.scene.stop();
      done?.();
    } else this.scene.start('Title');
  }
}

function copyLook(a: Appearance): Appearance {
  return { ...a, hair: { ...a.hair }, headwear: { ...a.headwear } };
}
