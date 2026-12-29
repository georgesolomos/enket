# Adelaide pilot and historical regional files

For current work start at the [national worker](../national/README.md). These examples explain earlier behaviour and protect compatibility. A supported Adelaide price says nothing about national coverage.

| Which result are you tracing? | Start here | What can change it? |
| --- | --- | --- |
| Direct comparison for 5000 | [Build](#private-build) → [compareHome](compare.ts) → [read the result](#explaining-the-comparison) | Frozen membership, a scoped correction or a separate [AGL quote](#agl-battery-rewards) |
| A particular date or circuit | [Revision ledger](../../audit/sapn/revisions.md#revision-ledger) → [daily windows](#daily-24-kwh-windows) → [dated examples](dated.ts) | Clock, eligibility, separate load and review scope |
| Historical `regional-5` response | [Static sample](#static-regional-sample) → [file checks](regions.ts) → [Adelaide evidence](#adelaide-evidence) | Reviewed membership, effective dates and withdrawals |

[Find a pin](#exact-current-plan-and-savings) · [Filter versions](#import-and-circuit-filters) · [Read picks](#picks-and-display-order) · [Compare prices](#worked-recurring-comparisons) · [Trace a CovaU timer](#trace-the-covau-timer) · [Price spare solar](#dated-sale-options)

## Compatibility

Use [`home-39` with `adelaide-39`](terms.ts) for result version 39. Version 38 lacks recurring labels and seasonal highlights for every active key. The [prototype](../../design/README.md) and [private v1 report](../report/README.md) are separate. The [portable selection](../../test/fixtures/archived.ts) keeps recurring, dated and managed subscription inputs distinct.

### What changes when the Free 4 credit is corrected?

Run this from the root. In the uncorrected pilot the stale credit leaves solar-only costs unresolved. The test correction applies the same 1¢ to all four versions. General supply `OVO704473MRE26@EME` then beats `OVO704475MRE26@EME` by $281.2106 a year, all in purchases. The [independent calculation](../../test/integration/home/free4.test.ts) checks both. The [prototype experiment](../../audit/p8b.md#reproduce-the-experiment) starts from a different assumption.

```sh
mise exec -- node --input-type=module <<'JS'
import { compareHome } from './src/engine.ts'
import { at } from './test/fixtures/home.ts'
import { pilot, createCorrection } from './test/fixtures/pilot.ts'

for (const source of [pilot(), pilot([createCorrection()])]) {
  const result = compareHome(source, { at, home: { postcode: '5000', solar: true, battery: false } })
  console.log(result.free4.period, result.free4.keys.map(key => result.versions[key].facts.planId))
  for (const row of Object.values(result.versions)) console.log(row.facts.planId, row.annualAUD)
}
JS
```

Run the [portable household tests](../../test/integration/home) with `mise exec -- node --test test/integration/ingest/catalogue.test.ts "src/home/*.test.ts" "test/integration/home/*.test.ts"`.

## Private build

[observe](../ingest/credits.ts) verifies the detail digest and [six listing identity fields](../ingest/source.ts). For every selected revision, `reconcile` requires the same offer type, complete geography and effective instants in both sources. Compare the supplied fields exactly before applying defaults or testing distributor and postcode coverage. Missing required evidence, a one-sided end, disagreement or an invalid interval stops the build. When both omit the end, `effectiveTo: null` means no listed end. A valid interval stays available for replay. [compareHome](compare.ts) includes the start and excludes the end at the household decision instant. See the [Free 4 expiry case](../../audit/sapn/revisions.md#listing-agreement).

Retain each credit slot and path even when a price is missing. Resolve one unique flat RETAILER/OTHER kWh slot against exact endpoint, ID, update, network and postcode targets. A correction owns both credit price and applicability. It cannot extend offer availability. Government credits stay separate. The test passes an active set on each build. Rebuilding with an empty set restores the latest observations. For persisted decisions, follow the [managed history](../../review/README.md#managed-decisions) and [bounded regional release](#adelaide-evidence).

[buildCatalogue](../ingest/catalogue.ts) takes explicit pilot selections and produces a [strict projection](catalogue.ts). The version key binds scope and source bytes. A change to effective content changes the catalogue ID even when the source key stays the same. The caller supplies a trusted build. Schema checks at both ends reject unexpected fields and incompatible rules. The browser receives no bytes from the private archive, evidence paths or register. Never accept a household-supplied catalogue as authority.

## Shared rules

[compareHome](compare.ts) checks the decision instant, postcode, two ownership answers and optional example settings. Positive sizes up to 100 in steps of 0.01 kW or kWh are supported here. Grid charging defaults to a conditional example. A veto stops free and paid refills. Unknown permissions, retailer access, fees and meter checks remain explicit. [Import and circuit filters](#import-and-circuit-filters) narrow Free 4 suggestions while keeping every in-date version inspectable. Compare annual amounts first and fall back to winter general use within the same circuit type. Return all exact ties. Review means no supported choice.

[Monthly days](day.ts) use the [Adelaide assumptions](../../design/README.md#suggested-days), local all-week hours, 6 kW import limit, 10 kW inverter and export limit, and a protected 2 kWh up to capacity. The optional `home.inverterKW` is the nameplate rating, defaulting to 10. The pilot operates at up to 10 kW even with a larger unit. The response reports this separately as `inverterOperatingKW`. A smaller inverter limits generation, grid charging, evening and overnight discharge and simultaneous sales on every plan.

For Free 4 the 24 kWh shared threshold is an explicit example. Its source zero tier has no volume. Free 4 uses 11 am–3 pm, with possible refills at 10–11 am, 3–4 pm and 4–6 am. Preserve the household load and replace only dearer later purchases after losses. No stored sales on flat credits, so Balanced and Maximise earnings coincide. This is a repeating energy balance with advance knowledge of the day. It cannot verify chronological dispatch.

Seasonal flows are daily AC kWh means. Costs are AUD per day or per 365-day example. The illustrative 10% `archivedPurchaseUpliftPercent` uplift applies only to archived purchases and supply. The AGL quote already includes GST. Export credits receive no uplift. Integer ratios preserve energy, efficiency and price precision through aggregation and ranking. Return decimal strings to 12 places at most. Zero direct sales need no credit. An unavailable input holds dependent amounts. Separate controlled-load circuits stay unpriced. Future X assumes the missing purchase unit is kWh and uses its undated 3¢ credit conditionally. The example withholds its annual amount because the listed end falls inside the next 365 days.

## Explaining the comparison

A client can explain the [four journeys](../../test/plan-comparison.md#p9-household-api-mapping) from one local result. Use exact keys throughout. Never match by plan title.

| Household question | Result to read |
| --- | --- |
| What can I inspect? | Start with `coverage`, then `comparison.displayKeys` and `explanations.tracks`. Only homes with solar get a sell track. Read `assumptions.strategy` for the battery controls. |
| Which version is this? | `explanations.byKey[key]` gives the reviewed plan, retailer and name for each active recurring version, even the quote or a filtered pin. Use `quote` for its exact key and `versions[key]` for archive identities and terms. Check `reference` for an unavailable pin and branch separately for dated or unsupported products. |
| Why this plan? | Read `filters.byKey` for each mismatch, `filters.groups` for version selection and `recommendations.candidates` for action, omission and retention. No action confers permission. |
| What helps in this season? | The `summer` and `winter` fields of each explanation name a positive daily quantity on the corresponding seasonal row. For example, read the quote’s `storedSolarKWh` in summer and SolarMax’s `freeChargeKWh` in winter. Null means no highlight. Show the actual net status and caveats independently. A possible credit can coexist with unpriced imports. |
| Which option leads? | Use `comparison.picks` and `barKeys`, even when display order changes. Show savings only from an indicative `reference.savingsAUD`. Use `crossovers` for the actual pair, seasonal lead and limits. Never derive a tariff, saving or intersection from rounded display values. |

The highlights illustrate use. They do not decompose the price difference. The client still needs wording, formatting and interactions. These results do not yet supply full timeline bands, manual rates or arbitrary scenario edits.

In [evaluateHome](household.ts), check `status: 'unsupported'` and branch on `exampleKind` before reading seasonal flows. [Charging](#daily-24-kwh-windows) uses named days, [surplus](#covau-evmax) and [tiered sales](#flow-sale-comparisons) use January and June, [linked sales](#keeping-or-selling-morning-solar) use June alone. Only [seasonal timers](#engie-seasonal-timers) use an array. Read the quote from `result.quote`.

## Exact current plan and savings

Pass `lookup: { planId: 'GLO1127666MRE2@EME', endpoint: 'globird' }` to find active keys in `versions`, including excluded and controlled versions. Match the full ID and any supplied endpoint exactly. `lookup` is null until requested and empty on a miss. Searching leaves the pin unchanged.

Pass `facts.key` as `current` on each edit. Use `quote.facts.key` for [Battery Rewards](#agl-battery-rewards). Omitting `current` clears `reference` to null. Changed source bytes need a new choice. A correction on the same key changes the catalogue ID and reprices both sides. See [identity checks](../../test/integration/home/reference.test.ts).

For an indicative pin, `reference.savingsAUD[alternativeKey]` subtracts the other exact annual cost from the current one before rounding. Positive saves money. `'0'` is a tie. All other complete examples count, even siblings outside the filters. Missing keys have no comparison. Inspect `annualAUD.reasons`.

For `status: 'held'`, show `reference.reasons` and omit savings. In addition to the plan's annual holds, a pin can be outside the pilot (`unsupported-postcode`), absent from the release (`missing-revision`) or out of date (`outside-effective-dates`). Unsure assumes no separate usage. Answering Yes to controlled load holds the whole-home comparison even with a general-use pin. The individual examples remain available for inspection.

With 10 kW solar and 32 kWh usable, pin standard ZEROHERO without controlled load. On Balanced, SolarMax saves an indicative **$281.29/year** and Battery Rewards **$33.07**. On Maximise earnings the summer sale rises from 8.25 to 16.5 kWh. Battery Rewards now saves **$296.27** against **$294.38** for SolarMax. Confirm the address quote, clock, export rights and reward access before relying on a $1.89 margin. With Happy Hour current, a possible $5.40 summer credit still leaves adjusted imports and the offer end unresolved. See the [four journeys and remaining gaps](../../test/plan-comparison.md#p9-household-api-mapping).

### Four first visits at 883fd6d

**Which Free 4 version should I inspect first?** The [mixed catalogue](../../test/integration/home/first-visit.test.ts) uses the test-only credit correction. The annual pick compares general-use Free 4 versions only. The examples assume 10 kW of solar and 32 kWh of usable battery capacity where owned. Both battery homes start on Balanced. [Changing strategy](../../test/plan-comparison.md#why-the-winter-choice-changes) can reverse the winter choice. The [quote](#agl-battery-rewards) has separate equipment and access checks.

| Postcode 5000 | Free 4 pick | Free 4 annual estimate | AGL quote annual result | OVO standing Saturday refill |
| --- | --- | ---: | --- | ---: |
| Both systems | 704475 | $751.83 | $422.81 indicative | 9.3964 kWh |
| Battery only | 704475 | $1,008.20 | Check access without solar | 3.9 kWh |
| Solar only | 704473 | $2,478.41 | Requires a battery | 0 kWh |
| Neither | 704473 | $2,591.40 | Both holds | 0 kWh |

The [standing offer](#reviewed-daily-allowances) OVO1110158SRE3@EME supports a conditional split on 12 June 2027 even with the excess price missing. A zero refill can mean no battery or a grid veto. [FREELUNCH](#freelunch-hours) withholds the split for all four homes because its hours conflict. [Radian](#radian-weekends) has no Monday window. No result establishes permission or a bill.

For the [step 4 comparison](../../ROADMAP.md#p9-household-engine-refactor), use the [portable selections](../../test/fixtures/archived.ts) at `883fd6d` in recurring, dated and subscription order. Build with `[createCorrection()]`, the separate `aglRewards()` quote and the [fixed instant](../../test/fixtures/home.ts) `2026-12-26T05:17:00Z`. Pass only that instant, postcode and ownership answers. The four complete `compareHome` results in table order, including all 48 keys per visit, had SHA-256 `5f60436be956a7af2590832b12a9ec39a42d0d9a2b94692809b6beedddf78eec` over UTF-8 `JSON.stringify(results)` before and after. This records equality for that selection. Use the independent household tests for correctness.

## Import and circuit filters

[Filter](filters.ts) verified general imports by `usage` (`time-of-use` by default, `single-rate` or `any`) and `circuit` (`unsure` by default, `yes` for separate controlled load or `no`). Timed free hours count even with one paid rate. Hot water on a separate circuit adds no battery access.

With both systems, single rate returns Future X Anytime, AGL Standing and Happy Hour FP11199047MRE2@EME despite its timed exports and unpriced imports. Adding controlled load Yes leaves no recurring matches. Coverage remains.

Read the selections on `filters`. Each recurring version and quote reports `usage`, `controlledLoad`, `freeHours`, `eveningBoost`, `vppParticipation` and mismatch `reasons` under `filters.byKey[key]`. An empty list means a match. Dated examples and subscriptions stay outside these filters.

| Reason | What to explain |
| --- | --- |
| `not-shortlisted` | Shortlist is on and this exact key has no star. The current plan stays pinned. |
| `usage` | The general import type differs. Check `usage` even if the purchase rate is missing. |
| `circuit` | The circuit differs. Only the AGL quote reports `controlledLoad: null`. It describes general use and matches No or Unsure. Check separate terms for Yes. |
| `no-free-hours` | The general import schedule has no free window. |
| `uncertain-free-hours` | Check the hours with the retailer. The evidence cannot establish a free window or rule one out. |
| `vpp-assumed-required` | A VPP mention remains unresolved or indicates compulsory membership. Check whether the household can take the plan without joining. |
| `no-evening-boost` | The evening credit is equal to or below the daytime credit. |
| `uncertain-evening-boost` | Check the prices, credit dates and selected incentive. At least one rate is unresolved. |
| `equipment-excluded` | Read the exact row's `exclusions` for missing equipment. |
| `no-solar-or-battery-action` | As in the [prototype](../../design/README.md#why-these-plans-appear-by-default), omit Origin Battery Earner when the home has neither system. Access remains unconfirmed. |

Use `filters.alternativeKeys` for matching versions in catalogue order, with the quote last when it matches. Keep the [current plan](#exact-current-plan-and-savings) separate even if it falls outside the filters. The savings map still covers every comparable alternative. A filter change alone never reprices a plan. The Free 4 suggestion compares all matching Free 4 versions including current. It can favour staying put. [Worked checks](../../test/integration/home/filters.test.ts) cover search, an empty intersection and restoring a pin through a strategy change.

### Listed free hours

`freeHoursOnly` matches `listed`. [Flow 4Free](../../test/integration/home/flow.test.ts) can match with a missing hourly cap and a held refill. A complete positive import schedule gives `absent` even on adjusted Happy Hour. Missing hours give `uncertain`. Check clock, cap, excess and charging permission separately.

### Evening boost

`eveningBoostOnly` requires `higher` at 19:00 than 13:00 on the Adelaide decision date. Compare first tiers, including the selected ZEROHERO incentive but excluding its reward. Equal or lower gives `not-higher`. An expired or missing first price gives `uncertain`. SolarMax can match at 15¢ versus 5¢ while the [sale](sales.ts) still depends on tier order, losses and permission. Declining sales leaves the comparison intact.

### No VPP

`noVppOnly` excludes `assumed-required` under the [VPP label rule](../../DECISIONS.md#uncertain-offers-and-control). Keep `optional` for [standard ZEROHERO](#standard-zerohero), `separate` for the [quote](#agl-battery-rewards) and `not-indicated` when there is no evidence. Confirm control separately. [ENGIE subscriptions](#engie-battery-set--forget-extra) stay outside recurring matches.

All three filters default off. Removing either system clears evening boost and No VPP. The [filter cases](../../test/integration/home/filters.test.ts) and [first visits](../../test/integration/home/first-visit.test.ts) show how to restore filtered stars without changing the pin or the savings map.

### Which version to inspect first

Read `filters.groups` in catalogue order. Only groups with matches appear. [Reviewed membership](../ingest/catalogue.ts) groups Happy Hour’s two import variants. [EV versions](pilot-access.ts) have distinct groups, even under identical titles. The quote stands alone.

- `versionKeys` includes all active siblings. `matchingKeys` includes matches only. Never transfer terms.
- `inspectKey` prefers a matching kept key, then automatic selection. With `unsure` prefer general supply even with held prices. Show a leading pin once and keep siblings inspectable.
- `automatic.key` and `automatic.basis` preserve the default. `catalogue` takes the first matching circuit. Only Free 4 compares unrounded `annual` then `winter` costs. Open the first tie and show all `free4.keys`. On `review` open the first matching circuit without a cost suggestion.

### Keeping a version and shortlisting

**Can I keep 704475 while testing Set and forget?** Pass its exact key in `keptKeys`. With a battery alone, [the kept version](../../test/integration/home/filters.test.ts) stays open even when 704473 becomes cheaper. If 704473 is also current, the reference and the automatic result now agree. The kept alternative still costs $18.08 more per year. Remove its key from `keptKeys` to return to automatic selection.

- Pass at most one active kept key per plan. Conflicting choices fail even if filters hide one. Read `keptKey` beside `inspectKey` on a matching group. Changing the circuit to Yes hides a kept general version from matches. Returning to No restores it if the request retains that key.
- Pass independent `starredKeys` and set `shortlistOnly: true` to narrow matches to those revisions. Empty lists and `false` are the defaults. With both systems, [star the AGL quote and SolarMax](../../test/integration/home/first-visit.test.ts) and pin ZEROHERO. Only the two starred alternatives appear. The unstarred pin still supports savings.
- Read `filters.groupedAlternativeKeys` for one key per matching plan after removing the exact pin. If the selected version is current, no sibling automatically takes its place. `filters.alternativeKeys` still includes every matching alternative.
- `filters.retained` lists each kept or starred key once, including choices without a matching group. Check `matching`, `outside-filters` with reasons in `byKey`, or `unavailable` when the key is absent from active recurring results. A [changed capture](../../test/integration/home/reference.test.ts) needs a new choice.

The caller holds both lists locally and sends their current state on each comparison. In the [design reference](../../design/household.html) from `e4d50ff`, starring a non-current variant also keeps it. To reproduce that click, include the key in both lists. When removing a star, release only a choice made by that star. Choosing automatic can leave a star in place. The engine receives no click history.

## Suggested actions

**Should I still look at Battery Rewards if I stop paid charging?** With a battery alone, Balanced uses 11.2 kWh of paid daytime charging on the winter example. Origin buys about 6.65 kWh overnight. Both need an access check. Set and forget uses neither refill. Six time-of-use matches remain, with four automatic suggestions. With solar too, the peak periods still offer different ways to time demand. [All 16 combinations](../../test/integration/home/recommendations.test.ts) reproduce the [action review](../../design/README.md#p8a3c-household-action-review).

Read `recommendations.candidates` for each inspected alternative in catalogue order. Each has a reviewed retailer and name, an exact key, a conditional action or an omission, and whether that key was kept or starred. Pair the [action](actions.ts) with the version’s seasonal quantities, checks and holds.

- A sale needs positive stored exports in at least one season. A ZEROHERO reward takes precedence only when the example earns one. A free window can help the house without charging the battery. Unknown flows have separate reasons. Suggestions to check terms or consider shifting demand promise no measured benefit.
- Happy Hour needs a sale. Flow 4Free needs a free import or sale. Without direct exports, Future X illustrates anytime use when both flat alternatives match. Annual holds alone never remove a useful action.
- `suggestedKeys` includes up to two useful actions per retailer and twelve overall. A capped plan retains its action and gets a limit reason. `visibleKeys` in the default suggested view also includes matching inspected choices and stars beyond these limits. Set `allMatches: true` to restore every candidate. Shortlist takes precedence and shows all matching starred groups. The exact pin stays separate.

## Picks and display order

- `comparison.comparableKeys` follows selection order, with an indicative reference first. Only visible alternatives with whole-home annual estimates join it. A winter-only result can guide version inspection but cannot win a seasonal comparison. With controlled load Yes the pilot has no whole-home picks.
- `picks` is null below two comparable rows. Otherwise read `annual`, `summer` and `winter` for all tied keys in selection order. `annualGapAUD` gives the margin over second place, zero on an exact tie. `seasonalAdvantageAUD` compares the best year with using the two seasonal lows, before switching costs or access checks. Both use unrounded totals.
- `sort` defaults to `retailer`. Choose `name`, `annual`, `summer` or `winter` to change only display order. [Ordering](ordering.ts) uses the requested period even on partial rows, missing amounts last and retailer then name for ties. `displayKeys` starts with the exact reference, including a held or unavailable pin. Unmatched kept plans in `outsideKeys` come last for inspection. `barKeys` follows display order for comparable rows only.

## Export break-even

**How much solar would I need to shift into the evening?** [Select SolarMax and Battery Rewards](../../test/integration/home/crossover.test.ts) with 10 kW of panels and 32 kWh usable storage. Before evening sales SolarMax leads by about $1.588 per summer day. Each stored kWh sold earns 26¢ versus 15¢, and Battery Rewards gives up 1¢ versus 5¢ on the input. Its relative gain is 11¢ plus 4¢ divided by 0.95² per kWh delivered. That changes the lead around **10.29 kWh offered**. Balanced offers 8.25 kWh and Maximise earnings offers 16.5. SolarMax leads across the winter range. Neither plan has confirmed export permission.

Pass two distinct exact keys in `exportPair` or let `crossovers.pair` take the first two `optionKeys` in comparison order. Only comparable annual rows with a known daytime price qualify. A requested pair stays explicit if a filter or a missing price removes a member. Check the key’s filter reasons, recommendation, annual holds and direct rate. A price hold on current need not exclude two other priced alternatives.

- Read `summer` and `winter` separately. A held result gives a reason, including declined sales, Set and forget, missing equipment, insufficient spare solar or different monthly limits. With a 5 kW inverter, fixed AEST can leave SolarMax 12 kWh of summer sale room versus 11 on the quote. A shared axis would misstate at least one active example.
- An indicative result gives `points` from zero to the priced limit and `active` at the chosen strategy. Each shows daily mean `offeredKWh`, the exact `leaderKey` (null for a tie), and `first` and `second` in pair order with `netAUD` and `soldKWh`. Flat plans keep direct exports. Never extend a line past the last point. A non-null `truncated` identifies the key and missing price beyond it.
- [The calculation](crossover.ts) uses the same fraction of each month’s physical surplus after household demand, reserve and equipment limits. Purchases, discounts and rewards stay fixed. The 10 kW inverter ceiling cannot exceed the pilot export limit, so all unused solar displaces direct exports when stored. Revisit this if those limits diverge. Reprice every reachable monthly tier using [the existing sale rule](sales.ts). Between adjacent boundaries costs are linear. `crossingsKWh` reports only changes of lead, including at a tier. An empty list can mean one leader or equal costs. Inspect the point leaders to tell which.

## Worked recurring comparisons

| Decision | Exception to check | Evidence | Independent check |
| --- | --- | --- | --- |
| [Pay for a refill](#origin-battery-earner) | Only purchases displaced after losses count | [Origin](../ingest/origin.ts) and [quote](#agl-battery-rewards) | [Peak hours](../../test/integration/home/origin.test.ts) |
| [Sell stored solar](#flow-power) | Adjusted purchases prevent a net bill | [Flow](../ingest/adjusted.ts) | [Credits](../../test/integration/home/flow.test.ts) |
| [Accept a reward](#standard-zerohero) or [pay on time](#four4free) | Participation and payment conditions differ | [GloBird](../../audit/sapn/README.md#zerohero) | [Payment reversal](../../test/integration/home/four4free.test.ts) |
| [Move a timer](#solarmax) | AEST moves the heating overlap | [SolarMax](../../audit/sapn/README.md#solarmax) | [Clock reversal](../../test/integration/home/solarmax.test.ts) |
| [Start heating at 11](#dodo-solar-sharer) | Noon protection leaves an earlier paid hour | [Dodo](../../audit/sapn/solar-sharer.md#worked-dodo-solar-sharer-revisions) | [Circuit split](../../test/integration/home/dodo.test.ts) |
| [Stay on flat rates](#agl-standing-offer) | Equal blocks remove the need for prior usage | [AGL](../ingest/agl-standing.ts) | [Future X comparison](../../test/integration/home/agl-standing.test.ts) |

### Flow Power

[Standing FP11199353SRE1@EME](../../audit/sapn/daily.md#flow-power-standing-offer) explicitly includes charging in the daily 24 kWh. A changed review removes that statement and holds the split. The [market fixtures](../../test/fixtures/offers/flow.ts) below leave adjusted purchases unresolved.

| Daily example at 10 kW solar, 32 kWh usable | 4Free | Happy Hour, time of use or single rate |
| --- | ---: | ---: |
| Summer, Set and forget, no stored sales | $0 | $0 |
| Summer, Balanced, 8.25 kWh sold | $1.65 | $2.8875 |
| Summer, Maximise earnings, 16.5 kWh sold | $3.075 | $5.40 |
| Winter, free house use and battery input | 0.80 and 3.06 kWh | Neither |
| Seasonal net and annual cost | Held | Held |

- **Access.** No reviewed EV requirement on these three rows. [Separate probes](../../audit/sapn/revisions.md#flow-access-review) add `ev` and `requires-ev`. Happy Hour EV also needs an `existing-customer` and flags `closed-to-new-customers`. Missing equipment keeps exclusion reasons without flows.
- **Sales.** [Assume](../ingest/adjusted.ts) volume order in the overlapping 17:30–21:30 bands. After 15 kWh daily, 4Free drops from 20¢ to 5¢ and Happy Hour from 35¢ to 10¢. The overnight band pays zero. Hold dependent credits without an order or a needed tail. Supply remains visible. Adjusted import estimates cannot justify a paid refill.
- **Capacity.** [After reserve and home use](adjusted.ts), (32 − 2) × 0.95 − 12 = 16.5 kWh remains. The 18–21 sale shares two inverter hours with the house. Deduct diverted solar from direct exports. Never sell a grid refill. Balanced offers half. Set and forget or `storedSales: 'decline'` leaves physical room only.
- **Free imports.** Count house use first against both 4Free limits at 11–15. Apply 8 kWh each hour without carry and 32 kWh daily. [Tests](adjusted.test.ts) vary each cap beyond the normal 6 kW connection. Missing evidence holds a used window. `none` records verified absence.

#### Flow sale comparisons

**Do earlier exports change the value of keeping another kWh?** Yes. With 14.5 kWh already exported in the 5:30–9:30 pm window, only the next 0.5 kWh earns the premium. Compare selling one spare solar kWh for zero at 4 pm with exporting 0.9025 kWh after storage at 8:30 pm. Assume eligibility and room above reserve for this example only.

| Earlier qualifying exports | Happy Hour including EV | Happy Hour Plus | 4Free including EV |
| --- | ---: | ---: | ---: |
| None | 31.5875¢ | 36.1¢ | 18.05¢ |
| 14.5 kWh | 21.525¢ | 24.025¢ | 12.0125¢ |
| 15 kWh or more | 9.025¢ | 9.025¢ | 4.5125¢ |

Read `datedExamples.january.cases` and `.june.cases` for the [eight exact references](../../audit/sapn/sales.md#flow-sale-reviews). Each `remainingWh` describes one possible daily balance across all qualifying exports. Never add the cases. A storage veto preserves only the independent direct sale. A missing second price holds a sale crossing the tier. Neither free charging nor a bill follows.

All eight are `comparisonOnly`. Keep the [P7 screen](flow-sale.ts) (five Type 0 and three market exposure exclusions) separate from household eligibility. Happy Hour and EV are closed. Plus assumes enrolment by 31 December 2026. The 4Free limits fund no sale. Check two-way tariffs, direct debit, EV access and export rights. [Full review](../ingest/flow-sale.ts) and [tests](../../test/integration/home/flow-sale.test.ts) cover tier order, veto and expiry.

### Standard ZEROHERO

[Both circuits](../ingest/zerohero.ts) require solar, a battery and a smart meter. Missing equipment excludes flows and prices. The [sign-up checkbox](../../audit/sapn/README.md#zerohero) still allows self-scheduling. VPP connection needs separate inverter details. `vpp` and `retailerControl` default to `ask`. Even `allow` grants no permission. Exclude event payments. Set these assumptions under `zerohero`.

| Setting | Default and effect |
| --- | --- |
| `assumeDailyTier` | `true` tests the listed 50 kWh daily block at noon–3 pm, shared with house use. The conflicting 28-day rule and possible pauses still need checking. Set to `false` to hold days that use the block. A missing limit also holds those days. |
| `eveningIncentive` | `true` tests 10¢ total for the first 15 kWh at 6–9 pm, then the 2¢ base. Set to `false` for the base alone. Declining stored sales leaves direct solar at the published daytime 0¢. |
| `rewardPercent` | `85` tests the separate $1 reward on 85% of days with no modelled 6–9 pm imports. Use an integer from 0 (off) to 100. Count it once, including when an annual equivalent appears under discounts. Leave equality at 0.03 kWh/hour unresolved. |

The [monthly example](day.ts) buys the 11 am heating shortfall at 45¢ before uplift. Free charging shares the remaining three hours with the home. Balanced and Maximise earnings can buy at 45¢ at 4–6 am to displace 52¢ peak purchases after losses. Grid refills are for home use only. The controlled-load version gives general-use days and holds the annual total.

**What changes the result?** At 10 kW and 32 kWh, Balanced offers 8.25 kWh of stored solar on a summer day. Indicative daily cost is $2.035 supply − $0.825 export credit − $0.85 reward = **$0.36**. With only the base credit it becomes $1.02. With the incentive but no reward it becomes $1.21. Maximise earnings sells 16.5 kWh for $1.53 with the incentive. [Independent tests](../../test/integration/home/zerohero.test.ts) also check the 4.4 kW Balanced reference at about $648/year for the [payment example](../../design/README.md#payment-discounts). No annual ranking or permission follows from these examples.

### FOUR4FREE

**Does paying on time change the choice?** In the [portable comparison](../../test/integration/home/four4free.test.ts), a 4.4 kW solar home with 32 kWh usable and Balanced pays an indicative **$648.34/year on standard ZEROHERO**. Both plans use the same equipment, usage and weather. These examples use the general versions.

| Pay on time | Direct debit | Assumed discount | FOUR4FREE per year | Lower annual example |
| --- | --- | ---: | ---: | --- |
| Yes | Yes | 3% | $639.49 | FOUR4FREE by $8.84 |
| Yes | No | 2% | $646.72 | FOUR4FREE by $1.62 |
| No | Yes | 0% | $661.17 | ZEROHERO by $12.84 |
| No | No | 0% | $661.17 | ZEROHERO by $12.84 |

**How to reproduce it.** Pass `home: { postcode: '5000', solar: true, battery: true, solarKW: 4.4 }` with the fixture instant to [compareHome](compare.ts). The optional `payment.payOnTime` and `payment.directDebit` booleans both default to true. The [test](../../test/integration/home/four4free.test.ts) constructs the two-plan catalogue and runs all four cases. Neither switch authorises a payment or establishes eligibility.

The winter refill covers remaining household needs. Summer supplies 615.282715 kWh of evening sales over 182 days after home use, losses and the half-share on Balanced. The annual example is 365 × $1.98 × (1 − discount fraction) − $61.5282715. **Compare before rounding.** With the extra 1% the difference is $8.8448772, which the prototype displays as $9. The extra 1% requires both conditions. Confirm that the discounts add on the same charges. Where energy purchases occur, discount supply and all usage including paid refills before subtracting credits. Keep gross amounts and the deduction separate. Missing or conflicting evidence holds a requested discount and the net, leaving independent amounts visible. A one-off credit is an excluded note confined to its revision. Neither selected revision has one.

**What the hours mean.** [Both versions](../../test/fixtures/offers/four4free.ts) share the first 30 kWh of general use daily at 11 am–3 pm between the house and battery. The listed 20¢ excess before uplift is beyond the example connection's four-hour maximum of 24 kWh. With a battery alone, winter heating leaves 5.2 kWh for charging. Balanced can buy another 3.6643 kWh at 4–6 am to cover the evening peak after losses. Check smart metering, access and charging rights. The controlled version retains general-use days and holds the annual amount.

**What the exports assume.** From 4–11 pm the listed prices are 10¢ then 6¢ on the general version, or 8¢ then 5¢ with controlled load. The [private projection](../ingest/four4free.ts) retains the yearly period and the 11 pm–midnight zero band. A daily reset after the first 30 kWh needs matching wording and an explicit tier interpretation. Extending zero to daytime separately needs the all-other-hours clause. Verify both assumptions and stored-solar rights. The 6–9 pm example cannot reach the tail, so the tests also price 29,999, 30,000 and 30,001 Wh directly against each projected schedule.

### SolarMax

**Which timer should I set?** The [selected Adelaide revision](../../test/fixtures/offers/solarmax.ts) lists fixed AEST. The [plan terms](../../audit/sapn/README.md#solarmax) describe a local default with exceptions. Confirm which takes precedence. Pass `solarMaxClock: 'LOCAL'` (the prototype default) or `'AEST'` to [compareHome](compare.ts). Each run keeps one SolarMax row with the same key, unresolved clock precedence and the assumed timer in Adelaide time. Other plans keep their own hours.

| Assumption | Free imports, Adelaide | Evening sales, Adelaide |
| --- | --- | --- |
| Local all year | 11 am–2 pm | 6–9 pm |
| Fixed AEST in daylight time | 11:30 am–2:30 pm | 6:30–9:30 pm |
| Fixed AEST in standard time | 10:30 am–1:30 pm | 5:30–8:30 pm |

**The clock can change the choice.** With 6 kW of solar, a 32 kWh usable battery and Balanced, the indicative SolarMax cost is **$485.09/year on local time** or **$572.06/year on fixed AEST**. General ZEROHERO is **$549.62/year** under either assumption, including its conditional incentive and reward. Fixed AEST moves the last half hour of winter heating into peak rates. The additional free half hour at 10:30 am already has solar. The example avoids a simultaneous surplus and grid refill. Daily winter purchases rise from about 70¢ to $1.18. In the [battery-only case](../../test/integration/home/solarmax.test.ts) the early half hour is available, so charging increases from 3.9 to 6.25 kWh. Higher heating costs still outweigh the saving on overnight refills.

**Two ways to check the clock.** Keep the same December readings to reproduce the [import](../../review/timed.md) and [direct export](../../review/exports.md) exercises. Local versus fixed AEST gives $1.0041 versus $1.3238 before purchase uplift and 35¢ versus 25¢ of direct credits. The [household example](solarmax.ts) instead moves the battery timers. It splits demand and charging at half hours, keeps heating at 11 am–3 pm, serves 4–8 pm before midnight–4 am and considers cheap top-ups at 4–6 am. Summer uses the daylight offset of 15 January 2027 and winter the standard offset of 15 July 2027. The repeated days approximate the transition months. They cannot verify a chronological bill.

**What a sale gives up.** At the default 10 kW and 32 kWh, Balanced sells 8.25 kWh on a summer evening for $1.2375. It diverts 8.25 ÷ 0.95² kWh of daytime solar worth about 46¢. The remaining direct credit is about $1.49. Together they cover $1.71996 supply and leave a **$1.01 credit**. `displacedCreditAUD` explains the difference and has already been removed from `daytimeCreditAUD`. [Shift only when the price covers losses](sales.ts). Never sell grid energy. The shared inverter limits larger sales to 26 kWh local or 27 in daylight time and 25 in standard time with fixed AEST.

**Conditions to check.** The [private projection](../ingest/solarmax.ts) verifies the all-week schedule and absolute feed-in dates. Assume contract-midnight resets and the first 50 kWh shared between the home and charging at zero, then 31.97¢ before uplift. Assume successive evening tiers of 15¢ for 30 kWh then 5¢, with 5¢ outside. The example connection and inverter cannot reach either tail. The portable tests cross each limit by one Wh. Without a tier interpretation, hold dependent sales and retain the independent direct rate. Check smart metering, general supply without controlled load, overnight access, tax basis, solar agreement, stored-solar rights and benefit interactions. No scenario grants permission.

### Dodo Solar Sharer

**When can I start heating?** Both [Adelaide standing offers](../../test/fixtures/offers/dodo.ts) start the zero rate at noon local time. A battery-only home using 4.7 kW for heating from 11 am to 3 pm has 1.3 kW left on its 6 kW connection. The [winter comparison](../../test/integration/home/dodo.test.ts) keeps the 11 am purchase in `beforeNoonHouseKWh` even if the noon terms are incomplete.

| Winter day, Balanced | House purchases at 11 am | Free house use | Free battery input |
| --- | ---: | ---: | ---: |
| Free 4, 11 am–3 pm | 0 kWh paid | 18.8 kWh | 5.2 kWh |
| Solar Sharer, noon–3 pm | 4.7 kWh paid | 14.1 kWh | 3.9 kWh |
| Solar Sharer with controlled load, general use only | 4.7 kWh paid | 14.1 kWh | 3.9 kWh |

Both versions cover the first 24 kWh per day shared by the house and battery. The version without controlled load also lists the excess price of 17.8756¢/kWh before uplift. The example connection can draw at most 18 kWh in three hours. Separate tests cross the listed threshold by one Wh. Balanced can buy another 12 ÷ 0.95² − 3.9 = **9.3964 kWh** at 10 am–noon and 3–4 pm at the same shoulder price. This brings the indicative winter day to **$4.57** including supply. Set and forget skips paid charging. A grid charging veto stops both refills and leaves household imports in place.

**Does the missing volume change the choice?** The [two verified revisions](../../audit/sapn/solar-sharer.md#worked-dodo-solar-sharer-revisions) give the same general-use examples. With 10 kW solar and 32 kWh usable, both give **$1.41/day in summer and $2.26/day in winter**. The separate controlled-load circuit is excluded from both seasonal examples and holds the whole-home annual amount.

The [private selection](../ingest/catalogue.ts) supplies a reviewed digest independent of the incoming capture. The worker uses `facts.freeWindow.reviewedSolarSharer` to resolve `solarSharer` on the Adelaide decision date. The controlled version keeps `listedDailyKWh` and `excessAUDPerKWh` null. It can use the [regulated minimum](#regulated-solar-sharer) through 30 June 2027. Above that quantity, household imports need an excess price. With a missing review or after expiry, a used window needs independent evidence. The prototype retains the earlier hold.

**Will I receive the 1¢ credit?** Check opt-in, network tariff, Type 4 or 4a metering, grid charging rights and eligibility for an ongoing small solar contract. Both panel and inverter ratings must be at most 10 kW. A larger rating or an unverified condition holds the credit on positive direct exports. No stored sales are proposed. The listed credit runs from 1 July 2026 through 30 June 2027 inclusive in Adelaide. The seasonal examples use the decision date. Unlike the prototype, the December 2026 comparison withholds a full year depending on that credit because it ends during the year. A battery-only home needs no credit.

### AGL Standing Offer

**Will a flat plan reward a battery timer?** Neither [Standing Offer](../../test/fixtures/offers/agl-standing.ts) nor [Future X Anytime](../../test/fixtures/pilot.ts) has cheap hours. Shifting grid purchases through the battery would add losses. The [portable comparison](../../test/integration/home/agl-standing.test.ts) buys 4 × 4.7 kWh of heating, 8 kWh in the evening and 4 kWh overnight on both plans for a battery-only winter day.

| Indicative daily example | AGL Standing Offer | Future X Anytime |
| --- | ---: | ---: |
| Winter, battery only, 30.8 kWh bought | $14.71 | $14.71 |
| Winter, 10 kW solar and 32 kWh usable | $4.04 | $4.00 |
| Summer, same systems | $1.80 | $0.63 |

**What changes the choice?** Both plans store spare solar for the house. In summer that takes 12 ÷ 0.95² kWh of input and leaves 39.04 kWh/day for direct export. Future X’s conditional 3¢ credit is worth about $1.17/day. AGL lists 0¢. Neither example sells stored energy. A missing credit holds only days with exports. Future X’s end date still prevents a full-year comparison at the December decision date.

**Why can we use one import price?** The [private projection](../ingest/agl-standing.ts) checks the exact Adelaide general-use revision. Both prices in the annual block are $0.381002/kWh before the illustrative 10% uplift. The first covers 4,000 kWh. The [catalogue](catalogue.ts) keeps both decimal strings and requires exact equality before using a flat price. A difference would require knowing how much the home has already bought in the tariff year. A sunny day buying nothing still needs only supply and direct credits when the block structure and optional charge are known.

**What to confirm.** Both offers assume kWh for the missing import unit. AGL supply is $1.636828/day before uplift. Exclude optional 100% GreenPower at 1.1¢/kWh. Confirm the applicable network tariff, meter, fees, export entitlement and tax basis. Keep the separate [Battery Rewards quote](../../design/README.md#agl-and-origin-evening-exports) outside this archived offer.

### Origin Battery Earner

**How much is worth buying overnight?** The [three portable versions](../../test/fixtures/offers/origin.ts) share a 5–9 pm local peak every day. The 4–8 pm example uses 2 kWh per hour. Only 5–8 pm overlaps, so the [day calculation](day.ts) reserves battery output for those 6 kWh first. The first 2 kWh and the 4 kWh midnight load cost the same as a refill. Buying extra for them would waste energy in conversion.

| Battery only, 32 kWh usable | Set and forget | Balanced or Maximise earnings |
| --- | ---: | ---: |
| 4–6 am grid charging | 0 kWh | 6.6482 kWh |
| Peak purchases | 6 kWh | 0 kWh |
| Winter day including supply | $13.56 | $12.22 |
| Annual amount | Access unconfirmed | Access unconfirmed |

The illustrative 10% uplift gives $1.8403/day supply, 58.96¢/kWh peak and 33¢ otherwise. Winter heating uses another 18.8 kWh off peak. At 95% efficiency each way, buying 6 ÷ 0.95² kWh saves about $1.34 on that day. A charging veto leaves the 6 kWh purchase at peak. Smaller inverters can limit both the two-hour refill and the three hours of discharge. The [tests](../../test/integration/home/origin.test.ts) check those limits separately.

**What changes with solar?** With 10 kW solar and the same battery, Balanced sells 8.25 kWh of spare stored solar from 6–9 pm on the example summer day. The 27¢ credit earns $2.2275 and displaces about 18.28¢ of direct solar at 2¢. The [sale](sales.ts) uses one rate per window, with no uplift or stacking. A tie after losses favours direct export. Grid energy never earns a credit. The general version gives a **$0.99 summer daily credit, $3.45 winter daily cost and $452.09 annual example**. The annual calculation uses unrounded monthly days.

**Which circuit?** The [private adapter](../ingest/origin.ts) checks each exact revision, all seven weekdays and the overnight band. ORI1214874MRE1@EME covers general use. ORI1206310MRE1@EME also lists a 20.172¢ single-rate circuit. ORI1214875MRE1@EME lists 12.679¢ from 9:30 am to 4:30 pm, 26.125¢ from 11:30 pm to 6:30 am and 38.324¢ otherwise. These separate prices are before uplift. Neither circuit contributes battery charging or household consumption. Both versions retain general-use days and withhold whole-home annual amounts.

**What to confirm.** Check Type 4 or 4a metering, network tariff, net metering, absence of a premium feed-in tariff, the 50 kW inverter or export limit, scheduling and stored-solar rights. The three OTHER conditions leave access without solar unanswered. The comparison keeps daily examples and holds the annual amount in that case. No preset establishes eligibility or permission.

### AGL Battery Rewards

**What happens at midnight?** The [postcode 5000 quote](../../design/README.md#agl-and-origin-evening-exports) charges 48.004¢/kWh at 6–10 am and 3 pm–1 am. All 8 kWh of the 4–8 pm load and the first 1 kWh of the following midnight–4 am load fall at peak. The remaining 3 kWh cost 31.207¢/kWh. Supply is $1.74603/day. All these prices and the 22.055¢/kWh daytime rate include GST.

| Battery only, 32 kWh usable, winter | Set and forget | Balanced or Maximise earnings |
| --- | ---: | ---: |
| 10 am–3 pm grid charging | 0 kWh | 11.2 kWh |
| Delivered after losses | 0 kWh | 10.108 kWh |
| Peak purchases | 9 kWh | 0 kWh |
| Other overnight purchases | 3 kWh | 1.892 kWh |
| Day including supply | $11.15 | $8.95 |

The 6 kW connection leaves 6 kWh for charging from 10–11 am. Heating and household demand leave another 1.3 kWh per hour for four hours. At 95% efficiency each way the battery covers all 9 kWh of peak use first. A smaller inverter can leave room for an additional 4–6 am refill to cover peak demand. The [day calculation](day.ts) limits discharge separately for the evening and overnight loads. Grid energy never earns an export credit.

**Which plan could cost less?** With 10 kW solar and 32 kWh usable storage, Balanced shifts 8.25 kWh of spare solar to 6–9 pm within the 5–9 pm window. The 26¢ total rate earns $2.145 and displaces about 9.14¢ of direct credit at 1¢. Origin earns $2.2275 at 27¢. Origin costs less in summer, but AGL’s cheaper refill helps in winter. The quote gives a **$0.70 summer daily credit, $3.00 winter daily cost and $422.81 annual example** against Origin’s $452.09. SolarMax beats both on Balanced. Maximise earnings puts the quote just $1.89 ahead of SolarMax over the example year. Check address-specific prices and stored-solar rights before relying on that margin.

**What to confirm.** The worked quote requires a battery. A battery-only home retains daily examples pending confirmation of access without solar. Confirm digital metering, the network tariff, absence of a government feed-in tariff and the inverter or export limit of 10 kVA per phase. The example’s kW settings cannot establish compliance. The household schedules exports and VPP enrolment is separate. No controlled-load terms were quoted. Eligibility, charging and export permissions remain unconfirmed.

**How to reproduce it.** Pass the [portable quote](../../test/fixtures/offers/agl-rewards.ts) as the fourth argument to `buildCatalogue`. It can stand alone or accompany archived selections. The quote changes the catalogue ID and has its own key under `result.quote.facts`. It has no regulator ID, inferred validity dates or archive provenance. Omitting it or comparing outside 5000 returns `quote: null`. The [tests](../../test/integration/home/agl-rewards.test.ts) cover all four homes, missing inputs, vetoes and the nineteen archived results.

```sh
mise exec -- node --input-type=module <<'JS'
import { compareHome } from './src/engine.ts'
import { buildCatalogue } from './src/ingest/catalogue.ts'
import { at } from './test/fixtures/home.ts'
import { aglRewards } from './test/fixtures/offers/agl-rewards.ts'

const source = buildCatalogue(at, [], [], aglRewards())
for (const solar of [false, true]) {
  const { quote } = compareHome(source, { at, home: { postcode: '5000', solar, battery: true } })
  console.log(quote.winter.peakDemandKWh, quote.winter.middayChargeKWh, quote.annualAUD)
}
JS
```

## ENGIE Battery Set & Forget Extra

[Both subscriptions](../../audit/sapn/revisions.md#managed-subscription-review) require VPP registration and retailer control. ENG1230061MRE1@EME adds timed controlled load. ENG1230062MRE1@EME covers general use only. Zero general rates throughout the AEST day sit inside a weekly subscription. VPP grid charging uses the monthly allowance. Check usage, carry to anniversary, 20% fair-use buffer and actual backup reserve.

[subscriptionResult](subscription.ts) returns `unsupported` with `monthly-allowance-and-retailer-control` inside pilot coverage. Retain facts but withhold costs, timers and independent actions. Missing solar or battery excludes the home. `ownerQuestions` keeps unanswered choices. `ownerConflicts` includes refusals of grid charging and stored sales as the retailer can charge, pause or export. The preset cannot answer these questions. See [subscription tests](../../test/integration/home/subscription.test.ts).

## Dated charging rules

### Independent June charging evidence

The [June quantity check](midday.ts) uses the same household, reserve, solar, inverter and [house-first tier allocation](day.ts) for the [SA winter study](../../audit/sapn/charging.md#winter-charging-after-heating). A 6 kW site with 4.7 kW of heating can put 3.9 kWh into storage over three hours. Both weekend versions have six hours, yet heating alone can exhaust their 15 kWh tier. [Quantity tests](midday.test.ts) protect the crossover and vetoes. [Study tests](../../test/integration/audit/midday.test.ts) check missing evidence and clock joins. The study still runs independently. [Radian](#radian-weekends) and the [daily standing revisions](#daily-24-kwh-windows) also use this calculation through the catalogue. Its inputs are local half-hour boundaries and an explicit daily hypothesis. A null hypothesis preserves physical quantities only. No new family, price or permission is inferred.

The [seasonal check](../../audit/sapn/charging.md#seasonal-aest-charging) reuses this calculation through `middayCharging`. Supply a local month from 1 to 12 for the solar profile. An optional charging timer must fit within the local tariff window. It narrows useful grid input while preserving the full physical ceiling and the household's entire share of the tier. The [seasonal tests](midday.test.ts) compare following the four-hour window against keeping one three-hour timer year-round. With solar the shorter timer suffices in June but misses 3 kWh in August.

The [two-day check](../../audit/sapn/solar-sharer.md#consecutive-winter-days-on-agl) uses `junePair` for two identical June days. `dailyKWh` renews the balance before the second window. A null allowance withholds both splits. The household uses its share first, then the battery takes only what it can use later. [Synthetic tests](midday.test.ts) still exercise `sharedOpeningKWh` and unrounded carry between windows. This alternative is absent from the AGL comparison.

### Regulated Solar Sharer

The [private study](../../audit/sapn/solar-sharer.ts) checks membership against the reviewed revision before supplying the network and verified retailer quantity to [solarSharerWindow](solar-sharer.ts). Keep these facts out of household inputs. The [2026–27 determination](../../audit/sapn/solar-sharer.md#regulated-solar-sharer-evidence) uses the customer's local calendar date and local hours. For confirmed membership, `retailerDailyKWh: null` means the daily calculation uses the 24 kWh minimum. Check `billingPeriodAverageKWhPerDay` separately for a verified benefit across the bill. A larger verified daily quantity takes precedence. No excess rate or upper limit follows from the minimum. Null membership, an unsupported network or an out-of-period day yields no regulated window. [Boundary tests](../../src/home/solar-sharer.test.ts) exercise all five regions and both clock changes.

### ENGIE seasonal timers

**Is it worth changing the timer?** First confirm which hours ENGIE will honour. The [eight standing revisions](../../audit/sapn/charging.md#engie-home-business-and-meter-variants) list four hours on fixed AEST. The common 11:30–14:30 Adelaide timer fits both local versions of those hours. It begins half an hour before the regulated SA period. Neither timer is a recommendation.

With 4.7 kW heating and no solar, following the listed window allows **7.55 kWh** of useful grid input, against **3.9 kWh** on the fixed timer. The house still imports 16.45 kWh during the four hours. With 10 kW solar and 32 kWh usable, the fixed timer suffices in June and July. In May and August only the final 15:00–15:30 half-hour can add a useful refill of 3 kWh. In May that half-hour falls outside the regulated period. August needs the next determination. Different sun or heating could change the choice.

**Reading the result** · For `exampleKind: 'timer'`, compare `following.usefulInputKWh` and `fixed.usefulInputKWh` on each of the [twelve dates](../../audit/sapn/charging.md#when-to-change-the-timer). They are alternatives for the same home. `physicalInputKWh` covers the entire listed window in both. Declining grid charging removes the useful input while retaining the physical ceiling and household imports. Check the smart meter, tariff, opt-in, ability to schedule and charging rights. Four references have three separate timed controlled-load blocks. Assume no draw on that circuit.

**Can I get the SOHO offer?** Check whether ENGIE treats your home business as a residential account. Four listings require a home business. The retailer excludes business customers from Solar Sharer. Look for `facts.homeBusinessOnly`, `home-business-only` and `residential-account`. All eight require a smart meter even where Types 5 and 6 appear. The household answers establish neither condition.

- `facts.listedWindows` retains both first tiers and excess rates. Only one season applies. The [projection](../ingest/timer.ts) requires the full detail review and checks the schedule. A missing or stale review stops admission.
- `regionalReference` describes the regulated offer in Adelaide through 30 June 2027 and is null afterwards. It supplies no allowance to these listings. The [dated results](dated.ts) hold the split for `conflicting-hours` with `assumedDailyKWh` and `conditional` both null. No price, bill or permission follows. The [tests](../../test/integration/home/timer.test.ts) cover the changes of clock and season, access, circuit and vetoes.

### Radian weekends

**Should I set a weekend timer?** Both [archived versions](../../audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study) list 10 am–4 pm Adelaide time on Saturday and Sunday. A battery-only home heating at 4.7 kW for four hours uses 18.8 kWh. Even with 17.2 kWh of physical charging room, there is no first-tier refill left if the house takes its share first. Charging early could push more heating onto the listed 0.072727 AUD/kWh tail. At 1 kW of house demand, 11 kWh remains for charging. With 10 kW of example solar and the original heating, 9.3964 kWh of grid input covers the remaining refill.

The [private projection](../ingest/radian.ts) checks the `radian` endpoint with the `io-energy` brand, the two exact revisions, Type 4 meter list, circuit and full weekly schedule. The 15 kWh daily example needs supporting general-use wording and a two-tier schedule. The controlled-load circuit on IOR1219570MRE1 stays separate. Check access and charging rights on both versions.

Read `versions[key].datedExamples` for [these results](dated.ts). Each example needs a complete local day inside the revision. Monday 14 June 2027 (`monday`) is `inapplicable` with reason `no-window`. Saturday 12 June (`saturday` and `lightSaturday`) uses the requested equipment and willingness with independent 4.7 kW and 1 kW loads. An `indicative` split can have `firstChargeKWh: "0"`. A veto preserves house use and physical limits. A `held` split omits the first-tier quantities and retains independent limits when the hours are supported. All three net costs are held. These examples supply no seasonal flows or picks. Run `mise exec -- node --test test/integration/home/radian.test.ts` with the [reduced fixtures](../../test/fixtures/offers/radian.ts).

## Daily 24 kWh windows

**How much of the free window can I use while heating?** On both Monday 14 June and Saturday 12 June 2027, a battery-only home drawing 4.7 kW has 1.3 kW left on a 6 kW connection. Over three hours the house imports 14.1 kWh and the battery can take 3.9 kWh, delivering 3.51975 kWh after losses. That leaves 6 kWh of the assumed shared tier unused. Another 4.7 kWh of heating falls outside the window. With 10 kW solar and 32 kWh usable, the June example needs 9.3964 kWh from the grid for later demand.

Use the local hours in each [indicative example](dated.ts). The standing offers in this group list noon through 14:59 on the contract clock, including the [six discovery revisions](../../audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study). The June standing examples use noon–3 pm in Adelaide. `assumptions.localHours` remains false when a listing uses AEST, even if a reviewed window resolves to local time. Separate controlled loads never enter the split.

### Trace the CovaU timer

1. Match [the reviewed pair](../../audit/sapn/daily.md#covau-standing-clock). `COV1117999SRE1@EME` is general use. `COV1165753SRE1@EME` adds three timed blocks that end in December 2026. The June 2027 general-use example survives. Only the latter needs `controlled-load-dates`.
2. After [listing agreement](#private-build), the [daily adapter](../ingest/daily.ts) checks the weekly schedule, eligibility, block types and dates. [Pilot validation](catalogue.ts) checks the [exact revision](pilot-daily.ts), meter order, circuit, dates, clock and prices. A private projection alone cannot add a new pilot member.
3. [chargingWindow](dated.ts) keeps `facts.freeWindow.clock` at AEST. With the exact review, use noon–15:00 Adelaide time. Without it, 11:30–14:30 gives physical bounds only, `unverified-hours` and no `firstChargeKWh`. A half-hour error could put 0.65 kWh outside the window. The SolarMax switch has no effect.
4. Follow the [CovaU standing clock tests](../../test/integration/home/daily.test.ts) through a borrowed review and a changed circuit. Confirm opt-in, smart metering, timer settings and grid charging rights before acting.

### Other standing revisions

Use the [daily cases](../../test/integration/home/daily.test.ts) for these same June loads. Check the exact revision and its separate circuit in the linked evidence. A positive rate on a separate circuit still applies during free general use. Assume it draws no power while charging.

| Household decision | Exception and evidence |
| --- | --- |
| Leave a fixed AEST timer running? | [Sumo](../../audit/sapn/daily.md#sumo-standing-clock) and [Tango](../../audit/sapn/daily.md#tango-standing-access-and-clock) need the same local clock review. Check Sumo credit dates, Tango access, units and legacy feed-in rights. |
| Start at 11? | [Diamond](../../audit/sapn/daily.md#diamond-standing-pair) prints conflicting hours. Only local noon–15:00 is supported here. |
| Rely on last year’s hot water price? | [1st Energy](../../audit/sapn/daily.md#1st-energy-standing-pair) has separate dates on the controlled version. [GloBird, Powershop and Alinta](../../audit/sapn/daily.md#review-effort-for-daily-additions) illustrate different block counts and expiry. Check the exclusive ends on GloBird and Future X separately from their recurring products. |
| Select a Lumo reference? | [TU and SR](../../audit/sapn/daily.md#review-effort-for-daily-additions) have general use only, SRCL adds one rate and [TUCL](../../audit/sapn/daily.md#timed-lumo-controlled-load) adds three. A changed [incentive](../../audit/sapn/revisions.md#lumo-incentive-review) holds the split while preserving the 24 kWh listing and physical room. |

A listed tier alone needs a quantity, tail and supporting terms. A shared daily reset and house-first allocation remain assumptions unless independently reviewed. A charging veto gives zero while preserving house use. A hold omits the quantity.

### Reviewed daily allowances

**If I use 18 kWh on Saturday, will I have enough left to refill on Sunday?** For [Flow Standing](#flow-power), the [five AGL and OVO standing offers](../../audit/sapn/daily.md#reviewed-agl-and-ovo-allowances), [Origin Standing](#origin-standing-solar-sharer), [Amber](#amber-fixed-standing), [CovaU](../../audit/sapn/daily.md#covau-standing-clock), [Diamond](../../audit/sapn/daily.md#diamond-standing-pair), [Red Energy](#red-energy-standing-solar-sharer), [Sumo](../../audit/sapn/daily.md#sumo-standing-clock) and [Tango](../../audit/sapn/daily.md#tango-standing-access-and-clock), Sunday starts with another 24 kWh. On 12 and 13 June 2027 a battery-only home can use 14.1 kWh for heating and draw 3.9 kWh for charging each day. That delivers **7.0395 kWh** over two evenings after losses. With 10 kW solar and 32 kWh usable storage the two grid refills deliver **16.9605 kWh**. A grid veto keeps the house share and removes both refills.

| General-use evidence | AGL Solar Sharer | OVO Basic Standing Solar Sharer |
| --- | --- | --- |
| Captured period and quantity | P1Y with a 24 kWh block | P1D without a quantity |
| Reviewed example | 24 kWh daily, noon–3 pm Adelaide time | Same daily allowance and hours |
| Excess rate | $0.178756/kWh | Unknown. The nearby Solar Sponge rate cannot fill the gap. |
| What to check | Smart meter, network tariff, reasonable use and any separate circuit | Smart meter even if Type 5 is listed. The separate CL1 dates ended in June 2024. |

The example connection can draw at most 18 kWh in three hours. The missing OVO excess price stays visible without blocking this example. Check opt-in, fees, simultaneous loads and grid charging rights. The calculation reserves general-use house imports first and assumes no separate circuit uses connection capacity during the window. These reviewed offers remain outside annual estimates and picks.

**Reading the result** · `facts.freeWindow` preserves `period`, any `listedBlockKWh` and the actual `excessAUDPerKWh`. All reviewed rows here have `listedDailyKWh: null`. The [private selection](../ingest/catalogue.ts) binds `solarSharerSha256` to a complete reviewed detail. Only `reviewedSolarSharer` crosses the boundary as evidence of that match. [Each example](dated.ts) resolves `solarSharer` for its local date, independently of the decision instant. `consecutiveDays` repeats the heating profile on Saturday and Sunday. Its totals already include Saturday. Never add them to the separate Saturday example.

Missing, borrowed or stale reviews leave the physical bounds. Check `solar-sharer-review` and the held reason, `unverified-reset` on AGL or `missing-volume` on OVO. On Diamond a listed 24 kWh with a stale review gives `unverified-allowance`. A missing quantity gives `missing-volume`. A date or clock outside the reviewed rule cannot establish the allowance. Run `mise exec -- node --test test/integration/home/solar-sharer.test.ts` for the [portable cases](../../test/integration/home/solar-sharer.test.ts).

### Red Energy Standing Solar Sharer

[All four references](../../audit/sapn/daily.md#red-energy-standing-references) explicitly include charging in primary load. `solarSharer.retailerBatteryCharging: 'included-in-primary-load'` survives a veto but disappears on stale review. Neither `gridPermission` nor the example’s `permission` follows from it. Lumo cannot borrow it.

### EnergyAustralia Standing Solar Sharer

[Both revisions](../../audit/sapn/daily.md#energyaustralia-standing-pair) average 24 kWh per day over the bill. Read `billingPeriodAverageKWhPerDay` separately from `dailyKWh`. The 6 kWh unused in this example cannot establish the bill balance. A stale review withholds the average and split. Check voluntary `power-response-events` and opt-out separately. No dispatch, event payment or legacy credit enters either example.

### Amber fixed standing

**Can I use Amber’s free hours if I want to avoid wholesale prices?** [AMB1127898SRE1@EME](../../audit/sapn/study.md#amber-solar-sharer-and-winter-charging) offers fixed rates and zero retailer credit for exports. Switching means giving up the Amber app and SmartShift. There is no subscription. Check that you can set your own noon–3 pm Adelaide timer and charge from the grid. The feed lists Type 0 only. Confirm smart-meter and tariff eligibility with Amber before opting in. Also check direct debit, fees and whether billing is monthly as listed or quarterly as Amber describes.

**Will that cover the evening?** With 4.7 kW heating and a 6 kW connection, the battery can draw 3.9 kWh in three hours. After losses that leaves **8.48025 kWh** of the 12 kWh evening and overnight demand to cover each day. With a 32 kWh battery and 5 kW solar the June example leaves **1.44075 kWh**. With 10 kW solar it covers the full demand. Check `consecutiveDays.firstShortfallKWh` and `secondShortfallKWh`. Those gaps account for stored solar as well as the grid refill.

**Reading the result** · The [private builder](../ingest/daily.ts) checks `fixedPriceSha256` independently of `solarSharerSha256`. Only this exact revision can have `facts.fixedOffer`. Its reviewed terms resolve market exposure while `meter-conflict` and `billing-frequency` remain open. The source lists a 24 kWh P1D block at zero then $0.178756/kWh. Read the effective allowance from each dated example. The listed block alone cannot activate the split.

- A null `fixedOffer` holds the split as `unverified-pricing` and the retailer credit as unresolved. Retain the physical limit and check the pricing review.
- Withdrawing only the allowance review keeps the fixed terms and zero credit. The split is held as `unverified-allowance`. Neither hold means the volume is missing.
- [Portable tests](../../test/integration/home/amber.test.ts) cover both withdrawals and the historical brand screen. Neither the exception nor a preset establishes eligibility, a working timer or permission.

### Origin Standing Solar Sharer

**What happens above 24 kWh?** On [ORI1139976SRE4@EME](../../audit/sapn/daily.md#origin-standing-excess-rate), the reviewed terms point to Solar Soak, listed at $0.17875/kWh. The example’s 6 kW connection limits three hours of imports to 18 kWh. The excess rate makes no difference to that refill. It matters if a home can draw more than 24 kWh in the window. Confirm local availability, smart metering, enrolment, charging rights, fees and feed-in eligibility.

**Would a lower excess rate help with winter heating?** With 5 kW of solar and 32 kWh usable storage, the house draws 8.25 kWh and the charger can take 9.75 kWh. That leaves 6 kWh of allowance unused and a **1.44075 kWh shortfall** for later demand after solar and losses. A longer window could help this home. A lower excess price cannot increase its charging time.

**Reading the result** · The annual period remains `P1Y`. The noon band has no quantity or second price. Read the daily allowance from the example’s `solarSharer` and the reviewed reference from `facts.freeWindow.namedExcess`. A null reference means the price is held. Withdrawing just the price link preserves the reviewed refill. A stale full review holds both, retains the physical limit and flags the reset, absent quantity and excess price. The [portable checks](../../test/integration/home/origin-standing.test.ts) keep this evidence separate from OVO Solar Sponge and Origin’s market offers.

### Market noon timers

**Does a market plan give me the same refill as standing Solar Sharer?** The [six reviewed market references](../../audit/sapn/daily.md#market-noon-offers) list 24 kWh of general use from noon to 3 pm Adelaide time each day. On the June heating example that leaves a conditional 3.9 kWh for the battery with no simultaneous controlled load. Check grid charging rights, connection limits and the applicable circuit. Daylight needs interval metering and opt-in. Kogan and Powershop require a smart meter and card or direct debit details at sign-up. Confirm Kogan’s excess rate before relying on it above 24 kWh.

Read `offerType: 'MARKET'` and `freeWindow.reviewedMarketTerms` for these examples. A match supports the house-first split for each independent day. There is no regulated guarantee or two-day result. On changed or missing evidence look for `market-terms-review`. A held result preserves physical limits and identifies missing quantity, missing excess or `unverified-market-terms`. The [private review](../ingest/daily.ts) covers the entire detail. Keep the digest and raw terms out of the worker.

### FREELUNCH hours

**Can I set my battery timer for 11 am?** Wait for GloBird to confirm the [exact reference](../../audit/sapn/daily.md#market-noon-offers). The SA tariff lists **noon–3 pm** on both circuits. December MRE3 incentives say **11 am–2 pm**. October MRE2 incentives say **11 pm–2 pm**. Treat 23:00 as a disputed start. It establishes no overnight window. Confirm hours, the 24 kWh reset, circuit scope and grid charging access before scheduling.

**How much charging room would I have?** Using only the listed hours on Monday 14 June 2027, a battery-only home running 4.7 kW of heating on a 6 kW connection has 1.3 kW left. Over three hours that gives **up to 3.9 kWh of battery input**. With just 1 kW running on Saturday the limit rises to 15 kWh. Neither figure tells you how much will be free. The separate controlled load stays outside both examples.

[Run the portable case](../../test/integration/home/freelunch.test.ts) with `mise exec -- node --test test/integration/home/freelunch.test.ts`. Read `facts.freeWindow.from` and `until` as the listed band, and `hoursHold` for the [competing claim](../../audit/sapn/revisions.md#freelunch-hours-review). A held example with `hoursBasis: 'listed-only'` has no timer recommendation or free split. Show the physical limit beside the reason.

| Dated charging result | What the household can conclude |
| --- | --- |
| `held / conflicting-hours` | The two sources disagree. Confirm both ends of the window before setting a timer. |
| `held / unverified-hours` | A changed or missing incentive or review leaves the hours unresolved. The previous claim drops out. |
| `held / missing-volume` or `missing-excess-price` | Check the allowance or the price above it. Both questions can also appear in `checks` during an hours dispute. |
| `held / shared-daily-tier` | Check whether the house and battery can share the tier under the remaining terms. |
| `indicative` with `firstChargeKWh: "0"` | The example allocates zero to charging, for instance after a veto or when the house uses up the allowance. |

## Dated sale options

### CovaU EVMax

**Sell one spare solar kWh at 4 pm or wait until 8:30 pm?** The [historical revision](../../audit/sapn/sales.md#evidence-for-the-nine-revisions) lists 2¢/kWh from 16:00 to 23:00 fixed AEST, end exclusive, and zero otherwise. Check the smart meter and clock before relying on these Adelaide times. The SolarMax setting has no effect here.

| Example day | Paying hours in Adelaide | Direct at 16:00 | Stored at 20:30 | Change from waiting |
| --- | --- | ---: | ---: | ---: |
| 12 January 2027 | 16:30–23:30 | 0¢ | 1.805¢ | +1.805¢ |
| 12 June 2027 | 15:30–22:30 | 2¢ | 1.805¢ | −0.195¢ |

[These examples](dated.ts) assume 1 AC kWh left after household use in the half hour starting at 16:00, with spare inverter and export capacity. The ordinary monthly day has no solar then. At 95% each way, storing the kWh requires 0.95 kWh above reserve and delivers 0.9025 kWh for sale. [surplusKWh](surplus.ts) compares conditional credits for that quantity only. No grid refill, wear cost, change in household purchases or proposed dispatch enters the calculation.

Read `datedExamples.january` and `.june`. Missing solar or less than 2 kW of array or inverter power leaves the schedule visible. No battery, insufficient space above reserve, Set and forget or declining stored sales leaves only the direct option. An unanswered preference allows a conditional illustration. Check export origin, eligibility, `directExportPermission` and `storedExportPermission` separately. Both rights stay unknown. A missing price holds only dependent amounts. Inspect `directHold` and `storedHold` when a credit is null.

The [private projection](../ingest/evmax.ts) requires both daily bands, including the overnight outside hours. The [catalogue](catalogue.ts) checks the exact market revision and the [dated result](dated.ts) needs a full AEST day inside the revision and benefit, including the previous overnight start. Seasonal and annual costs stay held. Run `mise exec -- node --test test/integration/home/evmax.test.ts` with the [portable fixture](../../test/fixtures/offers/evmax.ts).

### GloBird EASYEV

**Should I keep a spare kWh until 8:30 pm?** Selling at 4 pm earns **2¢** on [both SA references](../../audit/sapn/sales.md#easyev-sale-timing). At 95% efficiency each way, waiting delivers 0.9025 kWh at the same price and earns **1.805¢**. Both dates use Adelaide time, including January. The [spare energy and hardware assumptions](#covau-evmax) apply. This choice assumes the home has already met its own needs. Check both export rights and the origin of the energy.

Confirm a Type 4 smart meter and an EV you own or regularly access and charge at home (`ev-at-home`). Only GLO1221661MRE1 has a separate controlled load. No purchases, charging allowances or annual costs enter this [comparison](../../test/integration/home/easyev.test.ts).

Read `datedExamples.january` and `.june` on the `surplus` row. The [projection](../ingest/easyev.ts) requires a full market terms review. Both undated P1Y export bands use the offer interval. The 0¢ rate in `facts.retailer.listedOutside` covers 11 pm to midnight only. `gapMinutes` is 960 and `outsideAUDPerKWh` stays null. The separate noon audit uses wording that the household calculation never applies.

### Keeping or selling morning solar

**Can I sell a morning kWh and still cover the evening and night?** On 12 June 2027 the 10 kW solar and 32 kWh battery home needs 9.3964 kWh of free charging if it keeps all its solar. Selling one kWh directly from 9–11 am or storing it for sale at 8:30 pm requires **10.3964 kWh** instead. The extra grid kWh serves the home. Only the solar earns a credit.

Read [the June result](linked.ts) in `datedExamples.june`. Treat the three questions independently.

- `charging` gives the physical room and the house-first split with no diversion. Confirm access even when `retailerBatteryCharging` reports product guidance. A charging veto keeps the house share.
- `spareSale` assumes an extra AC kWh already spare in a morning half hour with sufficient capacity. A grid veto or disputed refill need not prevent this price comparison. A stored-sale veto leaves only the direct option.
- `alternatives` compares keeping all the solar, selling directly and waiting. Choose one. The [June allocation](midday.ts) preserves 8 kWh for the evening, 4 kWh overnight and 2 kWh reserve. `reason` explains a missing alternative. With 15 kWh usable, direct sale fits but waiting needs another 0.95 kWh of storage. Read `cases` only within the relevant question. Never add gains or treat a conditional sale as a bill.

**AGL Three for Free** · Confirm SA hours, network tariff, smart meter, qualifying generator and the inverter or export limit of 10 kVA per phase. The general reference keeps [its hours conflict](../../audit/sapn/sales.md#linked-sale-reviews). The other two use noon–3 pm and 24 kWh daily conditionally. At 5 kW solar the home falls 1.44075 kWh short even without a sale. A genuinely spare kWh returns 0¢ directly or 13.5375¢ after storage. The 15¢ rate applies to this example sale only.

**Origin Battery Charge** · The fourth hour from 11 am lets the 5 kW home replace a sale. Check tariff, smart meter, net metering, government feed-in status and separate battery export setup. The reviewed 28 kWh resets daily. The export allowance averages 10 kWh per day **over the bill**. The [test cases](../../test/integration/home/linked.test.ts) leave 1, 0.5 or 0 kWh after earlier qualifying exports. They test both disputed outside rates with a hypothetical 3¢ excess. With no peak allowance left, waiting earns 2.7075¢, beating 2¢ now but losing to 3¢. Verify both rates and the balance before choosing.

## Static regional sample

The [household mapping](../../test/plan-comparison.md#regional-household-mapping) covers four networks. The [portable release](../../test/fixtures/regions.ts) exercises the P11a local contract. Only the clock, postcode and ownership are required for a first comparison on a unique network. Supply the decision instant from the application. Run the following in a secure worker with a trusted application manifest and cached UTF-8 JSON text.

```ts
const route = resolveRegion(manifest, input.home.postcode, chosenDistributor)
if (route.status === 'available') {
  const compare = await openRegion(manifest, localFiles.get(route.sha256))
  const result = compare(input, chosenDistributor)
}
```

Resolve again after changes. An absent postcode yields `unsupported`. For `choose-network` show all exact candidates and ask the household to check the distributor on its bill. Clear an incompatible choice on `network-mismatch`. For `no-reviewed-plans` the network is listed but the sample has no file. Neither status means zero available tariffs. See [national gaps](../../audit/discovery/national.md). Never send the inputs or consult a retailer. Use only the opaque digest to request a regional file if needed. Create the replacement comparison function before retiring an earlier one. A failed open must leave the last good comparison available with its own dates.

- **Manifest** · Require `regional-5` and `strategies-1+timers-2+adelaide-39`, generation and later review instants, unique four-digit postcodes, nonempty distinct candidate networks and unique distributor and SHA-256 descriptors. A trusted mapping may change independently of the files. Check all seven sample candidate sets against [discovery](../../audit/discovery/regional.mjs). The worker can detect an unreachable file or scope. Only the review can establish that a neighbour such as Endeavour is present. See [release authority](../../DECISIONS.md#regional-sample-compatibility).
- **Files** · Match schema, rules, generation, distributor and UTF-8 text digest. Reject earlier schemas in either position and keep the previous compatible pair. SA carries the Adelaide projection in `pilot` with matching observation and recomputed catalogue ID. See [Adelaide evidence](#adelaide-evidence). Dated files contain nonempty `reviews` with [strict facts](regional-review.ts) and postcode keys. Each key binds endpoint, full ID, update, distributor, postcode and original source digest. One revision carries all its scopes. Reject competing source bytes for that revision. Removing a scope withdraws that exact example. Removing the last review withdraws the file while preserving network choices.
- **Dates** · Check the update against observation and the UTC review day. Observation and the review day must be no later than generation. Evaluate the inclusive effective start and exclusive end separately. Require a complete, nonoverlapping season calendar. Never extend an entitlement because a file is fresh.
- **Result** · Always partial coverage. Show observation and generation dates. Use `sources[key]` for each exact capture’s time, elapsed milliseconds, known collection failure and seven-day stale flag. A newer neighbour can leave an older key stale. The network observation bounds all its source times. Supply explicit `observations` for all keys in mixed runs, including quotes. Omitting the map asserts that all captures share their file’s observation and none failed. `freshness.stale` begins at `reviewAfter` and `beforeObservation` flags an earlier decision. Neither changes effective dates. Sample dates exercise behaviour only. Reuse the closure for offline edits. A different network requires its own file.
- **Comparison** · The inner SA result uses the pilot response shape. For `comparison.coverage === 'dated'` inspect `versions` even with an empty recurring shortlist. Check `emptyReason`, exact reference, checks, permissions, city and source facts. January and June show the [reviewed choices](../../audit/discovery/regional.md). Display `listedLocal` separately from the applicable window. For `indicative` show the conditional house and refill quantities, plus the shorter timer starting at noon. For `physical-only` the conflicting price leaves the split null. Keep the advertised incentive separate from the listed price. A `listedExportUnitPrice` with null `exportAUDPerKWh` lacks a supported unit. For dated credits show `exportDates`. Neither field grants sale rights. For `held` explain the reason. Never add a dated comparison to annual picks. Retention and filter results apply only to recurring suggestions.

### Static updates in a worker

Use [createStaticCatalogue](snapshot.ts) in a secure same-origin worker served over HTTPS. Keep the instance inside the worker. The [manual path](../../audit/regional/publication.md#manual-release-procedure) owns the pointer. Its hosting origin must be trusted. No arbitrary endpoint or manifest from household input.

```ts
const catalogue = createStaticCatalogue()
const route = await catalogue.refresh(input.home.postcode, choice)
const { sequence, snapshot, attribution, coverage, freshness, result } = catalogue.compare(input, choice)
```

Start without a distributor. Pass the same confirmed choice to both calls, including exact town wording where required. Use the [shared refresh and fallback rules](../national/README.md#what-happens-if-an-update-stalls). Here the caller invokes `compare` directly after a rejection. Keep the original dates and sequence on fallback, the original deadlines on rollback and a missing pin or star as unavailable after withdrawal. See the [browser exercise](../../test/static-refresh.mjs).

### National strategy examples

Run `await buildRegionalRelease(nationalSample)` with the [builder](../ingest/regional-release.ts) and [local inputs](../ingest/national-sample.ts). This produces three dated and twelve strategy files in memory. The [private replay](../../audit/discovery/nationwide.mjs) adds Adelaide with 90 real source bindings. Keep this distinct from the smaller portable regression exercise below. No test approval or quote enters this national comparison. See the [evidence and worked prices](../../audit/regional/tariffs.md).

Use `resolveRegion` first. At 2250 ask about Ausgrid or Endeavour. At 2537 check the actual Essential service label. Only Standard has a comparison. When `choose-network` includes `confirmArea`, show that condition even for one candidate. At 6725 require confirmation of Broome town supply before passing Horizon Power as the choice. Outside the verified area show unsupported. Never silently select the first network.

For `comparison.coverage === 'strategy'`, read each version's checks, eligibility, timing and `day`. An inactive review leaves facts visible and the day null. An expired offer leaves current choices. At the exact review cutoff of 1 February 2027 UTC these examples need fresh review, independently of the seven-day source clock. The cutoff is a conservative local exercise deadline. It does not promise unchanged rates.

The [example](strategy-day.ts) holds residual usage fixed. Local hours partition the day at 09:00, 15:00 and 21:00. The three bands are comparison intervals even on flat tariffs. Display separate options for moving appliances, grid charging and using additional spare solar. A null action means the home cannot run the full example under its settings. A null amount means the relevant price is unsupported. No exports are valued. Use `priceBasis` before showing indicative daily purchases. Never turn these into seasonal costs, annual savings, permission or a switching recommendation.

### Regulatory rollover

For a current standing timer, read `regulation[key]` separately from the historical `datedExamples`. The [worker](rollover.ts) checks the local decision date, the whole effective day and the exact standing review. Missing entries offer no regulated entitlement. A held entry supplies a reason and null window. A conditional window supplies shared kWh and local hours. Confirm eligibility, remaining allowance, battery permission and any excess price independently.

After June 2027, `historicalExamples` marks the earlier period. An open-ended offer alone cannot renew it. The [controlled rehearsal](../../test/regional-refresh.mjs) supplies a synthetic `successors` entry for one exact key. This shape supports only the July 2027 to June 2028 period, the matching instrument, the same local hours and an explicitly reviewed daily quantity of at least 24 kWh. It requires a complete first day, an inclusive review start and exclusive expiry. Other structures need review before support. The local sample has no successor. The exercise establishes no real benefit.

### Build the local sample

Run `mise exec -- node audit/discovery/build-regions.mjs` from the root. The [reviewed sample](../ingest/regional-reviews.ts) uses fixed exercise dates. The [builder](../ingest/regional-release.ts) validates all files with the consumer and writes immutable `objects/<sha256>` under `.enket/p11a/sample/` before replacing `manifest.json`. Repeating the same inputs reuses verified bytes. The command builds only the three dated files. It never reads a household request, the journal, test approvals or a private capture. It cannot certify the source. Run the [private checks](../../TESTING.md#private-replays) before accepting changed evidence.

For the four-network exercise, `await sampleRelease(pilot)` passes the existing Adelaide projection to the same builder in memory. Keep corrections and the separate quote explicit in tests. For an addition within a supported shape, review the exact listing and detail, retain the original digest and add its projection with each authorised postcode key. Review geography separately. A code change is still needed for a new calculation or unsupported source shape.

### Adelaide evidence

Supply the [builder](../ingest/regional-release.ts) with the exact ordered Adelaide projection, one original detail SHA-256 per version in `sources`, and one [daily profile](adelaide.ts) per `daily-24kWh` version in `daily`. Exclude the supplementary quote from both arrays. Each archive key must equal SHA-256 of canonical JSON for `[scope, sourceDigest]` including endpoint, full ID, update, distributor and postcode. Keep source bytes and private decisions outside these inputs.

Supply `termsSha256` independently from the reviewed expectation. It is SHA-256 of canonical JSON for `[catalogueId, daily]`, where `catalogueId` hashes the ordered catalogue excluding that field. With bounded credit reviews use `[catalogueId, daily, creditReviews]` instead. With SA successors use `[catalogueId, daily, creditReviews, successors]`, including an empty credit array if needed. Freeze the expectation after source reconciliation. Never refresh it automatically from an incoming file. It binds even a withheld rate and all checks. The builder copies this commitment to the trusted manifest and separately hashes the UTF-8 transport bytes. The [consumer](adelaide.ts) checks both, source keys and chronology, then reconciles exact daily evidence with the household facts. Replacing both trust inputs can assert a different review. See [compatibility](../../DECISIONS.md#adelaide-compatibility).

The [synthetic addition](../../test/integration/home/adelaide.test.ts) preserves the general circuit and a 24 kWh conditional shared tier. Unknown noon revisions still fail the [direct pilot](compare.ts), which uses [frozen daily reviews](pilot-daily.ts). Both paths share the [household comparison](household.ts).

The [private preview](../ingest/managed.ts) supplies `releaseEvidence` for inspection. After reconciliation, include the exact `sources`, `observations` and `creditReviews` alongside the reviewed catalogue. Each correction needs one key, inclusive start, exclusive end and uncorrected credit. Known revocation or replacement can shorten the period. A later release must carry any replacement. The [resolver](validity.ts) restores the listing before filtering, pricing and selection outside that period. Annual estimates assume current terms continue. A review deadline does not establish a contractual end. `catalogueId` identifies the input projection. Keep file digest and decision time with the result. Replaying the inner pilot alone loses these bounds.

Use `assembleAdelaide(observedAt, rows, quote)` for familiar additions, revisions and withdrawals. Supply a fresh ordered array of `{ version, sourceSha256, daily? }` after checking the exact public projection. Omit withdrawn rows. Change the full key on a new scope or source. The returned object plus the separately reviewed `termsSha256` can be spread into the [regional builder](../ingest/regional-release.ts). Omit all SA inputs after withdrawing the last item. The `pilot` field retains the original catalogue shape and content identity for comparisons. Its extended membership is valid only inside the new envelope. Do not feed it to the direct pilot.

The [shared schemas](terms.ts) describe supported combinations. The original full Battery Rewards quote keeps its existing alias. For a revised or incomplete supplementary quote use SHA-256 of canonical JSON for its public terms excluding `key`. There is no source array entry or invented regulatory ID. [Worked revision](../../test/integration/home/adelaide.test.ts) · another 20¢ a day including GST adds $73 over 365 days. A saved original quote becomes unavailable.

A daily endpoint may be new. Supply an exact review even for familiar hours. The [daily checks](daily.ts) match the full revision before checking meters, dates, circuit count, charge window and excess. The [regional evidence schema](adelaide.ts) separates standing terms from market hypotheses, requires an explicit local clock review for fixed AEST and confines the Type 0 pricing exception to the supported Amber shape. Preserve conflicts even when an incentive disappears. The [frozen pilot](catalogue.ts) additionally checks its historic endpoint list.

Only use reviewed values within the [supported shapes](terms.ts). For example, a revised allowance can replace the Radian quantity but cannot change the weekend schedule. A larger verified Dodo daily quantity survives the regulated minimum. A controlled Dodo circuit cannot acquire an inline general allowance. Changed annual blocks still require identical prices before using one flat rate. Keep the original evidence privately and check example results before accepting the commitment.

### Historical allowance boundaries

The regional terms admit smaller daily tiers than the frozen pilot. With four identical 1 kWh heating hours and no battery, a 3 kWh FOUR4FREE tier leaves 1 kWh at the verified excess rate. At 17¢ this adds $0.187 including uplift. For ZEROHERO, only the three hours from noon enter that split, and only under the daily hypothesis. A 2 kWh tier leaves 1 kWh. Without its excess price the hold is `unknown-excess`. Without the daily tier it is `daily-tier-unconfirmed`. [SolarMax](solarmax.test.ts) prices the uncovered quantity on the selected clock. These are boundary examples, not revised retailer evidence.

The [Dodo adapter](../ingest/dodo.ts) supplies 24 kWh or null. The controlled circuit already holds a whole-home year. A smaller [regional tier](../../test/integration/home/regions.test.ts) can depend on the regulatory uplift after June. Hold that year as `solar-sharer-end` when a later sample uses more than the listed tier. Keep the seasonal examples on the decision date. Both reviewed circuit keys now appear separately in [regulation](rollover.ts). A reviewed successor updates only that dated timer, never the recurring prices or the other circuit.

A [partial export curve](crossover.ts) preserves priced points through the last supported tier with `active: null` when the selected sale would need an unknown tail. It supplies no price at that sale. A zero cap permits zero free charging on direct calculation. The frozen adjusted-offer schema still requires positive reviewed quantities or null.
