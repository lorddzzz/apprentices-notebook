import { describe, expect, it } from 'vitest';
import type { TripRecap } from '$engine';
import { homecomingLines } from '../../src/app/homecoming';

const recap = (discoveries: string[]): TripRecap => ({
  district: 'seam',
  outcome: 'returned',
  encounter: 1,
  place: 'The Seam',
  stats: {
    fights: 2,
    spells: [],
    biggestChain: null,
    discoveries,
    proofCasts: 0,
    elegance: [],
    heard: [],
  },
});

const proof = { kind: 'proof', title: 'Nearly proven', text: 'Spark → Oil: 3 of 5 casts.' };
const chain = { kind: 'chain', title: 'The biggest chain', text: 'Pell set off 4 reactions.' };

describe('homecomingLines', () => {
  it('writes every verified first in the gold bar, in order', () => {
    const l = homecomingLines(recap(['compound:stain', 'idiom:bonfire']), []);
    expect(l.firsts).toHaveLength(2);
    expect(l.firsts[0]).toMatch(/was seen for the first time/);
  });

  it('a repeated trip shows Nearly proven in the ledger and no gold', () => {
    const l = homecomingLines(recap([]), [proof, chain]);
    expect(l.firsts).toEqual([]);
    expect(l.ledgerNotes).toEqual([proof, chain]);
    expect(l.notes).toEqual([]);
  });

  it('the discovery highlight is not repeated as a plain note, and the reply is split off', () => {
    const l = homecomingLines(recap(['compound:stain']), [
      { kind: 'discovery', title: 'A first for the notebook', text: 'x' },
      { kind: 'answered', title: 'The margin answered', text: 'The owner wrote back.' },
      { kind: 'heard', title: 'A new page of the map', text: 'A rumour' },
    ]);
    expect(l.reply).toBe('The owner wrote back.');
    expect(l.notes.map((n) => n.kind)).toEqual(['heard']);
    expect(l.ledgerNotes).toEqual([]);
  });
});
