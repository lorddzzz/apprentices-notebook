import { expect, test } from 'vitest';
import { applyAction } from '$engine';
import { cloneData } from '../../studio/fastClone';
import { alike } from '../../studio/fit';
import { confirm, judge, type RoomWatch } from '../../studio/judge';
import { SETS } from '../../studio/plantIndex';
import { openRoom, roomFrom, roomKey } from '../../studio/room';
import { type FightRecord, watchFight, watchRoom } from '../../studio/watch';

const ref = roomFrom('seam/1/1');

test('a player plays the same fight twice, and its actions replay it', () => {
  const a = watchFight(openRoom(ref, 3), 3, 'greedy');
  expect(watchFight(openRoom(ref, 3), 3, 'greedy')).toEqual(a);
  let s = openRoom(ref, 3);
  for (const x of a.actions) s = applyAction(s, x).state;
  expect(s.phase).toBe('won');
});

test('nothing in the game as it is hurts or moves someone without an event', () => {
  for (const key of ['seam/3/3', 'canals/2/1', 'foundry/2/1', 'bridges/1/1'])
    expect(watchFight(openRoom(roomFrom(key), 1), 1, 'greedy').unexplained).toBe(0);
});

test('every planted problem opens in its rooms and leaves no trace', () => {
  const look = (key: string) => JSON.stringify(openRoom(roomFrom(key), 1));
  for (const set of Object.values(SETS))
    for (const p of set.plants)
      for (const key of (p.rooms ?? set.rooms).slice(0, 1)) {
        const was = look(key);
        const undo = p.apply(roomFrom(key));
        expect(() => look(key), p.id).not.toThrow();
        undo();
        expect(look(key), p.id).toBe(was);
      }
});

test('the fast copy is a real copy', () => {
  const s = openRoom(ref, 1);
  const c = cloneData(s);
  expect(c).toEqual(s);
  expect(c.units[0]).not.toBe(s.units[0]);
});

const room = (from: number, change: Partial<FightRecord>): RoomWatch => {
  const seeds = Array.from({ length: 12 }, (_, i) => from + i);
  const fights = watchRoom(ref, 'starter', 'novice', seeds.slice(0, 1)).fights;
  return {
    key: roomKey(ref),
    sessions: (['novice', 'greedy', 'careful', 'tinkerer'] as const).map((who) => ({
      ref,
      loadout: 'starter',
      who,
      fights: seeds.map((seed) => ({ ...(fights[0] as FightRecord), seed, ...change })),
    })),
  };
};

test('a complaint needs to show on both sets of fights', () => {
  const first = { before: room(1, {}), after: room(1, { rounds: 9, work: 12 }) };
  const same = { before: room(50, {}), after: room(50, {}) };
  const again = { before: room(50, {}), after: room(50, { rounds: 9, work: 12 }) };
  expect(judge(first.before, first.after).map((f) => f.what)).toEqual(['slog']);
  expect(confirm(first, same)).toEqual([]);
  expect(confirm(first, again).map((f) => f.what)).toEqual(['slog']);
});

test('more to do in a shorter fight is no slog, more to do for nothing is', () => {
  const says = (was: Partial<FightRecord>, now: Partial<FightRecord>) =>
    judge(room(1, was), room(1, now)).map((f) => f.what);
  expect(says({ rounds: 9, work: 5 }, { rounds: 9, work: 8 })).toEqual(['slog']);
  expect(says({ rounds: 9, work: 5 }, { rounds: 7, work: 8 })).not.toContain('slog');
  expect(says({ rounds: 9, work: 5, won: false }, { rounds: 9, work: 8 })).not.toContain('slog');
});

test('a turned or mirrored board is the same board', () => {
  const a = 'P . o\n. r .\n. . =\n. . .';
  expect(alike(a, '. . . P\n. . r .\n. = . o')).toBe(1);
  expect(alike(a, '. . . .\ni f . .\n. . P .')).toBeLessThan(0.3);
});
