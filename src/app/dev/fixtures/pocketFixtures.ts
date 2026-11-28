import { memberById } from '$engine';
import type { Fixture } from '../fixtures';
import { doorwaySave, fightSave, midProfile } from '../recipes';

/**
 * Pack E fixtures (FT-24..FT-27): the pocket notebook open over the Seam's first fight (one
 * action already played, so the Log tab has numbered lines) and over a quiet doorway's field
 * Study. Own file; registered in `fixtures.ts` with one spread. The sheet is opened by tapping the
 * header's notebook icon, like the player does.
 */

export type PocketFixtureId = 'pocket-sheet' | 'pocket-doorway';

export const POCKET_FIXTURES: Record<PocketFixtureId, Fixture> = {
  'pocket-sheet': {
    id: 'pocket-sheet',
    route: 'trip',
    save: () => fightSave('seam', midProfile()),
    setup: (game) => {
      game.ensureBattle();
      const session = game.battle;
      if (!session) throw new Error('The fight did not start');
      session.skip();
      const spell = memberById(session.state, 'draughtsman').spells[0];
      if (!spell) throw new Error('Pell has no spell to cast');
      void session.dispatch({
        type: 'cast',
        unit: 'draughtsman',
        spell: spell.key,
        aim: { kind: 'dir', dir: 'right' },
      });
      session.skip();
    },
    expect: 'end-turn',
    taps: ['pocket'],
    note: 'The Seam first fight after one cast, the pocket notebook open from the header: tabs Lattices, Log (numbered like the board markers), Codex; the fight stays visible behind, "Back to the fight" below.',
  },
  'pocket-doorway': {
    id: 'pocket-doorway',
    route: 'trip',
    save: doorwaySave,
    expect: 'field-header',
    taps: ['pocket-button'],
    note: 'A quiet doorway\'s field Study with the pocket notebook open from the header\'s notebook icon: pages read-only, Log "Nothing yet", the draft untouched.',
  },
};
