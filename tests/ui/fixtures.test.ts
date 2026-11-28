import { afterEach, describe, expect, test } from 'vitest';
import { DISTRICT_IDS } from '$data';
import { describeLog, parseBoard } from '$engine';
import { FIXTURES, fixtureIds } from '../../src/app/dev/fixtures';
import { zeroArtRequested } from '../../src/app/dev/loader';
import { startBattle } from '../../src/app/flow';
import { buildSteps } from '../../src/app/playback';
import { viewOfSpec } from '../../src/app/view';
import { artIds, artUrl, setZeroArt } from '../../src/ui/art/registry';
import { DISTRICT_REVIEW_RECIPES } from '../../src/ui/districts/fixtures';
import { recipeHash } from '../../src/ui/screens/galleryDistricts';
import {
  districtReviewRows,
  OIL_CHAIN_BOARD,
  OIL_CHAIN_EVENTS,
  SHOWCASE_OVERLAY,
  showcaseView,
} from '../../src/ui/screens/galleryFixtures';

test('the oil-chain fixture reads as one chain, line by line', () => {
  expect(describeLog(OIL_CHAIN_EVENTS)).toEqual([
    'Joost casts Bolt right',
    'bolt aims at rat-1',
    'Bolt hits rat at C2 for 2',
    'rat at C2 dies',
    'spark lands at C2 as fire',
    'it spreads from C2 to D2, E2, F2',
    'Fire hits rat at E2 for 1',
    'rat at E2 is pushed right to F2 (slides 1)',
    'rat at E2 is crushed against the wall for 2',
    'Crush hits rat at E2 for 2',
    'rat at E2 dies',
  ]);
});

test('playing the oil chain ends with the rats dead and fire on C2 to F2', () => {
  const start = viewOfSpec(parseBoard(OIL_CHAIN_BOARD));
  const steps = buildSteps(start, OIL_CHAIN_EVENTS);
  const end = steps.at(-1)?.view;
  expect(end?.units.filter((u) => u.kind === 'enemy' && u.alive).map((u) => u.id)).toEqual([
    'dummy-1',
  ]);
  const lit = end?.tiles.flatMap((t, i) => (t.state === 'fire' ? [i] : []));
  expect(lit).toEqual([8, 9, 10, 11]); // C2 to F2 on the 6-wide board
  // every event with a look gets one; the chain ends on the death pulse
  expect(steps).toHaveLength(OIL_CHAIN_EVENTS.length);
  expect(steps[0]?.fx.map((f) => f.kind)).toEqual(['pulse']);
  expect(steps.at(-1)?.fx.map((f) => f.kind)).toEqual(['pulse']);
});

test('showcase board has every unit type, state and overlay piece', () => {
  const v = showcaseView();
  expect(new Set(v.units.map((u) => u.def))).toEqual(
    new Set(['draughtsman', 'stoker', 'rat', 'sentry', 'familiar', 'dummy']),
  );
  const states = new Set(v.tiles.map((t) => t.state));
  for (const id of ['slick', 'blot', 'cloud', 'fire', 'plate', 'stain', 'brandCloud', 'pool']) {
    expect(states, id).toContain(id);
  }
  expect(v.tiles.some((t) => t.vent)).toBe(true);
  expect(v.tiles.some((t) => t.drop)).toBe(true);
  expect(v.tiles.some((t) => t.jar)).toBe(true);
  const marks = v.units.map((u) => u.mark);
  expect(marks).toContain('plain');
  expect(marks).toContain('deep');
  expect(v.units.some((u) => u.collar)).toBe(true);
  expect(SHOWCASE_OVERLAY.intents.map((i) => i.order)).toEqual([1, 2]);
  expect(SHOWCASE_OVERLAY.badges.map((b) => b.kind)).toContain('kill');
});

/** UD-3 (Pack 0): a review recipe per district, onto UF's staged fight fixtures. */
describe('district review recipes', () => {
  test.each(DISTRICT_IDS)(
    '%s: its recipe names a staged fight at the board the fixture opens',
    (id) => {
      const recipe = DISTRICT_REVIEW_RECIPES[id];
      const fixture = FIXTURES[recipe.fixture];
      expect(fixtureIds()).toContain(recipe.fixture);
      expect(fixture.route).toBe('trip');
      expect(fixture.expect).toBe('end-turn');
      const { state } = startBattle(fixture.save());
      expect([state.width, state.height]).toEqual([recipe.size.w, recipe.size.h]);
      expect(recipe.sizes.join(' ')).toContain(`${recipe.size.w}×${recipe.size.h}`);
    },
  );

  test('canals maps to fight-lampwater and seam to fight-seam', () => {
    expect(DISTRICT_REVIEW_RECIPES.canals.fixture).toBe('fight-lampwater');
    expect(DISTRICT_REVIEW_RECIPES.seam.fixture).toBe('fight-seam');
  });

  test('every recipe is zero-art with the 44/34 safe insets and an expectation to check', () => {
    for (const id of DISTRICT_IDS) {
      const r = DISTRICT_REVIEW_RECIPES[id];
      expect(r.zeroArt, id).toBe(true);
      expect(r.safeInsets, id).toEqual({ top: 44, bottom: 34 });
      expect(r.expected.length, id).toBeGreaterThan(2);
    }
  });

  test('the Gallery adapter has a row per id with a colour and a greyscale link', () => {
    const rows = districtReviewRows();
    expect(rows.map((r) => r.id)).toEqual([...DISTRICT_IDS]);
    expect(rows.find((r) => r.id === 'canals')?.href).toBe('#/fixture?name=fight-lampwater');
    for (const r of rows) expect(r.hrefGrey).toBe(`${r.href}&grey=1`);
  });
});

/** UF follow-up: the zero-art switch of the fixture link. */
describe('zero art', () => {
  afterEach(() => setZeroArt(false));

  test('the link carries zeroArt=1 and the loader reads it', () => {
    const r = DISTRICT_REVIEW_RECIPES.seam;
    expect(recipeHash(r, false, true)).toBe('#/fixture?name=fight-seam&zeroArt=1');
    expect(zeroArtRequested('#/fixture?name=fight-seam&zeroArt=1')).toBe(true);
    expect(zeroArtRequested('#/fixture?name=fight-seam')).toBe(false);
    expect(districtReviewRows()[0]?.hrefZeroArt).toContain('zeroArt=1');
  });

  test('with it on, artUrl answers null for a registered id; off, it answers again', () => {
    const id = artIds()[0];
    if (id === undefined) return; // a checkout with no shipped art has nothing to switch off
    expect(artUrl(id)).not.toBeNull();
    setZeroArt(true);
    expect(artUrl(id)).toBeNull();
    setZeroArt(false);
    expect(artUrl(id)).not.toBeNull();
  });
});
