import { describe, expect, test } from 'vitest';
import type { Numbers, RoomVerdict } from '../../studio/compare';
import type { Night, Round } from '../../studio/night';
import { asHtml, asText, boardHtml, reportOf } from '../../studio/report';

const numbers = (over: Partial<Numbers> = {}): Numbers =>
  ({
    who: 'greedy',
    won: 0.8,
    rounds: 3,
    hurt: 0.2,
    rivals: 2,
    chains: 1,
    ...over,
  }) as Numbers;
const verdict = (over: Partial<RoomVerdict> = {}): RoomVerdict =>
  ({
    key: 'seam/1/3',
    name: 'The <steam> door',
    how: 'added',
    loadout: 'starter',
    layout: 'P . .\n. o e',
    now: [numbers()],
    old: [numbers({ won: 0.7 })],
    found: [],
    better: [],
    about: [],
    twin: null,
    sure: 1,
    ...over,
  }) as unknown as RoomVerdict;
const round = (over: Partial<Round> = {}): Round => ({
  n: 1,
  commit: 'abc',
  sentBack: [],
  tell: [],
  checks: [{ name: 'types', ok: true, seconds: 3 }],
  played: true,
  verdicts: [verdict()],
  minutes: 4,
  ...over,
});
const night = (over: Partial<Night> = {}): Night => ({
  id: 'x',
  idea: 'More rooms',
  base: 'abc',
  branch: 'studio/x',
  step: 'done',
  rounds: [round()],
  maxRounds: 3,
  started: '2026-12-30T22:00:00Z',
  deadline: '2026-12-31T04:00:00Z',
  checks: [],
  outcome: 'ready',
  best: 1,
  why: '',
  agentMinutes: 7,
  wanted: [],
  ...over,
});
const decision = { question: 'Keep it?', pick: 'yes', other: 'no', why: 'It is small.' };

describe('the morning report', () => {
  test('never shows more than three decisions', () => {
    const p = reportOf(night(), { built: 'A room.', decisions: Array(5).fill(decision) });
    expect(p.decisions).toHaveLength(3);
  });

  test('a failed night asks nothing and says why', () => {
    const failed = night({ outcome: 'failed', best: null, why: 'The types check failed:\nlog' });
    const p = reportOf(failed, { built: 'A great room.', decisions: [decision] });
    expect(p.built).toBe('The types check failed.');
    expect(p.decisions).toEqual([]);
    expect(asText(p)).not.toContain('A great room');
  });

  test('shows the best round, not the last one', () => {
    const worse = round({ n: 2, commit: 'def', verdicts: [verdict({ name: 'Worse' })] });
    const p = reportOf(night({ rounds: [round(), worse], best: 1 }), {});
    expect(p.rooms.map((x) => x.name)).toEqual(['The <steam> door']);
  });

  test('every complaint is said in words', () => {
    const found = [{ what: 'oneAnswer', evidence: [] }] as unknown as RoomVerdict['found'];
    const p = reportOf(night({ rounds: [round({ verdicts: [verdict({ found })] })] }), {});
    expect(p.rooms[0]?.line).toContain('won by repeating one action');
  });

  test('names from the game are escaped on the page', () => {
    const html = asHtml(reportOf(night(), {}));
    expect(html).not.toContain('<steam>');
    expect(html).toContain('steam');
  });
});

describe('rooms nobody touched', () => {
  const quiet = (name: string, over: Partial<RoomVerdict> = {}): RoomVerdict =>
    verdict({ key: `foundry/${name}/1`, name, how: 'rules', ...over });
  const calmer = [
    { what: 'unfair', evidence: [{ who: 'greedy', metric: 'unwarned', before: 0.2, after: 5.5 }] },
  ] as unknown as RoomVerdict['better'];

  test('they are summed up, the old game first', () => {
    const verdicts = [quiet('A', { better: calmer }), quiet('B'), quiet('C')];
    const { rooms, rest } = reportOf(night({ rounds: [round({ verdicts })] }), {});
    expect(rooms).toEqual([]);
    expect(rest[0]).toContain('Fixed in 1 untouched room');
    expect(rest[0]).toContain('5.5 to 0.2');
    expect(rest[1]).toBe('2 other rooms nobody touched play as before.');
  });

  test('fights left open are counted, and only restarts name a place', () => {
    const say = (restart: string[]) =>
      reportOf(
        night({
          rounds: [round({ carry: { fights: 9, same: 9 - restart.length, restart, lost: [] } })],
        }),
        {},
      ).rest.at(-1);
    expect(say([])).toBe('All 9 fights saved in the old game open as they were.');
    expect(say(['The Seam/1 seed 3'])).toContain('1 of 9 fights saved in the old game start');
  });
});

test('a board shows foes by letter, and the ground without its code', () => {
  const html = boardHtml('P{span} . {pencil} A\newv o r _');
  expect(html.match(/class="foe">(.)/g)).toEqual(['A', 'e', 'r'].map((c) => `class="foe">${c}`));
  expect(html).toContain('<i class="piece"></i>');
  expect(html).not.toContain('{');
});
