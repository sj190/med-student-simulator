import * as Phaser from 'phaser';
import { settings } from '../content';
import { dialogueBlip, sfx } from './Audio';
import { preferences } from './preferences';
import { VIEW } from './view';

export interface DialogueLine {
  speaker?: string;
  text: string;
}

const PAD = 14;
const BOX_H = 86;
const MARGIN = 12;
/** Screen pixels the open box covers at the bottom (the world camera leaves room for it). */
export const DIALOGUE_SCREEN_HEIGHT = BOX_H + MARGIN;

/**
 * Reusable dialogue box at the bottom of the screen.
 * - `show(lines)` opens it and returns a Promise that resolves after the last line is dismissed.
 * - Text types out letter by letter; `advance()` (Space/Enter) first finishes the line, then moves on.
 * - `choose(lines, options)` does the same, then shows a list of answers next to the last line
 *   (Up/Down or W/S or number keys, Space/Enter or a click to pick; Esc picks the "cancel" answer).
 * Lives in the HUD scene, which is never zoomed, so text stays sharp.
 */
export class DialogueBox {
  private container: Phaser.GameObjects.Container;
  private nameTag: Phaser.GameObjects.Container;
  private nameText: Phaser.GameObjects.Text;
  private body: Phaser.GameObjects.Text;
  private arrow: Phaser.GameObjects.Text;
  private lines: DialogueLine[] = [];
  private index = 0;
  private shown = 0; // characters revealed so far
  private typing?: Phaser.Time.TimerEvent;
  private resolve?: () => void;
  // answers shown with the last line (choose())
  private choiceBox: Phaser.GameObjects.Container;
  private choiceBg: Phaser.GameObjects.Graphics;
  private choiceTexts: Phaser.GameObjects.Text[] = [];
  private choiceHint: Phaser.GameObjects.Text;
  private options: string[] = [];
  private selected = 0;
  private cancelIndex = 0;
  private picked = 0;

  constructor(private scene: Phaser.Scene) {
    const { width, height } = VIEW;
    const w = width - MARGIN * 2;
    const y = height - BOX_H - MARGIN;

    const bg = scene.add.graphics();
    bg.fillStyle(0x10141f, 0.94).fillRoundedRect(0, 0, w, BOX_H, 6);
    bg.lineStyle(2, 0xf4f1de, 1).strokeRoundedRect(1, 1, w - 2, BOX_H - 2, 6);
    bg.lineStyle(1, 0x1f6f6b, 1).strokeRoundedRect(5, 5, w - 10, BOX_H - 10, 4);

    this.body = scene.add.text(PAD, PAD, '', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#f4f1de',
      lineSpacing: 4,
      wordWrap: { width: w - PAD * 2 - 10 },
    });
    this.arrow = scene.add.text(w - PAD - 6, BOX_H - PAD - 8, '▼', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#e9c46a',
    });
    scene.tweens.add({ targets: this.arrow, y: '+=3', duration: 350, yoyo: true, repeat: -1 });

    const tagBg = scene.add.graphics();
    this.nameText = scene.add.text(8, 3, '', {
      fontFamily: 'monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#10141f',
    });
    this.nameTag = scene.add.container(10, -16, [tagBg, this.nameText]);
    this.nameTag.setData('bg', tagBg);

    this.container = scene.add.container(MARGIN, y, [bg, this.body, this.arrow, this.nameTag]);
    this.container.setDepth(1000).setVisible(false);

    this.choiceBg = scene.add.graphics();
    this.choiceHint = scene.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: '10px', color: '#9fb0c3' });
    this.choiceBox = scene.add.container(0, 0, [this.choiceBg, this.choiceHint]).setDepth(1001).setVisible(false);

    scene.input.keyboard?.on('keydown', (e: KeyboardEvent) => this.onKey(e));
  }

  /** Text shown under the answers (e.g. "Up/Down to choose"). */
  setChoiceHint(text: string): void {
    this.choiceHint.setText(text);
  }

  /** Shows the lines, then lets the player pick one of `options`. Resolves with the picked index. */
  async choose(lines: DialogueLine[], options: string[], cancelIndex = options.length - 1): Promise<number> {
    this.options = options;
    this.selected = 0;
    this.cancelIndex = cancelIndex;
    this.picked = cancelIndex;
    if (lines.filter((l) => l.text.trim()).length === 0) lines = [{ text: ' ' }];
    await this.show(lines);
    this.options = [];
    this.choiceBox.setVisible(false);
    return this.picked;
  }

  /** The answers are on screen, waiting for a pick. */
  get choosing(): boolean {
    return this.options.length > 0 && this.isOpen && this.index === this.lines.length - 1 && this.shown >= this.lines[this.index].text.length;
  }

  private onKey(e: KeyboardEvent): void {
    if (!this.choosing) return;
    const n = this.options.length;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') this.select((this.selected + n - 1) % n);
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') this.select((this.selected + 1) % n);
    else if (/^[1-9]$/.test(e.key) && Number(e.key) <= n) this.pick(Number(e.key) - 1);
    else if (e.key === 'Escape') this.pick(this.cancelIndex);
  }

  private select(i: number): void {
    if (i !== this.selected && this.choiceTexts.length) sfx('menu-move');
    this.selected = i;
    this.choiceTexts.forEach((t, k) => {
      t.setText(`${k === i ? '▶' : ' '} ${this.options[k]}`).setColor(k === i ? '#e9c46a' : '#f4f1de');
    });
  }

  private pick(i: number): void {
    sfx('menu-select');
    this.picked = i;
    this.close();
  }

  private showChoices(): void {
    for (const t of this.choiceTexts) t.destroy();
    const style = { fontFamily: 'monospace', fontSize: '13px', color: '#f4f1de' };
    this.choiceTexts = this.options.map((o, i) => {
      const t = this.scene.add.text(10, 8 + i * 18, o, style).setInteractive({ useHandCursor: true });
      t.on('pointerover', () => this.select(i));
      t.on('pointerdown', () => this.pick(i));
      return t;
    });
    this.choiceBox.add(this.choiceTexts);
    this.select(this.selected);
    const w = Math.max(this.choiceHint.width, ...this.choiceTexts.map((t) => t.width)) + 24;
    const h = 8 + this.options.length * 18 + 16;
    this.choiceHint.setPosition(10, h - 16);
    this.choiceBg.clear();
    this.choiceBg.fillStyle(0x10141f, 0.96).fillRoundedRect(0, 0, w, h, 6);
    this.choiceBg.lineStyle(2, 0xe9c46a, 1).strokeRoundedRect(1, 1, w - 2, h - 2, 6);
    const { width } = VIEW;
    this.choiceBox.setPosition(width - MARGIN - w, this.container.y - h - 6).setVisible(true);
  }

  get isOpen(): boolean {
    return this.container.visible;
  }

  show(lines: DialogueLine[]): Promise<void> {
    // a new conversation replaces any unfinished one
    this.resolve?.();
    this.lines = lines.filter((l) => l.text.trim().length > 0);
    this.index = 0;
    if (this.lines.length === 0) return Promise.resolve();
    this.container.setVisible(true);
    this.startLine();
    return new Promise((res) => (this.resolve = res));
  }

  /** Space/Enter while the box is open. */
  advance(): void {
    if (!this.isOpen) return;
    if (this.choosing) {
      this.pick(this.selected);
      return;
    }
    const line = this.lines[this.index];
    if (this.shown < line.text.length) {
      this.shown = line.text.length;
      this.render();
      return;
    }
    this.index++;
    if (this.index < this.lines.length) {
      sfx('dialogue-next');
      this.startLine();
    } else {
      this.close();
    }
  }

  private startLine(): void {
    const line = this.lines[this.index];
    this.shown = 0;
    this.typing?.remove();
    if (preferences.textSpeed === 'instant') this.shown = line.text.length;
    const delay = 1000 / Math.max(1, settings.textCharsPerSecond);
    const perTick = preferences.textSpeed === 'fast' ? 3 : 1;
    this.typing = this.scene.time.addEvent({
      delay,
      loop: true,
      callback: () => {
        if (this.shown >= line.text.length) return void this.typing?.remove();
        this.shown = Math.min(line.text.length, this.shown + perTick);
        if (/\S/.test(line.text[this.shown - 1] ?? '')) dialogueBlip(line.speaker);
        this.render();
        if (this.shown >= line.text.length) this.typing?.remove();
      },
    });

    const speaker = line.speaker ?? '';
    this.nameTag.setVisible(speaker.length > 0);
    this.nameText.setText(speaker);
    const tagBg = this.nameTag.getData('bg') as Phaser.GameObjects.Graphics;
    tagBg.clear();
    tagBg.fillStyle(0xe9c46a, 1).fillRoundedRect(0, 0, this.nameText.width + 16, 20, 4);
    this.render();
  }

  private render(): void {
    const line = this.lines[this.index];
    this.body.setText(line.text.slice(0, this.shown));
    const done = this.shown >= line.text.length;
    const lastWithChoices = this.options.length > 0 && this.index === this.lines.length - 1;
    this.arrow.setVisible(done && !lastWithChoices);
    if (done && lastWithChoices && !this.choiceBox.visible) this.showChoices();
  }

  private close(): void {
    this.typing?.remove();
    this.container.setVisible(false);
    this.choiceBox.setVisible(false);
    const done = this.resolve;
    this.resolve = undefined;
    done?.();
  }
}
