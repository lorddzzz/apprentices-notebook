# UX program status

**Resumed 2026-12-02.** Both UE-Z4 review packs reported from `453683d`: combat, districts and diagnostics (`51b76387`), and Study, trip and common controls (`aed8f020`). They added review evidence only. For this session, use only the five-hour limits when dispatching. [Program and Tandem routing](ux-program.md)

**Builds.** Local TypeScript and Svelte changes end at `467f9d0`, followed by the Cartographers matte pair art update. The last confirmed deployment in the handoff is `dbbdbdc`. GitHub CLI could not connect during the 2026-12-02 check. Confirm the remote and CI before publishing the verified batch.

## Ready to start

| Pack | First work |
|---|---|
| UE-Z4 code follow-up | Address reduced-motion flare, inline battle-result semantics, low-contrast text and Lab’s failed-chunk fallback. Continue the remaining static review in parallel where paths are disjoint. |
| Parent phone and desktop Preview | Use the ready `dev` session for persisted Cleared, wipe, Threshold and quiet-doorway routes, draft preservation, UT-11 transitions, and the measurements Preview supports. |
| Fight and Threshold fixtures | Resolve the Threshold intro test todo. Diagnose the Fire first-beat treatment, then verify live acceleration, the occupied jar/FX case and remaining type fit. |
| District and art review | Build the nine-board greyscale grid, capture the missing interaction states and assess the remaining art corrections. Start the clean-checkout portion of UA-P on the integrated assets. The Cartographers pair’s R2 handoff is complete. |

The 2026-12-02 dispatch check showed 8% used in Claude’s five-hour window and 25% in Codex’s. `dev` was ready with no pending approvals. Both review workers had reported. Check usage again at dispatch.

**Current dispatch.** Claude Sonnet medium workers started from `ef36de4`: UE-Z4 review fixes (`70aff5ed83de`) and FT-19/UT-6 fixture fixes (`977ce4c37ad2`). The parent advanced the persisted Preview routes on `dev`. [Pack briefs](ux-program-briefs.md)

## Blockers and dependencies

| Affected work | What it needs |
|---|---|
| Publish and confirm deployment (UE-Z6) | GitHub connectivity. `git ls-remote` could not resolve `github.com` and `gh run list` could not connect. Once the local release gate passes, publish and verify CI from a session that can reach GitHub. |
| Installed offline release and UA-P installed measurements (UE-Z3) | A confirmed deployed SHA and a browser or device that can install the PWA, inspect service-worker control and take the installed app offline. The connected Preview exposes none of these controls. |
| Specific input and accessibility evidence (UE-Z2, UE-Z4, district gates) | A browser or device with pointer drag and cancel controls, OS reduced-motion emulation, real iOS safe areas where needed, or a screen reader for announcement checks. Run the other route and visual checks in `dev` now. |
| Remaining whole-file Svelte autofixer runs (UE-Z4) | A Svelte MCP session that accepts the complete component source. The parent has no Svelte MCP and some worker runs used abbreviated inputs. Static review, fixes and the repository checks can proceed. |
| Final gate and handover (UE-Z1, UE-Z6, UE-G1) | The integrated fixes and evidence, followed by a full `pnpm check` on an idle machine, release records and confirmed deployment. The fast gate is green on the matte pair. The player playtest follows release and is optional. |

The style-sheet pronoun discrepancy can wait while prompts use neutral wording. Trip-scene similarity and floor liveliness are player feedback for BL-136 at handover.

## Next

- **Fight fixtures and small-hand.** All five UF-15g fixtures are ready in the 375×812 Preview. The Bolt readout and Field notes match by text. Skip restored controls, and switching Pell → Joost → Pell in the pocket preserved Pell’s sockets. The Fire first-beat still uses the ordinary burst treatment. Live acceleration, remaining type and overlap checks, and the persisted quiet doorway are open. [Phone evidence](ux-program-evidence/close/ux-20261202-fight-phone.md)
- **Parent Preview.** Persisted Cleared → home, Wiped → See it → Read the trip, quiet-doorway draft preservation and Threshold burn were checked at 375×812. The three UT-11 exits showed the expected lamp tone. Crossroads showed 600 ms on Quick, and Back and reload showed no plate in that pass. The Threshold intro test is with the fixture worker. The nine-district first-room greyscale grid is captured. Remaining hands-on work includes home/desktop checks, paired district comparisons and interactions, and OS reduced motion where supported. [Persisted routes](ux-program-evidence/close/ux-persisted-routes.md) · [Greyscale grid](ux-districts-evidence/first-room-greyscale-grid.md)
- **Desktop at 1000×900.** The final Credits line and return button fit inside the centred column. Study About exposed a header-height menu and scrim. A UH-V pack covers the fix. [Desktop evidence](ux-program-evidence/close/ux-desktop-check.md)
- **Art.** The player uploaded and read back both Cartographers matte masters from R2. Both hashes matched. The new WebPs, silhouettes, sidecars and master records are integrated. Both figures loaded in The Sestante at 375×812, in colour and greyscale. The Tracer’s tether label crosses its lower body in this view. The wider district readability and remaining art corrections are open. UA-P’s remaining handoff/display and install checks use production assets at close. The local `ref/ua-pilot` tag preserves the originals. [Cartographers evidence](ux-districts-evidence/cartographers-matte-room4.md) · [Art corrections](ux-program.md#art-corrections)
- **UE-Z4 review follow-up.** Worker tip `0098e36d` passed the fast gate with 9,248 tests. The pack is back with the worker for one correction to keep a single live result announcement and label the failed-load recovery action for the destination it opens. Verify on integrated main when it returns. Check live captions and tab behavior with keyboard or assistive technology as applicable. Confirm the result summary’s masking contract before changing its unused inspection prop. The stale navigation plate is accepted as a cosmetic follow-up. Retained paste text, Gallery URL/index behavior and token nits can follow separately. Finish the uncovered battle, Study, trip, Gallery and district rendering internals from the coverage lists. Whole-file Svelte autofixer passed for BeingRewritten, MethodRow and SeamMargin. Abridged runs and remaining files are open. [Combat review](ux-program-evidence/close/ue-z4-combat-followup.md) · [Home review](ux-program-evidence/close/ue-z4-home-followup.md)
- **Release.** UE-Z5’s legacy audit is complete. UE-Z1 still needs a green final full gate and UE-Z3 needs an installed offline reload. UE-Z6 records and deployment precede UE-G1, the player’s optional whole-game playtest. [Release criteria](ux-program.md#final-gate-and-release)
