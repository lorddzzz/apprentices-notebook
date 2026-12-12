# UX device review 3 build status (resume here)

Plan: [ux-device-review-3](ux-device-review-3.md). Briefs: [ux-device-review-3-briefs.md](ux-device-review-3-briefs.md). Log: [ux-device-review-3-log.md](ux-device-review-3-log.md) (not read on resume; `git log --grep '<ID>'`).

**State:** building wave 1 · **next window:** routine
**Session rules:** simple art packs on Codex gpt-6.1-terra high; complex or failure-prone art on gpt-6.3-astra medium; code packs on Claude sonnet high. Stop when all done, or when real 5h usage on both providers is 94 %+. Player's art order B1, B2, B3/B4, B5, B6. No number tuning. Screens at 375x812 and 402x874.
**Reset:** player rule (2026-12-12): no new Claude subagents until Claude usage resets; Codex was reset by the player. Route any further packs to Codex.

## Next
1. Merged: P1-P7, A1, P4b, P6, P4a. Running: P8. Then Close.

## Running or partial
- Running P8 · 4410b46b9d4b · codex astra-6.3 medium · pack/p8-puzzle-boards @ dbd25f93

## Needs design review
(none)

## Owed
- A1 new items: Study board panel gold top rule stops at binding strip (N1 residual); '+' seat tab plate has flat ends so reads cut (N2). Autofixer not run on BattleView/Map/LatticeEditor/FlowStrip (Close).
- P1: STRIP_H geometry cleanup; committed fight-states fixture (fold into P5 brief); autofixer on BattleView/Caption/Readout/TileLayer/Map.svelte/LatticeEditor (A1 or Close).
- P3: delete unused chainScroll.ts; fork-page Study fixture; check FlowStrip at 402x874; select the spell holding the tapped rune.
- P2: route line crosses selected label; open-district Set out sheet not screenshotted (P4b).
- rclone uploads need `--s3-no-check-bucket`.
- Gallery fixture or debug save for the dead-letter office — owed by P8 first step.
- P5: show player improved-tile vs painted-floor side by side (one-question call at wave boundary).

## Close checklist
- [ ] full gate on main · [ ] full-loop phone check · [ ] code review · [ ] DESIGN §11 / ROADMAP BL-135 · [ ] plan item index updated · [ ] worktrees, refs, handoffs reconciled · [ ] CI deployed · [ ] review 4 list

## Rough edges
- Player device pass D1 is pending and never blocks.

## Continuation prompt
`/implement packs from ux-device-review-3.md` (resume from this status file)
