import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { GameEvent } from '$engine';
import { BattleSession } from '../../src/app/battle.svelte';
import { holdMs } from '../../src/app/beats';
import { type Clock, Sequencer } from '../../src/app/playback';
import { Playback } from '../../src/app/playback.svelte';
import { go } from '../../src/app/router.svelte';
import { FIRST_HOLD_MS, HOLD_MS, STEP_MS } from '../../src/app/timing';
import { at, battleOf, CAST_BOARD } from './battleFixtures';
import { plainBoard } from './viewFixtures';

const clock: Clock = {
  now: () => Date.now(),
  set: (fn, ms) => globalThis.setTimeout(fn, ms) as unknown as number,
  clear: (handle) => globalThis.clearTimeout(handle),
};

const start = plainBoard(3, 1);
const burst: GameEvent = {
  type: 'burst',
  burst: 'fire',
  at: at('B1'),
  tiles: [at('B1'), at('C1')],
  units: [],
};
const move: GameEvent = {
  type: 'moved',
  unit: { id: 'rat', name: 'rat', member: false, at: at('A1') },
  from: at('A1'),
  to: at('B1'),
  path: [at('B1')],
  cause: 'walk',
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function playback(scale = 1, reduced = false): Playback {
  return new Playback({ clock, motion: () => ({ scale, reduced }) });
}

function expectHoldEndsAt(controller: Playback, ms: number): void {
  vi.advanceTimersByTime(ms - 1);
  expect(controller.current?.event.type).toBe('burst');
  vi.advanceTimersByTime(1);
  expect(controller.current?.event.type).toBe('moved');
}

test('burst holds HOLD_MS[1]', () => {
  const controller = playback();
  void controller.play(start, [burst, move]);
  expect(controller.beat).toEqual({ kind: 'burst', name: 'Fire', first: false });
  expect(controller.dimmed).toBe(true);
  expectHoldEndsAt(controller, HOLD_MS[1]);
  expect(controller.beat).toBeNull();
  expect(controller.dimmed).toBe(false);
});

test('×2 hold is HOLD_MS[2]', () => {
  const controller = playback();
  void controller.play(start, [burst, move]);
  controller.speedUp();
  expectHoldEndsAt(controller, HOLD_MS[2]);
  vi.advanceTimersByTime(STEP_MS.normal / 2 - 1);
  expect(controller.playing).toBe(true);
  vi.advanceTimersByTime(1);
  expect(controller.playing).toBe(false);
});

test('×4 hold is HOLD_MS[4]', () => {
  const controller = playback();
  void controller.play(start, [burst, move]);
  controller.speedUp();
  controller.speedUp();
  expectHoldEndsAt(controller, HOLD_MS[4]);
  vi.advanceTimersByTime(STEP_MS.normal / 4 - 1);
  expect(controller.playing).toBe(true);
  vi.advanceTimersByTime(1);
  expect(controller.playing).toBe(false);
});

test('mid-hold remaining never lengthens', () => {
  const controller = playback();
  void controller.play(start, [burst, move]);
  vi.advanceTimersByTime(HOLD_MS[1] - 20);
  controller.speedUp();
  controller.speedUp();
  expectHoldEndsAt(controller, 20);
});

test('speed resets on next action', () => {
  const session = new BattleSession({ state: battleOf(CAST_BOARD), events: [] }, 'trip', {});
  void session.dispatch({ type: 'move', unit: 'stoker', to: at('C8') });
  session.playback.speedUp();
  expect(session.playback.speed).toBe(2);
  void session.dispatch({ type: 'move', unit: 'draughtsman', to: at('A2') });
  expect(session.busy).toBe(true);
  expect(session.playback.speed).toBe(1);
  session.dispose();
});

test('reduced motion holds HOLD_MS.reduced as a cross-fade', () => {
  const controller = playback(1, true);
  void controller.play(start, [burst, move]);
  vi.advanceTimersByTime(20);
  controller.speedUp();
  controller.speedUp();
  expectHoldEndsAt(controller, HOLD_MS.reduced - 20);
});

test.each([
  { scale: 0.5, reduced: false, hold: HOLD_MS[1] / 2, trails: true },
  { scale: 1, reduced: true, hold: HOLD_MS.reduced, trails: false },
  { scale: 0.5, reduced: true, hold: HOLD_MS.reduced / 2, trails: false },
])(
  'Quick halves time and reduced motion removes trails independently ($scale, $reduced)',
  ({ scale, reduced, hold, trails }) => {
    const controller = playback(scale, reduced);
    void controller.play(start, [burst, move]);
    expectHoldEndsAt(controller, hold);
    expect(controller.current?.fx.some(({ kind }) => kind === 'trail')).toBe(trails);
    vi.advanceTimersByTime(STEP_MS.normal * scale - 1);
    expect(controller.playing).toBe(true);
    vi.advanceTimersByTime(1);
    expect(controller.playing).toBe(false);
  },
);

test('natural completion skip replace dispose resolve once', () => {
  const seq = new Sequencer(clock);
  const natural = vi.fn();
  const skipped = vi.fn();
  const replaced = vi.fn();
  const disposed = vi.fn();
  const show = vi.fn();
  seq.run([100], show, natural);
  vi.advanceTimersByTime(100);
  seq.run([100, 100], show, skipped);
  seq.skip();
  seq.skip();
  seq.run([100, 100], show, replaced);
  seq.run([100, 100], show, disposed);
  seq.dispose();
  seq.dispose();
  vi.runAllTimers();
  for (const done of [natural, skipped, replaced, disposed]) expect(done).toHaveBeenCalledTimes(1);
  expect(seq.running).toBe(false);
  expect(vi.getTimerCount()).toBe(0);
});

test('skip during a hold fires onDone once', async () => {
  const controller = playback();
  const onDone = vi.fn();
  const onShown = vi.fn();
  const done = controller.play(start, [burst, move], [], { onShown }).then(onDone);
  vi.advanceTimersByTime(100);
  controller.speedUp();
  controller.skip();
  controller.skip();
  vi.runAllTimers();
  await done;
  expect(onDone).toHaveBeenCalledTimes(1);
  expect(onShown).toHaveBeenCalledTimes(1);
  expect(controller.current).toBeNull();
  expect(controller.markers).toEqual([]);
});

test('FX cleared at rest', async () => {
  const session = new BattleSession({ state: battleOf(CAST_BOARD), events: [] }, 'trip', {});
  const done = session.dispatch({ type: 'move', unit: 'stoker', to: at('C8') });
  expect(session.fx.map((effect) => effect.kind)).toEqual(['trail']);
  vi.runAllTimers();
  await done;
  expect(session.fx).toEqual([]);
  const skipped = session.dispatch({ type: 'move', unit: 'draughtsman', to: at('A2') });
  expect(session.fx).toHaveLength(1);
  session.skip();
  await skipped;
  expect(session.fx).toEqual([]);
  expect(vi.getTimerCount()).toBe(0);
});

test('logLine follows the shown step', async () => {
  const session = new BattleSession({ state: battleOf(CAST_BOARD), events: [] }, 'trip', {});
  const done = session.dispatch({
    type: 'cast',
    unit: 'draughtsman',
    spell: '0,1',
    aim: { kind: 'dir', dir: 'right' },
  });
  const notes = session.projectedLog;
  expect(session.readout).toEqual({ n: 1, total: notes.length, text: notes[0]?.text });
  expect(session.logLine).toBe(notes[0]?.text);
  vi.advanceTimersToNextTimer();
  expect(session.readout).toEqual({ n: 2, total: notes.length, text: notes[1]?.text });
  expect(session.logLine).toBe(notes[1]?.text);
  expect(session.markers.map(({ n }) => n)).toEqual(
    notes
      .slice(0, 2)
      .filter(({ anchor }) => anchor !== null)
      .map(({ n }) => n),
  );
  session.skip();
  await done;
});

test('no readout when idle', async () => {
  const session = new BattleSession({ state: battleOf(CAST_BOARD), events: [] }, 'trip', {});
  expect(session.readout).toBeNull();
  expect(session.logLine).toBeNull();
  const done = session.dispatch({ type: 'move', unit: 'stoker', to: at('C8') });
  vi.runAllTimers();
  await done;
  expect(session.readout).toBeNull();
  expect(session.logLine).toBeNull();
  expect(session.beat).toBeNull();
  expect(session.markers).toEqual([]);
});

test('dev step freezes on a shown ordinal', async () => {
  go('lab', { step: '2' }, { replace: true });
  try {
    const session = new BattleSession({ state: battleOf(CAST_BOARD), events: [] }, 'lab', {});
    const done = session.dispatch({
      type: 'cast',
      unit: 'draughtsman',
      spell: '0,1',
      aim: { kind: 'dir', dir: 'right' },
    });
    vi.runAllTimers();
    expect(session.busy).toBe(true);
    expect(session.readout?.n).toBe(2);
    expect(session.playback.current?.event.type).toBe('aimed');
    session.playback.freezeAt(3);
    expect(session.readout?.n).toBe(3);
    expect(vi.getTimerCount()).toBe(0);
    session.skip();
    await done;
  } finally {
    go('lab', {}, { replace: true });
  }
});

test('DR3-31: a first-time beat holds longer than a repeat burst', () => {
  expect(holdMs(1, 1, false, true)).toBe(FIRST_HOLD_MS[1]);
  expect(holdMs(1, 1, false)).toBe(HOLD_MS[1]);
  expect(FIRST_HOLD_MS[1]).toBeGreaterThan(HOLD_MS[1]);
});

test('a paused step resumes with the time it had left', () => {
  const controller = playback();
  void controller.play(start, [burst, move]);
  vi.advanceTimersByTime(HOLD_MS[1] - 100);
  controller.pause();
  vi.advanceTimersByTime(60_000);
  expect(controller.current?.event.type).toBe('burst');
  controller.resume();
  expectHoldEndsAt(controller, 100);
});

test('a run started while paused waits on its first step', () => {
  const controller = playback();
  controller.pause();
  void controller.play(start, [burst, move]);
  vi.advanceTimersByTime(60_000);
  expect(controller.current?.event.type).toBe('burst');
  controller.resume();
  expectHoldEndsAt(controller, HOLD_MS[1]);
});

test('skip ends a paused run, and resuming after it does nothing', () => {
  const controller = playback();
  void controller.play(start, [burst, move]);
  controller.pause();
  controller.skip();
  expect(controller.playing).toBe(false);
  controller.resume();
  vi.advanceTimersByTime(60_000);
  expect(controller.playing).toBe(false);
});
