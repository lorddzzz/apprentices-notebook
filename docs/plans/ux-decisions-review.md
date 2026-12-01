# UX decisions and held defaults

The player approved the matte gouache finish, Pell’s flat brim, the roughly 1.3-cell figure scale and the tactical marks at UX-G1. The requested floor revision removed repeating baked highlights. The shipped variants are mixed in play. Further floor liveliness is a separate playtest topic, BL-136. [Art style sheet](../art/style-sheet.md) · [Roadmap](../ROADMAP.md)

| Decision | Current choice |
|---|---|
| D1, D4–D6 · Art | Screens work with zero art. Keep accepted native masters in the external archive and their SHA-256 records in Git. Ship role-sized WebPs. Use the existing public metadata for map crops and nine-slice plates. |
| D3, D8 · Readability | Review at real phone cell size in colour and greyscale. Keep targets and tactical signals above the paint. A boss can overhang its one engine cell. |
| D7 · Motion | Normal and Quick are device preferences. Reduced motion applies throughout. Taps speed a chain and Skip ends playback. |
| D9 · Scope | Preserve rules, content, balance and existing saves. Test presentation state that affects a live trip or navigation. |
| UF-D3 · Type | Ship EB Garamond and Pinyon Script. Small notes use Garamond Italic. The outstanding substitutions are in the [handwriting audit](ux-hand-audit.md). |
| UT-D1/D2 · Trip | Threshold introduces the existing lock room. Loot shows the available offers with a separate novelty cue. Wiped keeps the last board in memory. |
| R4/R17 · Routes | The Lab stays available in release. Gallery is gated by dev mode. The pocket is read-only and links to the field Study when editing is legal. |
| R16/R19 · Map | Use vector crests, registered raster ink patches and vector nodes. First visits reveal ink. Revisits keep it visible. |
| UH / UE · Defaults for playtest | Play transition plates on deliberate navigation. Keep landscape playable with a dismissible inline hint and centre the phone column on wider screens. |

The original planning alternatives, D1–D11 and cross-plan rulings R1–R28 are available at `git show 42d0f9e:docs/plans/ux-decisions-review.md` and `git show 42d0f9e:docs/plans/ux-program.md`. Final look and feel feedback goes to UE-G1 after deployment.
