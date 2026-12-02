import type * as Phaser from 'phaser';

/** Size the overlay is designed at (2x the game's 640x360). It is scaled to match the canvas. */
export const UI_W = 1280;
export const UI_H = 720;

/**
 * A layer of normal web-page elements placed exactly over the game canvas and scaled with it.
 * Used for text-heavy screens (the patient chart): text stays sharp at any window size, lists can
 * scroll, and keyboard focus (Tab / Enter) works like any web page.
 * Place things inside `stage` in UI_W x UI_H coordinates.
 */
export class DomOverlay {
  readonly root: HTMLDivElement;
  readonly stage: HTMLDivElement;
  private observer: ResizeObserver;
  private onWindowResize = () => this.fit();

  constructor(private game: Phaser.Game, className: string) {
    this.root = document.createElement('div');
    this.root.className = `dom-overlay ${className}`;
    this.stage = document.createElement('div');
    this.stage.className = 'dom-stage';
    this.stage.style.width = `${UI_W}px`;
    this.stage.style.height = `${UI_H}px`;
    this.root.append(this.stage);
    document.body.append(this.root);

    this.observer = new ResizeObserver(() => this.fit());
    this.observer.observe(game.canvas);
    window.addEventListener('resize', this.onWindowResize);
    this.fit();
  }

  /** Match the canvas's position and size on the page. */
  fit(): void {
    const r = this.game.canvas.getBoundingClientRect();
    Object.assign(this.root.style, {
      left: `${r.left}px`,
      top: `${r.top}px`,
      width: `${r.width}px`,
      height: `${r.height}px`,
    });
    this.stage.style.transform = `scale(${r.width / UI_W})`;
    // Phaser may reposition the canvas just after us; check again next frame
    requestAnimationFrame(() => {
      const r2 = this.game.canvas.getBoundingClientRect();
      if (r2.left !== r.left || r2.top !== r.top || r2.width !== r.width) this.fit();
    });
  }

  destroy(): void {
    this.observer.disconnect();
    window.removeEventListener('resize', this.onWindowResize);
    this.root.remove();
  }
}
