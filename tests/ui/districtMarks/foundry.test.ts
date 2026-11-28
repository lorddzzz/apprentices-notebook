import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import BellPiece from '../../../src/ui/districts/foundry/BellPiece.svelte';
import { type Allowlist, expectMarksWithin } from './harness';

/**
 * UD-2 skeleton (Pack 0), owned by this district's pack from here on. The allowlist is this
 * district's current decorative offences, written down so the rule is enforced today; the pack
 * removes entries as it restyles, until the constant is empty. Tactical files are never listed.
 */
const DIR = 'foundry';
const ALLOWED: Allowlist = {};
const TACTICAL: readonly string[] = ['foundry/Halo.svelte', 'foundry/RingArt.svelte'];

describe(`${DIR}: decorative marks`, () => {
  test('break no rule outside the allowlist, and the allowlist has no stale entry', () => {
    expectMarksWithin(DIR, ALLOWED, TACTICAL);
  });
});

/** UD-10: the three tones differ by pattern (stripes, diagonals, dots) and pips, not hue alone. */
describe('foundry: bell tones in greyscale', () => {
  test('each tone draws a different pattern and pip count', () => {
    const html = (tone: string): string =>
      render(BellPiece, { props: { data: { tone }, size: 100 } }).body;
    const look = (tone: string): string =>
      `${(html(tone).match(/<path d="M[^"]*" stroke-width="3.2"/g) ?? []).join('|')}#${(html(tone).match(/r="5.2"/g) ?? []).length}`;
    const seen = new Set(['low', 'mid', 'high'].map(look));
    expect(seen.size).toBe(3);
  });
});
