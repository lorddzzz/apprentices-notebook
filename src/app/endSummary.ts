import { type BattleState, type GameEvent, type LootItem, namedIn } from '$engine';
import { lootName, namedTitle } from './describe';
import { wipeCause } from './tripUx';

/**
 * What the end overlay may say beyond the result (FT-23). Every field is optional and a missing
 * one is left out. Derived from the finished battle, its log and the save as they are **before**
 * `finishBattle` closes the trip, never from the save after it.
 */
export interface EndSummary {
  /** One field-note line. */
  note?: string;
  /** What the party carries (trip loot); on a loss it is what the wipe takes. */
  carried?: readonly string[];
  /** Named results this fight taught that the notebook did not have yet. */
  firsts?: readonly string[];
  /** What decided the fight: the last blow on a win, the fatal hit on a loss. */
  decided?: string;
}

export interface EndSummaryInput {
  state: BattleState;
  log: readonly GameEvent[];
  /** The trip's pending loot; none in the Lab. */
  carried?: readonly LootItem[];
  /** Named results the notebook already holds; none = nothing is known (the Lab). */
  known?: readonly string[];
}

/** The foe's last wound: the log's last damage to a non-member. */
function lastBlow(log: readonly GameEvent[]): string | null {
  const hit = log.findLast((e) => e.type === 'damage' && !e.target.member);
  return hit?.type === 'damage' ? `The last blow: ${hit.source} on ${hit.target.name}.` : null;
}

export function endSummaryFor(input: EndSummaryInput): EndSummary | null {
  const { state, log, carried = [], known = [] } = input;
  if (state.phase !== 'won' && state.phase !== 'lost') return null;
  const lost = state.phase === 'lost';
  const firsts = namedIn(log)
    .filter((id) => !known.includes(id))
    .map(namedTitle);
  const decided = lost
    ? log.some((e) => e.type === 'lost')
      ? wipeCause(state, log)
      : null
    : lastBlow(log);
  return {
    note: lost ? `Fell on round ${state.round}.` : `Won on round ${state.round}.`,
    ...(carried.length ? { carried: carried.map(lootName) } : {}),
    ...(firsts.length ? { firsts } : {}),
    ...(decided ? { decided } : {}),
  };
}
