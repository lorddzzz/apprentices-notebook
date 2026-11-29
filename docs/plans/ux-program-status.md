# UX program build status (resume here)

Program: [ux-program](ux-program.md). Log: [ux-program-log.md](ux-program-log.md) (not read on resume; `git log --grep '<ID>'` has task details). Retro of 2026-11-29: [ux-session-retro-2026-11-29.md](ux-session-retro-2026-11-29.md). Older, longer versions of this file are in git history.

**State:** HOLDING after the 2026-11-29 session (everything merged; CI on the latest pushes still to read) · **next window:** routine; Claude 5h resets 19:30 Belgrade
**Session rules (player):** Codex ONLY for art/image work (Terra 6.1 or Sol 6.2 medium; the player may override per task, e.g. Opus/Sol high for the floors design). Claude subagents Sonnet 5.5 medium or Haiku 5.5 high. No new Claude task when 5h > 80 % (continue after reset). Every spawn says "report in under 200 words". Close the session gracefully when a new one is better. Codex weekly was 26 % on 2026-11-29 (the old 88 % rule text was stale).
**Usage at 2026-11-29 close:** Claude 5h 80 %, week 73 %; Codex 5h about 55 %, week 26 %.

## Running
- Codex Sol 6.2 high `art/exp-figures` RERUN (sid 4fc6d48dc3c6, started ~17:40; gloss.mjs, contact.mjs, figures-matte.md, recipes/figure.md) must write /tmp/exp-figures.mbox; apply with `git am --3way`. First run's key result: finish-only references (Seam dummy + Draughtsman) + matte wording cut tracer gloss 59.9 to 26.9; contact estimator median error 2 px.

- Codex Sol 6.2 high `art/exp-tiles` RERUN (sid 044500de1a02, started ~17:25) must write /tmp/exp-tiles.mbox (flattenLight, ghostCheck + tests, tiles-light.md); apply with `git am --3way`.

## Partial
- Codex experiment `art/exp-tiles` (flatten baked light, ghost-square detector) finished but its branch is only in its worker clone (no /tmp mbox). Findings: region-aware flatten partly repairs cartographers border/outline; detector flags 10 of 11 suspect floors with 0 false positives of 17 controls (thresholds: frame 0.42 luma / 2.30x projection RMS, half-offset 1.80 luma / 0.45x fine RMS, colour spots 7.0; misses canals floor-a). Re-run as a mbox-exporting job when the detector is wanted.

## Next
1. `gh run list`: CI on the latest pushes; rerun heavy tests alone if a run is red on timeouts only.
2. Claude verification packs (Sonnet medium, browser, own port 5197+, evidence in docs/plans/ux-program-evidence/close/):
   - **UE-Z2b** trip + fight loop: Map with the NEW map art (patch registration vs nodes, Underjoin reveal wiring to the stair state, known ink on revisit), set-out sheet, Threshold, Fight x nine districts (colour, grey, zeroArt), Loot with the new finds art (check Loot uses the finds ArtIds), Crossroads, Cleared, Wiped; folds in UD-G1..G7 (UD-G3 bridge load-path bars busy; UD-G2 1-cell cloud).
   - **UE-Z2c** Lab/Gallery/real route loop.
3. Code pack: wire the new floors (variant a-d selection, border rotation; only Thermae floor-a shows in play; floors-design.md open question 1), with tests.
4. Open Claude items: FT-18/19/25/FT-Z, UF-15g, UH-V, UT-Z; UE Pack C re-measure (mouse lattice drag, credits last line at 1000 px, about-sheet scrim); autofixer on WHOLE LatticeEditor/AtticHeader/Lab/Gallery/App; Codex Papers tab unchecked.
5. Art drift to fix (Codex, with the recipes from the experiments): cartographers border warm corner, outline amber spots, inkQuarter floor-b ghost square, inkedPage floors taupe vs green scene; rain-light still owed. Art review open: UD-G3 readability on painted bridges, Thermae dark figures greyscale, inkQuarter border cooler than palette, trip scenes alike.
6. Close UE-Z1..Z6 (full `pnpm check`, installed offline production reload, code review per subsystem, legacy token audit, records), then UE-G1 (player playtest).
7. Process: Codex briefs must demand `/tmp/<pack>.mbox` (the orchestrator cannot fetch from worker clones or message workers). See the Codex addendum in `.claude/skills/implement/templates.md`.

## Owed (declared by a contract, not yet built)
- `--font-hand` below 20 px: alias in theme.css (UF-owned); ~35 `var(--hand)` uses below 20 px unaudited.
- Gallery `glyphs` part 20 px row; first `ArtImage` consumer for precache; `.label` small caps only under `[data-world]`; AppHeader needs a positioned screen root for MenuSheet.
- FT-3b matrix test (speed x Quick x reduced); pilot items (clean-checkout binary handoff, offline install/precache measurement, phone-size look at pilot assets).
- art:process CLI omits focal/edge-band in sidecars; style-sheet section 10 pronoun conflict (names-and-voice.md he/they; party.md "she"): player question, art uses no gendered terms.
- Study menu entry "The Lab" once MenuSheet replaces it; Playwright not a repo dev dependency (workers borrow ~/Repos/ai-tandem's; player-owned decision, default leave).
- UT-D follow-ups: span screens have no filled primary (tell the player); `it.todo` threshold-canals in fixtures.test.ts; fixtures checked at 375x812 only (430/480 at phase end).
- UD owed: lent 7x7/7x8/7x9 fixtures, mid-size, Forwarding/Standing Order stamps not on any board, crest look in Gallery, brass path "solid connected" not in code, `tripLinesFor` hides lent terms status lines, CREST_FALLBACKS dead code, 1-cell steam cloud only unit-tested.
- UE owed: profile write-through and history-back browser checks (UE-2), Lab/Gallery grey filter on a district board, release build with `?dev` shows an empty fixture index.
- Stray branches to delete when unwanted: `art/pilot`, `worktree-agent-a7d9ce60e430bee68`.

## Open questions for the player (defaults held)
- BL-136 floors read flat/dull: parked ideas in the roadmap; new floors use pattern, not pools.
- Handwriting face: default no third face; notes in Garamond Italic.
- Decisions in ux-decisions-review.md (UX-G1 anchors, Pell's hat, handwriting face, forward-to-map plate, rotate prompt).

## Rough edges
- Subagents spawned through `spawn_subagent` have no worktree isolation: Claude packs use prepared worktrees `.claude/worktrees/pack-<x>`; Codex uses Whiteboard clones and a /tmp mbox.
- Codex sandbox has no network: the orchestrator uploads masters (`rclone copyto --s3-no-check-bucket`, sha-verify with `rclone cat | shasum -a 256`). `MASTERS.json` merges: union on `file`, keep order, append only; run `pnpm exec biome format --write art-src` before the gate.
- Heavy tests (lab-variants, generator EN-2, boardLayout, ink-sentence, inkedPage districtMarks) time out under load: run the gate alone, rerun the named failures with `--testTimeout=400000`.

## Close checklist
- [ ] full gate on main · [ ] full-loop phone check · [ ] code review · [ ] DESIGN §11 / TECH §7 · [ ] plan State + roadmap row · [ ] ledger clean · [ ] CI deployed

## Continuation prompt
`/implement by docs/plans/ux-program.md` (resume from this file; the player's session rules above apply).
