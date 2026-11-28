import type { LineId, MemberId } from '$data';
import type { CodexRow, CompiledLattice, GlyphLibrary, InventionLibrary, Lattice } from '$engine';
import type { ShelfSlot } from '../../../app/study';

/** FT-D11. What the pocket notebook is given: plain views, never the store, so it can mount anywhere. */

export interface ApprenticeView {
  id: MemberId;
  name: string;
}

/** One seat's notebook page, as the read-only lattice needs it. */
export interface PageView {
  member: MemberId;
  lattice: Lattice;
  compiled: CompiledLattice;
  slots: ShelfSlot[];
  capacity: number;
  inventions: InventionLibrary;
  glyphs: GlyphLibrary;
  witnessed: readonly LineId[];
}

/** One action's lines: the numbers are the step markers on the board. */
export interface PocketLogAction {
  actionId: number;
  round: number;
  steps: { n: number; text: string }[];
}

/** Field notes, newest action first. */
export interface PocketLog {
  actions: PocketLogAction[];
}

/**
 * What this household has discovered: the Codex rows (each says whether it is known) and the
 * fine-print reader. Search and recent read `rows` known-only, so an unseen name never leaks.
 */
export interface DiscoveryFilter {
  rows: readonly CodexRow[];
  lineText: (id: LineId) => string;
}

export interface PocketSource {
  party: ApprenticeView[];
  /** One per seat, in party order. */
  pages: PageView[];
  /** null outside combat: the Log tab shows "Nothing yet". */
  log: PocketLog | null;
  known: DiscoveryFilter;
}

export type PocketContext = 'fight' | 'trip' | 'field';
export type PocketTab = 'lattices' | 'log' | 'codex';
