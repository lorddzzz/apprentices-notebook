import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { newSave } from '$engine';
import { BattleSession } from '../../src/app/battle.svelte';
import { doorwaySave, midProfile } from '../../src/app/dev/recipes';
import { GameStore } from '../../src/app/game.svelte';
import { forgetView, rememberView, sessionView } from '../../src/app/latticeViewport';
import { memoryBackend, parseSaveText, saveText } from '../../src/app/save';
import { PocketController } from '../../src/ui/components/pocket/pocketController.svelte';
import { pocketLogOf, pocketSourceFor } from '../../src/ui/components/pocket/pocketSource';
import { battleOf, CAST_BOARD } from './battleFixtures';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('the controller', () => {
  test('close and back: tab, seat and the page camera are kept across a close', () => {
    const c = new PocketController();
    const party = [
      { id: 'draughtsman' as const, name: 'Pell' },
      { id: 'stoker' as const, name: 'Joost' },
    ];
    c.open('log');
    expect(c.isOpen).toBe(true);
    c.selectSeat('stoker');
    const key = c.sessionKey('stoker');
    const view = {
      anchor: { x: 1, y: 2 },
      offset: { x: 3, y: 4 },
      pitch: 40,
      mode: 'edit' as const,
    };
    rememberView(key, view);
    c.close();
    expect(c.isOpen).toBe(false);
    c.open();
    expect(c.tab).toBe('log');
    expect(c.seatOf(party)).toBe('stoker');
    expect(sessionView(c.sessionKey('stoker'), [], { width: 351, height: 300 })).toEqual(view);
    c.toggle();
    expect(c.isOpen).toBe(false);
    c.dispose();
  });

  test("its view memory is its own, never the Study's", () => {
    const c = new PocketController();
    const key = c.sessionKey('draughtsman');
    expect(key.startsWith('pocket:')).toBe(true);
    expect(key).not.toMatch(/^(study|doorway):/);
    expect(c.sessionKey('draughtsman')).toBe(key);
    expect(new PocketController().sessionKey('draughtsman')).not.toBe(key);
    rememberView(key, { anchor: { x: 0, y: 0 }, offset: { x: 0, y: 0 }, pitch: 9, mode: 'fit' });
    c.dispose();
    expect(sessionView(key, [], { width: 100, height: 100 }).pitch).not.toBe(9);
    forgetView(key);
  });

  test('a seat that left the party falls back to the first', () => {
    const c = new PocketController();
    c.selectSeat('stoker');
    expect(c.seatOf([{ id: 'draughtsman', name: 'Pell' }])).toBe('draughtsman');
    expect(c.seatOf([])).toBeNull();
  });

  test('recent keeps the latest few, newest first, once each', () => {
    const c = new PocketController();
    for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'a']) c.read(id);
    expect(c.recent).toEqual(['a', 'f', 'e', 'd', 'c']);
    expect(c.entry).toBe('a');
  });
});

describe('the log', () => {
  test('log numbers match step markers', async () => {
    const session = new BattleSession(
      { state: battleOf(CAST_BOARD, false), events: [] },
      'trip',
      {},
    );
    const done = session.dispatch({
      type: 'cast',
      unit: 'draughtsman',
      spell: '0,1',
      aim: { kind: 'dir', dir: 'right' },
    });
    // The numbers on the board while the chain plays, step by step.
    const onBoard = new Set<number>(session.markers.map(({ n }) => n));
    for (let i = 0; i < 40 && session.busy; i++) {
      vi.advanceTimersToNextTimer();
      for (const m of session.markers) onBoard.add(m.n);
    }
    session.skip();
    await done;
    const notes = session.projectedLog;
    const log = pocketLogOf(notes);
    const shown = log.actions.flatMap((a) => a.steps.map((s) => s.n));
    expect(shown.length).toBeGreaterThan(1);
    // Every marker on the board is a numbered line in the log, with the same number and text.
    expect([...onBoard].sort((a, b) => a - b)).toEqual(
      notes.filter((s) => s.anchor !== null).map((s) => s.n),
    );
    for (const n of onBoard) expect(shown).toContain(n);
    for (const a of log.actions) {
      for (const s of a.steps) expect(notes.find((x) => x.n === s.n)?.text).toBe(s.text);
    }
    session.dispose();
  });

  test('newest action first, lines in step order within it', async () => {
    const session = new BattleSession(
      { state: battleOf(CAST_BOARD, false), events: [] },
      'trip',
      {},
    );
    for (const action of [
      { type: 'move', unit: 'stoker', to: { x: 2, y: 7 } },
      { type: 'cast', unit: 'draughtsman', spell: '0,1', aim: { kind: 'dir', dir: 'right' } },
    ] as const) {
      const p = session.dispatch(action);
      session.skip();
      await p;
    }
    const log = pocketLogOf(session.projectedLog);
    expect(log.actions.length).toBeGreaterThanOrEqual(2);
    const ids = log.actions.map((a) => a.actionId);
    expect(ids).toEqual([...ids].sort((a, b) => b - a));
    for (const a of log.actions) {
      expect(a.steps.map((s) => s.n)).toEqual([...a.steps.map((s) => s.n)].sort((x, y) => x - y));
    }
    session.dispose();
  });

  test('empty log outside combat', () => {
    const source = pocketSourceFor(midProfile(), null);
    expect(source.log).toBeNull();
    expect(pocketLogOf([]).actions).toEqual([]);
  });
});

describe('the save', () => {
  test('reload keeps nothing in the save', () => {
    const backend = memoryBackend(saveText(newSave(3)));
    const game = new GameStore(backend, () => 1);
    const before = backend.read();
    const c = new PocketController();
    c.open('codex');
    c.selectSeat('draughtsman');
    c.query = 'bolt';
    c.read('rune:bolt');
    c.setTab('log');
    c.close();
    c.dispose();
    expect(backend.read()).toBe(before);
    expect(JSON.stringify(parseSaveText(backend.read() ?? ''))).not.toMatch(/pocket/i);
    // A reload: a fresh controller starts closed on the first tab, with nothing remembered.
    const again = new PocketController();
    expect([again.isOpen, again.tab, again.seat, again.query, again.entry, again.recent]).toEqual([
      false,
      'lattices',
      null,
      '',
      null,
      [],
    ]);
    expect(game.save.profile).toEqual(parseSaveText(before ?? '').profile);
  });
});

describe('the quiet doorway', () => {
  test('quiet doorway opens and closes without banking or draft reset', () => {
    const backend = memoryBackend(saveText(doorwaySave()));
    const game = new GameStore(backend, () => 1);
    expect(game.inDoorway).toBe(true);
    // An unsaved edit in the draft: the page is rewired with a tap.
    game.setTool({ kind: 'erase' });
    game.tapSocket({ x: 0, y: 0 }, false);
    const saved = backend.read();
    const save = game.save;
    const draft = game.studyProfile;
    const c = new PocketController();
    const source = pocketSourceFor(game.studyProfile, null);
    c.open();
    c.selectSeat(source.party[0]?.id ?? 'draughtsman');
    c.setTab('codex');
    c.close();
    c.open('lattices');
    c.close();
    expect(game.inDoorway).toBe(true);
    expect(game.save).toBe(save);
    expect(game.studyProfile).toBe(draft);
    expect(backend.read()).toBe(saved);
    expect(game.save.trip?.status).toBe('doorway');
  });
});
