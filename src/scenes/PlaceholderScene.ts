import * as Phaser from 'phaser';

// Temporary stand-in until the IM floor exists (milestone M1).
export class PlaceholderScene extends Phaser.Scene {
  constructor() {
    super('Placeholder');
  }

  create(): void {
    const { width, height } = this.scale;
    this.cameras.main.fadeIn(300, 0, 0, 0);
    this.add
      .text(width / 2, height / 2, 'Internal Medicine floor\ncoming soon\n\n(press ESC to go back)', {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#f4f1de',
        align: 'center',
      })
      .setOrigin(0.5);
    this.input.keyboard?.once('keydown-ESC', () => this.scene.start('Title'));
  }
}
