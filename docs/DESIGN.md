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
4. Gather information, order tests, narrow the differential, diagnose and treat.
5. Return to the attending to **present** each patient and receive feedback + a debrief.
6. Shift ends: **Clinical Evaluation Score** for the shift. Shifts roll up into a **shelf-style grade**.

## 2. Encounter Screen

Large patient portrait, live vitals panel and a menu:

| Menu | What it does |
|---|---|
| **HPI** | Chief complaint + history of present illness, PMH, meds, allergies, social, family history |
| **Physical Exam** | Exam findings by system |
| **Order Labs** | Pick from a full lab catalog (CBC, BMP, LFTs, troponin, ABG, UA, …) |
| **Order Tests** | Imaging, ECG, procedures, special tests |
| **Differential** | Board of candidate diagnoses; the player rules items in/out as results arrive |
| **Diagnose** | Commit to a final diagnosis |
| **Treat** | Choose management / next best step |

Design rules:
- **No time limits.**
- **Every test in the catalog can be ordered for every patient.** Tests a case does not mention return
  normal results. This keeps case files small and makes over-ordering a real choice.
- Each result is tagged in the case file with which diagnoses it supports or argues against, so the
  attending can explain afterwards *why* it mattered.

### Decisions for M2 (designer, 2026-12-02)
1. **Transition.** The first time the player talks to a patient: battle-style transition (white flashes,
   then dark bands sweep in from alternating sides) into the encounter. Talking to that patient again
   reopens the encounter with its saved progress after a short fade. Leaving returns to the floor.
2. **Layout: "clinical chart".** Left: large patient portrait (original code-drawn pixel art from the
   same look as the floor sprite; the patient visibly breathes at their respiratory rate), then
   name/age/sex/room, a vitals box, and a running **Notes** area. Right: a chart with tabs **HPI, Exam,
   Labs, Tests, Differential, Diagnose, Treat** and a **Leave** button. Works with mouse and keyboard
   (1-7 switch tabs, arrows move, Enter/Space choose, Esc leaves).
3. **HPI = ask one question at a time** from a shared question bank grouped as onset/character,
   associated symptoms, PMH, meds, allergies, social, family, ROS. Every patient gets the same bank (so
   the list itself never hints at the diagnosis); cases override the answers that matter and may add
   follow-up questions that appear only after a related question is asked. Answers are in the patient's
   voice; every asked question adds a short line to Notes (so Notes never reveal what was "pertinent").
   The case marks pertinent questions for M3 scoring; the player never sees that flag.
4. **Exam:** pick a system (general, HEENT, cardio, pulm, abdomen, neuro, skin, extremities) to reveal
   its findings. Systems the case doesn't mention return normal findings.
5. **Labs / Tests:** browse by category or search, and order. Results appear instantly with units and
   reference ranges; abnormal values are flagged **H** / **L** (or **A** for abnormal word results).
   Calculated values (anion gap, glucose-corrected sodium, calculated and effective osmolality,
   osmolal gap) appear automatically once their inputs are back.
6. **Differential:** mark each case-provided candidate Likely / Possible / Ruled out. **Diagnose:** pick
   one. **Treat:** select management orders; the order they were chosen in is kept. In M2 all choices are
   only recorded (with their sequence); scoring, debrief and presenting to the attending come in M3.
7. Patients without a case file yet show a short "case coming soon" note.

## 3. Clinical Evaluation Score (CES)

Each case starts at 100. Deductions and bonuses (tunable, kept in one config file):

| Event | Effect |
|---|---|
| Unnecessary test | small penalty (e.g., −2) |
| Harmful / contraindicated test | large penalty |
| Missed key test (never ordered a test the case marks required) | medium penalty |
| Wrong final diagnosis | large penalty |
| Ruling out the correct diagnosis on the differential | medium penalty |
| Harmful treatment | large penalty |
| Correct but suboptimal treatment | small penalty |
| Debrief questions answered correctly | small bonus |

Shift CES = average of the shift's cases. Rotation grade from the average of its shifts:
**Honors ≥ 90 · High Pass 80–89 · Pass 65–79 · Fail < 65** (tunable).

## 4. Debrief ("pimping" by the attending)

After presenting, the attending asks 2–3 NBME-style multiple-choice questions on high-yield topics
connected to the case that the encounter itself did not cover (e.g., mechanism of the drug used,
a lookalike disease, a complication). Each has an explanation.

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
