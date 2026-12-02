# UX device review 1 (2026-12-02)

The player's first real-device pass (iPhone, 10 screenshots, some annotated with red marks). Findings come from the screenshots plus a read of the code; the causes marked **(code)** were confirmed in source, the rest are from the screenshots only and need a phone-size check by the worker. Rules, content and balance stay frozen. Part of BL-135.

## Findings

Priority: **P0** a visible bug or broken layout, **P1** clear polish defect, **P2** design question or larger redo (parked, not built in this round).

| # | Screen | Issue | Cause / fix | Pri | Pack |
|---|---|---|---|---|---|
| 1 | Trip page (screenshot 10) | The "A first for the notebook" card, the "A new page of the map" card and "The ledger" print on top of each other: the first lines of a list strike through the card above, "Conduct…" and "Shackle…" overprint "THE LEDGER" | **(code)** `.mid` is a column flex box with `overflow-y: auto`; its children keep the default `flex-shrink: 1`, and the `.firsts` button has `min-height: var(--tap)`, so it shrinks to 44 px while its `<ul>` overflows. Fix: `.mid > :global(*) { flex-shrink: 0 }` (Loot already does this) | P0 | A |
| 2 | Study, all states (1, 2, 5) | A cream band about 35 px high under the door and under the empty desk, so the desk looks cut off above the home indicator | **(code)** `main` in `App.svelte` has the parchment background and pads `--safe-bottom`; `.study` is `height: 100%` and ends above the padding. Fix: give `main` the Study's wood while the Study is shown (for example `main:has(> .study)`), or paint the safe areas per world | P0 | A |
| 3 | Fight, party cards (7, 8) | Status line clipped at the bottom: "In danger", "Moved · Acted", and "Act ready" reads "Act readv" (descender of the y cut off) | **(code)** `.card` is 56 px tall with two 18 px rows, a 1.2-line status, 3 px padding and 2 px borders: about 62 px of content in 56 px, and the status has `overflow: hidden`. Fix: card height 64 px with status `line-height` 1.35; the board has spare height | P0 | A |
| 4 | Loot (6, marked "vs") | The three rune offers use three different art styles: Steam shows a generic painted blank page, Brass a round coin glyph, Bend a square glyph. The page says nothing about which rune it is. The NEW ribbon also sits on the art | **(code)** `ART_KINDS` picks `finds/shared/rune-a` or `-b` by a hash of the item, and only `-a` ever shipped, so about half the offers fall back to vector. Fix: every rune and method offer draws the painted page plate with its own glyph on it; drop the `a`/`b` alternation; move the ribbon clear of the art | P0 | A |
| 5 | Study lattice (1, 2, 5) | Left and right columns of cells are cut in half at the page edge (marked), the lighter inner "page" rectangle does not line up with the grid, and a purple strip shows at the far left edge | Page frame, grid viewport and the inner page rectangle use different bounds. Fix: the viewport snaps to whole cells at Fit and at rest (or fades the clip with a proper inset); the paper rectangle covers the whole grid | P1 | B |
| 6 | Study seat tabs (1) | The tab text "6 · 3" is cut at the bottom and the torn page edge runs over the tab bottoms (marked on Joost and "+") | Tab height is too small for two lines and the page overlaps the tab row. Fix: a taller tab (44 px minimum) with its own space above the page | P1 | B |
| 7 | Study and Pocket lattice (2, 5, 4) | Connector arrows run over the rune labels: "B▼LT", "I▼K", "O▼L" | Arrows draw above the label chips. Fix: labels draw above arrows, or the arrow stops short of the label | P1 | B |
| 8 | Study, drawer open (2) | The drawer covers half the lattice and about 190 px of bare wood is left below it; the shelf rows (Source / Action / Kind) are small; struck-through counts "~~2~~ 1" read as a typo | Drawer height vs. the page. Fix: the open drawer takes the freed Door space, or the shelf shrinks to fit; show one count ("1 left of 2"); keep the lattice visible above the drawer | P1 | B |
| 9 | Study, drawer at rest (1, marked) | The rune tray: the lip covers the bottom of the tiles, the count labels sit on the lip, and the eighth tile is cut at the right edge with no padding | RuneShelf layout. Fix: tray padding, 16 px right inset, counts inside the tile | P1 | B |
| 10 | Study spell strip (1, 5, marked) | The purple ribbon's curled left end and swallowtail overlap the chips and the charge pips; the "Strike" detail icon is dark on purple and nearly invisible; the detail text is low contrast | **(code)** `spell-strip` is a nine-slice with 32/48/32/48 slices and the ribbon tails are inside the slices. Fix: a new plate without tails (Codex art task C), then chip and text contrast on top of it | P1 | C, then orchestrator |
| 11 | Pocket notebook (4) | The lattice shows only a part of the chain (Spark cut off) with no Fit applied; rune tiles are rounded squares with colour fills, where the Study uses round medallions; the Pell/Joost tabs differ in height; the toolbar bar is mostly empty | Pocket uses the `notebook` rendering of the grid. Fix: Fit on open, same medallion style as the Study, equal tabs | P1 | B |
| 12 | Fight board (7, 8) | Move dots are dark blue on dark green and barely visible; the top-row figure's hat covers the column letter; the row letters are faint | **(code)** `--overlay-reach` is `rgba(47,79,111,0.35)` with a slate stroke. Fix: add a light halo ring under the stroke and raise the fill, keeping the overlay flat and unthemed; draw column letters with a paint-order outline | P1 | D |
| 13 | Bench (9, marked) | The swatch palette shows two and a half rows and clips the third mid-tile though 170 px of room is free below; the disabled Trial button is darker and heavier than the live Clear; the palette's icons are unlabelled | **(code)** `.swatches` `max-height: 110px` by design. Fix: show all rows when room allows; the disabled button lighter than the enabled ones. Labels for the swatches are a design question (P2) | P1 | D |
| 14 | Set-out sheet (3) | The spells are one long sentence per apprentice ("Bolt → Ink → Spark (5 charges); Bolt → …") that wraps mid-chain | Fix: one line per spell with the chain on its own row and the charges at the right; no new data | P1 | D |
| 15 | Study ink pot (5) | "8 +2 / 8" reads as 10 of 8 | Fix: show "8 / 8" and the pending cost as a separate "−2" chip | P2 | not built |
| 16 | Fight layout (7, 8) | The board sits at different heights in room 1 and room 2 and leaves up to 150 px dead above the party strip | Board vertical anchoring; changes the Fight budget. Needs a design look | P2 | not built |
| 17 | Bench (9) | The swatch glyphs (D, R, B, F, !, &, $, ///, ●, ~, flame, ■, ◎, ⊚, ≡) and the lowercase "r" token have no legend | Needs a legend or labels: a design round | P2 | not built |
| 18 | Trip page (10) | The hero is the plain Study picture for the Seam; the homecoming scene should take a district tint | Art question (BL-136 family) | P2 | not built |
| 19 | Map and Pocket header (4) | A tall dark gap above the header and the title "The owner's map of Halv…" is truncated | Needs a map-screen look at 375×812 | P2 | not built |

## Packs

All Claude packs: Sonnet 5.5 high, Tandem Git worker, phone check at 375×812 (`pnpm dev` on the named port), Svelte autofixer on each changed component, `pnpm check:fast` before the last commit. The art pack runs on Codex.

| Pack | Findings | Owns |
|---|---|---|
| A · Bugs | 1, 2, 3, 4 | `src/ui/screens/TripPage.svelte`, `src/ui/components/home/HomecomingFirsts.svelte`, `src/app/App.svelte`, `src/ui/components/battle/PartyStrip.svelte`, `src/ui/components/trip/OfferCard.svelte` and the tests that pin them |
| B · Study and Pocket lattice | 5, 6, 7, 8, 9, 11 | `src/ui/components/lattice/*`, `src/ui/screens/Study.svelte`, `src/ui/components/pocket/*`, the tests that pin them |
| C · Art, spell-strip v2 | 10 | `art-src/ui-plates/home/spell-strip*`, `src/assets/art/ui-plates/home/spell-strip.webp`, `art-src/MASTERS.json` (append) |
| D · Fight, Bench, Set-out | 12, 13, 14 | `src/ui/components/board/HighlightLayer.svelte`, `BattleBoard.svelte` (labels only), `src/ui/components/bench/SubjectSwatches.svelte`, `src/ui/screens/Bench.svelte`, `src/ui/components/map/SetOutSheet.svelte`, the tests that pin them |

Packs A, B and D own disjoint files. Pack C owns only art. The strip's content (chips, detail text, pips) is finished by the orchestrator after C merges, because it depends on the new plate.

## State

Evidence is in `docs/plans/ux-program-evidence/device-review-1/` (`a-`, `b-`, `c-`, `d-` prefixes).

| Pack | Findings | Commit on `main` | Model / returns | Notes |
|---|---|---|---|---|
| C art | 10 | `c432a13`, then `DR1-C2` (strip text is ink) | Codex Sol 6.2 medium / 0 | Master re-uploaded, remote SHA-256 matched `c58cbda1…`. The old master at the same key is overwritten |
| A bugs | 1, 2, 3, 4 | `ca2059c` | Sonnet high / 0 | `FIGHT_BUDGET.stack` 200 → 208; Study safe-area wood checked with an emulated 34 px inset only |
| D fight, Bench, Set-out | 12, 13, 14 | `94c3881` | Sonnet high / 0 | Last Set-out tweak had no screenshot; greyscale check not run |
| B Study and Pocket | 5, 6, 7, 8, 9, 11 | `e1a06c8` | Sonnet high / 0 | Headless Chrome (Preview approval did not register); autofixer only on two files; pocket seen with a 3-rune chain only |

**Not verified on a device:** every item. Screenshots are browser captures at 375×812; the real iPhone (safe areas, touch, the bottom band) is the player's next check.

## Follow-ups found while reviewing

| # | Item | Pri |
|---|---|---|
| 20 | Loot status panel reads "CLEARED I / 4 · O FINDS": small-caps numerals make 0 look like the letter O and 1 like I | P1 |
| 21 | Lampwater (5×9): the header strip hides columns A–C | P1 |
| 22 | Pocket notebook: with three seats the tabs show icons only (names dropped) | P2 |
| 23 | `page-frame` art has a bookmark ribbon that was stretched down the left edge (hidden in code now); redraw without it | P2 |
| 24 | Fixtures wanted: a trip page with several firsts, a late-profile Bench, a two-spell Set-out party, a doorway Study | P2 |
