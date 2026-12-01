# Handwriting below 20 px

The [UX program default](ux-decisions-review.md) is EB Garamond Italic for small notes. In `src/ui/theme.css`, `--font-hand-small` aliases the existing serif stack. Pair it with `font-style: italic` to select the shipped italic face.

The baseline had 33 uses of `var(--hand)` in `src/`. This audit lists the 19 below 20 px, including inherited sizes and SVG text. Sizes come from the current source and the browser's usual 16 px default where noted. Paths are relative to `src/ui/`.

| File | Rule or text | Size | Suggested token | Status |
| --- | --- | --- | --- | --- |
| `components/RuneGlyph.svelte` | Initial at `y="27"` | 18 SVG units | `--font-hand-small` | Switched |
| `components/RuneGlyph.svelte` | Question mark at `y="26.5"` | 18 SVG units | `--font-hand-small` | Switched |
| `components/RuneGlyph.svelte` | Fallback initial at `y="26.5"` | 18 SVG units | `--font-hand-small` | Switched |
| `components/battle/BossHeader.svelte` | `.name` | 15 px | `--font-hand-small` | Switched |
| `components/battle/EndOverlay.svelte` | `.note` | 16 px | `--font-hand-small` | Switched |
| `components/battle/RivalSheet.svelte` | `.opening` | 17 px | `--font-hand-small` | Switched |
| `components/battle/RivalSheet.svelte` | `.plan` | 18 px | `--font-hand-small` | Switched |
| `components/bench/MethodRow.svelte` | `.none` | 16 px (inherits browser default) | `--font-hand-small` | Switched |
| `components/bench/WriteSheet.svelte` | `.headline` | 18 px | `--font-hand-small` | Switched |
| `components/common/BeingRewritten.svelte` | `.hand` | 18 px | `--font-hand-small` | Switched |
| `components/map/DistrictNode.svelte` | `.margin-link` | 17 px | `--font-hand-small` | Switched |
| `components/map/DistrictNode.svelte` | `.line` | 17 px | `--font-hand-small` | Switched |
| `districts/inkedPage/PagesSlot.svelte` | `.page`, inherited by `.name` | 17 px on `.name` | `--font-hand-small` | Switched |
| `districts/inkedPage/PagesSlot.svelte` | `.blank` | 15 px | `--font-hand-small` | Switched |
| `districts/lowerSeam/StairSlot.svelte` | `.go` | 17 px | `--font-hand-small` | Switched |
| `districts/seam/SeamMargin.svelte` | `li` | 19 px | `--font-hand-small` | Switched |
| `districts/seam/SeamMargin.svelte` | `.quiet` | 19 px | `--font-hand-small` | Switched |
| `screens/Combat.svelte` | `.failed button` | 18 px | `--font-hand-small` | Switched |
| `screens/Handover.svelte` | `.gifts` | 18 px | `--font-hand-small` | Switched |

The folded Glyph tile uses upright Garamond because italic accents can touch the folded corner.

The drawing depth line, credits apprentice names, and handover body and signature now resolve to 20 px via `--type-lg`. The drawing editor's empty page tab already uses serif italic at 14 px.
