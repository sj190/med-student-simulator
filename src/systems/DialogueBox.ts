import * as Phaser from 'phaser';
import { settings } from '../content';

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

  constructor(private scene: Phaser.Scene) {
    const { width, height } = scene.scale;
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
    const line = this.lines[this.index];
    if (this.shown < line.text.length) {
      this.shown = line.text.length;
      this.render();
      return;
    }
    this.index++;
    if (this.index < this.lines.length) {
      this.startLine();
    } else {
      this.close();
    }
  }

  private startLine(): void {
    const line = this.lines[this.index];
    this.shown = 0;
    this.typing?.remove();
    const delay = 1000 / Math.max(1, settings.textCharsPerSecond);
    this.typing = this.scene.time.addEvent({
      delay,
      loop: true,
      callback: () => {
        this.shown++;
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
    this.arrow.setVisible(this.shown >= line.text.length);
  }

  private close(): void {
    this.typing?.remove();
    this.container.setVisible(false);
    const done = this.resolve;
    this.resolve = undefined;
    done?.();
  }
}
