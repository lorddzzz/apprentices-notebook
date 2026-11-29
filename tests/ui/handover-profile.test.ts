import { expect, test } from 'vitest';
import { newProfile, type Profile } from '$engine';
import { endingOf, handover, missingGifts } from '$engine/drawing';
import { lastPageAction, originOf } from '../../src/app/drawing';

// Node-only: the screen is a thin shell over these pure functions. The taps themselves are
// covered by the phone browser sequence (docs/plans/ux-ending-evidence/ue2-*).

const doorOpen = (): Profile => {
  const p = newProfile();
  return { ...p, city: { ...p.city, doorSeen: true, hearts: [...p.city.hearts, 'cartographers'] } };
};

/** What Handover.svelte does on the last action: ask, then write (or return) exactly once. */
function lastAction(p: Profile): { profile: Profile; writes: number; returns: boolean } {
  if (lastPageAction(p) === 'return') return { profile: p, writes: 0, returns: true };
  return { profile: handover(p), writes: 1, returns: false };
}

test('the first last-page action closes the page: the profile equals the plain handover', () => {
  const p = doorOpen();
  expect(lastPageAction(p)).toBe('close');
  const after = lastAction(p);
  expect(after.writes).toBe(1);
  expect(after.profile).toEqual(handover(p));
  expect(endingOf(after.profile)).toEqual({ handover: true, creditsSeen: false });
});

test('the gifts the scene lists are read before the handover and are learned by it', () => {
  const p = doorOpen();
  const gifts = missingGifts(p);
  expect(gifts.length).toBeGreaterThan(0);
  const after = lastAction(p).profile;
  for (const g of gifts) expect(after.known).toContain(g);
  expect(missingGifts(after)).toEqual([]);
});

test('after the handover every further last action is a return that writes nothing', () => {
  const done = lastAction(doorOpen()).profile;
  expect(lastPageAction(done)).toBe('return');
  const again = lastAction(done);
  expect(again.returns).toBe(true);
  expect(again.writes).toBe(0);
  expect(again.profile).toBe(done);
  // and the pure handover itself is idempotent, so a double fire could not change the profile
  expect(handover(done)).toBe(done);
});

test('a replay goes back to where it was opened from; a bad origin falls back to the map', () => {
  expect(originOf('codex', 'map')).toBe('codex');
  expect(originOf('study', 'map')).toBe('study');
  expect(originOf('nowhere', 'map')).toBe('map');
  expect(originOf(null, 'map')).toBe('map');
});
