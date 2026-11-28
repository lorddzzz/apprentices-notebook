import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { crestFor, DISTRICT_UI } from '../../../src/ui/districts';

/** UD skeleton (Pack 0), owned by this district's pack from here on: theme and crest registration. */
const ID = 'cartographers' as const;
const CSS = readFileSync('src/ui/theme.css', 'utf8');
const BLOCK =
  new RegExp(`\\[data-world\\]\\[data-district="${ID}"\\]\\s*\\{([^}]*)\\}`).exec(CSS)?.[1] ?? '';

describe(`${ID}: theme`, () => {
  test('C1: the district block sets the three light tokens and never an overlay token', () => {
    for (const n of ['--district-dark', '--district-mid', '--district-light'])
      expect(BLOCK, n).toMatch(new RegExp(`${n}:\\s*#[0-9a-fA-F]{6}`));
    expect(BLOCK).not.toContain('--overlay-');
  });

  test('crestFor answers a snippet (own crest, a fallback, or the disc)', () => {
    expect(typeof crestFor(ID)).toBe('function');
  });

  test('the registry has an entry for the district', () => {
    expect(DISTRICT_UI[ID]).toBeDefined();
  });
});

describe(`${ID}: fight theme`, () => {
  test('the registry carries the fight theme and its vector crest, with no art ids yet', () => {
    const theme = DISTRICT_UI[ID]?.fightTheme;
    expect(theme?.id).toBe(ID);
    expect(theme?.scene).toBeUndefined();
    expect(theme?.tiles).toBeUndefined();
    expect(theme?.crest).toBeDefined();
  });
});
