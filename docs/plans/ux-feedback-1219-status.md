# UX feedback 2026-12-19 build status (resume here)

Plan: [ux-feedback-1219-plan](ux-feedback-1219-plan.md). Briefs: [ux-feedback-1219-briefs.md](ux-feedback-1219-briefs.md). Log: [ux-feedback-1219-log.md](ux-feedback-1219-log.md) (not read on resume; `git log --grep '<ID>'`).

**State:** closing (all packs merged, full gate green; Codex review running) · **next window:** routine
**Session rules:** code packs split across Claude (sonnet high) and Codex (gpt-6.2-sol high) by remaining budget; all new art on Codex (player: free to improve other art if it helps looks). No balance tuning. Screens at 375x812 and 402x874. Max 3 running.
**Reset:** none pending.

## Next
1. UF-0, ART-1, ART-2 merged (ART-2 tile: artUrl('ui-plates/home/rune-tile'); masters uploaded). Then T, N (needs S, SP), BS (incl. UF-4c).
2. Wave 1: S, B, SP (+P, ART in free slots). Wave 2: T, N (after S, SP, ART-2), BS. Then Close.

## Running or partial
- Running Close review · 990a7b83267f · codex sol xhigh (read-only) 
- Running BS (UF-4d, UF-4c, UF-6e) · 1465abb97613 · claude sonnet high · pack/bs @ c069fed5
- Running SP (UF-6a-c) · 4c51b09fcffa · claude sonnet high · pack/sp @ 55512240
- Running S (UF-1, UF-2) · 239ce5c92d1f · claude sonnet high · pack/s
- Running P (UF-10a, UF-9a; UF-4c moved to BS) · 16f3b97edd93 · codex gpt-6.2-sol high · pack/p @ 0b80dbc9

## Needs design review
(none)

## Owed
- B: autofixer on BattleView/Combat/Caption/Footer/BeatCard/PartyStrip (Close, Claude).
- T: autofixer whole-file on ThresholdIntro/PartySummary/Loot (Close); optional threshold fixtures (/tmp/packT-fixtures.diff, skip); 3-member find screen with notices untested.
- N: Shape/Trigger/Seal/Aura drawer rows and dark not seen; autofixer on whole RuneShelf/FlowStrip (Close).
- SpellSheet `inventions` from BattleView — after B merges (Close fix).
- S: Fit mode with a big chain and Lab/Revision/Profiler lattice panels not screenshotted (Close). Stray /tmp/ufs scratch (harmless).
- SP: pass `inventions` into SpellSheet from BattleView (optional prop exists) — owed by B/BS follow-up; autofixer on TripStrip/SpellSheet/whole SpellCard (Close).
- Base has no 90° turning tile: C2 is Return to Sender; UF-9a text and ART-1 art reflect that (player to confirm wording/art fit). Autofixer not run on StepMarkerLayer (Close, Claude).
- Every pack swaps ApprenticeToken -> MemberBadge in files it owns; BS greps (only UnitFigure, Gallery, MemberBadge fallback may remain).
- ART-2 tile paper consumed by UF-3 (Pack N). ART-1 counterclockwise mirror only verified synthetically: check on a real CCW tile at Close.

## Close checklist
- [x] full gate on main (10044) · [ ] full-loop phone check · [ ] code review · [ ] DESIGN §11 / ux-polish §0 / TECH §7 · [ ] plan State + roadmap row · [ ] ledger clean · [ ] worktrees, refs and handoffs reconciled · [ ] CI deployed

## Open questions for the player (defaults held)
(none)

## Rough edges
(none)

## Continuation prompt
`/implement by docs/plans/ux-feedback-1219-plan.md`
