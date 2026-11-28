import { render } from 'svelte/server';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { codexView, newProfile, parseLattice } from '$engine';
import { FIXTURES } from '../../src/app/dev/fixtures';
import { midProfile } from '../../src/app/dev/recipes';
import { framePage, worldToScreen } from '../../src/app/latticeViewport';
import { bindLatticePan } from '../../src/ui/attach/latticePan';
import { latticeGestures } from '../../src/ui/components/lattice/latticeGestures';
import PocketSheet from '../../src/ui/components/pocket/PocketSheet.svelte';
import { PocketController } from '../../src/ui/components/pocket/pocketController.svelte';
import { pocketSourceFor, searchCodex } from '../../src/ui/components/pocket/pocketSource';
import type { PocketTab } from '../../src/ui/components/pocket/pocketTypes';

const noop = () => {};

function sheet(
  tab: PocketTab,
  opts: {
    profile?: ReturnType<typeof midProfile>;
    log?: Parameters<typeof pocketSourceFor>[1];
    doorway?: { open: () => void } | null;
    query?: string;
    open?: boolean;
  } = {},
): string {
  const controller = new PocketController();
  controller.open(tab);
  if (opts.query) controller.query = opts.query;
  return render(PocketSheet, {
    props: {
      controller,
      context: 'fight',
      primaryLabel: 'Back to the fight',
      source: pocketSourceFor(opts.profile ?? midProfile(), opts.log ?? null),
      doorway: opts.doorway ?? null,
      onclose: noop,
      open: opts.open,
    },
  }).body;
}

describe('the sheet', () => {
  test('a closed sheet draws nothing; open it shows the three tabs and the primary', () => {
    expect(sheet('log', { open: false })).not.toContain('pocket-sheet');
    const body = sheet('log');
    for (const id of ['lattices', 'log', 'codex']) {
      expect(body).toContain(`data-testid="pocket-tab-${id}"`);
    }
    expect(body).toContain('Back to the fight');
    expect(body).toContain('role="dialog"');
  });

  test('empty log outside combat', () => {
    const body = sheet('log', { log: null });
    expect(body).toContain('data-testid="pocket-log-empty"');
    expect(body).toContain('Nothing yet');
  });

  test('the log shows each line with its step number', () => {
    const body = sheet('log', {
      log: [
        { n: 1, text: 'Pell casts Bolt', actionId: 0, round: 1 },
        { n: 2, text: 'The dummy is struck', actionId: 0, round: 1 },
      ] as never,
    });
    expect(body).toContain('data-n="1"');
    expect(body).toContain('Pell casts Bolt');
    expect(body.indexOf('data-n="1"')).toBeLessThan(body.indexOf('data-n="2"'));
  });
});

describe('the lattices tab', () => {
  const size = { width: 355, height: 300 };
  const pointer = (type: string, x = 0, y = 0): Event =>
    Object.assign(new Event(type, { cancelable: true }), {
      clientX: x,
      clientY: y,
      pointerId: 1,
      button: 0,
    });

  test('read-only in a fight (tap, hold, Erase, keyboard do nothing)', () => {
    vi.useFakeTimers();
    try {
      const body = sheet('lattices');
      // The editor is the read-only one: no shelf, drawer, Erase, Fair copy or ink pot.
      for (const id of ['drawer-pull', 'shelf', 'fair-mode', 'tab-runes', 'erase']) {
        expect(body).not.toContain(`data-testid="${id}"`);
      }
      expect(body).not.toContain('class="inkfloat');
      for (const id of ['editor', 'lattice-viewport'])
        expect(body).toContain(`data-testid="${id}"`);
      // The gestures it is given: tap, hold and keyboard reach no socket, a drag still pans.
      let view = framePage([], size);
      const onCellTap = vi.fn();
      const onCellHold = vi.fn();
      const g = latticeGestures({
        readonly: () => true,
        view: () => view,
        size: () => size,
        update: (next) => {
          view = next;
        },
        point: (c) => c,
        hit: () => '3,4',
        onCellTap,
        onCellHold,
      });
      const el = Object.assign(new EventTarget(), {
        setPointerCapture: noop,
        releasePointerCapture: noop,
      });
      bindLatticePan(el, g.options, new EventTarget());
      el.dispatchEvent(pointer('pointerdown', 100, 100));
      el.dispatchEvent(pointer('pointerup', 100, 100));
      el.dispatchEvent(pointer('pointerdown', 100, 100));
      vi.advanceTimersByTime(900);
      el.dispatchEvent(pointer('pointerup', 100, 100));
      g.activate({ x: 1, y: 1 });
      expect(onCellTap).not.toHaveBeenCalled();
      expect(onCellHold).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  test('no Open in the Study outside a doorway', () => {
    expect(sheet('lattices')).not.toContain('pocket-open-study');
    expect(sheet('lattices', { doorway: null })).not.toContain('Open in the Study');
  });

  test('Open in the Study shows in a doorway', () => {
    const body = sheet('lattices', { doorway: { open: noop } });
    expect(body).toContain('data-testid="pocket-open-study"');
    expect(body).toContain('Open in the Study');
  });

  test('browsing causes zero mutation', () => {
    const profile = midProfile();
    const before = JSON.stringify(profile);
    const source = pocketSourceFor(profile, null);
    for (const tab of ['lattices', 'log', 'codex'] as const) sheet(tab, { profile });
    searchCodex(source.known, 'bolt');
    expect(JSON.stringify(profile)).toBe(before);
  });

  test('the page fits a 351 px sheet body: every cell of a page lands inside the width', () => {
    const lattice = parseLattice('Bolt> Ink Spark Oil Shove Strike');
    const cells = lattice.runes.map((r) => ({ x: r.at.x, y: r.at.y }));
    const frame = { width: 351, height: 300 };
    const view = framePage(cells, frame, true);
    for (const c of cells) {
      const p = worldToScreen(view, c);
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x + view.pitch).toBeLessThanOrEqual(frame.width + 0.5);
    }
  });
});

describe('the Codex tab', () => {
  test('unseen names never appear in search', () => {
    const profile = newProfile();
    const rows = codexView(profile);
    const unseen = rows.filter((r) => !r.known);
    expect(unseen.length).toBeGreaterThan(3);
    const source = pocketSourceFor(profile, null);
    for (const r of unseen) {
      // Searching an unseen entry's own title, or a word of its headline, finds nothing of it.
      expect(searchCodex(source.known, r.entry.title).map((x) => x.entry.id)).not.toContain(
        r.entry.id,
      );
      // The search box echoes what was typed (the player's own text): that attribute is not a leak.
      const body = sheet('codex', { profile, query: r.entry.title }).replace(/value="[^"]*"/, '');
      expect(body).not.toContain(r.entry.title);
      // Nor does the browse list name it: an unseen entry is the Unseen chip.
      expect(sheet('codex', { profile })).not.toContain(`>${r.entry.title}<`);
    }
    expect(sheet('codex', { profile })).toContain('???');
  });

  test('a known entry is found by name', () => {
    const profile = midProfile();
    const known = codexView(profile).find((r) => r.known);
    expect(known).toBeDefined();
    const title = known?.entry.title ?? '';
    const found = searchCodex(pocketSourceFor(profile, null).known, title);
    expect(found.map((r) => r.entry.id)).toContain(known?.entry.id);
    expect(sheet('codex', { profile, query: title })).toContain(title);
  });
});

describe('the fixtures', () => {
  beforeEach(() => undefined);
  afterEach(() => undefined);
  test('pocket-sheet opens from the fight header, pocket-doorway from the field header', () => {
    expect(FIXTURES['pocket-sheet'].taps).toEqual(['pocket']);
    expect(FIXTURES['pocket-doorway'].expect).toBe('field-header');
    expect(FIXTURES['pocket-doorway'].taps).toEqual(['pocket-button']);
  });
});
