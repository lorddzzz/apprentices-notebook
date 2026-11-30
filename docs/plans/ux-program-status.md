# UX program build status (resume here)

Program: [ux-program](ux-program.md). Log: [ux-program-log.md](ux-program-log.md) (not read on resume; `git log --grep '<ID>'` has task details). Retro of 2026-11-29: [ux-session-retro-2026-11-29.md](ux-session-retro-2026-11-29.md). Older, longer versions of this file are in git history.

**State:** Routine verification resumed 2026-11-30. Latest CI still to confirm.
**Session rules (player):** Codex ONLY for art/image work (Terra 6.1 or Sol 6.2 medium; the player may override per task, e.g. Opus/Sol high for the floors design). Claude subagents Sonnet 5.5 medium or Haiku 5.5 high. No new Claude task when 5h > 80 % (continue after reset). Every spawn says "report in under 200 words". Close the session gracefully when a new one is better. Codex weekly was 26 % on 2026-11-29 (the old 88 % rule text was stale).
**Usage at 2026-11-29 close:** Claude 5h 80 %, week 73 %; Codex 5h about 55 %, week 26 %.

## Running
- UE-Z2b trip and fight phone verification awaits Tandem Preview approval for `dev-alt` (`6e2cd7c92f6479858a2405c69f8b66e6`). Resume worker `7a907919ddfd` after approval. No screenshots or branch yet.
- UE-Z2c Lab, Gallery and real route phone verification awaits Tandem Preview approval for `dev-alt2` (`09fc3753da76883a3db258205d1dbcc0`). Resume worker `800c34690651` after approval. Its handoff at `fd135b8` records a green `pnpm check:fast` (481 files, 9,236 tests) and no browser evidence. The older 5198 attach is stale.
- UE-Z4 second review pass: UF/common, FT board/battle and UD districts (worker `763aa33b50b1`); UH Study/lattice, UT trip and Lab/Gallery (worker `bd2151f00417`).
- Credits pause and pointer controls (worker `15dbe0177c27`, base `fffc006`).

## Next
1. Confirm CI on the latest pushes. `gh run list` and an escalated connectivity check could not resolve `api.github.com` from the orchestrator. The UE-Z2c clone has no GitHub remote configured, so its check also yielded no CI result. Rerun heavy tests alone if a run is red on timeouts only.
2. Claude verification packs (Sonnet medium, browser, own port 5197+, evidence in docs/plans/ux-program-evidence/close/):
   - **UE-Z2b** trip + fight loop: Map with the NEW map art (patch registration vs nodes, Underjoin reveal wiring to the stair state, known ink on revisit), set-out sheet, Threshold, Fight x nine districts (colour, grey, zeroArt), Loot with the new finds art (check Loot uses the finds ArtIds), Crossroads, Cleared, Wiped; folds in UD-G1..G7 (UD-G3 bridge load-path bars busy; UD-G2 1-cell cloud).
   - **UE-Z2c** Lab/Gallery/real route loop.
3. Open Claude items: FT-18/19/25/FT-Z, UF-15g, UH-V, UT-Z; UE Pack C re-measure (mouse lattice drag, credits last line at 1000 px, about-sheet scrim); autofixer on WHOLE LatticeEditor/AtticHeader/Lab/Gallery/App; Codex Papers tab unchecked.
4. Art drift to fix (Codex; MERGED recipe docs/art/recipes/figure.md + docs/art/experiments/figures-matte.md: finish-only references, matte wording, gloss.mjs index, contact.mjs prefill; apply to the glossy cartographers figures first): cartographers border warm corner, outline amber spots, inkQuarter floor-b ghost square, inkedPage floors taupe vs green scene; rain-light still owed. Art review open: UD-G3 readability on painted bridges, Thermae dark figures greyscale, inkQuarter border cooler than palette, trip scenes alike.
5. Close UE-Z1..Z6, then UE-G1 (player playtest). Art validation, production build and static precache inspection passed. Legacy token and component inventory recorded, with active aliases and components retained. `pnpm check` on `dbbdbdc` passed type checks, lint and art validation. Vitest reported 9,868 passed and nine simulation timeouts, with no assertion failures. All nine passed when rerun with one worker. Repeat the full gate on the final merged code. Still open: installed offline production reload, subsystem review follow-through and close records.
   - UE-Z4: app presentation, ending and shell reviewed (`d4ea711`). Fix the Credits keyboard pause and pointer handling; verify both at phone and desktop sizes. The report records the transition signal and caption announcement concerns. Remaining review: UF tokens/common, FT board/battle, UH Study/lattice, UT Map/trip screens, UD districts, and Lab/Gallery.
6. Process: Tandem update 2026-11-30 fixed worker branch import (`tandem/<sid>/<branch>`), `message_subagent`, `get_usage`, Codex model list. No mbox needed; verified with FT-3b and font-hand packs.
7. Ledger follow-through: UA-P clean-checkout binary handoff and offline measurements as noted below; UD-Z greyscale contact grid and distinct interaction loops; UT-11 browser transition acceptance (all three handlers already call `markNavigation` in `a4a7498`). FT-G2 remains an optional player playtest.

## Owed (declared by a contract, not yet built)
- `--font-hand-small` alias added (theme.css); 17 of 19 below-20 px uses still to switch, list in docs/plans/ux-hand-audit.md.
- Gallery `glyphs` part 20 px row; first `ArtImage` consumer for precache; `.label` small caps only under `[data-world]`; AppHeader needs a positioned screen root for MenuSheet.
- Pilot items (clean-checkout binary handoff, offline install/precache measurement, phone-size look at pilot assets).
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
- Subagents spawned through `spawn_subagent` have no worktree isolation: Claude packs use prepared worktrees `.claude/worktrees/pack-<x>`; Tandem Git workers (`git: true`, any runner) use clones and arrive as `tandem/<sid>/<branch>` (no mbox needed; the mbox is only the CLI fallback). Message workers with `message_subagent`; check `get_usage` before fanning out.
- Codex has no network unless spawned with `network: true` (Tandem setting defaults to Never): the orchestrator uploads masters (`rclone copyto --s3-no-check-bucket`, sha-verify with `rclone cat | shasum -a 256`). `MASTERS.json` merges: union on `file`, keep order, append only; run `pnpm exec biome format --write art-src` before the gate.
- Heavy tests (lab-variants, generator EN-2, boardLayout, ink-sentence, inkedPage districtMarks) time out under load: run the gate alone, rerun the named failures with `--testTimeout=400000`.

## Close checklist
- [ ] full gate on main · [ ] full-loop phone check · [ ] code review · [ ] DESIGN §11 / TECH §7 · [ ] plan State + roadmap row · [ ] ledger clean · [ ] CI deployed

## Continuation prompt
`/implement by docs/plans/ux-program.md` (resume from this file; the player's session rules above apply).
