import * as Phaser from 'phaser';
import { settings, type Appearance, type Facing } from '../content';
import { Character } from './Character';
import { STEP, type Controls } from '../systems/Controls';
import type { GridMap } from '../systems/GridMap';
import { sfx } from '../systems/Audio';

/**
 * The player: walks one tile at a time (grid-aligned).
 * - Tapping a new direction while standing just turns to face it.
 * - Holding a direction walks; walking into a wall or person just faces it.
 */
export class Player extends Character {
  private moving = false;
  private turnUntil = 0;
  private nextFoot: 1 | 2 = 1;

  constructor(scene: Phaser.Scene, appearance: Appearance, tileX: number, tileY: number, facing: Facing) {
    super(scene, 'char-player', appearance, tileX, tileY, facing);
  }

  get isMoving(): boolean {
    return this.moving;
  }

  /** The tile directly in front of the player. */
  facingTile(): { x: number; y: number } {
    const s = STEP[this.facing];
    return { x: this.tileX + s.dx, y: this.tileY + s.dy };
  }

  update(time: number, controls: Controls, grid: GridMap): void {
    if (this.moving) return;
    const dir = controls.heldDirection();
    if (!dir) {
      this.turnUntil = 0;
      return;
    }
    if (dir !== this.facing && this.turnUntil === 0) {
      // first press in a new direction: turn in place for a moment
      this.face(dir);
      this.turnUntil = time + settings.turnDelayMs;
      return;
    }
    if (time < this.turnUntil) return;
    this.face(dir);
    const { x, y } = this.facingTile();
    if (grid.isBlocked(x, y)) return;
    this.step(x, y);
  }

  private step(x: number, y: number): void {
    this.moving = true;
    const foot = this.nextFoot;
    this.nextFoot = foot === 1 ? 2 : 1;
    this.face(this.facing, foot);
    sfx('footstep');
    this.tileX = x;
    this.tileY = y;
    let switched = false;
    this.scene.tweens.add({
      targets: this.sprite,
      x: Character.pixelX(x),
      y: Character.pixelY(y),
      duration: settings.walkStepMs,
      onUpdate: (tween) => {
        this.syncDepthAndShadow();
        if (!switched && tween.progress >= 0.5) {
          switched = true;
          this.face(this.facing, 0);
        }
      },
      onComplete: () => {
        this.face(this.facing, 0);
        this.moving = false;
        this.turnUntil = 1; // keep walking without the turn pause while a key stays held
      },
    });
  }
}
