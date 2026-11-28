import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import '$engine';
import SpanPiece from '../../../src/ui/districts/bridges/SpanPiece.svelte';
import { type Allowlist, expectMarksWithin } from './harness';

/**
 * UD-2 skeleton (Pack 0), owned by this district's pack from here on. The allowlist is this
 * district's current decorative offences, written down so the rule is enforced today; the pack
 * removes entries as it restyles, until the constant is empty. Tactical files are never listed.
 */
const DIR = 'bridges';
const ALLOWED: Allowlist = {};
// BridgeSignals.svelte holds the tactical half (cracked-section outline, load path, chalk, carry arrow, fall badge).
const TACTICAL: readonly string[] = ['bridges/BridgeSignals.svelte'];

describe(`${DIR}: decorative marks`, () => {
  test('break no rule outside the allowlist, and the allowlist has no stale entry', () => {
    expectMarksWithin(DIR, ALLOWED, TACTICAL);
  });
});

/** UD-8: the four span states differ by outline alone (path geometry), and none uses a red stroke. */
describe(`${DIR}: span states`, () => {
  const html = (data: object) =>
    render(SpanPiece, { props: { data, size: 100 } }).body.replace(/<!--.*?-->/g, '');
  const states = {
    sound: { stone: 3, max: 3, cracked: false },
    chipped: { stone: 2, max: 3, cracked: false },
    cracked: { stone: 2, max: 3, cracked: true },
    collapsing: { stone: 0, max: 3, cracked: true },
  } as const;

  test('each state names itself and draws a different outline', () => {
    const outlines = new Set<string>();
    for (const [name, data] of Object.entries(states)) {
      const out = html(data);
      expect(out, name).toContain(`data-stone-state="${name}"`);
      outlines.add([...out.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]).join('|'));
      expect(out, name).not.toContain('--danger');
    }
    expect(outlines.size).toBe(4);
  });

  test('cracked and collapsing edges are broken lines, sound and chipped are solid', () => {
    expect(html(states.sound)).not.toContain('stroke-dasharray');
    expect(html(states.chipped)).not.toContain('stroke-dasharray');
    expect(html(states.cracked)).toContain('stroke-dasharray="9 5"');
    expect(html(states.collapsing)).toContain('stroke-dasharray="1 6"');
  });
});
