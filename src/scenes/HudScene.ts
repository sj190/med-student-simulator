import * as Phaser from 'phaser';
import { DialogueBox } from '../systems/DialogueBox';

/**
 * Screen-space overlay that runs on top of the (zoomed) world scene:
 * dialogue box, objective tracker, "press Space" prompt and the controls hint.
 */
export class HudScene extends Phaser.Scene {
  dialogue!: DialogueBox;
  private objective!: Phaser.GameObjects.Text;
  private prompt!: Phaser.GameObjects.Text;

  constructor() {
    super('Hud');
  }

  create(data: { controlsHint?: string }): void {
    const { width, height } = this.scale;
    const panel = {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#f4f1de',
      backgroundColor: '#10141fcc',
      padding: { x: 8, y: 5 },
    };

    this.objective = this.add.text(8, 8, '', panel).setDepth(10);
    this.prompt = this.add
      .text(width - 8, height - 8, '', { ...panel, color: '#e9c46a' })
      .setOrigin(1, 1)
      .setDepth(10)
      .setVisible(false);

    if (data.controlsHint) {
      const hint = this.add
        .text(width / 2, height - 8, data.controlsHint, { ...panel, color: '#c9d3dc' })
        .setOrigin(0.5, 1)
        .setDepth(5);
      this.tweens.add({ targets: hint, alpha: 0, delay: 6000, duration: 1000, onComplete: () => hint.destroy() });
    }

    this.dialogue = new DialogueBox(this);
  }

  setObjective(text: string): void {
    this.objective.setText(text).setVisible(text.length > 0);
  }

  /** Shows "SPACE: talk to ..." in the corner; pass '' to hide. Hidden while dialogue is open. */
  setPrompt(text: string): void {
    this.prompt.setText(text).setVisible(text.length > 0 && !this.dialogue.isOpen);
  }
}
