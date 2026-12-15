import * as Phaser from 'phaser';
import { countText, fill, summaryText, ui, type ShiftInfo } from '../content';
import { scoring } from '../systems/scoring';
import type { ShiftResult } from '../systems/ShiftState';
import { ScreenTransition } from '../systems/transitions';
import { DomOverlay } from '../ui/DomOverlay';
import { h } from '../ui/dom';
import '../ui/encounter/encounter.css';
import { useLogicalView, VIEW } from '../systems/view';

export interface SummarySceneData {
  shift: ShiftInfo;
  result: ShiftResult;
  /** Replaces some of the words (the study-session summary uses its own: content/dialogue/study.json). */
  text?: Partial<typeof summaryText>;
  /** Called once the screen has closed again. */
  onClose: () => void;
}

/**
 * End-of-shift summary: CES per patient, the shift CES and a shelf-style grade (thresholds from
 * content/scoring.json). Runs on top of the paused floor; Enter, Esc or the button closes it.
 */
export class SummaryScene extends Phaser.Scene {
  private data_!: SummarySceneData;
  private overlay?: DomOverlay;
  private root?: HTMLElement;
  private transition!: ScreenTransition;
  private closing = false;

  constructor() {
    super('Summary');
  }

  create(data: SummarySceneData): void {
    useLogicalView(this);
    this.data_ = data;
    this.closing = false;
    this.transition = new ScreenTransition(this);
    this.input.keyboard?.disableGlobalCapture();
    const { width, height } = VIEW;
    const backdrop = this.add.rectangle(0, 0, width, height, 0x10141f).setOrigin(0).setVisible(false);

    this.overlay = new DomOverlay(this.game, 'summary-overlay');
    this.root = this.build();
    this.overlay.stage.append(this.root);
    window.addEventListener('keydown', this.onKey);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', this.onKey);
      this.overlay?.destroy();
      this.overlay = undefined;
      this.input.keyboard?.enableGlobalCapture();
    });

    void (async () => {
      await this.transition.cover('fade');
      backdrop.setVisible(true);
      this.root?.classList.add('shown');
      this.root?.querySelector<HTMLElement>('[data-key="done"]')?.focus({ preventScroll: true });
      await this.transition.uncover();
    })();
  }

  private build(): HTMLElement {
    const { shift, result } = this.data_;
    const t = { ...summaryText, ...this.data_.text };
    const rows = result.patients.map((p) =>
      h(
        'tr',
        {},
        h('td', {}, p.place),
        h('td', {}, p.name),
        h('td', { class: 'case' }, p.caseTitle),
        h('td', { class: 'num' }, `${p.caseCorrect} / ${p.caseTotal}`),
        h('td', { class: 'num' }, `${p.presentCorrect} / ${p.presentTotal}`),
        h('td', { class: 'num ces' }, String(p.ces)),
      ),
    );
    const grades = [...scoring.grades].sort((a, b) => b.min - a.min);
    const scale = grades.map((g, i) => {
      const upper = i === 0 ? '' : `–${grades[i - 1].min - 1}`;
      const range = i === 0 ? `≥ ${g.min}` : i === grades.length - 1 ? `< ${grades[i - 1].min}` : `${g.min}${upper}`;
      return h('span', { class: `grade-chip${g.name === result.grade ? ' current' : ''}` }, `${g.name} ${range}`);
    });
    const graded = result.patients.length > 0;
    const note = !graded
      ? t.noneFinished
      : result.endedEarly
        ? fill(t.endedEarly, {
            done: countText(result.patients.length, ui.patient, ui.patients),
            skipped: countText(result.notFinished, ui.patient, ui.patients),
          })
        : '';
    const box = h(
      'div',
      { class: 'box summary' },
      h(
        'div',
        { class: 'head' },
        h('div', { class: 'title' }, t.title),
        h('div', { class: 'muted' }, fill(t.subtitle, { title: shift.title, attending: shift.attending?.name ?? '' })),
      ),
      h(
        'div',
        { class: 'qbody scroll' },
        note ? h('p', { class: 'summary-note' }, note) : null,
        h(
          'table',
          { class: 'sheet results' },
          h(
            'tr',
            {},
            [t.colRoom, t.colPatient, t.colCase, t.colQuestions, t.colPresent, t.colCes].map((c, i) =>
              h('th', { class: i >= 3 ? 'num' : '' }, c),
            ),
          ),
          rows,
        ),
        h(
          'div',
          { class: 'totals' },
          h('div', { class: 'total' }, h('div', { class: 'label' }, t.shiftCes), h('div', { class: 'big' }, graded ? String(result.ces) : '–')),
          h('div', { class: 'total' }, h('div', { class: 'label' }, t.grade), h('div', { class: 'big grade' }, graded ? result.grade : t.noGrade)),
        ),
        h('div', { class: 'scale' }, h('span', { class: 'muted' }, `${t.scale}: `), scale),
        h('p', { class: 'muted small' }, t.howScored),
        h('p', { class: 'muted small' }, t.note),
      ),
      h(
        'div',
        { class: 'qfoot' },
        h('span', { class: 'muted' }, t.keyHint),
        h('button', { class: 'primary', 'data-key': 'done', onclick: () => void this.close() }, t.back),
      ),
    );
    return h('div', { class: 'enc summary-screen' }, box);
  }

  private onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Enter' || e.key === 'Escape') {
      e.preventDefault();
      void this.close();
    }
  };

  private async close(): Promise<void> {
    if (this.closing) return;
    this.closing = true;
    this.root?.classList.remove('shown');
    await this.transition.cover('fade');
    const done = this.data_.onClose;
    this.scene.stop();
    done();
  }
}
