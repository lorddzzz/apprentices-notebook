# Recipe for a figure

Figures use role `figure`, 128×176 alpha, contact (64,160). Bosses use role `boss-figure`, 192×256 alpha, contact (96,232).

1. Attach the approved identity when it exists. For finish, attach the Seam dummy and approved Draughtsman. Tell the model to use these two images **for paint grain, edge treatment and value grouping only**. Keep glossy anchors out of the reference set. Give the district swatches as hex values. Use `transparent_background: true` and explicit reference paths. [Seam dummy](../../../src/assets/art/foes/seam/dummy.webp), [approved Draughtsman](../../../art-src/anchors/party/draughtsman.approved.webp)
2. Lead with the silhouette key and props. Specify an isolated full-body, high three-quarter stance with visible feet on the baseline and no baked shadow. Ask for “dry opaque matte gouache, two or three broad, flat value masses per material, visible brush grain, sparse engraved ink at material edges, faint diffuse upper-left light. No specular highlights, no rim light, no glossy plastic, not a 3D render. No airbrush gradients.” Keep the house negatives and follow the style sheet’s pronoun rules. Generate at the largest available size, with at most two rounds of regeneration. [Style sheet](../style-sheet.md#5-prompt-recipe)
3. Inspect the native cutout on white and night and check the silhouette alongside its siblings at 24 px in greyscale. Run `gloss.mjs`. An index at or below the approved maximum (110.6 rounded) clears the numeric check. Above it, compare the candidate with the approved finish and use the direct peak score to compare drafts of the same subject. Record the palette or finish evidence for any above-threshold acceptance. Keep highlight compression and desaturation optional for isolated bright patches. [Gloss script](../experiments/scripts/gloss.mjs), [Tracer experiment](../experiments/figures-matte.md)
4. Run `contact.mjs` on the original cutout to prefill contact and body height. Confirm both visually in **source pixels**. Contact is the centre of the grounded support and height runs from that baseline to the top of the head or hat. Keep raised feet, hems and prop tips out of the contact measurement. [Contact estimator](../experiments/scripts/contact.mjs)

   ```sh
   pnpm art:process /tmp/pell.png units/shared/draughtsman --ship --role figure \
     --size 128x176 --alpha --ground-contact 512,1380 --height 1180
   ```

5. The processor scales the declared height, places the contact at the role’s baseline, composes the shadow and writes the 48 px greyscale silhouette. Review the processed figure with `pnpm art:sheet <pack>` at 24 px greyscale and real cell size on both tile grounds. Derive portraits and cards from the same identity by crop or referenced edit. Use `--role portrait --size 192x192` or `--role card --size 222x330`, both opaque.
