# Pack G: handwriting fit audit, Loot digits, Lampwater labels (2026-12-03)

Tandem Preview, Chromium 153, `pnpm dev` on this branch (`build/pack-g`), phone preset 375×812 (touch, DPR 3) and a custom 360×780. States come from `#/fixture?name=…` on a fresh page load. Screenshots sit next to this file with the `g-` prefix.

## Handwriting audit: every surface, 375×812 and 360 wide

The audit lists 19 rows (3 are RuneGlyph, 16 others). "Static" means the state has no fixture and was judged from the source and CSS only.

| # | Surface (file, rule) | State checked | 375 | 360 | Notes |
| --- | --- | --- | --- | --- | --- |
| 1 | `RuneGlyph` initial (Glyph socket tile) | `gallery-glyphs` | pass | pass (same 56 px tile, fixed SVG) | "C" and "B" sit inside the folded tile, upright Garamond. [sockets](g-runeglyph-sockets-2x.png) |
| 2 | `RuneGlyph` question mark | `gallery-glyphs`, UNKNOWN entry | pass | pass | Faint on purpose (`--ink-faint`, an unknown entry). [unknown](g-runeglyph-unknown-2x.png) · [row](g-gallery-glyphs-375.png) |
| 3 | `RuneGlyph` fallback initial | not on screen in any fixture (every rune has art) | static pass | static pass | Same 40-unit viewBox and `font-size` 18 as row 1. |
| 4 | `BossHeader` `.name` | `fight-boss`, `fight-rival` | pass | pass | "marginalia" and "Gerrit Velt" fit beside the HP bar; `max-width: 58%` with ellipsis. Longest rival person is 13 characters. [375](g-bossheader-375-2x.png) · [360](g-boss-360.png) |
| 5 | `EndOverlay` `.note` | `fight-won`, `fight-lost` | pass | pass | "Won on round 1." and "Fell on round 1." italic, readable. [won](g-end-won-375.png) · [lost 375](g-end-lost-375.png) · [lost 360](g-end-lost-360.png) |
| 6 | `RivalSheet` `.opening` | `fight-rival`, header tapped | pass | pass | The quote wraps to two lines. [375](g-rivalsheet-375.png) · [360](g-rivalsheet-header-before-360.png) |
| 7 | `RivalSheet` `.plan` | same | pass | pass | "Lamplighter is waiting." red italic, clear. |
| 8 | `MethodRow` `.none` | `bench-mid` with the method list forced empty (temporary edit, reverted) | pass | static pass | One line, italic, ink-soft. [shot](g-bench-methods-none-375.png) |
| 9 | `WriteSheet` `.headline` | `bench-mid`, sheet forced open with a 90-character headline (temporary edit, reverted) | pass | static pass | Wraps to two lines, no clipping. [shot](g-bench-writesheet-375.png) |
| 10 | `BeingRewritten` `.hand` | not mounted anywhere (no importer in `src/`) | n/a | n/a | Dead placeholder component; a block `<p>` at 18 px would wrap. |
| 11 | `DistrictNode` `.margin-link` | `map-frontier`, `map-lower-seam` | pass | static pass | "The owner's margin" with its dashed rule fits. [shot](g-map-frontier-375.png) |
| 12 | `DistrictNode` `.line` | `map-frontier` | **fail (weak)** | not checked | The italic grey quote prints over the river and fades. This is finding #10, owned by Pack F (`DistrictNode`), not changed here. |
| 13 | `PagesSlot` `.name` | `map-inked-pages` | pass | static pass | "Plain Seam" italic, whole. [shot](g-map-inked-pages-375.png) |
| 14 | `PagesSlot` `.blank` | no fixture reaches an empty page slot | static pass | static pass | 15 px italic, a block paragraph in a 300 px column. |
| 15 | `StairSlot` `.go` | `map-lower-seam` | pass | static pass | "Go down" underlined, tap target is the whole slot. [shot](g-map-lower-seam-375.png) |
| 16 | `SeamMargin` `li` | `map-frontier`, "The owner's margin" sheet | pass | static pass | Three hints wrap cleanly at 19 px. [shot](g-seam-margin-375.png) |
| 17 | `SeamMargin` `.quiet` | no fixture shows the quiet line | static pass | static pass | Same size and face as `li`. |
| 18 | `Combat` `.failed button` | "The room would not ink." forced by a temporary edit (reverted) | pass | static pass | Two 96 px underlined buttons, 12 px apart. [shot](g-ink-failed-375.png) |
| 19 | `Handover` `.gifts` | the closing leaf of `handover-ready`; that profile has no gifts to list | static pass | static pass | Block list in a wide card with ~270 px of free height. [closing leaf](g-handover-close-375.png) |

Result: 17 pass (13 on a rendered state at 375, 4 by source), 1 fail that is Pack F's (row 12), 1 not applicable (row 10).

### Found while checking at 360 (not in the audit)

| Surface | Problem | Fix | Evidence |
| --- | --- | --- | --- |
| Fight header with a boss or rival line (`FightHeader`) | At 360 the district title is cut to "Lampw…" beside "Round 1 · Room 4/5"; a longer name such as "Verloren Corner" would also truncate at 375 | The subtitle is "R1 · Room 4/5" when it shares the title's row; the subtitle also shrinks before the title | [before](g-rivalsheet-header-before-360.png) · [after](g-fightheader-after-360-2x.png) |

## Loot status line (finding 20)

`TripStrip` prints "Cleared 1 / 4 · 0 finds" in `font-variant-caps: all-small-caps`. The font's `smcp` swaps digits for small-cap figures, and `font-variant-numeric: lining-nums` does not undo that (a first attempt produced a byte-identical screenshot). LatticeEditor and RuneShelf keep digits in elements outside the small-caps run.

Fix in the Loot screen: the strip's `.depth` line is plain caps with lining digits ("Cleared 1 / 4 · 0 finds"). [before](g-loot-before-375.png) · [after 375](g-loot-strip-after-2x.png) · [after 360](g-loot-after-360.png)

**Proposal (not done, file not owned):** in `src/ui/components/trip/TripStrip.svelte`, wrap the numbers in a span with `font-variant-caps: normal; font-variant-numeric: lining-nums`, or split the line so the digits are outside the small-caps run. That restores the small-caps look on the Crossroads and Cleared strips too, which have the same "I / 4" and "O" reading. The Loot override can then be deleted.

## Lampwater header strip (finding 21)

Cause: the caption ("Joost: tap a dot to move…") and the playback readout are 24 px strips laid over the board's top edge, and on a tall board (5×9, 6×9) the board is height-limited and has no spare room, so the strip covered the A–C column labels in the 24-unit gutter. Fix: `.board-wrap` reserves a 24 px strip above the board. [before](g-lampwater-before-375.png) · [after 375](g-lampwater-after-375.png) · [after 360](g-lampwater-after-360.png)

Overlap check in Fight at 375×812 and 360×780 (Lampwater 5×9, the 6×9 rival room, The Seam 6×6, the 7×8 boss room, end overlays, busy playback with the readout): board, "Next round" toggle, party strip, action bar and the End turn row do not overlap; the toggle sits 3 px under the board bottom. [busy](g-seam-busy-375.png) · [boss 360](g-boss-360.png)

Known limit: a two-line warning caption (rare, targeting previews) is up to 34 px, so its second line can still dip about 10 px into the label gutter. The trick banner also still overlays the top edge by design.

## Not verified

- A real iPhone (safe areas, touch, fonts). These are browser captures.
- Rows marked "static" were judged from source and CSS only, not rendered.
- A warning caption over a 5×9 board was not rendered.
- The 360 pass covered Lampwater, Loot, boss and rival headers, the rival sheet and the end overlay, not the Bench, map and Handover rows.
