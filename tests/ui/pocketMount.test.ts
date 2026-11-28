import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import { FIXTURES, type FixtureId } from '../../src/app/dev/fixtures';
import { game } from '../../src/app/instance';
import Cleared from '../../src/ui/screens/Cleared.svelte';
import Crossroads from '../../src/ui/screens/Crossroads.svelte';
import Loot from '../../src/ui/screens/Loot.svelte';
import MapScreen from '../../src/ui/screens/Map.svelte';

/** UT-10: each trip screen's header carries the pocket button, from its own fixture. */
const SCREENS = [
  ['map-frontier', MapScreen, 'map'],
  ['loot-three', Loot, 'loot'],
  ['crossroads-seam', Crossroads, 'crossroads'],
  ['cleared-seam', Cleared, 'cleared'],
] as const;

describe('the pocket in the trip headers', () => {
  test.each(SCREENS)(
    '%s: the %s screen has the pocket button, closed',
    (id: FixtureId, screen, testid) => {
      game.save = FIXTURES[id].save();
      const body = render(screen as typeof Loot, { props: {} }).body;
      expect(body).toContain(`data-testid="${testid}"`);
      expect(body).toContain('data-testid="pocket-button"');
      expect(body).not.toContain('data-testid="pocket-sheet"');
    },
  );

  test('Loot and Crossroads no longer carry the fallback codex link', () => {
    for (const [id, screen] of [
      ['loot-three', Loot],
      ['crossroads-seam', Crossroads],
    ] as const) {
      game.save = FIXTURES[id].save();
      expect(render(screen, { props: {} }).body).not.toContain('Read the notebook');
    }
  });
});
