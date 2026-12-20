import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import { compileLattice, newProfile, parseLattice } from '$engine';
import { profileShelf } from '../../src/app/study';
import LatticeEditor from '../../src/ui/components/lattice/LatticeEditor.svelte';

/** UF-6e: the editor's spell "reading" button is a SpellCard, and the sheet reads inventions. */

const UI = join(__dirname, '../../src/ui');
const src = (file: string) => readFileSync(join(UI, file), 'utf8');

describe('UF-6e the spell reading button', () => {
  const lattice = parseLattice('Bolt> Ink Spark');
  const compiled = compileLattice(lattice);

  test('the Lab page reads its focused spell through a SpellCard, and the sheet gets inventions', () => {
    const { body } = render(LatticeEditor, {
      props: {
        sessionKey: 'uf6e',
        member: 'draughtsman',
        members: ['draughtsman'],
        onmember: () => {},
        lattice,
        compiled,
        capacity: 8,
        slots: profileShelf(newProfile(), 'draughtsman'),
        tool: { kind: 'none' },
        ontool: () => {},
        onsocket: () => {},
      },
    });
    expect(body).toMatch(/data-testid="reading"[\s\S]*data-testid="spell-card"/);
    expect(body).toContain('data-testid="spell-line"');
    expect(src('components/lattice/LatticeEditor.svelte')).toMatch(
      /<SpellList[\s\S]*?\{inventions\}[\s\S]*?\/>/,
    );
  });
});
