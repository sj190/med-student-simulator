import './encounter.css';
import { encounterText, type PatientInfo } from '../../content';
import type { CaseFile } from '../../content/catalogs';
import { vitalsFor } from '../../systems/caseEngine';
import type { EncounterState } from '../../systems/EncounterState';
import { h } from '../dom';
import { ddxTab, diagnoseTab, treatTab } from './decisionTabs';
import { examTab, hpiTab } from './historyTabs';
import { labsTab, testsTab } from './ordersTabs';
import type { TabContext, TabRenderer, UpdateOptions } from './types';

const TABS: { id: keyof typeof encounterText.tabs; render: TabRenderer }[] = [
  { id: 'hpi', render: hpiTab },
  { id: 'exam', render: examTab },
  { id: 'labs', render: labsTab },
  { id: 'tests', render: testsTab },
  { id: 'ddx', render: ddxTab },
  { id: 'diagnose', render: diagnoseTab },
  { id: 'treat', render: treatTab },
];

/** "Ms. Dana Whitfield" -> "Dana" */
function shortName(name: string): string {
  return name.replace(/^(Mr|Ms|Mrs|Mx|Dr)\.?\s+/i, '').split(' ')[0];
}

/**
 * The patient chart (web-page elements over the canvas): name + vitals + notes on the left,
 * tabbed chart on the right. Redraws itself after every change, keeping scroll positions and focus.
 * Mouse: click anything. Keyboard: Tab / arrow keys to move, Enter or Space to choose,
 * 1-7 to switch tabs, Esc to leave.
 */
export class EncounterView {
  readonly el: HTMLDivElement;
  private ctx: TabContext;
  private noteCount = 0;

  constructor(
    private c: CaseFile,
    private state: EncounterState,
    private patient: PatientInfo,
    private onLeave: () => void,
  ) {
    this.el = h('div', { class: 'enc' });
    this.ctx = {
      c,
      state,
      t: encounterText,
      patientShort: shortName(patient.name),
      update: (opts) => this.render(opts),
    };
    this.noteCount = state.data.notes.length;
    this.render();
    window.addEventListener('keydown', this.onKey);
  }

  show(): void {
    this.el.classList.add('shown');
    const first = this.el.querySelector<HTMLElement>(`[data-key="tab-${this.state.data.ui.tab}"]`);
    first?.focus({ preventScroll: true });
  }

  hide(): void {
    this.el.classList.remove('shown');
  }

  destroy(): void {
    window.removeEventListener('keydown', this.onKey);
    this.el.remove();
  }

  private setTab(id: string): void {
    this.state.data.ui.tab = id;
    this.render();
    this.el.querySelector<HTMLElement>(`[data-key="tab-${id}"]`)?.focus({ preventScroll: true });
  }

  private render(opts: UpdateOptions = {}): void {
    const t = encounterText;
    // remember focus + scroll positions so redrawing is invisible to the player
    const active = document.activeElement as HTMLElement | null;
    const focusKey = active && this.el.contains(active) ? active.dataset.key : undefined;
    const selection = active instanceof HTMLInputElement ? active.selectionStart : null;
    const scrolls = new Map<string, number>();
    this.el.querySelectorAll<HTMLElement>('[data-scroll]').forEach((s) => scrolls.set(s.dataset.scroll!, s.scrollTop));

    const tabId = TABS.some((x) => x.id === this.state.data.ui.tab) ? this.state.data.ui.tab : 'hpi';
    const tab = TABS.find((x) => x.id === tabId)!;

    const tabBar = h('div', { class: 'tabs', role: 'tablist' });
    TABS.forEach((x, i) => {
      tabBar.append(
        h(
          'button',
          {
            class: `tab${x.id === tabId ? ' active' : ''}`,
            role: 'tab',
            'aria-selected': String(x.id === tabId),
            'data-nav': true,
            'data-key': `tab-${x.id}`,
            onclick: () => this.setTab(x.id),
          },
          h('span', { class: 'num' }, String(i + 1)),
          t.tabs[x.id],
        ),
      );
    });
    tabBar.append(h('button', { class: 'leave', 'data-nav': true, 'data-key': 'leave', onclick: () => this.onLeave() }, t.leave));

    const chart = h(
      'div',
      { class: 'box chart' },
      tabBar,
      h('div', { class: 'body' }, tab.render(this.ctx)),
      h('div', { class: 'keyhint' }, t.keyHint),
    );

    this.el.replaceChildren(this.infoBox(), chart);

    // restore
    this.el.querySelectorAll<HTMLElement>('[data-scroll]').forEach((s) => {
      const key = s.dataset.scroll!;
      if (scrolls.has(key)) s.scrollTop = scrolls.get(key)!;
    });
    if (opts.scrollToEnd) {
      const s = this.el.querySelector<HTMLElement>(`[data-scroll="${opts.scrollToEnd}"]`);
      if (s) s.scrollTop = s.scrollHeight;
    }
    if (opts.highlight) {
      const target = this.el.querySelector<HTMLElement>(`[data-key="${opts.highlight}"]`);
      if (target) {
        target.classList.add('fresh');
        const box = target.closest<HTMLElement>('[data-scroll]');
        if (box) box.scrollTop = Math.max(0, target.offsetTop - box.offsetTop - 8);
      }
    }
    if (this.state.data.notes.length !== this.noteCount) {
      this.noteCount = this.state.data.notes.length;
      const notes = this.el.querySelector<HTMLElement>('[data-scroll="notes"]');
      if (notes) notes.scrollTop = notes.scrollHeight;
    }
    if (focusKey) {
      const again = this.el.querySelector<HTMLElement>(`[data-key="${focusKey}"]`);
      again?.focus({ preventScroll: true });
      if (again instanceof HTMLInputElement && selection !== null) again.setSelectionRange(selection, selection);
    }
  }

  private infoBox(): HTMLElement {
    const t = encounterText;
    const p = this.c.patient;
    const vitals = h('div', { class: 'vitals', 'aria-label': t.vitalsTitle });
    for (const v of vitalsFor(this.c)) {
      vitals.append(h('div', { class: `vital${v.abnormal ? ' abn' : ''}` }, h('b', {}, v.label), v.text));
    }
    const notes = h('div', { class: 'notes scroll', 'data-scroll': 'notes' });
    const sections: ['history' | 'exam', string][] = [
      ['history', t.notesHistory],
      ['exam', t.notesExam],
    ];
    const all = this.state.data.notes;
    if (!all.length) notes.append(h('p', { class: 'muted' }, t.notesEmpty));
    for (const [id, label] of sections) {
      const items = all.filter((n) => n.section === id);
      if (!items.length) continue;
      notes.append(h('h4', {}, label), h('ul', {}, items.map((n) => h('li', {}, n.text))));
    }
    return h(
      'div',
      { class: 'box info' },
      h('div', { class: 'who' }, this.patient.name),
      h('div', { class: 'who-sub' }, `${p.age} y · ${p.sex} · Room ${this.patient.room}`),
      vitals,
      h('h3', {}, t.notesTitle),
      notes,
    );
  }

  /** Keyboard: Esc leaves, 1-7 switch tabs, arrows move between choices on screen. */
  private onKey = (e: KeyboardEvent): void => {
    if (!this.el.classList.contains('shown')) return;
    const target = e.target as HTMLElement | null;
    const typing = target instanceof HTMLInputElement;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (typing) target.blur();
      else this.onLeave();
      return;
    }
    if (!typing && /^[1-7]$/.test(e.key)) {
      e.preventDefault();
      this.setTab(TABS[Number(e.key) - 1].id);
      return;
    }
    const dirs: Record<string, [number, number]> = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
    };
    const dir = dirs[e.key];
    if (!dir || (typing && dir[0] !== 0)) return;
    e.preventDefault();
    this.moveFocus(dir[0], dir[1]);
  };

  /** Moves focus to the nearest choice in a direction (works for lists, rows of buttons and the tab bar). */
  private moveFocus(dx: number, dy: number): void {
    const all = [...this.el.querySelectorAll<HTMLElement>('[data-nav]')].filter((n) => n.offsetParent !== null);
    const current = document.activeElement as HTMLElement | null;
    if (!current || !this.el.contains(current)) {
      (this.el.querySelector<HTMLElement>('.body [data-nav]') ?? all[0])?.focus();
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
      const along = dx ? (nx - cx) * dx : (ny - cy) * dy; // distance in the pressed direction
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
