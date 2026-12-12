import { render } from 'svelte/server';
import { expect, test } from 'vitest';
import { compiledFor } from '$engine';
import { FIXTURES } from '../../src/app/dev/fixtures';
import { game } from '../../src/app/instance';
import Loot from '../../src/ui/screens/Loot.svelte';
import TripPage from '../../src/ui/screens/TripPage.svelte';

test('loot shows the remaining HP and spent charges beside the party', () => {
  const save = FIXTURES['loot-three'].save();
  const trip = save.trip;
  const spell = compiledFor(save.profile, 'draughtsman').spells[0];
  if (!trip || !spell) throw new Error('Expected a trip with Pell’s spell');
  trip.hp.draughtsman = 2;
  trip.charges.draughtsman = { [spell.key]: 0 };
  game.save = save;
  const { body } = render(Loot);
  expect(body).toContain('aria-label="HP 2 of 6"');
  expect(body).toContain(`aria-label="Charge 0 of ${spell.charges}"`);
  expect(body).toContain('data-member="stoker"');
});

test('the ledger keeps the chain note and the spell tally together', () => {
  const save = FIXTURES['homecoming-repeat'].save();
  if (!save.lastTrip) throw new Error('Expected a trip recap');
  save.lastTrip.stats.spells.push({
    member: 'stoker',
    spell: '0,1',
    name: 'Spark',
    casts: 3,
    damage: 5,
    kills: 2,
    cells: [],
    fired: [],
  });
  game.save = save;
  const { body } = render(TripPage);
  expect(body).toContain('ledger-note chain');
  const row = body.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/)?.[1] ?? '';
  expect(row.replace(/<[^>]+>/g, ' ')).toMatch(/Joost\s+Spark\s+3\s+5\s+2/);
});
