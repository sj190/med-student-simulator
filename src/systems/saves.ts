// Saving and loading the player's progress (docs/SAVES.md).
//
// Two ways the game can run:
//  - On its own (its own page): progress is saved in this browser's localStorage.
//  - In a frame on a website listed in content/settings.json (saves.parentOrigins): the website keeps
//    the save (in the player's account, or on the device for guests). The game and the page talk with
//    window.postMessage; the game never sees the website's login.
//
// Messages (every one checked: right window AND an allowed origin; always sent to that exact origin):
//   game -> page  {type:'mss:ready', version}                 (repeated until a load arrives)
//   page -> game  {type:'mss:load', signedIn, save: {version, savedAt, data} | null}   (first one used)
//   game -> page  {type:'mss:save', version, savedAt, save}   (save = what comes back later as data)
//   page -> game  {type:'mss:saved', ok, where?: 'account'|'device', reason?: 'too-large'|'error'}
//   game -> page  {type:'mss:signin'}                         (the page opens its sign-in)

import { settings } from '../content';
import { EncounterState } from './EncounterState';
import { SAVE_VERSION, progress, restoreProgress, snapshotProgress, type SavedProgress, type Squeeze } from './progress';

/** Where the game's saves go right now. */
export type SaveMode =
  | 'loading' // waiting for the website's load message
  | 'local' // on its own: this browser's localStorage
  | 'parent' // in a frame: the website keeps the save
  | 'blocked'; // the save is from a newer game version: nothing is saved (so it isn't overwritten)

export type SaveNotice = 'newer' | 'unavailable' | 'tooLarge';

export interface SaveStatus {
  mode: SaveMode;
  /** In a frame: signed in, so saves go to the account. */
  signedIn: boolean;
  /** In a frame: where the website said the last save went. */
  where?: 'account' | 'device';
  /** A problem worth telling the player about. */
  notice?: SaveNotice;
}

const STORAGE_KEY = 'mss:save';
const READY_EVERY_MS = 500;
const READY_TRIES = 10;

interface Envelope {
  version: number;
  savedAt: number;
  data: SavedProgress;
}

function isEnvelope(v: unknown): v is Envelope {
  const e = v as Envelope | null;
  return (
    !!e &&
    typeof e === 'object' &&
    typeof e.version === 'number' &&
    typeof e.savedAt === 'number' &&
    !!e.data &&
    typeof e.data === 'object'
  );
}

function originOf(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    return new URL(url).origin;
  } catch {
    return undefined;
  }
}

class Saves {
  status: SaveStatus = { mode: 'loading', signedIn: false };
  /** Resolves once the save (if any) has been loaded and the game can start. */
  readonly ready: Promise<void>;

  private resolveReady!: () => void;
  private parentOrigin?: string;
  private lastSent?: string;
  private loaded = false;
  private saveTimer?: number;
  private listeners = new Set<(s: SaveStatus) => void>();

  constructor() {
    this.ready = new Promise((resolve) => (this.resolveReady = resolve));
  }

  /** Starts saving: loads the save, then saves changes every few seconds and when the page is hidden. */
  start(): void {
    const framed = window.parent !== window;
    if (!framed) this.useLocal();
    else this.askParent();

    EncounterState.onChange = () => this.requestSave();
    window.setInterval(() => this.saveNow(), Math.max(1, settings.saves.autosaveSeconds) * 1000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') this.saveNow();
    });
    window.addEventListener('pagehide', () => this.saveNow());
  }

  /** Listen for status changes (returns a function that stops listening). */
  onStatus(fn: (s: SaveStatus) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Save soon (several changes in a row become one save). */
  requestSave(): void {
    if (this.saveTimer !== undefined) return;
    this.saveTimer = window.setTimeout(() => {
      this.saveTimer = undefined;
      this.saveNow();
    }, 400);
  }

  /** Saves now if anything changed since the last save. */
  saveNow(): void {
    if (!this.loaded || (this.status.mode !== 'local' && this.status.mode !== 'parent')) return;
    const data = this.snapshot();
    if (!data) {
      this.setStatus({ notice: 'tooLarge' });
      return;
    }
    const json = JSON.stringify(data);
    if (json === this.lastSent) return;
    const savedAt = Date.now();
    if (this.status.mode === 'local') {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: SAVE_VERSION, savedAt, data }));
        this.lastSent = json;
      } catch {
        this.setStatus({ notice: 'unavailable' });
      }
      return;
    }
    window.parent.postMessage({ type: 'mss:save', version: SAVE_VERSION, savedAt, save: data }, this.parentOrigin!);
    this.lastSent = json;
  }

  /** In a frame, as a guest: ask the website to open its sign-in page. */
  signIn(): void {
    if (this.status.mode === 'parent' && this.parentOrigin) {
      this.saveNow();
      window.parent.postMessage({ type: 'mss:signin' }, this.parentOrigin);
    }
  }

  get canSignIn(): boolean {
    return this.status.mode === 'parent' && !this.status.signedIn;
  }

  // ------------------------------------------------------------------ internals

  /** The progress as JSON, squeezed if needed to fit under maxSaveKB. undefined = can't fit. */
  private snapshot(): SavedProgress | undefined {
    const max = settings.saves.maxSaveKB * 1024 * 0.95; // a little room for the message around it
    // drop the event logs and old patient details first; trim the list of past shift results last
    for (const keep of [settings.saves.keepResults, 5, 1]) {
      for (const squeeze of [0, 1, 2, 3] as Squeeze[]) {
        const data = snapshotProgress(keep, squeeze);
        if (new Blob([JSON.stringify(data)]).size <= max) return data;
      }
    }
    return undefined;
  }

  private setStatus(change: Partial<SaveStatus>): void {
    this.status = { ...this.status, ...change };
    for (const fn of this.listeners) fn(this.status);
  }

  /** Puts a loaded save back. Returns false (and blocks saving) if it is from a newer game version. */
  private apply(env: Envelope | null): boolean {
    if (env && env.version > SAVE_VERSION) {
      this.setStatus({ mode: 'blocked', notice: 'newer' });
      return false;
    }
    if (env) {
      try {
        restoreProgress(env.data, env.version);
      } catch (err) {
        console.warn('Could not read the saved progress; starting fresh.', err);
      }
    }
    // What was just loaded counts as saved (no need to send it straight back).
    this.lastSent = JSON.stringify(this.snapshot());
    this.loaded = true;
    return true;
  }

  private useLocal(): void {
    let env: Envelope | null = null;
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
      if (isEnvelope(raw)) env = raw;
    } catch {
      /* no save, or not readable: start fresh */
    }
    if (this.apply(env)) this.setStatus({ mode: 'local' });
    this.resolveReady();
  }

  private askParent(): void {
    const allowed = settings.saves.parentOrigins;
    // The page's origin, if the browser tells us (so 'ready' only goes to the right place).
    const known = location.ancestorOrigins?.[0] ?? originOf(document.referrer);
    if (known && !allowed.includes(known)) {
      // Framed by a site that isn't on the list: play as if on our own.
      this.useLocal();
      return;
    }
    const targets = known ? [known] : allowed;

    const onMessage = (ev: MessageEvent): void => {
      if (ev.source !== window.parent || !allowed.includes(ev.origin)) return;
      if (this.parentOrigin && ev.origin !== this.parentOrigin) return;
      const msg = ev.data as { type?: unknown } | null;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'mss:load') this.onLoad(ev.origin, msg as { signedIn?: unknown; save?: unknown });
      else if (msg.type === 'mss:saved') this.onSaved(msg as { ok?: unknown; where?: unknown; reason?: unknown });
    };
    window.addEventListener('message', onMessage);

    let tries = 0;
    const sendReady = (): void => {
      if (this.parentOrigin || this.status.mode !== 'loading') return;
      if (tries >= READY_TRIES) {
        // The page never answered: keep progress in this browser instead.
        window.removeEventListener('message', onMessage);
        this.useLocal();
        return;
      }
      tries++;
      for (const origin of targets) window.parent.postMessage({ type: 'mss:ready', version: SAVE_VERSION }, origin);
      window.setTimeout(sendReady, READY_EVERY_MS);
    };
    sendReady();
  }

  private onLoad(origin: string, msg: { signedIn?: unknown; save?: unknown }): void {
    if (this.parentOrigin || this.status.mode !== 'loading') return; // only the first load counts
    this.parentOrigin = origin;
    const signedIn = msg.signedIn === true;
    const env = isEnvelope(msg.save) ? msg.save : null;
    if (this.apply(env)) {
      this.setStatus({ mode: 'parent', signedIn, where: signedIn ? 'account' : 'device' });
    } else {
      this.setStatus({ signedIn });
    }
    this.resolveReady();
  }

  private onSaved(msg: { ok?: unknown; where?: unknown; reason?: unknown }): void {
    if (this.status.mode !== 'parent') return;
    if (msg.ok === true) {
      const where = msg.where === 'account' || msg.where === 'device' ? msg.where : this.status.where;
      this.setStatus({ where, notice: undefined });
    } else {
      const tooLarge = msg.reason === 'too-large';
      // a failed write is tried again at the next autosave; one that is too large waits for a change
      if (!tooLarge) this.lastSent = undefined;
      this.setStatus({ notice: tooLarge ? 'tooLarge' : 'unavailable' });
    }
  }
}

export const saves = new Saves();

/** Remembers the floor the player is on (the game reopens there) and saves. */
export function enteredFloor(floorId: string): void {
  progress.currentFloor = floorId;
  saves.requestSave();
}
