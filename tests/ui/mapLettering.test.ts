import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import type { DistrictId } from '$data';
import { newProfile, openAll, type Profile } from '$engine';
import { type MapNode, mapNode, mapNodes, nodeTag } from '../../src/app/city';
import { mapEnteredProfile } from '../../src/app/dev/recipes';
import { frontierMarks } from '../../src/app/tripUx';
import DistrictNode from '../../src/ui/components/map/DistrictNode.svelte';
import SetOutSheet from '../../src/ui/components/map/SetOutSheet.svelte';

/** T15a-c: district names are ink lettering on the painted map, not a boxed card. */

const SRC = readFileSync(
  join(__dirname, '../../src/ui/components/map/DistrictNode.svelte'),
  'utf8',
);
const STYLES = SRC.slice(SRC.indexOf('<style>') + '<style>'.length).replace(
  /\/\*[\s\S]*?\*\//g,
  '',
);

/** The declarations of every rule whose selector list has exactly this selector. */
function declsFor(selector: string): string {
  const out: string[] = [];
  for (const m of STYLES.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = (m[1] ?? '').split(',').map((s) => s.trim());
    if (selectors.includes(selector)) out.push(m[2] ?? '');
  }
  return out.join('\n');
}

const everything: Profile = openAll(newProfile());
const nodes = mapNodes(everything);
const node = (id: string): MapNode => {
  const n = nodes.find((x) => x.id === id);
  if (!n) throw new Error(`no node ${id}`);
  return n;
};
const html = (n: MapNode, props: { selected?: boolean; inked?: boolean } = {}): string =>
  render(DistrictNode, { props: { node: n, onopen: () => {}, ...props } }).body;

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};
const token = (name: string): string => {
  const hex = new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`).exec(STYLES)?.[1];
  if (!hex) throw new Error(`no ${name} in DistrictNode`);
  return hex;
};

describe('district lettering (T15a)', () => {
  test('no box: the caption has no border, fill, radius or shadow box', () => {
    const caption = declsFor('.caption');
    expect(caption).not.toMatch(/(?:^|[\s;])(?:border|border-radius|background|box-shadow)\s*:/);
    expect(SRC).not.toMatch(/stain|\.png/);
  });

  test('a flat cream halo follows the glyphs (text shadow layers and a ring), no filter or wash', () => {
    const caption = declsFor('.caption');
    expect(caption).toMatch(/text-shadow/);
    expect(caption).toMatch(/-webkit-text-stroke:[^;]*var\(--halo\)/);
    expect(caption).not.toMatch(/filter|gradient/);
  });

  test('the tagline ink on its halo clears 4.5:1 (it is about 12.7:1)', () => {
    expect(contrast(token('--lettering'), token('--halo'))).toBeGreaterThanOrEqual(4.5);
    // The pale "heard of" names use the soft ink on the same halo.
    const soft = /--home-ink-soft:\s*(#[0-9a-fA-F]{6})/.exec(
      readFileSync(join(__dirname, '../../src/ui/theme.css'), 'utf8'),
    )?.[1] as string;
    expect(contrast(soft, token('--halo'))).toBeGreaterThanOrEqual(4.5);
  });

  test('type: EB Garamond semibold 34px selected name, 15px upright tagline', () => {
    expect(declsFor('.node')).toMatch(/font-family:\s*var\(--font-serif\)/);
    expect(declsFor('.selected .name')).toMatch(/font-size:\s*34px/);
    expect(declsFor('.name')).toMatch(/font-weight:\s*600/);
    const tag = declsFor('.tag');
    expect(tag).toMatch(/font-size:\s*15px/);
    expect(tag).not.toMatch(/italic/);
  });

  test('the pen stroke exists only under the selected name', () => {
    expect(declsFor('.selected .name::after')).toMatch(/clip-path/);
    expect(STYLES.match(/::after/g)).toHaveLength(1);
  });

  test('the selected district names itself large with its one tagline line', () => {
    const seam = node('seam');
    const out = html(seam, { selected: true });
    expect(out).toContain('data-selected="true"');
    expect(out).toContain(seam.name);
    expect(out).toContain(nodeTag(seam));
  });
});

/** The canals heard of (not open): the Seam open, nothing else. */
const heardProfile: Profile = {
  ...newProfile(),
  city: { ...newProfile().city, heard: ['seam', 'canals'], open: ['seam'] },
};
const sheet = (profile: Profile, district: DistrictId): string =>
  render(SetOutSheet, {
    props: { open: true, district, profile, onclose: () => {}, onsetout: () => {} },
  }).body;

describe('the quote and the lock leave the map (T15b)', () => {
  const canals = mapNode(heardProfile, 'canals') as MapNode;

  test('a heard-of district is a small pale name on the map: no quote, no barred line, no lock', () => {
    expect(canals.state).toBe('heard');
    expect(canals.tryLock).toBe(true);
    const out = html(canals);
    expect(out).toContain(canals.name);
    expect(out).toContain('data-testid="heard-canals"');
    expect(out).not.toContain(canals.line);
    expect(out).not.toContain(canals.barred);
    expect(out).not.toContain('try-lock');
    // Even selected, the map keeps to the name and one line.
    const picked = html(canals, { selected: true });
    expect(picked).toContain(nodeTag(canals));
    expect(picked).not.toContain(canals.line);
    expect(picked).not.toContain('try-lock');
  });

  test('the Set out sheet of a heard-of district holds the quote, how it is barred and the lock', () => {
    const out = sheet(heardProfile, 'canals');
    expect(out).toContain('data-testid="heard-sheet"');
    expect(out).toContain(canals.line);
    expect(out).toContain(canals.barred);
    expect(out).toContain('data-testid="try-lock-canals"');
    expect(out).toContain('#/threshold');
    // Nothing to set out for yet: no party, no Set out button.
    expect(out).not.toContain('data-testid="set-out"');
    expect(out).not.toContain('data-testid="carry"');
  });

  test('an open district keeps the party and Set out, with no quote or lock', () => {
    const out = sheet(heardProfile, 'seam');
    expect(out).toContain('data-testid="set-out"');
    expect(out).not.toContain('heard-sheet');
    expect(out).not.toContain('try-lock');
  });
});

describe('entered, heard-of and unseen districts (T15c)', () => {
  const entered = mapNodes(mapEnteredProfile());
  const byState = (state: string) => entered.filter((n) => n.state === state);

  test('entered districts keep a small lettered name and nothing else', () => {
    const open = byState('open');
    expect(open.length).toBeGreaterThanOrEqual(4);
    for (const n of open) {
      const out = html(n);
      expect(out, n.id).toContain(n.name);
      expect(out, n.id).toContain('data-selected="false"');
      expect(out, n.id).not.toContain('class="tag');
      expect(out, n.id).not.toContain(nodeTag(n));
    }
    expect(declsFor('.name')).toMatch(/font-size:\s*15px/);
  });

  test('a heard-of district is the same small name in paler, slanted ink', () => {
    const heard = byState('heard');
    expect(heard.map((n) => n.id)).toEqual(['bridges']);
    expect(declsFor('.heard .name')).toMatch(/color:\s*var\(--ink-soft\)/);
    expect(declsFor('.heard .name')).toMatch(/font-style:\s*italic/);
  });

  test('undiscovered districts carry no name: the frontier marks are positions only', () => {
    const marks = frontierMarks(mapEnteredProfile());
    for (const m of marks) {
      expect(Object.keys(m).sort(), m.id).toEqual(['id', 'x', 'y']);
      expect(
        entered.some((n) => n.id === m.id && n.state !== 'open'),
        m.id,
      ).toBe(false);
    }
    // Districts nobody has heard of are not nodes at all, so no lettering can name them.
    const named = new Set(entered.map((n) => n.id));
    expect(named.has('cartographers')).toBe(false);
  });
});
