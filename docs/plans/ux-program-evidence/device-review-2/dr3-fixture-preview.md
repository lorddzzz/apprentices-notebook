# Device review 2 fixture follow-up

2026-12-03, based on `da49608` with the fixture changes in this commit. Tandem Chromium Preview at 375×812, with additional Fight checks at 360×780. All fixture URLs use the dev build's `#/fixture?name=<id>` and isolated memory saves.

| Fixture | Observation | Screenshot |
|---|---|---|
| `faircopy-ready` | Fair copy, Fit, and Edit scale fit on one row. The active control and proven chain are visible together. | [Study](dr3-fair-copy.png) |
| `codex-solvents` | The active Solvents tab scrolls fully into view. Cinder has a filled glyph and neighboring unknowns have the `???` mark. | [Codex](dr3-codex-solvents.png) |
| `bench-late` | The palette scrolls from foes into materials and district pieces. Selecting Oil slick updates the legend and highlights its swatch. | [Bench](dr3-bench-late.png) |
| `setout-two-spells` | Pell's Bolt → Shove and Bolt → Strike fit on distinct rows with separate five-charge counts. The sheet footer remains visible. | [Set out](dr3-set-out-two-spells.png) |
| `homecoming-first` | Stain, Bonfire and Steam fit together in the gold bar after reveal. The biggest chain is in the ledger. | [Trip firsts](dr3-trip-firsts.png) |
| `homecoming-<district>` | All nine heroes have their own legible motif. Tint differences are subtle over the shared painting, especially between the Seam and Lampwater. | [Nine heroes](dr3-homecoming-heroes.png) |

At 360×780, Lampwater shows `R1 · Room 4/5` beside its district title. Verloren Corner keeps its title whole, but the Postmaster's room count clips at both widths (`R1 · Roo…` at 360 and `R1 · Room 5…` at 375). The first-time Bolt card and both result overlays fit at 360, with their primary actions visible. [Lampwater](dr3-fight-rival-360.png) · [Postmaster 360](dr3-fight-postmaster-360.png) · [Postmaster 375](dr3-fight-postmaster-375.png) · [First beat](dr3-fight-first-beat-360.png) · [Won](dr3-fight-won-360.png) · [Lost](dr3-fight-lost-360.png)

Fight captures used full page loads between fixtures. Preview reported no app exceptions or request failures in the final captures. The 5×5 layout is covered by `tests/ui/boardLayout.test.ts`. Browser evidence for a 5×5 Fight room, iOS safe areas, and physical-device gestures is still open.
