# Recipe: a floor set (tile-opaque, A–D)

Make at least four opaque 128×128 variants with distinct stone patterns and shared edge pixels.
Use procedural structure with painted skin, even lighting and no baked grid or marks. [Floors design](../floors-design.md)

1. Crop and resize the candidates to 128×128. If baked light remains, compare a scratch
   `flattenLight.mjs` pass before seam blending or edge matching. [Lighting experiment](../experiments/tiles-light.md)
2. Share the approved reference edges. `art:process --tile` blends against a half-offset
   copy, and `--edge-from` also triggers that blend. Use the `matchEdges` helper directly
   for already periodic floors that only need a shared edge ring.
3. Run `node scripts/art/ghostCheck.mjs <tile> ...` on the final variants for advisory
   flags. Review `pnpm art:sheet <pack>` for 3×3 self-tiling, mixed A–D joints and seeded
   7×7 and 7×9 repeats in colour and greyscale. Regenerate visible frames or repeats from
   the shared base, and keep high-contrast features inside the edge ring.
