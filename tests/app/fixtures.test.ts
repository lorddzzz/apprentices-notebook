import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, test, vi } from 'vitest';
import type { DistrictId } from '$data';
import { DISTRICT_IDS, DISTRICTS } from '$data';
import {
  applyAction,
  canBeOpen,
  codexView,
  compiledFor,
  emptyRecord,
  type GameEvent,
  newSave,
  rewardsOf,
  roomsOf,
  tripParty,
  versionKey,
} from '$engine';
import { drawingsOf } from '$engine/drawing';
import { shapeOf } from '$engine/trip/shape';
// Pack D2 (UF-15a/b/f) imports
import { sceneEntries, trialPage } from '../../src/app/bench';
import { mapNodes, underSeam } from '../../src/app/city';
import { startCheckpoint } from '../../src/app/crossroads';
import { deskRows, deskUnlocked } from '../../src/app/desk';
import {
  FIXTURES,
  type FixtureId,
  fixtureIds,
  lockProfile,
  lockSolveAction,
} from '../../src/app/dev/fixtures';
import {
  type FixtureDocument,
  fixtureRequest,
  settle,
  type Tappable,
} from '../../src/app/dev/loader';
import { glowCells } from '../../src/app/faircopy';
import { isFirstEvening } from '../../src/app/firstEvening';
import type { Screen } from '../../src/app/flow';
import { resolveScreen } from '../../src/app/flow';
import type { GameStore } from '../../src/app/game.svelte';
import { homecomingLines } from '../../src/app/homecoming';
import { SAVE_KEY, saveText } from '../../src/app/save';
import { benchUnlocked } from '../../src/app/study';
import { thresholdStart } from '../../src/app/threshold';
import { rumourLine } from '../../src/app/tripviews';

/**
 * UF-4 / C8: the dev fixture loader. The browser is faked with the few globals the app touches
 * (location, history, window events, localStorage, document); the fake document "mounts" a testid
 * when the app's own rules (`resolveScreen`, the Threshold screen's burnt condition) would show it.
 */

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

interface Browser {
  location: { hash: string; reload: () => void };
  window: EventTarget;
  storage: Map<string, string>;
  writes: string[];
  replaced: string[];
  root: FixtureDocument['documentElement'];
  setMounted(f: (testid: string) => boolean): void;
}

function fakeBrowser(hash: string, planted: string): Browser {
  const storage = new Map([[SAVE_KEY, planted]]);
  const writes: string[] = [];
  const replaced: string[] = [];
  const location = { hash, reload: vi.fn() };
  const window = new EventTarget();
  const root = { style: { filter: '' }, dataset: {} as Record<string, string | undefined> };
  let mounted: (testid: string) => boolean = () => false;
  const doc: FixtureDocument = {
    documentElement: root,
    querySelector(selector) {
      const id = /^\[data-testid="(.+)"\]$/.exec(selector)?.[1];
      return id !== undefined && mounted(id) ? { click: () => {} } : null;
    },
  };
  vi.stubGlobal('location', location);
  vi.stubGlobal('window', window);
  vi.stubGlobal('document', doc);
  vi.stubGlobal('history', {
    replaceState: (_s: unknown, _t: string, url: string) => {
      replaced.push(url);
      location.hash = url;
    },
  });
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => {
      writes.push(k);
      storage.set(k, v);
    },
    removeItem: (k: string) => {
      writes.push(k);
      storage.delete(k);
    },
  });
  return {
    location,
    window,
    storage,
    writes,
    replaced,
    root,
    setMounted: (f) => {
      mounted = f;
    },
  };
}

/** Loads the app's stores fresh, as a cold page load does, and wires the fake document to them. */
async function coldLoad(b: Browser) {
  vi.resetModules();
  const { game } = await import('../../src/app/instance');
  const { router } = await import('../../src/app/router.svelte');
  const { threshold } = await import('../../src/app/threshold.svelte');
  b.setMounted((id) => {
    const screen = resolveScreen(
      router.route,
      game.save.trip,
      game.wipe,
      game.save.lastTrip,
      game.profile,
    ).screen;
    if (id === 'study') return screen === 'study';
    if (id === 'threshold') return screen === 'threshold';
    // Threshold.svelte: `burnt = threshold.solved && threshold.district !== null`.
    if (id === 'threshold-solved') {
      return screen === 'threshold' && threshold.solved && threshold.district !== null;
    }
    // Footer.svelte: the End turn button shows when the party may act (no playback, player phase).
    // Combat.svelte builds the battle in an effect; the fake does the same, then skips the intro.
    if (id === 'end-turn') {
      if (screen !== 'battle') return false;
      game.ensureBattle();
      game.battle?.skip();
      return game.battle?.state.phase === 'player' && !game.battle.busy;
    }
    return false;
  });
  return { game, router, threshold };
}

async function ready(b: Browser, id: string): Promise<void> {
  await vi.waitFor(
    () => {
      expect(b.root.dataset.fixture).toBe(id);
      expect(b.root.dataset.fixtureError).toBeUndefined();
      expect(b.root.dataset.fixtureState).toBe('ready');
    },
    { timeout: 4000, interval: 10 },
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('fixture request', () => {
  test('fixtures: parses name, step and grey from the hash', () => {
    expect(fixtureRequest('#/fixture?name=study-fresh&step=3&grey=1')).toEqual({
      name: 'study-fresh',
      step: 3,
      grey: true,
    });
    expect(fixtureRequest('#/fixture?name=x&step=no')).toEqual({
      name: 'x',
      step: null,
      grey: false,
    });
    expect(fixtureRequest('#/study')).toBeNull();
    expect(fixtureRequest('')).toBeNull();
  });

  test('fixtures: the proven fixtures are listed', () => {
    expect(fixtureIds()).toEqual(expect.arrayContaining(['threshold-canals-burnt', 'study-fresh']));
    for (const id of fixtureIds()) expect(FIXTURES[id].id).toBe(id);
  });
});

describe('fixture recipes', () => {
  test('fixtures: the burnt-threshold replay is the repo lock-solve recording', () => {
    const gate = DISTRICTS.canals.gate;
    if (gate.kind !== 'threshold') throw new Error('the canals have a threshold');
    const start = thresholdStart(lockProfile(), gate.room);
    const r = applyAction(start.state, lockSolveAction(start.state));
    const recorded = JSON.parse(
      readFileSync(join(ROOT, 'tests/fixtures/district-kit/lock-solve.json'), 'utf8'),
    ) as { events: GameEvent[]; phase: string };
    expect(r.state.phase).toBe(recorded.phase);
    expect(JSON.parse(JSON.stringify([...start.events, ...r.events]))).toEqual(recorded.events);
  });
});

describe('fixture settle', () => {
  test('fixtures: expect is awaited before taps', async () => {
    const order: string[] = [];
    let polls = 0;
    const el = (id: string): Tappable => ({ click: () => order.push(`tap:${id}`) });
    const doc: FixtureDocument = {
      documentElement: { style: { filter: '' }, dataset: {} },
      querySelector(selector) {
        const id = /"(.+)"/.exec(selector)?.[1] ?? '';
        if (id === 'screen') {
          polls++;
          if (polls < 4) return null;
          if (!order.includes('mounted')) order.push('mounted');
          return el(id);
        }
        // Tap targets exist from the start: only the expect wait may hold them back.
        return el(id);
      },
    };
    expect(await settle(doc, 'screen', ['a', 'b'], 1000)).toBeNull();
    expect(order).toEqual(['mounted', 'tap:a', 'tap:b']);
    expect(polls).toBeGreaterThanOrEqual(4);
  });

  test('fixtures: a missing expect or tap target fails', async () => {
    const doc: FixtureDocument = {
      documentElement: { style: { filter: '' }, dataset: {} },
      querySelector: (s) => (s.includes('"here"') ? { click: () => {} } : null),
    };
    expect(await settle(doc, 'gone', [], 60)).toMatch(/never mounted/);
    expect(await settle(doc, 'here', ['gone'], 60)).toMatch(/tap target "gone" is missing/);
  });
});

describe('fixture loader (cold load)', () => {
  const planted = saveText({ ...newSave(424242), seedCounter: 424242 });

  test('fixtures: cold load lands on the burnt threshold, then a second fixture; the real save is untouched', async () => {
    const b = fakeBrowser('#/fixture?name=threshold-canals-burnt', planted);
    const { game, router, threshold } = await coldLoad(b);

    await ready(b, 'threshold-canals-burnt');
    // Entered through go(…, {replace:true}): the history entry and the router snapshot agree.
    expect(b.replaced).toEqual(['#/threshold?d=canals']);
    expect(router.route).toBe('threshold');
    expect(router.params.get('d')).toBe('canals');
    // The requested sub-state, not only the route: the lock was solved by the replay.
    expect(threshold.solved).toBe(true);
    expect(threshold.district).toBe('canals');
    expect(game.profile.city.open).toContain('canals');
    expect(b.root.style.filter).toBe('');

    // A second fixture in the same session, through the hash.
    b.location.hash = '#/fixture?name=study-fresh&grey=1';
    b.window.dispatchEvent(new Event('hashchange'));
    await ready(b, 'study-fresh');
    expect(b.replaced).toEqual(['#/threshold?d=canals', '#/study']);
    expect(router.route).toBe('study');
    expect(threshold.solved).toBe(false);
    expect(game.profile.city.open).not.toContain('canals');
    expect(game.save.seedCounter).toBe(1);
    expect(b.root.style.filter).toBe('grayscale(1)');

    // Local save sentinel: the planted save was never read into the game, written or removed.
    expect(b.storage.get(SAVE_KEY)).toBe(planted);
    expect(b.writes).toEqual([]);
    expect(b.location.reload).not.toHaveBeenCalled();
  });

  test('fixtures: an unknown name fails visibly and leaves the real save alone', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const b = fakeBrowser('#/fixture?name=nope', planted);
    await coldLoad(b);
    await vi.waitFor(() => expect(b.root.dataset.fixtureState).toBe('failed'), {
      timeout: 2000,
      interval: 10,
    });
    expect(b.root.dataset.fixtureError).toMatch(/no fixture named "nope"/);
    expect(errors).toHaveBeenCalledOnce();
    errors.mockRestore();
    expect(b.storage.get(SAVE_KEY)).toBe(planted);
    expect(b.writes).toEqual([]);
  });

  test('fixtures: a fixture hash in a session on the real save reloads the page', async () => {
    const b = fakeBrowser('#/study', planted);
    const { game } = await coldLoad(b);
    expect(game.save.seedCounter).toBe(424242);
    b.location.hash = '#/fixture?name=study-fresh';
    b.window.dispatchEvent(new Event('hashchange'));
    expect(b.location.reload).toHaveBeenCalledOnce();
    expect(b.root.dataset.fixture).toBeUndefined();
  });
});

describe('fight fixtures (UF-15c)', () => {
  const planted = saveText({ ...newSave(424242), seedCounter: 424242 });
  // The real board: the first room of each district, from the app's own setOut and startBattle.
  const BOARDS = [
    ['fight-seam', 'seam', 6, 6],
    ['fight-lampwater', 'canals', 5, 9],
    ['fight-wide-7x9', 'bridges', 7, 9],
  ] as const;

  test('fixtures: fight-seam, fight-lampwater and fight-wide-7x9 resolve to the fight screen with the real board dimensions and the idle expected testid', async () => {
    const b = fakeBrowser('#/fixture?name=fight-seam', planted);
    const { game, router } = await coldLoad(b);
    for (const [name, district, width, height] of BOARDS) {
      b.location.hash = `#/fixture?name=${name}`;
      b.window.dispatchEvent(new Event('hashchange'));
      await ready(b, name);
      expect(FIXTURES[name].expect).toBe('end-turn');
      expect(FIXTURES[name].route).toBe('trip');
      // The trip route is kept: no redirect rewrote it.
      expect(b.replaced.at(-1)).toBe('#/trip');
      expect(router.route).toBe('trip');
      const trip = game.save.trip;
      expect(trip?.district).toBe(district);
      expect(trip?.status).toBe('fight');
      expect(trip?.encounter).toBe(0);
      expect(
        resolveScreen(router.route, game.save.trip, game.wipe, game.save.lastTrip, game.profile),
      ).toEqual({ screen: 'battle', redirect: null });
      // The live battle is the one startBattle gives, at the district's real size, idle.
      const battle = game.battle;
      expect(battle?.state.phase).toBe('player');
      expect(battle?.busy).toBe(false);
      expect(battle?.state.width).toBe(width);
      expect(battle?.state.height).toBe(height);
      expect(battle?.view.width).toBe(width);
      expect(battle?.view.height).toBe(height);
    }
    // Only engine and app-flow calls: the player's save was never read, written or removed.
    expect(b.storage.get(SAVE_KEY)).toBe(planted);
    expect(b.writes).toEqual([]);
    expect(b.location.reload).not.toHaveBeenCalled();
  });

  test('fixtures: fight-lampwater-trio seats three members and fight-multispell gives Pell two spells', async () => {
    const b = fakeBrowser('#/fixture?name=fight-seam', planted);
    const { game } = await coldLoad(b);
    for (const name of ['fight-lampwater-trio', 'fight-multispell'] as const) {
      b.location.hash = `#/fixture?name=${name}`;
      b.window.dispatchEvent(new Event('hashchange'));
      await ready(b, name);
      expect(FIXTURES[name].route).toBe('trip');
      expect(game.save.trip?.district).toBe('canals');
      expect(game.battle?.state.width).toBe(5);
      expect(game.battle?.state.height).toBe(9);
      expect(tripParty(game.profile)).toHaveLength(3);
    }
    expect(compiledFor(game.profile, 'draughtsman').spells.length).toBeGreaterThanOrEqual(2);
  });
});

describe('district fight fixtures (UF-15d)', () => {
  const planted = saveText({ ...newSave(424242), seedCounter: 424242 });
  // [district, columns, rows]: the first room's authored board (the engine's own, read off setOut + startBattle).
  const DISTRICT_BOARDS = [
    ['seam', 6, 6],
    ['canals', 5, 9],
    ['inkQuarter', 6, 8],
    ['bathhouses', 6, 8],
    ['bridges', 7, 9],
    ['foundry', 5, 7],
    ['cartographers', 6, 8],
    ['lowerSeam', 7, 8],
    ['inkedPage', 5, 6],
  ] as const;
  const fixtureOf = (d: DistrictId): FixtureId =>
    d === 'seam' ? 'fight-seam' : d === 'canals' ? 'fight-lampwater' : (`fight-${d}` as FixtureId);

  test('fixtures: every district has a fight fixture at its authored board size, resolving to the fight screen', async () => {
    expect(DISTRICT_BOARDS.map(([d]) => d)).toEqual([...DISTRICT_IDS]);
    const b = fakeBrowser('#/fixture?name=fight-seam', planted);
    const { game, router } = await coldLoad(b);
    for (const [district, width, height] of DISTRICT_BOARDS) {
      const name = fixtureOf(district);
      expect(fixtureIds()).toContain(name);
      b.location.hash = `#/fixture?name=${name}`;
      b.window.dispatchEvent(new Event('hashchange'));
      await ready(b, name);
      expect(FIXTURES[name].expect).toBe('end-turn');
      expect(game.save.trip?.district).toBe(district);
      expect(game.save.trip?.encounter).toBe(0);
      expect(
        resolveScreen(router.route, game.save.trip, game.wipe, game.save.lastTrip, game.profile),
      ).toEqual({ screen: 'battle', redirect: null });
      expect(game.battle?.state.phase).toBe('player');
      expect(game.battle?.state.width, name).toBe(width);
      expect(game.battle?.state.height, name).toBe(height);
    }
    expect(b.storage.get(SAVE_KEY)).toBe(planted);
    expect(b.writes).toEqual([]);
  });
});

describe('lab and gallery fixtures (UF-15e)', () => {
  const planted = saveText({ ...newSave(424242), seedCounter: 424242 });
  const CASES = [
    ['lab-play', 'lab', undefined, 'lab'],
    ['lab-board', 'lab', undefined, 'mode-board'],
    ['lab-lattices', 'lab', undefined, 'mode-lattices'],
    ['gallery-glyphs', 'gallery', 'glyphs', undefined],
    ['gallery-board', 'gallery', 'board', undefined],
    ['gallery-tokens', 'gallery', 'tokens', undefined],
    ['gallery-art', 'gallery', 'art', undefined],
  ] as const;

  test('fixtures: lab and gallery parts show the requested part', async () => {
    const b = fakeBrowser('#/fixture?name=study-fresh', planted);
    const { game, router } = await coldLoad(b);
    const tapped = new Set<string>();
    // The screens' own testids: the Lab and Gallery roots, a mode button, the part's page.
    b.setMounted((id) => {
      const screen = resolveScreen(
        router.route,
        game.save.trip,
        game.wipe,
        game.save.lastTrip,
        game.profile,
      ).screen;
      if (screen === 'lab') return id === 'lab' || id.startsWith('mode-');
      if (screen !== 'gallery') return false;
      const part = router.params.get('part');
      const page: Record<string, string> = {
        glyphs: 'glyphs',
        board: 'readout',
        tokens: 'tokens-page',
        art: 'art-page',
      };
      return id === 'gallery' || (part !== null && page[part] === id);
    });
    for (const [name, route, part, tap] of CASES) {
      b.location.hash = `#/fixture?name=${name}`;
      b.window.dispatchEvent(new Event('hashchange'));
      await ready(b, name);
      expect(FIXTURES[name].route).toBe(route);
      expect(router.route).toBe(route);
      expect(router.params.get('part')).toBe(part ?? null);
      expect(
        resolveScreen(router.route, game.save.trip, game.wipe, game.save.lastTrip, game.profile),
      ).toEqual({ screen: route, redirect: null });
      if (tap !== undefined && tap !== 'lab') expect(FIXTURES[name].taps).toEqual([tap]);
      else expect(FIXTURES[name].taps).toBeUndefined();
      tapped.add(name);
    }
    expect(tapped.size).toBe(CASES.length);
    expect(b.storage.get(SAVE_KEY)).toBe(planted);
    expect(b.writes).toEqual([]);
  });
});

describe('fixture loader (production)', () => {
  test('fixtures: the production bundle has no loader and no fixtures', async () => {
    const { build } = await import('vite');
    const out = mkdtempSync(join(tmpdir(), 'uf4-build-'));
    // Vitest runs with NODE_ENV=test, which would make the build a dev one (import.meta.env.DEV).
    const env = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      await build({
        mode: 'production',
        root: ROOT,
        configFile: join(ROOT, 'vite.config.ts'),
        logLevel: 'silent',
        build: { outDir: out, emptyOutDir: true },
      });
      const js = readdirSync(join(out, 'assets'))
        .filter((f) => f.endsWith('.js'))
        .map((f) => readFileSync(join(out, 'assets', f), 'utf8'))
        .join('\n');
      expect(js.length).toBeGreaterThan(1000);
      for (const marker of [
        'threshold-canals-burnt',
        'fixtureState',
        'never mounted',
        '#\\/fixture',
      ]) {
        expect(js.includes(marker), marker).toBe(false);
      }
    } finally {
      process.env.NODE_ENV = env;
      rmSync(out, { recursive: true, force: true });
    }
  }, 180_000);
});

// ══ Pack D2 (UF-15a/b/f): study, home, map and glyph fixtures ══
//
// The fake document "mounts" a testid when the app's own predicates (`resolveScreen`, `benchUnlocked`,
// `deskRows`, ...) would show it, and records taps so a sheet a tap opens mounts afterwards. A fixture
// whose expect or tap target is not mounted fails `runFixture`; the phone run checks the real DOM.

interface UiProbe {
  game: GameStore;
  route: string;
  params: URLSearchParams;
  /** Testids tapped so far (a tap that opens a sheet mounts what the sheet shows). */
  tapped: Set<string>;
}

/** What the screen named by `resolveScreen` shows, by testid. Unknown ids are not mounted. */
function mountedModel(p: UiProbe, id: string): boolean {
  const { game } = p;
  const profile = game.profile;
  const screen = resolveScreen(
    p.route as Parameters<typeof resolveScreen>[0],
    game.save.trip,
    game.wipe,
    game.save.lastTrip,
    profile,
  ).screen;
  const field = game.inDoorway;
  if (screen === 'study') {
    switch (id) {
      case 'study':
      case 'codex-button':
      case 'household-open':
        return true;
      case 'field-header':
      case 'field-done':
        return field;
      case 'menu-button':
      case 'door':
        return !field;
      case 'bench-button':
        return !field && benchUnlocked(profile);
      case 'desk-button':
        return !field && deskUnlocked(profile);
      case 'rumour-line':
        return !field && rumourLine(game.save.lastTrip) !== null;
      case 'first-evening':
        return isFirstEvening(profile, game.save.trip !== null);
      case 'first-evening-page':
        return p.tapped.has('first-evening');
      case 'bench-open':
        return p.tapped.has('household-open');
      case 'shelf-lock':
        return p.tapped.has('household-open') && game.save.trip !== null;
    }
    return glyphMounted(p, id);
  }
  if (screen === 'codex') {
    return ['codex', 'codex-entry', 'codex-count', 'codex-tab-solvents'].includes(id);
  }
  if (screen === 'bench') {
    const page = p.params.get('page');
    if (id === 'bench') return true;
    if (id === 'methods' || id === 'palette') return page === null;
    if (id === 'page-trial') return page !== null && trialPage(profile, page) !== null;
    return false;
  }
  if (screen === 'desk') {
    const rows = deskRows(profile);
    if (id === 'desk') return true;
    if (id === 'desk-empty') return rows.length === 0;
    const subject = /^desk-(?:subject|open)-(.+)$/.exec(id)?.[1];
    if (subject !== undefined) {
      const row = rows.find((r) => r.subject === subject);
      return id.startsWith('desk-open-') ? (row?.open ?? 0) > 0 : row !== undefined;
    }
    if (id === 'desk-margin') return [...p.tapped].some((t) => t.startsWith('desk-subject-'));
    return false;
  }
  if (screen === 'map') return mapMounted(p, id);
  if (screen === 'tripPage') {
    const recap = game.save.lastTrip;
    if (id === 'trip-page') return recap !== null;
    if (id === 'homecoming-motif') return recap !== null && !!DISTRICTS[recap.district].line;
  }
  return false;
}

/** Study sheets of UF-15f: the Fair copy mode, the Glyph shelf, the ranked list, the Glyph sheet, the revision editor. */
function glyphMounted(p: UiProbe, id: string): boolean {
  const { game, tapped } = p;
  const profile = game.profile;
  const glyph = profile.glyphs[0];
  const glow = glowCells(profile, game.member).size > 0;
  const settings =
    glyph !== undefined &&
    (glyph.cells.some((c) => canBeOpen(c.rune)) ||
      rewardsOf(profile.glyphRecords[versionKey(glyph.id, glyph.version)] ?? emptyRecord())
        .extraExit);
  switch (id) {
    case 'drawer-pull':
      return true;
    case 'fair-mode':
      return glow;
    case 'fair-info':
      return glow && tapped.has('fair-mode');
    case 'tab-glyphs':
      return glyph !== undefined;
    case 'ranked':
      return glyph !== undefined && tapped.has('drawer-pull') && tapped.has('tab-glyphs');
    case 'glyph-ranking':
    case 'rank-row':
      return glyph !== undefined && tapped.has('ranked');
    case 'glyph-profiler':
    case 'glyph-revise':
      return glyph !== undefined && tapped.has('rank-row');
    case 'glyph-settings-toggle':
      return settings && tapped.has('rank-row');
    case 'glyph-open-count':
      return settings && tapped.has('glyph-settings-toggle');
    case 'revision-editor':
      return tapped.has('glyph-revise');
  }
  return false;
}

/** The map (`Map.svelte`, `DistrictNode`, `StairSlot`, `PagesSlot`) and the Set-out sheet a node tap opens. */
function mapMounted(p: UiProbe, id: string): boolean {
  const profile = p.game.profile;
  const nodes = mapNodes(profile);
  const under = underSeam(profile);
  // The district the Set-out sheet is open for: the last node or page tapped.
  const last = [...p.tapped].reverse().find((t) => /^open-|^heard-(?!sheet)|^page-\d$/.test(t));
  const heardSheet = last?.startsWith('heard-') ?? false;
  // A heard-of district's sheet holds its line, how it is barred and its lock: no party, no Set out.
  const sheet =
    last === undefined || heardSheet
      ? null
      : last.startsWith('page-')
        ? 'inkedPage'
        : last.slice(5);
  const party = tripParty(profile).length;
  switch (id) {
    case 'map':
    case 'under-seam':
      return true;
    case 'stair-floors':
      return under.stair && under.canSetOut;
    case 'under-pages':
      return under.pages.length > 0 || under.blank;
    case 'heard-sheet':
      return heardSheet;
    case 'carry':
      return sheet !== null && party > 0;
    case 'spell':
      return (
        sheet !== null && tripParty(profile).some((m) => compiledFor(profile, m).spells.length > 0)
      );
    case 'no-party':
      return sheet !== null && party === 0;
    case 'not-yet':
      return sheet !== null || heardSheet;
    case 'set-out':
      return sheet !== null;
    case 'starts':
    case 'start-checkpoint':
    case 'start-first':
      return sheet !== null && party > 0 && startCheckpoint(profile, sheet as DistrictId) !== null;
    case 'drawn-page':
      return sheet === 'inkedPage' && drawingsOf(profile)[0] !== undefined;
  }
  const node = /^node-(.+)$/.exec(id)?.[1];
  if (node !== undefined) return nodes.some((n) => n.id === node);
  const heard = /^heard-(.+)$/.exec(id)?.[1];
  if (heard !== undefined) return nodes.some((n) => n.id === heard && n.state === 'heard');
  const open = /^open-(.+)$/.exec(id)?.[1];
  if (open === 'lowerSeam') return under.stair && under.canSetOut;
  if (open !== undefined) return nodes.some((n) => n.id === open && n.state === 'open');
  const floor = /^floor-(.+)$/.exec(id)?.[1];
  if (floor !== undefined) return under.floors.some((f) => f.id === floor);
  const page = /^page-(\d)$/.exec(id)?.[1];
  if (page !== undefined) return under.pages.some((x) => x.slot === Number(page));
  return false;
}

/** Runs one fixture through the real loader on a fake browser; returns the loaded game and screen. */
async function loadAll(ids: readonly FixtureId[]) {
  const b = fakeBrowser('', saveText(newSave(1)));
  vi.resetModules();
  const { GameStore } = await import('../../src/app/game.svelte');
  const { memoryBackend } = await import('../../src/app/save');
  const { runFixture } = await import('../../src/app/dev/loader');
  const { FIXTURES } = await import('../../src/app/dev/fixtures');
  const { router } = await import('../../src/app/router.svelte');
  const { threshold } = await import('../../src/app/threshold.svelte');
  const game = new GameStore(memoryBackend(), () => 0);
  const tapped = new Set<string>();
  const probe = (): UiProbe => ({ game, route: router.route, params: router.params, tapped });
  b.setMounted((id) => mountedModel(probe(), id));
  const out: {
    id: FixtureId;
    screen: Screen;
    redirect: string | null;
    ok: boolean;
    why: string;
  }[] = [];
  const doc: FixtureDocument = {
    documentElement: b.root,
    querySelector(selector) {
      const id = /^\[data-testid="(.+)"\]$/.exec(selector)?.[1];
      if (id === undefined || !mountedModel(probe(), id)) return null;
      return { click: () => tapped.add(id) };
    },
  };
  for (const id of ids) {
    tapped.clear();
    const r = await runFixture(
      { name: id, step: null, grey: false },
      { game, threshold, doc, timeoutMs: 150 },
    );
    const at = resolveScreen(
      router.route,
      game.save.trip,
      game.wipe,
      game.save.lastTrip,
      game.profile,
    );
    out.push({
      id,
      screen: at.screen,
      redirect: at.redirect,
      ok: r.ok,
      why: r.ok ? '' : r.why,
    });
  }
  return { out, FIXTURES, game };
}

const HOME_SCREEN: Record<string, Screen> = {
  'study-mid': 'study',
  'study-three-seats': 'study',
  'study-unlocked': 'study',
  'study-doorway': 'study',
  'study-trip-out': 'study',
  'study-first-evening': 'study',
  'household-full': 'study',
  'codex-early': 'codex',
  'codex-solvents': 'codex',
  'bench-mid': 'bench',
  'bench-late': 'bench',
  'bench-trial': 'bench',
  'desk-empty': 'desk',
  'desk-open-row': 'desk',
  'desk-expanded': 'desk',
  'homecoming-first': 'tripPage',
  'homecoming-quiet': 'tripPage',
};

describe('UF-15a study and home fixtures', () => {
  test('fixtures: study and home states exist and show their expected state', async () => {
    const ids = Object.keys(HOME_SCREEN) as FixtureId[];
    for (const id of ids) expect(fixtureIds(), id).toContain(id);
    const { out, game } = await loadAll(ids);
    for (const r of out) {
      expect(r.why, r.id).toBe('');
      expect(r.ok, r.id).toBe(true);
      // The intended screen, with no redirect (a fixture never lands somewhere else).
      expect(r.screen, r.id).toBe(HOME_SCREEN[r.id]);
      expect(r.redirect, r.id).toBeNull();
    }
    expect(game).toBeDefined();
  });

  test('fixtures: home fixtures hold their own state, not only the route', async () => {
    const { threeSeats, midProfile, unlockedSave, fullHouseProfile, doorwaySave, deskProfile } =
      await import('../../src/app/dev/recipes');
    const { tripParty } = await import('$engine');
    expect(tripParty(threeSeats())).toHaveLength(3);
    expect(isFirstEvening(midProfile(), false)).toBe(false);
    const u = unlockedSave();
    expect(benchUnlocked(u.profile)).toBe(true);
    expect(deskUnlocked(u.profile)).toBe(true);
    expect(rumourLine(u.lastTrip)).toMatch(/^A rumour of /);
    expect(tripParty(u.profile)).toHaveLength(3);
    const full = fullHouseProfile();
    expect(full.household.members).not.toContain('owner');
    expect(full.household.members.length - tripParty(full).length).toBeGreaterThan(1);
    expect(doorwaySave().trip?.status).toBe('doorway');
    expect(deskRows(deskProfile(false))).toEqual([]);
    expect(deskRows(deskProfile(true)).map((r) => [r.subject, r.open > 0])).toEqual([
      ['shove', true],
    ]);
  });

  test('device review: Codex, Bench and firsts fixtures exercise their review states', () => {
    const codex = FIXTURES['codex-solvents'];
    expect(codex.taps).toEqual(['codex-tab-solvents']);
    const solvents = codexView(codex.save().profile).filter((r) => r.entry.kind === 'solvent');
    expect(solvents.filter((r) => r.known).map((r) => r.entry.id)).toEqual(['solvent:cinder']);
    expect(solvents.some((r) => !r.known)).toBe(true);
    const late = sceneEntries(FIXTURES['bench-late'].save().profile);
    const mid = sceneEntries(FIXTURES['bench-mid'].save().profile);
    expect(late.length).toBeGreaterThan(mid.length);
    expect(late.map((r) => r.item)).toEqual(expect.arrayContaining(['w>', '{wall}', '{kettle}']));

    const first = FIXTURES['homecoming-first'].save().lastTrip;
    const quiet = FIXTURES['homecoming-quiet'].save().lastTrip;
    if (!first || !quiet) throw new Error('Homecoming fixtures need a recap');
    expect(homecomingLines(first, []).firsts).toHaveLength(3);
    expect(homecomingLines(quiet, []).firsts).toEqual([]);
  });

  test('device review: every district hero loads a recap of its own district', async () => {
    const ids = DISTRICT_IDS.map((district) => `homecoming-${district}` as const);
    const { out } = await loadAll(ids);
    for (const r of out) {
      expect(r.why, r.id).toBe('');
      expect(r.screen, r.id).toBe('tripPage');
      expect(r.redirect, r.id).toBeNull();
      expect(r.id).toBe(`homecoming-${FIXTURES[r.id].save().lastTrip?.district}`);
    }
  });

  test.todo('fixtures: pocket-readonly (PENDING: the Study `readonly` prop, UH-3 / FT-25)');
});

const MAP_SCREEN: Record<string, Screen> = {
  'map-fresh': 'map',
  'map-frontier': 'map',
  'map-entered': 'map',
  'map-lower-seam': 'map',
  'map-inked-pages': 'map',
  'setout-seam': 'map',
  'setout-two-spells': 'map',
  'setout-startpoint': 'map',
  'setout-empty-party': 'map',
  'setout-drawn-page': 'map',
};

describe('UF-15b map fixtures', () => {
  test('fixtures: map and set-out fixtures resolve to the map and show their expected state', async () => {
    const ids = Object.keys(MAP_SCREEN) as FixtureId[];
    for (const id of ids) expect(fixtureIds(), id).toContain(id);
    const { out } = await loadAll(ids);
    for (const r of out) {
      expect(r.why, r.id).toBe('');
      expect(r.screen, r.id).toBe('map');
      expect(r.redirect, r.id).toBeNull();
    }
  });

  test('fixtures: setout-startpoint uses the remembered-Cartographers-checkpoint recipe (the Seam has none)', async () => {
    const { rememberedCheckpoint, mapFreshProfile } = await import('../../src/app/dev/recipes');
    const { shapeOf } = await import('$engine/trip/shape');
    // The Seam has no checkpoint to remember; the Cartographers' quiet doorway is the first one.
    expect(shapeOf('seam').checkpoint).toBeUndefined();
    const plain = mapFreshProfile();
    expect(startCheckpoint(plain, 'seam')).toBeNull();
    expect(startCheckpoint(plain, 'cartographers')).toBeNull();
    const p = rememberedCheckpoint(plain);
    expect(p.city.checkpoints).toEqual({
      cartographers: shapeOf('cartographers').checkpoint?.after,
    });
    expect(p.city.open).toContain('cartographers');
    expect(startCheckpoint(p, 'cartographers')).toBe('the quiet doorway');
    expect(startCheckpoint(p, 'seam')).toBeNull();
    // The loader's save boundary accepts it (parseCheckpoints checks the room against the shape).
    const { loadSave, memoryBackend } = await import('../../src/app/save');
    const text = saveText({ ...newSave(1), profile: p });
    expect(loadSave(memoryBackend(text), 0).recovered).toBe(false);
  });

  test('fixtures: map fixtures hold their own state, not only the route', async () => {
    const r = await import('../../src/app/dev/recipes');
    expect(mapNodes(r.mapFreshProfile()).map((n) => n.id)).toEqual(['seam']);
    const frontier = mapNodes(r.mapFrontierProfile());
    expect(
      frontier
        .filter((n) => n.state === 'heard')
        .map((n) => n.id)
        .sort(),
    ).toEqual(['canals', 'inkQuarter']);
    const lower = underSeam(r.lowerSeamProfile());
    expect(lower.stair && lower.canSetOut).toBe(true);
    expect(lower.floors.length).toBeGreaterThan(0);
    const pages = underSeam(r.inkedPagesProfile());
    expect(pages.pages.map((x) => x.slot)).toEqual([0]);
    expect(tripParty(r.emptyPartyProfile())).toEqual([]);
    const twoSpells = FIXTURES['setout-two-spells'].save().profile;
    expect(tripParty(twoSpells)).toContain('draughtsman');
    expect(compiledFor(twoSpells, 'draughtsman').spells).toHaveLength(2);
  });
});

const GLYPH_IDS = [
  'faircopy-ready',
  'glyph-ranking',
  'glyph-profiler',
  'glyph-settings',
  'glyph-revision',
] as const satisfies readonly FixtureId[];

describe('UF-15f glyph and Fair copy recipes', () => {
  test('fixtures: glyph and Fair copy recipes open their sheets and show the expected testids', async () => {
    for (const id of GLYPH_IDS) expect(fixtureIds(), id).toContain(id);
    const { out, FIXTURES } = await loadAll(GLYPH_IDS);
    for (const r of out) {
      expect(r.why, r.id).toBe('');
      expect(r.screen, r.id).toBe('study');
      expect(r.redirect, r.id).toBeNull();
    }
    // The recipes name the testid that proves each sheet (the last tap waits for it).
    expect(FIXTURES['faircopy-ready'].taps?.at(-1)).toBe('fair-info');
    expect(FIXTURES['glyph-ranking'].taps?.at(-1)).toBe('glyph-ranking');
    expect(FIXTURES['glyph-profiler'].taps?.at(-1)).toBe('glyph-profiler');
    expect(FIXTURES['glyph-settings'].taps?.at(-1)).toBe('glyph-open-count');
    expect(FIXTURES['glyph-revision'].taps?.at(-1)).toBe('revision-editor');
  });

  test('fixtures: the glyph recipes build real state (a proven chain, a folded Glyph with a record)', async () => {
    const r = await import('../../src/app/dev/recipes');
    const ready = r.fairCopyReadyProfile();
    expect(glowCells(ready, 'draughtsman').size).toBeGreaterThan(0);
    expect(ready.glyphs).toEqual([]);
    const p = r.glyphProfile();
    const glyph = p.glyphs[0];
    expect(glyph?.name).toBe('Cashing In');
    expect(glyph && p.glyphRecords[versionKey(glyph.id, glyph.version)]?.casts).toBeGreaterThan(0);
    expect(glyph?.cells.some((c) => canBeOpen(c.rune))).toBe(true);
  });
});

// ── Pack D1 (UF-14): late-state fixtures ─────────────────────────────────────────────────────────
// The fake document "mounts" the testids the CURRENT screens would show for the state the fixture
// built, read through the same view models the screens use (crossroadsView, paperNote, planThreshold,
// the Loot bonus rule). A fixture whose state did not come out as intended therefore never reaches
// `ready`: the loader fails on the missing expect testid.

type Stores = {
  game: Awaited<ReturnType<typeof coldLoad>>['game'];
  router: Awaited<ReturnType<typeof coldLoad>>['router'];
  threshold: Awaited<ReturnType<typeof coldLoad>>['threshold'];
};

async function tripMountedModel({
  game,
  router,
  threshold,
}: Stores): Promise<(id: string) => boolean> {
  const { crossroadsView } = await import('../../src/app/crossroads');
  const { planThreshold } = await import('../../src/app/threshold');
  const { paperNote } = await import('../../src/app/lootviews');
  return (id) => {
    const trip = game.save.trip;
    const { screen } = resolveScreen(
      router.route,
      trip,
      game.wipe,
      game.save.lastTrip,
      game.profile,
    );
    const ids = new Set<string>();
    if (screen === 'study') ids.add('study');
    if (screen === 'threshold') {
      ids.add('threshold');
      const plan = planThreshold(game.profile, router.params.get('d'));
      if (threshold.solved && threshold.district !== null) ids.add('threshold-solved');
      else if (plan.ok) ids.add('threshold-goal').add('threshold-enter');
      else ids.add('threshold-note');
    }
    if (screen === 'wiped') ids.add('wiped');
    if (screen === 'cleared') ids.add('cleared');
    if (screen === 'handover') ids.add('handover').add('handover-page');
    if (screen === 'drawingTable') ids.add('drawing-table');
    if (screen === 'credits') ids.add('credits').add('credits-reel');
    if (screen === 'crossroads' && trip) {
      ids.add('crossroads').add('ways');
      const view = crossroadsView(trip);
      for (const w of view.ways) {
        ids.add(w.testid);
        if (w.warn) ids.add('no-way-home');
      }
      if (view.home) {
        ids.add(view.home.testid);
        if (view.home.disabled) ids.add('no-landing');
      }
    }
    if (screen === 'loot' && trip) {
      ids.add('loot').add('offers').add('picks-left').add('take');
      for (let i = 0; i < trip.offers.length; i++) ids.add(`offer-${i}`);
      // Loot.svelte's bonus rule: a met room bonus leaves more picks than the room's base.
      const bonus = shapeOf(trip.district).bonuses?.[trip.encounter];
      const base = roomsOf(trip)[trip.encounter]?.picks ?? 1;
      if (
        trip.kit?.bonuses.includes(trip.encounter) &&
        bonus?.reward.kind === 'pick' &&
        trip.picksLeft > base
      ) {
        ids.add('bonus-pick');
      }
      const found = game.found;
      if (found && found.seed === trip.seed && found.room === trip.encounter) {
        if (paperNote(found.paper)) ids.add('paper-found');
      }
    }
    return ids.has(id);
  };
}

/** Opens `name` on a cold page and returns the stores once the loader reports it ready. */
async function openFixture(name: string): Promise<{ b: Browser } & Stores> {
  const planted = saveText({ ...newSave(424242), seedCounter: 424242 });
  const b = fakeBrowser(`#/fixture?name=${name}`, planted);
  const stores = await coldLoad(b);
  b.setMounted(await tripMountedModel(stores));
  await ready(b, name);
  return { b, ...stores };
}

describe('UF-14a: trip late states', () => {
  const D1_TRIP = [
    'threshold-canals',
    'threshold-nothing',
    'crossroads-seam',
    'crossroads-span',
    'crossroads-no-way-home',
    'cleared-seam',
    'cleared-lower-seam',
    'loot-three',
    'loot-bonus',
    'loot-paper-found',
  ] as const;

  test('fixtures: trip late states resolve to their screens and show their expected state', async () => {
    const screens: Record<string, string> = {
      'threshold-canals': 'threshold',
      'threshold-nothing': 'threshold',
      'threshold-canals-burnt': 'threshold',
      'crossroads-seam': 'crossroads',
      'crossroads-span': 'crossroads',
      'crossroads-no-way-home': 'crossroads',
      'cleared-seam': 'cleared',
      'cleared-lower-seam': 'cleared',
      'loot-three': 'loot',
      'loot-bonus': 'loot',
      'loot-paper-found': 'loot',
    };
    for (const id of [...D1_TRIP, 'threshold-canals-burnt'] as const) {
      const f = FIXTURES[id];
      const { game, router, threshold } = await openFixture(id);
      // Entered through the router, no redirect, and the intended screen.
      const r = resolveScreen(
        router.route,
        game.save.trip,
        game.wipe,
        game.save.lastTrip,
        game.profile,
      );
      expect(r.redirect, id).toBeNull();
      expect(r.screen, id).toBe(screens[id]);
      expect(f.expect, id).toMatch(/\S/);
      // The semantic state, beyond the screen.
      switch (id) {
        case 'threshold-canals':
          expect(threshold.solved).toBe(false);
          expect(game.profile.city.open).not.toContain('canals');
          break;
        case 'threshold-nothing':
          expect(game.profile.city.open).toContain('canals');
          break;
        case 'crossroads-seam':
          expect(game.save.trip?.district).toBe('seam');
          expect(game.save.trip?.encounter).toBe(0);
          break;
        case 'crossroads-span':
          expect(game.save.trip?.district).toBe('bridges');
          break;
        case 'crossroads-no-way-home':
          expect(game.save.trip?.district).toBe('cartographers');
          break;
        case 'cleared-seam':
          expect(game.save.trip?.district).toBe('seam');
          break;
        case 'cleared-lower-seam':
          expect(game.save.trip?.district).toBe('lowerSeam');
          break;
        case 'loot-three':
          expect(game.save.trip?.offers.map((o) => o.kind)).toEqual(['rune', 'ink', 'key']);
          expect(game.profile.known).not.toContain('fork');
          break;
        case 'loot-bonus':
          expect(game.save.trip?.kit?.bonuses).toEqual([1]);
          break;
        case 'loot-paper-found':
          expect(game.found?.seed).toBe(game.save.trip?.seed);
          break;
        default:
      }
      vi.unstubAllGlobals();
      vi.resetModules();
    }
  }, 60_000);

  test('fixtures: a wrong expected testid fails the loader instead of passing', async () => {
    const planted = saveText({ ...newSave(424242), seedCounter: 424242 });
    const b = fakeBrowser('#/fixture?name=crossroads-seam', planted);
    const stores = await coldLoad(b);
    const model = await tripMountedModel(stores);
    b.setMounted((id) => id !== 'push' && model(id));
    await vi.waitFor(() => expect(b.root.dataset.fixtureState).toBe('failed'), {
      timeout: 8000,
      interval: 20,
    });
    expect(b.root.dataset.fixtureError).toMatch(/"push" never mounted/);
  }, 20_000);

  test('P8: the office fixture reaches the barred room with its desk, letter and three figures', async () => {
    const { router, threshold } = await openFixture('threshold-ink-quarter');
    expect(FIXTURES['threshold-ink-quarter'].taps).toEqual(['threshold-enter']);
    threshold.load(router.params.get('d'));
    expect(threshold.district).toBe('inkQuarter');
    const { render } = await import('svelte/server');
    const { default: Threshold } = await import('../../src/ui/screens/Threshold.svelte');
    const { body } = render(Threshold);
    expect(body).toContain('data-testid="threshold-enter"');
    expect(body).toContain('sorting-desk.webp');
    expect(body).toContain('sealed-letter.webp');
    expect(body).toContain('data-figure="foes/inkQuarter/letter"');
    expect(body.match(/data-figure="units\/shared\//g)).toHaveLength(3);
    expect(body).toContain('data-field="B"');
  });

  test('threshold-canals: the intro and its Enter control render first, with no fight chrome', async () => {
    const f = FIXTURES['threshold-canals'];
    // Preview callers still get the same initial state: the goal line, no solved moment.
    expect(f.expect).toBe('threshold-goal');
    expect(f.taps).toBeUndefined();
    const { game, threshold } = await openFixture('threshold-canals');
    threshold.load('canals');
    expect(threshold.session).not.toBeNull();

    // The real screen, server-rendered before any tap: the intro with its Enter button, and none of
    // the fight chrome (Retry, End turn).
    const { render } = await import('svelte/server');
    const { default: Threshold } = await import('../../src/ui/screens/Threshold.svelte');
    const initial = render(Threshold).body;
    expect(initial).toContain('data-testid="threshold-intro"');
    expect(initial).toContain('data-testid="threshold-enter"');
    expect(initial).toContain('data-testid="threshold-goal"');
    expect(initial).not.toContain('data-testid="threshold-retry"');
    expect(initial).toContain('data-testid="threshold-preview"');
    expect(initial).not.toContain('data-testid="end-turn"');

    expect(game.profile.city.open).not.toContain('canals');
  });

  test('fight-first-beat: a trip fight frozen on the first-time Bolt beat, not a Lab burst card', async () => {
    const f = FIXTURES['fight-first-beat'];
    expect(f.route).toBe('trip');
    expect(f.expect).toBe('readout');
    const { GameStore } = await import('../../src/app/game.svelte');
    const { memoryBackend } = await import('../../src/app/save');
    const game = new GameStore(memoryBackend(), () => 0);
    expect(game.importText(saveText(f.save()))).toBeNull();
    const { threshold } = await import('../../src/app/threshold.svelte');
    f.setup?.(game, { threshold, step: null });
    const session = game.battle;
    if (!session) throw new Error('the fight did not start');
    expect(session.readout?.n).toBe(3);
    expect(session.beat).toEqual({
      kind: 'first',
      name: 'An unobstructed Bolt shot lands on the last tile its line reaches.',
      first: true,
    });
    expect(session.markers.map((m) => m.first)).toContain(true);
    session.skip();
  });
});

describe('UF-14b: wipes', () => {
  test('fixtures: wipe fixtures carry three distinct payloads', async () => {
    const seam = FIXTURES['wiped-seam'].wipe?.();
    const first = FIXTURES['wiped-first-room'].wipe?.();
    const none = FIXTURES['wiped-nothing-lost'].wipe?.();
    const crossed = FIXTURES['wiped-crossed-checkpoint'].wipe?.();
    if (!seam || !first || !none || !crossed) throw new Error('a wipe fixture has no payload');

    // wiped-seam: a two-room run from zero: one cleared, one fell, a lost find, a provable cause.
    expect(seam.rooms?.map((r) => r.result)).toEqual(['cleared', 'fell']);
    expect(seam.lost).toEqual([{ kind: 'rune', rune: 'fork' }]);
    expect(seam.cause).toMatch(/\S/);
    expect(seam.final).toBeDefined();

    // wiped-first-room: a checkpoint start that fell at once: one `fell` line, nothing lost.
    expect(first.rooms?.map((r) => r.result)).toEqual(['fell']);
    expect(first.lost).toEqual([]);
    expect(first.cause).toMatch(/^The party fell in /);
    expect(first.final).toBeDefined();

    // wiped-nothing-lost: the older minimal summary: no rooms, cause or final (See it is hidden).
    expect(none.lost).toEqual([]);
    expect(none.rooms).toBeUndefined();
    expect(none.cause).toBeUndefined();
    expect(none.final).toBeUndefined();

    // wiped-crossed-checkpoint: three rooms cleared past the doorway, then the fall.
    expect(crossed.rooms?.map((r) => r.result)).toEqual(['cleared', 'cleared', 'cleared', 'fell']);
    expect(crossed.final).toBeDefined();

    // Distinct: no two payloads tell the same story.
    const shapes = [seam, first, none, crossed].map((w) =>
      JSON.stringify({
        rooms: w.rooms?.length ?? null,
        lost: w.lost.length,
        cause: w.cause ?? null,
        at: w.encounter,
      }),
    );
    expect(new Set(shapes).size).toBe(4);
  }, 30_000);

  test('fixtures: wiped fixtures resolve to the Wiped screen from memory, not from the save', async () => {
    for (const id of [
      'wiped-seam',
      'wiped-first-room',
      'wiped-crossed-checkpoint',
      'wiped-nothing-lost',
    ] as const) {
      const f = FIXTURES[id];
      expect(f.save().trip, id).toBeNull();
      const { game, router } = await openFixture(id);
      expect(game.wipe, id).not.toBeNull();
      expect(game.wipe?.encounter, id).toBe(f.wipe?.().encounter);
      const r = resolveScreen(
        router.route,
        game.save.trip,
        game.wipe,
        game.save.lastTrip,
        game.profile,
      );
      expect(r, id).toEqual({ screen: 'wiped', redirect: null });
      vi.unstubAllGlobals();
      vi.resetModules();
    }
  }, 60_000);
});

describe('UF-14c: ending states', () => {
  test('fixtures: ending states resolve', async () => {
    // The engine barrel first: the district modules have an import cycle that needs this order.
    await import('$engine');
    const { ownerDoor } = await import('$engine/door');
    const { endingOf } = await import('$engine/drawing');
    const { APPRENTICE_IDS } = await import('$data');
    const expected = {
      'drawing-blank': { screen: 'drawingTable', handover: true },
      'drawing-two-inked': { screen: 'drawingTable', handover: true },
      'handover-ready': { screen: 'handover', handover: false },
      'credits-full': { screen: 'credits', handover: true },
    } as const;
    for (const id of Object.keys(expected) as (keyof typeof expected)[]) {
      const { game, router } = await openFixture(id);
      const p = game.profile;
      const r = resolveScreen(router.route, game.save.trip, game.wipe, game.save.lastTrip, p);
      // The late profile: the owner's door open, the Cartographers' heart cleared.
      expect(r, id).toEqual({ screen: expected[id].screen, redirect: null });
      expect(ownerDoor(p), id).toBe('open');
      expect(p.city.hearts, id).toContain('cartographers');
      expect(endingOf(p).handover, id).toBe(expected[id].handover);
      if (id === 'drawing-blank') expect(p.drawings ?? [], id).toEqual([]);
      if (id === 'drawing-two-inked') {
        expect(
          p.drawings?.filter((d) => d !== null).map((d) => d?.name),
          id,
        ).toEqual(['Plain Seam', 'The wet room']);
      }
      if (id === 'credits-full')
        expect(p.household.members, id).toHaveLength(APPRENTICE_IDS.length);
      vi.unstubAllGlobals();
      vi.resetModules();
    }
  }, 60_000);
});
