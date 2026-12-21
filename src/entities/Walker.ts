import * as Phaser from 'phaser';
import type { Appearance, Facing } from '../content';
import { Character } from './Character';
import { STEP } from '../systems/Controls';
import type { GridMap } from '../systems/GridMap';

/**
 * How a background character moves (set on their spot in the map):
 * - stand:  stays put (turns to look around now and then)
 * - pace:   walks back and forth between its spot and spot + (dx, dy)
 * - wander: steps around at random, at most `radius` tiles from its spot
 */
export type Route =
  | { kind: 'stand' }
  | { kind: 'pace'; dx: number; dy: number }
  | { kind: 'wander'; radius: number };

const STEP_MS = 280;
const DIRS: Facing[] = ['down', 'up', 'left', 'right'];

/** Reads a route from map properties: walk = "dx,dy" (pace) or wander = radius. */
export function routeFrom(props: Record<string, string | number | boolean>): Route {
  if (typeof props.walk === 'string' && /^-?\d+,-?\d+$/.test(props.walk)) {
    const [dx, dy] = props.walk.split(',').map(Number);
    return { kind: 'pace', dx, dy };
  }
  if (Number(props.wander) > 0) return { kind: 'wander', radius: Number(props.wander) };
  return { kind: 'stand' };
}

/**
 * A nurse, resident or visitor who stands or walks a short route on their own. They hold the tile they
 * stand on (the player can't walk through them) and never step onto the player. `paused` stops them,
 * e.g. while someone is talking to them.
 */
export class Walker extends Character {
  paused = false;
  /** off the map (see hide) */
  hidden = false;
  private moving = false;
  /** ends the step being taken (the map is updated) */
  private endStep?: () => void;
  private nextMoveAt: number;
  private foot: 1 | 2 = 1;
  private readonly homeX: number;
  private readonly homeY: number;
  private readonly homeFacing: Facing;
  /** pace: which end of the route it is heading to. */
  private outward = true;

  constructor(
    scene: Phaser.Scene,
    key: string,
    appearance: Appearance,
    tileX: number,
    tileY: number,
    facing: Facing,
    private readonly route: Route,
    private readonly grid: GridMap,
    private readonly playerTile: () => { x: number; y: number },
  ) {
    super(scene, key, appearance, tileX, tileY, facing);
    this.homeX = tileX;
    this.homeY = tileY;
    this.homeFacing = facing;
    grid.occupy(tileX, tileY);
    this.nextMoveAt = scene.time.now + 800 + Math.random() * 2500;
  }

  update(time: number): void {
    if (this.paused || this.moving || time < this.nextMoveAt) return;
    this.nextMoveAt = time + this.pause();
    const r = this.route;
    if (r.kind === 'stand') {
      // glance around now and then, mostly facing their usual way
      this.face(Math.random() < 0.6 ? this.homeFacing : DIRS[Math.floor(Math.random() * 4)]);
      return;
    }
    if (r.kind === 'pace') {
      const tx = this.homeX + (this.outward ? r.dx : 0);
      const ty = this.homeY + (this.outward ? r.dy : 0);
      if (this.tileX === tx && this.tileY === ty) {
        this.outward = !this.outward;
        this.nextMoveAt = time + 1200 + Math.random() * 2500; // linger at each end
        return;
      }
      const dir: Facing =
        tx !== this.tileX ? (tx > this.tileX ? 'right' : 'left') : ty > this.tileY ? 'down' : 'up';
      if (!this.tryStep(dir)) {
        this.face(dir);
        this.nextMoveAt = time + 700; // someone in the way: wait, then try again
      } else this.nextMoveAt = time + STEP_MS + 40; // keep walking until the end of the route
      return;
    }
    // wander
    const dir = DIRS[Math.floor(Math.random() * 4)];
    const s = STEP[dir];
    const nx = this.tileX + s.dx;
    const ny = this.tileY + s.dy;
    if (Math.abs(nx - this.homeX) > r.radius || Math.abs(ny - this.homeY) > r.radius) {
      this.face(dir);
      return;
    }
    this.tryStep(dir);
  }

  get isMoving(): boolean {
    return this.moving;
  }

  /** Takes one step in a direction if the tile is free (for people led by a random encounter). */
  step(dir: Facing): boolean {
    return !this.moving && this.tryStep(dir);
  }

  /** Back to their usual facing (after a talk). */
  faceHome(): void {
    if (this.route.kind === 'stand') this.face(this.homeFacing);
  }

  private pause(): number {
    return this.route.kind === 'stand' ? 2500 + Math.random() * 4000 : 900 + Math.random() * 2600;
  }

  /** Takes them off the map until the floor is next entered (their tile becomes free). */
  hide(): void {
    if (this.moving) {
      // in the middle of a step: finish it at once
      this.scene.tweens.killTweensOf(this.sprite);
      this.sprite.setPosition(Character.pixelX(this.tileX), Character.pixelY(this.tileY));
      this.syncDepthAndShadow();
      this.endStep?.();
    }
    this.paused = true;
    this.hidden = true;
    this.grid.release(this.tileX, this.tileY);
    this.sprite.setVisible(false);
    this.shadow.setVisible(false);
  }

  destroy(): void {
    this.scene.tweens.killTweensOf(this.sprite);
    this.endStep?.();
    this.grid.release(this.tileX, this.tileY);
    super.destroy();
  }

  private tryStep(dir: Facing): boolean {
    const s = STEP[dir];
    const nx = this.tileX + s.dx;
    const ny = this.tileY + s.dy;
    const p = this.playerTile();
    if (this.grid.isBlocked(nx, ny) || (p.x === nx && p.y === ny)) return false;
    const fromX = this.tileX;
    const fromY = this.tileY;
    this.grid.occupy(nx, ny); // hold both tiles while walking
    this.moving = true;
    const foot = this.foot;
    this.foot = foot === 1 ? 2 : 1;
    this.face(dir, foot);
    this.tileX = nx;
    this.tileY = ny;
    let switched = false;
    this.endStep = () => {
      this.grid.release(fromX, fromY);
      this.face(dir, 0);
      this.moving = false;
      this.endStep = undefined;
    };
    this.scene.tweens.add({
      targets: this.sprite,
      x: Character.pixelX(nx),
      y: Character.pixelY(ny),
      duration: STEP_MS,
      onUpdate: (tween) => {
        this.syncDepthAndShadow();
        if (!switched && tween.progress >= 0.5) {
          switched = true;
          this.face(dir, 0);
        }
      },
      onComplete: () => this.endStep?.(),
    });
    return true;
  }
}
