# Home menu fix and map measurements

Tandem Chromium `dev` on local `2d3c5b6` with the `3780d637` menu changes applied. The managed Vite process had started on an earlier build, so About retained that launch’s build stamp. The screenshots show the checked local changes.

## Home menu

- At 375×812 touch and 1000×900 mouse, opened Study → Menu → About. The full sheet appeared at the bottom of the app column, including the notebook name, build identifier and Back. Tapping or clicking the scrim over the lattice dismissed it and restored focus to Menu. [Phone](ux-home-menu-phone.png) · [Desktop](ux-home-menu-desktop.png)
- Repeated About and scrim dismissal in Codex and the quiet doorway at both sizes. The default fight header menu also dismissed and returned focus at phone size. Preview reported no local page exceptions or failed app requests.
- The worker’s whole-file Svelte autofixer passed for HomeStrip. AppHeader and AtticHeader remain open.
- The merged fast gate passed all 9,254 tests across 483 files, with 16 existing todos.

## Map measurements

Measured CSS-scale target bounds from individual element screenshots in the 375×812 phone viewport.

| Target | Width × height |
|---|---|
| Study back link | 64×45 px |
| The Seam | 89×44 px |
| Try the Lampwater lock | 134×44 px |
| Set out | 80×44 px |
| Not yet | 83×44 px |

In the Underjoin map fixture, the plate was 398×1900 CSS px at viewport width 430 px and 448×1900 within the 480 px desktop column. The Seam node stayed at 50% across and 72% down. Its ink crop kept the same centre at both widths. The Underjoin crop mounted with unchanged percentage bounds. This checks registration of the sampled crops and targets.
