import './encounter.css';
import { encounterText as t, fill, type AttendingInfo, type PatientInfo } from '../../content';
import type { CaseFile, CaseQuestion } from '../../content/catalogs';
import { correctIndex, patientAt, vitalsShown } from '../../systems/caseEngine';
import type { EncounterState } from '../../systems/EncounterState';
import { caseScore, pointsFor, questionsFor, type Track } from '../../systems/scoring';
import { h } from '../dom';
import { chartPanel, finishedPanel, presentFinishedPanel, questionPanel, type PanelContext } from './panels';
import type { EncounterFinish } from '../../scenes/EncounterScene';

export interface EncounterViewEvents {
  onLeave: () => void;
  /** The case moved on (new question): the patient picture should update. */
  onStep: () => void;
  /** The case is stopped under another screen: keys aren't for us. */
  isPaused: () => boolean;
}

/**
 * The encounter screen's web-page part (laid over the canvas). Two uses:
 * - track 'case': seeing the patient. Name, vitals and progress on the left under the patient picture;
 *   on the right the current question or the read-only Chart.
 * - track 'present': presenting the patient to the attending, who asks 2-3 extra questions. Same
 *   question panel; the left shows who is being presented and the case result. The Chart stays available.
 * Redraws itself after every change, keeping scroll positions and focus.
 * Mouse: click. Keyboard: A-E / 1-5 pick, Enter submits or continues, Tab switches Question/Chart,
 * arrows move between choices, Esc leaves. P opens the pause menu (PauseMenu.ts).
 */
export class EncounterView {
  readonly el: HTMLDivElement;
  private selected: number | null = null;

  constructor(
    private c: CaseFile,
    private state: EncounterState,
    private patient: PatientInfo,
    private track: Track,
    private attending: AttendingInfo,
    private events: EncounterViewEvents,
    private finish?: EncounterFinish,
  ) {
    this.el = h('div', { class: `enc track-${track}` });
    this.render();
    window.addEventListener('keydown', this.onKey);
  }

  show(): void {
    this.el.classList.add('shown');
    this.focusDefault();
  }

  get shown(): boolean {
    return this.el.classList.contains('shown');
  }

  hide(): void {
    this.el.classList.remove('shown');
  }

  destroy(): void {
    window.removeEventListener('keydown', this.onKey);
    this.el.remove();
  }

  private get questions(): CaseQuestion[] {
    return questionsFor(this.c, this.track);
  }

  private get step(): number {
    return this.state.track(this.track).step;
  }

  private get finished(): boolean {
    return this.step >= this.questions.length;
  }

  private get question(): CaseQuestion {
    return this.questions[this.step];
  }

  private result(q: CaseQuestion) {
    return this.state.resultFor(this.track, q.id);
  }

  // ---------------------------------------------------------------- actions

  private select(i: number): void {
    const q = this.question;
    if (!q || this.result(q) || i < 0 || i >= q.options.length) return;
    this.selected = i;
    this.render();
    this.focus(`opt-${i}`);
  }

  private submit(): void {
    const q = this.question;
    if (!q || this.selected === null || this.result(q)) return;
    const right = correctIndex(q);
    this.state.answer(this.track, {
      questionId: q.id,
      kind: q.kind,
      level: q.level,
      topicId: q.topicId,
      chosen: this.selected,
      correctOption: right,
      correct: this.selected === right,
      harmful: !!q.options[this.selected]?.harmful,
      points: pointsFor(q, this.selected, this.track),
    });
    this.selected = null;
    this.render();
    // show the verdict and explanations: scroll so the question itself is at the top
    const body = this.el.querySelector<HTMLElement>('[data-scroll="q"]');
    const ask = this.el.querySelector<HTMLElement>('[data-key="ask"]');
    if (body && ask) body.scrollTop = Math.max(0, ask.offsetTop - body.offsetTop - 6);
    this.focus('continue');
  }

  private next(): void {
    const q = this.question;
    if (!q || !this.result(q)) return;
    this.state.next(this.track, q.id);
    this.selected = null;
    this.render({ resetScroll: true });
    this.events.onStep();
    this.focusDefault();
  }

  private setView(view: 'question' | 'chart'): void {
    this.state.data.ui.view = view;
    this.render();
    this.focusDefault();
  }

  // ---------------------------------------------------------------- drawing

  private ctx(): PanelContext {
    return {
      c: this.c,
      state: this.state,
      track: this.track,
      patientName: this.patient.name,
      attendingName: this.attending.shortName,
      selected: this.selected,
      select: (i) => this.select(i),
      submit: () => this.submit(),
      next: () => this.next(),
      leave: () => this.events.onLeave(),
      finish: this.finish,
      finishWith: (id) => {
        if (this.finish) this.finish.picked = id;
        this.events.onLeave();
      },
    };
  }

  private render(opts: { resetScroll?: boolean } = {}): void {
    const active = document.activeElement as HTMLElement | null;
    const focusKey = active && this.el.contains(active) ? active.dataset.key : undefined;
    const scrolls = new Map<string, number>();
    if (!opts.resetScroll) {
      this.el.querySelectorAll<HTMLElement>('[data-scroll]').forEach((s) => scrolls.set(s.dataset.scroll!, s.scrollTop));
    }

    const view = this.state.data.ui.view;
    const total = this.questions.length;
    const q = this.question;
    const present = this.track === 'present';
    const attending = this.attending.shortName;
    let title: string;
    if (this.finished) title = present ? t.presentDoneTitle : t.doneTitle;
    else {
      const n = this.step + 1;
      const head = present ? fill(t.presentQuestionOf, { attending, n, total }) : fill(t.questionOf, { n, total });
      title = `${head} · ${(t.kinds as Record<string, string>)[q.kind] ?? q.kind}`;
    }

    const switcher = h(
      'div',
      { class: 'switch', role: 'tablist' },
      (['question', 'chart'] as const).map((v) =>
        h(
          'button',
          {
            class: `tab${v === view ? ' active' : ''}`,
            role: 'tab',
            'aria-selected': String(v === view),
            'data-nav': true,
            'data-key': `view-${v}`,
            onclick: () => this.setView(v),
          },
          v === 'question' ? t.viewQuestion : t.viewChart,
        ),
      ),
    );
    const head = h(
      'div',
      { class: 'head' },
      h('div', { class: 'title' }, title),
      switcher,
      h('button', { class: 'leave', 'data-nav': true, 'data-key': 'leave', onclick: () => this.events.onLeave() }, t.leave),
    );

    const ctx = this.ctx();
    let panel: HTMLElement;
    if (view === 'chart') panel = chartPanel(ctx);
    else if (this.finished) panel = present ? presentFinishedPanel(ctx) : finishedPanel(ctx);
    else panel = questionPanel(ctx, q);
    const hint = view === 'chart' ? t.chartKeyHint : this.finished ? (this.finish?.keyHint ?? t.doneKeyHint) : present ? t.presentKeyHint : t.keyHint;
    const main = h('div', { class: 'box main' }, head, panel, h('div', { class: 'keyhint' }, hint));
    this.el.replaceChildren(present ? this.presentInfoBox() : this.infoBox(), main);

    this.el.querySelectorAll<HTMLElement>('[data-scroll]').forEach((s) => {
      const key = s.dataset.scroll!;
      if (scrolls.has(key)) s.scrollTop = scrolls.get(key)!;
    });
    if (focusKey) this.focus(focusKey);
  }

  private dots(): HTMLElement {
    const dots = h('div', { class: 'dots', 'aria-label': t.progressTitle });
    this.questions.forEach((q, i) => {
      const r = this.result(q);
      const cls = r ? (r.correct ? 'ok' : 'no') : i === this.step ? 'now' : '';
      dots.append(h('span', { class: `dot ${cls}`, title: `${i + 1}` }, r ? (r.correct ? '✓' : '✗') : String(i + 1)));
    });
    return dots;
  }

  /** "Points 30 / 70" next to the progress dots. */
  private pointsTag(): HTMLElement {
    const s = caseScore(this.c, { case: this.state.data.case.results, present: this.state.data.present.results });
    return h('div', { class: 'points-tag' }, h('span', { class: 'muted' }, `${t.pointsLabel} `), `${s.earned} / ${s.possible}`);
  }

  /** Name, current vitals and question progress, under the patient picture. */
  private infoBox(): HTMLElement {
    const p = this.c.patient;
    const now = patientAt(this.c, this.step);
    const vitals = h('div', { class: 'vitals', 'aria-label': t.vitalsTitle });
    for (const v of vitalsShown(now.vitals, p.age)) {
      vitals.append(h('div', { class: `vital${v.abnormal ? ' abn' : ''}` }, h('b', {}, v.label), v.text));
    }
    return h(
      'div',
      { class: 'box info' },
      h('div', { class: 'who' }, this.patient.name),
      h('div', { class: 'who-sub' }, `${p.ageLabel ?? `${p.age} y`} · ${p.sex} · ${this.patient.place}`),
      h('div', { class: 'vitals-head' }, h('span', {}, t.vitalsTitle), h('span', { class: 'muted' }, now.at)),
      vitals,
      h('div', { class: 'progress-row' }, this.dots(), this.pointsTag()),
    );
  }

  /** Presenting: who is being presented, how the case went, and progress through the attending's questions. */
  private presentInfoBox(): HTMLElement {
    const p = this.c.patient;
    const attending = this.attending.shortName;
    return h(
      'div',
      { class: 'box info' },
      h('div', { class: 'who' }, fill(t.presentWho, { name: this.patient.name })),
      h('div', { class: 'who-sub' }, `${p.ageLabel ?? `${p.age} y`} · ${p.sex} · ${this.patient.place} · ${fill(t.presentWhoSub, { attending })}`),
      h('div', { class: 'case-title' }, this.c.title),
      h(
        'div',
        { class: 'case-line' },
        fill(t.presentCaseLine, { right: this.state.correctCount('case'), total: this.c.questions.length }),
      ),
      h('div', { class: 'progress-row' }, this.dots(), this.pointsTag()),
    );
  }

  private focus(key: string): void {
    this.el.querySelector<HTMLElement>(`[data-key="${key}"]`)?.focus({ preventScroll: true });
  }

  private focusDefault(): void {
    if (this.state.data.ui.view === 'chart') return this.focus('view-chart');
    if (this.finished) return this.focus('done');
    const q = this.question;
    if (this.result(q)) this.focus('continue');
    else this.focus('opt-0');
  }

  // ---------------------------------------------------------------- keyboard

  private onKey = (e: KeyboardEvent): void => {
    if (!this.shown || this.events.isPaused()) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      this.events.onLeave();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      this.setView(this.state.data.ui.view === 'chart' ? 'question' : 'chart');
      return;
    }
    const inQuestion = this.state.data.ui.view === 'question' && !this.finished;
    // Enter on another button (Leave, Question/Chart) just presses that button
    const focusedKey = (document.activeElement as HTMLElement | null)?.dataset.key;
    const enterIsOurs = !focusedKey || /^(opt-|submit|continue|ask)/.test(focusedKey);
    if (inQuestion && !this.result(this.question)) {
      const k = e.key.toUpperCase();
      const byLetter = 'ABCDEF'.indexOf(k);
      const byNumber = /^[1-6]$/.test(e.key) ? Number(e.key) - 1 : -1;
      const pick = k.length === 1 && byLetter !== -1 ? byLetter : byNumber;
      if (pick !== -1 && pick < this.question.options.length) {
        e.preventDefault();
        this.select(pick);
        return;
      }
      if (e.key === 'Enter' && enterIsOurs && this.selected !== null) {
        // Enter on a focused option picks it; Enter again submits
        if (focusedKey?.startsWith('opt-') && Number(focusedKey.slice(4)) !== this.selected) return;
        e.preventDefault();
        this.submit();
        return;
      }
    }
    if (e.key === 'Enter' && enterIsOurs && inQuestion && this.result(this.question)) {
      e.preventDefault();
      this.next();
      return;
    }
    const dirs: Record<string, [number, number]> = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
    };
    const dir = dirs[e.key];
    if (!dir) return;
    e.preventDefault();
    if (this.state.data.ui.view === 'chart') {
      const s = this.el.querySelector<HTMLElement>('[data-scroll="chart"]');
      if (s) s.scrollTop += dir[1] * 60;
      return;
    }
    this.moveFocus(dir[0], dir[1]);
  };

  /** Moves focus to the nearest choice in a direction. */
  private moveFocus(dx: number, dy: number): void {
    const all = [...this.el.querySelectorAll<HTMLElement>('[data-nav]')].filter(
      (n) => n.offsetParent !== null && !(n as HTMLButtonElement).disabled,
    );
    const current = document.activeElement as HTMLElement | null;
    if (!current || !this.el.contains(current)) {
      all[0]?.focus();
      return;
    }
    const r = current.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let best: HTMLElement | undefined;
    let bestScore = Infinity;
    for (const n of all) {
      if (n === current) continue;
      const b = n.getBoundingClientRect();
      const nx = b.left + b.width / 2;
      const ny = b.top + b.height / 2;
      const along = dx ? (nx - cx) * dx : (ny - cy) * dy;
      if (along <= 2) continue;
      const across = dx ? Math.abs(ny - cy) : Math.abs(nx - cx);
      const score = along + across * 3;
      if (score < bestScore) {
        bestScore = score;
        best = n;
      }
    }
    if (best) {
      best.focus({ preventScroll: true });
      best.scrollIntoView({ block: 'nearest' });
    }
  }
}
