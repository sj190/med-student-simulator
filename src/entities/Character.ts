import * as Phaser from 'phaser';
import type { Appearance, Facing } from '../content';
import { buildCharacterTexture, type Step } from '../art/character';
import { PX, TILE } from '../systems/GridMap';

/**
 * Something with a body that stands on one tile and faces a direction (player and NPCs).
 * The sprite's feet sit on the bottom of its tile; its head pokes into the tile above, like classic
 * top-down RPGs. Depth follows y so whoever is lower on screen is drawn in front.
 */
export class Character {
  readonly sprite: Phaser.GameObjects.Sprite;
  /** Soft oval shadow under the feet. */
  readonly shadow: Phaser.GameObjects.Ellipse;
  facing: Facing;
  tileX: number;
  tileY: number;

  constructor(
    protected scene: Phaser.Scene,
    readonly textureKey: string,
    appearance: Appearance,
    tileX: number,
    tileY: number,
    facing: Facing = 'down',
  ) {
    buildCharacterTexture(scene, textureKey, appearance);
    this.tileX = tileX;
    this.tileY = tileY;
    this.facing = facing;
    this.shadow = scene.add.ellipse(0, 0, 12 * PX, 4 * PX, 0x000000, 0.25);
    this.sprite = scene.add.sprite(0, 0, textureKey, `${facing}-0`).setOrigin(0.5, 1);
    this.placeAt(tileX, tileY);
  }

  /** Redraws the character with a new look (M5 character creator will call this). */
  setAppearance(appearance: Appearance): void {
    buildCharacterTexture(this.scene, this.textureKey, appearance);
    this.sprite.setTexture(this.textureKey, `${this.facing}-0`);
  }

  static pixelX(tileX: number): number {
    return tileX * TILE + TILE / 2;
  }
  static pixelY(tileY: number): number {
    return tileY * TILE + TILE;
  }

  placeAt(tileX: number, tileY: number): void {
    this.tileX = tileX;
    this.tileY = tileY;
    this.sprite.setPosition(Character.pixelX(tileX), Character.pixelY(tileY));
    this.syncDepthAndShadow();
  }

  /** Draws them standing (as usual), sitting on the ground, or lying down (random encounters). */
  setPose(pose: 'stand' | 'sit' | 'lie'): void {
    const x = Character.pixelX(this.tileX);
    const y = Character.pixelY(this.tileY);
    this.face(this.facing);
    this.sprite.setAngle(0).setCrop().setPosition(x, y);
    if (pose === 'sit') {
      // the legs are folded away: show the upper body only, resting on the ground
      const cut = 9;
      this.sprite.setCrop(0, 0, this.sprite.width, this.sprite.height - cut).setY(y + cut - 3);
    } else if (pose === 'lie') {
      // head to the left, feet to the right, across the tile
      this.sprite.setAngle(-90).setPosition(x + this.sprite.height / 2, y - this.sprite.width / 2 + 8);
    }
    this.sprite.setDepth(y);
    this.shadow.setPosition(x + PX, y - PX).setDepth(y - 0.5);
  }

  destroy(): void {
    this.sprite.destroy();
    this.shadow.destroy();
  }

  /** Call whenever the sprite moves: keeps the draw order and the shadow in step. */
  syncDepthAndShadow(): void {
    this.sprite.setDepth(this.sprite.y);
    this.shadow.setPosition(this.sprite.x + PX, this.sprite.y - PX).setDepth(this.sprite.y - 0.5);
  }

  face(dir: Facing, step: Step = 0): void {
    this.facing = dir;
    this.sprite.setFrame(`${dir}-${step}`);
  }
}
