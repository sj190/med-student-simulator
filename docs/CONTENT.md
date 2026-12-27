# Content Pipeline

Music and sound effects are content too (`content/audio/`): see `docs/AUDIO.md`.

## Source of topics

Topics are chosen with the help of a private topic list. It is not part of this repo; where it is and how
to read it are in `CLAUDE.local.md`, which is not committed.

**Rules**
- The list is **read-only** from here. Never edit it.
- Use it to choose *which topics* to teach — not as text to copy.
- **Never copy NBME question stems, vignettes, answer explanations or distinctive phrasing.** Facts are
  restated in our own words; every case is an original scenario.
- Don't load the list into the main conversation. A script builds a compact local index
  (`content/topic-index.csv`), and agents look up single topics only when writing a case on them.

## Case files

- One case per file: `content/cases/<rotation>/<case-id>.json`, validated against
  `content/schema/case.schema.json`. **Run `npm run validate` after any content edit**: it checks every
  case against the schema plus the cross-references (lab, test, exam, finding ids; option letters named in
  text; answer-position patterns), every shift file and `coverage.csv`. `npm run build` runs it first,
  so broken content can't be deployed. The dev console shows the same cross-reference problems.
- Shared catalogs: `content/catalog/labs.json` (analytes with units, ranges and calculated values: the
  game flags H/L from here), `tests.json` (test names), `exam.json` (exam system names, vital-sign
  ranges), `findings.json` (visible findings that can be drawn on the patient).
- Random encounters: their cases are in `content/cases/events/`, and `content/events/` says where each one
  happens (docs/EVENTS.md).
- Case shape (see `content/cases/im/im-dka-01.json`, which has a `_help` block):
  - `patient`: name, age, sex, weight, look (same appearance fields as the floor sprite), greeting.
  - `opening`: the first screen. `text` (story paragraphs), `exam` (system -> finding), `vitals`,
    optional `labs`, `findings` (visible finding ids), `mood` (`unwell` / `neutral`), `time` / `at`.
  - `questions` (5-7): `id`, `kind` (diagnosis, test, management, synthesis, mechanism), `level`
    (step1 / step2), `topicId` (from the topic index), `ask`, `options` (4-6; each has `text` and
    `why`; exactly one has `correct: true`; shown as A, B, C... in file order), `keyPoint`, and
    `reveal`. A wrong option that would hurt the patient can have `harmful: true` (costs more points).
  - `reveal`: what happens after the question (always along the correct path), shown at the top of the
    next question; the last question's reveal is the ending. Fields: `time` (story wording, "6 hours
    later"), `at` (short Chart column label, "Hour 7"), `text`, `exam`, `vitals` (only the ones that
    change), `labs` (panels: `title`, `values` by analyte id, optional `calc` such as `ag`), `tests`
    (`id` + `result`), `findings` (replaces the visible list), `mood`,
    `setting` (the place behind the patient: `ward`, `ed`, `street`, `campus`, `lobby`; it stays until the next change.
    Outside `ward` and `ed` the patient wears their own clothes).
  - `presentation`: `intro` (optional) and 2-3 `questions` (same shape, no `reveal`; optional `lead`
    line from the attending) on connected topics the case questions did not test. Extra kinds allowed:
    complication, lookalike, pharmacology.
- No giveaways: nothing shown before a question is answered (opening, exam, test results, story updates, the
  attending's `lead`, `intro`, the case title) may state its answer or the deciding conclusion.
  "Susceptible to ceftriaxone" before "Which antibiotic?" is a giveaway; findings the player must interpret are not.
- Writing rules: one clearly best answer; options of similar length and form (no "longest answer"
  cue); every option gets a `why`; vary where the correct letter falls.
- `content/coverage.csv` maps topics -> cases so gaps are visible without opening every case. It is built
  by `npm run coverage` (run it after adding or changing a case; `validate` warns when it is out of date).
  Like `topic-index.csv`, it is built from the private topic list, so it stays local (git-ignored).
- `content/study/case-systems.json` lists each case's organ systems for the Study Space. After adding
  cases, run `npm run case-systems`: it suggests systems for new cases from their topics (needs the local
  topic index) and never changes cases already listed; edit the suggestions by hand if needed.
  `validate` warns about cases with no systems.
- `content/topic-index.csv` is built by `npm run topic-index -- "<topic list folder>"` (path in
  `CLAUDE.local.md`). It copies only summary columns, and the result stays local (git-ignored).

## Agents (`.claude/agents/case-author.md`, `case-reviewer.md`)

| Agent | Input | Output |
|---|---|---|
| `case-author` | rotation, target topics, schema | one case file + a 3-line summary |
| `case-reviewer` | one case file | accuracy / consistency / topic-coverage report; no edits |

Flow: pick topics → `case-author` drafts → `case-reviewer` checks → fix → designer spot-checks → ship.
