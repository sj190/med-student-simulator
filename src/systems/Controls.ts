import * as Phaser from 'phaser';
import type { Facing } from '../content';

/** Keyboard input in one place: arrows + WASD to walk, Space/Enter to talk or advance dialogue. */
export class Controls {
  private dirKeys: Record<Facing, Phaser.Input.Keyboard.Key[]>;
  private confirmKeys: Phaser.Input.Keyboard.Key[];
  /** Most recently pressed direction wins when several are held. */
  private order: Facing[] = [];

  constructor(scene: Phaser.Scene) {
    const kb = scene.input.keyboard;
    if (!kb) throw new Error('Keyboard input is not available');
    const K = Phaser.Input.Keyboard.KeyCodes;
    const add = (code: number) => kb.addKey(code);
    this.dirKeys = {
      up: [add(K.UP), add(K.W)],
      down: [add(K.DOWN), add(K.S)],
      left: [add(K.LEFT), add(K.A)],
      right: [add(K.RIGHT), add(K.D)],
    };
    this.confirmKeys = [add(K.SPACE), add(K.ENTER)];
    // Stop the browser from scrolling the page with arrows/space.
    kb.addCapture([K.UP, K.DOWN, K.LEFT, K.RIGHT, K.SPACE]);
  }

  /** The direction the player is holding, or null. */
  heldDirection(): Facing | null {
    for (const dir of Object.keys(this.dirKeys) as Facing[]) {
      const down = this.dirKeys[dir].some((k) => k.isDown);
      const idx = this.order.indexOf(dir);
      if (down && idx === -1) this.order.push(dir);
      if (!down && idx !== -1) this.order.splice(idx, 1);
    }
    return this.order.length ? this.order[this.order.length - 1] : null;
  }

  /** True only on the frame Space/Enter was pressed. */
  confirmPressed(): boolean {
    let pressed = false;
    // check every key so each one's "just down" flag is consumed
    for (const k of this.confirmKeys) if (Phaser.Input.Keyboard.JustDown(k)) pressed = true;
    return pressed;
  }
}

export const STEP: Record<Facing, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

export const OPPOSITE: Record<Facing, Facing> = { up: 'down', down: 'up', left: 'right', right: 'left' };
