import { readFileSync } from 'node:fs';
import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import { DISTRICT_IDS } from '../../src/data/districts';
import HomecomingScene from '../../src/ui/components/home/HomecomingScene.svelte';
import { homecomingWash } from '../../src/ui/components/home/homecomingWash';

/** DR2-J2: every district that can end a trip gets a wash and a short motif from its own data. */
const THEME = readFileSync('src/ui/theme.css', 'utf8');

describe('homecomingWash', () => {
  test.each(DISTRICT_IDS)('%s: a motif line, a bounded wash, tokens that exist', (id) => {
    const w = homecomingWash(id);
    expect(w.motif.length).toBeGreaterThan(0);
    expect(w.motif.length).toBeLessThanOrEqual(60);
    expect(w.motif).toMatch(/^[A-Z]/);
    expect(w.motif).not.toMatch(/\.$/);
    expect(w.opacity).toBeGreaterThan(0);
    expect(w.opacity).toBeLessThanOrEqual(0.9);
    expect(w.background).toContain('var(--district-dark)');
    expect(w.background).toContain('var(--district-light)');
    expect(THEME).toContain(`[data-world][data-district="${id}"]`);
  });

  test('the motif is the district map line, not new text', () => {
    expect(homecomingWash('canals').motif).toBe('The black water climbs when lit');
    expect(homecomingWash('seam').motif).toBe('Where the notebook was found');
  });

  test('the scene renders the motif under the wash', () => {
    const body = render(HomecomingScene, { props: { district: 'foundry' } }).body;
    expect(body).toContain('data-testid="homecoming-motif"');
    expect(body).toContain('One bang, heard three tiles away');
    expect(body).toContain('data-district="foundry"');
  });
});
