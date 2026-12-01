import { newSave } from '$engine';
import type { Fixture } from '../fixtures';
import { RECIPE_SEED } from '../recipes';
import { idleFight, pellRightCast, seamFightSave } from './fightFixtures';

/**
 * FT-17–19 fixtures: chains frozen part-way through playback, from a Lab demo or a real trip
 * cast. `step` is the one-based visible ordinal. A fresh Lab save sees these results as firsts.
 */

export type PlaybackFixtureId =
  | 'fight-chain'
  | 'fight-burst-beat'
  | 'fight-first-beat'
  | 'fight-busy'
  | 'fight-log-sheet';

const lab = (scenario: string, step: number) => ({ scenario, demo: '1', step: String(step) });

const frozenCast: NonNullable<Fixture['setup']> = (game, { step }) => {
  const session = idleFight(game);
  const ordinal = step ?? 3;
  void session.dispatch(pellRightCast(session.state));
  session.playback.freezeAt(ordinal);
  if (session.readout?.n !== ordinal) {
    session.skip();
    throw new Error(`Pell's cast has no playback step ${ordinal}`);
  }
};

export const PLAYBACK_FIXTURES: Record<PlaybackFixtureId, Fixture> = {
  'fight-chain': {
    id: 'fight-chain',
    route: 'lab',
    params: lab('oil-then-spark', 3),
    save: () => newSave(RECIPE_SEED),
    expect: 'readout',
    note: 'Oil then Spark, frozen at shown step 3: markers 1 to 3 on the board, "Step 3 of 7" in the readout.',
  },
  'fight-burst-beat': {
    id: 'fight-burst-beat',
    route: 'lab',
    params: lab('peal', 3),
    save: () => newSave(RECIPE_SEED),
    expect: 'beat-card',
    note: 'A burst (conduct) held mid-chain: board dimmed 30%, the name card, markers 1 to 3 over the dim.',
  },
  'fight-first-beat': {
    id: 'fight-first-beat',
    route: 'lab',
    params: lab('oil-then-spark', 6),
    save: () => newSave(RECIPE_SEED),
    expect: 'beat-card',
    note: 'Oil then Spark frozen at shown step 6: the beat card for the Fire result; it is gold only when the save has not named it yet.',
  },
  'fight-busy': {
    id: 'fight-busy',
    route: 'trip',
    save: seamFightSave,
    setup: frozenCast,
    expect: 'readout',
    note: 'The Seam first fight during Pell’s cast, frozen at step 3 by default. The fight controls are inert, with the readout and Skip available.',
  },
  'fight-log-sheet': {
    id: 'fight-log-sheet',
    route: 'trip',
    save: seamFightSave,
    setup: idleFight,
    expect: 'end-turn',
    taps: ['log', 'log-sheet'],
    // The Field notes button is disabled once the cast starts.
    afterTaps: { setup: frozenCast, expect: 'readout' },
    note: 'Field notes open over Pell’s frozen cast. The log contains the same event as the readout and board marker.',
  },
};
