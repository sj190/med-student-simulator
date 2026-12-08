import type * as Phaser from 'phaser';
import { ui } from '../content';
import type { AudioEngine } from '../systems/Audio';
import { DomOverlay } from './DomOverlay';
import { h } from './dom';
import './audio.css';

const SEGMENTS = 10;
const SVG_NS = 'http://www.w3.org/2000/svg';

/** Speaker icon (with sound waves, or a cross when muted). */
function speakerIcon(muted: boolean): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  const path = (d: string, fill: boolean) => {
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', d);
    if (fill) p.setAttribute('fill', 'currentColor');
    else {
      p.setAttribute('fill', 'none');
      p.setAttribute('stroke', 'currentColor');
      p.setAttribute('stroke-width', '1.6');
      p.setAttribute('stroke-linecap', 'round');
    }
    svg.append(p);
  };
  path('M2 6h3l4-3v10l-4-3H2z', true);
  if (muted) path('M11 6l4 4M15 6l-4 4', false);
  else {
    path('M11 5.5c1 1.4 1 3.6 0 5', false);
    path('M13 3.5c2 2.6 2 6.4 0 9', false);
  }
  return svg;
}

/**
 * The small speaker button in the top-right corner (over every screen). Click it for music / sound
 * levels and mute. The volume keys (content/settings.json) show the same panel for a moment.
 */
export class AudioControls {
  private overlay: DomOverlay;
  private button: HTMLButtonElement;
  private panel: HTMLDivElement;
  private pinned = false;
  private flashing = false;
  private hideTimer?: number;

  constructor(game: Phaser.Game, private engine: AudioEngine) {
    const t = ui.audio;
    this.overlay = new DomOverlay(game, 'audio-overlay');
    this.button = h('button', {
      class: 'audio-btn',
      title: `${t.button} (${t.keyHint})`,
      'aria-label': t.button,
      onmousedown: (e: MouseEvent) => e.preventDefault(), // don't take keyboard focus from the game
      onclick: () => this.toggle(),
    });
    this.panel = h('div', { class: 'audio-panel' });
    this.overlay.stage.append(this.button, this.panel);
    document.addEventListener('pointerdown', (e) => {
      if (!this.pinned || this.overlay.root.contains(e.target as Node)) return;
      this.pinned = false;
      this.render();
    });
    engine.onChange(() => this.render());
    this.render();
  }

  /** Shows the panel for a moment (after a volume key). */
  flash(): void {
    window.clearTimeout(this.hideTimer);
    this.flashing = true;
    this.render();
    this.hideTimer = window.setTimeout(() => {
      this.flashing = false;
      this.render();
    }, 1800);
  }

  private toggle(): void {
    this.pinned = !this.pinned;
    this.flashing = false;
    window.clearTimeout(this.hideTimer);
    this.render();
  }

  private row(label: string, level: number, muted: boolean, change: (delta: number) => void): HTMLElement {
    const filled = Math.round(level * SEGMENTS);
    const bars = Array.from({ length: SEGMENTS }, (_, i) => h('span', { class: `seg${i < filled ? ' on' : ''}` }));
    const step = this.engine.step;
    const btn = (text: string, delta: number) =>
      h('button', { class: 'step', onmousedown: (e: MouseEvent) => e.preventDefault(), onclick: () => change(delta) }, text);
    return h(
      'div',
      { class: `audio-row${muted ? ' muted' : ''}` },
      h('span', { class: 'label' }, label),
      btn('−', -step),
      h('span', { class: 'bars' }, bars),
      btn('+', step),
      h('span', { class: 'pct' }, `${Math.round(level * 100)}%`),
    );
  }

  private render(): void {
    const t = ui.audio;
    const lv = this.engine.getLevels();
    this.button.replaceChildren(speakerIcon(lv.muted));
    this.button.classList.toggle('muted', lv.muted);
    this.panel.classList.toggle('open', this.pinned || this.flashing);
    const set = (change: Parameters<AudioEngine['setLevels']>[0]) => this.engine.setLevels({ ...change, muted: false });
    this.panel.replaceChildren(
      h('div', { class: 'audio-head' }, h('b', {}, t.title), lv.muted ? h('span', { class: 'flag' }, t.muted) : null),
      this.row(t.music, lv.music, lv.muted, (d) => set({ music: lv.music + d })),
      this.row(t.sfx, lv.sfx, lv.muted, (d) => set({ sfx: lv.sfx + d })),
      h(
        'button',
        {
          class: 'mute',
          onmousedown: (e: MouseEvent) => e.preventDefault(),
          onclick: () => this.engine.setLevels({ muted: !lv.muted }),
        },
        lv.muted ? t.unmute : t.mute,
      ),
      h('div', { class: 'hint' }, t.keyHint),
    );
  }
}
