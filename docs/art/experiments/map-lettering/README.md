# Trip map lettering probe

**Use A as the starting point.** At 375 × 812, its upright tagline reads fastest across the river. The cream halo hugs the strokes closely enough for the riverbank and dashed route to stay visible around the label.

Open any HTML file directly from the checkout. Each uses the painted Halvemeer map and the Seam and Lampwater ink patches at their original map positions. The crop follows the supplied phone reference. Lampwater represents an entered district, and the pale plot to the right of the Seam stays unnamed. A dashed sample route crosses the label to test another busy background. The mockups use a simplified, static map header and embed the game's font files for local browsing. [Font licenses](../../../../public/fonts/LICENSES.txt)

| A · Letter halo | B · Paper wash | C · Ink underline |
| --- | --- | --- |
| [HTML](variant-a.html) · [2× PNG](variant-a.png) | [HTML](variant-b.html) · [2× PNG](variant-b.png) | [HTML](variant-c.html) · [2× PNG](variant-c.png) |
| <img src="variant-a.png" width="210" alt="Upright Garamond with a cream halo following each letter"> | <img src="variant-b.png" width="210" alt="Script title and italic tagline with a soft paper wash"> | <img src="variant-c.png" width="210" alt="Small caps, a short ink underline, and an italic tagline"> |

- **A.** 34 px EB Garamond semibold, 15 px regular tagline and layered cream text shadows. The name holds up over the dashed route, and the tagline stays clear even at the far right in the water. The tight halo is visible along the river edge.
- **B.** 40 px Pinyon Script and 15 px EB Garamond italic with a soft CSS radial wash under each line. The title comes closest to the owner's hand. The long oval wash lightens the river between words, and the italic tagline takes longer to read at a glance.
- **C.** 34 px EB Garamond semibold small caps with light tracking, a short tapered CSS ink stroke, and a 15 px italic tagline with a letter halo. This feels like a surveyor's label. The wider title and underline give the selection more presence, and the tagline gives up some of A's clarity.

[B with PNG backing](variant-b.html#png) uses the same type and positions as B. The [2× comparison capture](variant-b-png.png) shows the generated stain fading early under the end of the tagline, where it crosses the water. The CSS wash gives that end more coverage. The [transparent stain sample](paper-stain.png) was made with one built-in ImageGen call and downscaled to 650 × 216, preserving alpha. The generated edge has a slight irregular rim. The style sheet calls for clean paper behind lettering, which favors A's CSS halo for production.

## Contrast

Approximate luminance ratios for the 15 px tagline at 2×. I isolated glyphs with a white-on-black mask, kept pixels with at least 90% coverage, and compared solid ink `#2b2118` against the screenshot at those same coordinates with the text fill hidden. The last column considers only positions where the underlying art fell below 4.5:1 before the backing was applied. These are local raster measurements and exclude the thin antialiased edges of the type.

| Variant | Lowest on bare map | Lowest with backing | 10th percentile with backing on low-contrast art |
| --- | ---: | ---: | ---: |
| A · Letter halo | 2.89:1 | 9.22:1 | 11.33:1 |
| B · CSS wash | 2.93:1 | 5.36:1 | 7.30:1 |
| C · Ink underline | 2.68:1 | 7.55:1 | 8.50:1 |
| B · PNG wash | 2.93:1 | 2.93:1 | 3.79:1 |

## Production brief

1. Use warm near-black ink and start with A's 34 px semibold name and 15 px upright tagline. Keep the full Seam line at 375 px. Allow wrapping on tighter screens or at larger text settings.
2. Apply a flat warm-cream CSS halo that follows the glyphs. Tune it on the dark river and on route crossings before checking it on lighter paper. Keep any optional pen stroke short and reserve it for the selected name.
3. Anchor the selected label near its district artwork. Give entered districts a 15 px name only, and leave undiscovered plots pale and unnamed. Include the river, route crossings and neighbouring labels in the iPhone layout check.

## Verification

Reviewed the mocks in Tandem Chromium at 375 × 812 with touch emulation, then exported 750 × 1624 captures at 2×. The browser snapshots contain the requested title, tagline and Lampwater label. The line fits within the map in all versions. The probe is static HTML and CSS. iPhone Safari rendering and game interactions were outside this check.

Type checking, lint, art validation and 28 focused map tests passed. The full suite hit a calibration simulation timeout, and all seven tests in that file passed on an isolated retry. The broader non-simulation run was stopped before it returned a summary.

<details>
<summary>ImageGen prompt</summary>

> Generate one abstract warm cream paper-light stain overlay on a genuinely transparent canvas, for a code-rendered district label over an ink-and-wash city map. A single wide, shallow, horizontal haze (roughly 6:1) centered with generous transparent margins; broad flat warm paper tone #F1E6CC, smooth feathering to zero alpha, nearly flat clean interior, just a slightly asymmetric soft perimeter. No visible grain, paper fibers, hard outline, speckles, scenery, frame, cast shadow, lettering, glyphs, numbers, watermark, or UI. It should look like a small area of diluted wash gently lifted from paper. A transparent landscape PNG, no matte.

</details>
