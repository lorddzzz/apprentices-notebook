import type { NoteContext, NoteInput } from '../../../src/app/playtest/note';
import { memoryStore, type StoredNote } from '../../../src/app/playtest/queue';

/** Shaped like a key and worth nothing. */
export const FAKE_KEY = `github_pat_${'x'.repeat(30)}`;

export const context: NoteContext = {
  build: '8021e3d',
  screen: { route: 'trip', params: {}, resolved: 'battle', sheets: [], scroll: { log: 40 } },
  device: {
    width: 402,
    height: 874,
    dpr: 3,
    safari: '27.2',
    installed: true,
    motion: 'normal',
    reducedMotion: false,
  },
  fight: {
    district: 'seam',
    encounter: 2,
    seed: 41,
    actionCount: 7,
    playbackStep: 3,
    selected: null,
    input: 'idle',
    peek: null,
  },
  study: null,
  lab: null,
  save: '{"version":1}',
  events: ['The rat bites'],
  errors: [],
  frames: { medianMs: 16.7, worstMs: 41, sharing: true },
};

export const input: NoteInput = {
  id: '2026-12-29T14-03-22Z-k3f9',
  createdAt: '2026-12-29T14:03:22.000Z',
  type: 'art',
  text: 'This number is hard to read',
  shot: { source: 'capture', width: 1206, height: 2622, mapping: 'exact' },
  marks: [
    {
      kind: 'pin',
      n: 1,
      x: 0.42,
      y: 0.37,
      under: [{ testid: 'damage-label', cell: '3,4', label: null, art: null }],
    },
    {
      kind: 'stroke',
      points: [
        [0.4, 0.35],
        [0.45, 0.36],
      ],
    },
  ],
  context,
};

export const bytes = (...values: number[]): Uint8Array<ArrayBuffer> => new Uint8Array(values);

export function stored(change: Partial<StoredNote> = {}): StoredNote {
  return {
    ...input,
    marks: [...input.marks],
    status: 'waiting',
    targets: [],
    picture: bytes(1, 2, 3),
    marked: bytes(4, 5),
    arrived: [],
    pictureLost: false,
    ...change,
  };
}

export { memoryStore };
