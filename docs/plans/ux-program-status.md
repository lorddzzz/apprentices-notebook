# UX program status

**Resumed 2026-12-02.** Both UE-Z4 review packs reported from `453683d`: combat, districts and diagnostics (`51b76387`), and Study, trip and common controls (`aed8f020`). They added review evidence only. For this session, use only the five-hour limits when dispatching. [Program and Tandem routing](ux-program.md)

**Builds.** Local main includes the Cartographers matte pair (`0191797`), the UE-Z4 review fixes (`78e8c97`) and the Fight/Threshold fixture update. The last confirmed deployment is `dbbdbdc`. GitHub CLI could not connect during the 2026-12-02 check. Confirm the remote and CI before publishing the verified batch.

## Ready to start

| Pack | First work |
|---|---|
| UE-Z4 code follow-up | Continue the remaining static review and verify the accessibility and fallback cases where the browser supports them. |
| Parent phone and desktop Preview | Measure the unlocked Study at both phone sizes, check the drawer and review map target dimensions and registration. The persisted route pass is recorded below. |
| Fight type and board checks | Finish the remaining type, overlap and input checks. First-time, burst, live acceleration, Skip and occupied jar now have phone evidence. |
| District and art review | Capture the missing paired comparisons and interaction states. Assess the remaining art corrections and run the clean-checkout portion of UA-P on the integrated assets. |

The 2026-12-02 dispatch check showed 8% used in Claude’s five-hour window and 25% in Codex’s. `dev` was ready with no pending approvals. Both review workers had reported. Check usage again at dispatch.

**Current dispatch.** UE-Z4 fixes are integrated from worker tip `f525711a`. FT-19/UT-6 fixture fixes are integrated from `751ba4f5`, with a readiness adjustment for ordinary step overrides. The UH-V home menu worker (`1584768363fa`) is working from `9ecd0f3`. [Remaining pack briefs](ux-program-briefs.md)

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

- **Fight fixtures and small-hand.** All five UF-15g fixtures are ready in the 375×812 Preview. The first-time fixture now freezes a gold Bolt card in the Seam and accepts ordinary step overrides. Conduct still shows an ordinary burst in Lab. The live cast accepted two speed taps, and Skip restored controls and retained the full Field notes. The occupied jar was visible beside the rat during playback. Earlier pocket seat switching and the persisted quiet doorway preserved the lattice. Remaining type and broader overlap/input checks are open. [Fixture and playback evidence](ux-program-evidence/close/ux-ft-ut-fixtures-phone.md) · [Earlier phone evidence](ux-program-evidence/close/ux-20261202-fight-phone.md)
- **Parent Preview.** Persisted Cleared → home, Wiped → See it → Read the trip, quiet-doorway draft preservation and Threshold burn were checked at 375×812. The three UT-11 exits showed the expected lamp tone. Crossroads showed 600 ms on Quick, and Back and reload showed no plate in that pass. The Threshold intro test is integrated and Enter was rechecked. The Study edit-scale targets fit at both phone heights in painted and zero art under emulation. The drawer preserved the edit view, and the 44/34 px iOS safe-area condition is open. The nine-district greyscale grid is captured. Remaining Preview work includes map measurements, desktop drag and paired district comparisons and interactions. [Persisted routes](ux-program-evidence/close/ux-persisted-routes.md) · [Study probe](ux-program-evidence/close/ux-study-edit-scale.md) · [Greyscale grid](ux-districts-evidence/first-room-greyscale-grid.md)
- **Desktop at 1000×900.** The final Credits line and return button fit inside the centred column. Study About exposed a header-height menu and scrim. A UH-V pack covers the fix. [Desktop evidence](ux-program-evidence/close/ux-desktop-check.md)
- **Art.** The player uploaded and read back both Cartographers matte masters from R2. Both hashes matched. The new WebPs, silhouettes, sidecars and master records are integrated. Both figures loaded in The Sestante at 375×812, in colour and greyscale. The Tracer’s tether label crosses its lower body in this view. The wider district readability and remaining art corrections are open. UA-P’s remaining handoff/display and install checks use production assets at close. The local `ref/ua-pilot` tag preserves the originals. [Cartographers evidence](ux-districts-evidence/cartographers-matte-room4.md) · [Art corrections](ux-program.md#art-corrections)
- **UE-Z4 review follow-up.** Integrated the motion, fight-result semantics, contrast and lazy-load recovery changes. Phone Preview confirmed the single populated fight-result status, visible caption, rival sheet, Codex paper and usual Lab/Gallery loads. The merged fast gate passed with 9,251 tests. Still open are screen-reader playback and result announcements, OS reduced motion, a failed lazy-load request, tab keyboard behavior and the remaining whole-file Svelte autofixer checks. Keep the result masking contract and finish the uncovered subsystem internals. The stale navigation plate is accepted as cosmetic. Retained paste text, Gallery URL/index behavior and token nits have follow-up dispositions. [Fix evidence](ux-program-evidence/close/ux-z4-fixes-phone.md) · [Combat review](ux-program-evidence/close/ue-z4-combat-followup.md) · [Home review](ux-program-evidence/close/ue-z4-home-followup.md)
- **Release.** UE-Z5’s legacy audit is complete. UE-Z1 still needs a green final full gate and UE-Z3 needs an installed offline reload. UE-Z6 records and deployment precede UE-G1, the player’s optional whole-game playtest. [Release criteria](ux-program.md#final-gate-and-release)
