# Figure finish experiment

The shipped Cartographers figures show harder highlights and smoother, glossier modelling than the Seam foes and party units in the approved comparison group. The best Tracer uses matte gouache wording and the Seam dummy and approved Draughtsman as finish-only references. Its peak score fell from 59.9 to 26.9 (55%), and its pointed hood and open compass read at 24 px in greyscale. Its edges read cleanly over white and night.

## Gloss calibration

The gloss script crops to alpha ≥235, normalizes the long edge to 128 px and scores solid pixels. Luma uses Rec. 709 weights on sRGB code values. The peak score finds pixels at or above P65 that fall away along at least two axes at radius two, with all eight neighbours solid. It averages the strongest drops over 3% of the valid interior, counting unfilled places as zero. The score measures tight bright peaks in luma steps. The luma tail is P99 − P90. The cohort index is luma P99 − 2 × HSV saturation P90 in percentage points. [Gloss script](scripts/gloss.mjs)

| Shipped WebP | Peak | Luma tail | Saturation P90 | Cohort index |
| --- | ---: | ---: | ---: | ---: |
| Seam dummy | 31.2 | 39.0 | 54.7 | 66.9 |
| Seam familiar | 30.4 | 67.5 | 36.8 | 94.9 |
| Seam Marginalia | 46.7 | 16.0 | 54.4 | 110.6 |
| Seam rat | 41.8 | 38.7 | 28.3 | 77.1 |
| Seam sentry | 53.1 | 55.0 | 53.8 | 68.6 |
| Party copyist | 32.0 | 16.7 | 49.4 | 56.0 |
| Party draughtsman | 44.4 | 35.4 | 45.0 | 69.6 |
| Party exile | 32.1 | 49.4 | 37.3 | 100.1 |
| Party notary | 33.6 | 67.3 | 37.7 | 78.4 |
| Party owner | 36.2 | 33.2 | 40.0 | 81.8 |
| Party runaway | 28.8 | 29.0 | 38.9 | 80.0 |
| Party stoker | 32.3 | 31.9 | 51.7 | 67.3 |
| Party towelBearer | 48.7 | 36.0 | 50.0 | 97.3 |
| Party tuner | 43.8 | 53.6 | 50.0 | 56.3 |
| Party warden | 43.2 | 69.8 | 35.0 | 92.0 |
| Cartographers eraser | 38.1 | 30.8 | 29.4 | 142.5 |
| Cartographers registrar | 39.2 | 42.7 | 24.4 | 136.1 |
| Cartographers surveyor | 35.5 | 60.8 | 26.5 | 118.2 |
| Cartographers tracer | 55.4 | 29.4 | 27.7 | 145.9 |

All 19 calibration files separate at a fitted cutoff of 114.4. The approved group spans 56.0–110.6 and Cartographers 118.2–145.9. Peak score overlaps (28.8–53.1 approved, 35.5–55.4 Cartographers), as does the luma tail. The index responds to the cool, low-saturation palette. Matte B and C scored higher than A, and the visually successful E scored 127.5 as a PNG and 131.5 as a scratch WebP. Use the approved maximum (110.6 rounded) to clear the numeric check. Above it, require a side-by-side finish review and use the peak score to compare drafts of the same subject. The index has only been calibrated on these 19 figures.

## Tracer trials

Five built-in image calls requested native transparency and attached explicit references. The image model and seed were unexposed. A reused the shipped sidecar prompt verbatim, with the most plausible historical reference set from the worker manifest (the sidecar has empty reference fields). A and B used the Sestante academy v1, shipped Seam sentry and Cartographers palette strip. C and its repeat used only the shipped Seam sentry, dummy and Marginalia. E used the shipped Seam dummy and `art-src/anchors/party/draughtsman.approved.webp` as finish samples.

| Recipe | Peak | Luma tail | Cohort index | Native and 24 px greyscale review |
| --- | ---: | ---: | ---: | --- |
| A Original | 59.9 | 31.7 | 151.8 | Warm bright facets and lit eyes, bulky gear, tight compass angle. |
| B Matte wording, A refs | 46.7 | 18.0 | 172.2 | Dry paint and open compass. Pale hood and angular armour dominate. |
| C B wording, Seam refs | 36.1 | 16.0 | 183.2 | Fine grain and soft highlights. Folded-paper hood and claw echo the boss. Compass reads. |
| D C with highlight pass | 35.1 | 11.8 | 176.1 | Slightly more subdued. The boss resemblance persists. |
| C repeat, raw → processed | 49.8 → 49.0 | 14.1 → 11.0 | 176.9 → 171.1 | Copied the Marginalia’s extra hands. Reject in both forms. |
| **E Matte wording, finish-only refs** | **26.9** | **38.0** | **127.5** | Broad slate cloth, sparse seam marks, readable pointed hood and open compass. Best overall. |
| D applied to E | 23.0 | 24.3 | 111.9 | Same silhouette. Face and hands lose some warm value separation at native size. |

E lowered peak score by 33.0 luma steps (55%) from A and 28.5 (51%) from the shipped Tracer. The optional pass lowered E by another 3.9 steps (14%) and muted useful warm accents. It compresses luma above P85 by 38%, progressively reduces highlight chroma and adds deterministic fine grain to solid interiors. The saved raw and processed pairs retain identical alpha. The pass subdued isolated highlights while the failed drafts retained their borrowed armour and hands. Prefer raw E.

The canonical processor accepted E in scratch mode with source contact (382,1385) and height 1307. The 128×176 WebP reproduced byte for byte and places contact at (64,160). At 51 px wide the pose reads on both grounds, with lower contrast on the compass tip over night.

Ask for dry opaque matte gouache, flat value masses, visible brush grain, sparse engraved ink and diffuse upper-left light. State “no specular highlights, no rim light, no glossy plastic, not a 3D render.” Attach the Seam dummy and approved Draughtsman for finish only and leave out glossy anchors. For the Tracer, specify a two-armed figure in a worn slate cloth coat, soft pointed hood, one open graphite compass and a small chalk accent. [Figure recipe](../recipes/figure.md)

## Ground contact

The contact estimator uses the largest connected alpha ≥128 component. In its lower 35%, it finds the lowest row containing a run at least 10% of the median middle-body width (two pixels minimum). It estimates x from the area-weighted centre of supported runs in a band 5.5% of the body span high, ending at that row. It estimates head height from the first supported run in the middle 70% of the silhouette width. This filters narrow stray tips and disconnected specks. [Contact estimator](scripts/contact.mjs)

The nine raw PNGs match `process.source.sha256` in their sidecars. Reference values come from `process.figure`, which records the hand-entered source coordinates. Top-level `groundContact` records the processor’s canvas target. Errors below are estimated minus hand-entered. Distance is Euclidean at the recorded draw scale.

| Source | Hand x,y | Estimated x,y | Source dx,dy | Canvas distance (px) | Source height Δ (px) |
| --- | --- | --- | --- | ---: | ---: |
| Cartographers eraser | 632,1150 | 624,1148 | −8,−2 | 1.12 | −3 |
| Cartographers registrar | 531,1436 | 527,1435 | −4,−1 | 0.44 | −4 |
| Cartographers surveyor | 440,1485 | 483,1497 | +43,+12 | 4.71 | +7 |
| Cartographers tracer | 490,1318 | 470,1322 | −20,+4 | 2.03 | −82 |
| Seam dummy | 526,1389 | 530,1381 | +4,−8 | 0.98 | −8 |
| Seam familiar | 525,1301 | 544,1299 | +19,−2 | 1.70 | −2 |
| Seam Marginalia | 500,1418 | 416,1411 | −84,−7 | 13.29 | −33 |
| Seam rat | 562,1008 | 551,995 | −11,−13 | 2.12 | −14 |
| Seam sentry | 350,1485 | 312,1483 | −38,−2 | 3.84 | −3 |

Median contact error was 19.1 source px (2.03 canvas px). Mean canvas error was 3.36 px and the worst was 13.29 px. Seven of nine were within 4 canvas px. Median absolute body-height difference was 7 source px. The old Tracer height reaches to the compass ring above the hood, which accounts for most of its 82 px difference. Surveyor shifts right towards its staff and Marginalia’s lower foot pulls the estimate away from the hand-entered centre. Prefill contact and height, visually confirm both, then pass the explicit source coordinates and height to the processor.

## Reproduce

Run from the repo root with Node 24 and host Sharp 0.35.5.

```bash
export NODE_PATH=/Users/olivera/Repos/apprentices-notebook/node_modules
scripts=docs/art/experiments/scripts
raw=/tmp/exp-figures
node "$scripts/gloss.mjs" --calibrate
node "$scripts/gloss.mjs" "$raw"/{a-original,b-matte,c-seam,d-post,d-source,d-repeat-post,e-finish-only,e-post}.png
for district in seam cartographers; do
  for sidecar in art-src/foes/"$district"/*.json; do
    file=${sidecar##*/}
    node "$scripts/contact.mjs" "$raw/$district-${file%.json}.png" --sidecar "$sidecar"
  done
done
```

The temporary folder holds source PNGs, exact prompt text, the 24 px comparison (`review.png`), the processed tile preview (`e-processed-real-cell.png`) and the contact guide overlay (`feet-overlay.png`). Calibration uses the shipped WebPs. The recipe comparisons use fresh PNGs normalized with the same scoring pipeline.
