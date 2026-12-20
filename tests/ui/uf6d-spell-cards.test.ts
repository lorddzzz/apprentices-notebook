import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import { compileLattice, parseLattice } from '$engine';
import SpellList from '../../src/ui/components/lattice/SpellList.svelte';

/** UF-6d spell cards in the spell list and the chain bar. */

const DIR = join(__dirname, '../../src/ui/components/lattice');
const source = (file: string) => readFileSync(join(DIR, file), 'utf8');

describe('UF-6d spell cards', () => {
  const compiled = compileLattice(parseLattice('Bolt>  Strike\n.      .\nTouch> Guard'));

  test('the spell list shows a card per spell: effect line, chain and charges', () => {
    const body = render(SpellList, {
      props: { spells: compiled.spells, focus: null, onfocus: () => {} },
    }).body;
    expect(body.match(/data-testid="spell-card"/g)?.length).toBe(compiled.spells.length);
    expect(body).toContain('data-testid="spell-line"');
    expect(body).toContain('data-testid="spell-chain"');
    expect(body).toContain('data-testid="spell-pips"');
  });

  test('the chain bar mounts the card at the right-hand end', () => {
    const src = source('FlowStrip.svelte');
    expect(src).toMatch(/<SpellCard \{spell\} \{inventions\}/);
    expect(src).not.toContain('Pips');
  });
});
