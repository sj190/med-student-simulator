import { examFor, historyFor, type ResolvedQuestion } from '../../systems/caseEngine';
import { h } from '../dom';
import type { TabContext } from './types';

/** Splits "Nurse Okafor: text" into speaker + text. Lines in (parentheses) are narration. */
function introLine(line: string): HTMLElement {
  if (line.startsWith('(')) return h('div', { class: 'line narr' }, line);
  const m = /^([^:]{1,30}):\s*(.*)$/.exec(line);
  if (!m) return h('div', { class: 'line narr' }, line);
  return h('div', { class: 'line staff' }, h('span', { class: 'who' }, `${m[1]}:`), m[2]);
}

/** HPI: grouped questions on the left, the conversation on the right. */
export function hpiTab(ctx: TabContext): HTMLElement {
  const { state, t } = ctx;
  const ui = state.data.ui;
  const groups = historyFor(ctx.c);
  const byId = new Map<string, ResolvedQuestion>();
  for (const g of groups) for (const q of g.questions) byId.set(q.id, q);

  const ask = (q: ResolvedQuestion) => {
    state.ask(q.id, q.note);
    ctx.update({ scrollToEnd: 'hpi-log' });
  };

  const list = h('div', { class: 'col left scroll', 'data-scroll': 'hpi-q' });
  for (const g of groups) {
    const visible = g.questions.filter((q) => !q.after || state.hasAsked(q.after));
    const asked = visible.filter((q) => state.hasAsked(q.id)).length;
    const open = ui.openGroups.includes(g.id);
    list.append(
      h(
        'button',
        {
          class: 'row group-head',
          'data-nav': true,
          'data-key': `grp-${g.id}`,
          'aria-expanded': String(open),
          onclick: () => {
            ui.openGroups = open ? ui.openGroups.filter((x) => x !== g.id) : [...ui.openGroups, g.id];
            ctx.update();
          },
        },
        h('span', { class: 'tick' }, open ? '▾' : '▸'),
        h('span', { class: 'grow' }, g.label),
        h('span', { class: 'side' }, `${asked}/${visible.length}`),
      ),
    );
    if (!open) continue;
    const body = h('div', { class: 'group-body' });
    for (const q of visible) {
      const done = state.hasAsked(q.id);
      body.append(
        h(
          'button',
          { class: `row${done ? ' done' : ''}`, 'data-nav': true, 'data-key': `q-${q.id}`, onclick: () => ask(q) },
          h('span', { class: 'grow' }, q.ask, q.after && !done ? h('span', { class: 'badge' }, 'new') : null),
        ),
      );
    }
    list.append(body);
  }

  const log = h('div', { class: 'col right scroll', 'data-scroll': 'hpi-log' });
  for (const line of ctx.c.intro ?? []) log.append(introLine(line));
  const asks = state.data.log.filter((e) => e.kind === 'ask');
  if (asks.length === 0) log.append(h('p', { class: 'muted' }, t.hpiLogEmpty));
  asks.forEach((e, i) => {
    const q = byId.get(e.id ?? '');
    if (!q) return;
    const last = i === asks.length - 1;
    log.append(
      h('div', { class: 'line you' }, h('span', { class: 'who' }, `${t.you}:`), q.ask),
      h('div', { class: `line pt${last ? ' fresh' : ''}` }, h('span', { class: 'who' }, `${ctx.patientShort}:`), q.answer),
    );
  });

  return h('div', { class: 'cols' }, list, log);
}

/** Exam: systems on the left, findings so far on the right. */
export function examTab(ctx: TabContext): HTMLElement {
  const { state, t } = ctx;
  const systems = examFor(ctx.c);
  const list = h('div', { class: 'col left scroll' }, h('p', { class: 'hint' }, t.examHint));
  for (const s of systems) {
    const done = state.data.examined.includes(s.id);
    list.append(
      h(
        'button',
        {
          class: `row${done ? ' done' : ''}`,
          'data-nav': true,
          'data-key': `sys-${s.id}`,
          onclick: () => {
            state.examine(s.id, s.note);
            ctx.update({ highlight: `find-${s.id}` });
          },
        },
        h('span', { class: 'tick' }, done ? '✓' : ''),
        h('span', { class: 'grow' }, s.label),
      ),
    );
  }
  const out = h('div', { class: 'col right scroll', 'data-scroll': 'exam' });
  const examined = systems.filter((s) => state.data.examined.includes(s.id));
  if (examined.length === 0) out.append(h('p', { class: 'muted' }, t.examEmpty));
  for (const s of examined) {
    out.append(h('div', { class: 'finding', 'data-key': `find-${s.id}` }, h('b', {}, s.label), s.finding));
  }
  return h('div', { class: 'cols' }, list, out);
}
