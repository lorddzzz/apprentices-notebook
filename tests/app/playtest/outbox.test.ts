import { describe, expect, test } from 'vitest';
import { base64, sendFile, testKey } from '../../../src/app/playtest/github';
import type { KeyProblem } from '../../../src/app/playtest/key';
import { exportNotes, Outbox } from '../../../src/app/playtest/outbox';
import { saveNote } from '../../../src/app/playtest/queue';
import { FAKE_KEY, memoryStore, stored } from './noteFixtures';

const INBOX = '/repos/lorddzzz/apprentices-notebook/contents/playtest/inbox/';

/** A pretend GitHub holding files; `next` answers the coming calls first, in order. */
function pretendGitHub() {
  const files = new Map<string, string>();
  const next: (number | 'offline' | 'lost')[] = [];
  const calls: string[] = [];
  const answer = (status: number, body: unknown = {}, headers: Record<string, string> = {}) =>
    new Response(JSON.stringify(body), { status, headers });
  const fetch: typeof globalThis.fetch = async (url, init) => {
    const path = new URL(String(url)).pathname;
    const body = JSON.parse(String(init?.body)) as Record<string, string>;
    calls.push(`${init?.method} ${path.split('/').at(-1)}`);
    expect(body.branch).toBe('playtest-inbox');
    const scripted = next.shift();
    if (scripted === 'offline') throw new TypeError('Load failed');
    if (typeof scripted === 'number') return answer(scripted, { message: 'scripted' });
    if (init?.method === 'DELETE') {
      files.delete(path);
      return answer(200);
    }
    if (files.has(path))
      return answer(422, { message: 'Invalid request.\n\n"sha" wasn\'t supplied.' });
    files.set(path, body.content ?? '');
    // The file is stored, but the phone never hears so.
    if (scripted === 'lost') throw new TypeError('Load failed');
    return answer(201, { content: { sha: 'abc' } });
  };
  return { files, next, calls, fetch };
}

function setup(limit?: number) {
  const hub = pretendGitHub();
  const store = memoryStore(limit);
  const problems: KeyProblem[] = [];
  let key: string | null = FAKE_KEY;
  const outbox = new Outbox({
    fetch: hub.fetch,
    wait: async () => {},
    store,
    key: () => key,
    changed: () => {},
    onproblem: (p) => problems.push(p),
  });
  return { ...hub, store, problems, outbox, forget: () => (key = null) };
}

const names = (files: Map<string, string>): string[] =>
  [...files.keys()].map((path) => path.replace(INBOX, '').split('/')[1] ?? '');

describe('sending', () => {
  test('pictures first, note.json last, and the phone is empty after', async () => {
    const s = setup();
    await saveNote(s.store, stored());
    expect(await s.outbox.flush()).toBe(1);
    expect(names(s.files)).toEqual(['shot.jpg', 'marked.jpg', 'note.json']);
    expect(await s.store.all()).toEqual([]);
  });

  test('a note without a picture is one file', async () => {
    const s = setup();
    await saveNote(s.store, stored({ picture: null, marked: null, shot: null }));
    await s.outbox.flush();
    expect(names(s.files)).toEqual(['note.json']);
  });

  test('a draft stays on the phone', async () => {
    const s = setup();
    await saveNote(s.store, stored({ status: 'draft' }));
    expect(await s.outbox.flush()).toBe(0);
    expect(s.calls).toEqual([]);
    expect(await s.store.all()).toHaveLength(1);
  });

  test('no connection: the note waits whole and goes out next time', async () => {
    const s = setup();
    await saveNote(s.store, stored());
    s.next.push('offline');
    expect(await s.outbox.flush()).toBe(0);
    expect((await s.store.all())[0]).toMatchObject({ arrived: [], status: 'waiting' });
    expect(await s.outbox.flush()).toBe(1);
  });

  test('cut off halfway: it goes on with the next missing file', async () => {
    const s = setup();
    await saveNote(s.store, stored());
    s.next.push(201, 'offline');
    await s.outbox.flush();
    expect((await s.store.all())[0]?.arrived).toEqual(['shot.jpg']);
    s.calls.length = 0;
    await s.outbox.flush();
    expect(s.calls).toEqual(['PUT marked.jpg', 'PUT note.json']);
  });

  test('an answer that got lost makes no second copy', async () => {
    const s = setup();
    await saveNote(s.store, stored());
    s.next.push('lost');
    await s.outbox.flush();
    expect(await s.outbox.flush()).toBe(1);
    expect(s.files.size).toBe(3);
  });

  test.each([
    [401, 'refused'],
    [403, 'unreachable'],
    [404, 'unreachable'],
  ] as const)('%i stops everything and keeps the notes', async (status, problem) => {
    const s = setup();
    await saveNote(s.store, stored());
    await saveNote(s.store, stored({ id: '2026-12-29T15-00-00Z-aaaa' }));
    s.next.push(status);
    expect(await s.outbox.flush()).toBe(0);
    expect(s.problems).toEqual([problem]);
    expect(s.calls).toHaveLength(1);
    expect(await s.store.all()).toHaveLength(2);
  });

  test('two writes at once: up to five tries, then it waits', async () => {
    const s = setup();
    await saveNote(s.store, stored());
    s.next.push(409, 409, 409, 409);
    expect(await s.outbox.flush()).toBe(1);
    await saveNote(s.store, stored({ id: '2026-12-29T15-00-00Z-aaaa' }));
    s.calls.length = 0;
    s.next.push(409, 409, 409, 409, 409);
    expect(await s.outbox.flush()).toBe(0);
    expect(s.calls).toHaveLength(5);
    expect(s.problems).toEqual([]);
  });

  test('trouble at GitHub is not a problem with the key', async () => {
    const s = setup();
    await saveNote(s.store, stored());
    s.next.push(503);
    await s.outbox.flush();
    expect(s.problems).toEqual([]);
    expect(await s.store.all()).toHaveLength(1);
  });

  test('a forgotten key sends nothing', async () => {
    const s = setup();
    await saveNote(s.store, stored());
    s.forget();
    expect(await s.outbox.flush()).toBe(0);
    expect(s.calls).toEqual([]);
  });

  test('two flushes at once send each file once', async () => {
    const s = setup();
    await saveNote(s.store, stored());
    await Promise.all([s.outbox.flush(), s.outbox.flush()]);
    expect(s.calls).toHaveLength(3);
  });
});

test('a rate limit is waiting, not a bad key', async () => {
  const fetch: typeof globalThis.fetch = async () =>
    new Response('{}', { status: 403, headers: { 'x-ratelimit-remaining': '0' } });
  const deps = { fetch, wait: async () => {} };
  expect(await sendFile(deps, FAKE_KEY, stored().id, 'note.json', new Uint8Array())).toBe('later');
});

test('the key test leaves nothing behind', async () => {
  const hub = pretendGitHub();
  expect(await testKey({ fetch: hub.fetch, wait: async () => {} }, FAKE_KEY)).toBe('arrived');
  expect(hub.calls.map((c) => c.split(' ')[0])).toEqual(['PUT', 'DELETE']);
  expect(hub.files.size).toBe(0);
});

test('the export holds every waiting note and no key', () => {
  const text = exportNotes(
    [stored({ text: `oops ${FAKE_KEY}` }), stored({ status: 'draft' })],
    base64,
  );
  const { notes } = JSON.parse(text) as { notes: { note: { text: string }; shot: string }[] };
  expect(notes).toHaveLength(1);
  expect(notes[0]?.note.text).toBe('oops [key]');
  expect(notes[0]?.shot).toBe('AQID');
  expect(text).not.toContain(FAKE_KEY);
});

test('base64 holds up on a large picture', () => {
  const big = new Uint8Array(200_000).map((_, i) => i % 256);
  expect(base64(big)).toBe(Buffer.from(big).toString('base64'));
});
