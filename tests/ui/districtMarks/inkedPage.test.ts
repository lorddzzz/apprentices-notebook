import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import type { DistrictId, Drawing, MasterId } from '$data';
import { type BattleState, beginEncounter, type Profile, startTrip, type Trip } from '$engine';
import { inkRoom, parseInkedState } from '$engine/drawing';
import { bannersFor } from '$ui/districts';
import DistrictBanners from '$ui/districts/DistrictBanners.svelte';
import { FIXTURE_DRAWINGS, fullHousehold } from '../../drawing/fixtures';
import { type Allowlist, expectMarksWithin } from './harness';

/**
 * UD-2 skeleton (Pack 0), owned by this district's pack from here on. The allowlist is this
 * district's current decorative offences, written down so the rule is enforced today; the pack
 * removes entries as it restyles, until the constant is empty. Tactical files are never listed.
 */
const DIR = 'inkedPage';
const ALLOWED: Allowlist = {};
const TACTICAL: readonly string[] = [];

describe(`${DIR}: decorative marks`, () => {
  test('break no rule outside the allowlist, and the allowlist has no stale entry', () => {
    expectMarksWithin(DIR, ALLOWED, TACTICAL);
  });
});

/**
 * UD-15 / UD-15b: a borrowed heart keeps its visual tell. A drawn page's trip is `inkedPage`, so the
 * banner slot (`bannersFor(trip.district)`) used to filter every authored district's banners out;
 * the heart's rule then played with its tell hidden. The sources of the tells today:
 * - marginalia: `seam` CycleBanner (`cycle-strip`), a banner from the battle alone;
 * - postmaster: `inkQuarter` ClockBanner (`clock-banner`), from the battle and its log;
 * - carillonneur: `foundry` TuneBanner (`tune-banner`), from the battle alone;
 * - bath steward: `bathhouses` BoilBanner (`boil-banner`), silent until the next round would boil
 *   (its steam and harm ring are board marks, drawn from the global lookups);
 * - signed terms (the lent terms shape): `inkQuarter` TermBanner (`term-banner`), from the trip's
 *   kit state, which a drawn trip nests one level down;
 * - the other hearts' tells (warden's collapse, lamplighter's current, registrar's pencil) are board
 *   layers and pieces, which resolve through the global lookups and never filtered by district.
 */
const INKED: DistrictId = 'inkedPage';
const base = FIXTURE_DRAWINGS[0] as Drawing;
const NEEDS_RULE: Partial<Record<MasterId, string>> = {
  postmaster: 'inkQuarter:writs',
  carillonneur: 'foundry:bells',
};

function drawnHeart(heart: MasterId, shape = 'plain'): { p: Profile; trip: Trip } {
  const rule = NEEDS_RULE[heart] ?? null;
  const d = { ...base, heart, shape, rule, length: 3 } as Drawing;
  const p0 = fullHousehold();
  const p: Profile = {
    ...p0,
    drawings: [d, null, null],
    city: { ...p0.city, open: [...new Set([...p0.city.open, INKED])] },
  };
  const trip = inkRoom(p, { ...startTrip(p, 5, INKED, { page: 0 }), encounter: 2 });
  return { p, trip };
}

function bannersOn(
  heart: MasterId,
  shape?: string,
  tweak?: (t: Trip) => Trip,
  stage?: (b: BattleState) => void,
): string {
  const { p, trip } = drawnHeart(heart, shape);
  const t = tweak ? tweak(trip) : trip;
  const { state } = beginEncounter(p, t);
  stage?.(state);
  return render(DistrictBanners, { props: { battle: state, trip: t, log: [] } }).body;
}

describe('UD-15b: a lent heart keeps its tell on a drawn page', () => {
  test.each([
    ['marginalia', 'cycle-strip'],
    ['carillonneur', 'tune-banner'],
  ] as const)('the %s heart shows %s', (heart, testid) => {
    expect(bannersOn(heart)).toContain(`data-testid="${testid}"`);
  });

  test('the postmaster heart shows clock-banner once his writ is served', () => {
    const writ = { by: 'postmaster', seal: 'seal', stamp: { x: 1, y: 1 }, served: 1, deadline: 4 };
    const html = bannersOn('postmaster', undefined, undefined, (b) => {
      b.rules = { ...b.rules, 'inkQuarter:clock': { writ, stagger: [], ready: {} } };
    });
    expect(html).toContain('data-testid="clock-banner"');
  });

  test('a signed term of the lent terms shape shows its banner', () => {
    const html = bannersOn('marginalia', 'inkQuarter:terms', (t) => {
      const own = parseInkedState(t.kit?.state);
      const term = { id: 't1', def: 'inkQuarter:term-wax', signedAt: 0, status: 'open' };
      return t.kit
        ? { ...t, kit: { ...t.kit, state: { ...own, inner: { terms: [term] } } } as never }
        : t;
    });
    expect(html).toContain('data-testid="term-banner"');
  });

  test('both lending districts draw every district banner; an authored district keeps only its own', () => {
    const all = bannersFor(undefined);
    expect(bannersFor('inkedPage')).toEqual(all);
    expect(bannersFor('lowerSeam')).toEqual(all);
    expect(bannersFor('canals')).toEqual([]);
    expect(bannersFor('seam').length).toBe(1);
  });
});
