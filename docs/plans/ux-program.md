# UX and UI polish · BL-135

**State: close in progress, implementation paused.** Resume from the [current handoff](ux-program-status.md). The seven subsystem plans below index the original task IDs. The [build log](ux-program-log.md) holds measurements and past results.

## Scope and ownership

The phone target is 375×812. The Study is a lamplit notebook and the city is rainy at night. Rules, content and balance stay frozen. The board snapshot and baseline describe the starting design. The approved paint, silhouettes, figure scale and ground-lighting rules are recorded in the [art style sheet](../art/style-sheet.md). See the [design](../design/ux-polish.md) and [decision record](ux-decisions-review.md).

| Area | Owns |
|---|---|
| [Foundations](ux-foundations-plan.md) | Theme, fonts, common controls, device preferences, fixture loader, art registry and offline budgets |
| [Art](ux-art-plan.md) | Shipped WebPs, sidecars, native masters, recipes and contact sheets |
| [Fight](ux-fight-plan.md) | Board layers, battle HUD, playback, inspection and pocket notebook |
| [Home](ux-home-plan.md) | Study, lattice, household, Bench, Desk, Codex, homecoming and transition layer |
| [Trip](ux-trip-plan.md) | Map and its ink patches, set-out, Threshold, Loot, Crossroads, Cleared and Wiped |
| [Districts](ux-districts-plan.md) | District themes, crests, state marks and their readability on the shared board |
| [Ending](ux-ending-plan.md) | Drawing table, Handover, Credits, Lab, Gallery, larger screens and program close |

## Contracts shared by the remaining work

- **C1 · Theme.** Theme tokens live in `src/ui/theme.css`. Tactical ink is consistent across worlds and districts. Shape carries meaning in greyscale. Danger uses red and discoveries use gold.
- **C2–C5 · Art and offline.** Registry IDs resolve to shipped WebPs or a working vector fallback. Public metadata provides size, bytes and registration. Keep prompts and masters out of the client. Role, alpha and dimensions come from `src/ui/art/spec.ts`. The decimal MB limits are 4.5 for shared plus home, 1.5 per district, 0.8 for the map including Underjoin, and 15 total. Keep the map patches and nodes registered to the same 750×3800 master and 1900 CSS px page. [Art pipeline](../art/README.md)
- **C6 · Playback.** Show the cause and numbered steps in order. Tapping accelerates to ×2 then ×4. Skip shows the result with a complete log. Respect Quick and reduced motion. A transition plate belongs to a deliberate navigation action.
- **C7 · Controls.** Use the shared header, buttons and sheets. Check hit width and height, focus entry and return, and dismissal of only the active sheet. The read-only pocket links to the existing Study editor at a legal quiet doorway.
- **C8 · Verification.** Dev fixtures use isolated memory saves and assert the visible state. Persistence, offline reload and branching navigation use a real test save. Keep evidence with its build, viewport and observed outcome.

## Remaining work

Start with the fixture gaps. The parent can cover the independent route and desktop checks while a worker prepares fixtures. Run the district visual checks against the assets being accepted. Subsystem review can proceed while archive access is pending. Run the release checks on the integrated result.

### Fight fixtures and type

**UF-15g, FT-18, FT-19, FT-25.** A code worker can fill the missing fixture entries `fight-aim`, `fight-confirm`, `fight-spell-sheet`, `fight-busy` and `fight-log-sheet` in `src/app/dev/fixtures/`, with visible-state assertions in the fixture tests. Reuse the existing playback, boss, rival, win/loss and pocket recipes. Readout, BeatCard, input speed/Skip and the read-only editor are implemented. Check the frozen step and log agree, first/burst beats, speed/Skip with inert controls, and seat switching without mutation. Use the quiet doorway route in the phone pass for draft preservation. Check the occupied jar/FX case. Playback and pocket implementations are in `9cdfba7` and `8c5a30c`.

The type pass can proceed independently. Apply the remaining 17 small-hand substitutions and verify glyph fit, truncation and emphasis, including the Gallery glyph row at 20 px. [Handwriting audit](ux-hand-audit.md)

### Phone, routes and district readability

**UE-Z2a, UE-Z2b, UE-Z2c, UT-11, UH-V, UT-Z, FT-Z.** The parent drives Preview. Reuse the banked-Brass return and reload, Handover write-through/back in memory, deployed Lab/Gallery guard, phone Underjoin reveal/revisit/fallback, and 27 first-room renders. Existing home text fixes and the Sheet keyboard checks have evidence. Capture only the missing states or a changed surface. [Phone checkpoint](ux-program-evidence/close/z2-main-preview.md) · [home findings](ux-program-evidence/close/home-findings.md) · [column probe](ux-ending-evidence/ue9-column-probe.md)

- With a persisted test notebook, take the Cleared → home and wipe → See it → Read the trip branches, try and burn a threshold, and enter/return from a legal quiet doorway. Check that the draft survives. Check full/low lamp on the three UT-11 exits, Quick, Back and reload. The handlers already call `markNavigation` (`a4a7498`). Resolve the matching Threshold intro fixture todo.
- Open Codex Papers with a held paper. In the unlocked Study, measure unobscured sockets and labels at edit scale with 44/34 px safe areas. Targets are 5×5 at 375×812 and 5×4 at 375×667 in painted and fallback modes. Check that a drawer open/pick/dismiss preserves the paper rectangle and view.
- Measure both dimensions of 44 px trip targets, map patch/node registration at 430 px and in the 480 px column, desktop mouse lattice drag/long-press, About scrim dismissal and the final Credits line at 1000 px. Check the paused crest overlap, pointer release/cancel and reduced motion with a browser exposing those controls.
- **Districts (UD-G1–G7, UD-Z).** Assemble a nine-board greyscale grid from existing evidence plus missing views. Compare painted/zero art and blur at real cell size, with overlap, stacked FX, hit targets, crests and district tells. Check each distinct interaction once, covering bridge fracture and busy load paths, steam/cloud and dark figures, bell pulse/brass conduction, erase, postal stamps and a lent heart with visible terms. Reuse the existing stamps, mid-size and lent 7×7/7×8/7×9 fixtures. Inspect the crest fallback and lent-terms behavior. Record each district’s verdict, Lab/Gallery grey filtering and the span screens’ unfilled primary. [District evidence](ux-districts-evidence/)

### Art corrections

The [status](ux-program-status.md) identifies the staged Cartographers pair and its archive blocker. After authorized remote read-back, integrate the two staged WebPs, silhouettes, sidecars and master records. The previous Surveyor identity is pinned at `2feb625`. [Art handoff](ux-art-briefs.md)

- Keep manual focal and edge-band metadata where the CLI omits it. Use neutral wording in art prompts pending the player’s resolution of the style-sheet pronoun discrepancy.
- Review Eraser/Registrar against the matte pair, Cartographers border corner and amber outline spots, Ink Quarter floor B ghost square and cool border, drawn-page floor/scene palette, and the missing rain-light. Check the painted result in the phone pass after changes. Take trip-scene similarity and further floor liveliness to the player at handoff (BL-136).
- UA-P processing and size measurements are recorded. `ref/ua-pilot` preserves the processed pilot binaries. Retire the separate pilot-only checkout run. Validate the binary handoff on the integrated production assets from a clean checkout, inspect them at phone size during the district pass, and measure the installed build during UE-Z3. Record this substitution when closing UA-P. [Pilot record](../../art-src/pilot/README.md)

### Subsystem review

**UE-Z4.** Review only the unexamined parts of tokens/common, battle and pocket, Study/lattice, trip/home component internals, district renderers, and Lab/Gallery. Use the two reports’ coverage lists. Credits keyboard controls, Sheet focus/stack dismissal and Threshold import have merged fixes. Route findings about Home on Wiped, the pocket entry and release Gallery are resolved. Record the outcome of the other findings, including EndOverlay semantics/masking, reduced-motion flare, live captions and the retained paste field. Fix material issues and link smaller follow-ups. Run whole-file Svelte autofixer where available for the previously trimmed or unchecked components, including LatticeEditor, AtticHeader, Lab, Gallery, App and the four recent UI fixes. [Code review](ux-program-evidence/close/ue-z4-code-review.md) · [routes review](ux-program-evidence/close/ue-z4-routes-review.md)

### Final gate and release

**UE-Z1, UE-Z3, UE-Z6, UE-G1.** Run the full `pnpm check` on merged main with the machine idle. The earlier parallel sim run timed out on nine cases. All nine passed in isolation. Keep the final build and budget measurements with the tested SHA. UE-Z5’s legacy audit identified live consumers for the aliases, Button and BackLink. [Measurements and audit](ux-program-log.md)

- Confirm CI deployment, then test **installed production** under the deployed base path with a real test save. Confirm service-worker control, go offline, reload each screen family and check shipped fonts/art. Record outcomes and SHA. If the available Preview lacks install or offline controls, keep UE-Z3 open for a capable browser/device.
- Record the accepted screen rules in DESIGN §11, the phone and desktop results in the UX design doc, and the art, motion, shell and offline contracts in TECH §7. Run the ledger against all seven subsystem plans. Mark each subsystem Built only after its open and prose-only IDs have a recorded disposition and its required checks pass. Update BL-135 and BL-73 for delivered scope, retain BL-100’s invention/shelf audit and residual BL-75, and file specific desktop gaps. Offer the deployed whole-game playtest (UE-G1 / UX-G3), including optional fight feel (FT-G2). Player feedback can follow the build.

## Working through Tandem

The parent owns the status, integration, named Preview session and final evidence. It can drive remaining browser checks directly on the same tested build. Inspect session tools and existing previews first. Use the phone preset, take screenshots of the missing states, and inspect browser errors. Approvals belong to the session requesting the launch. Record a missing browser capability against the affected check.

For a separable code or art change, commit the brief inputs on main, name the base SHA and owned paths, and start a Git worker with `git: true`. Use the imported `tandem/<sid>/<branch>` ref to review its diff and `message_subagent` for a correction. Keep partial work reachable. After integration, check for unique commits, untracked work and raw masters before retiring the worker checkout. CLI fallback handoffs use patches. [Worker instructions](../../.claude/skills/implement/templates.md#worker-addendum)

For implementation sessions, use Claude Sonnet 5.5 medium or Haiku 5.5 high for code and review. Reserve Codex Terra 6.1 medium or Sol 6.2 medium workers for art and images unless the player overrides a task. Read current usage at dispatch. Hold new Claude tasks above 80% of the five-hour window and apply the usual weekly guard. Reports stay under 200 words and identify unverified checks.

Run the repository fast gate before commits during a build. Share one final merged full gate, route evidence, review disposition and release record across the subsystem close rows.
