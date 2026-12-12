import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import { FIXTURES, type FixtureId } from '../../src/app/dev/fixtures';
import { game } from '../../src/app/instance';
import Crossroads from '../../src/ui/screens/Crossroads.svelte';
import Loot from '../../src/ui/screens/Loot.svelte';

/**
 * DR2-J1: the strip's all-small-caps turns 0 and 1 into letter-like figures, so every numeral sits
 * in its own `.num-lining` run (caps reset, lining figures) and the words around it stay small caps.
 */
const DEPTH = /class="depth[^"]*">([\s\S]*?\sfinds?\b)/;
const NUM = /<span class="num-lining[^"]*">([^<]*)<\/span>/g;

describe('Trip summary numerals', () => {
  test.each([
    ['loot-three', Loot],
    ['crossroads-seam', Crossroads],
  ] as const)(
    '%s: depth and finds digits are in their own lining runs',
    (id: FixtureId, screen) => {
      game.save = FIXTURES[id].save();
      const body = render(screen as typeof Loot, { props: {} }).body;
      const depth = DEPTH.exec(body)?.[1] ?? '';
      const runs = [...depth.matchAll(NUM)].map((m) => (m[1] ?? '').replace(/<!---->/g, '').trim());
      expect(runs).toHaveLength(2);
      expect(runs[0]).toMatch(/^\d+ \/ \d+$/);
      expect(runs[1]).toMatch(/^\d+$/);
      // Nothing numeric is left in the small-caps text itself.
      const rest = depth.replace(NUM, '').replace(/<[^>]*>/g, '');
      expect(rest).not.toMatch(/\d/);
    },
  );
});
