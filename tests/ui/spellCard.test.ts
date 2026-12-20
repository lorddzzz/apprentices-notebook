import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import { compileLattice, newProfile, parseLattice, setMemberLattice, startTrip } from '$engine';
import { IDLE } from '../../src/app/battleInput';
import { spellChipModel } from '../../src/app/spellChip';
import SpellSheet from '../../src/ui/components/battle/SpellSheet.svelte';
import SpellCard from '../../src/ui/components/common/SpellCard.svelte';
import TripStrip from '../../src/ui/components/trip/TripStrip.svelte';

/** UF-6b/6c: the shared spell card, in the Crossroads strip and the battle picker. */
const spellOf = (ascii: string) => {
  const spell = compileLattice(parseLattice(ascii)).spells[0];
  if (!spell) throw new Error('no spell');
  return spell;
};

describe('SpellCard', () => {
  test('shows sigil, effect line and charges; detail adds the chain', () => {
    const spell = spellOf('Bolt> Strike');
    const plain = render(SpellCard, { props: { spell, charges: { left: 2, max: 5 } } }).body;
    expect(plain).toContain('2 dmg →');
    expect(plain).toContain('data-pip="damage"');
    expect(plain).toContain('aria-label="2 of 5"');
    expect(plain).not.toContain('spell-chain');
    const detailed = render(SpellCard, { props: { spell, detail: true, size: 'row' } }).body;
    expect(detailed).toContain('Bolt → Strike');
  });
});

describe('TripStrip spells (UF-6c)', () => {
  test("Pell's two Bolt spells read differently, with portrait badges not letters", () => {
    const profile = setMemberLattice(
      newProfile(),
      'draughtsman',
      parseLattice('Bolt> Shove . .\n. . . .\nBolt> Strike . .'),
    );
    const trip = startTrip(profile, 7, 'seam');
    const { body } = render(TripStrip, { props: { trip, profile, large: true } });
    expect(body).toContain('push 1 →');
    expect(body).toContain('2 dmg →');
    expect(body).toContain('data-hue=');
  });
});

describe('SpellSheet (UF-6c)', () => {
  test('rows carry the effect line and the chain', () => {
    const shove = spellOf('Bolt> Shove');
    const strike = spellOf('Boltv\nStrike');
    const spells = [
      { spell: shove, charges: 3, usable: true },
      { spell: strike, charges: 0, usable: false },
    ];
    const chip = spellChipModel(spells, IDLE);
    const { body } = render(SpellSheet, {
      props: { open: true, who: 'Pell', spells, chip, onchoose: () => {}, onclose: () => {} },
    });
    expect(body).toContain('push 1 →');
    expect(body).toContain('2 dmg ↓');
    expect(body).toContain('Bolt → Shove');
    expect(body).toContain('No charges left');
  });
});
