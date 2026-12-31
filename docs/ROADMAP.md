# Roadmap and backlog

> Updated 2026-12-02: UE-Z4 review follow-up parked as BL-137. [UX handoff](plans/ux-program-status.md) · [game build status](plans/build-program-status.md) · [done log](ROADMAP-done.md).
> Current references: [DESIGN.md](../DESIGN.md), [rune rules](design/rune-design-final.md), [party](design/party.md), [districts](design/city-and-districts.md), [rivals](design/rivals.md). Evidence and plan deviations: [rune audit](plans/rune-redesign-audit.md).

## How to use this doc

- IDs are stable: move entries, never renumber. New IDs start after BL-139 (BL-127 district kit, BL-128 foundations, BL-129–131 the household split of BL-43).
- Sections: [1 Now](#1-now-correctness-and-plan-leftovers), [2 Build program](#2-build-program-order-of-execution), [3 Backlog](#3-backlog-ideas-ready-to-pick), [4 Tech](#4-tech-and-tooling), [5 Parked](#5-parked-cut-or-deferred), [6 Questions](#6-open-design-questions), [7 Done](#7-done-log).
- An item gets a focused design round when needed, then an implementation plan. Items a plan absorbed point at it ("→ FD-6"); they leave this doc when that task merges. Update design/technical decisions with the build and move completed work to ROADMAP-done.md.
- No standalone playtest tasks: the player supplies feedback when they choose; record resulting changes against the relevant item. `needs-feedback` means a decision depends on that feedback.
- Types: feature, content, design, balance, polish, bug, tech, test, docs. Sizes: XS (one edit), S (focused task), M (several related tasks), L (own plan), XL (several plans). Estimates are scope, not promises about model usage.
- Status: ready, needs-design, needs-feedback, investigate, idea, blocked, parked. An investigation must reproduce the issue before changing rules. Table Area fields remain searchable.

## 1. Now: correctness and plan leftovers

Items BL-101, 102, 104–108, 119 are absorbed by plan tasks (FN-1A/9/10, DK-14, FN solvent discovery, FD-2…FD-6, CN-11); they leave this doc when those tasks merge, and the ones whose tasks have merged are done (see [ROADMAP-done.md](ROADMAP-done.md) and [build-program-log-archive.md](plans/build-program-log-archive.md)). Still open:

| ID | Work | Type / size | Area | Status | Concrete scope |
|---|---|---|---|---|---|
| BL-132 | AH leftovers | polish / S | combat, tests | partly done | Missing phone captures (light/dark, masked Pull into a plate, Tally, long Touch, jar hint, fine-print card). |
| BL-133 | RC leftovers | bug + polish / S | lab, study, trip | mostly done | `lootLine` returns "recruit" for recruit items (fix there, drop the LootChips special case); tighten recruit save cards to the seven; `TripRecap.joined` so the "joined" line survives a reload. |
| BL-136 | Floor liveliness: fix flat, dull ground after UX-G1 | art + design / M | fight board art (UA-11, UA-13 and later district grounds) | idea, to explore | Player feedback 2026-11-27 on floors v2 (even-lit tiles fixed the visible light lattice but now read flat and dull). UX-N3 mixes the shipped floor variants in play. Other ideas to explore: a light pattern here and there (a code-drawn or painted lamp pool placed by the scene, not baked per tile, not a regular grid); more floor variants and more distinct stone patterns; more bespoke ground (hand-placed painted decals: cracks, stains, patches, puddles) laid by a seeded per-board pass; environment props that are non-interactable and ignorable (crates, rubble, pipes, drains, barrels) placed on edge/dead cells away from play, never on cells that carry rules. Constraints to keep: the lattice check in `art:sheet` must still pass, tactical overlay unaffected, nothing may look like a rule marker, props must not block intent/preview/reach reads (greyscale + squint check), and nothing may hide or imply a cell the engine treats differently. Explore the shipped Seam ground as a look test on `fight-seam` and `fight-lampwater`; decide with the player at the next art review. |

## 2. Build program: order of execution

Every decided design now has an implementation plan (2026-10-23). [build-program.md](plans/build-program.md) is the boundary map (which plan owns which system), the reconciliation notes and the defaults taken for the player to veto. Each plan is executed with the `implement` skill and gets its own `<plan>-status.md` when it starts. Task IDs carry the plan's prefix (`DK-2`, `HC-4`), so dependencies below point at real tasks.

**Plan status:** *planned* (reconciled, not started) · *ready* (every dependency merged) · *building* · *gate* (waiting on a playtest) · *done*. A **gate** is a player playtest named in the plan; work past a gate waits for it, everything else keeps going.

### 2.1 Stages

Stages are an order, not barriers: a task starts as soon as the tasks it depends on are merged, so stages overlap. The critical path runs through the platform (DK, FD, HC, RV) to the first district.

| Stage | What gets built | Tasks | Ends with |
|---|---|---|---|
| **0 · Groundwork** | Golden event-log baseline and the behaviour-neutral split of the trip flow out of `run.ts`; foundations contracts, the movement × hook test matrix and the bug repros; household types; the fine-print audit | DK-0, DK-2 · FD-0, FD-1, FD-2, FD-8, FD-9, FD-10 · HC-W0 · FN-1A | Everything after can edit disjoint files |
| **1 · Platform core** | The arrival pipeline and correctness fixes; the district kit's contracts and hooks; the household profile, save reset (v9), start points and party of 1–3; the rival engine with the Lamplighter in the Lab; the footnote system | FD-3–FD-7, FD-11 · DK-1, DK-3–DK-10 · HC-1–HC-6 · RV-W0–RV-10 · FN-0–FN-12 | **Gate RV-G1**: the Lamplighter Lab playtest |
| **2 · Platform complete** | Kit screens and the port proof; the household shelf; Pull, Hop, Swap and the seven habits; recruits, hidden-until-ready and door arrivals; the rival authoring API and recovered pages; the Seam footnote content; the bot made reusable for the ending's generator | DK-11–DK-18 · HC-7–HC-9 · AH (all) · RC (all) · RV-11–RV-20 · FN-A1–FN-C9 · EN-0 | **Gates**: household (HC), actions (AH), recruits (RC), footnote thresholds (FN-P1) |
| **3 · Revisits** | The canals at the new standard (runaway, the Lamplighter in room 4, barge cargo, re-laid rooms, Timing footnotes); the Seam's Marginalia, re-laid rooms and reachable hearings; the lower Seam with the canal floor | CN (all) · SM Waves 1–2 | **Gates**: CN-P1, SM G1, SM G2. First playable trio |
| **4 · Middle districts** | The ink-makers' quarter, the bathhouses, the bridges and the bell foundry, **in any order and in parallel** (each owns its files). Each ships first on a scripted stand-in heart, then its real rival after RV-14, then its footnote batch and its lower-Seam floor | IQ · BH · BR (needs CN-8, the wardens' pass) · BF | Each district's playtest gates; four real masters = four recovered pages |
| **5 · The Cartographers' hall** | Pencil and ink, the guild's hands, free return then the final run, the Registrar, the five-page hearing, the owner's door | CG (all), SM-10 (the sealed door) · SM Wave 3 (answering margins) | **Gates** CG-G1, CG-G2, CG-G4 |
| **6 · The ending** | The generator spike can run as soon as the kit's port proof lands (Stage 2–3) to de-risk early; then the drawing table, each district's heart frame as it lands, the owner and the handover | EN-S1 → **EN-G0**, then EN Waves 2–5 | The credits; the sandbox open |

### 2.2 Dependencies between plans

The "Needs before it starts" and "Unlocks" columns of §2.3 are the dependency map.

### 2.3 Plans

| Roadmap | Plan | Status | Size (tasks) | Needs before it starts | Unlocks | Gates |
|---|---|---|---|---|---|---|
| BL-128 | [Foundations](plans/foundations-plan.md) (FD): arrival pipeline, event contracts, BL-105–109, BL-112, BL-123 | **done** (all 12 tasks merged; DESIGN/TECH rows and [verification](plans/foundations-verification.md) written at N1, 2026-11-17) | ~2 L (12) | — | AH (FD-3, FD-7), DK-3/DK-4, RV-2/RV-3, FN-0 (FD-8/9), BR/CG Bind events (FD-9) | — |
| BL-127 | [District kit](plans/district-kit-plan.md) (DK): district modules, trip shape, rules, pieces, offers, hearing, out of the room, stand-ins, Bench parity (BL-102), thresholds (BL-94), map (BL-95), lore registry | **done** (all 20 tasks merged; close-out docs and [verification](plans/district-kit-verification.md) at N1; refactors KIT-R1–R4 merged) | ~L (20) | DK-0/2 none; DK-3/4 need FD-3; DK-5a/6 HC-W0; DK-7 RC-W0; DK-8/9 RV-W0 | every district plan (after DK-17), RC-4, RV-14 | — |
| BL-43 → BL-129 | [Household core](plans/household-core-plan.md) (HC): roster, save v9, shelf, slots, start points, party 1–3, shared ink | **built**, [verification](plans/household-core-verification.md); playtest open | L–XL (10) | DK-2 for HC-1/HC-4 | AH, RC, FN-0, RV-15, CN, SM | HC playtest |
| BL-43 → BL-130 | [Actions and habits](plans/actions-habits-plan.md) (AH): Pull, Hop, Swap, seven habits, harm guard | **built**, [verification](plans/actions-habits-verification.md); playtest open | L (9) | HC-W0, FD-3, FD-7 | RC go-live of each recruit, CN (runaway), BH (towel-bearer) | AH Lab playtest |
| BL-43 → BL-131 | [Recruitment](plans/recruitment-plan.md) (RC): seven apprentices, recruit offer, hidden until ready, door arrivals | **built**, [verification](plans/recruitment-verification.md); playtest open | M–L (10) | HC-W0, DK-1 | CN-6, each district's recruit placement | RC playtest |
| BL-30, BL-118 | [Rivals and recovered pages](plans/rivals-plan.md) (RV) | **built** bar the gate: engine, authoring API, pages; all six rivals are real (Lamplighter, postmaster, Bath-Steward, Chief Warden, Carillonneur, Registrar); [verification](plans/rivals-verification.md) at N1; planner and preview review fixes briefed (Pack R3) | XL (21) | DK-1, FD-7, FD-5; RV-15 needs HC-1 | CN-7, every real district heart (RV-14), the five-page hearing (RV-15) | **RV-G1** Lamplighter Lab playtest |
| BL-54, BL-101, BL-104, BL-50 | [Footnotes](plans/footnotes-plan.md) (FN): system, audit, solvent discovery, diagonal capstone, Seam content | **built**: system and every district's batch (Seam, canals, bathhouses, ink quarter, bridges with BR-19c, foundry, cartographers); [verification](plans/footnotes-verification.md) at N1; API review fixes briefed (Pack R4) | system L + ~9 M content (27) | FD-8, FD-9, HC-1 | every district's footnote batch (after FN-C1) | FN-P1 thresholds |
| BL-124, BL-91, BL-119 | [Canals revisit](plans/canals-revisit-plan.md) (CN) | **built**, [verification](plans/canals-revisit-verification.md); playtest open (CN-P1) | L (20) | DK-17, HC-2, RC-4, AH-1/AH-4; CN-7 needs RV-G1 | BR's key gate (CN-8), SM's canal floor, the Lamplighter's page | CN-P1 |
| BL-125 | [The Seam grows](plans/seam-grows-plan.md) (SM) | **built**, [verification](plans/seam-grows-verification.md) (SM-15 closed at N1); SM-6 reviewed at CAL-0 and applied at CAL-1, original experiment retained under the [calibration plan](plans/calibration-plan.md); playtest open | L (16) | DK-17, DK-8, DK-9, HC-3, RC-3 | lower-Seam floors for each district, the sealed door CG opens | SM G1, G2, G3 (answer texts) |
| BL-113 | [Ink-makers' quarter](plans/ink-quarter-plan.md) (IQ) | **built and open** with the real postmaster, [verification](plans/ink-quarter-verification.md); footnote batch IQ-F1–F5 merged; playtest open (IQ-G1) | L + 2–3 M (33 rows) | DK-17, FD-3, HC-2; the postmaster RV-14 | the postmaster's page; Bind and Lift for the household | IQ-G1, IQ-G2 |
| BL-114 | [Bathhouses](plans/bathhouses-plan.md) (BH) | **built and open**, [verification](plans/bathhouses-verification.md); playtest open (BH-G1); follow-ups: wire the vent floor (`IntrusionSpec.terrain`), calibration, per-threshold button label, bath-dome solved art, footnote margins phone check | XL (26) | DK-17, AH-W0 (harm guard); the Steward RV-14 | the Steward's page | BH-G1 |
| BL-115 | [Bridges](plans/bridges-plan.md) (BR) | **built and open**, [verification](plans/bridges-verification.md); playtest open (BR-G2); BR-19 footnote batch (BR-19a/b/c) and BR-20 the real Chief Warden merged; follow-ups: calibration (sound heart for a party of 3, party-2 room 3 sound; the bot cannot use Hold, so small-party stalls may be a bot limit; stone, foe counts and HP untuned), `BridgeTripState.spans` is never written (drop it or add a DK `onChoice` hook), `CrossroadsChoice.note?` (the ledger line is read via `spanLedger`), preview Brink's miss beside a cracked span before casting, pass line on canals trips, carry arrow and chalk circle not seen on screen, dark captures | L + batch (22) | DK-17, FD-9, CN-8 (key); the Chief Warden RV-14 | the Chief Warden's page; Bind *pushed* | BR-G1, BR-G2 |
| BL-116 | [Bell foundry](plans/foundry-plan.md) (BF) | **built and open** (24 of 25 rows merged; BF-G1 open); Close run 2026-11-18 (CL-6: [verification](plans/foundry-verification.md), full gate, full-trip phone check in `plans/foundry-evidence/`, review; 9 review items briefed as Pack R6) | L–XL (28) | DK-17; the Carillonneur RV-14 | the Carillonneur's page | BF-G1 |
| BL-117 | [Cartographers' hall](plans/cartographers-plan.md) (CG) | **built and open** behind the drafting table (Close 2026-11-16, verification in the plan §6); Pack W (review fixes) and Pack CG-K (`PLAYABLE_DISTRICTS`, *the bad join* in room 4) merged; playtests open | L (21) | DK-17, FD-9, RV-14, RV-15; a campaign needs all four masters real | the owner's door (SM-10), the exile's Board pages, BL-126 | CG-G1, CG-G2, CG-G4 |
| BL-126 | [The ending](plans/ending-plan.md) (EN): the handover, the owner as the tenth apprentice, credits, the drawing table and pen, generated rooms with a bot test, drawn districts on the map — design [ending.md](design/ending.md) | **built** (Close EN-14, 2026-11-20, [verification](plans/ending-verification.md)): the handover, the owner, credits, the drawing table, drawn districts with generated, bot-judged rooms and hearts; open: fix packs R8 and R9 (EN-14's review), three player questions in [build-program-briefs.md](plans/build-program-briefs.md), the playtest gates EN-G1 and EN-G3 | L (24) | the generator spike EN-S1 needs DK-17 and EN-0; the full table needs SM-11, CG's door, RV-15, FN-1 and each district's heart frame | the credits; the sandbox | **EN-G0** generator go/no-go, playtest, campaign gate |
| — | [Platform closure](plans/platform-closure-plan.md) (CL, FU, GATE, KIT-R, SAVE, …): the audit's fixes, tooling and close-outs | **built**: Packs A–M and O merged; Pack N done (N1 records 2026-11-17, N2 reviews, foundry Close and ledger 2026-11-18); the reviews' larger items are briefed as Packs R1–R6 | L (42) | the midpoint audit | every later pack; EN-14 | — |
| — | [Calibration](plans/calibration-plan.md) (CAL): every deferred number, tuned once on the shared bot | **planned**, runs last (after EN-14); §1.1 lists the numbers N2's reviews found in engine code | M (7) | EN-0, every content plan, EN-14 | the final tables, the playtest | CAL-G1 |

**Next action:** the program is building; live task state is in [build-program-status.md](plans/build-program-status.md). The [midpoint audit](plans/midpoint-audit.md) (2026-11-11) re-orders the remaining work (the generator spike EN-0 → EN-S1 → EN-G0 moves up) and adds tasks GATE-1, KIT-R1–R3, SAVE-1, MIX-1 and a calibration plan (CAL). **Adopted 2026-11-11:** its §2.2 replaces the stage order of §2.1 for the remaining work, BL-110 and BL-111 move into the program, and the plan changes are in [build-program.md](plans/build-program.md) §5.

### 2.4 Atmosphere (outside the program)

| ID | Work | Type / size | Area | Status | Scope |
|---|---|---|---|---|---|
| BL-40 | Real names | design / S | story | **applied 2026-11-23** (`2257fd4`; the phone-size browser check is still owed) | Names and voice in [names-and-voice.md](design/names-and-voice.md). |
| BL-41 | Owner's mystery and lore delivery | content / M | story, codex | **covered by the plans** | The channel is DK's lore registry (`Profile.papers`, DK §9) plus SM's answering margins; each district plan writes its own thread (CN lamp-ledgers, IQ letters, BH bather's ledger, BR mason's ledgers, BF the Seam's missing bell, CG the registry and the owner's desk) and EN writes the handover. Read-through done 2026-11-23 ([narrative-readthrough.md](design/narrative-readthrough.md)): fixes applied, R1–R7 open for the player. Drafts for the gaps (opening, wipe lines, temper, guild voices, rival lines) await approval in [narrative-audit.md](design/narrative-audit.md). |
| BL-42 | Audio | feature / M | audio | needs-design | Tone, free assets or synthesis, mute/reduced distractions and iOS gesture/PWA behavior. |

## 3. Backlog: ideas ready to pick

| ID | Work | Type / size | Area | Status | Scope |
|---|---|---|---|---|---|
| BL-135 | UX and UI polish | design + polish / XL | all screens | in progress · program close | Feedback batch 2026-12-19 decided, built 2026-12-20, device pass pending ([plan](plans/ux-feedback-1219-plan.md), 9 packs + Codex art). Device review 3 packs built (2026-12-12): fight layout, map lettering, flow strip, page kit, field states, Study backdrop, imp, puzzle boards; the player's device pass (review 4) is next, [status](plans/ux-device-review-3-status.md). Remaining device review, Fight type checks, district and art review, and installed offline verification are in the [UX handoff](plans/ux-program-status.md). The UE-Z4 review follow-up is parked as BL-137. Rules, content and balance stay frozen. Includes the delivered portions of BL-100, BL-75 and BL-73. [Program](plans/ux-program.md) |
| BL-134 | Study layout: full-page notebook | feature / M | study | built, awaiting playtest | [study-layout.md](design/study-layout.md): seat tabs as page tabs with a household sheet ("At home"), title bar, floating ink/Fit/Fair copy, rune drawer resting at one row. Keeps the doorway mode. |
| BL-100 | Rune art and editor polish | polish / M | runes, study | ready | Redraw margin, strike, coil, brink, bind, chalk, filings, quicksilver. Audit invention names/art in every shelf/caption and optional shelf metadata/duplicated flow geometry. Implementation leftovers now have their own IDs above and in §4. |
| BL-50 | Diagonal aura reach | feature / M | lattice, mastery | **decided as an aura capstone 2026-10-23**; needs BL-54 and readable overlays **→ FN-11, FN-12** | One of each aura's two capstones (Afterglow, Steep, Coil: also acts through diagonally touching cells); design the overlay in the same build. [Footnotes](design/footnotes.md) §1. |
| BL-51 | Additional runes beyond the 31 | content / M each | runes | idea | New Source/Shape/Trigger behavior only if it adds something current methods and wiring cannot express. Pull/hop as personal basic actions belong to BL-43 first. No aspect assignment needed. |
| BL-52 | More idioms (nine now) | content / S each | runes, codex | ready | Add recognizable event patterns in idioms.ts and a replayable Lab example; these are named achievements of a cast, not compile recipes or free Glyphs. |
| BL-56 | Attrition and build balance | balance / M | combat, run | needs-feedback | Separate isolated room strength from full-trip charge exhaustion. Baseline: starter bots clear fresh Seam rooms but full trips exhaust charges around depth 3. Review Strike versus Spark/crush, ink costs, leans and rewards. Decide whether pushing FROM oil should start a slide; currently only entering oil extends it. |
| BL-60 | More Seam layouts | content / S | run | ready | Three per depth now; vary network, jar and push opportunities rather than enemy HP alone. |
| BL-61 | Additional enemy behaviors | content / M | world, combat | **covered by the district plans** | Every district plan now designs its foes (IQ, BH, BR, BF, CG staff; CN's Lamplighter; SM's Marginalia), each with one telegraph. Reopen only for a foe a playtest asks for. |
| BL-62 | More loot offer kinds | content / S | run | idea | Current offers: rune/method pages, ink, solvents, vellum and doorway (key support exists). Avoid redundant currencies; recovered pages depend on BL-118. |
| BL-63 | Doorway variants / second rare offer | content / S | run | idea | Optional breaks in trip pacing with a clear cost in foregone loot. |
| BL-91 | Lamp-mother summoning cadence | balance / XS | combat | ready (decided 2026-10-22: nearest free lit lamp, every round) **→ CN-1, built** | The last summoned moth occupies the preferred lamp, often making calls every other round. [Canals §5b](design/city-and-districts.md) chose the designed every-round call at the nearest free lamp; confirm by playing. |
| BL-92 | Canal room tuning | balance / S | run | needs-feedback (CN-13 calibrated; CN-14 sim: heart layout C 24% for the pair, room 4 100%: check in the CN playtest) | Recalibrate with current runes/charges before using the old 39% heart result; room and full-trip metrics differ. |
| BL-93 | Current preview and arrows | polish / S | combat | needs-feedback | Current toggle exists; consider hold-to-peek and water arrows readable under oil/jars. |
| BL-94 | Threshold copy as district data | tech / XS | world | ready **→ DK-15** | Move banner copy into ThresholdDef before the next threshold room. |
| BL-95 | Map label/path spacing | polish / XS | world | ready **→ DK-16** | Recheck paths against the renamed Seam caption and expanding heard districts. |
| BL-71 | Reload the same Lab demo in-page | bug / XS | lab | investigate | Check the unchanged-id effect with ?demo=1; add a replay/reset path if still reproducible. |
| BL-73 | iPad / desktop layout verification | test / S | study, combat | idea | Cover larger screens and portrait/landscape; phone remains primary. |
| BL-74 | Player annotations in the notebook | feature / M | codex | idea | Automatic witnessed fine print is settled. Optional personal notes/bookmarks are a new feature, not an unresolved automatic-versus-written rule. |
| BL-75 | Accessibility | polish / M | study, combat | idea | Material patterns, color-blind readability, tap targets and motion reduction. |

New possibilities arising from the shipped systems (all **proposals**):

| ID | Work | Type / size | Area | Status | Scope |
|---|---|---|---|---|---|
| BL-120 | Save a fight situation as a Lab experiment | feature / M | lab, combat | idea | Recreate a surprising chain with terrain, inventions and footnotes intact; provide a shareable scenario using existing import/export, without awarding progression. |
| BL-121 | Trace the lifetime of a cast | feature / M | combat, mastery | idea | Tap an origin in the trip/fight ledger to see its jar, mark, repeat and later damage. Turn existing lifetime credit into an explanation players can inspect. |
| BL-122 | Invention notebook organization | polish / M | bench, codex | idea | Favorites, school/method filters and duplicate-build comparison as the invention shelf grows. |

## 4. Tech and tooling

| ID | Work | Type / size | Area | Status | Scope |
|---|---|---|---|---|---|
| BL-109 | Authoritative event contracts | tech / M | combat | ready **→ FD-7** | crush at/dir, jarSealed contents, held duration; reduce projection guesses. Consider dedicated waiting-drift and release-origin events. Preserve masked-preview non-disclosure. |
| BL-110 | Shared scenario-log verification | tech / M | tooling | ready **→ build program (close; audit §2.1)** | Stop re-registering most engine suites for both line integrity and projection drift. Keep equivalent coverage and the mocked-suite isolation. |
| BL-111 | Production bundle cost | tech / S | tooling | ready **→ build program, before EN-4 (audit §2.1)** | Measure what drives the >500 kB advisory; evaluate lazy-loading Lab/Gallery/content while retaining offline play. |
| BL-112 | Save/battle fallback resilience | tech / S | save | ready **→ FD-10** | Guard ensureBattle's fallback; define recovery for multiple corrupt saves. Pair with backup/export work when useful. |
| BL-80 | Built-app browser smoke tests | test / M | tooling | idea | Load, trip, cast, Bench and save reload; deterministic fixtures. |
| BL-81 | Verify red CI blocks deployment | test / XS | tooling | ready | Use a disposable branch/workflow check; never deliberately break main. |
| BL-82 | File/share-sheet notebook backup | feature / S | save | idea | File export/import and an occasional backup nudge beyond text copy/paste. |
| BL-83 | TypeScript 7 | tech / XS | tooling | blocked | Recheck supported Svelte tooling before changing the current ^6 range. |
| BL-138 | Playtest logger | tool / M | all screens, tooling | built 2026-12-28, awaiting the phone test | Three-finger tap, screenshot, marks and game state, sent to the `playtest-inbox` branch; triage on request with the [triage-playtest skill](../.claude/skills/triage-playtest/SKILL.md). Left for the player: the key, and the phone test (capture and the gesture on iOS can't be checked anywhere else). |
| BL-139 | Night studio | tool / L | tooling | prototype 2026-12-30, not switched on | One idea a night: a builder makes it in a clone, scripted players play the touched rooms on the old and the new game, it goes back until it holds, and a one-page report waits in the morning ([how it works](../studio/README.md), [skill](../.claude/skills/night-studio/SKILL.md)). Left for the player: where it runs, and protection on `main`. |
| BL-84 | Development event inspector | tech / S | tooling | idea | Filter by cast origin, line and delayed object; useful for BL-105–109. |
| BL-85 | Long-fight proof/replay cost | test / S | tooling | idea | Measure lifetime traces and proof after large jar/mark networks; optimize only observed costs. |
| BL-86 | Dependency refresh | tech / S | tooling | idea | Check installed versions first; verify offline build, typecheck and tests after upgrades. |
| BL-87 | Build workflow documentation | docs / XS | tooling | idea | Refresh preview/worktree instructions when that workflow is used again. Tandem Git workers, `message_subagent`, `get_usage` and plan-limit auto-resume are documented in `implement` (2026-11-29); try them on the next pack and fold what the log shows back in. |
| BL-123 | Stable footnote and Bind-event contracts | tech / S | mastery, save | ready **→ FD-8, FD-9** | Use variant IDs rather than display-text comparisons in runtime context; store learned Bind events explicitly instead of deriving them from open districts before more gates/rewards ship. |

## 5. Parked, cut or deferred

| ID / item | Reason / reopening condition |
|---|---|
| BL-137 · UX review follow-up (UE-Z4) | Parked 2026-12-02 by the player, out of the UX program. Open items: screen-reader announcements for playback and results, OS reduced motion, failed lazy-load recovery, tab keyboard order, EndOverlay masking, reduced-motion flare, live captions, the retained paste field, and Svelte autofixer runs for AppHeader, AtticHeader and the other components listed in the [program](plans/ux-program.md#parked-subsystem-review-follow-up-bl-137). Reopen when the player decides when and how to take it up. Type polish / M. |
| BL-02 · Out-of-charges stalemate | Historically parked until a player reports being stranded. BL-56 covers measured attrition; reopen escape/refill rules if needed. |
| BL-20 · Ninth aspect / retagging | Superseded: aspects are removed. No dependency on future content. |
| BL-24 · Recipes for solvents | Superseded: methods plus one solvent rule replace authored recipes. |
| BL-53 · Alternate-solvent Thunderhead recipe | Superseded: Thunderhead is Spark on Bank; solvent variants come from applying solvents to inventions. |
| BL-55 · Fire as element/state; terrain decay | Resolved by redesign: fire is a tile state; durations/decay exist. Numerical tuning is BL-56. |
| BL-70 · Lab palette for Heat/Stain/Etch/Scald | Superseded old chemistry; current Lab palette expanded in S1. Bench omissions are BL-102. |
| BL-72 · Heat/Stain codex page check | Superseded old page set; current compound/burst UI has prior phone verification. |
| BL-96, BL-97 · Folio labels/long notes | Retired with the old folios. BL-118 must design its own readable goals/notes. |
| Walls as separate terrain / slippery brass | No current need for walls beyond plates/edges; slippery brass was cut. Revisit only for a district requiring it. |
| Permanent death | Not planned; recruitment doesn't imply losing notebook progress. |
| Fusion/evolution, slow rune projects | Rejected research directions, recoverable from history if needed. |
| Alternate cast input / charge refills / wipe penalties | Revisit from concrete feedback about miscasts, attrition or trip length. |
| Extra elegance metric Reach | Cut for scope; only reconsider if Economy/Reliability leave a clear gap. |
| Reserve settings | Notebook-pages world, wandering study and ink sea remain potential late-game ideas. |

## 6. Open design questions

2. Should departure from oil also start sliding? Keep current rule pending a decision. BL-56.
3. What audio fits the notebook and rainy city? BL-42.
4. Playtest gates will raise feel questions per plan (§2.3 "Gates"); record the answers against the plan's status file.

Answered on 2026-10-23 by the build-planning rounds (DESIGN §11, last row): next track (all of them, in the §2 order), the first middle district (any order, in parallel), household numbers (in HC/AH/RC as *Proposals*), delayed aura scope (FD default: echoes keep their auras), rival validation (RV-G1), footnote variants (Claude chooses, the player judges by playing). The smaller defaults the plans took are listed in [build-program.md](plans/build-program.md) §4 for veto.

## 7. Done log

Moved to [ROADMAP-done.md](ROADMAP-done.md) (history, not needed on resume). Add new entries there.
