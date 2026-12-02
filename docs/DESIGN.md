# Game Design Document

Title: **Med Student Simulator**

A free, browser-based, top-down 2D RPG where the player is a medical student on a hospital campus.
Gameplay centers on patient encounters that teach USMLE Step 1 and Step 2 CK / shelf content.

Audience: the public, played from a shared link. Original art, characters and story throughout.

---

## 1. Core loop

1. Walk the campus and enter a department building.
2. Start a **shift**: the attending assigns patients in rooms on that floor.
3. Walk to each room and talk to the patient. The first time, a **battle-style transition** plays
   (screen flash + wipe), then the **Encounter Screen** opens.
4. Work through the case as a series of NBME-style questions (diagnosis, tests, management, new
   information); the patient and results change as the case moves on.
5. Return to the attending to **present** each patient and receive feedback + a debrief.
6. Shift ends: **Clinical Evaluation Score** for the shift. Shifts roll up into a **shelf-style grade**.

## 2. Encounter Screen

Each encounter is a short **case told through 5–7 NBME-style multiple-choice questions** (our own
wording). The case moves forward as questions are answered: new results, a time jump, a change in the
patient. Players are not given a menu of every possible test or order; the questions do the choosing.

Layout:
- **Left:** a full-body picture of the patient (sitting on the edge of the bed) with visible exam
  findings drawn on, then name, current vitals and a row of progress dots (one per question).
- **Right:** the **question panel** (new information, the question, options A–E, then the
  explanations and Continue) or the read-only **Chart**, switched with a toggle or Tab.

### Decisions (designer, 2026-12-02; replaces the first tabbed M2 design)
1. **Transition.** The first time the player talks to a patient: battle-style transition (white flashes,
   then dark bands sweep in from alternating sides). Talking to that patient again reopens the encounter
   where it was left after a short fade. Leaving returns to the floor.
2. **Opening stem.** A short vignette: who the patient is, chief complaint and key history, exam lines,
   initial vitals, any bedside results, and what is visible on the patient.
3. **Questions.** 5–7 per encounter, about 5 options each, one best answer. Mix the types: most likely
   diagnosis, best initial / most accurate test, next step in management, **synthesis of new
   information** (new results or a change in the patient, then "what now?"), and optionally one Step 1
   mechanism question.
4. **One try per question.** The player picks an answer and submits (A–E or 1–5, then Enter, or click).
   Afterwards the screen shows whether it was right, **the best answer, and a short explanation for every
   option**, plus a key point. The case then continues on the correct path, whatever was chosen.
5. **Reveals (the case evolves).** After each question a reveal can add: new lab panels (with ranges and
   H/L flags from the shared lab catalog, and calculated values such as the anion gap), test and imaging
   reports, exam changes, a time jump ("6 hours later"), new vitals, and a new set of visible findings.
   It is linear: the player always continues on the correct path.
6. **Chart.** Read-only record of everything revealed so far, so the player never has to scroll back:
   vitals over time, a lab table (one column per time point), exam notes by system, tests, the story so
   far, and the key points of answered questions.
7. **Visible findings.** Drawn on the full-body patient from a shared, reusable set
   (`content/catalog/findings.json`): breathing patterns (Kussmaul, tachypnea; animated at the patient's
   current respiratory rate), colour (pallor, jaundice with scleral icterus, cyanosis, flushing), dry
   mucous membranes, sweating, leg edema, JVD, ascites, malar rash, petechiae, tremor, and equipment
   (nasal cannula, IV line, IV fluids, insulin infusion, emesis basin). Each case stage lists which are
   visible, so they appear, change and resolve as the case moves on.
8. **Results are recorded** per question (chosen option, correct or not, question type, Step level,
   topic, order) so M3 can score from them.
9. Patients without a case file yet show a short "case coming soon" note.

Design rules:
- **No time limits.**
- Wording is always our own; never NBME text.
- The end of the encounter shows how the case ended and the key points. Presenting to the attending and
  the extra high-yield questions come in M3 (section 4).

## 3. Clinical Evaluation Score (CES)

Scored from the encounter's question results, plus the attending's debrief. Tunable numbers live in one
config file (M3).

| Event | Effect |
|---|---|
| Encounter question answered correctly on the first try | earns its points (e.g. equal share of 100) |
| Encounter question answered incorrectly | no points for that question (explanation still shown) |
| Harder question types (synthesis, mechanism) | may be weighted higher (tunable) |
| Debrief questions with the attending answered correctly | small bonus |

Shift CES = average of the shift's cases. Rotation grade from the average of its shifts:
**Honors ≥ 90 · High Pass 80–89 · Pass 65–79 · Fail < 65** (tunable).

## 4. Debrief ("pimping" by the attending)

After the encounter the player presents the patient to the attending (Dr. Hale), who asks 2–3 extra
NBME-style questions on high-yield topics connected to the case that the encounter itself did not cover
(e.g., mechanism of the drug used, a lookalike disease, a complication). Each has an explanation. (M3)

## 5. Teaching content

- Each case targets several USMLE/NBME topics, at both Step 1 (mechanism) and Step 2 CK (management) levels.
- Topic selection is guided by the designer's NBME study database (see `docs/CONTENT.md`).
  **No NBME question text, vignettes or explanations are copied into the game.** Cases are original.
- Every case passes a separate medical-accuracy review before it ships.
- An in-game note states the game is for education, not medical advice.

## 6. World

- Hospital campus with one building per rotation: **Internal Medicine, Surgery, OB/GYN, Psychiatry,
  Neurology, Pediatrics, Family Medicine**. All are open to explore from the start.
- First playable area: **the IM inpatient floor** — player, IM attending, 3 patient rooms.
- Later: side characters (residents, nurses, classmates), a storyline across the year, mini-games
  (e.g., suturing, ECG reading, ultrasound).

## 7. Player character

Customizable **skin tone, hair (style + color) and clothes**. Built from layered sprites so options
combine freely.

## 8. Progression and collection

- **Disease Index**: an entry unlocks the first time the player correctly diagnoses a disease. It shows
  a summary card of high-yield facts.
- Shelf-style grades per rotation; a transcript screen.

## 9. Saving

- **Local save** in the browser (automatic). Players can close the tab and continue later **on the same
  browser and device**. It is lost if they clear site data or switch devices.
- **Save code export/import** (copy a text code, paste it on another device) as a no-account backup.
- Possible later: optional accounts with cloud saves (needs a small backend service).

## 10. Art

- Top-down pixel art, original. The designer's sketches (`art/sketches/`) are the style reference.
- Placeholder shapes/tiles first; real art replaces them without code changes.

## 11. Tech

| Piece | Choice | Why |
|---|---|---|
| Engine | Phaser 4 + TypeScript | Mature 2D web engine, good for tile-based games |
| Build | Vite | Fast dev server, simple static build |
| Maps | Tiled (`.tmj` JSON) | Standard tile-map editor; Phaser loads it directly |
| Content | JSON case files + JSON Schema | Content separate from code; validated automatically |
| Hosting | GitHub Pages (or itch.io) | Free static hosting with a public link |
| Saves | `localStorage` + save codes | No server needed |

## 12. Tone and humor

The game should feel the way clinical-year life feels from the inside: **warm, witty and a little
absurd**. Pagers that never stop, endless coffee, notes that won't save, the printer that is always
jammed, being quizzed on rounds, and an attending with a very dry sense of humor.

**Rules for anyone writing dialogue or cases**
1. **Every character has a personality.** Dr. Hale is dry, deadpan and secretly kind. Nurse Okafor is
   the floor's unofficial expert on everything, unbothered and helpful. Patients are people first, each
   with their own voice: Dana is sarcastic about hospital food and names her IV pump; Mr. Reyes treats
   his admission like a vacation; Mrs. Calloway mothers everyone and wants gossip.
2. **Patients can be funny in their own voice**: about hospital food, the pain scale everyone asks
   about, daytime TV, the ceiling tiles.
3. **Never punch down.** The joke is never a patient's illness, body, weight, age, identity, culture,
   background, or the fact that they are sick. Laugh *with* patients and *at* hospital life.
4. **Clinical content stays clean.** Question stems, answer options, lab values, exam findings and
   explanations are clear and accurate: no jokes inside them, nothing that blurs or distorts a fact.
   Humor belongs in dialogue, flavor text, transitions and reveal narration ("6 hours and 3 cups of
   coffee later"), and the short feedback lines around explanations.
5. **Feedback is kind.** Right answers can get a little celebration. Wrong answers get encouragement
   and the explanation, never mockery or sighing.
6. **Short and light.** One joke per beat is plenty; a reveal stays readable as clinical information.
   The `at` Chart labels ("Hour 7") stay plain.

All of this text lives in JSON (`content/dialogue/`, `content/shifts/`, the case files), so it can be
edited without touching code.
