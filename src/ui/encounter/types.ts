import type { CaseFile } from '../../content/catalogs';
import type { encounterText } from '../../content';
import type { EncounterState } from '../../systems/EncounterState';

export interface UpdateOptions {
  /** data-scroll key of a list to scroll to its end after redrawing (e.g. the HPI transcript). */
  scrollToEnd?: string;
  /** data-key of an element to scroll to the top of its list and highlight briefly. */
  highlight?: string;
}

/** What every tab gets to draw itself and to report changes. */
export interface TabContext {
  c: CaseFile;
  state: EncounterState;
  t: typeof encounterText;
  /** Short name for transcripts, e.g. "Dana". */
  patientShort: string;
  /** Redraw the chart after a change. */
  update: (opts?: UpdateOptions) => void;
}

export type TabRenderer = (ctx: TabContext) => HTMLElement;
