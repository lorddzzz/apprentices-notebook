import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { GameEvent } from '$engine';
import type { Clock } from '../../src/app/playback';
import { Playback } from '../../src/app/playback.svelte';
import { prefs } from '../../src/app/prefs.svelte';
import { HOLD_MS, motionScale, STEP_MS } from '../../src/app/timing';
import { at } from './battleFixtures';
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
  tiles: [at('B1')],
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

// The fight playback brief specifies these holds at Motion Normal.
const timings = [
  { speed: 1, hold: HOLD_MS[1] },
  { speed: 2, hold: HOLD_MS[2] },
  { speed: 4, hold: HOLD_MS[4] },
] as const;
const cases = timings.flatMap(({ speed, hold }) =>
  (['normal', 'quick'] as const).flatMap((motion) =>
    [false, true].map((reduced) => {
      const scale = motion === 'quick' ? 0.5 : 1;
      return {
        speed,
        motion,
        reduced,
        holdMs: (reduced ? HOLD_MS.reduced : hold) * scale,
        moveMs: (STEP_MS.normal * scale) / speed,
      };
    }),
  ),
);

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  prefs.motion = 'normal';
});

function play({ motion, reduced, speed }: (typeof cases)[number]) {
  prefs.motion = motion;
  const controller = new Playback({ clock, motion: () => ({ scale: motionScale(), reduced }) });
  const onShown = vi.fn();
  const onDone = vi.fn();
  const done = controller.play(start, [burst, move], [], { onShown }).then(onDone);
  for (const nextSpeed of [2, 4]) {
    if (nextSpeed <= speed) controller.speedUp();
  }
  expect(controller.speed).toBe(speed);
  return { controller, done, onShown, onDone };
}

test.each(cases)('plays through at ×$speed, $motion, reduced=$reduced', async (settings) => {
  const { controller, done, onShown, onDone } = play(settings);
  vi.advanceTimersByTime(settings.holdMs - 1);
  expect(controller.current?.event).toBe(burst);
  vi.advanceTimersByTime(1);
  expect(controller.current?.event).toBe(move);
  expect(controller.current?.fx.some(({ kind }) => kind === 'trail')).toBe(!settings.reduced);

  vi.advanceTimersByTime(settings.moveMs - 1);
  expect(controller.playing).toBe(true);
  vi.advanceTimersByTime(1);
  expect(controller.playing).toBe(false);
  await done;
  expect(onShown).toHaveBeenCalledTimes(2);
  expect(onDone).toHaveBeenCalledTimes(1);
  expect(vi.getTimerCount()).toBe(0);
});

test.each(cases)('skips the hold at ×$speed, $motion, reduced=$reduced', async (settings) => {
  const { controller, done, onShown, onDone } = play(settings);
  vi.advanceTimersByTime(settings.holdMs - 1);
  expect(controller.current?.event).toBe(burst);

  controller.skip();
  expect(controller.playing).toBe(false);
  expect(controller.current).toBeNull();
  expect(controller.markers).toEqual([]);
  expect(vi.getTimerCount()).toBe(0);
  await done;

  controller.skip();
  vi.runAllTimers();
  expect(onShown).toHaveBeenCalledTimes(1);
  expect(onDone).toHaveBeenCalledTimes(1);
});
