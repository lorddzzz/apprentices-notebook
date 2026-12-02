# UX program status

**Session closed 2026-12-02.** The UX program is still in close verification. All workers reported, their reviewed changes are on local main, and seven superseded local worker branches were removed. The repository has only the main worktree. The SM-6 calibration branch and preservation tags are retained. Tandem’s managed clones require app-side cleanup. The five-hour-only pacing override applied to this session. [Program and Tandem routing](ux-program.md)

**Builds.** Local main includes the Cartographers matte pair (`0191797`), UE-Z4 review fixes (`78e8c97`), Fight/Threshold fixtures (`2d3c5b6`) and the UH-V home menu fix (`08c9fa2`). The merged fast gate passed on the home menu integration checkout with 9,254 tests in 483 files and 16 existing todos. `826d918` adds the district comparison evidence. The final full gate and deployment verification remain open. The last confirmed deployed SHA is `dbbdbdc`.

## Ready to start

| Pack | First work |
|---|---|
| UE-Z4 code follow-up | Continue the remaining static review and verify the accessibility and fallback cases where the browser supports them. |
| Parent phone and desktop Preview | Check desktop lattice gestures and any remaining route targets. Study, drawer, home menu and sampled map results are linked below. |
| Fight type and board checks | Finish the remaining type, overlap and input checks. First-time, burst, live acceleration, Skip and occupied jar now have phone evidence. |
| District and art review | Check distinct interactions, hit targets and later-room boards. The nine first rooms now have painted greyscale, zero-art and blur grids. Assess the remaining art corrections and run the clean-checkout portion of UA-P on the integrated assets. |

**Next dispatch.** Read fresh usage and follow the regular pacing rules. The parent used `dev` at 375×812 and 1000×900. Check whether that Preview can be reused before requesting another launch.

## Blockers and dependencies

| Affected work | What it needs |
|---|---|
| Publish and confirm deployment (UE-Z6) | The requested `git push origin main` failed because this session could not resolve `github.com`. Push local main from a network-capable session, then verify CI and deployment. |
| Installed offline release and UA-P installed measurements (UE-Z3) | A confirmed deployed SHA and a browser or device that can install the PWA, inspect service-worker control and take the installed app offline. The connected Preview exposes none of these controls. |
| Specific input and accessibility evidence (UE-Z2, UE-Z4, district gates) | A browser or device with pointer drag and cancel controls, OS reduced-motion emulation, real iOS safe areas where needed, or a screen reader for announcement checks. Run the other route and visual checks in `dev` now. |
| Remaining whole-file Svelte autofixer runs (UE-Z4) | A Svelte MCP session that accepts the complete component source. The parent has no Svelte MCP and some worker runs used abbreviated inputs. Static review, fixes and the repository checks can proceed. |
| Final gate and handover (UE-Z1, UE-Z6, UE-G1) | The remaining checks and fixes, followed by a full `pnpm check` on an idle machine, release records and confirmed deployment. The player playtest follows release and is optional. |

The style-sheet pronoun discrepancy can wait while prompts use neutral wording. Trip-scene similarity and floor liveliness are player feedback for BL-136 at handover.

## Next

- **Fight fixtures and small-hand.** All five UF-15g fixtures are ready in the 375×812 Preview. The first-time fixture now freezes a gold Bolt card in the Seam and accepts ordinary step overrides. Conduct still shows an ordinary burst in Lab. The live cast accepted two speed taps, and Skip restored controls and retained the full Field notes. The occupied jar was visible beside the rat during playback. Earlier pocket seat switching and the persisted quiet doorway preserved the lattice. Remaining type and broader overlap/input checks are open. [Fixture and playback evidence](ux-program-evidence/close/ux-ft-ut-fixtures-phone.md) · [Earlier phone evidence](ux-program-evidence/close/ux-20261202-fight-phone.md)
- **Parent Preview.** Persisted Cleared → home, Wiped → See it → Read the trip, quiet-doorway draft preservation and Threshold burn were checked at 375×812. The three UT-11 exits showed the expected lamp tone. Crossroads showed 600 ms on Quick, and Back and reload showed no plate in that pass. The Threshold intro test is integrated and Enter was rechecked. The Study edit-scale targets fit at both phone heights in painted and zero art under emulation. The drawer preserved the edit view, and the 44/34 px iOS safe-area condition is open. The map’s Seam crop stayed centred on its node at 430 px and in the desktop column, and five sampled targets were at least 44×44 CSS px. All nine first-room boards have painted greyscale, zero-art and blur comparisons. Remaining Preview work includes desktop drag, later-room readability and district interactions. [Persisted routes](ux-program-evidence/close/ux-persisted-routes.md) · [Study probe](ux-program-evidence/close/ux-study-edit-scale.md) · [Map measurements](ux-program-evidence/close/ux-home-menu-fix.md#map-measurements) · [District comparisons](ux-districts-evidence/first-room-greyscale-grid.md)
- **Desktop at 1000×900.** The final Credits line and return button fit inside the centred column. The home menu fix restored a full-column scrim. About dismissal and focus return passed in Study, Codex and the quiet doorway at desktop and phone size. Whole-file Svelte autofixer passed for HomeStrip, with AppHeader and AtticHeader still open. [Credits and original issue](ux-program-evidence/close/ux-desktop-check.md) · [Menu fix evidence](ux-program-evidence/close/ux-home-menu-fix.md)
- **Art.** The player uploaded and read back both Cartographers matte masters from R2. Both hashes matched. The new WebPs, silhouettes, sidecars and master records are integrated. Both figures loaded in The Sestante at 375×812, in colour and greyscale. The Tracer’s tether label crosses its lower body in this view. The wider district readability and remaining art corrections are open. UA-P’s remaining handoff/display and install checks use production assets at close. The local `ref/ua-pilot` tag preserves the originals. [Cartographers evidence](ux-districts-evidence/cartographers-matte-room4.md) · [Art corrections](ux-program.md#art-corrections)
- **UE-Z4 review follow-up.** Integrated the motion, fight-result semantics, contrast and lazy-load recovery changes. Phone Preview confirmed the single populated fight-result status, visible caption, rival sheet, Codex paper and usual Lab/Gallery loads. The merged fast gate passed with 9,251 tests. Still open are screen-reader playback and result announcements, OS reduced motion, a failed lazy-load request, tab keyboard behavior and the remaining whole-file Svelte autofixer checks. Keep the result masking contract and finish the uncovered subsystem internals. The stale navigation plate is accepted as cosmetic. Retained paste text, Gallery URL/index behavior and token nits have follow-up dispositions. [Fix evidence](ux-program-evidence/close/ux-z4-fixes-phone.md) · [Combat review](ux-program-evidence/close/ue-z4-combat-followup.md) · [Home review](ux-program-evidence/close/ue-z4-home-followup.md)
- **Release.** UE-Z5’s legacy audit is complete. UE-Z1 still needs a green final full gate and UE-Z3 needs an installed offline reload. UE-Z6 records and deployment precede UE-G1, the player’s optional whole-game playtest. [Release criteria](ux-program.md#final-gate-and-release)

## Continuation prompt

> /implement by docs/plans/ux-program.md. Resume from docs/plans/ux-program-status.md. Check Git, CI, current usage and Preview, using regular pacing. Start with the remaining district interactions and later-room readability, the clean-checkout portion of UA-P, and the uncovered UE-Z4 review. Reuse the existing phone, desktop and first-room evidence. Keep device-only checks and release dependencies visible. Run the final full gate on the integrated build before closing the program.
