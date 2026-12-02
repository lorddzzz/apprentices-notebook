# Fight and Threshold fixture follow-up

Tandem Chromium `dev` at 375×812 with touch. Local `78e8c97` with the reviewed fixture changes and readiness adjustment applied. Fixtures used isolated memory notebooks.

| Check | Observation |
|---|---|
| First-time and burst cards | The Seam’s `fight-first-beat` froze on “Step 3 of 5 · Bolt lands at F3” and showed the gold First Time card for the newly witnessed Bolt line. With `step=2`, the fixture reached ready on the ordinary aim step. Lab does not record first-time lines, and Conduct retained its ordinary Burst card. [Gold Bolt card](ux-ft-ut-first-beat.png) |
| Live speed and Skip | Confirmed Pell’s cast from `fight-confirm`, which plays live. The two consecutive taps on the active beat changed its arrival timing from 140 ms to 70 ms and then to the 60 ms minimum. Skip restored End turn. Field notes included the cast, Bolt landing, ink and final Strike. |
| Occupied jar | Gallery → FX → Jar opens showed the rat and the jar together at C2, with the rat’s HP pips still visible. The animation reached its replay state. [Occupied jar](ux-ft-ut-jar.png) |
| Threshold fixture | The canal lock initially displayed its preview and Enter, with no End turn. Tapping Enter removed the intro and mounted the fight with Retry and End turn. The server-rendered regression test covers the initial screen. [Canal-lock intro](ux-ft-ut-threshold-intro.png) |

The merged fast gate passed all 9,251 tests across 482 files, with 16 existing todos. The two targeted suites passed all 36 tests with 3 existing todos. Preview reported no local page exceptions or failed app requests.
