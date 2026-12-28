/**
 * The logger itself (BL-138): from the tap to a note on its way. Everything it touches is handed in,
 * so tests drive it without a phone; `instance.ts` here wires the real ones.
 */
import type { SendResult } from './github';
import type { KeyProblem } from './key';
import { type Mark, type NoteContext, type NoteType, noteId, type Shot } from './note';
import { Outbox, type OutboxDeps } from './outbox';
import type { Bytes, GrabResult, Picture } from './picture';
import { type SaveOutcome, type StoredNote, saveNote } from './queue';
import { type Target, underPoint } from './targets';

export type Phase = 'idle' | 'capturing' | 'writing' | 'hidden';

export interface LoggerDeps extends Omit<OutboxDeps, 'changed' | 'onproblem'> {
  now(): Date;
  /** Reads the game as it stands. */
  read(): { context: NoteContext; targets: Target[] };
  /** Holds the game still until the returned function is called. */
  freeze(): () => void;
  grab(settleMs: number): Promise<GrabResult>;
  mapping(picture: Picture): Shot['mapping'];
  fromFile(file: Blob): Promise<Picture>;
  marked(clean: Bytes, marks: readonly Mark[]): Promise<Bytes>;
  problem(): KeyProblem | null;
  setProblem(problem: KeyProblem | null): void;
  say(text: string, tone: 'info' | 'warn'): void;
}

const AUTOSAVE_MS = 300;
/** For our own button or panel to leave the screen before a picture. */
const CLEAR_MS = 350;

export const NO_PICTURE: Record<Exclude<GrabResult, { ok: true }>['why'], string> = {
  unsupported: 'This phone can’t share its screen with the game. Attach a screenshot instead.',
  refused: 'No screen sharing, so no picture. Take one now, or attach a screenshot.',
  failed: 'The picture did not come through. Try again, or attach a screenshot.',
};

export class PlaytestLogger {
  phase = $state<Phase>('idle');
  draft = $state.raw<StoredNote | null>(null);
  /** Why there is no picture. */
  missing = $state<string | null>(null);
  /** A note the app closed on; offered once the logger starts. */
  unfinished = $state.raw<StoredNote | null>(null);
  waiting = $state(0);
  sending = $state(false);

  private held: { context: NoteContext; targets: Target[]; resume: () => void } | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  /** Writes to the phone, one after another, so an older version never lands last. */
  private writes: Promise<unknown> = Promise.resolve();
  private readonly outbox: Outbox;

  constructor(private readonly deps: LoggerDeps) {
    this.outbox = new Outbox({
      ...deps,
      changed: () => {
        this.sending = this.outbox.sending;
        void this.count();
      },
      onproblem: (problem) => deps.setProblem(problem),
    });
  }

  /** Looks for an unfinished note, then sends what waits. */
  async start(): Promise<void> {
    await this.count();
    await this.offerUnfinished();
    await this.flush();
  }

  /** The third finger is down: keep this moment. */
  land(): void {
    if (this.phase !== 'idle' || this.held) return;
    const { context, targets } = this.deps.read();
    // The game's state is made of Svelte proxies, which the phone's storage refuses to copy.
    const plain = JSON.parse(JSON.stringify(context)) as NoteContext;
    this.held = { context: plain, targets, resume: this.deps.freeze() };
  }

  /** It was not a tap: play on. */
  letGo(): void {
    if (this.phase !== 'idle') return;
    this.held?.resume();
    this.held = null;
  }

  /** Every finger is up in time. Runs inside the touch: the share prompt needs that. */
  tap(settleMs = 0): Promise<void> {
    const held = this.held;
    if (this.phase !== 'idle' || !held) return Promise.resolve();
    const at = this.deps.now();
    this.phase = 'capturing';
    const grabbing = this.deps.grab(settleMs);
    this.draft = {
      id: noteId(at, this.deps.random),
      createdAt: at.toISOString(),
      status: 'draft',
      type: null,
      text: '',
      marks: [],
      shot: null,
      context: held.context,
      targets: held.targets,
      picture: null,
      marked: null,
      arrived: [],
      pictureLost: false,
    };
    return this.take(grabbing);
  }

  /** The backup button: the same as the gesture, from a click. */
  press(): Promise<void> {
    this.land();
    return this.tap(CLEAR_MS);
  }

  /** Takes the picture again. The game has been held still, so the marks still fit. */
  retake(): Promise<void> {
    if (this.phase !== 'writing' || !this.canRetake) return Promise.resolve();
    this.phase = 'capturing';
    return this.take(this.deps.grab(CLEAR_MS));
  }

  /** Only while the moment is still on screen; not for a note picked up after a restart. */
  get canRetake(): boolean {
    return this.held !== null;
  }

  private async take(grabbing: Promise<GrabResult>): Promise<void> {
    const grab = await grabbing;
    if (grab.ok) this.setPicture(grab.picture, 'capture');
    else this.missing = this.draft?.picture ? null : NO_PICTURE[grab.why];
    this.phase = 'writing';
    this.autosave();
  }

  async attach(file: Blob): Promise<void> {
    try {
      this.setPicture(await this.deps.fromFile(file), 'attached');
    } catch {
      this.deps.say('That picture could not be opened.', 'warn');
    }
  }

  private setPicture(picture: Picture, source: Shot['source']): void {
    const mapping = this.deps.mapping(picture);
    const shot: Shot = { source, width: picture.width, height: picture.height, mapping };
    this.missing = null;
    this.edit({ picture: picture.bytes, shot, pictureLost: false });
  }

  /** Steps aside so the game can be seen; it stays held. */
  hide(): void {
    if (this.phase === 'writing') this.phase = 'hidden';
  }

  show(): void {
    if (this.phase === 'hidden') this.phase = 'writing';
  }

  edit(
    change: Partial<Pick<StoredNote, 'type' | 'text' | 'picture' | 'shot' | 'pictureLost'>>,
  ): void {
    if (!this.draft) return;
    this.draft = { ...this.draft, ...change };
    this.autosave();
  }

  setType(type: NoteType): void {
    this.edit({ type: this.draft?.type === type ? null : type });
  }

  addMark(
    mark: { kind: 'stroke'; points: [number, number][] } | { kind: 'pin'; x: number; y: number },
  ) {
    if (!this.draft) return;
    const { marks, targets } = this.draft;
    const next: Mark =
      mark.kind === 'stroke'
        ? mark
        : {
            ...mark,
            n: marks.filter((m) => m.kind === 'pin').length + 1,
            under: underPoint(targets, mark.x, mark.y),
          };
    this.setMarks([...marks, next]);
  }

  undo(): void {
    if (this.draft) this.setMarks(this.draft.marks.slice(0, -1));
  }

  clearMarks(): void {
    this.setMarks([]);
  }

  private setMarks(marks: Mark[]): void {
    if (!this.draft) return;
    this.draft = { ...this.draft, marks };
    this.autosave();
  }

  /** Words or a mark: an empty note tells nobody anything. */
  get canSave(): boolean {
    return this.draft !== null && (this.draft.text.trim() !== '' || this.draft.marks.length > 0);
  }

  /** Finishes the note: onto the phone first, then on its way. */
  async save(): Promise<void> {
    const { draft } = this;
    if (!draft || !this.canSave || this.phase !== 'writing') return;
    clearTimeout(this.timer);
    this.phase = 'capturing';
    let outcome: SaveOutcome;
    try {
      const marked =
        draft.picture && draft.marks.length > 0
          ? await this.deps.marked(draft.picture, draft.marks)
          : null;
      outcome = await this.write({ ...draft, marked, status: 'waiting', targets: [] });
    } catch {
      this.phase = 'writing';
      this.deps.say('The note could not be saved on this phone. It is still open.', 'warn');
      return;
    }
    this.close();
    if (outcome === 'without-picture') {
      this.deps.say('The phone is full: the note is kept without its picture.', 'warn');
    }
    await this.count();
    const sent = await this.flush();
    if (sent > 0) this.deps.say('Note sent', 'info');
    else if (this.deps.problem())
      this.deps.say('Note kept here. The key needs a look in Settings.', 'warn');
    else if (!this.sending) this.deps.say('Note kept here. It goes out when it can.', 'info');
  }

  async discard(): Promise<void> {
    const id = this.draft?.id;
    clearTimeout(this.timer);
    this.close();
    if (id) await this.drop(id);
  }

  private close(): void {
    this.draft = null;
    this.missing = null;
    this.phase = 'idle';
    this.held?.resume();
    this.held = null;
  }

  resumeUnfinished(): void {
    if (this.phase !== 'idle' || !this.unfinished) return;
    this.draft = this.unfinished;
    this.unfinished = null;
    this.phase = 'writing';
  }

  async discardUnfinished(): Promise<void> {
    const note = this.unfinished;
    this.unfinished = null;
    if (note) await this.drop(note.id);
    await this.offerUnfinished();
  }

  /** Sends what waits, unless GitHub turned the key down last time. */
  flush(): Promise<number> {
    if (this.deps.key() === null || this.deps.problem()) return Promise.resolve(0);
    return this.outbox.flush();
  }

  /** After a key test: remembers what was wrong, or clears it and sends. */
  tested(result: SendResult): void {
    if (result === 'later') return;
    this.deps.setProblem(result === 'arrived' ? null : result);
    if (result === 'arrived') void this.flush();
  }

  notes(): Promise<StoredNote[]> {
    return this.deps.store.all();
  }

  private async count(): Promise<void> {
    try {
      this.waiting = (await this.notes()).filter((n) => n.status === 'waiting').length;
    } catch {
      this.waiting = 0;
    }
  }

  private async offerUnfinished(): Promise<void> {
    if (this.phase !== 'idle') return;
    const drafts = (await this.notes().catch(() => [])).filter((n) => n.status === 'draft');
    this.unfinished = drafts.at(-1) ?? null;
  }

  private autosave(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      // Losing an autosave costs nothing yet; `save` is the one that must report.
      if (this.draft) this.write(this.draft).catch(() => {});
    }, AUTOSAVE_MS);
  }

  private write(note: StoredNote): Promise<SaveOutcome> {
    const plain: StoredNote = { ...note };
    const next = this.writes.then(() => saveNote(this.deps.store, plain));
    this.writes = next.catch(() => {});
    return next;
  }

  private drop(id: string): Promise<unknown> {
    this.writes = this.writes.then(() => this.deps.store.remove(id)).catch(() => {});
    return this.writes;
  }
}
