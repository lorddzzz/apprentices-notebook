import { readFileSync } from 'node:fs';
import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import { crestFor, DISTRICT_UI } from '../../../src/ui/districts';

/** UD skeleton (Pack 0), owned by this district's pack from here on: theme and crest registration. */
const ID = 'inkedPage' as const;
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

  test('UD-15: the fight theme is the page scene and the blank-page crest; floor tiles stay unset (UA-26)', () => {
    const theme = DISTRICT_UI[ID]?.fightTheme;
    expect(theme?.id).toBe(ID);
    expect(theme?.scene).toBe('scenes/inkedPage/fight');
    expect(theme?.tiles).toBeUndefined();
    expect(theme?.crest).toBeDefined();
  });

  test('UD-15: the crest is a 96 box blank page, vector only, never the Seam crest', () => {
    const Crest = DISTRICT_UI[ID]?.fightTheme?.crest;
    if (!Crest) throw new Error('no crest');
    const { body } = render(Crest, { props: { size: 24 } });
    expect(body).toContain('viewBox="0 0 96 96"');
    expect(body).toContain('data-crest-art="inkedPage"');
    expect(body).not.toContain('data-crest-art="seam"');
    expect(body).not.toContain('<image');
  });
});
