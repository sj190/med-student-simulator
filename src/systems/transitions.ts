import * as Phaser from 'phaser';
import { preferences } from './preferences';
import { VIEW } from './view';

const DARK = 0x10141f;
const EDGE = 0x1f6f6b;
const BANDS = 12;

function tweenPromise(scene: Phaser.Scene, config: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
  return new Promise((resolve) => scene.tweens.add({ ...config, onComplete: () => resolve() }));
}

/**
 * Screen transitions drawn on top of a scene (depth 10000, screen space).
 * - battle: the screen flashes white 3 times (unless the player turned flashes off), then dark bands sweep in from alternating sides.
 * - fade: a short fade to dark.
 * `cover()` ends with the screen fully dark; `uncover()` reveals what's underneath.
 */
export class ScreenTransition {
  private bands: Phaser.GameObjects.Container[] = [];
  private shade?: Phaser.GameObjects.Rectangle;

  constructor(private scene: Phaser.Scene) {}

  async cover(mode: 'battle' | 'fade'): Promise<void> {
    const { width, height } = VIEW;
    if (mode === 'fade') {
      this.shade = this.scene.add.rectangle(0, 0, width, height, DARK).setOrigin(0).setDepth(10000).setAlpha(0);
      await tweenPromise(this.scene, { targets: this.shade, alpha: 1, duration: 180 });
      return;
    }

    if (preferences.flashes) {
      const flash = this.scene.add.rectangle(0, 0, width, height, 0xffffff).setOrigin(0).setDepth(10001).setAlpha(0);
      await tweenPromise(this.scene, { targets: flash, alpha: 0.85, duration: 70, yoyo: true, repeat: 2 });
      flash.destroy();
    }

    const bandH = Math.ceil(height / BANDS);
    const sweeps: Promise<void>[] = [];
    for (let i = 0; i < BANDS; i++) {
      const fromLeft = i % 2 === 0;
      const body = this.scene.add.rectangle(0, 0, width, bandH, DARK).setOrigin(0);
      // teal leading edge on the side that moves in first
      const edge = this.scene.add.rectangle(fromLeft ? width - 4 : 0, 0, 4, bandH, EDGE).setOrigin(0);
      const band = this.scene.add
        .container(fromLeft ? -width : width, i * bandH, [body, edge])
        .setDepth(10000);
      this.bands.push(band);
      sweeps.push(
        tweenPromise(this.scene, { targets: band, x: 0, duration: 260, delay: i * 28, ease: 'Cubic.easeOut' }),
      );
    }
    await Promise.all(sweeps);
    for (const b of this.bands) b.each((child: Phaser.GameObjects.GameObject) => {
      const r = child as Phaser.GameObjects.Rectangle;
      if (r.width === 4) r.setVisible(false); // hide edges once fully covered
    });
  }

  async uncover(): Promise<void> {
    const { width } = VIEW;
    if (this.shade) {
      await tweenPromise(this.scene, { targets: this.shade, alpha: 0, duration: 200 });
      this.shade.destroy();
      this.shade = undefined;
    }
    if (this.bands.length) {
      await Promise.all(
        this.bands.map((band, i) =>
          tweenPromise(this.scene, {
            targets: band,
            x: i % 2 === 0 ? width : -width,
            duration: 240,
            delay: i * 20,
            ease: 'Cubic.easeIn',
          }),
        ),
      );
      for (const b of this.bands) b.destroy();
      this.bands = [];
    }
  }
}
