import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import { parseBoard } from '$engine';
import { viewOfSpec } from '../../../src/app/view';
import BattleBoard from '../../../src/ui/components/board/BattleBoard.svelte';
import { type Allowlist, expectMarksWithin, layerGroups } from './harness';

/**
 * UD-2 skeleton (Pack 0), owned by this district's pack from here on. The allowlist is this
 * district's current decorative offences, written down so the rule is enforced today; the pack
 * removes entries as it restyles, until the constant is empty. Tactical files are never listed.
 */
const DIR = 'canals';
const ALLOWED: Allowlist = {};
const TACTICAL: readonly string[] = [];

describe(`${DIR}: decorative marks`, () => {
  test('break no rule outside the allowlist, and the allowlist has no stale entry', () => {
    expectMarksWithin(DIR, ALLOWED, TACTICAL);
  });
});

/** UD-16: the current's flow indicator is directional on the canals' board sizes (5×9 and 7×8). */
const ARROWS = {
  right: 'M64 38 82 50 64 62',
  left: 'M36 38 18 50 36 62',
  down: 'M38 64 50 82 62 64',
  up: 'M38 36 50 18 62 36',
} as const;
const GLYPH = { right: 'w>', left: 'w<', down: 'wv', up: 'w^' } as const;

function lane(dir: keyof typeof ARROWS, w: number, h: number): string {
  const rows: string[] = [];
  for (let y = 0; y < h; y++) {
    rows.push(
      Array.from({ length: w }, (_, x) => (x === Math.floor(w / 2) ? GLYPH[dir] : '.')).join(' '),
    );
  }
  return rows.join('\n');
}

describe('canals: the flow indicator', () => {
  for (const [w, h] of [
    [5, 9],
    [7, 8],
  ] as const) {
    test(`each of the four currents draws its own arrow on a ${w}×${h} board`, () => {
      for (const dir of Object.keys(ARROWS) as (keyof typeof ARROWS)[]) {
        const body = render(BattleBoard, {
          props: { view: viewOfSpec(parseBoard(lane(dir, w, h))), ontap: () => {} },
        }).body;
        const tiles = layerGroups(body).tiles ?? '';
        expect(tiles.match(/data-state="water"/g)?.length, `${dir} water tiles`).toBe(h);
        for (const [other, d] of Object.entries(ARROWS)) {
          const n = tiles.split(`d="${d}"`).length - 1;
          expect(n, `${dir} lane: ${other} arrow count`).toBe(other === dir ? h : 0);
        }
      }
    });
  }
});
