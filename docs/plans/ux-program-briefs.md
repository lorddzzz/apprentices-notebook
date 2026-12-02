# UX close implementation packs

The phone target is 375×812. The parent owns the shared `dev` Preview and close evidence. Each pack runs on its own Tandem Git branch. Both have a 45-minute wall-clock budget and a 20-minute limit per command.

## UE-Z4 · Review fixes

Branch `build/ux-z4-fixes`. Owns `src/ui/components/board/TileLayer.svelte`, `src/ui/components/battle/{EndOverlay,BattleView,RivalSheet}.svelte`, `src/ui/components/study/SeatCard.svelte`, `src/ui/screens/Codex.svelte`, `src/app/App.svelte`, and targeted tests under `tests/ui/` for these behaviors.

Read the two UE-Z4 follow-up reports and the adjacent components. Use the existing motion tokens and reduced-motion pattern. Keep the flame visible in its static state. Give the inline fight result an accessible name and announce the result once with a stable status region where feasible. Preserve the inspection/masking contract, action buttons and game state. Improve contrast on the cited informational text using existing tokens. Give failed Lab and Gallery lazy imports a visible recovery action to Study, with the route and notebook intact. Keep dev gating and lazy loading.

Use [reduced motion](https://www.w3.org/WAI/WCAG22/Techniques/css/C39), [status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html), [text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [Svelte await blocks](https://svelte.dev/docs/svelte/await). The parent attempted Modern Web Guidance, and its package registry was unreachable. Run whole-file Svelte autofixer where the worker can send the whole file and report any gaps.

Verify targeted tests and `pnpm check:fast` before committing. Provide selectors or fixtures for the parent’s phone pass. Keep assistive-technology, emulated-motion and failed-request claims open unless verified on a capable surface.

## FT-19 and UT-6 · Fixture fixes

Branch `build/ux-fight-threshold-fixtures`. Owns `src/app/dev/fixtures.ts`, `src/app/dev/fixtures/playbackFixtures.ts` and `tests/app/fixtures.test.ts`.

Read the fight phone evidence, the loader and the nearest existing fixture tests. Replace the canal-lock intro todo with assertions for an initially visible intro and the Enter action mounting the fight. Preserve the existing `threshold-canals` fixture’s initial state for Preview callers. Diagnose the non-gold Fire fixture. Keep the fixture frozen at a genuinely new named discovery, reuse the existing golden Bolt cast recipe if the Lab intentionally suppresses discoveries, and assert the selected beat’s identity and first-time flag. Keep the Conduct fixture for ordinary burst coverage. If a production change is needed, report the cause and smallest proposed edit for review. Do not edit combat rules or persistent saves.

Run `pnpm exec vitest run tests/app/fixtures.test.ts` and `pnpm check:fast` before committing. Provide Preview reproduction steps. The parent owns phone screenshots.

## UH-V · Home header menu

Branch `build/ux-home-menu`. Owns `src/ui/components/common/AppHeader.svelte`, `src/ui/components/home/HomeStrip.svelte`, `src/ui/components/study/AtticHeader.svelte`, and a targeted header regression test under `tests/ui/`. Budget 35 minutes total and 20 minutes per command.

The positioned HomeStrip and AtticHeader wrappers contain the absolute menu overlay. In the Study at 1000×900 the About panel is only a header tall and the scrim does not cover the lattice. Other HomeStrip callers can have the same containing block. Read the [desktop evidence](ux-program-evidence/close/ux-desktop-check.md), HomeStrip and AppHeader. Mount the existing MenuSheet at the screen-level containing block for the Study, doorway and subroom headers. Reuse Sheet and its focus stack. Preserve the header art, note placement, title and controls, the trigger’s expanded state, and the default menu behavior of ordinary AppHeader callers. Keep the change at these call sites if possible. [W3C modal pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)

Verify a targeted structural regression test and `pnpm check:fast`. Report what whole-file Svelte autofixer could check. The parent will confirm Study About, a subroom menu, focus return and a scrim click on the lattice at desktop and phone size.
