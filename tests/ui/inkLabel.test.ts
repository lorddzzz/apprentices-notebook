import { describe, expect, test } from 'vitest';
import { inkLabel } from '../../src/ui/components/lattice/inkLabel';

describe('DR2-H1 the ink pot shows what you have; a pending cost is its own chip', () => {
  test('no selection: the count only, no chip', () => {
    expect(inkLabel(8, 8)).toMatchObject({ count: '8 / 8', chip: null, over: false });
  });
  test('a pending cost never changes the count', () => {
    const l = inkLabel(6, 8, 2);
    expect(l.count).toBe('6 / 8');
    expect(l.chip).toBe('−2');
    expect(l.over).toBe(false);
    expect(l.chipOver).toBe(false);
    expect(l.words).toBe('6 of 8 ink used, the selected rune costs 2');
  });
  test('a pending cost past the budget warns on the chip, the pot stays calm until it is over', () => {
    const l = inkLabel(7, 8, 2);
    expect(l.count).toBe('7 / 8');
    expect(l.chipOver).toBe(true);
    expect(l.over).toBe(false);
    expect(l.words).toContain('more than is left');
  });
  test('already over budget keeps the warning look, and the chip stays', () => {
    const l = inkLabel(9, 8, 1);
    expect(l).toMatchObject({ count: '9 / 8', chip: '−1', over: true, chipOver: true });
  });
  test('unlimited (the Lab): ∞, never over', () => {
    expect(inkLabel(40, null, 3)).toMatchObject({
      count: '40 / ∞',
      chip: '−3',
      over: false,
      chipOver: false,
      words: '40 ink used, unlimited, the selected rune costs 3',
    });
  });
  test('a zero or negative pending is no chip', () => {
    expect(inkLabel(3, 8, 0).chip).toBeNull();
    expect(inkLabel(3, 8, -1).chip).toBeNull();
  });
});
