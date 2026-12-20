import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import { newProfile } from '$engine';
import { profileShelf } from '../../src/app/study';
import RuneShelf from '../../src/ui/components/lattice/RuneShelf.svelte';

/** UF-3 rune tiles (token on paper, stamped count) and UF-6d spell cards in the spell list. */

const DIR = join(__dirname, '../../src/ui/components/lattice');
const source = (file: string) => readFileSync(join(DIR, file), 'utf8');
const css = (file: string) => source(file).slice(source(file).indexOf('<style>'));

describe('UF-3 rune tiles', () => {
  const html = render(RuneShelf, {
    props: {
      slots: profileShelf(newProfile(), 'draughtsman'),
      tool: { kind: 'none' },
      onselect: () => {},
      drawer: true,
      up: true,
    },
  }).body;

  test('the count stays inside its tile, after the token, as a stamp', () => {
    const tiles =
      html.match(/<button[^>]*class="slot[^"]*"[^>]*data-rune="[a-z]+"[\s\S]*?<\/button>/g) ?? [];
    expect(tiles.length).toBeGreaterThan(3);
    for (const tile of tiles) {
      expect(tile).toMatch(/<svg[\s\S]*<span class="count/);
      expect(tile.match(/class="count/g)?.length).toBe(1);
    }
  });

  test('the stamp is out of the flow, so it takes no height; the tile is square with the token centred', () => {
    const style = css('RuneShelf.svelte');
    expect(style).toMatch(/\.dw \.slot \.count \{[^}]*position: absolute;[^}]*top: -\d+px;/);
    expect(style).toMatch(/\.dw \.shelf:not\(\.rest\) \.slot \{[^}]*aspect-ratio: 1;/);
    expect(style).toMatch(/\.dw \.slot \{[^}]*position: relative;[^}]*padding: 0;/);
  });

  test('the ART-2 tile plate paints the slot, and the card plate no longer does', () => {
    const style = css('RuneShelf.svelte');
    expect(style).toMatch(/\.dw\.tiled \.slot \{[^}]*var\(--plate-tile\)/);
    expect(source('RuneShelf.svelte')).toContain("artUrl('ui-plates/home/rune-tile')");
    expect(style).not.toMatch(/\.dw\.carded \.slot/);
  });
});
