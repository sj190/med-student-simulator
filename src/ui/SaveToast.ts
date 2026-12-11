import type * as Phaser from 'phaser';
import { ui } from '../content';
import { saves, type SaveNotice } from '../systems/saves';
import { DomOverlay } from './DomOverlay';
import { h } from './dom';
import './saves.css';

/**
 * A short message at the bottom of the screen when saving has a problem (the website can't store the
 * save, or it is too large). Texts: content/dialogue/ui.json.
 */
export class SaveToast {
  private overlay: DomOverlay;
  private box: HTMLDivElement;
  private last?: SaveNotice;
  private hideTimer?: number;

  constructor(game: Phaser.Game) {
    this.overlay = new DomOverlay(game, 'save-overlay');
    this.box = h('div', { class: 'save-toast', role: 'status' });
    this.overlay.stage.append(this.box);
    saves.onStatus((s) => {
      // 'newer' is shown on the title screen (it is known before play starts)
      if (s.notice && s.notice !== 'newer' && s.notice !== this.last) this.show(ui.saves[s.notice]);
      this.last = s.notice;
    });
  }

  private show(text: string): void {
    this.box.textContent = text;
    this.box.classList.add('shown');
    window.clearTimeout(this.hideTimer);
    this.hideTimer = window.setTimeout(() => this.box.classList.remove('shown'), 6000);
  }
}
