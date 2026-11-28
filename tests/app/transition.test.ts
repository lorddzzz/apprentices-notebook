import { beforeEach, describe, expect, it } from 'vitest';
import type { Screen } from '../../src/app/flow';
import {
  createTransitionController,
  markNavigation,
  type Transition,
  takeNavigation,
  transitionFor,
} from '../../src/app/transition';

const NORMAL = { reduced: false, motion: 'normal' as const, deliberate: true };

/** A manual clock: timers fire only when the test advances it. */
function fakeClock() {
  let now = 0;
  let next = 1;
  const timers = new Map<number, { at: number; fn: () => void }>();
  return {
    now: () => now,
    set(fn: () => void, ms: number): number {
      const id = next++;
      timers.set(id, { at: now + ms, fn });
      return id;
    },
    clear(id: unknown): void {
      timers.delete(id as number);
    },
    pending: () => timers.size,
    advance(ms: number): void {
      now += ms;
      for (const [id, t] of [...timers]) {
        if (t.at <= now) {
          timers.delete(id);
          t.fn();
        }
      }
    },
  };
}

function setup(env: { reduced?: boolean; motion?: 'normal' | 'quick' } = {}) {
  const clock = fakeClock();
  const seen: (Transition | null)[] = [];
  const ctl = createTransitionController({
    scheduler: clock,
    now: clock.now,
    env: () => ({ reduced: env.reduced ?? false, motion: env.motion ?? 'normal' }),
    onChange: (t) => seen.push(t),
  });
  const go = (from: Screen, to: Screen, deliberate = true) => {
    if (deliberate) markNavigation({ from, to }, clock.now());
    ctl.observe(to);
  };
  return { clock, seen, ctl, go };
}

beforeEach(() => {
  takeNavigation(0);
  takeNavigation(1e9);
});

describe('transitionFor', () => {
  it('a reload (no previous screen) never plays a transition', () => {
    expect(transitionFor(null, 'map', NORMAL)).toBeNull();
    expect(transitionFor(null, 'tripPage', NORMAL)).toBeNull();
    const { ctl, seen } = setup();
    ctl.observe('map');
    expect(seen).toEqual([]);
  });

  it('study to map plays going out', () => {
    expect(transitionFor('study', 'map', NORMAL)).toEqual({
      kind: 'out',
      tone: 'full',
      mode: 'plate',
      ms: 1200,
    });
  });

  it('cleared to trip page plays coming home at full lamp', () => {
    expect(transitionFor('cleared', 'tripPage', NORMAL)).toEqual({
      kind: 'home',
      tone: 'full',
      mode: 'plate',
      ms: 1200,
    });
  });

  it('crossroads to trip page plays coming home at full lamp', () => {
    expect(transitionFor('crossroads', 'tripPage', NORMAL)).toEqual({
      kind: 'home',
      tone: 'full',
      mode: 'plate',
      ms: 1200,
    });
  });

  it('wiped to trip page plays coming home at low lamp', () => {
    expect(transitionFor('wiped', 'tripPage', NORMAL)).toEqual({
      kind: 'home',
      tone: 'low',
      mode: 'plate',
      ms: 1200,
    });
  });

  it('a pair without the navigation signal (browser forward/back, redirect, refused go) plays nothing', () => {
    expect(transitionFor('study', 'map', { ...NORMAL, deliberate: false })).toBeNull();
    expect(transitionFor('wiped', 'tripPage', { ...NORMAL, deliberate: false })).toBeNull();
    // the controller: no markNavigation, so a history replay is silent
    const { go, seen, ctl } = setup();
    ctl.observe('study');
    go('study', 'map', false);
    expect(seen).toEqual([]);
    // a refused navigation leaves a stale signal; it expires before a later replay can use it
    const s = setup();
    s.ctl.observe('study');
    markNavigation({ from: 'study', to: 'map' }, s.clock.now());
    s.clock.advance(5000);
    s.ctl.observe('map');
    expect(s.seen).toEqual([]);
    // a signal for another pair is not enough
    const o = setup();
    o.ctl.observe('cleared');
    markNavigation({ from: 'study', to: 'map' }, o.clock.now());
    o.ctl.observe('tripPage');
    expect(o.seen).toEqual([]);
  });

  it('the navigation signal is one-shot', () => {
    markNavigation({ from: 'study', to: 'map' }, 0);
    expect(takeNavigation(1)).toEqual({ from: 'study', to: 'map' });
    expect(takeNavigation(2)).toBeNull();
  });

  it('other screen changes (map to study, study to codex, battle to loot) play nothing', () => {
    for (const [a, b] of [
      ['map', 'study'],
      ['study', 'codex'],
      ['battle', 'loot'],
      ['tripPage', 'study'],
      ['study', 'tripPage'],
    ] as const) {
      expect(transitionFor(a, b, NORMAL)).toBeNull();
    }
    const { go, seen, ctl } = setup();
    ctl.observe('battle');
    go('battle', 'loot');
    expect(seen).toEqual([]);
  });

  it('reduced motion gives a 300 ms cross-fade', () => {
    const t = transitionFor('study', 'map', { ...NORMAL, reduced: true });
    expect(t).toMatchObject({ mode: 'fade', ms: 300 });
    expect(
      transitionFor('wiped', 'tripPage', { ...NORMAL, reduced: true, motion: 'quick' }),
    ).toMatchObject({ mode: 'fade', ms: 300, tone: 'low' });
  });

  it('quick motion halves the plate time', () => {
    expect(transitionFor('study', 'map', { ...NORMAL, motion: 'quick' })).toMatchObject({
      mode: 'plate',
      ms: 600,
    });
  });

  it('no transition lasts longer than 1200 ms', () => {
    for (const [a, b] of [
      ['study', 'map'],
      ['cleared', 'tripPage'],
      ['crossroads', 'tripPage'],
      ['wiped', 'tripPage'],
    ] as const) {
      for (const reduced of [false, true]) {
        for (const motion of ['normal', 'quick'] as const) {
          const t = transitionFor(a, b, { reduced, motion, deliberate: true });
          expect(t?.ms ?? 0).toBeLessThanOrEqual(1200);
        }
      }
    }
  });
});

describe('createTransitionController', () => {
  it('plays on a deliberate pair and ends after its ms', () => {
    const { ctl, go, seen, clock } = setup();
    ctl.observe('study');
    go('study', 'map');
    expect(seen).toEqual([{ kind: 'out', tone: 'full', mode: 'plate', ms: 1200 }]);
    clock.advance(1199);
    expect(seen).toHaveLength(1);
    clock.advance(1);
    expect(seen.at(-1)).toBeNull();
    expect(clock.pending()).toBe(0);
  });

  it("a second navigation cancels the first plate's timers", () => {
    const { ctl, go, seen, clock } = setup();
    ctl.observe('study');
    go('study', 'map');
    clock.advance(500);
    go('map', 'study', false);
    expect(seen.at(-1)).toBeNull();
    expect(clock.pending()).toBe(0);
    const n = seen.length;
    clock.advance(5000);
    expect(seen).toHaveLength(n);
    // a new plate after a cancelled one runs its own full length
    ctl.observe('cleared');
    go('cleared', 'tripPage');
    clock.advance(1199);
    expect(seen.at(-1)).toMatchObject({ kind: 'home' });
    clock.advance(1);
    expect(seen.at(-1)).toBeNull();
  });

  it('dismiss ends the plate at once', () => {
    const { ctl, go, seen, clock } = setup();
    ctl.observe('study');
    go('study', 'map');
    ctl.dismiss();
    expect(seen.at(-1)).toBeNull();
    expect(clock.pending()).toBe(0);
  });

  it('reads the motion pref when the plate starts', () => {
    const { ctl, go, seen } = setup({ motion: 'quick' });
    ctl.observe('study');
    go('study', 'map');
    expect(seen[0]).toMatchObject({ ms: 600 });
  });
});
