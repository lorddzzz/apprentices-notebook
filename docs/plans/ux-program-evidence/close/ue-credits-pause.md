# UE credits pause fix (findings 1-3 of ue-z4-code-review.md)

Branch `build/ue-credits-pause`, base `fffc006`. Change: `src/ui/screens/Credits.svelte` only.

- Finding 1: Pause/Resume button beside Skip (one stable element, so focus stays; hidden under reduced motion); window is a focusable named region (`role="region"`, `aria-label="Credits"`, `tabindex={0}`, focus-visible ring) so arrow/Page keys scroll it (WCAG G4 / 2.2.2).
- Finding 2: the pressing pointer is tracked by id; mouse gets pointer capture; up, cancel and lostpointercapture all clear `touching`.
- Finding 3: presses on nested buttons/links are ignored by the window handler.
- Tab order: Pause/Skip precede the scroller in the DOM (z-index keeps them top-right), so Tab never reaches the end button first.
- Unchanged: Skip, record-once, touch pan/tap, reduced-motion list.

The worker's `pnpm check:fast` passed (481 files, 9,236 tests); the parent reran both Credits test files (9 passed). The whole-file Svelte autofixer was unavailable to the parent and was not run on the real file by the worker.

Tandem Preview verified the `credits-full` fixture. Desktop Tab focused Pause, Space changed it to Resume while retaining focus, and the next two Tabs reached Skip and the named Credits scroller. PageDown moved the focused scroller while paused. Enter resumed playback, and a mouse click inside the roll paused it again. At 375 × 812, tapping the button paused the roll, tapping inside the roll resumed and paused it, and Skip returned to Study. [Paused phone screenshot](ue-credits-pause-phone.png)

Preview exposes click and tap but no pointer-down/up sequence or reduced-motion switch, so release outside the scroller, pointer cancellation and reduced-motion emulation were not browser-tested. The paused status line can visually overlap a crest near the bottom of the viewport.
