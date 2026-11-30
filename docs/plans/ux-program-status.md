# UX program build status (resume here)

Program: [ux-program](ux-program.md). Log: [ux-program-log.md](ux-program-log.md) (not read on resume; `git log --grep '<ID>'` has task details). Retro of 2026-11-29: [ux-session-retro-2026-11-29.md](ux-session-retro-2026-11-29.md). Older, longer versions of this file are in git history.

**State:** Holding at the player's request on 2026-11-30. Resume with a routine verification window. Codex 5h reset 23:08 Belgrade. The temporary Claude weekly exception was for the closed session only.
**Session rules (player):** Codex ONLY for art/image work (Terra 6.1 or Sol 6.2 medium; the player may override per task, e.g. Opus/Sol high for the floors design). Claude subagents Sonnet 5.5 medium or Haiku 5.5 high. No new Claude task when 5h > 80 % (continue after reset). Every spawn says "report in under 200 words". Close the session gracefully when a new one is better. Codex weekly was 26 % on 2026-11-29 (the old 88 % rule text was stale).
**Usage at 2026-11-29 close:** Claude 5h 80 %, week 73 %; Codex 5h about 55 %, week 26 %.
**Usage at 2026-11-30 wrap:** Claude 5h 33 %, week 85 %; Codex 5h 92 %, week 32 %.

## Running
- UE-Z2b/c phone verification continues in the parent chat on the player's approved `dev-alt` and `dev-alt2` previews. Both worker sessions asked for fresh approvals when resumed, so keep using the functioning parent previews. See [the checkpoint](ux-program-evidence/close/z2-main-preview.md).
- Cartographers matte Tracer and Surveyor: accepted native cutouts, review sheet and staged production files in `/tmp/cartographers-matte-pair-raw/`. The staged assets passed local `art:check`. Parent could not resolve the R2 host; worker `800c34690651` verified the local hashes but automatic approval review denied its two uploads, citing sensitive information leakage. No remote objects or shipped files changed. `ARCHIVE.md` has the new immutable keys and read-back hashes. Verify both objects before integrating the staged assets.

## Next
1. Publish the verified local batch when resuming. The merged `pnpm check:fast` passed (481 files, 9,239 tests). CI for deployed `dbbdbdc` passed Check and deploy in 11m03s. Parent `git ls-remote origin main` could not resolve `github.com`; the Claude runtime reached GitHub for read-only CI checks. No deployment was started in this wrap.
2. Claude verification packs (Sonnet medium, browser, own port 5197+, evidence in docs/plans/ux-program-evidence/close/):
   - **UE-Z2b** trip screens and all 27 first-room fight variants rendered at 375 × 812 on the parent previews. Loot's rune and ink cards load their shipped finds art. The Underjoin patch now follows the stair, inks on first visit, stays visible on revisit and falls back to the vector stair in zero art. Tested at 375 × 812. Still open: wider map registration and remaining district readability and screenshots, including busy bridge load-path bars.
   - **UE-Z2c** release Lab and Gallery guard on deployed `dbbdbdc`, dev Lab (including the bather board), dev Gallery, Handover write-through/history-back in memory, and real Study → Map → fight → Loot → Crossroads → Study return passed at 375 × 812. Banked Brass persisted across reload. Still open: real-save Cleared and wipe branches, quiet doorway and remaining interactions in the brief.
3. Open Claude items: FT-18/19/25/FT-Z, UF-15g, UH-V, UT-Z; UE Pack C re-measure (mouse lattice drag, credits last line at 1000 px, about-sheet scrim); autofixer on WHOLE LatticeEditor/AtticHeader/Lab/Gallery/App; Codex Papers tab unchecked.
4. Art drift to fix (Codex; recipe in docs/art/recipes/figure.md and docs/art/experiments/figures-matte.md). The Tracer and Surveyor candidates use the approved matte finish; gloss scores are documented in the raw handoff and both were accepted after visual review on light/night and at cell size. After archive verification, integrate the two staged WebPs, silhouettes, sidecars and only their master records, then run the merged art and fast gates. The Surveyor identity reference pins the previous shipped WebP at `2feb625`. Remaining: Cartographers eraser/registrar, border warm corner and outline amber spots, Ink Quarter floor B ghost square, inked-page floors taupe vs green scene, and rain-light. Art review open: UD-G3 readability on painted bridges, Thermae dark figures greyscale, Ink Quarter border cooler than palette, trip scenes alike.
5. Close UE-Z1..Z6, then UE-G1 (player playtest). Art validation, production build and static precache inspection passed. Legacy token and component inventory recorded, with active aliases and components retained. `pnpm check` on `dbbdbdc` passed type checks, lint and art validation. Vitest reported 9,868 passed and nine simulation timeouts, with no assertion failures. All nine passed when rerun with one worker. Repeat the full gate on the final merged code. Still open: installed offline production reload, subsystem review follow-through and close records.
   - UE-Z4: app presentation, ending and shell reviewed (`d4ea711`). Credits controls and shared Sheet focus integrated and checked in Preview. Set out wraps keyboard focus and returns it on dismissal; Escape closes one household dialog at a time and restores each opener. The review report lists other findings and remaining coverage.
   - UE-Z4 routes review at `4f66ebd` and UF/common, FT board/battle and UD pass at `45e1b7a` have remaining component coverage. The Threshold import fix passed the phone replay: an invalid paste kept the current lock, a successful paste reset the intro, and entering/Retry rebuilt the lock with the imported party. See the [routes review](ux-program-evidence/close/ue-z4-routes-review.md).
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
- Credits paused status text can overlay a crest at the bottom of the phone viewport. Pointer release outside the roll and reduced-motion emulation still need a browser with those controls.
- Subagents spawned through `spawn_subagent` have no worktree isolation: Claude packs use prepared worktrees `.claude/worktrees/pack-<x>`; Tandem Git workers (`git: true`, any runner) use clones and arrive as `tandem/<sid>/<branch>` (no mbox needed; the mbox is only the CLI fallback). Message workers with `message_subagent`; check `get_usage` before fanning out.
- Codex has no network unless spawned with `network: true` (Tandem setting defaults to Never): the orchestrator uploads masters (`rclone copyto --s3-no-check-bucket`, sha-verify with `rclone cat | shasum -a 256`). `MASTERS.json` merges: union on `file`, keep order, append only; run `pnpm exec biome format --write art-src` before the gate.
- Heavy tests (lab-variants, generator EN-2, boardLayout, ink-sentence, inkedPage districtMarks) time out under load: run the gate alone, rerun the named failures with `--testTimeout=400000`.

## Close checklist
- [ ] full gate on main · [ ] full-loop phone check · [ ] code review · [ ] DESIGN §11 / TECH §7 · [ ] plan State + roadmap row · [ ] ledger clean · [ ] CI deployed

## Continuation prompt
`/implement by docs/plans/ux-program.md` (resume from this file; the player's session rules above apply).
