# UX device review 3 build status (resume here)

Plan: [ux-device-review-3](ux-device-review-3.md). Briefs: [ux-device-review-3-briefs.md](ux-device-review-3-briefs.md). Log: [ux-device-review-3-log.md](ux-device-review-3-log.md) (not read on resume; `git log --grep '<ID>'`).

**State:** done, waiting on player's device pass (review 4) · **next window:** routine (small fixes)
**Session rules:** simple art packs on Codex gpt-6.1-terra high; complex or failure-prone art on gpt-6.3-astra medium; code packs on Claude sonnet high. Stop when all done, or when real 5h usage on both providers is 94 %+. Player's art order B1, B2, B3/B4, B5, B6. No number tuning. Screens at 375x812 and 402x874.
**Reset:** player rule (2026-12-12): no new Claude subagents until Claude usage resets; Codex was reset by the player. Route any further packs to Codex.

## Next
1. Player device pass (review 4): everything marked 🔵 in the plan's item index plus P1 to P8 screens. Then small fix tasks from the Owed list.

## Running or partial
- Running P8 · 4410b46b9d4b · codex astra-6.3 medium · pack/p8-puzzle-boards @ dbd25f93

## Needs design review
(none)

## Owed
- Close code review of the plan's diff (33f48666 and the range from 2660eaa) — not run; run as a Codex worker (Claude in Hold until the reset, then either).
- A1 new items: Study board panel gold top rule stops at binding strip (N1 residual); '+' seat tab plate has flat ends so reads cut (N2). Autofixer not run on BattleView/Map/LatticeEditor/FlowStrip (Close).
- P1: STRIP_H geometry cleanup; committed fight-states fixture (fold into P5 brief); autofixer on BattleView/Caption/Readout/TileLayer/Map.svelte/LatticeEditor (A1 or Close).
- P3: delete unused chainScroll.ts; fork-page Study fixture; check FlowStrip at 402x874; select the spell holding the tapped rune.
- P2: route line crosses selected label; open-district Set out sheet not screenshotted (P4b).
- rclone uploads need `--s3-no-check-bucket`.
- Gallery fixture or debug save for the dead-letter office — owed by P8 first step.
- P5: show player improved-tile vs painted-floor side by side (one-question call at wave boundary).

## Close checklist
- [x] full gate · [x] phone check (map, Study, fight; others from pack evidence) · [ ] code review (skipped: no new Claude subagents) · [x] DESIGN §11 / ROADMAP · [x] item index · [x] worktrees/handoffs · [x] CI deployed (33f48666) · [x] review 4 list

## Rough edges
- Player device pass D1 is pending and never blocks.

## Continuation prompt
`/implement packs from ux-device-review-3.md` (resume from this status file)
