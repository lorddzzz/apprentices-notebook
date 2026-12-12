# UX device review 3 build status (resume here)

Plan: [ux-device-review-3](ux-device-review-3.md). Briefs: [ux-device-review-3-briefs.md](ux-device-review-3-briefs.md). Log: [ux-device-review-3-log.md](ux-device-review-3-log.md) (not read on resume; `git log --grep '<ID>'`).

**State:** building wave 1 · **next window:** routine
**Session rules:** simple art packs on Codex gpt-6.1-terra high; complex or failure-prone art on gpt-6.3-astra medium; code packs on Claude sonnet high. Stop when all done, or when real 5h usage on both providers is 94 %+. Player's art order B1, B2, B3/B4, B5, B6. No number tuning. Screens at 375x812 and 402x874.
**Reset:** n/a

## Next
1. Wave 1: P1, P2, P3 (Claude), P4a (Codex Astra). Then P7 (Terra) in a free slot, A1 after wave 1 merges.
2. Wave 2: P4b (after P2 + P4a), P5 (after P1), P6 (after P3). Wave 3: P8 (after P5). Close.

## Running or partial
- Running P1 · f7ace3fd8bbf · sonnet high · pack/p1-fight-layout @ 2660eaa
- Running P2 · c52fbb041f67 · sonnet high · pack/p2-map-lettering @ 2660eaa
- Running P3 · 2bb4d59f3f8c · sonnet high · pack/p3-flow-strip @ 2660eaa
- Running P4a · 6631c946ee0a · codex gpt-6.3-astra medium · pack/p4a-page-kit @ 2660eaa

## Needs design review
(none)

## Owed
- Gallery fixture or debug save for the dead-letter office — owed by P8 first step.
- P5: show player improved-tile vs painted-floor side by side (one-question call at wave boundary).

## Close checklist
- [ ] full gate on main · [ ] full-loop phone check · [ ] code review · [ ] DESIGN §11 / ROADMAP BL-135 · [ ] plan item index updated · [ ] worktrees, refs, handoffs reconciled · [ ] CI deployed · [ ] review 4 list

## Rough edges
- Player device pass D1 is pending and never blocks.

## Continuation prompt
`/implement packs from ux-device-review-3.md` (resume from this status file)
