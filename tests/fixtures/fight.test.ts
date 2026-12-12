import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { afterEach, expect, test } from 'vitest';
import { castableSpells, memberById, tripParty } from '$engine';
import type { FixtureId } from '../../src/app/dev/fixtures';
import { type FixtureDocument, runFixture } from '../../src/app/dev/loader';
import { resolveScreen } from '../../src/app/flow';
import { GameStore } from '../../src/app/game.svelte';
import { go, router } from '../../src/app/router.svelte';
import { memoryBackend } from '../../src/app/save';
import { spellChipModel, tapChip } from '../../src/app/spellChip';
import { ThresholdStore } from '../../src/app/threshold.svelte';
import LogSheet from '../../src/ui/components/battle/LogSheet.svelte';
import SpellSheet from '../../src/ui/components/battle/SpellSheet.svelte';

const { default: BattleView } = await import('../../src/ui/components/battle/BattleView.svelte');

const game = new GameStore(memoryBackend(), () => 1);
const threshold = new ThresholdStore(game);
const noop = () => {};
const top = createRawSnippet(() => ({ render: () => '<div></div>' }));

afterEach(() => {
  game.reset();
  go('study', undefined, { replace: true });
});

function session() {
  if (!game.battle) throw new Error('The fixture did not start a fight');
  return game.battle;
}

function markup(body: string) {
  return body.replace(/<!--.*?-->/g, '');
}

function withTestid(body: string, id: string): string | undefined {
  return body.match(new RegExp(`<[^>]+data-testid="${id}"[^>]*>`))?.[0];
}

/** The loader queries rendered components. Its fake clicks supply BattleView's local sheet state. */
async function openFixture(name: FixtureId, step: number | null = null) {
  let logOpen = false;
  let spellOpen = false;
  const build = () => {
    const fight = session();
    const { trip } = game.save;
    const member = fight.selected ? memberById(fight.state, fight.selected) : null;
    const spells = member ? castableSpells(fight.state, member.id) : [];
    const chip = spellChipModel(spells, fight.input);
    const battle = markup(
      render(BattleView, {
        props: {
          session: fight,
          top,
          district: trip?.district,
          slots: tripParty(game.profile),
          continueLabel: 'Gather the spoils',
          oncontinue: noop,
        },
      }).body,
    );
    const log = markup(
      render(LogSheet, { props: { open: logOpen, log: fight.log, onclose: noop } }).body,
    );
    const sheet = markup(
      render(SpellSheet, {
        props: {
          open: spellOpen && !fight.busy && !!member,
          who: member?.name ?? '',
          spells,
          chip,
          onchoose: noop,
          onclose: noop,
        },
      }).body,
    );
    return { battle, log, sheet, chip };
  };
  const doc: FixtureDocument = {
    documentElement: { style: { filter: '' }, dataset: {} },
    querySelector(selector) {
      const id = /^\[data-testid="([\w-]+)"\]$/.exec(selector)?.[1];
      if (!id) return null;
      const { battle, log, sheet, chip } = build();
      const tag = withTestid(battle + log + sheet, id);
      if (!tag) return null;
      return {
        click() {
          if (/\sdisabled(?:[\s=>])/.test(tag)) return;
          if (id === 'log') logOpen = true;
          if (id === 'spell-chip') {
            tapChip(chip, {
              choose: (key) => session().chooseSpell(key),
              openSheet: () => (spellOpen = true),
            });
          }
        },
      };
    },
  };
  expect(
    await runFixture({ name, step, grey: false }, { game, threshold, doc, timeoutMs: 0 }),
  ).toEqual({
    ok: true,
    id: name,
  });
  expect(
    resolveScreen(router.route, game.save.trip, game.wipe, game.save.lastTrip, game.profile).screen,
  ).toBe('battle');
  return build;
}

test('fight-aim selects Pell’s spell and shows legal targets', async () => {
  const view = await openFixture('fight-aim');
  expect(session().selected).toBe('draughtsman');
  expect(session().input.kind).toBe('aim');
  const { battle } = view();
  expect(battle).toContain('data-state="aim"');
  expect(withTestid(battle, 'spell-chip')).toContain('aria-pressed="true"');
  expect(withTestid(battle, 'confirm')).toMatch(/\sdisabled\b/);
  expect(battle).toContain('Pick a target');
});

test('fight-confirm shows a selected target and the confirmation prompt', async () => {
  const view = await openFixture('fight-confirm');
  const { input } = session();
  expect(input.kind).toBe('confirm');
  if (input.kind !== 'confirm') throw new Error('No cast preview');
  expect(input.preview.action).toMatchObject({ type: 'cast', aim: { kind: 'dir', dir: 'right' } });
  expect(input.preview.targets).toContainEqual(input.at);
  const { battle } = view();
  expect(withTestid(battle, 'confirm')).toBeDefined();
  expect(withTestid(battle, 'confirm')).not.toMatch(/\sdisabled\b/);
  expect(battle).toContain('Tap again or Confirm.');
  expect(game.save.trip?.actions).toEqual([]);
});

test('fight-spell-sheet opens Pell’s picker with both spells usable', async () => {
  const view = await openFixture('fight-spell-sheet');
  const { battle, sheet } = view();
  expect(withTestid(battle, 'spell-chip')).toContain('aria-haspopup="dialog"');
  expect(sheet).toContain('role="dialog"');
  expect(sheet).toContain('data-testid="spell-sheet"');
  const rows = [...sheet.matchAll(/<button[^>]*data-testid="spell-row"[^>]*>/g)];
  expect(rows).toHaveLength(2);
  for (const [row] of rows) expect(row).toContain('aria-disabled="false"');
  expect(sheet).toContain('Shove');
  expect(sheet).toContain('Strike');
});

test('fight-busy freezes playback with only speed and Skip available in the action stack', async () => {
  const view = await openFixture('fight-busy');
  const { battle } = view();
  expect(battle).toContain('Step 3 of ');
  for (const id of ['party', 'actions']) {
    const row = battle.match(new RegExp(`<div[^>]*>\\s*<div[^>]*data-testid="${id}"`))?.[0];
    expect(row, id).toMatch(/\sinert(?:=""|>)/);
  }
  expect(withTestid(battle, 'pocket')).toMatch(/\sdisabled\b/);
  expect(withTestid(battle, 'log')).toMatch(/\sdisabled\b/);
  expect(withTestid(battle, 'skip')).toBeDefined();
  const fight = session();
  const input = fight.input;
  fight.selectMember('stoker');
  fight.endTurn();
  expect(fight.input).toBe(input);
  expect(game.save.trip?.actions).toHaveLength(1);
  fight.tapReadout();
  expect(fight.playback.speed).toBe(2);
  fight.tapReadout();
  expect(fight.playback.speed).toBe(4);
  expect(fight.readout?.n).toBe(3);
  fight.skip();
  expect(view().battle).toContain('data-testid="end-turn"');
  expect(view().battle).not.toContain(' inert');
});

test.each([null, 2])(
  'fight-log-sheet opens Field notes with the frozen step’s event (%s)',
  async (step) => {
    const view = await openFixture('fight-log-sheet', step);
    const fight = session();
    const readout = fight.readout;
    if (!readout) throw new Error('No frozen playback step');
    const { battle, log } = view();
    expect(readout.n).toBe(step ?? 3);
    expect(readout.text).toMatch(/\S/);
    expect(battle).toContain(`Step ${readout.n} of ${readout.total} · ${readout.text}`);
    expect(battle).toContain(`data-marker="${readout.n}"`);
    expect(log).toContain('aria-label="Field notes"');
    expect(log).toContain('data-testid="log-sheet"');
    expect(log).toContain(`<li>${readout.text}</li>`);
  },
);

test.each([
  ['fight-states', 'seam', 3],
  ['fight-states-lampwater', 'canals', 6],
] as const)('%s shows the same three materials on clear ground', async (name, district, row) => {
  const view = await openFixture(name);
  expect(game.save.trip?.district).toBe(district);
  const { tiles, width, units } = session().state;
  const start = row * width + 1;
  const run = tiles.slice(start, start + 3);
  expect(run.map((tile) => tile.state?.id)).toEqual(['plate', 'blot', 'slick']);
  expect(units.some(({ pos }) => pos.y === row && pos.x >= 1 && pos.x <= 3)).toBe(false);
  const { battle } = view();
  expect(battle).toContain('data-trait="hits"');
  expect(battle).toMatch(/font-weight="bold"[^>]*>3<\/text>/);
});
