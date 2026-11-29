import { expect, test } from 'vitest';
import { newProfile, type Profile } from '$engine';
import { endingOf, seeCredits } from '$engine/drawing';
import {
  isTap,
  ROLL_SECONDS,
  rollStep,
  seenOnce,
} from '../../src/ui/components/ending/creditsRoll';

// Node-only: Credits.svelte wires these to the roll's end, Skip and `$effect` teardown.
function harness(start: Profile) {
  let profile = start;
  let writes = 0;
  const finish = seenOnce(
    () => endingOf(profile).creditsSeen,
    () => {
      writes += 1;
      profile = seeCredits(profile);
    },
  );
  return { finish, writes: () => writes, profile: () => profile };
}
const fresh = (): Profile => ({ ...newProfile(), ending: { handover: true, creditsSeen: false } });

test('seen fires once on the roll ending, and not again on skip or unmount', () => {
  const h = harness(fresh());
  h.finish(); // end
  h.finish(); // skip
  h.finish(); // unmount
  expect(h.writes()).toBe(1);
  expect(endingOf(h.profile()).creditsSeen).toBe(true);
});

test('seen fires on skip alone, and on unmount alone (history back, reduced motion)', () => {
  for (const path of ['skip', 'unmount']) {
    const h = harness(fresh());
    h.finish();
    expect(h.writes(), path).toBe(1);
    expect(h.profile()).toEqual(seeCredits(fresh()));
  }
});

test('an already seen profile is never written again', () => {
  const seen = seeCredits(fresh());
  const h = harness(seen);
  h.finish();
  expect(h.writes()).toBe(0);
  expect(h.profile()).toBe(seen);
});

test('a tap is short and still; a swipe or a long hold is not', () => {
  expect(isTap(2, 3, 120)).toBe(true);
  expect(isTap(0, 40, 120)).toBe(false);
  expect(isTap(30, 0, 100)).toBe(false);
  expect(isTap(1, 1, 900)).toBe(false);
});

test('the roll runs to the end in ROLL_SECONDS and continues from where the reader scrolled', () => {
  const max = 5000;
  let s = rollStep(0, 0, 1000, max);
  expect(s.pos).toBeCloseTo(max / ROLL_SECONDS);
  expect(s.atEnd).toBe(false);
  // the reader swiped to 3000: the roll goes on from there, not from its old position
  s = rollStep(s.pos, 3000, 1000, max);
  expect(s.pos).toBeCloseTo(3000 + max / ROLL_SECONDS);
  // integer scrollTop rounding of its own position does not count as a swipe
  const own = rollStep(10.4, 10, 16, max);
  expect(own.pos).toBeGreaterThan(10.4);
  expect(rollStep(4999.8, 4999, 100, max).atEnd).toBe(true);
});
