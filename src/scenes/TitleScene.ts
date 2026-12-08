import * as Phaser from 'phaser';
import { settings } from '../content';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    const { width, height } = this.scale;
    const cx = width / 2;

    // Simple placeholder backdrop: a hospital-green band with a red cross.
    this.add.rectangle(cx, height * 0.38, width, 150, 0x1f6f6b);
    this.add.rectangle(cx, 62, 14, 42, 0xd94b4b);
    this.add.rectangle(cx, 62, 42, 14, 0xd94b4b);

    this.add
      .text(cx, height * 0.38, 'MED STUDENT\nSIMULATOR', {
        fontFamily: 'monospace',
        fontSize: '40px',
        fontStyle: 'bold',
        color: '#f4f1de',
        align: 'center',
        stroke: '#0b3b39',
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    const prompt = this.add
      .text(cx, height * 0.76, 'Press SPACE or click to start', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#f4f1de',
      })
      .setOrigin(0.5);

    this.tweens.add({ targets: prompt, alpha: 0.2, duration: 600, yoyo: true, repeat: -1 });

    this.add
      .text(cx, height - 14, 'For education only. Not medical advice.', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#8a93a6',
      })
      .setOrigin(0.5);

    const start = () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.scene.start('Floor', { floorId: settings.startFloor });
      });
    };
    this.input.keyboard?.once('keydown-SPACE', start);
    this.input.once('pointerdown', start);
  }
}
