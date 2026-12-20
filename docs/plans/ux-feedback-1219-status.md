# UX feedback 2026-12-19 build status (resume here)

Plan: [ux-feedback-1219-plan](ux-feedback-1219-plan.md). Briefs: [ux-feedback-1219-briefs.md](ux-feedback-1219-briefs.md). Log: [ux-feedback-1219-log.md](ux-feedback-1219-log.md) (not read on resume; `git log --grep '<ID>'`).

**State:** building (wave 0) · **next window:** routine
**Session rules:** code packs split across Claude (sonnet high) and Codex (gpt-6.2-sol high) by remaining budget; all new art on Codex (player: free to improve other art if it helps looks). No balance tuning. Screens at 375x812 and 402x874. Max 3 running.
**Reset:** none pending.

## Next
1. Wave 0: Pack 0 (UF-0 MemberBadge) merges first, then spawn S (Claude), B (Codex), SP (Claude) as slots free.
2. Wave 1: S, B, SP (+P, ART in free slots). Wave 2: T, N (after S, SP, ART-2), BS. Then Close.

## Running or partial
- Running Pack 0 (UF-0) · 303a047ccdea · claude haiku high · pack/uf-0 @ 0b80dbc9
- Running ART (ART-1, ART-2) · 4463acc61599 · codex gpt-6.3-astra medium · pack/art @ 0b80dbc9 (no network: orchestrator uploads masters)
- Running P (UF-10a, UF-9a; UF-4c moved to BS) · 16f3b97edd93 · codex gpt-6.2-sol high · pack/p @ 0b80dbc9

## Needs design review
(none)

## Owed
- Every pack swaps ApprenticeToken -> MemberBadge in files it owns; BS greps (only UnitFigure, Gallery, MemberBadge fallback may remain).
- ART mounts the turntable piece itself; ART-2 tile paper consumed by UF-3 (Pack N).

## Close checklist
- [ ] full gate on main · [ ] full-loop phone check · [ ] code review · [ ] DESIGN §11 / ux-polish §0 / TECH §7 · [ ] plan State + roadmap row · [ ] ledger clean · [ ] worktrees, refs and handoffs reconciled · [ ] CI deployed

## Open questions for the player (defaults held)
(none)

## Rough edges
(none)

## Continuation prompt
`/implement by docs/plans/ux-feedback-1219-plan.md`
