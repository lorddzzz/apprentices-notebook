/**
 * The three-finger tap (BL-138, PL-3): the third finger lands within 250 ms of the first, nothing
 * moves more than 12 px, and every finger is up within 600 ms.
 *
 * One set of window listeners sits ahead of the game's own. When the third finger lands, whatever the
 * first two were touching gets a cancel, and the game sees nothing more until every finger is up.
 */

export const LAND_MS = 250;
export const LIFT_MS = 600;
export const SLOP_PX = 12;
/** How long after the last lift a click still belongs to the tap. */
export const CLICK_MS = 400;

export interface Finger {
  id: number;
  x: number;
  y: number;
}

export type Verdict = 'none' | 'landed' | 'tap' | 'failed';

/** The rule by itself: fingers in, verdicts out. `landed` comes once, on the third finger. */
export class ThreeFingerTap {
  private start = 0;
  private readonly from = new Map<number, Finger>();
  private readonly down = new Set<number>();
  private landed = false;
  private spoiled = false;

  /** The third finger has landed and not every finger is up yet. */
  get holding(): boolean {
    return this.landed && this.down.size > 0;
  }

  press(finger: Finger, t: number): Verdict {
    if (this.down.has(finger.id)) return 'none';
    if (this.down.size === 0) this.reset(t);
    this.down.add(finger.id);
    this.from.set(finger.id, finger);
    if (this.landed) {
      // A fourth finger is some other gesture.
      this.spoiled = true;
      return 'none';
    }
    if (this.down.size !== 3 || this.spoiled) return 'none';
    if (t - this.start > LAND_MS) {
      this.spoiled = true;
      return 'none';
    }
    this.landed = true;
    return 'landed';
  }

  move(finger: Finger): void {
    const from = this.from.get(finger.id);
    if (from && Math.hypot(finger.x - from.x, finger.y - from.y) > SLOP_PX) this.spoiled = true;
  }

  lift(id: number, t: number): Verdict {
    if (!this.down.delete(id) || this.down.size > 0) {
      // A finger that leaves before the third lands makes it a different gesture.
      if (!this.landed && this.down.size > 0) this.spoiled = true;
      return 'none';
    }
    if (!this.landed) return 'none';
    this.landed = false;
    return !this.spoiled && t - this.start <= LIFT_MS ? 'tap' : 'failed';
  }

  /**
   * Lifts every finger the screen no longer reports. A touch on an element that leaves the page
   * ends where the window can't hear it.
   */
  keepOnly(ids: ReadonlySet<number>, t: number): Verdict {
    let verdict: Verdict = 'none';
    for (const id of [...this.down]) if (!ids.has(id)) verdict = this.lift(id, t);
    return verdict;
  }

  /** Forgets every finger: the page went away mid-gesture. */
  drop(): Verdict {
    const was = this.landed;
    this.down.clear();
    this.landed = false;
    return was ? 'failed' : 'none';
  }

  private reset(t: number): void {
    this.start = t;
    this.from.clear();
    this.landed = false;
    this.spoiled = false;
  }
}

export interface GestureCallbacks {
  /** The third finger landed: the moment to read the game and pause it. */
  onland(): void;
  /** Every finger is up in time. Runs inside the touch, so the browser still takes it as one. */
  ontap(): void;
  /** It was not a tap after all: let the game go on. */
  onfail(): void;
  /** Touches that start in the logger's own layer are left alone. */
  ignore(target: EventTarget | null): boolean;
}

interface Held {
  target: EventTarget;
  id: number;
  x: number;
  y: number;
}

/**
 * Listens on `win` until the returned function is called. Fingers are counted from touch events,
 * which keep coming after the browser has claimed a pinch or a scroll; pointer events are what the
 * game reacts to, so those are the ones cancelled and held back.
 */
export function watchThreeFingers(win: Window, on: GestureCallbacks): () => void {
  const rule = new ThreeFingerTap();
  const pointers = new Map<number, Held>();
  const mine = new WeakSet<Event>();
  let firstPointerAt = 0;
  /** The game is being kept out until every finger is up. */
  let holding = false;
  let swallowClicksUntil = 0;

  function hush(e: Event): void {
    e.stopImmediatePropagation();
    if (e.cancelable) e.preventDefault();
  }

  function takeOver(): void {
    if (holding) return;
    holding = true;
    for (const held of pointers.values()) {
      const cancel = new PointerEvent('pointercancel', {
        bubbles: true,
        pointerId: held.id,
        pointerType: 'touch',
        clientX: held.x,
        clientY: held.y,
      });
      mine.add(cancel);
      held.target.dispatchEvent(cancel);
    }
    pointers.clear();
  }

  function release(): void {
    holding = false;
    pointers.clear();
  }

  function settle(verdict: Verdict, t: number): void {
    if (verdict === 'landed') {
      takeOver();
      on.onland();
    } else if (verdict === 'tap' || verdict === 'failed') {
      swallowClicksUntil = t + CLICK_MS;
      release();
      if (verdict === 'tap') on.ontap();
      else on.onfail();
    }
  }

  function pointer(e: PointerEvent): void {
    if (mine.has(e)) return;
    // A new press is the player's own, so its click is not a leftover of the tap.
    if (e.type === 'pointerdown' && !holding) swallowClicksUntil = 0;
    if (e.pointerType !== 'touch') return;
    // The primary pointer is the first finger down, so no earlier one is still there.
    if (e.type === 'pointerdown' && e.isPrimary) release();
    if (holding) {
      hush(e);
      return;
    }
    if (e.type === 'pointerdown') {
      if (on.ignore(e.target)) return;
      if (pointers.size === 0) firstPointerAt = e.timeStamp;
      // The third finger's pointerdown comes just before its touchstart: hold it back already.
      if (pointers.size === 2 && e.timeStamp - firstPointerAt <= LAND_MS) {
        takeOver();
        hush(e);
        return;
      }
      if (e.target) {
        pointers.set(e.pointerId, {
          target: e.target,
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
        });
      }
    } else if (e.type === 'pointerup' || e.type === 'pointercancel') {
      pointers.delete(e.pointerId);
    }
  }

  function touch(e: TouchEvent): void {
    if (e.type === 'touchstart') {
      const ids = new Set(Array.from(e.touches, (t) => t.identifier));
      settle(rule.keepOnly(ids, e.timeStamp), e.timeStamp);
      if (!holding && on.ignore(e.target)) return;
    }
    for (const t of e.changedTouches) {
      const finger = { id: t.identifier, x: t.clientX, y: t.clientY };
      if (e.type === 'touchstart') settle(rule.press(finger, e.timeStamp), e.timeStamp);
      else if (e.type === 'touchmove') rule.move(finger);
      else {
        // Held before `lift`, which ends the hold: this last event is still kept from the game.
        const wasHeld = holding;
        if (wasHeld) hush(e);
        settle(rule.lift(t.identifier, e.timeStamp), e.timeStamp);
        if (wasHeld && e.touches.length === 0 && holding) release();
      }
    }
    if (holding) hush(e);
  }

  function click(e: Event): void {
    if (holding || e.timeStamp < swallowClicksUntil) hush(e);
  }

  function hidden(): void {
    if (win.document.visibilityState !== 'hidden') return;
    const verdict = rule.drop();
    release();
    if (verdict === 'failed') on.onfail();
  }

  const options = { capture: true, passive: false } as const;
  const pointerTypes = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'] as const;
  const touchTypes = ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const;
  const clickTypes = ['click', 'contextmenu'] as const;
  for (const type of pointerTypes) win.addEventListener(type, pointer, options);
  for (const type of touchTypes) win.addEventListener(type, touch, options);
  for (const type of clickTypes) win.addEventListener(type, click, options);
  win.document.addEventListener('visibilitychange', hidden);
  return () => {
    for (const type of pointerTypes) win.removeEventListener(type, pointer, options);
    for (const type of touchTypes) win.removeEventListener(type, touch, options);
    for (const type of clickTypes) win.removeEventListener(type, click, options);
    win.document.removeEventListener('visibilitychange', hidden);
  };
}
