# UX device review 3 briefs

Task text and acceptance live in [ux-device-review-3.md](ux-device-review-3.md) §2. These add Owns, patterns and rules. Remove a brief when its pack merges. Wave 2/3 briefs (P4b, P5, P6, P8) are written when their dependencies merge.

Common: budget 90 min per pack, 30 per command. Screens at 375x812 and 402x874. No balance tuning. Run `svelte-autofixer` on each changed component (Claude) and `pnpm check:fast` before the last commit. Evidence screenshots go in `docs/plans/ux-device-review-3-evidence/<pack>-*.png`. Art rules: [style-sheet](art/style-sheet.md), `pnpm art:check` green, masters to the handoff dir, sidecars in `art-src/`.

## P1 Fight layout (T19a, T19b, T19c, T21)
Owns: `src/ui/components/battle/` (BattleView, Caption, Footer, LogLine, TopBar/FightHeader as needed), `src/ui/screens/Combat.svelte`, `src/ui/components/board/BadgeLayer.svelte` and `TileLayer.svelte` only for dropping corner tags (T21), plus tests that pin them (grep `tests/ui` for battleView, fightOverlay, boardLayout, label). Not: field state art (P5).
Pattern: existing BattleView layout. Fixtures: Gallery fight fixtures with oil, ink and plate states.

## P2 Map lettering (T15a-c)
Owns: `src/ui/screens/Map.svelte`, `src/ui/components/map/`, Set out sheet quote and lock rows only (P4b restyles later). Read: `docs/art/experiments/map-lettering/` (variant-a.html, map.css, README) and the style-sheet exception for code-drawn labels. Needs EB Garamond via existing font setup (see tests/ui fonts.test.ts).

## P3 Study flow strip (T7)
Owns: the flow strip inside `src/ui/components/lattice/LatticeEditor.svelte` (the Bolt → Ink → Strike strip, ~line 461; extract into a new `src/ui/components/lattice/FlowStrip.svelte` plus a view-model `.ts` with unit tests written first for ordering and scroll-into-view target), `src/art-src` sidecar and asset for the painted ribbon, `tests/ui/studyLayout.test.ts`. Only touch other parts of LatticeEditor to mount the component. Read: `docs/art/experiments/flow-strip/README.md`, `a-ribbon.html`, `probe.css`, `painted-ribbon.png`, `ribbon-prompt.txt`.

## P4a Notebook page kit (B1 part 1) — Codex gpt-6.3-astra medium
Owns: new `src/ui/components/common/paper/` kit (page texture, table rows, section headers, dividers, stamps, portrait chip, HP/charge gauges), new art under `src/assets/art/` with sidecars in `art-src/`, `src/ui/screens/Loot.svelte`, the ledger screen (find it: Desk/ledger table under `src/ui/components/desk/`), tests pinning them. Not: Set out sheet (P4b). Party portrait chips are cropped from existing figure art. Contact sheet via `pnpm art:sheet`. Also fix ledger quote card cut off at top if it is in the files you own (N4), else report.

## P7 Imp (B4) — Codex gpt-6.1-terra high
Owns: the imp figure art and sidecar only. Use the figure recipe in the style sheet. Done: contact sheet vs other Seam foes on a fight floor, `pnpm art:check` green.
