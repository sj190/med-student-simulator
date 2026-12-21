import type * as Phaser from 'phaser';
import { ui } from '../content';
import { describeWhere, feedbackTarget, sendFeedback } from '../systems/feedback';
import { DomOverlay } from './DomOverlay';
import { h } from './dom';
import './feedback.css';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Speech-bubble icon. */
function bubbleIcon(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  const p = document.createElementNS(SVG_NS, 'path');
  p.setAttribute('d', 'M2 3h12v8H7l-3 3v-3H2z');
  p.setAttribute('fill', 'none');
  p.setAttribute('stroke', 'currentColor');
  p.setAttribute('stroke-width', '1.6');
  p.setAttribute('stroke-linejoin', 'round');
  svg.append(p);
  return svg;
}

type Stage = 'editing' | 'sending' | 'sent';

/**
 * The speech-bubble button in the top-right corner (next to the sound button) and the feedback form
 * it opens. Reports go to the Google Form in content/settings.json → feedback.formLink; without one
 * the button is hidden (except while developing). Texts: content/dialogue/ui.json → feedback.
 */
export class FeedbackForm {
  private overlay: DomOverlay;
  private button: HTMLButtonElement;
  private modal: HTMLDivElement;
  private open = false;
  private stage: Stage = 'editing';
  private type = '';
  private message = '';
  private email = '';
  private includeDetails = true;
  private details = '';
  private error = '';
  private onClose?: () => void;

  constructor(game: Phaser.Game) {
    const t = ui.feedback;
    this.overlay = new DomOverlay(game, 'feedback-overlay');
    this.button = h(
      'button',
      {
        class: 'feedback-btn',
        title: t.button,
        'aria-label': t.button,
        onmousedown: (e: MouseEvent) => e.preventDefault(), // don't take keyboard focus from the game
        onclick: () => (this.open ? this.close() : this.show()),
      },
      bubbleIcon(),
    );
    this.modal = h('div', { class: 'feedback-modal', role: 'dialog', 'aria-label': t.title });
    // keys typed in the form stay in the form (the game, sound keys and screens listen on the window)
    for (const type of ['keydown', 'keyup', 'keypress']) {
      this.modal.addEventListener(type, (e) => {
        const k = e as KeyboardEvent;
        if (k.type === 'keydown' && k.key === 'Escape') this.close();
        k.stopPropagation();
      });
    }
    // a click on the dimmed background closes the form
    this.modal.addEventListener('pointerdown', (e) => {
      if (e.target === this.modal) this.close();
    });
    if (!this.available) this.button.style.display = 'none';
    this.overlay.stage.append(this.button, this.modal);
  }

  /** False when no form is set up (the button is hidden too). */
  get available(): boolean {
    return !!feedbackTarget || import.meta.env.DEV;
  }

  get isOpen(): boolean {
    return this.open;
  }

  contains(target: EventTarget | null): boolean {
    return target instanceof Node && this.modal.contains(target);
  }

  /** Opens the form; `onClose` runs once it is closed again. */
  show(onClose?: () => void): void {
    this.onClose = onClose;
    this.open = true;
    if (this.stage === 'sent') this.reset();
    this.details = describeWhere();
    this.error = '';
    this.render();
    this.modal.querySelector<HTMLTextAreaElement>('textarea')?.focus();
  }

  close(): void {
    this.open = false;
    this.render();
    (document.activeElement as HTMLElement | null)?.blur?.();
    const done = this.onClose;
    this.onClose = undefined;
    done?.();
  }

  private reset(): void {
    this.stage = 'editing';
    this.type = '';
    this.message = '';
    this.includeDetails = true;
  }

  private async send(): Promise<void> {
    const t = ui.feedback;
    if (!this.message.trim()) {
      this.error = t.needMessage;
      this.render();
      return;
    }
    this.stage = 'sending';
    this.error = '';
    this.render();
    try {
      await sendFeedback({
        type: t.types.find((x) => x.id === this.type)?.label ?? '',
        message: this.message.trim().slice(0, 4000),
        email: this.email.trim().slice(0, 200),
        details: this.includeDetails ? this.details : '',
      });
      this.stage = 'sent';
    } catch {
      this.stage = 'editing';
      this.error = t.failed;
    }
    this.render();
  }

  private render(): void {
    const t = ui.feedback;
    this.modal.classList.toggle('open', this.open);
    this.button.classList.toggle('active', this.open);
    if (!this.open) return this.modal.replaceChildren();

    if (this.stage === 'sent') {
      this.modal.replaceChildren(
        h(
          'div',
          { class: 'feedback-card' },
          h('h2', {}, t.title),
          h('p', { class: 'feedback-sent' }, t.sent),
          h('div', { class: 'feedback-actions' }, h('button', { class: 'primary', onclick: () => this.close() }, t.close)),
        ),
      );
      this.modal.querySelector<HTMLButtonElement>('button')?.focus();
      return;
    }

    const busy = this.stage === 'sending';
    const types = h(
      'div',
      { class: 'feedback-types', role: 'radiogroup', 'aria-label': t.typeLabel },
      t.types.map((x) =>
        h(
          'button',
          {
            class: `chip${this.type === x.id ? ' on' : ''}`,
            role: 'radio',
            'aria-checked': this.type === x.id ? 'true' : 'false',
            disabled: busy,
            onclick: () => {
              this.type = this.type === x.id ? '' : x.id;
              this.render();
            },
          },
          x.label,
        ),
      ),
    );
    const message = h('textarea', {
      rows: 5,
      maxlength: 4000,
      placeholder: t.messagePlaceholder,
      disabled: busy,
      oninput: (e: Event) => {
        this.message = (e.target as HTMLTextAreaElement).value;
      },
    });
    message.value = this.message;
    const email = h('input', {
      type: 'email',
      maxlength: 200,
      autocomplete: 'email',
      disabled: busy,
      oninput: (e: Event) => {
        this.email = (e.target as HTMLInputElement).value;
      },
    });
    email.value = this.email;
    const include = h('input', {
      type: 'checkbox',
      checked: this.includeDetails,
      disabled: busy,
      onchange: (e: Event) => {
        this.includeDetails = (e.target as HTMLInputElement).checked;
        this.render();
      },
    });

    const focused = document.activeElement === this.modal.querySelector('textarea');
    this.modal.replaceChildren(
      h(
        'div',
        { class: 'feedback-card' },
        h('h2', {}, t.title),
        h('p', { class: 'muted' }, t.intro),
        h('div', { class: 'feedback-label' }, t.typeLabel),
        types,
        h('label', { class: 'feedback-label' }, t.messageLabel, message),
        h('label', { class: 'feedback-label' }, t.emailLabel, email),
        h(
          'label',
          { class: 'feedback-check' },
          include,
          h('span', {}, t.detailsLabel),
        ),
        this.includeDetails ? h('div', { class: 'feedback-details' }, this.details) : null,
        h('p', { class: 'muted small' }, t.privacy),
        feedbackTarget ? null : h('p', { class: 'feedback-error' }, t.notSetUp),
        this.error ? h('p', { class: 'feedback-error', role: 'alert' }, this.error) : null,
        h(
          'div',
          { class: 'feedback-actions' },
          h('span', { class: 'muted small' }, t.keyHint),
          h('button', { onclick: () => this.close(), disabled: busy }, t.cancel),
          h(
            'button',
            { class: 'primary', onclick: () => void this.send(), disabled: busy || !feedbackTarget },
            busy ? t.sending : t.send,
          ),
        ),
      ),
    );
    if (focused) message.focus();
  }
}
