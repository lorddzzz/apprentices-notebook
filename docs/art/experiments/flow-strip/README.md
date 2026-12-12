# Study rune flow strip · art probe

Static exploration at 375 CSS px wide. Each mock shows **Bolt → Ink → Strike** with **Ink selected**, then a six-rune scroll case with the same selection. The long sample draws Bolt → Ink → Fork, with Strike → Shove on the left path and Guard on the right path. The miniature board and tray show the strip in context. Selection is fixed, and the mock leaves out the existing charge pips so the comparison focuses on order and selection.

Open the HTML from a checkout and swipe the longer strip sideways. The PNGs are 750 × 1624, captured at 375 × 812 with device pixel ratio 2.

| Variant | Mock | Initial and scrolled views | Phone-size verdict |
| --- | --- | --- | --- |
| A · Ribbon and seals | [HTML](a-ribbon.html) | [Initial](a-ribbon.png) · [Scrolled](a-ribbon-scrolled.png) | Best fit for the Study. The blue double ring and heavier Ink label clearly match the selected socket. The three arrows read at a glance. The folded lip and swallowtail give it a distinct shape, though the swallowtail uses space exactly where the long chain needs room to scroll. |
| B · Handwritten scrap | [HTML](b-scrap.html) | [Initial](b-scrap.png) · [Scrolled](b-scrap-scrolled.png) | Most compact. The large italic names and arrows read quickly and the blue underline holds up. The small in-line glyphs are harder to match to a board socket, and the numeral and connector arrangement gets busy near Fork. |
| C · Brass and wax | [HTML](c-rail.html) | [Initial](c-rail.png) · [Scrolled](c-rail-scrolled.png) | Strongest physical treatment. The lifted Ink seal stays visible, but the gold halo has less of a visual connection to the board's blue selection ring. The thin thread and gold arrowheads are slower to scan than A's dark arrows. The rail also takes the most height. |

The long samples expose a real trade-off. At the start the clipped edge suggests more content, and after scrolling both branch outcomes are legible. At full scroll, Ink is either near the left edge or partly clipped. The board crop still shows the selected rune. The mock tests the layout and visual language with a fixed example.

## Production brief

1. **Start with A, with B as the compact reference.** Use one continuous matte parchment ribbon, 20–22 px glyphs and readable names on a quiet face. Match the board's blue selection ring and reinforce it with label weight. Use B's tighter spacing to limit how much vertical room the strip takes from the lattice and tray.
2. **Have code draw everything that reads or changes.** Use compiled traversal and stable board socket identity for the order, branches and selected rune. Keep the names, glyphs, arrows, selection, branch connectors, charge pips, spell count and reading-dialog affordance in code. Paint the parchment, fold, timber lip and perimeter wear. Give the painted base a stretchable quiet middle and reserve its end caps outside the content lane.
3. **Design overflow around the branch and the selection.** Keep horizontal scrolling local to the strip, signal hidden content, preserve the current reading position during manual scrolling and bring the selected node into view when the board selection changes. Give the branch exit enough space for its arrow and ordinal. Reserve space for live charge and spell-count indicators, then test six runes plus a branch at 375 px with those indicators present.

## Painted base and verification

[Painted ribbon](painted-ribbon.png) is a 1000 × 175 native-alpha PNG used in A. One built-in image generation call used the current Study spell strip and drawer top as references plus the [Study palette](ribbon-palette.png). The [exact prompt](ribbon-prompt.txt) records the recipe. The tool returned 2172 × 724, which was cropped around the cutout and downsampled. Checked on white and dark grounds at 375 px. The surround is clear at sampled edge points, and three interior alpha samples were 253, 253 and 254. Generation ID `01a26b48-6e4d-71c3-8375-ed0655e2608c`. The tool exposed neither model nor seed.

| Reference | SHA-256 |
| --- | --- |
| `src/assets/art/ui-plates/home/spell-strip.webp` | `e1b1ab25cc80dd588b1e3ecabd57fd2ffbc905375afee2d95da97f2bc4386948` |
| `src/assets/art/ui-plates/home/drawer-top.webp` | `d0c1620cca5f19523bd1363aabf26343fa70218bfb744895464879b687c66185` |
| `ribbon-palette.png` | `e26f164a38d91ec72e7b53a1c6821c39bc8bfb90fcfb8680360d8026e3874d86` |

Verified in Tandem Chromium at 375 × 812. Browser snapshots showed the six expected names, horizontal scrolling revealed Shove and the Guard branch, and the mock pages reported no runtime errors. Glyph paths are from `src/ui/runeArt.ts`, which supplies `RuneGlyph.svelte`. The supplied Study screenshot guided the spacing and material choices. Live board selection, charge display, and iPhone Safari behavior remain outside this static probe.
