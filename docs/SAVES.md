# Saving progress

The game saves the player's progress by itself. Nothing needs to be pressed.

## What is saved
- Which cases the player has seen.
- Each floor: met the attending, the shift in progress (beds, answers so far) and past shift results
  (the last 20 per floor).
- Study Space sessions: results and the last menu choices. A session left halfway ends there, and the
  cases that were finished count.
- Random encounters: which were played (with the last result), one left halfway, and the steps until the next.
- The floor the player was on. The game reopens there.
- The student's look from the character creator. With no saved look, the creator opens before play starts.

Code: `src/systems/progress.ts` (what is in a save) and `src/systems/saves.ts` (where it goes).
Settings: `content/settings.json` → `saves`. Messages: `content/dialogue/ui.json` → `saves`.

## When
- A few seconds after any change (`autosaveSeconds`).
- Right after each answer.
- When the player changes floor.
- When the page is hidden or closed.

Nothing is sent if nothing changed.

## Where
- **On its own page** (for example GitHub Pages): in that browser's localStorage, key `mss:save`.
- **In a frame on a website listed in `saves.parentOrigins`**: the website keeps the save. It goes to the
  player's account when they're signed in, or to the device for guests. The website does the sign-in and
  the storage. The game never sees the login.
- **Framed by any other site**, or if the website never answers: the game saves in localStorage, as on
  its own page.

## Messages between the game and the website
Both sides check the sender's window and origin, and always send to an exact origin, never `'*'`.

| Direction | Message | Notes |
|---|---|---|
| game → page | `{type:'mss:ready', version}` | Sent every 0.5 s (up to 10 times) until a load arrives |
| page → game | `{type:'mss:load', signedIn, save: {version, savedAt, data} \| null}` | Only the first one is used |
| game → page | `{type:'mss:save', version, savedAt, save}` | `save` comes back later as `data` |
| page → game | `{type:'mss:saved', ok, where?: 'account'\|'device', reason?: 'too-large'\|'error'}` | |
| game → page | `{type:'mss:signin'}` | The guest pressed Sign in on the title screen; the page opens its sign-in |

## Rules
- **Version guard:** a save from a newer version of the game (a page that was cached and not
  reloaded) is not loaded and never overwritten. The title screen asks the player to reload.
- **Size:** a save must stay under `maxSaveKB` (256 KB, the website's limit). Above that, the game
  first drops internal answer logs and old patient details, then keeps fewer past results. Ordinary
  play stays far below the limit. Even every floor mid-shift with 20 past shifts each is about 230 KB
  once squeezed.
- **Changing the save format:** raise `SAVE_VERSION` in `progress.ts`, and read the older format in
  `restoreProgress`.
