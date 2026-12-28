import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ThreeFingerTap, watchThreeFingers } from '../../../src/app/playtest/gesture';

const finger = (id: number, x = id * 50, y = 100) => ({ id, x, y });

describe('the rule', () => {
  test('three quick fingers are a tap', () => {
    const rule = new ThreeFingerTap();
    expect(rule.press(finger(1), 0)).toBe('none');
    expect(rule.press(finger(2), 40)).toBe('none');
    expect(rule.press(finger(3), 90)).toBe('landed');
    expect(rule.lift(1, 180)).toBe('none');
    expect(rule.lift(2, 185)).toBe('none');
    expect(rule.lift(3, 190)).toBe('tap');
  });

  test.each([
    ['a late third finger never lands', 251, 0, 300, 'none'],
    ['a moving finger fails', 90, 13, 300, 'failed'],
    ['a long hold fails', 90, 0, 601, 'failed'],
    ['the edge of every limit is still a tap', 250, 12, 600, 'tap'],
  ] as const)('%s', (_, third, moved, up, verdict) => {
    const rule = new ThreeFingerTap();
    rule.press(finger(1), 0);
    rule.press(finger(2), 10);
    rule.press(finger(3), third);
    rule.move(finger(2, 100 + moved));
    rule.lift(1, up);
    rule.lift(2, up);
    expect(rule.lift(3, up)).toBe(verdict);
  });

  test('one or two fingers never land', () => {
    const rule = new ThreeFingerTap();
    rule.press(finger(1), 0);
    rule.press(finger(2), 10);
    expect(rule.lift(1, 50)).toBe('none');
    expect(rule.press(finger(3), 60)).toBe('none');
    expect(rule.lift(2, 70)).toBe('none');
    expect(rule.lift(3, 80)).toBe('none');
  });

  test('a fourth finger is another gesture', () => {
    const rule = new ThreeFingerTap();
    for (const id of [1, 2, 3, 4]) rule.press(finger(id), id * 10);
    for (const id of [1, 2, 3]) rule.lift(id, 100);
    expect(rule.lift(4, 100)).toBe('failed');
  });

  test('a finger that never reported its lift does not spoil the next tap', () => {
    const rule = new ThreeFingerTap();
    rule.press(finger(9), 0);
    rule.keepOnly(new Set([1]), 5000);
    expect(rule.press(finger(1), 5000)).toBe('none');
    rule.press(finger(2), 5010);
    expect(rule.press(finger(3), 5020)).toBe('landed');
  });
});

/** Just enough of a window: listeners run in order, and an event can carry the browser's fields. */
class FakePointerEvent extends Event {
  pointerId: number;
  pointerType: string;
  clientX: number;
  clientY: number;
  isPrimary: boolean;
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, { cancelable: true, ...init });
    this.pointerId = init.pointerId ?? 0;
    this.pointerType = init.pointerType ?? '';
    this.clientX = init.clientX ?? 0;
    this.clientY = init.clientY ?? 0;
    this.isPrimary = init.isPrimary ?? false;
  }
}

describe('in the game', () => {
  beforeEach(() => vi.stubGlobal('PointerEvent', FakePointerEvent));
  afterEach(() => vi.unstubAllGlobals());

  function setup() {
    const win = Object.assign(new EventTarget(), {
      document: Object.assign(new EventTarget(), { visibilityState: 'visible' }),
    });
    const calls: string[] = [];
    const stop = watchThreeFingers(win as unknown as Window, {
      onland: () => calls.push('land'),
      ontap: () => calls.push('tap'),
      onfail: () => calls.push('fail'),
      ignore: () => false,
    });
    // The game listens after the logger, on the same window.
    const game: string[] = [];
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click']) {
      win.addEventListener(type, (e) =>
        game.push(`${type}${e instanceof FakePointerEvent ? ` ${e.pointerId}` : ''}`),
      );
    }
    let down: number[] = [];
    const send = (event: Event, t: number): Event => {
      Object.defineProperty(event, 'timeStamp', { value: t });
      win.dispatchEvent(event);
      return event;
    };
    const touches = (type: string, id: number, t: number): Event => {
      const list = (ids: number[]) =>
        ids.map((i) => ({ identifier: i, clientX: i * 50, clientY: 100 }));
      return send(
        Object.assign(new Event(type, { cancelable: true }), {
          touches: list(down),
          changedTouches: list([id]),
        }),
        t,
      );
    };
    const pointer = (type: string, id: number, t: number): Event =>
      send(
        new FakePointerEvent(type, {
          pointerId: id,
          pointerType: 'touch',
          isPrimary: down.length === 0 || (down.length === 1 && down[0] === id),
        }),
        t,
      );
    return {
      calls,
      game,
      stop,
      press(id: number, t: number) {
        pointer('pointerdown', id, t);
        down = [...down, id];
        return touches('touchstart', id, t);
      },
      lift(id: number, t: number) {
        pointer('pointerup', id, t);
        down = down.filter((d) => d !== id);
        return touches('touchend', id, t);
      },
      click: (t: number) => send(new Event('click', { cancelable: true }), t),
    };
  }

  test('the game sees two fingers go down, both cancelled, and nothing more', () => {
    const s = setup();
    s.press(1, 0);
    s.press(2, 30);
    s.press(3, 60);
    expect(s.calls).toEqual(['land']);
    s.lift(1, 120);
    s.lift(2, 125);
    const last = s.lift(3, 130);
    s.click(140);
    expect(s.calls).toEqual(['land', 'tap']);
    expect(s.game).toEqual([
      'pointerdown 1',
      'pointerdown 2',
      'pointercancel 1',
      'pointercancel 2',
    ]);
    expect(last.defaultPrevented).toBe(true);
  });

  test('ordinary taps go through untouched, before and after', () => {
    const s = setup();
    const tap = (t: number): void => {
      s.press(7, t);
      s.lift(7, t + 40);
      s.click(t + 41);
    };
    tap(0);
    for (const id of [1, 2, 3]) s.press(id, 1000 + id);
    for (const id of [1, 2, 3]) s.lift(id, 1100);
    s.game.length = 0;
    tap(2000);
    expect(s.game).toEqual(['pointerdown 7', 'pointerup 7', 'click']);
  });

  test('a quick press on Save right after the panel opens still counts', () => {
    const s = setup();
    for (const id of [1, 2, 3]) s.press(id, id);
    for (const id of [1, 2, 3]) s.lift(id, 100);
    s.game.length = 0;
    s.press(4, 200);
    s.lift(4, 240);
    s.click(241);
    expect(s.game).toEqual(['pointerdown 4', 'pointerup 4', 'click']);
  });

  test('a held three-finger press fails and gives the game back', () => {
    const s = setup();
    for (const id of [1, 2, 3]) s.press(id, id);
    for (const id of [1, 2, 3]) s.lift(id, 900);
    expect(s.calls).toEqual(['land', 'fail']);
    s.game.length = 0;
    s.press(4, 2000);
    expect(s.game).toEqual(['pointerdown 4']);
  });

  test('once stopped it hears nothing', () => {
    const s = setup();
    s.stop();
    for (const id of [1, 2, 3]) s.press(id, id);
    expect(s.calls).toEqual([]);
    expect(s.game).toHaveLength(3);
  });
});
