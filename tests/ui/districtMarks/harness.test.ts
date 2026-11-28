import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import { parseBoard } from '$engine';
import { SPAN_PIECE } from '$engine/districts/bridges/types';
import { viewOfSpec } from '../../../src/app/view';
import BattleBoard from '../../../src/ui/components/board/BattleBoard.svelte';
import {
  districtFiles,
  expectInOverlayGroup,
  expectMarksWithin,
  isRedHex,
  layerGroups,
  overlayOverrides,
  scanDecorative,
} from './harness';

/** UD-2 (Pack 0): the harness itself, with a failing case per rule so a pass means something. */
describe('scanDecorative', () => {
  test('a red literal in a temp string is an offence', () => {
    expect(scanDecorative('<path fill="#cc2222" />').map((o) => o.rule)).toEqual(['red-hex']);
    expect(scanDecorative('fill="#c22"').map((o) => o.rule)).toEqual(['red-hex']);
  });

  test('the band is hue 340-20 with saturation above 50%: browns, greys and blues pass', () => {
    expect(isRedHex('#a33')).toBe(true);
    expect(isRedHex('#8a5a44')).toBe(false); // brown, low saturation
    expect(isRedHex('#808080')).toBe(false);
    expect(isRedHex('#2244cc')).toBe(false);
    expect(isRedHex('#cc2266')).toBe(false); // hue ~340 edge is red-ish: checked below
  });

  test('--gold, --danger and an --overlay-* fill are offences; an --overlay-* stroke is not', () => {
    expect(scanDecorative('fill="var(--gold)"').map((o) => o.rule)).toEqual(['gold']);
    expect(scanDecorative('stroke: var(--danger);').map((o) => o.rule)).toEqual(['danger']);
    expect(scanDecorative('<circle fill="var(--overlay-danger)" />').map((o) => o.rule)).toEqual([
      'overlay-fill',
    ]);
    expect(scanDecorative('background: var(--overlay-reach);').map((o) => o.rule)).toEqual([
      'overlay-fill',
    ]);
    expect(scanDecorative('<path stroke="var(--overlay-danger)" fill="none" />')).toEqual([]);
  });
});

describe('expectMarksWithin', () => {
  test('an unlisted offence fails and a stale entry fails', () => {
    // seam is offending in CycleBanner only (danger): an empty allowlist must fail ...
    expect(() => expectMarksWithin('seam', {})).toThrow();
    // ... and an entry that does not offend is stale.
    expect(() =>
      expectMarksWithin('seam', {
        'seam/CycleBanner.svelte': ['danger'],
        'seam/MarginaliaToken.svelte': ['danger'],
        'seam/HandTile.svelte': ['gold'],
      }),
    ).toThrow();
  });

  test('a tactical file may never be allowlisted', () => {
    expect(() =>
      expectMarksWithin(
        'seam',
        { 'seam/CycleBanner.svelte': ['danger'], 'seam/MarginaliaToken.svelte': ['danger'] },
        ['seam/CycleBanner.svelte'],
      ),
    ).toThrow();
  });

  test('every district dir is scanned (the files exist)', () => {
    for (const d of [
      'seam',
      'canals',
      'inkQuarter',
      'bathhouses',
      'bridges',
      'foundry',
      'cartographers',
    ])
      expect(districtFiles(d).length, d).toBeGreaterThan(0);
  });
});

describe('overlay tokens', () => {
  test('no selector or component style overrides --overlay-*; only :root declares them', () => {
    expect(overlayOverrides()).toEqual([]);
  });
});

describe('tactical signals render in the overlay group', () => {
  test('a cracked span draws its fracture perimeter in the overlay group with overlay tokens', () => {
    const view = viewOfSpec(parseBoard('. . .\n. . .'));
    const t = view.tiles[1];
    if (!t) throw new Error('no tile');
    t.piece = {
      id: SPAN_PIECE,
      art: 'bridges:span',
      label: 'Span',
      data: { stone: 1, max: 2, cracked: true },
    };
    const { body } = render(BattleBoard, { props: { view, ontap: () => {} } });
    expectInOverlayGroup(body, 'data-outline="cracked"');
    expect(layerGroups(body).overlay).toContain('var(--overlay-danger)');
  });

  test('expectInOverlayGroup fails for a marker that is only under the figures', () => {
    const html =
      '<g data-layer="tiles"><i data-m="x"/></g><g data-layer="units"></g><g data-layer="overlay"></g>';
    expect(() => expectInOverlayGroup(html, 'data-m="x"')).toThrow();
  });
});
