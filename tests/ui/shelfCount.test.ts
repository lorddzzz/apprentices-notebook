import { describe, expect, test } from 'vitest';
import { costLabel } from '../../src/ui/components/lattice/shelfCount';

describe('DR1-8 one count per tile', () => {
  test('a plain cost is one number', () => {
    expect(costLabel({ cost: 2 })).toEqual({ text: '2', trained: false, words: '2 ink' });
  });
  test('a trained discount shows one number and keeps the untrained price in words', () => {
    expect(costLabel({ cost: 1, base: 2 })).toEqual({
      text: '1',
      trained: true,
      words: '1 ink, trained, 2 untrained',
    });
    expect(costLabel({ cost: 2, base: 2 }).trained).toBe(false);
  });
});
