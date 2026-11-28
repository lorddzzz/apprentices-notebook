import type { TripRecap } from '$engine';
import { namedTitle } from './describe';

/**
 * UH-D9. What the homecoming page writes where. Gold is for verified firsts only: the codex ids
 * the trip found for the first time (`stats.discoveries`). A repeated "Nearly proven" (`proof`)
 * and the biggest chain are progress, not firsts, so they go in the plain ledger.
 */

export interface NoteLine {
  kind: string;
  title: string;
  text: string;
}

export interface HomecomingLines<T extends NoteLine> {
  /** The gold bar, one line per verified first, in the order found. */
  firsts: string[];
  /** `chain` and `proof` lines for the plain ledger. */
  ledgerNotes: T[];
  /** The owner's reply (the margin answered), shown in script. */
  reply: string | null;
  /** Everything else (joined, heard), plain notes above the ledger. */
  notes: T[];
}

export function homecomingLines<T extends NoteLine>(
  recap: TripRecap,
  lines: readonly T[],
): HomecomingLines<T> {
  const firsts = recap.stats.discoveries.map(
    (id) => `${namedTitle(id)} was seen for the first time.`,
  );
  const ledgerNotes = lines.filter((l) => l.kind === 'chain' || l.kind === 'proof');
  const reply = lines.find((l) => l.kind === 'answered')?.text ?? null;
  const notes = lines.filter(
    (l) =>
      l.kind !== 'chain' && l.kind !== 'proof' && l.kind !== 'discovery' && l.kind !== 'answered',
  );
  return { firsts, ledgerNotes, reply, notes };
}
