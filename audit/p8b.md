# P8b · Backend review against the household comparison

26 December 2026 · [Prototype and worked journeys](../design/README.md#p8a3d-worked-journeys) · [Phase criteria](../ROADMAP.md#p8b-reassess-the-backend-against-that-design) · [Checkpoint](../PROGRESS.md#next-steps)

**Keep the private collector and the pure Node/worker engine. Add a small, versioned catalogue of effective facts and a local household comparison alongside the trace engine.** The first decision is which offers merit a closer look. Requiring a dispatchable contract to answer that question loses even the well-supported differences. A household should be able to compare two winter refills while checking its meter, or value an evening sale while purchases remain unknown.

The proposed interface below is a design for P9. The [probe](p8b.mjs) exercises the first correction in isolation. Nothing here changes the prototype, authorises a tariff or makes a live correction.

## Start with the decision that changes

At 5000 with 10 kW solar and **no battery**, P8a suggests OVO 704475 because it is the only Free 4 version with an annual example. Give the same applicable retailer credit to all four exact revisions in a disposable copy of the example and **704473 becomes the suggestion**. It costs about $2,478 versus $2,760 a year, a $281 difference calculated before rounding. The credit unlocks the comparison. The difference comes from purchases. Both versions have the same supply, the same 4 kWh overnight demand and 8 kWh evening demand, and the same free midday use. Without storage the cheaper overnight price cannot compensate for the higher evening rate.

The source rates give an independent check using the guide’s purchase uplift and 365 repeated days.

```text
704475 minus 704473 = [4 × (0.2959 − 0.381) + 8 × (0.5111 − 0.381)] × 1.10 × 365
                    = $281.2106
```

For **battery only**, exports are zero. The same correction must leave the [winter reversal](../design/README.md#p8a3a-free-4-worked-case) intact. Balanced favours 704475 at $3.45/day over $5.13. Set and forget favours 704473 at $5.13 over $5.23. A correction test that checks only the rendered rate misses both consequences.

### Trace of the fault

| Stage today | Observation and consequence |
| --- | --- |
| [Archive](../src/ingest/snapshot.ts) and [extraction](../src/interpret/bands.ts) | Verified the [four exact ID/update pairs](../design/README.md#p8a3a-free-4-worked-case) against the private regional capture. In all four, `electricityContract.solarFeedInTariff` contains RETAILER/OTHER at AUD 0.01/kWh and GOVERNMENT/PREMIUM at 0.44. Both single tariffs say P1Y, 2023-07-01 through 2024-06-30. Offers begin 2026-10-01. The two separate controlled circuits also have stale dates. The four independent EME listing checks support the retailer amount. They supply no new end date. |
| [Interpretation](../src/interpret/rules.ts) and [normalisation](../src/offer.ts) | The bands are “published” and share a window key. There are overlap, combination and entitlement checks. No automatic intersection with the offer dates establishes applicability. `normalise` immediately derives interpretation, holds and benefits from Detail. Applying a patch after this call leaves competing answers. |
| [Evidence](../src/comparison/evidence.ts) and [eligibility](../src/eligibility.ts) | Evidence preserves absolute years but its price projection drops payer and scheme. Benefit checks retain their paths and can exclude a government benefit independently. Neither a path index nor a shared time period identifies the credit to correct. Keep payer and scheme through catalogue construction. |
| [Schedule](../src/billing/schedule.ts), [windows](../src/comparison/window-evidence.ts) and [comparison](../src/comparison/compare.ts) | P3 requires one confirmed scheme and origin to lift the entitlement hold. Its recurring seasons cannot encode these absolute dates. P7b requires a timed window, so it cannot evaluate this flat credit. P7g checks absolute sale dates on a different reviewed shape. P6 captured candidates carry no executable terms. All these boundaries should survive a catalogue correction. |
| [Page](../design/household.html) | `free4()` hard-codes one ID/update to 1¢ and the others to null. `timeline()` separately styles the original ID as missing. Conditions, version panel, row caveat and `annualHold()` re-explain the result. A number-only fix leaves stale warnings. `test/plan-comparison.mjs` currently expects that asymmetry. |
| [Guide](../design/guide.js) and selection | `exportsForDay()` needs the credit only for positive direct exports. Unknown daytime value flows into day net, season and annual availability. `estimate()` separately holds controlled-load annual totals. `suggestVersion()` prefers priced options, then supported winter days. Rebuild the selected version, search details, reference, picks, savings, bars and crossover from the same result. Keep exact choices and stars. |

### Proposed correction boundary

1. **Observe privately.** Verify the snapshot and bytes, reconcile listing and detail and select geography. Split structural extraction from interpretation. Keep original values, missing fields, source paths, payer, scheme, absolute dates and defects in immutable observations. Preserve contradictory prose privately. A missing field must be representable before validation of a complete rate block would discard it.
2. **Resolve a typed fact before any dependent derivation.** Use an append-only private register. Each decision records ID, author, recorded instant, evidence references and digests, rationale, typed value with units/tax, effective interval or revision applicability, explicit targets and any superseded decision. Record the source fingerprint at review and each subsequent match. For Free 4 enumerate the four exact `ovo-energy` IDs including suffix, each paired with its own lastUpdated, SA Power Networks and postcode 5000. Require the reviewed residential electricity product and a unique flat RETAILER/OTHER kWh slot. No family wildcard or array index. The atomic value is **AUD 0.01/kWh excluding GST, applicable to this offer revision**. This replaces the retailer amount and applicability together. It invents neither a calendar end nor yearly recurrence.
3. **Derive once.** Build a separate effective view with typed applicability, then derive features, date/overlap checks, access predicates, hypotheses, rate tables and reasons from it. Do not re-read the superseded field from Detail. Drop the stale retailer-date question and any duplicate-window inference based solely on the old dates. Retain the government evidence and independent combination, origin, entitlement, meter, network, fees, controlled circuit and 24 kWh fair-use questions. A direct-solar example using only the retailer credit must say so. It grants no charging or stored-energy rights. A positive amount alone cannot clear any of these checks.
4. **Publish only allowlisted results.** Emit the applicable credit as a fact with no warning about the superseded date. Keep original bytes, before/after values, notes, author and evidence bindings private. Include a new immutable catalogue version when effective content changes, even without a source refresh. Pin the private build to source manifest, register history position, build instant and extractor/rules versions. Invalidate derived caches and any dependent authorisations on changed inputs. Old builds remain reproducible.

| Change | Resolution for new builds |
| --- | --- |
| Refetch, reordered entries or contradiction within scope | Re-resolve from observations every build. A different fetch timestamp or byte hash alone cannot undo an authoritative fact. Log drift. Match the semantic slot and scope again. A conflicting price or date loses within scope. Digest-bound settlement decisions still require their own exact evidence. |
| Missing value or changed shape | A complete correction can supply an absent owned field. An absent entire slot needs an explicitly authorised addition with enough identifying fields. Never guess which of two retailer entries to replace. Ambiguous identity, incompatible units or a structural change stop that resolution and raise a review issue. Withhold the dependent value until resolved. |
| New ID, update, postcode or network | No inheritance for these four targets. Expose new observations on their merits and queue the changed revision for review. Keep a disappeared pinned revision identifiable and unavailable for new comparisons. A separate explicit product scope can survive revisions, as with [standard ZEROHERO membership](../src/interpret/vpp.ts). Bind it to that product and property only. |
| Overlap and replacement | Reject intersecting active writes to the same fact, even identical writes or broad versus narrow scopes. Check intervals as half-open and check again when new records match. Replace atomically by naming superseded decisions and preserving any residual scopes. On build conflict retain the last good release with visible age. Never select by file order or silently use raw data. |
| Withdrawal, expiry or delisting | Append a revocation with actor, reason and effective instant. On withdrawal or explicit expiry recompute from the **current** observations. For unchanged Free 4 this restores the stale evidence and withholds the dependent price absent a separate defensible hypothesis. The prototype handles 704475 separately as an illustrative assumption. Delisting needs complete listing evidence. Failed refreshes preserve last good data and age. A correction cannot resurrect a delisted offer. |

[Review IDs](../src/ingest/review.ts) intentionally erase ordinary positive prices and omit IDs and updates. Wording approval cannot key an override. [Component approvals](../src/components/decisions.ts) bind a particular calculation, service and evidence digest. Keep those narrower. Local manual references and imported studies cannot write either register.

### Reproduce the experiment

```sh
mise exec -- node audit/p8b.mjs
mise exec -- node audit/p8b.mjs --prototype
# Optional historical check with .enket/p8a3/capture.json and its objects
mise exec -- node audit/p8b.mjs --regional --prototype
```

The first command uses reduced facts and synthetic changes, including an unrelated ID, changed scope, conflicting refresh, duplicate decision, ambiguous slot, removal and replay. The second adds [offline Chromium](../src/report/README.md#scope-and-limits). It supplies only the four illustrative rates to an isolated page, exercises the real guide and selector and checks both controlled-load annual holds. The third checks [extraction](../src/interpret/bands.ts) on archived bytes first. The probe models one active set at one instant. P9 must exercise real catalogue derivation and P10 must test register persistence, scope validation, replacement and history. No saved corrections or new public fields are implied.

## One local comparison

**Private Node build → versioned regional catalogue → pure comparison in Node or a browser worker → page.** Keep static delivery. A request can be answered offline once the appropriate catalogue is available. The worker owns a validated catalogue and compatible rule pack supplied by the application. A household file cannot supply either. No address, history, saved plan or preference leaves the device.

The public catalogue is a strict data projection, independent of private report v1. Each release identifies schema, content, coverage, observation age, source status and compatible comparison rules. Include local network/time zone, display labels, exact revision keys, family membership and order, fact IDs, units, schedules, condition codes and supported hypothesis IDs. No raw contract objects, original prose, unrestricted HTML, internal paths, reviewer decisions, executable code or household values. Validate references, units, non-overlapping identities and schema versions at build and worker load. Reject incompatible versions explicitly. Keep the previous valid release available with its age.

### Proposed call

```ts
const result = compareHome(catalogue, {
  at: '2026-12-26T05:17:00Z',
  home: { postcode: '5000', solar: true, battery: true },
})
```

Return `version`, `catalogueId`, `rulesId` and `at` alongside the coverage, assumptions and comparison fields below.

The application supplies the decision instant and catalogue. Use that instant to check offer and benefit availability. The annual example repeats the supported rates under an explicit constant-rate assumption. It cannot extend a known expiry. If a dated scenario needs rates beyond that expiry, hold the affected amounts. Recompute on edits. Bind asynchronous results to the current request and discard late replies. The following fields describe the proposed contract, with optional inputs omitted on first use.

| Input | Meaning and default |
| --- | --- |
| `at`, `home` | ISO instant, four-digit string and two required booleans. Optional network, solar kW, usable kWh, meter, inverter, site limits, government FiT and capabilities. Preserve unanswered versus false. Invalid edits yield field issues and retain usable facts. Example sizes inform quantities only. |
| `preferences` | Independent allow/decline/ask for VPP, control, market exposure, grid charging and stored sales, permitted effort and optional priorities. Default unknown. A mandatory conflict excludes a candidate. Declining an optional action removes that action. |
| `example` | Preset, reserve, heating, evening demand, generation multipliers, seasonal sale shares, payment settings, charging and benefit scenarios. Start battery homes on Balanced. Direct debit and Pay on time default on as examples. Only supported switches and bounded numbers. Return requested and effective values, source (example, preset or edit), disabled reasons and dependencies. A switch can turn off an existing hypothesis. It cannot supply a price interpretation, claim entitlement or override a veto. |
| `view` | Usage type, circuit, No VPP, free, evening boost, suggested/all/shortlist, starred keys, explicit family choices, sort, chart pair, season and offered share. Defaults are time of use, unsure, suggested, retailer A–Z. Selection and sort are independent. |
| `lookup`, `current` | Optional retailer and name/alias or exact opaque ID search over all local versions. Current is absent, an exact revision key, or a locally validated manual reference. A lookup never chooses a plan. Changing a filter, strategy or catalogue cannot silently substitute another revision. |

**Results are keyed by exact version.** An archived key identifies endpoint, opaque ID, update and distinct content revision. The public key can be opaque with a private binding. Carry the release alongside it. If effective terms change on the same source revision, surface the change and recalculate consistently. A quote has a separate identity, scope and evidence type. A manual reference has only a local identity.

- `coverage` distinguishes a single supported area, network choice, unsupported area, known limited choice, stale/partial data and invalid input. Return candidate networks when ambiguous. Do not mix networks. An empty filtered set is a different result.
- `versions[key]` carries identity, offer facts and buy/sell bands, exposure, checks for plan and individual benefits, vetoes, filter reasons, actions, seasonal breakdowns and annual result. Each action separates physical limit, proposed quantity, owner choice, retailer permission, effort and conditions. Keep facts for excluded versions. Excluded alternatives have no proposed dispatch or cost. Unknown willingness permits a clearly conditional what-if only. Required retailer control holds autonomous actions even when accepted.
- Use tagged amounts. Attach status and assumptions to each group of dependent quantities, with separate holds for missing flows. `indicative` carries a value and assumption IDs, `held` carries reason codes and affected components, `inapplicable` identifies an absent use, and a measured or calculated zero is explicit. Return structured reasons with fact, effect and what to check. Source basis (listed, effective correction or supplementary quote) is separate from confidence in the calculation. No unsupported settlement label. Use decimal AUD per kWh or day for rates, AC kWh for flows, stored kWh for reserve, kW for power and signed AUD for net cost. Credits are positive deductions. Compare before display rounding. Serialize decimal strings, never internal BigInt.
- `families` lists inspectable and matching keys, automatic suggestion and reason, explicit choice and conflict. `rows` references keys in display order with suggestion, omission or retention reasons. `counts` distinguishes versions, matching families, suggestions, shown alternatives and annual comparisons. `reference` is separate and first even when held. `lookup` returns exact hits, safe prefill fields and any mismatch. Never duplicate a reference in picks.
- `picks` and `seasonal` carry comparable keys, ties, best summer, winter and year, annual margin, seasonal switching difference before costs, and any matched no-sale or strategy comparison. `crossover` returns pair, supported range, offered and realised quantities, repriced points, ties and ordering on each side, or why unavailable. The page formats these values and draws the bands and charts. It does no rate lookup, implicit subtraction, benefit stacking or eligibility inference.

### Example response excerpts

Keys below abbreviate exact identities. Values are rounded for reading. Each excerpt selects fields from the same response shape. These are indicative P8a examples, independent of a live override.

**Solar and battery, Maximise earnings, two stars and ZEROHERO pinned.** Battery Rewards leads narrowly for the year. SolarMax still wins in winter. Turning off sales on a single plan answers a different question from switching.

```json
{
  "reference": { "key": "hero", "annualAUD": { "status": "indicative", "value": "315.65", "assumptions": ["low-import-85", "inclusive-evening"] } },
  "rows": [{ "key": "hero" }, { "key": "agl-quote" }, { "key": "solarmax" }],
  "picks": { "annual": ["agl-quote"], "summer": ["agl-quote"], "winter": ["solarmax"] },
  "seasonal": { "annualMarginAUD": "1.89", "check": ["stored-solar-access", "quote-at-address", "solarmax-clock"] },
  "crossover": { "pair": ["agl-quote", "solarmax"], "season": "summer", "offeredKWh": "16.50",
    "crossings": [{ "atKWh": "10.29", "below": "solarmax", "above": "agl-quote" }] }
}
```

**Same home with Happy Hour pinned.** At 16.5 kWh sold, the first 15 at 35¢ and the rest at 10¢ give a possible $5.40. The reference cannot establish a saving. Keep comparable alternatives.

```json
{
  "reference": { "key": "happy-tou", "annualAUD": { "status": "held", "reasons": ["adjusted-imports"] } },
  "versions": {
    "happy-tou": {
      "screen": { "plan": "needs-confirmation", "vetoes": [] },
      "actions": [{ "kind": "sell-stored-solar", "owner": "ask", "permission": "unknown", "proposedKWh": "16.5", "season": "summer" }],
      "summer": {
        "eveningCreditAUD": { "status": "indicative", "value": "5.40", "assumptions": ["eligible-stored-solar", "daily-tiers"] },
        "netAUD": { "status": "held", "reasons": ["adjusted-imports"] }
      }
    },
    "solarmax": { "savingAUD": { "status": "held", "reasons": ["reference-unpriced"] } }
  }
}
```

**Battery only, Balanced.** An equipment exclusion persists even when the plan is found by ID. A different version can be usable with access checks. With neither system the Free 4 winter household still uses 18.8 kWh free, with battery actions inapplicable.

```json
{
  "versions": {
    "hero": {
      "facts": { "vpp": "optional", "requires": ["solar", "battery", "smart-meter"] },
      "screen": { "plan": "ineligible", "reasons": ["requires-solar"], "vetoes": [] },
      "actions": [], "annualAUD": { "status": "inapplicable", "reasons": ["excluded"] }
    },
    "704475": {
      "screen": { "plan": "needs-confirmation", "reasons": ["network-tariff", "meter"], "vetoes": [] },
      "winter": { "freeHouseKWh": "18.8", "freeChargeKWh": "5.2", "paidChargeKWh": "8.0964",
        "netAUD": { "status": "indicative", "value": "3.45", "assumptions": ["shared-fair-use", "grid-charging", "purchase-uplift"] } }
    }
  },
  "families": { "free4": { "automatic": "704475", "reason": "lower-annual-with-paid-refill" } },
  "crossover": { "status": "inapplicable", "reasons": ["no-solar"] }
}
```

A separate run with both systems and a market veto would keep Happy Hour's export facts, report a veto against adjusted imports and exclude it from suggestions. Its equipment eligibility would stay unchanged. A browse filter mismatch alone never establishes ineligibility.

## Field ownership and acceptance cases

The tables map the [one-page controls](../design/household.html) to proposed owners. The last column identifies cases to carry from the [prototype checks](../test/plan-comparison.mjs) and backend studies into P9.

### Private extraction and catalogue build

| Fields and source | Transformation and missing evidence | Acceptance case |
| --- | --- | --- |
| Manifest, endpoint, ID/update/digest, effective instants, geography, retailer, title, aliases, family and circuit | Verify provenance, exclusions and decision-time availability. Declare family membership and circuit type per version. Use a separate keyed supplementary record for a quote. No title-based transfers. Unknown network or membership needs review. | 19 exact archived revisions plus one 5000 quote. Keep three Origin circuits, Happy Hour's two import types and both flat offers distinct. No invented AGL quote ID. |
| Meter, network tariff, equipment, membership, control, effort, fees, benefit conditions | Compile [eligibility predicates](../src/eligibility.ts) and [effort evidence](../src/interpret/preferences.ts) into safe codes before raw wording leaves Node. Distinguish mandatory access, optional benefit and assumption. Unparsed OTHER stays visible. | The 19-record check found structured equipment exclusions for two ZEROHERO and three Flow records. Origin's three OTHER entries do not yield the prototype's household rules. Keep its no-solar access question and distinguish editorial omission from ineligibility. |
| Import type, market adjustment, demand, supply, decimal rate, unit, tax by component | Extract general usage type independently of adjusted prices, export timing and demand. Preserve raw precision and exact zero. Apply any hypothetical uplift once at evaluation. Missing unit requires an explicit supported interpretation. | Single-rate Happy Hour has timed exports. All three Flow records retain adjusted purchases and published exports. AGL quote already includes GST. Future X's missing unit, Standing Offer's equal blocks and Alinta demand remain separate cases. |
| Clock, boundary convention, weekdays, season, absolute dates, windows, zero tiers, allowance, reset, excess, shared counters | Separate each direction. Preserve contract and site clocks and alternative readings. Distinguish missing, conflicting, explicitly uncapped, volume block and fair-use warning. Never promote tiny positive prices. | SolarMax local versus fixed AEST, OVO 24 kWh shared threshold, 4Free 8 kWh/hour **and** 32 total, Dodo noon start and missing controlled-version block. Test one Wh either side, weekends and DST. |
| Export payer, scheme, bands, tiers, origin, incentive and reset | Record evidence and separate support for a direct sale, battery sale and successive tiers. A timed export may have no uplift. Missing price blocks positive dependent flow. Never infer stacking. | Free 4 probe, Dodo panel **and** inverter limits, SolarMax 30 kWh tail, FOUR4FREE 10/6¢ versus 8/5¢, missing daytime hours and reset assumption. Preserve the published 0¢ case separately. |
| Rewards, recurring discounts, notes | Bind benefits to version, condition, base, interaction and frequency. Support declared examples only. Avoid duplicate incentives. Keep sign-up notes out of every calculation. | ZEROHERO 10¢ inclusive then 2¢ after 15 kWh, separate $1 reward once on qualifying days at assumed frequency, event payment omitted. FOUR4FREE 3/2/0/0% on gross supply and usage before credits. |

### Shared household rules

| Current owner and inputs | Proposed rule and missing behaviour | Acceptance case |
| --- | --- | --- |
| Entry, `suggest()`, `settings()`, [profile v1](../src/profile.ts) | Validate home separately from the derived example. Keep leading zeroes and hide absent equipment. Example 10 kW PV, 32 kWh usable, 2 kWh protected up to capacity, 10 kW shared inverter and export ceiling, 6 kW imports, 95% each way. Never fill confirmed capabilities, meter or permissions from these defaults. | Four blank-size paths, split and unsupported postcodes, invalid edit, no reference. Do not import the [example profile](../examples/home.json) with 5 kW limits and explicit vetoes. |
| `selectStrategy()`, five switches, preferences and [screen](../src/opportunities/screen.ts) | Set and forget uses free timers only. Balanced and Maximise earnings add economical refills for home, offering 50% and 100% of spare solar versus 0%. Reset shares on preset change, preserve vetoes, reserve and payment edits. Distinguish grid capability, free access, sales, inclusive reward and low-import credit. | Grid off removes paid and free top-ups, free off preserves household use, sales off preserves direct PV. No VPP keeps both standard ZEROHERO versions. Separate control, sign-up checkbox, connection and rewards. |
| [Guide](../design/guide.js) `household()`, `season()`, city CSV and scenario edits | Generate one common monthly example set using the [specified timing](../design/README.md#suggested-days), generation and winter scaling, heating and evening use. Keep the same daily service and reserve. Missing regional assumptions leave facts visible. | Summer 182 days and winter 183. Solar only exports 52.34 versus 9.70 kWh/day in the guide. A home without either system uses 4 versus 18.8 kWh in Free 4 hours. Check CSV values and clipping. |
| `day()`, `exportsForDay()`, `paymentPercent()` | For each offer account for self-use, connection and shared allowance after house use, free and paid charging, losses, direct PV displaced, attainable stored solar sale, tails, credits and discounts. No grid resale. Return separate flows and cost components. Evaluate known quantities even with a held net. | AGL's midnight peak hour, Origin's 4–5 pm off-peak hour, OVO winter reversal, Flow credits $5.40 and $3.075, Dodo sunny unused window versus unpriced heating. A zero-valued flow needs no missing rate. |
| `cost()`, `estimate()`, `annualHold()` | Weight unrounded monthly results by days. Preserve each missing dependency through aggregation. Only compare complete examples of like scope. Separate general-only days from whole-home annual figures. Unknown applicable adjustments that could change the comparison hold the affected pick. | Controlled load Yes leaves no whole-home comparisons here. AGL quote and Origin without solar keep illustrative days pending access. Label omitted fees, wear and switching costs. No claim of confirmed bills or contract coverage for a future year. |
| `findPlans()`, `showManual()`, editor | Search all local versions independent of discovery. Exact suffix required for ID. Prefill compatible simple rates only. Manual supply, day and optional evening import/export are local, with explicit daytime inheritance for blank evening fields. No inherited special windows, benefits or fees. | Failed search supplies nothing. Variable purchase remains blank. Missing direct credit versus explicit zero. Keep held or out-of-area pin with reason. Savings = comparable reference minus alternative, otherwise absent. |
| `filterReason()`, `selection()`, `suggestVersion()` | Screen exact keys before grouping. Apply intersecting filters, then matching manual choice, then general supply on Unsure. Preserve Free 4's annual then winter fallback within like circuits. Other sample families use declared order. Keep version conflicts inspectable. | A free period plus one other rate still counts as time of use. A star, explicit version or reference never silently follows a new suggestion. Shortlist bypasses curation. All matches respects filters. An excluded option cannot be suggested. |
| [Curation](../design/curation.js), `rowComparator()` | Derive reason codes from actual seasonal actions, constraints and distinct alternatives, with stable catalogue order for caps. Keep hand-written Adelaide rules as cases. Up to two automatic suggestions per retailer and twelve total. Preserve manual additions. Sort separately by retailer, plan or unrounded cost with missing last. | [16 combinations](../design/README.md#why-these-plans-appear-by-default). Default suggestions/annual examples are 9/7, 6/4, 5/5 and 4/4. Set and forget drops Happy Hour without sales and two paid examples without solar. Omission is different from a veto. |
| `verdict()`, `seasonBars()`, `drawCurve()` | Use the same displayed comparable set plus independent priced reference. Hold membership and tie order fixed on sorting. Vary one share across months, recompute at every reachable clipping, tier and economic boundary. Distinguish offered from sold energy. Withhold unsupported intervals and avoid interpolation across gaps or jumps. | 4 kW pair reversal, 4.4 kW payment reversal, 5 kW crossing at 1.60 kWh, 10.29 kWh quote crossing, no crossing, tie and sales disabled. Preserve the narrow annual margin and which assumptions could reverse it. |

## Reuse and migration

**Keep the guide's household question and replace the assumptions that only work for this sample.** The guide can anticipate a repeating day and balances aggregate input and delivery. [Dispatch](../src/dispatch/flows.ts) uses only current intervals, whole metered Wh, a chronological store and terminal valuation. The two have different information and objectives. Running the three existing policies on a full trace cannot reproduce the guide's adaptive monthly decisions. Conversely, a guide estimate cannot verify a schedule or a bill.

| Boundary | Keep, change or isolate |
| --- | --- |
| Facts and screening | Keep [collector verification](../src/ingest/snapshot.ts), schemas, paths, exact rates, [VPP policy](../src/interpret/vpp.ts), eligibility reasons and mandatory vetoes. Split observation, typed resolution, derived rules and their pure household evaluation. Replace page flags, plan-ID warnings and duplicated prose checks with one projection. Preserve the owner-confirmed product fact and revision-specific research holds during migration. |
| Calendar and quantities | Reuse [rate lookup](../src/rates.ts), [clock spans](../src/billing/clock.ts), [money](../src/billing/money.ts), power bounds and storage invariants where semantics agree. Replace `findLast`, fixed 13:00/19:00 samples, two-price quarter splits and hard-coded 15 kWh chart bends with validated intervals and explicit dependencies. A missing or overlapping interval cannot inherit the last rate. |
| Estimation and verification | Supply a small supported schedule for each example. Split on load, price, allowance and clock boundaries. Require feasibility including chronological power, origin and a repeatable end state before widening support. Keep fractional example energy through aggregation with documented tolerances. Check synthetic whole-Wh cases independently against [P3](../src/billing/README.md) and [P7d](../src/billing/blocks.md). Keep conservation, first excess Wh, DST and rounding oracles independent of the optimiser. |
| Research and files | Keep [P7b](../src/comparison/windows.md) independent ceilings separate from earned quantities. Keep [P7e](../src/dispatch/blocks.md), [component rehearsals](../review/components.md) and [matched scenarios](../src/comparison/README.md) for narrower questions. Preserve [v1 reports](../src/report/README.md), ordered references, untrusted import checks and exact replay. A future guide export needs its own versioned inputs, release binding and recomputation. |
| Presentation | The page owns draft strings, interaction, expanded panels, keyboard focus, accessible descriptions, formatting and drawing. It may localise structured actions. Move calculation and choice logic together. Keep screenshots and plan comparison journeys as end-to-end checks. Retire duplicate JS pricing once worker parity and intentional differences are reviewed. |

### Delivery order

1. **P8c** · Establish the strict test/example check, portable CI, worker parity, module boundaries and a baseline for comparison time, bundle size and memory. Keep private audits optional. Freeze the four journeys and both sides of the Free 4 correction before refactoring.
2. **P9, first slice** · Take the four revisions plus a flat control through private extraction, a test-only typed correction, allowlisted catalogue and `compareHome` in Node and worker. Assert uncorrected, corrected and withdrawn outcomes, exact keys, unaffected holds and absence of stale retailer copy. Reconcile the solar-only change explicitly before updating plan comparison expectations. Do not carry the 704475 branch into the new path.
3. **P9, expand** · Add both Flow directions, equipment exclusion, discounts, controlled-load and clock cases, all four homes and the rest of the worked selection. Compare against the plan comparison check and independently check quantities and costs. Exercise 13/71 historical regional cases separately from the 90/624 in-date window records in the later 681-record study. Report visibility, hardware, conditional amounts, permissions and priced coverage separately. Inventory national gaps before extending the rule set.
4. **P10–12** · Add managed private review and correction history, then validated publication, rollback and freshness checks, then replace page logic with the worker response. Defer wholesale simulation, comprehensive eligibility, extra discount classes and new retailer settlement work. Revisit only for a demonstrated household decision.

The main sizing uncertainty is how often a new region needs a new rule or external evidence. The two historical samples measure detected features. National coverage and review throughput remain unknown. Re-estimate expansion after measuring the first P9 slice and the national inventory.
