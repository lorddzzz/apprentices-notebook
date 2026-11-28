import type { MemberId } from '$data';
import { forgetView } from '../../../app/latticeViewport';
import type { ApprenticeView, PageView, PocketTab } from './pocketTypes';

/**
 * FT-24 / FT-D11. The pocket notebook's own state: open or closed, tab, seat, Codex search and
 * recent, and a view memory per page that is separate from the Study's (its own session keys).
 * It holds no game state and writes nothing to the save: a reload starts it afresh.
 *
 * Export for UT's integration task (UT-4/7/8 trip headers, mounted after FT's pocket merged) and
 * for any other header: make one `new PocketController()` per screen, give `PocketButton` an
 * `onclick={() => controller.toggle()}`, and mount
 * `<PocketSheet {controller} context="trip" primaryLabel="Back to the road" source={pocketSourceFor(profile, null)} doorway={...} onclose={...} />`.
 * `pocketSourceFor(profile, log | null)` (`pocketSource.ts`) builds the source; pass `doorway`
 * only while the trip is in `doorway`. Both live in `src/ui/components/pocket/`.
 */

export const POCKET_RECENT_MAX = 5;

let nextSession = 0;

export class PocketController {
  isOpen = $state(false);
  tab = $state<PocketTab>('lattices');
  /** The open seat's page; null = the first. */
  seat = $state<MemberId | null>(null);
  /** The Codex tab: the search text, the open entry's id and the entries read lately (newest first). */
  query = $state('');
  entry = $state<string | null>(null);
  recent = $state<string[]>([]);

  private readonly views = new Set<string>();
  private readonly session = ++nextSession;

  open(tab?: PocketTab): void {
    if (tab) this.tab = tab;
    this.isOpen = true;
  }

  close(): void {
    this.isOpen = false;
  }

  toggle(): void {
    this.isOpen = !this.isOpen;
  }

  setTab(tab: PocketTab): void {
    this.tab = tab;
  }

  selectSeat(member: MemberId): void {
    this.seat = member;
  }

  /** The seat whose page shows: the chosen one if it is still in the party, else the first. */
  seatOf(party: readonly ApprenticeView[]): MemberId | null {
    const chosen = party.find((p) => p.id === this.seat);
    return (chosen ?? party[0])?.id ?? null;
  }

  page(pages: readonly PageView[], party: readonly ApprenticeView[]): PageView | null {
    const seat = this.seatOf(party);
    return pages.find((p) => p.member === seat) ?? null;
  }

  /** The viewport memory key of a seat's page: never the Study's `study:`/`doorway:` keys. */
  sessionKey(member: MemberId): string {
    const key = `pocket:${this.session}:${member}`;
    this.views.add(key);
    return key;
  }

  read(id: string): void {
    this.entry = id;
    this.recent = [id, ...this.recent.filter((r) => r !== id)].slice(0, POCKET_RECENT_MAX);
  }

  /** Forgets the page cameras; the screen calls it when it goes away for good. */
  dispose(): void {
    for (const key of this.views) forgetView(key);
    this.views.clear();
  }
}
