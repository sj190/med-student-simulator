// The right-hand panels of the encounter screen: the current question, the end-of-case summary and
// the read-only Chart. Each function returns fresh elements; EncounterView redraws after each change.

import { encounterText as t, fill } from '../../content';
import type { CaseFile, CaseQuestion, Reveal } from '../../content/catalogs';
import { maxPoints as maxOf } from '../../systems/scoring';
import {
  correctIndex,
  examLabel,
  labFlowsheet,
  latestValuesByStage,
  LETTERS,
  panelRows,
  stagesUpTo,
  testName,
  vitalsHistory,
  vitalsShown,
  type LabValue,
} from '../../systems/caseEngine';
import type { EncounterState } from '../../systems/EncounterState';
import type { EncounterFinish } from '../../scenes/EncounterScene';
import { caseScore, questionsFor, signed, type Track } from '../../systems/scoring';
import { h } from '../dom';

export interface PanelContext {
  c: CaseFile;
  state: EncounterState;
  /** 'case' = the encounter's questions; 'present' = the attending's questions */
  track: Track;
  patientName: string;
  attendingName: string;
  /** option picked but not yet submitted (not saved) */
  selected: number | null;
  select: (i: number) => void;
  submit: () => void;
  next: () => void;
  leave: () => void;
  /** Study sessions: own buttons (and next-step line) on the finished screens. */
  finish?: EncounterFinish;
  finishWith: (id: string) => void;
}

/** The finished screen's footer: "Back to the floor", or a study session's buttons. */
function finishFooter(ctx: PanelContext, backLabel: string): HTMLElement {
  const buttons = ctx.finish
    ? ctx.finish.actions.map((a, i) =>
        h(
          'button',
          { class: i === 0 ? 'primary' : 'leave', 'data-nav': true, 'data-key': i === 0 ? 'done' : `done-${i}`, onclick: () => ctx.finishWith(a.id) },
          a.label,
        ),
      )
    : [h('button', { class: 'primary', 'data-nav': true, 'data-key': 'done', onclick: () => ctx.leave() }, backLabel)];
  // the first button sits on the right, as "Back to the floor" does
  return h('div', { class: 'qfoot' }, h('span', {}), h('div', { class: 'foot-buttons' }, ...buttons.slice(1), buttons[0]));
}

// ---------------------------------------------------------------- shared pieces

function labTable(rows: LabValue[]): HTMLElement {
  return h(
    'table',
    {},
    rows.map((v) =>
      h(
        'tr',
        {},
        h('td', {}, v.name),
        h('td', { class: `val${v.flag ? ` flag-${v.flag}` : ''}` }, v.display),
        h('td', { class: `flag${v.flag ? ` flag-${v.flag}` : ''}` }, v.flag),
        h('td', { class: 'range' }, [v.range, v.unit].filter(Boolean).join(' ')),
      ),
    ),
  );
}

/** New information (the opening or a reveal), written like the top of an exam question. */
export function revealBlock(c: CaseFile, step: number, r: Reveal | undefined): HTMLElement | null {
  if (!r) return null;
  // latest results at this point, so calculated values (anion gap...) use the right numbers
  const stages = stagesUpTo(c, step);
  const latest = latestValuesByStage(stages).at(-1) ?? {};
  const box = h('div', { class: 'reveal' });
  if (r.time) box.append(h('div', { class: 'time' }, r.time));
  for (const p of r.text ?? []) box.append(h('p', {}, p));
  if (r.vitals) {
    const parts = vitalsShown(r.vitals, c.patient.age).filter((v) => v.id !== 'weight');
    if (parts.length) {
      box.append(
        h(
          'p',
          { class: 'vitals-line' },
          h('b', {}, `${t.vitalsLine}: `),
          parts.map((v, i) => [h('span', { class: v.abnormal ? 'abn' : '' }, `${v.label} ${v.text}`), i < parts.length - 1 ? ' · ' : '']),
        ),
      );
    }
  }
  const exam = Object.entries(r.exam ?? {});
  if (exam.length) {
    box.append(
      h(
        'div',
        { class: 'exam' },
        h('b', {}, `${t.examTitle}:`),
        h('ul', {}, exam.map(([id, text]) => h('li', {}, h('span', { class: 'sys' }, `${examLabel(id)}: `), text))),
      ),
    );
  }
  if (r.labs?.length) {
    box.append(
      h(
        'div',
        { class: 'panels' },
        r.labs.map((p) => h('div', { class: 'panel' }, h('b', {}, p.title), labTable(panelRows(c, p, latest)))),
      ),
    );
  }
  for (const test of r.tests ?? []) {
    box.append(h('p', { class: 'report' }, h('b', {}, `${test.name ?? testName(test.id)}: `), test.result));
  }
  return box;
}

// ---------------------------------------------------------------- question

/** Presenting: the presentation intro (first question only) and the attending's line before a question. */
function presentLead(ctx: PanelContext, q: CaseQuestion, step: number): HTMLElement | null {
  const intro = step === 0 ? ctx.c.presentation?.intro : undefined;
  if (!intro && !q.lead) return null;
  const box = h('div', { class: 'reveal' });
  if (intro) box.append(h('p', { class: 'muted' }, intro));
  if (q.lead) box.append(h('p', { class: 'said' }, h('b', {}, `${ctx.attendingName}: `), q.lead));
  return box;
}

export function questionPanel(ctx: PanelContext, q: CaseQuestion): HTMLElement {
  const { c, state, track } = ctx;
  const step = state.track(track).step;
  const result = state.resultFor(track, q.id);
  const right = correctIndex(q);
  const questions = questionsFor(c, track);

  const body = h('div', { class: 'qbody scroll', 'data-scroll': 'q' });
  const lead =
    track === 'present' ? presentLead(ctx, q, step) : revealBlock(c, step, step === 0 ? c.opening : c.questions[step - 1].reveal);
  if (lead) body.append(lead);
  body.append(h('p', { class: 'ask', 'data-key': 'ask' }, q.ask));

  const list = h('div', { class: 'options', role: 'radiogroup' });
  q.options.forEach((o, i) => {
    const letter = LETTERS[i];
    let cls = 'option';
    let mark = '';
    if (result) {
      if (i === right) {
        cls += ' right';
        mark = '✓';
      } else if (i === result.chosen) {
        cls += ' wrong';
        mark = '✗';
      } else cls += ' other';
    } else if (ctx.selected === i) cls += ' picked';
    const row = h(
      'button',
      {
        class: cls,
        role: 'radio',
        'aria-checked': String(result ? i === result.chosen : ctx.selected === i),
        'data-nav': true,
        'data-key': `opt-${i}`,
        onclick: () => (result ? undefined : ctx.select(i)),
      },
      h('span', { class: 'letter' }, letter),
      h(
        'span',
        { class: 'grow' },
        h('span', { class: 'otext' }, o.text),
        result && i === result.chosen && i !== right ? h('span', { class: 'yours' }, ` (${t.yourAnswer})`) : null,
        result ? h('span', { class: 'why' }, o.why) : null,
      ),
      h('span', { class: 'mark' }, mark),
    );
    list.append(row);
  });
  if (result) {
    // verdict first, right under the question, then every option with its explanation
    const score = caseScore(c, { case: state.data.case.results, present: state.data.present.results });
    const answered = [...state.data.case.results, ...state.data.present.results].length;
    body.append(
      h(
        'div',
        { class: `verdict ${result.correct ? 'ok' : 'no'}`, 'data-key': 'verdict' },
        h('span', {}, result.correct ? t.correct : fill(t.incorrect, { letter: LETTERS[right] })),
        result.harmful ? h('span', { class: 'harm' }, ` ${t.harmful}`) : null,
        h(
          'span',
          { class: 'points' },
          h('span', { class: `chip ${result.points > 0 ? 'up' : result.points < 0 ? 'down' : 'flat'}` }, fill(t.pointsChange, { points: signed(result.points) })),
          h('span', { class: 'muted' }, fill(t.pointsSoFar, { earned: score.earned, possible: possibleSoFar(ctx, answered) })),
        ),
      ),
    );
  }
  body.append(list);

  let footer: HTMLElement;
  if (result) {
    if (q.keyPoint) body.append(h('div', { class: 'keypoint' }, h('b', {}, `${t.keyPoint}: `), q.keyPoint));
    const last = step === questions.length - 1;
    footer = h(
      'div',
      { class: 'qfoot' },
      h('span', { class: 'muted' }),
      h('button', { class: 'primary', 'data-nav': true, 'data-key': 'continue', onclick: () => ctx.next() }, last ? (track === 'present' ? t.presentFinish : t.finish) : t.continue),
    );
  } else {
    footer = h(
      'div',
      { class: 'qfoot' },
      h('span', { class: 'muted' }, t.pickFirst),
      h(
        'button',
        {
          class: 'primary',
          disabled: ctx.selected === null,
          'data-nav': true,
          'data-key': 'submit',
          onclick: () => ctx.submit(),
        },
        t.submit,
      ),
    );
  }
  return h('div', { class: 'qpanel' }, body, footer);
}

// ---------------------------------------------------------------- end of case

export function finishedPanel(ctx: PanelContext): HTMLElement {
  const { c, state } = ctx;
  const body = h('div', { class: 'qbody scroll', 'data-scroll': 'q' });
  const ending = revealBlock(c, c.questions.length, c.questions.at(-1)?.reveal);
  if (ending) body.append(ending);
  const earned = state.data.case.results.reduce((s, r) => s + r.points, 0);
  const presented = state.isDone('present', questionsFor(c, 'present').length);
  const values = { name: ctx.patientName, attending: ctx.attendingName };
  body.append(
    h('p', { class: 'score' }, fill(t.doneScore, { right: state.correctCount('case'), total: c.questions.length })),
    h('p', {}, fill(t.donePoints, { earned, possible: possibleFor(ctx, 'case') })),
    keyPointList(ctx, 'case'),
    h('p', { class: 'next-step' }, ctx.finish?.nextLine ?? fill(presented ? t.doneNextPresented : t.doneNext, values)),
  );
  return h('div', { class: 'qpanel' }, body, finishFooter(ctx, t.doneLeave));
}

/** Points possible for one track's questions (all of them). */
function possibleFor(ctx: PanelContext, track: Track): number {
  return questionsFor(ctx.c, track).reduce((s, q) => s + maxOf(q, track), 0);
}

/** Points possible for the questions answered so far (case first, then presentation). */
function possibleSoFar(ctx: PanelContext, answered: number): number {
  const all = [
    ...ctx.c.questions.map((q) => maxOf(q, 'case')),
    ...questionsFor(ctx.c, 'present').map((q) => maxOf(q, 'present')),
  ];
  return all.slice(0, answered).reduce((s, n) => s + n, 0);
}

// ---------------------------------------------------------------- after presenting

export function presentFinishedPanel(ctx: PanelContext): HTMLElement {
  const { c, state } = ctx;
  const body = h('div', { class: 'qbody scroll', 'data-scroll': 'q' });
  const score = caseScore(c, { case: state.data.case.results, present: state.data.present.results });
  const values = { name: ctx.patientName, attending: ctx.attendingName };
  body.append(
    h('p', { class: 'score' }, fill(t.presentDoneScore, { ...values, right: state.correctCount('present'), total: questionsFor(c, 'present').length })),
    h('div', { class: 'ces-big' }, fill(t.presentDoneCes, { ...values, ces: score.ces })),
    keyPointList(ctx, 'present'),
  );
  if (ctx.finish) body.append(h('p', { class: 'next-step' }, ctx.finish.nextLine));
  return h('div', { class: 'qpanel' }, body, finishFooter(ctx, t.presentDoneBack));
}

function keyPointList(ctx: PanelContext, track: Track = 'case'): HTMLElement {
  const items = questionsFor(ctx.c, track)
    .map((q) => ({ q, r: ctx.state.resultFor(track, q.id) }))
    .filter((x) => x.r && x.q.keyPoint);
  if (!items.length) return h('p', { class: 'muted' }, t.chartNone);
  return h(
    'ul',
    { class: 'keypoints' },
    items.map(({ q, r }) => h('li', {}, h('span', { class: r!.correct ? 'ok' : 'no' }, r!.correct ? '✓ ' : '✗ '), q.keyPoint)),
  );
}

// ---------------------------------------------------------------- chart (read-only record)

export function chartPanel(ctx: PanelContext): HTMLElement {
  const { c, state } = ctx;
  const step = state.data.case.step;
  const stages = stagesUpTo(c, step);
  const body = h('div', { class: 'qbody scroll chart-view', 'data-scroll': 'chart' });

  // story so far
  const story = h('div', { class: 'section' }, h('h3', {}, t.chartStory));
  for (const s of stages) {
    if (!s.reveal.text?.length) continue;
    story.append(
      h('div', { class: 'entry' }, h('span', { class: 'at' }, s.at), h('div', {}, s.reveal.text.map((p) => h('p', {}, p)))),
    );
  }

  // vitals over time
  const vh = vitalsHistory(c, step);
  if (vh.length) {
    // every vital sign measured so far, in the catalog's order (at a roadside there may be only a pulse at first)
    const latest = vh[vh.length - 1].vitals;
    const ids = latest.map((v) => v.id);
    const table = h(
      'table',
      { class: 'sheet' },
      h('tr', {}, h('th', {}), vh.map((v) => h('th', {}, v.at))),
      ids.map((id) =>
        h(
          'tr',
          {},
          h('td', {}, latest.find((v) => v.id === id)?.label ?? id),
          vh.map((col) => {
            const v = col.vitals.find((x) => x.id === id);
            return h('td', { class: `val${v?.abnormal ? ' flag-H' : ''}` }, v?.text ?? '');
          }),
        ),
      ),
    );
    body.append(h('div', { class: 'section' }, h('h3', {}, t.chartVitals), table));
  }

  // exam, by system, newest note last
  const exam = new Map<string, { at: string; text: string }[]>();
  for (const s of stages) {
    for (const [id, text] of Object.entries(s.reveal.exam ?? {})) {
      if (!exam.has(id)) exam.set(id, []);
      exam.get(id)!.push({ at: s.at, text });
    }
  }
  if (exam.size) {
    body.append(
      h(
        'div',
        { class: 'section' },
        h('h3', {}, t.chartExam),
        h(
          'ul',
          { class: 'exam-list' },
          [...exam].map(([id, notes]) =>
            h(
              'li',
              {},
              h('span', { class: 'sys' }, `${examLabel(id)}: `),
              notes.map((n, i) => [i ? ' → ' : '', notes.length > 1 ? h('span', { class: 'at-inline' }, `${n.at} `) : '', n.text]),
            ),
          ),
        ),
      ),
    );
  }

  // labs flowsheet
  const sheet = labFlowsheet(c, step);
  const labs = h('div', { class: 'section' }, h('h3', {}, t.chartLabs));
  if (!sheet.rows.length) labs.append(h('p', { class: 'muted' }, t.chartNone));
  else {
    labs.append(
      h('p', { class: 'hint' }, t.flagHelp),
      h(
        'table',
        { class: 'sheet' },
        h('tr', {}, h('th', {}), sheet.columns.map((col) => h('th', {}, col)), h('th', { class: 'range' }, t.range)),
        sheet.rows.map((r) =>
          h(
            'tr',
            {},
            h('td', {}, r.name),
            r.cells.map((v) =>
              h('td', { class: `val${v?.flag ? ` flag-${v.flag}` : ''}` }, v ? `${v.display}${v.flag ? ` ${v.flag}` : ''}` : ''),
            ),
            h('td', { class: 'range' }, [r.range, r.unit].filter(Boolean).join(' ')),
          ),
        ),
      ),
    );
  }
  body.append(labs);

  // tests and imaging
  const tests = stages.flatMap((s) => (s.reveal.tests ?? []).map((x) => ({ at: s.at, ...x })));
  if (tests.length) {
    body.append(
      h(
        'div',
        { class: 'section' },
        h('h3', {}, t.chartTests),
        tests.map((x) => h('p', { class: 'report' }, h('span', { class: 'at-inline' }, `${x.at} `), h('b', {}, `${x.name ?? testName(x.id)}: `), x.result)),
      ),
    );
  }

  body.append(story);
  body.append(h('div', { class: 'section' }, h('h3', {}, t.chartKeyPoints), keyPointList(ctx, 'case')));
  return h('div', { class: 'qpanel' }, body);
}
