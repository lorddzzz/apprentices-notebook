import { describe, expect, test } from 'vitest';
import { type InventionDef, RUNES } from '$data';
import { compileLattice, libraryOf, parseLattice } from '$engine';
import { spellSummary } from '../../src/app/spellSummary';

const spellOf = (ascii: string, lib = libraryOf([])) => {
  const spell = compileLattice(parseLattice(ascii), {}, lib).spells[0];
  if (!spell) throw new Error('no spell');
  return spell;
};
const sum = (ascii: string, defs: InventionDef[] = []) => {
  const lib = libraryOf(defs);
  return spellSummary(spellOf(ascii, lib), lib);
};
const inv = (
  id: string,
  method: InventionDef['method'],
  parts: InventionDef['parts'],
): InventionDef => ({ id: `inv:${id}`, name: id, method, parts, solvent: null });

describe('spellSummary', () => {
  test('spellSummary distinguishes direction', () => {
    const right = sum('Bolt> Strike');
    const down = sum('Boltv\nStrike');
    expect(right.source).toBe('bolt');
    expect(right.dir).toBe('right');
    expect(down.dir).toBe('down');
    expect(right.line).toBe('2 dmg →');
    expect(down.line).toBe('2 dmg ↓');
    expect(right.pips).toEqual(down.pips);
  });

  test('sums branches', () => {
    const s = sum('. Strike .\nBolt> Fork .\n. Strike .');
    expect(s.pips).toEqual([{ kind: 'damage', n: 4 }]);
    expect(s.line).toBe('4 dmg →');
  });

  test('caps at three pips', () => {
    const s = sum('Bolt> Strike Shove Guard Ink');
    expect(s.pips.map((p) => p.kind)).toEqual(['damage', 'push', 'state']);
    expect(s.line).toBe('2 dmg · push 1 · ink · +1 more →');
  });

  test('orders damage, push, states, shield, other', () => {
    const s = sum('Bolt> Hold Guard Ink Shove Strike');
    expect(s.pips.map((p) => p.kind)).toEqual(['damage', 'push', 'state']);
    expect(s.line).toBe('2 dmg · push 1 · ink · +2 more →');
  });

  test('invention reads its method', () => {
    const conduct = inv('zap', 'conduct', ['strike']);
    const repeat = inv('again', 'repeat', ['strike']);
    const bind = inv('pin', 'bind', ['ink', 'strike']);
    const lift = inv('carry', 'lift', ['shove']);
    expect(sum('Bolt> inv:zap', [conduct]).line).toBe('2 dmg →');
    expect(sum('Bolt> inv:again', [repeat]).pips).toEqual([{ kind: 'damage', n: 4 }]);
    expect(sum('Bolt> inv:pin', [bind]).line).toBe('bind →');
    expect(sum('Bolt> inv:carry', [lift]).line).toBe('lift →');
  });

  test('compound reads its static mix', () => {
    const s = sum('Bolt> Ink Oil');
    expect(s.pips).toEqual([{ kind: 'state' }]);
    expect(s.line).toBe('stain →');
  });

  test('spark reads the burst it would make, or its own hit', () => {
    expect(sum('Bolt> Oil Spark').line).toBe('2 dmg →');
    expect(sum('Bolt> Spark').line).toBe('1 dmg →');
  });

  test('triggers and seals show the base effect of what they gate', () => {
    expect(sum('Bolt> Tally Strike').line).toBe('2 dmg →');
    expect(sum('Bolt> Jar Strike').line).toBe('2 dmg →');
  });

  test('a spell with no effect says so', () => {
    const s = sum('Bolt> Seep');
    expect(s.pips).toEqual([]);
    expect(s.line).toBe('no effect →');
  });

  test('every action and kind rune reads statically', () => {
    for (const r of Object.values(RUNES)) {
      if (r.role !== 'action' && r.role !== 'kind') continue;
      const s = sum(`Bolt> ${r.name}`);
      expect(s.pips.length, r.id).toBeGreaterThan(0);
    }
  });
});
