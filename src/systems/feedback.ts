// Player feedback: where the player is in the game (attached to a report) and sending a report to the
// Google Form named in content/settings.json → feedback.formLink. See docs/FEEDBACK.md.

import { settings } from '../content';
import type { CaseFile } from '../content/catalogs';
import type { EncounterState } from './EncounterState';
import { progress } from './progress';
import { questionsFor, type Track } from './scoring';
import { saves } from './saves';

/** The open encounter screen, if any (set by EncounterScene). */
export const openEncounter: { now?: { caseFile: CaseFile; state: EncounterState; track: Track } } = {};

export interface FeedbackReport {
  type: string;
  message: string;
  email: string;
  details: string;
}

/** The fields of the Google Form, read from its pre-filled link. */
interface FormTarget {
  action: string;
  fields: Partial<Record<'TYPE' | 'MESSAGE' | 'EMAIL' | 'DETAILS', string>>;
}

/**
 * Reads the pre-filled link (".../forms/d/e/<id>/viewform?usp=pp_url&entry.123=TYPE&entry.456=MESSAGE...")
 * into the address reports are sent to and the entry number of each field. Undefined if it isn't usable.
 */
export function parseFormLink(link: string): FormTarget | undefined {
  if (!link.trim()) return undefined;
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return undefined;
  }
  const m = url.pathname.match(/^(\/forms\/(?:u\/\d+\/)?d\/e\/[^/]+)\//);
  if (url.hostname !== 'docs.google.com' || !m) return undefined;
  const fields: FormTarget['fields'] = {};
  for (const [key, value] of url.searchParams) {
    const word = value.trim().toUpperCase();
    if (key.startsWith('entry.') && (word === 'TYPE' || word === 'MESSAGE' || word === 'EMAIL' || word === 'DETAILS')) {
      fields[word] = key;
    }
  }
  if (!fields.MESSAGE) return undefined;
  return { action: `https://docs.google.com${m[1]}/formResponse`, fields };
}

export const feedbackTarget = parseFormLink(settings.feedback.formLink);

/** One line on where the player is: floor, open case and question, version, save mode, browser. */
export function describeWhere(): string {
  const parts: string[] = [];
  if (progress.currentFloor) parts.push(`Floor: ${progress.currentFloor}`);
  const enc = openEncounter.now;
  if (enc) {
    const qs = questionsFor(enc.caseFile, enc.track);
    const step = enc.state.track(enc.track).step;
    const q = qs[Math.min(step, qs.length - 1)];
    const where = enc.track === 'present' ? 'presentation' : 'encounter';
    parts.push(`Case: ${enc.caseFile.id} (${where}, question ${Math.min(step + 1, qs.length)} of ${qs.length}${q ? `: ${q.id}` : ''})`);
  }
  parts.push(`Version: ${__COMMIT__ || 'dev'}`);
  parts.push(`Saves: ${saves.status.mode}${window.parent !== window ? ' (in a website frame)' : ''}`);
  parts.push(`Screen: ${window.innerWidth}x${window.innerHeight}`);
  parts.push(`Browser: ${navigator.userAgent.slice(0, 160)}`);
  return parts.join(' | ');
}

/** Sends a report. Resolves when the request has gone out (Google's answer can't be read). */
export async function sendFeedback(r: FeedbackReport): Promise<void> {
  const target = feedbackTarget;
  if (!target) throw new Error('Feedback is not set up');
  const body = new URLSearchParams();
  const put = (field: keyof FormTarget['fields'], value: string) => {
    const entry = target.fields[field];
    if (entry && value) body.append(entry, value);
  };
  put('TYPE', r.type);
  put('MESSAGE', r.message);
  put('EMAIL', r.email);
  // a form without a DETAILS field still gets them, after the message
  if (target.fields.DETAILS) put('DETAILS', r.details);
  else if (r.details) body.set(target.fields.MESSAGE!, `${r.message}\n\n[${r.details}]`);
  if (!target.fields.TYPE && r.type) body.set(target.fields.MESSAGE!, `${r.type}: ${body.get(target.fields.MESSAGE!)}`);
  // "no-cors": Google Forms doesn't let other sites read its reply, but it does store the response
  await fetch(target.action, { method: 'POST', mode: 'no-cors', body });
}
