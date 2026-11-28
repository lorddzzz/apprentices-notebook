import { describe, expect, test } from 'vitest';
import { FIXTURES } from '../../src/app/dev/fixtures';
import { startBattle } from '../../src/app/flow';
import { parseSaveText, saveText } from '../../src/app/save';
import { extraReviewRows } from '../../src/ui/screens/galleryDistricts';

const SIZES = {
  'fight-lowerSeam-7x7': [7, 7],
  'fight-lowerSeam-7x8': [7, 8],
  'fight-lowerSeam-7x9': [7, 9],
  'fight-inkedPage-mid': [6, 7],
  'fight-bridges-mid': [5, 7],
  'fight-inkQuarter-stamps': [6, 9],
} as const;

describe('lent and mid-size fight fixtures open at their size', () => {
  test.each(Object.entries(SIZES))('%s', (id, [w, h]) => {
    const fixture = FIXTURES[id as keyof typeof SIZES];
    expect(fixture.route).toBe('trip');
    expect(fixture.expect).toBe('end-turn');
    const { state } = startBattle(fixture.save());
    expect([state.width, state.height]).toEqual([w, h]);
  });

  // The loader imports the save as text: a hand-built trip that skips the Crossroads it must carry is
  // refused with "Not a valid save" (the earlier attempt's failure), so each is round-tripped.
  test.each([...Object.keys(SIZES), 'pocket-readonly'])('%s is a save the loader accepts', (id) => {
    const save = FIXTURES[id as keyof typeof FIXTURES].save();
    expect(() => parseSaveText(saveText(save))).not.toThrow();
  });
});

test('the Verloren Corner board shows Forwarding and a Standing Order stamp', () => {
  const { state } = startBattle(FIXTURES['fight-inkQuarter-stamps'].save());
  const ids = new Set(state.tiles.map((t) => t.piece?.id));
  expect(ids).toContain('inkQuarter:forward');
  expect(ids).toContain('inkQuarter:order');
});

test('every extra review recipe names a fixture that opens at the recipe size', () => {
  const rows = extraReviewRows();
  expect(rows.length).toBeGreaterThanOrEqual(6);
  for (const r of rows) {
    const { state } = startBattle(FIXTURES[r.recipe.fixture].save());
    expect([state.width, state.height], r.title).toEqual([r.recipe.size.w, r.recipe.size.h]);
    expect(r.hrefZeroArt).toBe(`${r.href}&zeroArt=1`);
  }
});

test('pocket-readonly opens the pocket on its Lattices tab over a fight', () => {
  const f = FIXTURES['pocket-readonly'];
  expect(f.route).toBe('trip');
  expect(f.taps).toEqual(['pocket', 'pocket-tab-lattices']);
  expect(startBattle(f.save()).state.units.length).toBeGreaterThan(0);
});
