# Enket Roadmap Review & Handover Brief

**Reviewed against:** `main` at `49238ee` (1 January 2027)  
**Scope:** [ROADMAP.md](file:///Users/george/code/enket/ROADMAP.md) assessed against Enket’s vision, accepted choices in [DECISIONS.md](file:///Users/george/code/enket/DECISIONS.md), system boundaries in [ARCHITECTURE.md](file:///Users/george/code/enket/ARCHITECTURE.md), the January evidence in [audit/market/counts.md](file:///Users/george/code/enket/audit/market/counts.md) and [audit/market/nation.md](file:///Users/george/code/enket/audit/market/nation.md), and the current TypeScript/Svelte implementation.  
**Audience:** Project owner (for open decisions) and implementing agent (for roadmap cleanup and execution).

For the historical line references below, use `git show 49238ee:ROADMAP.md`
and `git show 49238ee:DECISIONS.md`. The current guides have moved on.

> [!IMPORTANT]
> **Fact vs Opinion.** Part 1 contains **verified facts only**—every item is directly observable in tracked source files, tests, or documentation. Part 2 contains **engineering opinions** on prioritisation, deprioritisation, and sequencing. Part 3 provides a **ready-to-use brief** for the implementing agent that distinguishes safe immediate fixes from items requiring owner approval.

---

## Context: Vision & Current State (Fact)

- **Stated purpose:** *"Which electricity plan makes my battery more useful, and what would I have to do differently?"* (`ROADMAP.md#L5`). Enket is an open-source, static, account-free, browser-side comparison tool for Australian households starting from postcode and two ownership answers (defaults: 10 kW solar, 32 kWh usable storage).
- **Agreed beta scope (1 January 2027):** Compare every applicable residential plan across market, standing, regulated, and specialist offers, including subscriptions, while deferring wholesale pricing to [BACKLOG.md](file:///Users/george/code/enket/BACKLOG.md#L33-L37) and keeping WA and NT limited to supported tariff/routine comparisons (`DECISIONS.md#L276-L310`). The beta will be public from day one, shared informally with private groups, friends, and coworkers.
- **Current national baseline (`1e8dc5ca`):** All 10,838 current residential feed revisions and 2,851,730 supply matches are reconciled across 15 feed networks (plus 8 manual WA/NT daily examples across 3 networks). For a solar-and-battery home, 5,319 revisions reach an annual estimate (4,526 market, 787 standing, 6 regulated across 27 brands), 5,419 are partial, 70 are excluded, and 30 are gaps ([audit/market/counts.md](file:///Users/george/code/enket/audit/market/counts.md#L26-L31), [audit/market/nation.md](file:///Users/george/code/enket/audit/market/nation.md#L480-L500)).
- **Current performance & size baseline:** Largest network projection is 2,681,427 bytes on Essential Energy Standard against a hard 4 MiB limit ([audit/market/nation.md](file:///Users/george/code/enket/audit/market/nation.md#L488), [review/editions.md](file:///Users/george/code/enket/review/editions.md#L18-L21)). Local Mac Chromium cold submission to picks takes 1.4 s (3056 CitiPower) to 3.0–4.1 s (dense NSW networks), with opening plan details still taking *"several seconds"* to compute the second battery routine (`git show 49238ee:PROGRESS.md` (L146-L166)).
- **Link integrity:** All local file links and heading anchors across `ROADMAP.md`, `PROGRESS.md`, `DECISIONS.md`, `BACKLOG.md`, `ARCHITECTURE.md`, `README.md`, `TESTING.md`, `audit/market/counts.md`, `audit/market/nation.md`, `audit/market/refresh.md`, `audit/findings.md`, `review/release-readiness.md`, and `review/editions.md` currently resolve with zero broken links.

---

## Part 1: Verified Facts — Inconsistencies, Correctness Issues & Hidden Dependencies

### 1. Direct Contradictions & Correctness Issues

#### F1. `P13e.6` export break-even conflicts with both the current engine and an accepted owner decision
- **Roadmap claim:** `ROADMAP.md#L45-L46` assigns *"export break-even guidance"* to P1, and P13e.6 `ROADMAP.md#L130-L133` requires checking *"the [export break-even calculation](file:///Users/george/code/enket/src/national/calculation.md#L116) for two shortlisted plans"*.
- **Engine reality:** [src/national/crossover.ts](file:///Users/george/code/enket/src/national/crossover.ts#L90) unconditionally returns `{ status: 'held', reason: 'scheduled-curve' }` whenever `s.usageRegion` is set (2,910 mapped supplies) or `p.facts.schedule` is present (100% of automatic offers, enforced by [src/national/terms.ts](file:///Users/george/code/enket/src/national/terms.ts#L168-L176)). In addition, [src/national/compare.ts](file:///Users/george/code/enket/src/national/compare.ts#L55-L58) immediately discards `costs.summer.samples` and `costs.winter.samples` for scheduled offers.
- **Documentation & UI reality:** [src/national/calculation.md](file:///Users/george/code/enket/src/national/calculation.md#L112-L114) explicitly states *"The curve is unavailable for whole-day demand or general schedules with different opportunities."* There are zero references to `crossovers` or `exportCurve` anywhere in `site/`. Moreover, `DECISIONS.md#L183-L189` records an accepted owner decision to *"Leave the curves out of the interface and preserve the engine’s crossover results and tests."*
- **Impact:** As written, `P13e.6` cannot pass on real national plans without either (a) implementing a new scheduled/whole-day break-even algorithm and revising the `DECISIONS.md` UI commitment, or (b) amending `P13e.6`’s acceptance criteria.

#### F2. Corrupted Markdown table in `audit/market/counts.md`
- In [audit/market/counts.md](file:///Users/george/code/enket/audit/market/counts.md#L145), the row `| demand-charge | 1 | 1 | 1 | 1 | MOM1162908MRE2@EME |` is stranded at the bottom of the file, *after* the `### Which daily charge is missing?` section (`#L120-L144`), instead of inside the `## Outstanding terms` table (`#L94-L118`). This occurred in commit `49238ee`.

#### F3. Beta wording and snapshot schema still say "Selected plans only" and "Partial coverage"
- `DECISIONS.md#L276-L296` superseded the selected-plans beta approach on 1 January 2027 in favour of comparing every applicable residential plan (with explicit exclusions).
- However, the codebase still hard-codes the older framing:
  - [site/catalogue.js](file:///Users/george/code/enket/site/catalogue.js#L8): `if (marker === 'beta') return 'Enket beta · Selected plans only'`
  - [site/ui/CatalogueNotice.svelte](file:///Users/george/code/enket/site/ui/CatalogueNotice.svelte#L63): `Partial coverage · {response.attribution.join(' · ')}`
  - [src/national/snapshot.ts](file:///Users/george/code/enket/src/national/snapshot.ts#L10): `coverage: z.literal('partial')`
  - [src/national/compare.ts](file:///Users/george/code/enket/src/national/compare.ts#L397): `coverage: revisions.length ? 'partial' : 'no-reviewed-plans'`
  - `git show 49238ee:ARCHITECTURE.md` (L139): documents `Enket beta · Selected plans only` as the beta label.
- No milestone in `P13e.7`, `P13e.8`, or `P13f` explicitly assigns updating (or confirming retention of) these labels and schema literals.

#### F4. Methodological mismatch between the private coverage ledger and the website’s controlled-load default
- On the website, **Controlled load** starts at `no` and only permits `yes` or `no` (`DECISIONS.md#L64-L70`, [site/ui/ControlledLoad.svelte](file:///Users/george/code/enket/site/ui/ControlledLoad.svelte#L18-L21), [site/comparison.ts](file:///Users/george/code/enket/site/comparison.ts#L86-L93)). Where separate circuits can be modelled, `circuitMatches` ([site/comparison.ts](file:///Users/george/code/enket/site/comparison.ts#L168-L174)) omits mismatched plans from table, search, and chart.
- In contrast, the national coverage ledger ([audit/market/outcomes.mjs](file:///Users/george/code/enket/audit/market/outcomes.mjs#L50)) invokes `run({ at, home: { ...home, postcode } }, distributor)` without setting `circuit`, so [src/national/request.ts](file:///Users/george/code/enket/src/national/request.ts#L148) defaults to `circuit: 'unsure'`. Under `unsure`, [src/national/access.ts](file:///Users/george/code/enket/src/national/access.ts#L45-L46) applies no `circuit-mismatch` block, mixing general and controlled-load plans into the same `comparableKeys` set.
- **Impact:** In `P13e.1` and `P13e.8`, national counts of "annual" plans combine general and controlled-load offers under a `circuit: 'unsure'` mode that the website no longer offers. Furthermore, `P13e.1`’s target of *"all 1,294 potential gains"* (`ROADMAP.md#L73`) is scoped specifically to the **solar-and-battery (`Both`)** household ([audit/market/counts.md](file:///Users/george/code/enket/audit/market/counts.md#L127-L143)), not all four homes.

#### F5. `P13e.1` conflates three distinct controlled-load and metering mechanisms in the codebase
- **Main vs circuit daily fee conflation:** [src/national/recurring.ts](file:///Users/george/code/enket/src/national/recurring.ts#L48-L60) (`dailyFees`) and `#L168` return `null` and emit the single hold string `'missing-supply'` whether `r.supplyAUD === null` (main daily fee) or `circuit?.supplyAUD === null` (additional circuit fee).
- **Timed controlled-load gap:** [src/ingest/controlled.ts](file:///Users/george/code/enket/src/ingest/controlled.ts#L6-L39) (`controlledRates`) only accepts `rateBlockUType: 'singleRate'`, while `overnightRate` (`#L74-L122`) rejects any `timeOfUseRates` controlled load with a positive `dailySupplyCharge` (`#L108`) or an omitted `dailySupplyCharge` (`#L59`). Thus timed controlled loads with non-zero or missing daily charges fall into `'circuit structure unresolved'` / `'controlled-load'` (928 revisions) rather than `'missing-supply'`.
- **Single-circuit selection & fixed split:** [src/national/recurring.ts](file:///Users/george/code/enket/src/national/recurring.ts#L283-L285) picks only the first listed full-year circuit, and [src/national/activity.ts](file:///Users/george/code/enket/src/national/activity.ts#L98-L103) hard-codes 50% of `00:00–04:00` demand to the dedicated circuit.
- **Installation-dependent metering (999 revisions):** [src/ingest/compile.ts](file:///Users/george/code/enket/src/ingest/compile.ts#L23-L30) flags `'meter charge depends on installation'` whenever `meteringCharges` has `minimumValue !== maximumValue` (or non-`P1D` periods). This affects general-supply plans as well as controlled-load plans and cannot be resolved purely from controlled-load tariff sheets when a retailer genuinely publishes a range.

#### F6. `P13e.3` (`ZEROHERO`, rewards, VPPs) has unstated engine, schema, and UI gaps
- **Hard-coded reward window & threshold:** [src/national/terms.ts](file:///Users/george/code/enket/src/national/terms.ts#L90) defines `reward` as `{ noEveningImportsAUD, examplePercent }` with no time window and no hourly import tolerance. [src/national/dispatch.ts](file:///Users/george/code/enket/src/national/dispatch.ts#L129-L162) evaluates `reward` against `peak` over `16:00–20:00` (`eveningStart` to `eveningEnd` in [src/national/usage.ts](file:///Users/george/code/enket/src/national/usage.ts#L15-L16)) with a strict zero check (`if (peak) return 0n`), whereas ZEROHERO’s $1 daily reward uses `18:00–21:00` and a `0.03 kWh/hour` threshold ([src/ingest/compile.ts](file:///Users/george/code/enket/src/ingest/compile.ts#L186-L193), [src/home/recurring.md](file:///Users/george/code/enket/src/home/recurring.md#L124-L128)).
- **Automatic path disables rewards & caching:** [src/ingest/market.ts](file:///Users/george/code/enket/src/ingest/market.ts#L81) hard-codes `reward: null`, and [src/national/compare.ts](file:///Users/george/code/enket/src/national/compare.ts#L36) disables ledger caching when `r.reward` is non-null.
- **No UI controls for reward frequency or optional export premiums:** Although [src/national/request.ts](file:///Users/george/code/enket/src/national/request.ts#L158) accepts `rewardPercent` and [site/ui/PlanRates.svelte](file:///Users/george/code/enket/site/ui/PlanRates.svelte#L182) / [site/ui/ShortlistComparison.svelte](file:///Users/george/code/enket/site/ui/ShortlistComparison.svelte#L157) display it, `site/` has **no UI control** to change `rewardPercent` or toggle an optional export premium ([site/comparison.ts](file:///Users/george/code/enket/site/comparison.ts#L62-L81) never populates `rewardPercent`). `ROADMAP.md#L42-L44` and P13e.3 `ROADMAP.md#L100-L103` do not specify whether `P13e.3` requires UI controls or engine/API support only.

#### F7. `P13e.2` (restricted offers) lacks a decision on default-pick behaviour
- Currently, [src/ingest/conditions.ts](file:///Users/george/code/enket/src/ingest/conditions.ts#L22-L67) records Seniors Card, EV requirements, loyalty/organisation/sports-club membership, home-business restrictions, third-party sign-up, and approved-installer clauses only as free-text entries in `checks` with `enrolment: 'conditional'`.
- [src/national/access.ts](file:///Users/george/code/enket/src/national/access.ts#L43-L48) does not block these offers from `comparableKeys`, so they win #1 picks on default first visits (for example: CovaU SolarMax EV rate winning battery-only in 2113 at `$799.39` and a Seniors Card plan leading no-system in 2321 at `$2,229.04`, documented in [audit/market/nation.md](file:///Users/george/code/enket/audit/market/nation.md#L254-L263) and `#L446`).
- P13e.2 `ROADMAP.md#L76-L86` requires that *"an ordinary switch remains identifiable even if a restricted offer costs less"*, but neither `ROADMAP.md` nor `DECISIONS.md` specifies whether restricted offers should be (a) excluded from default picks unless opted in, or (b) retained in default picks alongside an explicitly surfaced ordinary alternative.

#### F8. `P13e.6` overnight timing test (`8 pm–6 am` vs `midnight–4 am`) is ambiguous against whole-day profiles
- P13e.6 `ROADMAP.md#L125-L137` asks to *"Test the same overnight kWh spread across 8 pm–6 am and midnight–4 am"* and check *"the overnight charge needed above reserve after evening sales."*
- In the current engine:
  - The 2,910 mapped supplies with `usageRegion` **already** spread demand across all 24 hours (including `20:00–06:00`) via [src/national/demand.ts](file:///Users/george/code/enket/src/national/demand.ts) and [src/national/activity.ts](file:///Users/george/code/enket/src/national/activity.ts#L47-L56). Only the unmapped three-window fallback and controlled-load allocation (`00:00–04:00`) concentrate overnight load in midnight–4 am.
  - [src/national/dispatch.ts](file:///Users/george/code/enket/src/national/dispatch.ts#L228-L241) and [src/national/activity.ts](file:///Users/george/code/enket/src/national/activity.ts#L226-L231) **already** allocate solar to evening + overnight demand (`storagePlan`) before computing spare solar available for evening sales (`saleBudget`).
- `P13e.6` does not clarify whether this item is a sensitivity verification on the existing regional profiles, a change to fallback/controlled-load overnight hours, or new UI/detail output explaining overnight battery reserve after evening sales.

#### F9. `P13e.8` depends on an external real-world event ("a real substantial price change")
- P13e.8 `ROADMAP.md#L156-L159` requires repeating the national procedure for *"a quiet refresh and a real substantial price change"*, noting that *"The January refresh and synthetic reset cover only part of this evidence."*
- An implementing agent cannot manufacture a real retailer/regulator price reset on demand. Without defining a concrete verifiable substitute (or accepting a real capture with actual observed changes such as the 11 January EnergyAustralia ends), this criterion is an uncontrollable launch blocker.

#### F10. Unspecified `regional-8` schema evolution policy across `P13e.1–P13e.5`
- [src/national/terms.ts](file:///Users/george/code/enket/src/national/terms.ts) and [src/national/regions.ts](file:///Users/george/code/enket/src/national/regions.ts) use `z.strictObject` under `regional-8` / `household-2`.
- `P13e.2–P13e.5` require new structured concepts (eligibility restriction flags, reward windows/thresholds, subscription allowances/resets, one-off vs ongoing credits, extended demand terms). [ROADMAP.md](file:///Users/george/code/enket/ROADMAP.md) never states whether `regional-8` should be modified in place (valid while no live beta exists, per `DECISIONS.md#L225`) or bumped to `regional-9`, nor reminds the implementer to keep frozen regression fixtures and [audit/national/editions.mjs](file:///Users/george/code/enket/audit/national/editions.mjs) aligned.

#### F11. Minor roadmap bookkeeping inconsistencies
- **Priority label omission (`ROADMAP.md#L42-L47`):** The text defines **P0** as `P13e.2–4` and **P1** as `P13e.5–7`, omitting `P13e.1` entirely even though `P13e.1` is ordered first (`Next`).
- **Stale "launch issues" reference (`ROADMAP.md#L228`):** Links to [audit/20261231-repository-review.md#launch-issues](file:///Users/george/code/enket/audit/20261231-repository-review.md#L6-L32) without distinguishing issues already substantially resolved (e.g. `shared` packing reduced Essential Energy Standard from 42.74 MiB theoretical / 3.23 MiB to 2.68 MiB; [site/LimitedOffer.svelte](file:///Users/george/code/enket/site/LimitedOffer.svelte#L14-L20) now prepends `currentTimer`) from those still open (public beta wording and `coverage: 'partial'`).
- **4 MiB object ceiling & mobile latency risk:** Essential Energy Standard is already at 2.68 MiB (67% of the 4 MiB hard cap in [src/static.ts](file:///Users/george/code/enket/src/static.ts) and [src/ingest/edition.ts](file:///Users/george/code/enket/src/ingest/edition.ts)) with only 5,319 of 10,838 revisions reaching annual pricing, and dense NSW Mac Chromium cold visits already take 3.0–4.1 s versus the proposed 5 s p95 mobile trial budget in [review/release-readiness.md](file:///Users/george/code/enket/review/release-readiness.md#L64). Yet performance and size measurement are deferred until `P13f`.

---

## Part 2: Engineering Opinions — Prioritisation, Deprioritisation & Sequencing

> [!NOTE]
> Everything in Part 2 represents architectural and product judgement based on Enket’s stated vision and the evidence in Part 1. Changing agreed scope or sequence requires owner approval.

### What Should Be Prioritised (Move Earlier or Elevate)

1. **Move `P13e.2` (Eligibility & restricted offers) ahead of `P13e.1` (Controlled loads)**
   - **Rationale:** Every user lands on `Controlled load = No` by default. Right now, restricted offers (installer-only, EV-only, Seniors Card, membership-only) can win the #1 annual recommendation on that default path. Fixing `P13e.2` immediately protects trust for 100% of first-visit households using structured data already in the archive, whereas `P13e.1` affects only households toggling `Controlled load = Yes` and depends on external primary-source lookups across tariff and meter schedules where some gaps may genuinely remain unresolvable.
2. **Keep `P13e.3` (Battery incentives, VPPs, and ZEROHERO) immediately after `P13e.2`**
   - **Rationale:** Enket’s flagship question is *"Which electricity plan makes my battery more useful?"* The 20 new January ZEROHERO IDs and battery-reward/VPP offers are the highest-profile plans among Australian battery owners (the exact audience for the informal beta). Getting ZEROHERO, reward qualification windows, and optional export premiums right delivers far more user value than squeezing out marginal flat-tariff edge cases.
3. **Add a continuous projection-size and dense-worker timing check across `P13e` (pull forward from `P13f`)**
   - **Rationale:** Essential Energy Standard is already at 2.68 MiB / 4 MiB and Mac Chromium cold-load is 3.0–4.1 s. Discovering in `P13f` that full-market expansion crossed 4 MiB or made mobile comparisons take 10+ seconds would force a late schema or caching redesign. Recording the largest network byte size and dense-network timing at the end of each `P13e` milestone—plus one early physical-phone sanity check—catches regressions while they are cheap to fix.
4. **Resolve attribution/reuse clearance in parallel with `P13e` (do not wait for `P13e.8` / `P13f`)**
   - **Rationale:** [review/release-readiness.md](file:///Users/george/code/enket/review/release-readiness.md#L120-L157) still lists unresolved public reuse/attribution checks for WA/NT schedules, EnergyConsult 2021 RBS workbooks, NASA POWER provenance, and artwork. Because these are non-engineering owner/review tasks, running them alongside `P13e.1–P13e.4` avoids stalling right before `P13f`.
5. **Prioritise exact current-plan bill verification from `P13e.6`**
   - **Rationale:** Confirming that a household’s selected current plan matches their bill’s actual revision/rates (rather than a newer listing sharing the same name) directly prevents misleading savings numbers and is cleanly bounded in `PlanLookup.svelte` / `CurrentPlan.svelte`.

### What Should Be Deprioritised, Narrowed, or Split

1. **Split and narrow `P13e.5` (Remaining national pricing coverage) to avoid an open-ended pre-beta slog**
   - **Rationale:** `P13e.5` currently bundles ~8 distinct problem areas with very different return on effort:
     - **Keep in beta (high signal, bounded):** (a) mapping verified missing solar profiles (`missing-solar-yield`, 605 revisions where a verified BOM/NASA/Energy.gov.au city exists), (b) distinguishing one-off sign-up credits from ongoing costs, (c) clean recurring discounts, export structures (`export-price`, 545), and conflicting free-window/standing clocks (258).
     - **Narrow / accept as documented holds for beta (low accuracy or external barrier):**
       - *Demand tariffs (983 revisions):* Hourly-average demand structurally understates real 30-minute appliance spikes (as `PlanRates.svelte` already warns). Spending weeks untangling 983 conflicting prose descriptions (kW vs kVA, power factors, seasonal resets) to produce systematically understated bills risks misleading households. Fix only unambiguous kW cases if needed; otherwise keep demand tariffs cleanly held with `usageOnlyAUD` and a clear explanation.
       - *Expiring offers and credits (`offer-end` 1,177 / `retailer-end` 502):* Since `DECISIONS.md#L95` rightly forbids inventing successor rates, these cannot become 365-day annual estimates. Treat them as a clean classification/display check (retaining shorter examples and showing why the year is held), not a coverage defect to eliminate.
       - *Installation-dependent metering (`999` revisions, currently inside `P13e.1`):* Separate from controlled-load circuits. When the retailer feed explicitly publishes a min–max range depending on the physical meter, withhold the combined total cleanly while showing `usageOnlyAUD` + known supply and a specific meter-fee check, rather than blocking `P13e.1`.
2. **Tightly time-box `P13e.4` (Subscription plans) to the ~31 actual residential revisions**
   - **Rationale:** Subscriptions are in beta scope per owner decision, but [audit/market/counts.md](file:///Users/george/code/enket/audit/market/counts.md#L112) shows only 31 affected revisions nationally (and 0 for non-solar-and-battery homes). Model clean fixed-fee + allowance + reset + excess rules where primary terms support them, and keep compulsory-VPP / wholesale-coupled subscriptions explicitly held with clear explanations rather than building an elaborate general subscription simulator.
3. **Deprioritise scheduled `exportCurve` break-even engineering and overnight-spread UI in `P13e.6`**
   - **Rationale:** Rebuilding exact piecewise-linear crossover curves across 365 days of whole-day regional profiles, shared pools, and monthly-averaged export caps is high engineering complexity for a feature the owner already chose to omit from the UI (`DECISIONS.md#L183`). Households already have a direct, intuitive sensitivity control (the **Sell spare stored solar** slider and presets). Likewise, treat `8 pm–6 am` vs `midnight–4 am` strictly as an offline sensitivity audit first; add code/UI only if it materially reverses real choices beyond existing whole-day profiles.
4. **Defer complex offer grouping in `P13e.7` unless `All matches` clutter proves a real problem**
   - **Rationale:** `Suggested plans` already limits the default view to 12 plans (at most 2 per retailer), so first-visit users are already protected from duplicate-offer walls. Grouping identical tariffs in `All matches` introduces subtle interaction bugs across starring, current-plan pinning, Energy Made Easy links per plan ID, and screen-reader announcements. Consider limiting `P13e.7` to clear disambiguation (circuit, restriction badges, version dates) and deferring collapsible duplicate groups to `BACKLOG.md` unless real beta feedback asks for them.
5. **Replace `P13e.8`’s "real substantial price change" gate with an executable rehearsal + real capture diff**
   - **Rationale:** Don’t block beta on waiting for an external 1 July tariff reset. Combine (a) a real fresh-capture refresh with timed human review minutes (covering real changes such as the 11 January EnergyAustralia ends or subsequent market moves) with (b) a realistic multi-retailer synthetic/historical price-reset rehearsal through `automatic.mjs` and `update.ts`.

### Proposed Delivery Sequence & Owner-Confirmed Priorities

Following the owner’s direction on the six open questions (recorded in Part 3A below), eligibility/restricted offers and battery incentives/ZEROHERO move ahead of controlled loads while trimming unnecessary UI and modelling complexity:

1. **Quick doc & schema-policy alignment** (fix `counts.md` table, re-sequence `ROADMAP.md` and `PROGRESS.md#next-steps`, align `DECISIONS.md` with the decisions below, and clarify the `regional-8` evolution rule).
2. **Eligibility and restricted offers** *(formerly `P13e.2`, now first)* — keep non-standard restrictions out of default first-visit picks; identify the most common standard conditions from the inventory and expose only those as opt-in checkboxes alongside payment discounts in `HouseholdSettings.svelte`.
3. **Battery incentives, VPPs, and ZEROHERO** *(formerly `P13e.3`, now second)* — model reward windows/thresholds and optional export premiums pragmatically at the **engine level only** (no new UI controls).
4. **Controlled loads and supply charges** *(formerly `P13e.1`, moved behind eligibility and battery incentives)* — separate main vs circuit supply holds, reconcile supported circuit rules, and separate variable installation-dependent metering ranges from omitted circuit fees.
5. **Subscription plans** (`P13e.4`) — tightly scoped to the ~31 residential revisions.
6. **Pragmatic remaining coverage** (`P13e.5`) — focus on clear, high-impact gaps (solar profiles, one-off vs ongoing credits, clean recurring discounts/exports, conflicting free windows); avoid deep niche complexity on ambiguous demand tariffs and short-horizon expiring offers unless real household recommendations require it.
7. **Bill revision confirmation, clarity, production-ready catalogue wording, and `How Enket works`** (`P13e.6` & `P13e.7`) — leave the export break-even curve out for now (no new UI controls); update `Selected plans only` and `Partial coverage` wording/schema to production-ready language; keep grouping lightweight.
8. **Refresh, reset rehearsal, and full-catalogue acceptance** (`P13e.8`) — including attribution/reuse sign-off and deciding the real-vs-rehearsed price-reset evidence at entry to `P13e.8`.
9. **Hosted verification (including physical phone) and public beta launch** (`P13f` → `P13g`).

---

## Part 3: Actionable Brief for the Implementing Agent

### A. Confirmed Owner Decisions (Apply to Roadmap, Decisions & Implementation)

The owner resolved five of the six open questions on 1 January 2027 and deferred one until `P13e.8`:

1. **Sequencing (move controlled loads behind eligibility and battery incentives):** Move **Controlled loads and supply charges** behind **Eligibility and restricted offers** and **Battery incentives, VPPs, and ZEROHERO** in `ROADMAP.md#L29-L36`, and update the copyable next assignment in `git show 49238ee:PROGRESS.md` (L649-L667) (and [README.md](file:///Users/george/code/enket/README.md#L7-L10)) so eligibility/restricted offers is next.
2. **Restricted offers (`P13e.2` → now first):** Exclude restricted offers from default first-visit picks unless opted in. Audit the inventory to identify the **most standard household eligibility conditions** (for example, EV ownership or Seniors Card where prevalent) and add only those as **opt-in options alongside payment discounts** in [site/ui/HouseholdSettings.svelte](file:///Users/george/code/enket/site/ui/HouseholdSettings.svelte). Keep bespoke/non-standard restrictions (such as approved-installer purchase requirements or niche club memberships) out of default picks while remaining inspectable and available for current-plan lookup.
3. **No new UI controls for rewards or break-even (`P13e.3` → now second, and `P13e.6`):**
   - Do **not** add UI controls for per-plan reward frequency or optional export premiums. Test them at the **engine/request level**, keeping the implementation pragmatic and avoiding over-engineering.
   - **Leave the export break-even curve out for now.** Reaffirm `DECISIONS.md#L183-L189`, remove the scheduled `exportCurve` exit criterion from `P13e.6`, and record any future scheduled break-even work in [BACKLOG.md](file:///Users/george/code/enket/BACKLOG.md) while preserving existing legacy crossover tests.
4. **Demand tariffs and expiring offers (`P13e.5`):** Owner is cautious about adding complex, niche logic here. Default to a **pragmatic, bounded approach**: fix straightforward, high-impact gaps (verified solar profiles, one-off vs ongoing credits, clear recurring discounts/export tiers, conflicting free-window clocks) and keep ambiguous demand tariffs (983) and short-horizon expiring offers/credits (`offer-end` 1,177 / `retailer-end` 502) honestly held with `usageOnlyAUD` / shorter examples visible. Escalate to the owner before writing complex demand or expiry machinery—only if a concrete, widespread household choice is being distorted.
5. **Production-ready website wording (no "Selected plans only" / "Partial coverage" caveats):** Treat the site as the **final website (in progress)** rather than a conditional "selected plans" subset. Update:
   - [site/catalogue.js](file:///Users/george/code/enket/site/catalogue.js#L8) (replace `Enket beta · Selected plans only` with clean, production-ready catalogue wording),
   - [site/ui/CatalogueNotice.svelte](file:///Users/george/code/enket/site/ui/CatalogueNotice.svelte#L63) (remove hard-coded `Partial coverage`),
   - [src/national/snapshot.ts](file:///Users/george/code/enket/src/national/snapshot.ts#L10) and [src/national/compare.ts](file:///Users/george/code/enket/src/national/compare.ts#L397) (replace the hard-coded `'partial'` coverage literal with an accurate schema/value), and
   - `git show 49238ee:ARCHITECTURE.md` (L139) plus affected wording tests (`test/site/catalogue-copy.spec.ts`, etc.).
   Keep honest per-offer and per-region disclosures (such as wholesale pricing exclusions, unverified terms, address/eligibility checks, and WA/NT limits) without labelling the entire site a partial/selected preview.
6. **`P13e.8` price-reset gate (Open — defer until `P13e.8`):** Owner has not decided yet. Do not block `P13e.1–P13e.7` on this. When entering `P13e.8`, report what real market changes occurred across captures alongside the multi-retailer reset rehearsal and confirm acceptance criteria with the owner then.

### B. Immediate Roadmap & Documentation Updates to Execute First

Before starting `P13e` implementation work, land one clean documentation commit covering:

- **Fix broken table in [audit/market/counts.md](file:///Users/george/code/enket/audit/market/counts.md#L145):** Move `| demand-charge | 1 | 1 | 1 | 1 | MOM1162908MRE2@EME |` back into the `## Outstanding terms` table (`#L94-L118`).
- **Re-sequence and update [ROADMAP.md](file:///Users/george/code/enket/ROADMAP.md), [PROGRESS.md](file:///Users/george/code/enket/PROGRESS.md), [README.md](file:///Users/george/code/enket/README.md), and [DECISIONS.md](file:///Users/george/code/enket/DECISIONS.md) to reflect Part 3A:**
  - Re-order the first three `P13e` milestones so **Eligibility and restricted offers** is first, **Battery incentives, VPPs, and ZEROHERO** is second, and **Controlled loads and supply charges** is third (renumbering `P13e.1–P13e.3` cleanly, updating all cross-references/anchors across `ROADMAP.md`, `PROGRESS.md`, and `README.md`, and updating the P0 summary at `ROADMAP.md#L42-L47` so every milestone’s priority is clear).
  - Replace the copyable next assignment in `git show 49238ee:PROGRESS.md` (L649-L667) so it starts with **Eligibility and restricted offers**.
  - Note in the controlled-loads milestone that `1,294` refers specifically to the solar-and-battery (`Both`) home in `audit/market/counts.md`, and report `circuit: 'no'` and `circuit: 'yes'` counts alongside the `unsure` ledger.
  - Specify in the eligibility milestone that the most standard eligibility conditions become opt-in options in `HouseholdSettings.svelte`, while bespoke restrictions stay out of default picks.
  - Specify in the battery-incentives/ZEROHERO milestone that reward frequency and optional export premiums are verified at the engine/request level with **no new UI controls**.
  - Keep `P13e.5` pragmatically scoped on ambiguous demand tariffs and expiring offers/credits (avoiding niche over-engineering unless real choices require it).
  - Update `P13e.6` to remove the scheduled `exportCurve` requirement (reaffirming `DECISIONS.md#L183` and logging scheduled break-even in `BACKLOG.md`) and clarify the overnight timing check as a bounded sensitivity audit on whole-day vs fallback/controlled-load profiles.
  - Add updating beta/partial wording and snapshot `coverage` (`site/catalogue.js`, `CatalogueNotice.svelte`, `src/national/snapshot.ts`) explicitly to `P13e.7` (or as a small prerequisite before `P13e.8`).
  - State the `regional-8` schema-evolution convention for `P13e.1–P13e.5` (modify in place while private vs bump to `regional-9`, and rebuild fixtures/verify `audit/national/editions.mjs`).
  - Annotate which items in [audit/20261231-repository-review.md](file:///Users/george/code/enket/audit/20261231-repository-review.md#L6-L32) are already mitigated vs still open.
  - Add a lightweight per-milestone check across `P13e` to record the largest network projection byte size (against the 4 MiB ceiling) and dense-network cold-visit timing.
  - Mark the `P13e.8` "real substantial price change" gate as pending owner decision at entry to `P13e.8`.

### C. Technical Gotchas to Watch During Implementation

- **Controlled loads (formerly `P13e.1`, now third):** Split `'missing-supply'` in [src/national/recurring.ts](file:///Users/george/code/enket/src/national/recurring.ts#L48-L60) (`#L168`) into distinct holds for main daily supply vs additional circuit supply. Inspect [src/ingest/controlled.ts](file:///Users/george/code/enket/src/ingest/controlled.ts#L74-L122) (`overnightRate`) for timed controlled loads with non-zero or omitted `dailySupplyCharge`. Report separate coverage counts for `circuit: 'no'` and `circuit: 'yes'` alongside the `unsure` ledger so website impact is visible.
- **Battery incentives & ZEROHERO (formerly `P13e.3`, now second):** Extending `reward` in [src/national/terms.ts](file:///Users/george/code/enket/src/national/terms.ts#L90) requires adding an explicit contract window (e.g. `18:00–21:00`) and hourly import threshold (`0.03 kWh/hour`) rather than reusing the hard-coded `16:00–20:00` zero-import check in [src/national/dispatch.ts](file:///Users/george/code/enket/src/national/dispatch.ts#L129-L162). Also check ledger caching in [src/national/compare.ts](file:///Users/george/code/enket/src/national/compare.ts#L36) if many offers carry rewards.
- **`P13e.6`:** Leave `exportCurve` untouched for existing legacy tests only (per the confirmed owner decision to keep export break-even curves out for now); keep the `samples` cleanup in [src/national/compare.ts](file:///Users/george/code/enket/src/national/compare.ts#L55-L58) intact for memory and speed.
- **Verification discipline:** Keep `mise exec -- npm run check`, `test:coverage`, `test:browser`, `test:site`, `build:storybook`, and 8-timezone runs per [TESTING.md](file:///Users/george/code/enket/TESTING.md#L5-L39), and keep all private captures, review logs, and raw details out of Git and public builds.
