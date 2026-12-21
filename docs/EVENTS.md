# Random encounters

Medical moments outside the wards: an emergency on the street or in the lobby, or a student from another
service who walks up and asks for an opinion (a curbside consult). They happen in the **lobby**, on the
**campus** and in the **Study Space**, after a random number of steps walked there.

Each encounter is two files, and neither is code:

- `content/events/<id>.json`: where it happens, who is there, what they say. Copy an existing one to start.
- `content/cases/events/<case-id>.json`: the medicine. A normal case file (docs/CONTENT.md) with
  `"rotation": "events"` and 5 questions, plus 2-3 follow-up questions.

## How it plays
1. A line of narration, a "!" over someone, and a line in the corner saying where to go. For a consult,
   the student walks up to the player and starts talking.
2. "Help" / "Not now". Saying no is fine: they wait there until the player leaves the area.
3. The case on the usual case screen, then follow-up questions. Emergencies end up in the Emergency
   Department with Dr. Raman; consults end with that service's resident.
4. The score and grade. They don't count toward any shift. Encounters met so far can be repeated in the
   Study Space (shelf "Random encounters met so far").

An encounter left halfway is saved and waits in the same place. New encounters come first; when all of an
area's encounters have been played, they repeat much less often, the oldest first.

## The event file

| Field | Meaning |
|---|---|
| `id`, `title` | the id is the file name |
| `kind` | `emergency` or `consult` |
| `caseId` | the case file |
| `floors` | where it can happen: `lobby`, `campus`, `study` |
| `place` | shown under the patient's name on the case screen |
| `spot` | emergency: the place in the map (an "event spot", list below) ... |
| `person` | ... or the person it happens to (an id from `content/dialogue/<floor>-world.json`) |
| `spots` | consult: the spot the student comes from, for each floor |
| `asker` | consult: the student (`id`, `name`, `look`) |
| `patient` | emergency: how the patient is drawn: `pose` (`stand`, `sit`, `lie`), `dx` / `dy` in tiles from the spot. Their look comes from the case |
| `cast` | bystanders: `id`, `name`, `look`, `dx`, `dy`, `pose` |
| `props` | drawings: `car-crashed`, `car-door-open`, `bike-fallen`, `first-aid-table` (`src/art/eventProps.ts`) |
| `alert`, `intro`, `decline`, `after` | lists of lines. `Name: words` is spoken, `(words)` is narration |
| `objective` | the line in the corner |
| `handoff` | who asks the follow-up questions: a ward's id (its attending), or a person with `name`, `shortName`, `appearance` |

The intro must agree with the case's opening text. After the intro the patient says the case's `greeting`.

Event spots: campus `street-west`, `street-east`, `hospital-door`; lobby `elevators`; study
`elevator-door`. New ones are added in the floor's script with `f.eventSpot(name, x, y, { w, h })`.

## Settings
- `content/settings.json` → `events`: on/off and how many steps between encounters.
- `content/dialogue/events.json`: the shared words (Help, Not now, the result line...).
- `npm run validate` checks every encounter: the case, places, people and drawings exist.

Code: `src/systems/randomEvents.ts` (when, where, playing it), `src/content/events.ts` (the file format).
Testing in the dev build: in the console, `game.scene.getScene('Floor').encounters.force('car-crash')`.
