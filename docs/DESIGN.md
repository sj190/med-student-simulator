# Game Design Document

Title: **Med Student Simulator**

A free, browser-based, top-down 2D RPG where the player is a medical student on a hospital campus.
Gameplay centers on patient encounters that teach USMLE Step 1 and Step 2 CK / shelf content.

Audience: the public, played from a shared link. Original art, characters and story throughout.

---

## 1. Core loop

1. Ride the hospital elevator to a floor: one floor per shelf exam (section 6).
2. Check in with that floor's attending to start a **shift**: 10 patients are drawn from the floor's
   case pool and put in its 10 beds (section 6a).
3. Walk to each room and talk to the patient. The first time, a **battle-style transition** plays
   (screen flash + wipe), then the **Encounter Screen** opens.
4. Work through the case as a series of NBME-style questions (diagnosis, tests, management, new
   information); the patient and results change as the case moves on.
5. Return to the attending to **present** each patient and receive feedback + a debrief.
6. Shift ends (all patients presented, or **ended early**): **Clinical Evaluation Score** for the shift.
   Shifts roll up into a **shelf-style grade**.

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
   mucous membranes, sweating, leg edema (both legs, or one leg for a DVT), JVD, ascites, malar rash, petechiae, tremor, and equipment
   (nasal cannula, IV line, IV fluids, insulin or heparin infusion, emesis basin). Each case stage lists which are
   visible, so they appear, change and resolve as the case moves on.
8. **Results are recorded** per question (chosen option, correct or not, question type, Step level,
   topic, order, points) and scored (section 3).
9. Patients without a case file yet ("case coming soon" placeholders that fill empty beds) show a short
   note. They have no "!" marker and don't count toward the shift.

Design rules:
- **No time limits.**
- Wording is always our own; never NBME text.
- The end of the encounter shows how the case ended, the key points and the case points, then sends the
  player back to the workroom to present the patient (section 4).

## 3. Clinical Evaluation Score (CES)

Scored from each patient's recorded answers. All numbers live in `content/scoring.json` (designer-tunable).

| Event | Default |
|---|---|
| Case question answered correctly (one try) | +10 (can be set per question type) |
| Case question answered incorrectly | 0 |
| Wrong option the case marks `harmful` (would hurt the patient) | -5 instead of 0 |
| Presentation question correct / wrong | +5 / 0 |

- **Patient CES** = points earned / points possible (case + presentation questions) x 100, never below 0.
  Setting `presentation.asBonus` to true makes presentation points extra instead of part of the total.
- After every answer the verdict line shows the change ("+10 points", "0 points", "-5 points") and the
  running "X of Y points so far"; the left panel shows "Points earned / possible". Tone stays neutral.
- **Shift CES** = average of the shift's patients.
- **Ending a shift early**: only patients whose case is finished are graded. A finished patient who
  wasn't (fully) presented is scored on the case questions plus the presentation questions answered.
  Unfinished patients are listed as not counted. If none are finished, the shift has no grade. **Grade** from the shift CES:
  **Honors >= 90 · High Pass 80-89 · Pass 65-79 · Fail < 65** (thresholds in `scoring.json`).
- The shift summary screen appears after the last patient is presented. The result is kept in memory
  (saved, docs/SAVES.md). Later: rotation grade from the average of its shifts.

## 4. Presenting to the attending

After finishing a patient's case, the player walks back to the workroom and talks to the attending
(Dr. Hale), who has a "!" over her head while someone is ready to present. The attending offers a choice first (present now, end the shift early, not now). Presenting opens the same
screen as the encounter: the attending on the left, then 2-3 extra NBME-style questions on high-yield
topics connected to the case that the case itself did not test (a drug mechanism, a lookalike, a
complication), each with explanations and a key point. The Chart stays available. Leaving midway keeps
progress. The questions live in the case file (`presentation`). Patients can be presented in any order,
one per conversation. Once every patient is presented, the attending opens the **shift summary**:
CES per patient, shift CES and grade.

## 5. Teaching content

- Each case targets several USMLE/NBME topics, at both Step 1 (mechanism) and Step 2 CK (management) levels.
- Topic selection is guided by a private topic list (see `docs/CONTENT.md`).
  **No NBME question text, vignettes or explanations are copied into the game.** Cases are original.
- Every case passes a separate medical-accuracy review before it ships.
- An in-game note states the game is for education, not medical advice.

## 6. World

- One hospital building with **one floor per shelf exam**, connected by an **elevator** (a floor-select
  menu; number keys pick a floor, L the lobby). All floors are open from the start. Floors (level · look):
  L **Lobby** (the game starts here) · 1 **Family Medicine** (outpatient clinic) · 2 **Pediatrics**
  (colourful pediatric ward) · 3 **OB/GYN** (labor & delivery and postpartum) · 4 **Surgery** (post-op
  ward next to the ORs) · 5 **Internal Medicine** (inpatient ward) · 6 **Neurology** (stroke/neuro unit) ·
  7 **Psychiatry** (inpatient psychiatric unit) · ED **Emergency Department** (ground floor). A lit display over each elevator shows the floor number.
- Every ward has its own layout and look (own tiles), its own attending in a workroom (or equivalent),
  an elevator and **10 patient beds**, plus a **signature space** with a big picture-piece, its own
  staff member and things to look at:
  - IM: break room, a **city-view window** in the team workroom, a **thank-you card board** in the hallway.
  - Surgery: OR entrance with scrub sinks, an **OR viewing gallery** (a big window onto an operation)
    and surgical family waiting with a status screen.
  - OB/GYN: L&D rooms (each with an infant warmer), the central fetal-monitor board, and the
    **nursery window** (swaddled babies with name cards) where a grandparent stands looking in.
  - Peds: the playroom with its mural, an **aquarium** and a volunteer who reads to the children;
    growth-check nook.
  - Psych: day room, group room, comfort room and the **Quiet Garden**, a walled courtyard through
    glass doors at the end of the hallway (raised beds, bird bath, trees, benches, an OT).
  - Neuro: stroke unit, a **scan wall** of CT/MRI screens in the reading room (with a
    neuroradiologist), the EEG lab's **brain-wave screen**, rehab gym.
  - FM: clinic waiting room with a **community board** (walking group, market, BP checks) and a
    community health worker; an **eye chart** in triage; exam rooms.
  - ED: two glass-fronted **trauma bays** joined by a red floor line to the ambulance doors (which open onto
    the campus), a big patient tracking board, triage, CT, a decontamination shower and an isolation room.
- **Lobby** (ground floor): information desk (with a sign hanging over it), café, gift shop, waiting area, floor directory by the
  elevators. Its main doors lead out to the **campus**: a courtyard with the hospital front, the
  **School of Medicine** and the **library** (both locked for now: future areas), a fountain plaza,
  paths, trees, benches and a shuttle stop. This is the first step toward the open-world campus.
- **People everywhere**: nurses, residents, students, therapists, visitors. They stand, pace or wander
  and say one short plain line per talk (the designer edits and adds the lines, and writes any humour,
  in `content/dialogue/<floor>-world.json`). **Things to look at** (boards, windows, locked doors)
  say a line too.
- How a floor is built: `docs/FLOORS.md`. One floor = a map + `content/floors/<id>.json` + the
  attending's lines (+ the world file); all floors share the same game code.
- Later: the School of Medicine and the library as places to go (classes, studying), side characters
  with stories, a storyline across the year, mini-games (e.g., suturing, ECG reading, ultrasound).

### 6a. Shifts and case pools (designer, 2026-12-07)
- Each floor has a **case pool**: every case in `content/cases/<floor>/`.
- Checking in with the attending starts a shift: **10 patients drawn at random** from the pool, no
  repeats within a shift. The game remembers which cases the student has already opened and **draws
  unseen cases first**; seen cases repeat only once the pool is used up. Beds left over get "case
  coming soon" placeholders.
- A full shift is long (~80-100 questions), so the student can **end the shift early** by talking to
  the attending (who confirms first); the grade then covers the patients actually finished.
- Leaving a floor mid-shift keeps that shift; coming back resumes it. After a shift ends the attending
  offers a new one (and the last summary).
- **Pool targets** (filled in batches later; `docs/ROADMAP.md` M7): IM 60, Peds 40, OB/GYN 30,
  Surgery 30, Psych 30, Neuro 30, FM 30. The ED starts with 10. **Launch goal: 20 per floor.**

### 6c. Random encounters (designer, 2026-12-21)
- Outside the wards the student runs into medical moments: **emergencies** (a car crash or an injured
  cyclist on the street, a runner with heat stroke, an allergic reaction in the café, a visitor who faints in
  the gift shop) and **curbside consults** (a student from Surgery, OB/GYN or Family Medicine asks for an opinion).
- They come after a random number of steps, can be declined, and are scored on their own: they don't count
  toward a shift. Emergencies start with what a bystander can do, then follow the patient into the ED.
- How to add or edit one: `docs/EVENTS.md`.

### 6b. Study Space (floor 8, 2026-12-10)
- A top floor for **custom study sessions**: a Study Hall with rows of computer carrels. Sitting at
  any of them opens the **session menu**. Only the existing cases are used (no study-only cases).
- The menu filters cases by **shelf** (the floors' case pools), **organ system** and **subject**
  (pharmacology, pathophysiology & mechanisms, diagnosis & lookalikes, tests & workup, management,
  complications). Any number of buttons per group; none = all. A case must match every group, and any
  button within a group. Each button shows how many cases it would give; the total is shown live.
- Options: number of cases (5 / 10 / 20 / all), unseen cases first, random order, and the attending's
  follow-up (presentation) questions after each case (asked by the case's own floor attending).
- Cases open **back to back** on the encounter screen: no walking, no bedside greeting. After each case:
  "Next case" (or "Continue: the attending's questions") or "End session". Leaving a case early pauses
  it: back to the case, skip it, or end the session. The session ends with a **summary** (CES per case,
  session CES and grade), scored exactly like shift patients.
- **Counting:** study sessions do **not** count toward any floor's shifts or shift grades (they are kept
  separately). Cases opened in a session **do** count as "seen", so shifts and "unseen first" both move
  on to cases the student hasn't done yet.
- Organ systems come from `content/study/case-systems.json` (each case's systems, suggested from its
  topics by `npm run case-systems`, hand-editable); subjects come from the kinds of questions a case
  has (`content/study/study.json`).

## 7. Player character

Customizable **skin tone, hair (style + color) and clothes**. Built from layered sprites so options
combine freely.

- The **character creator** opens the first time someone plays (before the first floor), and again from
  "Change your look" on the title screen or in the pause menu (Esc). It has a large turning preview, rows of choices and a Random button.
- Choices: `content/characters/creator.json` (colors and names; hair styles short/long/bun/buzz; coats
  short/long/none). Texts: `content/dialogue/ui.json` → `creator`. A new player starts from
  `content/characters/player-default.json`.
- The chosen look is saved with progress (`progress.appearance`).

## 8. Progression and collection

- **Disease Index**: an entry unlocks the first time the player correctly diagnoses a disease. It shows
  a summary card of high-yield facts.
- Shelf-style grades per rotation; a transcript screen.

## 9. Saving

What to save (all in memory now, kept in `src/systems/progress.ts`): which cases have been seen
(`CaseHistory.toJSON()`), and per floor: met the attending, shifts started, the current shift
(patients + every encounter's answers) and past shift results.

- **Local save** in the browser (automatic). Players can close the tab and continue later **on the same
  browser and device**. It is lost if they clear site data or switch devices.
- **Save code export/import** (copy a text code, paste it on another device) as a no-account backup.
- Possible later: optional accounts with cloud saves (needs a small backend service).

## 10. Art

- Top-down pixel art, original. The designer's sketches (`art/sketches/`) are the style reference.
- 2x pixel art (32 px tiles, 32 x 48 characters), all drawn in code; style rules and where each kind of
  art lives are in `docs/ART.md`. The graphics revamp (2026-12, four stages) replaced all the first
  placeholder art: characters and creator, hospital and floor tiles, the case-screen patient with every
  visible finding, and the title screen.

## 11. Tech

| Piece | Choice | Why |
|---|---|---|
| Engine | Phaser 4 + TypeScript | Mature 2D web engine, good for tile-based games |
| Build | Vite | Fast dev server, simple static build |
| Maps | Tiled (`.tmj` JSON) | Standard tile-map editor; Phaser loads it directly |
| Content | JSON case files + JSON Schema | Content separate from code; validated automatically |
| Hosting | GitHub Pages (or itch.io) | Free static hosting with a public link |
| Saves | `localStorage` + save codes | No server needed |
