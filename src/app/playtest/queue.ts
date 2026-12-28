/**
 * Notes on the phone (BL-138, PL-2): saved here first, sent second, so a lost connection or an app
 * update never costs one. IndexedDB in the game, memory in tests.
 */
import type { Mark, NoteContext, NoteType, Shot } from './note';
import type { Target } from './targets';

export type NoteFile = 'shot.jpg' | 'marked.jpg' | 'note.json';

export interface StoredNote {
  id: string;
  createdAt: string;
  /** `draft` is still being written; `waiting` is finished and goes out when it can. */
  status: 'draft' | 'waiting';
  type: NoteType | null;
  text: string;
  marks: Mark[];
  shot: Shot | null;
  context: NoteContext;
  /** What stood where when the note began, so a pin can be named after a restart too. */
  targets: Target[];
  /** JPEG bytes. Bytes, not Blobs: old WebKit lost Blobs kept in IndexedDB. */
  picture: Uint8Array<ArrayBuffer> | null;
  marked: Uint8Array<ArrayBuffer> | null;
  /** Files GitHub has confirmed. */
  arrived: NoteFile[];
  /** The phone was full, so the picture was given up to keep the words. */
  pictureLost: boolean;
}

export interface NoteStore {
  put(note: StoredNote): Promise<void>;
  /** Oldest first. */
  all(): Promise<StoredNote[]>;
  remove(id: string): Promise<void>;
}

/** `limit` caps the picture bytes held, to act out a full phone. */
export function memoryStore(limit = Number.POSITIVE_INFINITY): NoteStore {
  const notes = new Map<string, StoredNote>();
  const size = (n: StoredNote): number => (n.picture?.length ?? 0) + (n.marked?.length ?? 0);
  return {
    async put(note) {
      const others = [...notes.values()].filter((n) => n.id !== note.id);
      const total = others.reduce((sum, n) => sum + size(n), size(note));
      if (total > limit) throw new DOMException('full', 'QuotaExceededError');
      notes.set(note.id, structuredClone(note));
    },
    async all() {
      return [...notes.values()].map((n) => structuredClone(n)).sort(byId);
    },
    async remove(id) {
      notes.delete(id);
    },
  };
}

const byId = (a: StoredNote, b: StoredNote): number => (a.id < b.id ? -1 : 1);

export const DB_NAME = 'apprentices-notebook:playtest';
const STORE = 'notes';

export function indexedDbStore(name = DB_NAME): NoteStore {
  let opening: Promise<IDBDatabase> | null = null;

  function open(): Promise<IDBDatabase> {
    opening ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(name, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(STORE, { keyPath: 'id' });
      };
      request.onsuccess = () => {
        // iOS drops the connection when the app sleeps for long; the next call opens a new one.
        request.result.onclose = () => {
          opening = null;
        };
        resolve(request.result);
      };
      request.onerror = () => reject(request.error);
    }).catch((e: unknown) => {
      opening = null;
      throw e;
    });
    return opening;
  }

  async function run<T>(
    mode: IDBTransactionMode,
    act: (store: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T> {
    const db = await open();
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = act(tx.objectStore(STORE));
      // A write counts only once the transaction is done: a full phone fails there, not earlier.
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error ?? request.error);
      tx.onerror = () => reject(tx.error ?? request.error);
    });
  }

  return {
    async put(note) {
      await run('readwrite', (s) => s.put(note));
    },
    async all() {
      return (await run('readonly', (s) => s.getAll() as IDBRequest<StoredNote[]>)).sort(byId);
    },
    async remove(id) {
      await run('readwrite', (s) => s.delete(id));
    },
  };
}

export type SaveOutcome = 'saved' | 'without-picture';

const isFull = (e: unknown): boolean =>
  e instanceof DOMException && e.name === 'QuotaExceededError';

/** Saves a note; when the phone is full it keeps the words and the context and gives up the picture. */
export async function saveNote(store: NoteStore, note: StoredNote): Promise<SaveOutcome> {
  try {
    await store.put(note);
    return 'saved';
  } catch (e) {
    if (!isFull(e) || (note.picture === null && note.marked === null)) throw e;
    note.picture = null;
    note.marked = null;
    note.shot = null;
    note.pictureLost = true;
    await store.put(note);
    return 'without-picture';
  }
}
