# UX close implementation packs

The phone target is 375×812. The parent owns the shared `dev` Preview and close evidence. Each pack runs on its own Tandem Git branch.

## UH-V · Home header menu

Branch `build/ux-home-menu`. Owns `src/ui/components/common/AppHeader.svelte`, `src/ui/components/home/HomeStrip.svelte`, `src/ui/components/study/AtticHeader.svelte`, and a targeted header regression test under `tests/ui/`. Budget 35 minutes total and 20 minutes per command.

The positioned HomeStrip and AtticHeader wrappers contain the absolute menu overlay. In the Study at 1000×900 the About panel is only a header tall and the scrim does not cover the lattice. Other HomeStrip callers can have the same containing block. Read the [desktop evidence](ux-program-evidence/close/ux-desktop-check.md), HomeStrip and AppHeader. Mount the existing MenuSheet at the screen-level containing block for the Study, doorway and subroom headers. Reuse Sheet and its focus stack. Preserve the header art, note placement, title and controls, the trigger’s expanded state, and the default menu behavior of ordinary AppHeader callers. Keep the change at these call sites if possible. [W3C modal pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)

Verify a targeted structural regression test and `pnpm check:fast`. Report what whole-file Svelte autofixer could check. The parent will confirm Study About, a subroom menu, focus return and a scrim click on the lattice at desktop and phone size.
