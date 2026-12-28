/**
 * The waiting notes and their way out (BL-138, PL-11). Pictures go first and `note.json` last, so a
 * folder with a `note.json` is always whole. A note leaves the phone only once GitHub has it all.
 */
import { type GitHubDeps, type SendResult, sendFile } from './github';
import type { KeyProblem } from './key';
import { buildNote, type Note, noteText } from './note';
import type { NoteFile, NoteStore, StoredNote } from './queue';

export function noteOf(stored: StoredNote): Note {
  return buildNote(stored);
}

/** What still has to be sent, in order. */
export function filesOf(stored: StoredNote): [NoteFile, Uint8Array][] {
  const files: [NoteFile, Uint8Array][] = [];
  if (stored.picture) files.push(['shot.jpg', stored.picture]);
  if (stored.marked) files.push(['marked.jpg', stored.marked]);
  files.push(['note.json', new TextEncoder().encode(noteText(noteOf(stored)))]);
  return files.filter(([name]) => !stored.arrived.includes(name));
}

export interface OutboxDeps extends GitHubDeps {
  store: NoteStore;
  key(): string | null;
  /** Called after every step that can change what Settings shows. */
  changed(): void;
  onproblem(problem: KeyProblem): void;
}

export class Outbox {
  sending = false;
  private again = false;

  constructor(private readonly deps: OutboxDeps) {}

  /**
   * Sends every waiting note, oldest first; returns how many arrived. A call while one is running
   * makes that one go round once more instead of starting a second.
   */
  async flush(): Promise<number> {
    if (this.sending) {
      this.again = true;
      return 0;
    }
    this.sending = true;
    this.deps.changed();
    let sent = 0;
    try {
      do {
        this.again = false;
        for (const stored of await this.deps.store.all()) {
          if (stored.status !== 'waiting') continue;
          const result = await this.send(stored);
          if (result === 'arrived') sent++;
          else if (result === 'later') return sent;
          else {
            this.deps.onproblem(result);
            return sent;
          }
        }
      } while (this.again);
    } finally {
      this.sending = false;
      this.deps.changed();
    }
    return sent;
  }

  private async send(stored: StoredNote): Promise<SendResult> {
    for (const [name, bytes] of filesOf(stored)) {
      const key = this.deps.key();
      if (key === null) return 'later';
      const result = await sendFile(this.deps, key, stored.id, name, bytes);
      if (result !== 'arrived') return result;
      stored.arrived.push(name);
      if (name !== 'note.json') await this.deps.store.put(stored);
    }
    await this.deps.store.remove(stored.id);
    this.deps.changed();
    return 'arrived';
  }
}

/** Every waiting note as one file to share by hand, pictures included. */
export function exportNotes(stored: readonly StoredNote[], picture: (b: Uint8Array) => string) {
  const notes = stored
    .filter((s) => s.status === 'waiting')
    .map((s) => ({
      note: noteOf(s),
      shot: s.picture && picture(s.picture),
      marked: s.marked && picture(s.marked),
    }));
  return `${JSON.stringify({ format: 1, notes }, null, 1)}\n`;
}
