// Everything the player has done in one patient encounter. Kept so the encounter can be reopened with
// its progress, and so M3 can score it (pertinent questions, order necessity, timing of treatments).
// Plain data only, so M5 can save it with JSON.stringify.

export type DdxMark = 'likely' | 'possible' | 'ruledOut';

export type EncounterEventKind =
  | 'open'
  | 'leave'
  | 'ask'
  | 'exam'
  | 'lab'
  | 'test'
  | 'ddx'
  | 'diagnose'
  | 'treat'
  | 'cancel-treat';

export interface EncounterEvent {
  /** 1, 2, 3...: the order things happened in (M3 checks e.g. "potassium resulted before insulin"). */
  seq: number;
  kind: EncounterEventKind;
  id?: string;
  value?: string;
}

export interface Note {
  section: 'history' | 'exam';
  sourceId: string;
  text: string;
}

export interface EncounterData {
  patientId: string;
  caseId: string;
  visits: number;
  asked: string[];
  examined: string[];
  labOrders: string[];
  testOrders: string[];
  ddx: Record<string, DdxMark>;
  diagnosis: string | null;
  treatments: string[];
  notes: Note[];
  log: EncounterEvent[];
  /** Screen state restored on reopen (current tab, open question groups...). */
  ui: { tab: string; openGroups: string[]; labCategory: string; testCategory: string };
}

export class EncounterState {
  readonly data: EncounterData;

  constructor(patientId: string, caseId: string) {
    this.data = {
      patientId,
      caseId,
      visits: 0,
      asked: [],
      examined: [],
      labOrders: [],
      testOrders: [],
      ddx: {},
      diagnosis: null,
      treatments: [],
      notes: [],
      log: [],
      ui: { tab: 'hpi', openGroups: ['onset'], labCategory: '', testCategory: '' },
    };
  }

  get firstVisit(): boolean {
    return this.data.visits === 0;
  }

  private record(kind: EncounterEventKind, id?: string, value?: string): void {
    this.data.log.push({ seq: this.data.log.length + 1, kind, id, value });
  }

  open(): void {
    this.data.visits++;
    this.record('open');
  }

  leave(): void {
    this.record('leave');
  }

  ask(questionId: string, note?: string): void {
    this.record('ask', questionId);
    if (!this.data.asked.includes(questionId)) {
      this.data.asked.push(questionId);
      if (note) this.data.notes.push({ section: 'history', sourceId: questionId, text: note });
    }
  }

  hasAsked(questionId: string): boolean {
    return this.data.asked.includes(questionId);
  }

  examine(systemId: string, note?: string): void {
    this.record('exam', systemId);
    if (!this.data.examined.includes(systemId)) {
      this.data.examined.push(systemId);
      if (note) this.data.notes.push({ section: 'exam', sourceId: systemId, text: note });
    }
  }

  orderLab(orderId: string): void {
    this.record('lab', orderId);
    this.data.labOrders.push(orderId);
  }

  orderTest(testId: string): void {
    this.record('test', testId);
    this.data.testOrders.push(testId);
  }

  markDdx(dxId: string, mark: DdxMark | null): void {
    this.record('ddx', dxId, mark ?? 'clear');
    if (mark) this.data.ddx[dxId] = mark;
    else delete this.data.ddx[dxId];
  }

  diagnose(dxId: string): void {
    this.record('diagnose', dxId);
    this.data.diagnosis = dxId;
  }

  toggleTreatment(optionId: string): void {
    const i = this.data.treatments.indexOf(optionId);
    if (i === -1) {
      this.record('treat', optionId);
      this.data.treatments.push(optionId);
    } else {
      this.record('cancel-treat', optionId);
      this.data.treatments.splice(i, 1);
    }
  }
}
