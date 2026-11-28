import { describe, expect, test } from 'vitest';
import { bannersFor, DISTRICT_UI } from '$ui/districts';
import { type Allowlist, expectMarksWithin } from './harness';

/**
 * UD-2 skeleton (Pack 0), owned by this district's pack from here on. The allowlist is this
 * district's current decorative offences, written down so the rule is enforced today; the pack
 * removes entries as it restyles, until the constant is empty. Tactical files are never listed.
 */
const DIR = 'lowerSeam';
const ALLOWED: Allowlist = {};
const TACTICAL: readonly string[] = [];

describe(`${DIR}: decorative marks`, () => {
  test('break no rule outside the allowlist, and the allowlist has no stale entry', () => {
    expectMarksWithin(DIR, ALLOWED, TACTICAL);
  });
});

describe("UD-15b: the Underjoin floors keep their lent rules' banners", () => {
  test("a lower-Seam trip draws every district banner (its floors run the Seam's and others' rules)", () => {
    expect(DISTRICT_UI.lowerSeam?.showsBorrowed).toBe(true);
    expect(bannersFor('lowerSeam')).toEqual(bannersFor(undefined));
    expect(bannersFor('lowerSeam').length).toBeGreaterThan(bannersFor('seam').length);
  });
});
