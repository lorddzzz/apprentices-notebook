import { describe, test } from 'vitest';
import { type Allowlist, expectMarksWithin } from './harness';

/**
 * UD-2 skeleton (Pack 0), owned by this district's pack from here on. The allowlist is this
 * district's current decorative offences, written down so the rule is enforced today; the pack
 * removes entries as it restyles, until the constant is empty. Tactical files are never listed.
 */
const DIR = 'bridges';
const ALLOWED: Allowlist = {
  'bridges/BridgeLayer.svelte': ['overlay-fill'],
  'bridges/FallFx.svelte': ['danger'],
  'bridges/SpanPiece.svelte': ['danger'],
};
// BridgeLayer.svelte mixes a tactical `signals` half with a decorative `badges` half in one file, so it
// cannot be listed as tactical (its overlay-fill is the `badges` half's fall dot); Pack 3 splits it.
const TACTICAL: readonly string[] = [];

describe(`${DIR}: decorative marks`, () => {
  test('break no rule outside the allowlist, and the allowlist has no stale entry', () => {
    expectMarksWithin(DIR, ALLOWED, TACTICAL);
  });
});
