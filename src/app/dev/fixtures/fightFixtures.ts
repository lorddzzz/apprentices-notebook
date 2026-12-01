import { aimPreview, type BattleState, memberById, parseLattice, step } from '$engine';
import type { CastAction } from '$engine/cast';
import type { GameStore } from '../../game.svelte';
import type { Fixture } from '../fixtures';
import { fightSave, midProfile } from '../recipes';

export type FightExtraFixtureId =
  | 'fight-lampwater-trio'
  | 'fight-multispell'
  | 'fight-aim'
  | 'fight-confirm'
  | 'fight-spell-sheet';

/** Pell's page with two separate spells: Bolt, Shove on the middle row and Bolt, Strike below it. */
const TWO_SPELLS = [
  '.     .   .     . .',
  'Bolt> Shove . . .',
  '.     .   .     . .',
  'Bolt> Strike . . .',
  'x     .   .     . x',
].join('\n');

function multispellSave() {
  const p = midProfile();
  return fightSave('canals', {
    ...p,
    lattices: { ...p.lattices, draughtsman: [...parseLattice(TWO_SPELLS).runes] },
  });
}

export const seamFightSave = () => fightSave('seam', midProfile());

/** Start the live fight and skip the room's intro so its input is ready. */
export function idleFight(game: GameStore) {
  game.ensureBattle();
  const session = game.battle;
  if (!session) throw new Error('The fight did not start');
  session.skip();
  return session;
}

export function pellRightCast(state: BattleState) {
  const spell = memberById(state, 'draughtsman').spells[0];
  if (!spell) throw new Error('Pell has no spell to cast');
  return {
    type: 'cast',
    unit: 'draughtsman',
    spell: spell.key,
    aim: { kind: 'dir', dir: 'right' },
  } satisfies CastAction;
}

function aimPell(game: GameStore) {
  const session = idleFight(game);
  const { unit, spell } = pellRightCast(session.state);
  session.selectMember(unit);
  session.chooseSpell(spell);
  if (session.input.kind !== 'aim') throw new Error('Pell could not aim his spell');
  return session;
}

export const FIGHT_EXTRA_FIXTURES: Record<FightExtraFixtureId, Fixture> = {
  'fight-lampwater-trio': {
    id: 'fight-lampwater-trio',
    route: 'trip',
    save: () => fightSave('canals', midProfile()),
    expect: 'end-turn',
    note: 'Lampwater (the canals), first fight at its real 5×9 board with all three seated members (Pell, Joost and the first recruit): idle, the party to move.',
  },
  'fight-multispell': {
    id: 'fight-multispell',
    route: 'trip',
    save: multispellSave,
    expect: 'end-turn',
    note: 'Lampwater first fight, three members, Pell holding two spells (Bolt→Shove and Bolt→Strike): the spell picker with more than one entry. Idle, the party to move.',
  },
  'fight-aim': {
    id: 'fight-aim',
    route: 'trip',
    save: seamFightSave,
    setup: aimPell,
    expect: 'cancel',
    note: 'Pell’s Bolt is selected and its legal targets are highlighted. The footer asks to pick a target.',
  },
  'fight-confirm': {
    id: 'fight-confirm',
    route: 'trip',
    save: seamFightSave,
    setup: (game) => {
      const session = aimPell(game);
      const { unit, spell, aim } = pellRightCast(session.state);
      const { targets } = aimPreview(session.state, unit, spell, aim);
      session.tapCell(targets[0] ?? step(memberById(session.state, unit).pos, aim.dir));
      if (session.input.kind !== 'confirm') throw new Error('Pell could not select the target');
    },
    expect: 'confirm',
    note: 'Pell has picked the target to his right. The preview and Confirm button are visible.',
  },
  'fight-spell-sheet': {
    id: 'fight-spell-sheet',
    route: 'trip',
    save: multispellSave,
    setup: (game) => idleFight(game).selectMember('draughtsman'),
    expect: 'spell-chip',
    taps: ['spell-chip', 'spell-sheet'],
    note: 'Pell’s spell sheet is open in Lampwater with both spells ready to choose.',
  },
};
