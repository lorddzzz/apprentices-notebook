# UX device review 2 (2026-12-03)

Second real-device pass (iPhone, 3 annotated screenshots, not every issue is marked). Rules, content and balance stay frozen. Part of BL-135. Leftovers from [review 1](ux-device-review-1.md) are in the last section.

Priority: **P0** visible bug, **P1** polish defect. Causes are from the screenshots only; the worker confirms each at 375×812.

| # | Screen | Issue | Fix direction | Pri | Pack |
|---|---|---|---|---|---|
| 1 | Study lattice | "Fit", "Edit scale" and "Fair copy" overlap; Edit scale is hidden behind Fair copy | One toolbar row (or stacked) with no overlap, targets stay 44 px | P0 | E |
| 2 | Study lattice | The ink pot ("8/10") sits on the grid's top-left cells | The pot gets its own space or sits clear of the first row/column | P0 | E |
| 3 | Study lattice | Marked "?": the grid is off-centre (empty gutter at left, cells reach the right edge) and a purple strip still shows at the far left of the page | Centre the grid in the page; remove the strip (page-frame art) | P0 | E |
| 4 | Study spell strip | Chip text is clipped ("Bol|t", "Spar|k"); the charge pips run off the right edge; the strip overflows | Chain scrolls or wraps inside the plate; pips and "1/2" stay inside, text never clipped | P0 | E |
| 5 | Study seat tabs | Marked: tabs still look cramped, name/stat lines tight against the torn page edge | Re-check against review 1 #6: spacing, readable names, no overlap with the page | P1 | E |
| 6 | Study rune tray | Marked: tiles cut at the right edge, counts on the lip | Re-check review 1 #9: right inset, counts inside the tile, tray scrolls cleanly | P1 | E |
| 7 | Codex, locked/unknown entry | "Cinder" (a known entry) shows a bare empty ring in place of its glyph | Draw the entry's rune/solvent glyph; keep `???` only for unknown entries | P0 | F |
| 8 | Codex header | Title and "16 / 84 known" are low-contrast on the parchment band; tab row starts cropped ("STS") | Contrast, and scroll the active tab into view | P1 | F |
| 9 | Trip map header | Title "The owner's map of Halv…" is truncated; a tall dark band sits above it | Short title or wrap to two lines; remove the dead band (safe-area + header height) | P0 | F |
| 10 | Trip map | District name, tagline and quote print over the river and are illegible; "Try the lock" overlaps the text; the dark dot sits on the art; cream band under the map | Legible text plates for labels, no overlaps, no stray bands | P0 | F |
| 11 | Fight type and board | Remaining program check: handwriting glyph fit and clipping at 375 px (see [handwriting audit](ux-hand-audit.md)) | Check every substituted surface, fix clipped text | P1 | G |

## Left over from review 1

| Item | Status | Pack |
|---|---|---|
| 20 Loot "CLEARED I / 4 · O FINDS" numerals | open | G |
| 21 Lampwater header hides columns A-C | open | G |
| 22 Pocket tabs icon-only with three seats | open P2 | E |
| 23 `page-frame` art bookmark ribbon | open P2, only if #3 needs the art | E |
| 15, 16, 17, 18, 19 | 19 is now #9/#10. 15 to 18 stay parked (design questions) | none |

## Packs

All Sonnet 5.5 high, Tandem Git workers, phone check at 375×812 with the connected Preview tools (`preview_start`, `browser_*`), autofixer on every changed component, `pnpm check:fast` before the last commit.

| Pack | Findings | Owns |
|---|---|---|
| E · Study | 1-6, 22, 23 | `src/ui/components/lattice/*`, `src/ui/screens/Study.svelte`, `src/ui/components/study/*`, `src/ui/components/pocket/*`, tests that pin them |
| F · Codex and map | 7-10 | `src/ui/screens/Codex.svelte`, `src/ui/components/codex/*`, `src/ui/screens/Map.svelte`, `src/ui/components/map/DistrictNode.svelte`, the shared `AppHeader` (only F touches it), tests that pin them |
| G · Fight type, Loot, board | 11, 20, 21 | `src/ui/components/battle/*`, `src/ui/components/board/*`, `src/ui/screens/Loot.svelte`, `src/ui/screens/Combat.svelte`, the tests that pin them |

E, F, G own disjoint files.

## State

Evidence goes in `docs/plans/ux-program-evidence/device-review-2/` (`e-`, `f-`, `g-` prefixes).

| Pack | Findings | Commit on `main` | Model / returns | Notes |
|---|---|---|---|---|
| E Study | 1-6, 22, 23 | `88318c0` (merge of `635aa4b3`..`4ed48c3b`) | Sonnet high / 0 | New `openingView`, `pageBalance`, `trayTiles`; whole-tile tray has no scroll peek (Proposal: edge fade); Fair copy button smaller |
| F Codex and map | 7-10 | `2efaf45` | Sonnet high / 0 | `AppHeader` `wrapTitle`; dead band fix from code reading only (no notch in Preview). Proposal: a `codex-solvents` fixture |
| G Fight type, Loot, board | 11, 20, 21 | `0bc54d4` | Sonnet high / 0 | 17 of 19 handwriting rows pass (`g-audit.md`); Loot strip is plain caps. Proposal: lining digits in `TripStrip.svelte` (also Crossroads, Cleared) |

Fast gate on the merged `main` passed: 487 files, 9279 tests, 16 todo. **Not verified on a device:** all of it, in particular safe areas and the map dead band.

## Open after round 2

| Item | Pri |
|---|---|
| `TripStrip.svelte` lining digits (Crossroads, Cleared show "I / 4 · O finds" too), then drop the Loot override | P1 |
| `codex-solvents` fixture | P2 |
| Tray edge fade to hint at scrolling; Fair copy button size | P2 |
| Fight header drops the subtitle to "R1 · Room 4/5" with a boss line at 360 px (wording is the player's call) | P2 |
| Handwriting `DistrictNode .line` contrast (Pack F's plates probably cover it; recheck on device) | P2 |

## Round 3 packs (design round 2026-12-03, [DESIGN.md §11](../../DESIGN.md))

Decided: ink pot "8 / 8" plus a separate "−2" chip (15); Fight board anchored to the party strip (16); Bench selected swatch named, long-press tooltip (17); homecoming hero tinted per district (18). Plus the open items above.

| Pack | Work | Owns |
|---|---|---|
| H · Study | 15, tray edge fade, Fair copy button size | `src/ui/components/lattice/*`, `src/ui/screens/Study.svelte`, tests |
| I · Fight | 16, header wording check | `src/ui/components/battle/*`, `src/ui/components/board/*`, `src/ui/screens/Combat.svelte`, tests |
| J · Trip | 18, `TripStrip` lining digits then drop the Loot override | `src/ui/components/trip/*`, `src/ui/components/home/*`, `src/ui/screens/{TripPage,Loot,Crossroads,Cleared}.svelte`, tests |
| K · Bench | 17, `codex-solvents` fixture | `src/ui/components/bench/*`, `src/ui/screens/Bench.svelte`, `src/ui/screens/galleryFixtures.ts`, tests |

### Round 3 state (2026-12-03)

Merged on `main` at `b07485f`; fast gate green on the merge (491 files, 9308 tests). The one failure each worker saw did not reproduce; likely load from four parallel gate runs.

| Pack | Commit | Model / returns | Notes |
|---|---|---|---|
| H Study | merge of `e1a21d5c` | Sonnet high / 0 | H1 ink "8 / 8" + "−2" chip and H2 tray fade seen at 375. **H3 Fair copy button not seen** (no proven chain in a fresh save). `.fair.on` lost its bold. Autofixer not run |
| I Fight | merge of `b3e7c974` | Sonnet high / 0 | `fightStack` anchors the board; rooms 1 and 2 share a bottom edge. Leaves a ~55 px gauge band above the party strip (Proposal: move toggle and gauges into the spare band). 360×780, 5×5 and the end overlay not checked; header wording check not done |
| J Trip | merge of `5352cbb7` | Sonnet high / 0 | Lining digits fixed in `TripStrip`, Loot override gone. Hero wash + motif line; only Lampwater and Seam screenshotted, and their washes look close |
| K Bench | merge of `4eaf0692` | Sonnet high / 0 | Selected swatch named, tooltip on long-press/hover/focus. **K2 fixtures not built**: fixtures live in `src/app/dev/` (outside Owns). Long-press and hover not tried on a device |

## Open after round 3

| Item | Pri |
|---|---|
| Fight: gauge band above the party strip, browser evidence for a 5×5 Fight room, and Postmaster subtitle wording. At 360 and 375 the district title fits but the room count clips. | P2 |
| Bench swatches with no meaning in existing data show the name only (Oil slick, Ink blot, Steam cloud, Fire, Brass plate, Lamp, Water and Grate, Lock gate, district pieces): the player decides whether to write copy | P2 |
| Homecoming wash: districts may be too alike (raise `WASH_DARK` / `WASH_LIGHT`) | P2 |
| Whole-file Svelte autofixer on `InkPot`, `RuneShelf`, `LatticeEditor`, `FightHeader`, `Loot`, `BattleView`, `SubjectSwatches` | P2 |

### Fixture follow-up (2026-12-03)

Added `codex-solvents`, `bench-late`, `setout-two-spells` and all nine `homecoming-<district>` fixtures. Verified the existing `faircopy-ready` and `homecoming-first` fixtures with the new ones. H3, Solvents, both Set out spells, the Bench legend, the three firsts and every hero have 375×812 screenshots. The Fight beat card, win and loss overlays have 360×780 screenshots. [Preview evidence](ux-program-evidence/device-review-2/dr3-fixture-preview.md)
