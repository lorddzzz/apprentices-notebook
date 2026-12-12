# UX device review 3 build log

| ID | Commit | Model / effort | Returns | Usage Δ | Note |
|---|---|---|---|---|---|
| A1 | merge of pack/a1-audit | Sonnet / high | 0 | n/m | audit note; AtticHeader title fix; N1/N2 residuals to P6 area |
| P4b B1 | merge of 3337356b | Sonnet / high | 0 | n/m | Set out on page kit |
| P6 B6 | merge of pack/p6-study-backdrop | Astra 6.3 / medium | 0 | n/m | desk backdrop; master uploaded, SHA verified |
| P5 B3 | dbd25f93 | Astra 6.3 / medium | 0 | n/m | A/B switch; player chose B (painted floor), made default; 3 masters uploaded, SHA verified |
| P4a B1 | 2ae6a17e (merge) | Astra 6.3 / medium | 0 | n/m | kit + Loot + ledger; MASTERS.json union; master uploaded, SHA verified |
| P7 B4 | merge of pack/p7-imp | Terra / high | 0 | n/m | imp redrawn; master uploaded, SHA verified |
| P1 T19a-c,T21 | merge of pack/p1-fight-layout | Sonnet / high | 0 | n/m | SceneFill; autofixer only on SceneFill |
| P2 T15a-c | merge of pack/p2-map-lettering | Sonnet / high | 0 | n/m | tagline contrast 12.7:1 |
| P3 T7 | merge of pack/p3-flow-strip | Sonnet / high | 0 | n/m | FlowStrip + nine-slice ribbon; master uploaded, SHA verified (needs --s3-no-check-bucket) |

## Usage

| Time | Claude 5h / wk | Codex 5h / wk | Action |
|---|---|---|---|
| 2026-12-12 start (~17:50 UTC) | 17% / 2% | 28% / 4% | baseline; no further readings were taken during the build (process miss) |
| 2026-12-12 after Close (~20:50 UTC) | 97% / 9% | 22% / 3% | read at the player's request; Codex had been reset by the player mid-build, so its Δ cannot be derived. Claude is in Hold: no new Claude work until the 5h reset (21:49 UTC) |

Usage Δ is `n/m` (not measured): the build took no readings between the baseline and the end, so any per-pack figure would be a guess.

## Process misses (for the next window)

- Usage was not read at spawns or merge batches (skill: every spawn and merge batch). Fixed in the skill as a one-step spawn gate.
- Four agents ran at once twice (cap: three). The skill now says a plan's wave diagram does not lift the cap.
- P4a and P8 were too big and landed one commit each; A1 and P7 were thin. Pack-sizing note added to the skill.
- Wave 2 and 3 briefs were written inline in spawn prompts, not stored in the briefs file.
- The Close code review was skipped because Claude subagents were forbidden; the skill now routes it to Codex. Still owed here: a code review of the plan's diff (run on Codex) and whole-file Svelte autofixer on BattleView, Map.svelte, LatticeEditor and FlowStrip.
