import { describe, expect, test } from 'vitest';
import { fightSubtitle } from '../../src/ui/components/battle/headerText';

/** DR2-G11: the subtitle that shares the title's row with a boss line stays short. */
describe('fightSubtitle', () => {
  test('on its own line it is the full "Round n · Room m/k"', () => {
    expect(fightSubtitle(1, 4, 5, false)).toBe('Round 1 · Room 4/5');
  });

  test('sharing the title row with a status line it is shortened, never longer than the full one', () => {
    const short = fightSubtitle(12, 4, 5, true);
    expect(short).toBe('R12 · Room 4/5');
    expect(short.length).toBeLessThan(fightSubtitle(12, 4, 5, false).length);
  });
});
