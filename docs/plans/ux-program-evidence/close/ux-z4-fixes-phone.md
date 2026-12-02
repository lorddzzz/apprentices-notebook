# UE-Z4 review fixes at phone size

Tandem Chromium `dev` at 375×812 with touch. Local `9ecd0f3` with the reviewed changes from worker tip `f525711a` applied.

| Check | Observation |
|---|---|
| Fight outcome | `fight-won` and `fight-lost` reached ready and exposed named Victory and Defeat regions. The board and Log and Continue controls remained visible. The populated end status was “The party wins” or “The party is wiped out.” The visible caption had no live-region attributes. [Victory](ux-z4-fight-won.png) · [Defeat](ux-z4-fight-lost.png) |
| Rival and Codex | Opened the Lamplighter’s sheet. HP and both remaining-charge labels were legible. A dedicated test notebook with the first Bathhouses ledger showed Tepid and its author line under Codex → Papers. [Rival](ux-z4-rival.png) · [Codex](ux-z4-codex-papers.png) |
| Lazy screens | Gallery’s glyph page and the Lab sandbox loaded normally. Preview reported no local page exceptions or failed app requests. |

The worker’s fast gate passed. The parent’s two targeted suites passed all 20 tests. Screen-reader announcement, an emulated OS motion setting, a deliberately failed lazy request and full-file Svelte autofixer output were unavailable in this pass. The motion implementation follows the shared duration token and the reduced-motion media query. [W3C motion technique](https://www.w3.org/WAI/WCAG22/Techniques/css/C39) · [W3C status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) · [Svelte await blocks](https://svelte.dev/docs/svelte/await)
