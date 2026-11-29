/** Pure logic of the Credits roll (UE-3): kept out of the component so it is unit-tested. */

/** A tap moves less than `slop` px and lasts less than `maxMs`; anything else is a swipe or a hold. */
export function isTap(dx: number, dy: number, ms: number, slop = 10, maxMs = 500): boolean {
  return Math.hypot(dx, dy) < slop && ms < maxMs;
}

/** The roll's full run, in seconds, from the first line to the last. */
export const ROLL_SECONDS = 50;

export interface RollStep {
  pos: number;
  atEnd: boolean;
}

/**
 * One frame of the roll. `pos` is the roll's own float position; `scrollTop` what the window
 * reports (integers on a phone). When the reader moved the window (a swipe or its momentum) the
 * roll continues from where they left it. `max` is the furthest scroll position.
 */
export function rollStep(
  pos: number,
  scrollTop: number,
  dtMs: number,
  max: number,
  seconds = ROLL_SECONDS,
): RollStep {
  const from = Math.abs(scrollTop - pos) > 1.5 ? scrollTop : pos;
  const next = Math.min(max, from + (max / seconds) * (dtMs / 1000));
  return { pos: next, atEnd: next >= max - 0.5 };
}

/**
 * "Seen" fires at most once however it is reached: the roll's end, Skip, or the screen leaving
 * (history back, reduced motion with no end event). `already` reads the saved flag; `mark` writes it.
 */
export function seenOnce(already: () => boolean, mark: () => void): () => boolean {
  let fired = false;
  return () => {
    if (fired) return false;
    fired = true;
    if (already()) return false;
    mark();
    return true;
  };
}
