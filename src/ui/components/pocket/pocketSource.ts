import { APPRENTICES, type MemberId } from '$data';
import {
  type CodexRow,
  codexView,
  compiledFor,
  glyphLibrary,
  inventionLibrary,
  latticeOf,
  type Profile,
  tripParty,
} from '$engine';
import { lineTextFor } from '../../../app/bench';
import type { LogStep } from '../../../app/playback';
import { profileShelf } from '../../../app/study';
import type { DiscoveryFilter, PageView, PocketLog, PocketSource } from './pocketTypes';

/** Pure builders for the pocket's source. Nothing here writes: the pocket only reads. */

/** One seat's page, from the profile it is shown with (the doorway's draft, or the save's). */
export function pageViewOf(profile: Profile, member: MemberId): PageView {
  return {
    member,
    lattice: latticeOf(profile, member),
    compiled: compiledFor(profile, member),
    slots: profileShelf(profile, member),
    capacity: profile.ink,
    inventions: inventionLibrary(profile),
    glyphs: glyphLibrary(profile),
    witnessed: profile.witnessed,
  };
}

export function discoveryOf(profile: Profile): DiscoveryFilter {
  return { rows: codexView(profile), lineText: (id) => lineTextFor(profile, id) };
}

/**
 * Field notes from the single projection (`BattleSession.projectedLog`): grouped by the action
 * that caused them, newest action first, each line with its step number `n` (the same number the
 * board's marker carries, because both come from the one batch projection).
 */
export function pocketLogOf(steps: readonly LogStep[]): PocketLog {
  const actions: PocketLog['actions'] = [];
  for (const s of steps) {
    if (s.text === '') continue;
    let a = actions.at(-1);
    if (!a || a.actionId !== s.actionId) {
      a = { actionId: s.actionId, round: s.round, steps: [] };
      actions.push(a);
    }
    a.steps.push({ n: s.n, text: s.text });
  }
  return { actions: actions.reverse() };
}

/**
 * The source for a screen. `log` is the live fight's projection in combat and null elsewhere.
 * `profile` is what the player is looking at (a doorway's draft included).
 */
export function pocketSourceFor(profile: Profile, log: readonly LogStep[] | null): PocketSource {
  const ids = tripParty(profile);
  return {
    party: ids.map((id) => ({ id, name: APPRENTICES[id].name })),
    pages: ids.map((id) => pageViewOf(profile, id)),
    log: log === null ? null : pocketLogOf(log),
    known: discoveryOf(profile),
  };
}

/** Known entries whose title or headline contains the query. Unseen rows are never searched. */
export function searchCodex(filter: DiscoveryFilter, query: string): CodexRow[] {
  const q = query.trim().toLowerCase();
  if (q === '') return [];
  return filter.rows.filter(
    (r) =>
      r.known &&
      (r.entry.title.toLowerCase().includes(q) || r.entry.text.toLowerCase().includes(q)),
  );
}
