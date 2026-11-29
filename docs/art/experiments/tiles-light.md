# Floor lighting and ghost checks

Both tools are standalone and advisory. The experiment used the current opaque 128×128
WebPs, the sheet's seeded 7×9 boards at 51 px per cell, and 3×3 repeats in colour and
greyscale. The style target is even, low-contrast ground with light supplied by the scene
or code. [Style sheet §10](../style-sheet.md#10-known-drift-and-study-conflicts)

## Flatten the baked light

`flattenLight.mjs` subtracts a large-sigma Gaussian RGB baseline and restores each
material's mean before 8-bit rounding. Floor boundaries wrap on both axes. A kerb band
and its floor get independent baselines, with wrapping along the kerb by default.
`--ink-box` separates a rounded ink shape from its ground using its pixel geometry.
`--clamp` extends the edge pixel for unwrapped plates or border drafts. `--tame-glow`
fades bright residual marks inside broad highlights and restores the removed mean.

Representative scratch runs from the repo root (Node 24 and the repo's Sharp):

```sh
out=$(mktemp -d)
tiles=src/assets/art/tiles
node scripts/art/flattenLight.mjs "$tiles/cartographers/border.webp" "$out/border.png" --sigma 8 --kerb right,8 --clamp --tame-glow
node scripts/art/flattenLight.mjs "$tiles/cartographers/outline.webp" "$out/outline.png" --sigma 8 --ink-box 17,17,93,93,13 --tame-glow
node scripts/art/flattenLight.mjs "$tiles/cartographers/blank.webp" "$out/blank.png" --sigma 8 --clamp --tame-glow
node scripts/art/flattenLight.mjs "$tiles/cartographers/floor-a.webp" "$out/floor-a.png" --sigma 8
node scripts/art/flattenLight.mjs "$tiles/inkQuarter/floor-b.webp" "$out/floor-b.png" --sigma 8
```

| Tile | Corner luma excess¹ | Corner warmth excess¹ | Material separation |
|---|---:|---:|---|
| cartographers border | 40.70 → 0.16 | 46.56 → 0.95 | Kerb joint still clear (61 → 53 luma across columns 119/120) |
| cartographers outline | 49.07 → −0.26 | 38.28 → 3.20 | Paper-to-ink contrast 129 → 124 luma |
| cartographers blank | 20.89 → 0.90 | 16.41 → 1.21 | Even ground |

¹ Mean sRGB luma or R−B difference between two same-material patches. Border and blank
used 24×24 patches at (0,0) and (0,72). Outline used 13×13 patches at (25,24) and (75,70).

The obvious warm glow cleared on the repeat boards. Faint corner marks and a little
outline edge shading remained. Each sample's mean RGB drifted less than 0.01 steps per
channel, and fine-detail luma RMS in the unlit interior stayed within 12% of the original.
Cartographers floor-a retained its grain and joints, with some painted shading lost.
Its 7×9 lattice score fell from 1.43 to 1.21. The inkQuarter floor-b ghost square
survived, and the detector still flagged it, even as its set's lattice fell from 2.02
to 1.35. Both sets still passed mixed joints, with higher worst joint steps after flattening.

An unmasked blur pulled paper colour into the ink and softened the kerb. Wrapping the
unwrapped border draft carried a dark dip to the opposite end. Blur alone left brighter
corner marks than the local trim. Flattening can soften intentional shading, so compare
before and after at cell scale.

## Flag frames, motifs and colour spots

`node scripts/art/ghostCheck.mjs TILE [TILE ...]` prints per-tile JSON with scores and
flags. Use decoded, opaque 128×128 floors. Each blur wraps; σ is in native pixels.

| Signal | How it is measured | Flag threshold |
|---|---|---|
| Frame | On luma blur(3) − blur(10), pair same-polarity row and column projection peaks within ±6 px of 0 or 64 | Both axes reach **0.42 luma** and **2.30×** their projection RMS |
| Half-offset motif | Square root of positive (64,64)-lag covariance on luma blur(6) − blur(18) | At least **1.80 luma** and **0.45×** the RMS of luma blur(1.5) − blur(6) |
| Colour spot | Peak magnitude of blur(3) − blur(18) on the R−G and B−G planes | At least **7.0** sRGB steps |

The reproduced scores matched the saved calibration. **10/11 visually suspect floors**
flagged and **0/17 controls** flagged (cartographers a–d, bathhouses a–d, inkedPage
a–d, seam a–e). Nine other floors were unlabelled. All nine sets passed the existing
7×9 lattice check. The detector caught inkQuarter b's frame at **1.82 luma / 3.12×**.
Canals a's repeated coursing escaped it (half-offset motif 1.47 luma / 0.57×).
These thresholds were fitted on this set. Keep visual review of the full board.

## Pipeline and future wiring

1. Crop and resize to 128×128. Compare a scratch flatten against the original and keep
   the correction only where it improves the repeat. Use wrap for periodic floors and
   choose material masks for bordered or inked tiles.
2. Make nonperiodic candidates seamless where needed, then share the approved set edges
   and encode. `--edge-from` currently also runs the half-offset blend, so a periodic
   source that only needs edge matching requires those steps to be invoked independently.
   [Floors design §2](../floors-design.md#2-why-codex-floors-failed-q-s-thermae-and-what-passed)
3. Run the ghost check on the final decoded variants, followed by the sheet's mixed
   joints, seeded board repeats and visual review in colour and greyscale.

To wire this later, call `flattenLight` as an opt-in in the processor's opaque-tile branch,
after resize and before `makeSeamless` and `matchEdges`. Call `ghostReport` on each floor
variant before the sheet's 51 px resize and show its warnings alongside the lattice score.
