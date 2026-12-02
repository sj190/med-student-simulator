import { labCatalog, testCatalog, type Category } from '../../content/catalogs';
import { calculatedValues, labOrder, labValue, testResult, type LabValue } from '../../systems/caseEngine';
import { h } from '../dom';
import type { TabContext } from './types';

interface Orderable {
  id: string;
  name: string;
  category: string;
}

/** What's typed in each search box (kept while the game runs, not saved). */
const searches: Record<'labs' | 'tests', string> = { labs: '', tests: '' };

/** Left column shared by Labs and Tests: search box, category chips, catalog list with Order buttons. */
function catalogBrowser(
  ctx: TabContext,
  kind: 'labs' | 'tests',
  categories: Category[],
  items: Orderable[],
  isOrdered: (id: string) => boolean,
  order: (id: string) => void,
): HTMLElement {
  const ui = ctx.state.data.ui;
  const catKey = kind === 'labs' ? 'labCategory' : 'testCategory';
  const current = ui[catKey] || categories[0]?.id;
  const query = searches[kind].trim().toLowerCase();

  const search = h('input', {
    class: 'search',
    type: 'search',
    placeholder: ctx.t.searchPlaceholder,
    'aria-label': ctx.t.searchPlaceholder,
    'data-key': `search-${kind}`,
    value: searches[kind],
  });
  search.addEventListener('input', () => {
    searches[kind] = search.value;
    ctx.update();
  });

  const cats = h('div', { class: 'cats' });
  for (const c of categories) {
    cats.append(
      h(
        'button',
        {
          class: `cat${!query && c.id === current ? ' active' : ''}`,
          'data-nav': true,
          'data-key': `cat-${kind}-${c.id}`,
          onclick: () => {
            ui[catKey] = c.id;
            searches[kind] = '';
            ctx.update();
          },
        },
        c.label,
      ),
    );
  }

  const shown = query
    ? items.filter((i) => i.name.toLowerCase().includes(query) || i.id.includes(query))
    : items.filter((i) => i.category === current);
  const list = h('div', { class: 'order-list scroll', style: 'flex:1;min-height:0' });
  for (const it of shown) {
    const done = isOrdered(it.id);
    list.append(
      h(
        'button',
        {
          class: `row${done ? ' done' : ''}`,
          'data-nav': true,
          'data-key': `ord-${it.id}`,
          onclick: () => {
            if (!done) order(it.id);
            ctx.update({ highlight: `res-${it.id}` });
          },
        },
        h('span', { class: 'grow' }, it.name),
        h('span', { class: done ? 'side' : 'side order-btn' }, done ? `✓ ${ctx.t.ordered}` : ctx.t.order),
      ),
    );
  }
  if (!shown.length) list.append(h('p', { class: 'muted' }, '—'));

  return h('div', { class: 'col left', style: 'display:flex;flex-direction:column' }, search, cats, list);
}

function labRow(v: LabValue): HTMLElement {
  return h(
    'tr',
    {},
    h('td', {}, v.name),
    h('td', { class: `val${v.flag ? ` flag-${v.flag}` : ''}` }, v.display),
    h('td', { class: `flag${v.flag ? ` flag-${v.flag}` : ''}` }, v.flag),
    h('td', { class: 'unit' }, v.unit),
    h('td', { class: 'range' }, v.range),
  );
}

/** Labs: browse + order on the left; results (newest first) on the right. */
export function labsTab(ctx: TabContext): HTMLElement {
  const { state, t } = ctx;
  const ordered = state.data.labOrders;
  const browser = catalogBrowser(
    ctx,
    'labs',
    labCatalog.categories,
    labCatalog.orders,
    (id) => ordered.includes(id),
    (id) => state.orderLab(id),
  );

  const out = h('div', { class: 'col right scroll', 'data-scroll': 'labs' });
  if (!ordered.length) out.append(h('p', { class: 'muted' }, t.labsEmpty));
  else out.append(h('p', { class: 'hint' }, t.flagHelp));

  const resulted = new Set<string>();
  for (const id of ordered) for (const a of labOrder(id)?.analytes ?? []) resulted.add(a);
  const calc = calculatedValues(ctx.c, resulted);
  if (calc.length) {
    out.append(
      h('div', { class: 'result', 'data-key': 'res-calc' }, h('b', {}, t.calcTitle), h('table', {}, calc.map(labRow))),
    );
  }
  for (const id of [...ordered].reverse()) {
    const o = labOrder(id);
    if (!o) continue;
    const rows = o.analytes.map((a) => labValue(ctx.c, a)).filter((v): v is LabValue => v !== null);
    out.append(h('div', { class: 'result', 'data-key': `res-${id}` }, h('b', {}, o.name), h('table', {}, rows.map(labRow))));
  }
  return h('div', { class: 'cols' }, browser, out);
}

/** Tests (ECG, imaging, procedures): same layout, results are written reports. */
export function testsTab(ctx: TabContext): HTMLElement {
  const { state, t } = ctx;
  const ordered = state.data.testOrders;
  const browser = catalogBrowser(
    ctx,
    'tests',
    testCatalog.categories,
    testCatalog.tests,
    (id) => ordered.includes(id),
    (id) => state.orderTest(id),
  );
  const out = h('div', { class: 'col right scroll', 'data-scroll': 'tests' });
  if (!ordered.length) out.append(h('p', { class: 'muted' }, t.testsEmpty));
  for (const id of [...ordered].reverse()) {
    const r = testResult(ctx.c, id);
    if (!r) continue;
    out.append(h('div', { class: 'result', 'data-key': `res-${id}` }, h('b', {}, r.name), h('div', { class: 'report' }, r.text)));
  }
  return h('div', { class: 'cols' }, browser, out);
}
