import { fill } from '../../content';
import type { DdxMark } from '../../systems/EncounterState';
import { h } from '../dom';
import type { TabContext } from './types';

const MARKS: DdxMark[] = ['likely', 'possible', 'ruledOut'];

/** Differential: mark each candidate Likely / Possible / Ruled out (click again to clear). */
export function ddxTab(ctx: TabContext): HTMLElement {
  const { state, t } = ctx;
  const wrap = h('div', { class: 'scroll', style: 'flex:1;min-height:0' }, h('p', { class: 'hint' }, t.ddxHint));
  for (const d of ctx.c.differential) {
    const mark = state.data.ddx[d.id];
    const row = h('div', { class: `ddx-row${mark ? ` ${mark}` : ''}` }, h('span', { class: 'grow' }, d.name));
    for (const m of MARKS) {
      const on = mark === m;
      row.append(
        h(
          'button',
          {
            class: `pill ${m}${on ? ' on' : ''}`,
            'aria-pressed': String(on),
            'data-nav': true,
            'data-key': `ddx-${d.id}-${m}`,
            onclick: () => {
              state.markDdx(d.id, on ? null : m);
              ctx.update();
            },
          },
          t.ddxStates[m],
        ),
      );
    }
    wrap.append(row);
  }
  return wrap;
}

/** Diagnose: pick one final diagnosis from the candidates. */
export function diagnoseTab(ctx: TabContext): HTMLElement {
  const { state, t } = ctx;
  const wrap = h('div', { class: 'scroll', style: 'flex:1;min-height:0' }, h('p', { class: 'hint' }, t.diagnoseHint));
  for (const d of ctx.c.differential) {
    const on = state.data.diagnosis === d.id;
    wrap.append(
      h(
        'button',
        {
          class: `choice${on ? ' on' : ''}`,
          role: 'radio',
          'aria-checked': String(on),
          'data-nav': true,
          'data-key': `dx-${d.id}`,
          onclick: () => {
            if (!on) state.diagnose(d.id);
            ctx.update();
          },
        },
        h('span', { class: 'dot' }, on ? '●' : '○'),
        h('span', {}, d.name),
      ),
    );
  }
  const chosen = ctx.c.differential.find((d) => d.id === state.data.diagnosis);
  wrap.append(h('div', { class: 'chosen' }, chosen ? fill(t.diagnoseChosen, { dx: chosen.name }) : t.diagnoseNone));
  return wrap;
}

/** Treat: toggle management orders; the right column lists them in the order chosen. */
export function treatTab(ctx: TabContext): HTMLElement {
  const { state, t } = ctx;
  const labels = new Map<string, string>();
  const list = h('div', { class: 'col scroll', style: 'flex:1.6' }, h('p', { class: 'hint' }, t.treatHint));
  for (const g of ctx.c.treatments.groups) {
    const group = h('div', { class: 'treat-group' }, h('h4', {}, g.label));
    for (const o of g.options) {
      labels.set(o.id, o.label);
      const on = state.data.treatments.includes(o.id);
      group.append(
        h(
          'button',
          {
            class: `row${on ? ' on' : ''}`,
            role: 'checkbox',
            'aria-checked': String(on),
            'data-nav': true,
            'data-key': `tx-${o.id}`,
            onclick: () => {
              state.toggleTreatment(o.id);
              ctx.update();
            },
          },
          h('span', { class: 'tick' }, on ? '☑' : '☐'),
          h('span', { class: 'grow' }, o.label),
        ),
      );
    }
    list.append(group);
  }
  const chosen = h('div', { class: 'col right scroll' }, h('h3', {}, t.treatListTitle));
  if (!state.data.treatments.length) chosen.append(h('p', { class: 'muted' }, t.treatEmpty));
  else chosen.append(h('ol', { class: 'orders' }, state.data.treatments.map((id) => h('li', {}, labels.get(id) ?? id))));
  return h('div', { class: 'cols' }, list, chosen);
}
