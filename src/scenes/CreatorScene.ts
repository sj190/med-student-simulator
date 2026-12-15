import * as Phaser from 'phaser';
import { creatorChoices, ui, type Appearance, type ColorChoice, type Facing } from '../content';
import { buildCharacterTexture } from '../art/characterArt';
import { playerLook, progress } from '../systems/progress';
import { saves } from '../systems/saves';
import { DomOverlay } from '../ui/DomOverlay';
import { h } from '../ui/dom';
import '../ui/encounter/encounter.css';
import '../ui/creator.css';

export interface CreatorSceneData {
  /** 'first' = a new player, then the game starts on this floor; 'change' = from the title screen, back to it. */
  mode: 'first' | 'change';
  floorId?: string;
}

const t = ui.creator;
const TEXTURE = 'char-creator';
/** The preview: drawn by Phaser inside the left panel (game coordinates; the panel is in creator.css). */
const PREVIEW = { x: 110, y: 252, scale: 7 };
const TURN: Facing[] = ['down', 'left', 'up', 'right'];
const WALK = [1, 0, 2, 0];

/** One row of choices: what it shows, and how it reads and changes the look. */
interface Row {
  key: string;
  label: string;
  options: { name: string; color?: string }[];
  get: (a: Appearance) => number;
  set: (a: Appearance, i: number) => void;
}

const colorIndex = (list: ColorChoice[], color: string) => list.findIndex((c) => c.color.toLowerCase() === color.toLowerCase());

const ALL_ROWS: Row[] = [
  {
    key: 'skin',
    label: t.skin,
    options: creatorChoices.skin,
    get: (a) => colorIndex(creatorChoices.skin, a.skin),
    set: (a, i) => (a.skin = creatorChoices.skin[i].color),
  },
  {
    key: 'hairStyle',
    label: t.hairStyle,
    options: creatorChoices.hairStyles,
    get: (a) => creatorChoices.hairStyles.findIndex((s) => s.id === a.hair.style),
    set: (a, i) => (a.hair.style = creatorChoices.hairStyles[i].id),
  },
  {
    key: 'hairColor',
    label: t.hairColor,
    options: creatorChoices.hairColors,
    get: (a) => colorIndex(creatorChoices.hairColors, a.hair.color),
    set: (a, i) => (a.hair.color = creatorChoices.hairColors[i].color),
  },
  {
    key: 'shirt',
    label: t.shirt,
    options: creatorChoices.shirts,
    get: (a) => colorIndex(creatorChoices.shirts, a.shirt),
    set: (a, i) => (a.shirt = creatorChoices.shirts[i].color),
  },
  {
    key: 'pants',
    label: t.pants,
    options: creatorChoices.pants,
    get: (a) => colorIndex(creatorChoices.pants, a.pants),
    set: (a, i) => (a.pants = creatorChoices.pants[i].color),
  },
  {
    key: 'shoes',
    label: t.shoes,
    options: creatorChoices.shoes,
    get: (a) => colorIndex(creatorChoices.shoes, a.shoes),
    set: (a, i) => (a.shoes = creatorChoices.shoes[i].color),
  },
  {
    key: 'coat',
    label: t.coat,
    options: creatorChoices.coats,
    get: (a) => creatorChoices.coats.findIndex((c) => c.id === a.coat),
    set: (a, i) => (a.coat = creatorChoices.coats[i].id),
  },
];
const ROWS = ALL_ROWS.filter((r) => r.options.length > 0);

/**
 * The character creator: pick skin tone, hair, clothes and coat, with a large turning preview.
 * Opens before the first floor for a new player, and from the title screen ("Change your look").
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

  constructor() {
    super('Creator');
  }

  create(data: CreatorSceneData): void {
    this.data_ = data;
    this.closing = false;
    const start = playerLook();
    this.look = { ...start, hair: { ...start.hair } };

    // backdrop (the chart-paper grid of the encounter screen) and the preview figure
    const { width, height } = this.scale;
    this.add.rectangle(0, 0, width, height, 0x10141f).setOrigin(0);
    const grid = this.add.graphics();
    grid.lineStyle(1, 0x1a2234, 1);
    for (let x = 0; x < width; x += 16) grid.lineBetween(x, 0, x, height);
    for (let y = 0; y < height; y += 16) grid.lineBetween(0, y, width, y);
    this.add.ellipse(PREVIEW.x + 3, PREVIEW.y - 3, 12 * PREVIEW.scale, 4 * PREVIEW.scale, 0x000000, 0.3);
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
      this.input.keyboard?.enableGlobalCapture();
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
    const r = ROWS[row];
    const n = r.options.length;
    r.set(this.look, ((i % n) + n) % n);
    this.redraw();
    this.render();
    this.focusRow(row);
  }

  private randomize(): void {
    for (const r of ROWS) r.set(this.look, Math.floor(Math.random() * r.options.length));
    this.redraw();
    this.render();
  }

  private render(): void {
    const root = this.root;
    if (!root) return;
    const active = document.activeElement as HTMLElement | null;
    const focusKey = active && root.contains(active) ? active.dataset.key : undefined;

    const rows = ROWS.map((r, row) => {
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

    const change = this.data_.mode === 'change';
    const footRow = ROWS.length;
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
    if (row >= ROWS.length) {
      root.querySelector<HTMLElement>('[data-key="done"]')?.focus();
      return;
    }
    const r = ROWS[row];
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
    else if (e.key === 'Escape' && this.data_.mode === 'change') void this.close(false);
    else if (e.key === 'r' || e.key === 'R') this.randomize();
    else if (e.key === 'ArrowUp') this.focusRow(Math.max(0, (row < 0 ? 1 : row) - 1));
    else if (e.key === 'ArrowDown') this.focusRow(Math.min(ROWS.length, row + 1));
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && row >= 0 && row < ROWS.length) {
      const r = ROWS[row];
      this.choose(row, Math.max(0, r.get(this.look)) + (e.key === 'ArrowLeft' ? -1 : 1));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      // on the bottom buttons: move between them
      const all = [...(this.root?.querySelectorAll<HTMLElement>(`[data-row="${ROWS.length}"]`) ?? [])];
      const i = active ? all.indexOf(active) : -1;
      all[(i + (e.key === 'ArrowLeft' ? -1 : 1) + all.length) % all.length]?.focus();
    } else return;
    e.preventDefault();
  };

  private async close(keep: boolean): Promise<void> {
    if (this.closing) return;
    this.closing = true;
    if (keep) {
      progress.appearance = { ...this.look, hair: { ...this.look.hair } };
      saves.requestSave();
    }
    this.root?.classList.remove('shown');
    this.cameras.main.fadeOut(250, 0, 0, 0);
    await new Promise((r) => this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, r));
    if (this.data_.mode === 'first') this.scene.start('Floor', { floorId: this.data_.floorId });
    else this.scene.start('Title');
  }
}
