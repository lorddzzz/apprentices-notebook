import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { KeyProblem } from '../../../src/app/playtest/key';
import { NO_PICTURE, PlaytestLogger } from '../../../src/app/playtest/logger.svelte';
import type { NoteContext } from '../../../src/app/playtest/note';
import type { GrabResult } from '../../../src/app/playtest/picture';
import { saveNote } from '../../../src/app/playtest/queue';
import type { Target } from '../../../src/app/playtest/targets';
import { bytes, context, FAKE_KEY, memoryStore, stored } from './noteFixtures';

const rat: Target = {
  testid: 'rat',
  cell: null,
  label: 'Rat',
  art: null,
  x: 0.4,
  y: 0.4,
  w: 0.2,
  h: 0.2,
  top: false,
};
const taken: GrabResult = { ok: true, picture: { bytes: bytes(9), width: 3, height: 6 } };

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function setup(
  opts: { grab?: GrabResult; limit?: number; online?: boolean; read?: NoteContext } = {},
) {
  const log: string[] = [];
  const said: string[] = [];
  const store = memoryStore(opts.limit);
  let problem: KeyProblem | null = null;
  const hub = { online: opts.online ?? true };
  const logger = new PlaytestLogger({
    store,
    fetch: async () => {
      if (!hub.online) throw new TypeError('Load failed');
      return new Response('{}', { status: 201 });
    },
    wait: async () => {},
    key: () => FAKE_KEY,
    problem: () => problem,
    setProblem: (p) => {
      problem = p;
    },
    now: () => new Date('2026-12-29T14:03:22Z'),
    read: () => ({ context: opts.read ?? context, targets: [rat] }),
    freeze: () => {
      log.push('freeze');
      return () => log.push('resume');
    },
    grab: async (settle) => {
      log.push(`grab ${settle}`);
      return opts.grab ?? taken;
    },
    mapping: () => 'exact',
    fromFile: async () => ({ bytes: bytes(7), width: 1, height: 2 }),
    marked: async () => bytes(8),
    say: (text) => said.push(text),
  });
  const open = async (): Promise<void> => {
    logger.land();
    await logger.tap();
  };
  return { logger, store, log, said, open, hub };
}

test('a tap holds the game, takes the picture inside the touch and opens the note', async () => {
  const { logger, log, open } = setup();
  logger.land();
  const opening = logger.tap();
  expect(log).toEqual(['freeze', 'grab 0']);
  await opening;
  expect(logger.phase).toBe('writing');
  expect(logger.draft).toMatchObject({ picture: bytes(9), shot: { source: 'capture' } });
  await open();
  expect(log).toHaveLength(2);
});

test('a gesture that fails lets the game go on', () => {
  const { logger, log } = setup();
  logger.land();
  logger.letGo();
  expect(log).toEqual(['freeze', 'resume']);
  expect(logger.phase).toBe('idle');
});

test.each(['unsupported', 'refused', 'failed'] as const)(
  'no picture (%s): the note opens anyway and says why',
  async (why) => {
    const { logger, open } = setup({ grab: { ok: false, why } });
    await open();
    expect(logger.phase).toBe('writing');
    expect(logger.missing).toBe(NO_PICTURE[why]);
    await logger.attach(new Blob());
    expect(logger.missing).toBeNull();
    expect(logger.draft?.shot?.source).toBe('attached');
  },
);

test('a pin knows what it was dropped on; undo and clear take marks back', async () => {
  const { logger, open } = setup();
  await open();
  logger.addMark({ kind: 'pin', x: 0.5, y: 0.5 });
  logger.addMark({ kind: 'stroke', points: [[0, 0]] });
  logger.addMark({ kind: 'pin', x: 0.1, y: 0.1 });
  expect(logger.draft?.marks).toMatchObject([
    { n: 1, under: [{ label: 'Rat' }] },
    { kind: 'stroke' },
    { n: 2, under: [] },
  ]);
  logger.undo();
  expect(logger.draft?.marks).toHaveLength(2);
  logger.clearMarks();
  expect(logger.draft?.marks).toHaveLength(0);
});

describe('saving', () => {
  test('sends the note, says so and lets the game go on', async () => {
    const { logger, store, log, said, open } = setup();
    await open();
    expect(logger.canSave).toBe(false);
    logger.edit({ text: 'hard to read' });
    await logger.save();
    expect(log.at(-1)).toBe('resume');
    expect(said).toEqual(['Note sent']);
    expect(await store.all()).toEqual([]);
    expect(logger.phase).toBe('idle');
  });

  test('without a connection it waits, and goes out later', async () => {
    const { logger, store, said, open, hub } = setup({ online: false });
    await open();
    logger.addMark({ kind: 'pin', x: 0.5, y: 0.5 });
    await logger.save();
    expect(said).toEqual(['Note kept here. It goes out when it can.']);
    expect((await store.all())[0]).toMatchObject({
      status: 'waiting',
      marked: bytes(8),
      targets: [],
    });
    expect(logger.waiting).toBe(1);
    hub.online = true;
    expect(await logger.flush()).toBe(1);
  });

  test('state the game wraps in proxies is stored as plain data', async () => {
    const read = { ...context, events: new Proxy(['The rat bites'], {}) };
    const { logger, store, open } = setup({ online: false, read });
    await open();
    logger.edit({ text: 'one' });
    await logger.save();
    expect((await store.all())[0]?.context.events).toEqual(['The rat bites']);
  });

  test('a late autosave never turns a finished note back into a draft', async () => {
    const { logger, store, open } = setup({ online: false });
    await open();
    logger.edit({ text: 'one' });
    await logger.save();
    await vi.advanceTimersByTimeAsync(1000);
    expect((await store.all()).map((n) => n.status)).toEqual(['waiting']);
  });

  test('a full phone keeps the words and says the picture is gone', async () => {
    const { logger, said, open } = setup({ online: false, limit: 0 });
    await open();
    logger.edit({ text: 'one' });
    await logger.save();
    expect(said[0]).toContain('without its picture');
  });

  test('if nothing can be saved the note stays open', async () => {
    const { logger, store, said, open } = setup();
    await open();
    logger.edit({ text: 'one' });
    store.put = () => Promise.reject(new Error('no storage'));
    await logger.save();
    expect(logger.phase).toBe('writing');
    expect(logger.draft?.text).toBe('one');
    expect(said).toHaveLength(1);
  });

  test('a key GitHub turned down is not tried again until it is tested', async () => {
    const { logger, store } = setup();
    await saveNote(store, stored());
    logger.tested('refused');
    expect(await logger.flush()).toBe(0);
    logger.tested('arrived');
    await vi.waitFor(async () => expect(await store.all()).toEqual([]));
  });
});

test('a note the app closed on is offered at the next start, picture and all', async () => {
  const { logger, store, open } = setup();
  await open();
  logger.edit({ text: 'half a th' });
  await vi.advanceTimersByTimeAsync(400);

  const next = setup();
  for (const note of await store.all()) await saveNote(next.store, note);
  await next.logger.start();
  expect(next.logger.unfinished?.text).toBe('half a th');
  next.logger.resumeUnfinished();
  expect(next.logger.draft).toMatchObject({ text: 'half a th', picture: bytes(9) });
  expect(next.logger.canRetake).toBe(false);
  next.logger.addMark({ kind: 'pin', x: 0.5, y: 0.5 });
  expect(next.logger.draft?.marks[0]).toMatchObject({ under: [{ label: 'Rat' }] });
});

test('discarding leaves nothing on the phone', async () => {
  const { logger, store, log, open } = setup();
  await open();
  logger.edit({ text: 'never mind' });
  await vi.advanceTimersByTimeAsync(400);
  expect(await store.all()).toHaveLength(1);
  await logger.discard();
  await vi.advanceTimersByTimeAsync(400);
  expect(await store.all()).toEqual([]);
  expect(log.at(-1)).toBe('resume');
});
