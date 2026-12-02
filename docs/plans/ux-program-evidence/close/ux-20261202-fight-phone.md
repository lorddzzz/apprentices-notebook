# Fight and type phone checkpoint · 2026-12-02

Source `453683d` (app changes through `467f9d0`). Tandem `dev`, Chromium 153, 375×812 phone preset with touch, normal motion, isolated memory saves. Each fixture opened in a fresh document and reached `data-fixture-state="ready"`.

| Check | Observation |
|---|---|
| `fight-aim`, `fight-confirm` | Bolt aim prompted for a target and showed Cancel. Confirm showed the F3 aim preview and **Confirm Bolt right**. |
| `fight-spell-sheet` | **Pell’s spells** opened with Bolt → Shove and Bolt → Strike, both at 5 of 5 charges. |
| `fight-busy`, `fight-log-sheet` | Step 3 of 5 read “Bolt lands at F3” and board marker 3 sat on F3. Field notes included that event. The ordered round list counted it as entry 9, including earlier events in the round. The pocket and Field notes buttons were disabled during the frozen cast. Skip restored **End turn** and **Field notes**. [Frozen cast with log](ux-20261202-fight-log-sheet.png) |
| `fight-burst-beat`, `fight-first-beat` | Conduct appeared as a Burst card with the board visible underneath. Fire also appeared as a Burst card, without the gold first-time treatment. The real fight’s Bolt cast did display a gold First Time card in the log fixture. [Conduct](ux-20261202-fight-burst-beat.png) · [Fire](ux-20261202-fight-first-beat.png) |
| `pocket-readonly` | Tapped Pell’s A2 Bolt socket and switched to Joost and back. Pell still had Bolt at A2 and Strike at C2. This covers tap and seat switching in the battle pocket. |
| `fight-boss`, `gallery-glyphs` | The Seam boss title, marginalia, 72/72 HP and “writes Ink on F7–G7” fit in the captured header. Gallery rune labels and both named glyph sockets fit in the captured rows. [Boss header](ux-20261202-fight-boss.png) · [Gallery](ux-20261202-gallery-glyphs.png) · [Glyph sockets](ux-20261202-gallery-sockets.png) |

Preview reported blocked Chromium background requests and no local page exceptions or failed app requests in this pass. Frozen playback stays frozen when tapped, so the two live acceleration rates still need a timed cast. The occupied jar/FX overlap, remaining type treatments, read-only hold/lift, real-save doorway with draft preservation, and Svelte autofixer checks remain open.
