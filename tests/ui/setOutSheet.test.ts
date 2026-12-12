import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import type { DistrictId } from '$data';
import { newProfile, type Profile } from '$engine';
import { mapNode } from '../../src/app/city';
import { mapEnteredProfile } from '../../src/app/dev/recipes';
import SetOutSheet from '../../src/ui/components/map/SetOutSheet.svelte';

/** B1 (P4b): the Set out sheet is a page of the notebook kit. */

const sheet = (profile: Profile, district: DistrictId): string =>
  render(SetOutSheet, {
    props: { open: true, district, profile, onclose: () => {}, onsetout: () => {} },
  }).body;

const heardProfile: Profile = {
  ...newProfile(),
  city: { ...newProfile().city, heard: ['seam', 'canals'], open: ['seam'] },
};

describe('the Set out sheet on the page kit', () => {
  const open = sheet(mapEnteredProfile(), 'seam');

  test('the party is on the textured leaf under a kit heading, with portrait chips', () => {
    expect(open).toContain('class="leaf');
    expect(open).toContain('class="heading');
    expect(open).toMatch(/class="crop[^"]*"/);
    expect(open).toContain('<img');
    expect(open).toContain('data-testid="carry"');
    expect(open).toContain('data-testid="set-out"');
  });

  test('no letter badges are left in the party rows', () => {
    expect(open).not.toMatch(/class="token/);
  });

  test('a heard-of district keeps its quote, barred line and lock on the leaf, and no Set out', () => {
    const canals = mapNode(heardProfile, 'canals');
    const out = sheet(heardProfile, 'canals');
    expect(out).toContain('class="leaf');
    expect(out).toContain(canals?.line ?? 'missing');
    expect(out).toContain('data-testid="district-barred"');
    expect(out).toContain('data-testid="try-lock-canals"');
    expect(out).not.toContain('data-testid="set-out"');
    expect(out).toContain('data-testid="not-yet"');
  });
});
