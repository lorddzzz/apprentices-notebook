# Art worker handoff

Use the [status](ux-program-status.md) for the current subjects. A brief names the ArtIds, starting SHA, identity and finish references, approved changes, review size and owned paths. [Style sheet](../art/style-sheet.md) · [recipes](../art/recipes/) · [review checklist](../art/review-checklist.md)

1. Check the image tool and local processor before generation. Attach the identity and style references. Use native transparency for cutouts. For jointed floors use the [floor method](../art/floors-design.md). For figures use the [matte recipe](../art/recipes/figure.md).
2. Use installed dependencies where available. For an offline clone, use the host checkout’s local sharp or install from a copy of the pnpm store with the frozen lockfile. Keep accepted native sources, prompts, exact processing commands and archive keys together in a named raw handoff.
3. Review at native and display size, on light and night backgrounds, and in greyscale. Check figure silhouettes at 24 px and floor repeats at full board size. Verify decoded roles, bytes, sidecars, master hashes and the contact sheet. [Processor options](../../scripts/art/README.md)
4. Commit accepted WebPs, sidecars, review material and only their master records on the named worker branch. If processing stops, retain the raw files and list the outstanding ArtIds. Report the imported ref, raw location and outstanding checks in under 200 words.
5. The parent reviews the imported ref, verifies the archived native bytes against each SHA-256, then integrates. Keep the existing manifest order and append or update only the accepted records. A blocked archive transfer stays pending with its local handoff. [Tandem worker handoff](../../.claude/skills/implement/templates.md#worker-addendum)
