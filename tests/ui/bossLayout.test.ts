import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import type { DistrictId } from '$data';
import { tripParty } from '$engine';
import { BattleSession } from '../../src/app/battle.svelte';
import { FIXTURES, type FixtureId } from '../../src/app/dev/fixtures';
import { BOSS_FIXTURES } from '../../src/app/dev/fixtures/bossFixtures';
import { endSummaryFor } from '../../src/app/endSummary';
import { endBattle, resolveScreen, startBattle } from '../../src/app/flow';
import { viewOf } from '../../src/app/view';
import BattleBoard from '../../src/ui/components/board/BattleBoard.svelte';
import { fightArtIds, isLargeFoe } from '../../src/ui/components/board/fightArt';
import {
  BOSS_HEADROOM,
  FEET,
  FIGURE_SCALE,
  LARGE_RISE,
} from '../../src/ui/components/board/figure';
import { boardLayout, boardViewBox, CELL, GUTTER } from '../../src/ui/components/board/geometry';

const { default: BattleView } = await import('../../src/ui/components/battle/BattleView.svelte');

/** Pack D (FT-21..FT-23): the boss and rival header, the large figure's cell, the end overlay. */

const noop = () => {};
const top = createRawSnippet(() => ({ render: () => '<div></div>' }));

/** The session a fixture's save opens on (the live battle Combat builds), idle, no intro. */
function sessionOf(id: FixtureId): {
  session: BattleSession;
  district: DistrictId;
  arena: boolean;
} {
  const save = FIXTURES[id].save();
  const trip = save.trip;
  if (!trip) throw new Error(`${id} has no trip`);
  const session = new BattleSession(startBattle(save), 'trip', {
    witnessed: save.profile.witnessed,
  });
  return { session, district: trip.district, arena: trip.encounter >= 3 };
}

function viewHtml(id: FixtureId, ended?: 'won' | 'lost', summary = false): string {
  const { session, district, arena } = sessionOf(id);
  if (ended) session.forceEnd(ended);
  const trip = FIXTURES[id].save().trip;
  return render(BattleView, {
    props: {
      session,
      top,
      slots: tripParty(FIXTURES[id].save().profile),
      district,
      arena,
      inspection: { witnessed: new Set<string>() },
      summary: summary
        ? endSummaryFor({ state: session.state, log: session.log, carried: trip?.loot, known: [] })
        : null,
      continueLabel: ended === 'lost' ? 'See what is lost' : 'Gather the spoils',
      oncontinue: noop,
    },
  }).body;
}

describe('FT-21: boss and rival header', () => {
  test('fight-boss: a true boss gets the boss header in the second line, not a band', () => {
    const html = viewHtml('fight-boss');
    expect(html).toMatch(
      /data-testid="boss-header"[^>]*data-kind="boss"|data-kind="boss"[^>]*data-testid="boss-header"/,
    );
    // inside the fight header, and not a separate 76 px band in flow
    const header = html.slice(
      html.indexOf('data-testid="fight-header"'),
      html.indexOf('class="body'),
    );
    expect(header).toContain('boss-header');
    // a true boss has no sheet to open: it is not a button
    expect(header).not.toMatch(/<button[^>]*data-testid="boss-header"/);
  });

  test('fight-rival: Lamplighter, not boss-flagged, shows the rival header (a button that reads him)', () => {
    const html = viewHtml('fight-rival');
    expect(html).toContain('data-kind="rival"');
    expect(html).toMatch(/<button[^>]*data-testid="boss-header"/);
    expect(html).toMatch(/lamplighter/i);
  });

  test('a boss-flagged rival (the Postmaster) shows the rival header, not the boss one', () => {
    const html = viewHtml('fight-rival-boss');
    expect(html).toContain('data-kind="rival"');
    expect(html).not.toContain('data-kind="boss"');
  });

  test('the trick banner overlays the board top edge: it is inside board-top, not in flow', () => {
    const html = viewHtml('fight-rival');
    const lead = html.slice(html.indexOf('class="lead'), html.indexOf('class="board-wrap'));
    expect(lead).not.toContain('trick-banner');
  });
});

describe('FT-22: the large figure', () => {
  const board = (id: FixtureId) => {
    const { session } = sessionOf(id);
    return { view: session.view, session };
  };

  test('boss cell outline is drawn on the one engine cell, and never takes taps', () => {
    const { view } = board('fight-boss');
    const boss = view.units.find((u) => u.kind === 'enemy' && isLargeFoe(u.def as never));
    expect(boss).toBeDefined();
    const html = render(BattleBoard, { props: { view } }).body;
    expect(html).toContain('data-trait="boss-cell"');
    expect(html).toContain(`data-cell-at="${boss?.pos.x},${boss?.pos.y}"`);
    expect(html).toMatch(/data-trait="boss-cell"[^>]*pointer-events="none"/);
  });

  test('a neighbour under the painting is tappable: every cell keeps its own hit rect', () => {
    const { view } = board('fight-boss');
    const boss = view.units.find((u) => u.kind === 'enemy' && isLargeFoe(u.def as never));
    if (!boss) throw new Error('no boss');
    const html = render(BattleBoard, { props: { view, ontap: noop } }).body;
    const hits = html.match(/class="hit[ "]/g) ?? [];
    expect(hits).toHaveLength(view.width * view.height);
    // the hit group is drawn after the overlay (the outline), so nothing covers a neighbour
    expect(html.indexOf('data-hit')).toBeGreaterThan(html.indexOf('data-trait="boss-cell"'));
    const above =
      boss.pos.y > 0 ? { x: boss.pos.x, y: boss.pos.y - 1 } : { x: boss.pos.x, y: boss.pos.y + 1 };
    expect(html).toContain(
      `x="${above.x * CELL}" y="${above.y * CELL}" width="${CELL}" height="${CELL}"`,
    );
  });

  test('top-edge boss not clipped: the viewBox reserves what the 2-cell figure rises above row 1', () => {
    expect(FEET - 232 * FIGURE_SCALE).toBeCloseTo(-LARGE_RISE, -1);
    // the figure's top (row 0) sits inside the viewBox once the headroom is added
    const top = -LARGE_RISE;
    const [, y] = boardViewBox(6, 6, BOSS_HEADROOM).split(' ').map(Number);
    expect(y).toBeLessThanOrEqual(top + 1);
    expect(boardViewBox(6, 6)).toBe(
      `${-GUTTER} ${-GUTTER} ${6 * CELL + GUTTER} ${6 * CELL + GUTTER}`,
    );
    // the board is smaller by the headroom, never larger than its rectangle
    const plain = boardLayout(6, 6, 360, 420);
    const lifted = boardLayout(6, 6, 360, 420, BOSS_HEADROOM);
    expect(lifted.cell).toBeLessThanOrEqual(plain.cell);
    expect(lifted.height).toBeLessThanOrEqual(420);
    // and the viewBox of a boss board carries it
    const { view } = board('fight-boss');
    expect(render(BattleBoard, { props: { view } }).body).toContain(
      `viewBox="${boardViewBox(view.width, view.height, BOSS_HEADROOM)}"`,
    );
  });

  test('a rival keeps the normal canvas: no outline, no headroom', () => {
    const { view } = board('fight-rival-boss');
    const html = render(BattleBoard, { props: { view } }).body;
    expect(html).not.toContain('data-trait="boss-cell"');
    expect(html).toContain(`viewBox="${boardViewBox(view.width, view.height)}"`);
  });

  test('arena variant: Seam and Lampwater name theirs and fall back to the fight scene', () => {
    for (const d of ['seam', 'canals'] as const) {
      const ids = fightArtIds(d, { kind: 'scene' }, true);
      expect(ids).toEqual([`scenes/${d}/arena`, `scenes/${d}/fight`]);
      expect(fightArtIds(d, { kind: 'scene' }, false)).toEqual([`scenes/${d}/fight`]);
    }
  });
});

describe('FT-23: the end overlay', () => {
  test('fight-won: replaces the bottom stack, the board stays whole above it, names the next action', () => {
    const html = viewHtml('fight-won', 'won', true);
    expect(html).toContain('data-testid="end-overlay"');
    expect(html).toContain('data-testid="continue"');
    expect(html).toContain('Gather the spoils');
    // the stack is gone, the board is not
    expect(html).not.toContain('data-testid="end-turn"');
    expect(html).not.toContain('data-testid="party"');
    expect(html).toContain('data-testid="board"');
    // the overlay is outside the board's wrapper
    const wrap = html.slice(html.indexOf('class="board-wrap'));
    expect(wrap.indexOf('end-overlay')).toBeGreaterThan(wrap.indexOf('</svg>'));
    expect(
      html.slice(html.indexOf('data-testid="board"'), html.indexOf('data-testid="end-overlay"')),
    ).toContain('</svg>');
    expect(html).toContain('data-testid="end-note"');
  });

  test('fight-lost: says what is lost and never "Home"; the wipe leads to the Wiped screen', () => {
    const html = viewHtml('fight-lost', 'lost', true);
    expect(html).toContain('data-phase="lost"');
    expect(html).toContain('See what is lost');
    expect(html.slice(html.indexOf('end-overlay'))).not.toContain('Home');
    // the whole transition: Continue closes the fight into the wiped screen
    const { session } = sessionOf('fight-lost');
    session.forceEnd('lost');
    const save = FIXTURES['fight-lost'].save();
    const end = endBattle(save, session.state, session.log);
    expect(end.outcome).toBe('wiped');
    expect(
      resolveScreen('trip', end.save.trip, end.wipe, end.save.lastTrip, end.save.profile).screen,
    ).toBe('wiped');
  });

  test('fight-won: Continue closes the fight into the loot screen', () => {
    const { session } = sessionOf('fight-won');
    session.forceEnd('won');
    const save = FIXTURES['fight-won'].save();
    const end = endBattle(save, session.state, session.log);
    expect(end.outcome).toBe('won');
    expect(
      resolveScreen('trip', end.save.trip, end.wipe, end.save.lastTrip, end.save.profile).screen,
    ).toBe('loot');
  });

  test('a Lab ending: no trip lines, the primary names the Lab action, the board is whole', () => {
    const { session } = sessionOf('fight-won');
    session.forceEnd('won');
    const html = render(BattleView, {
      props: {
        session,
        top,
        continueLabel: 'Play again',
        oncontinue: noop,
        summary: endSummaryFor({ state: session.state, log: session.log }),
      },
    }).body;
    expect(html).toContain('Play again');
    expect(html).toContain('data-testid="board"');
    expect(html).not.toContain('data-testid="fight-header"');
    expect(html).not.toContain('data-testid="end-carried"');
    expect(FIXTURES['fight-lab-won'].route).toBe('lab');
  });

  test('the summary is built only from what is known before finishBattle, and omits absent parts', () => {
    const { session } = sessionOf('fight-won');
    session.forceEnd('won');
    const bare = endSummaryFor({ state: session.state, log: session.log });
    expect(bare).toEqual({ note: 'Won on round 1.' });
    const log = [
      ...session.log,
      { type: 'named', what: 'burst', id: 'fire' } as const,
      { type: 'named', what: 'compound', id: 'stain' } as const,
    ];
    const full = endSummaryFor({
      state: session.state,
      log,
      carried: [{ kind: 'rune', rune: 'fork' }],
      known: ['compound:stain'],
    });
    expect(full?.firsts).toEqual(['Fire']);
    expect(full?.carried).toHaveLength(1);
    // while the fight is still on there is no summary at all
    const live = sessionOf('fight-boss').session;
    expect(endSummaryFor({ state: live.state, log: live.log })).toBeNull();
  });
});

describe('the Pack D fixtures', () => {
  test('are registered with a testid that proves the state', () => {
    for (const id of Object.keys(BOSS_FIXTURES) as (keyof typeof BOSS_FIXTURES)[]) {
      expect(FIXTURES[id]).toBe(BOSS_FIXTURES[id]);
    }
    expect(FIXTURES['fight-boss'].expect).toBe('boss-header');
    expect(FIXTURES['fight-won'].expect).toBe('end-overlay');
    expect(viewOf).toBeTypeOf('function');
  });

  test('walk to the rooms they name', () => {
    const at = (id: FixtureId) => {
      const s = sessionOf(id).session;
      return s.view.units.filter((u) => u.kind === 'enemy').map((u) => u.def);
    };
    expect(at('fight-boss')).toContain('marginalia');
    expect(at('fight-rival')).toContain('lamplighter');
    expect(at('fight-rival-boss')).toContain('postmaster');
  });
});
