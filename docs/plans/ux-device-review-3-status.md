# UX device review 3 build status (resume here)

Plan: [ux-device-review-3](ux-device-review-3.md). Briefs: [ux-device-review-3-briefs.md](ux-device-review-3-briefs.md). Log: [ux-device-review-3-log.md](ux-device-review-3-log.md) (not read on resume; `git log --grep '<ID>'`).

**State:** building wave 1 · **next window:** routine
**Session rules:** simple art packs on Codex gpt-6.1-terra high; complex or failure-prone art on gpt-6.3-astra medium; code packs on Claude sonnet high. Stop when all done, or when real 5h usage on both providers is 94 %+. Player's art order B1, B2, B3/B4, B5, B6. No number tuning. Screens at 375x812 and 402x874.
**Reset:** n/a

## Next
1. Wave 1 code merged (P1, P2, P3; fast gate green). Next: A1 audit, P5 (unblocked), P6 (unblocked), P4b after P4a. Wave 3: P8 after P5. Close.

## Running or partial
- Running P5 · 4cb44e574b49 · codex astra-6.3 medium · pack/p5-field-states
- Running P6 · 40836569e118 · codex astra-6.3 medium · pack/p6-study-backdrop
- Running P7 · b2fe8e29d07b · codex gpt-6.1-terra high · pack/p7-imp
- Running P4a · 6631c946ee0a · codex gpt-6.3-astra medium · pack/p4a-page-kit @ 2660eaa

## Needs design review
(none)

## Owed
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
