# Production art preflight

2026-12-03, clean local clone at `86cd8a9762aff7cdd74d6bd06af3237ee718c289`. This is the production binary handoff check for UA-P. The phone district review and installed-device measurements remain open. [Pilot record](../../../art-src/pilot/README.md)

## Clean checkout and build

The clone was clean before and after verification. The offline package store lacked a locked tarball, so the check used a copy of the existing installed dependencies rather than downloading packages. Node 24.19.0 and pnpm 11.19.0 ran `pnpm art:check`, `pnpm build` and the art checker, registry and inventory test files. All 39 targeted tests passed. The checker decoded all 254 shipped WebPs and matched their sidecars to the role, dimensions, alpha, registration and local archive records. Archive objects were not downloaded for this check.

The build produced metadata for all 254 IDs. SHA-256 comparison found 154 WebPs emitted as files and 100 embedded in JavaScript. The generated service worker lists all 154 files, the chunk containing the inline WebPs, and all four shipped WOFF2 fonts. Workbox reported 185 precache entries totaling 4,982.98 KiB. This verifies the build manifest. Service-worker control, device storage and offline reload remain UE-Z3 checks.

| Scope | WebPs | Bytes | Limit |
|---|---:|---:|---:|
| Shared and home | 99 | 1,064,964 | 4,500,000 |
| Map | 9 | 314,794 | 800,000 |
| The Seam | 15 | 116,476 | 1,500,000 |
| Lampwater | 26 | 204,978 | 1,500,000 |
| Verloren Corner | 21 | 197,786 | 1,500,000 |
| Thermae | 16 | 205,796 | 1,500,000 |
| Fog Arches | 20 | 107,778 | 1,500,000 |
| Klokhof | 18 | 233,040 | 1,500,000 |
| The Sestante | 17 | 152,988 | 1,500,000 |
| Underjoin | 7 | 38,916 | 1,500,000 |
| The inked page | 6 | 9,740 | 1,500,000 |
| **Total** | **254** | **2,647,256** | **15,000,000** |

## Flagged art

Reviewed the shipped assets with the project’s contact sheet at native size, in greyscale, and at a 51 px cell on light and dark ground. Used the existing painted room captures where they show the issue. [Style sheet](../../art/style-sheet.md) · [Room 4 capture](cartographers-matte-room4-colour.png) · [Painted Verloren Corner capture](../ux-program-evidence/device-review-2/dr3-fight-postmaster-375.png)

| Asset | Observation | Follow-up for the district pass |
|---|---|---|
| Sestante Eraser and Registrar | The Eraser’s wide stone pack and heavy shoulders and the Registrar’s faceless head and long coat separate from the graphite Tracer and Surveyor at cell size. The Eraser has the hardest highlights, on its pack, shoulders and chest. The Registrar’s warm edging is milder, and its coat is closer to the approved matte finish. The gloss peak scores are Tracer 27.6, Surveyor 36.5, Eraser 38.1 and Registrar 39.2. The scores overlap the approved group, so the visual comparison decides the finish. | Review the Eraser first on the painted board. Preserve both silhouettes and the Registrar’s faceless head in any finish revision. |
| Sestante border and outline | The amber corner appears on each tile at native size and repeats around the perimeter and through struck squares in the room-four capture. The outline also carries a smaller cool highlight at the opposite corner. Both repeat on the scratch sheet. | Use the existing flattening experiment as a starting point. Compare a scratch correction at real cell size and retain the kerb and inset mark. [Tile experiment](../../art/experiments/tiles-light.md) |
| Verloren Corner floor B and border | The ghost detector flags B alone among A–D, with frame contrast 1.82 and prominence 3.12×. The square is easiest to see when B repeats and is subtler in the mixed board. The 7×9 lattice still passes at 2.02/3.0, and mixed joints pass at 2.8/6.7. The border’s blue masonry reads cooler than the violet floor above its warm wood and brass. The room-five screenshot shows the blue strip framing the violet field. | Review B with a periodic candidate at cell size. Judge the cooler border independently against the district palette and postal marks. |
| The inked page floor and scene | The floor’s warm grey stone is close to the working mid swatch. Its four variants are free of detector flags, and the 7×9 lattice (1.39/3.0) and mixed joints (2.2/6.8) pass. The scene has a quiet green-grey centre and warm edge light. Its colour leans toward the Seam and differs from the drawn page’s mauve and parchment palette. | Compare the painted floor and scene together on a real generated page before deciding whether the scene needs a palette adjustment. |
| Rain-light | `ui-plates/shared/rain-light` has no shipped image or sidecar. The transition component uses its CSS rain fallback. | Check the fallback with full and low lamp during the device pass. |

The art changes and final in-game verdicts remain in the district pass after the device review. The contact sheets were generated in scratch space with `scripts/art/sheet.mjs --ids` from the assets above. `scripts/art/ghostCheck.mjs` and `docs/art/experiments/scripts/gloss.mjs` provide the reported scores.
