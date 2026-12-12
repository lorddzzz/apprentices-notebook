import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import { newProfile, openAll, type Profile } from '$engine';
import { type MapNode, mapNodes, nodeTag } from '../../src/app/city';
import DistrictNode from '../../src/ui/components/map/DistrictNode.svelte';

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
