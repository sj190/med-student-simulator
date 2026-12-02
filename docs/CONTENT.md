# Content Pipeline

## Source of topics

The designer keeps a study topic database in a separate local project (its path is in
`CLAUDE.local.md`, which is not committed, because this repo will be public):
`<topic-db>\data\entries\*.json` (~1,200 topic entries; fields include `name`, `home_shelf`, `_derived.count` / `shelves` / `tested_as`,
`best_initial_test`, `management`, `lookalikes`, `traps`).

**Rules**
- That project is **read-only** from here. Never edit it.
- Use it to choose *which topics* to teach and how often they are tested — not as text to copy.
- **Never copy NBME question stems, vignettes, answer explanations or distinctive phrasing.** Facts are
  restated in our own words; every case is an original scenario.
- Don't load raw entries into the main conversation. A script builds a compact index
  (`content/topic-index.csv`: id, name, shelf, times tested, tested-as) and agents read single entries
  only when writing a case on that topic.

## Case files

- One case per file: `content/cases/<rotation>/<case-id>.json`, validated against
  `content/schema/case.schema.json`.
- Shared catalogs (normal results live here; cases only list what differs):
  `content/catalog/labs.json` (analytes, orderable panels, calculated values), `tests.json` (ECG,
  imaging, procedures), `history.json` (question bank with default answers), `exam.json` (systems with
  normal findings, vital-sign ranges). A `treatments.json` may follow in M3.
- Case shape (M2 draft; see `content/cases/im/im-dka-01.json`): patient, intro lines, vitals, history
  answer overrides + extra follow-up questions, exam/lab/test overrides, `orderValue` (required / helpful /
  neutral / harmful orders), differential with expected marks, correct diagnosis, treatment options with
  ratings. Any override can carry `supports` / `refutes` (diagnosis ids) and `teach` (why it matters).
- In dev, the browser console warns about case typos (unknown lab, question, diagnosis id...).
- `content/coverage.csv` maps topics → cases so gaps are visible without opening every case.

## Agents (defined in `.claude/agents/` once the schema exists)

| Agent | Input | Output |
|---|---|---|
| `case-author` | rotation, target topics, schema | one case file + a 3-line summary |
| `case-reviewer` | one case file | accuracy / consistency / topic-coverage report; no edits |

Flow: pick topics → `case-author` drafts → `case-reviewer` checks → fix → designer spot-checks → ship.
