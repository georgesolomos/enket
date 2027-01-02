# Reproducing a direct Adelaide comparison

These are the [frozen pilot](README.md#compatibility) inputs and results.
Use the portable correction below to check that changing a credit
reprices the same revision. Then follow a
[saved plan](#exact-current-plan-and-savings)
through [filters](#import-and-circuit-filters),
[suggestions](#suggested-actions),
and [export break-even](#export-break-even).

## What changes when the Free 4 credit is corrected?

In the solar-only pilot, a stale credit leaves both general supply
estimates unresolved. Run this from the root to compare the original
with a **hypothetical** 1¢/kWh correction across all four versions.

The correction makes `OVO704473MRE26@EME` cheaper than `OVO704475MRE26@EME`
by $281.2106 a year, entirely in purchases. Both controlled-load versions
remain held. See the
[independent calculation](../../test/integration/offers/free4.test.ts).
The [prototype experiment](../../audit/p8b.md#reproduce-the-experiment)
uses a different starting assumption.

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

Run the portable [household](../../test/integration/home) and
[offer](../../test/integration/offers) tests with
`mise exec -- node --test test/integration/ingest/catalogue.test.ts "src/home/*.test.ts" "test/integration/{home,offers}/*.test.ts"`.

## Private build

**Does the listing describe this revision?** [observe](../ingest/credits.ts)
verifies the detail digest and [six identity fields](../ingest/source.ts).
Before applying defaults or testing coverage, `reconcile` checks the
offer type, full geography, and effective instants against both sources.

- Missing required evidence, disagreement, a one-sided end, or an invalid
  interval stops the build.
- When both sources omit the end, `effectiveTo: null` means no listed end.
  Keep valid intervals for replay. [compareHome](compare.ts) includes the
  start and excludes the end at decision time. See
  [Free 4 expiry](../../audit/sapn/revisions.md#listing-agreement).

**Does a correction apply?** Retain each credit slot and path, even when
the price is missing. Match exactly one flat RETAILER/OTHER kWh slot by
endpoint, ID, update, network, and postcode. A correction controls the
credit price and its dates. It cannot extend the offer or change a
government credit.

The test supplies active corrections on each build. Rebuilding with an
empty set restores the latest observations. For persisted decisions,
follow the [managed history](../../review/collector.md#managed-decisions) and
[regional release](regional.md#adelaide-evidence).

**What reaches the browser?** [buildCatalogue](../ingest/catalogue.ts)
projects explicit pilot selections into a [strict catalogue](catalogue.ts).
The version key binds scope and source bytes. Changing an effective price
can change the catalogue ID while leaving that key intact. Both ends
reject unexpected fields and incompatible rules. Use a trusted build.
Keep private captures, evidence paths, and the register out of the browser.

## Shared rules

The [pilot request](compare.ts) needs a decision instant, postcode, and
two ownership answers. Optional positive sizes go up to 100 in steps
of 0.01 kW or kWh. The
[national worker](../national/calculation.md#can-i-refill-or-export)
has different defaults.

Use the [fixed limits](README.md#compatibility) and the
[Adelaide demand and solar examples](../../design/prototype.md#suggested-days)
in local hours all week. A smaller inverter limits generation, charging,
discharge, and simultaneous sales. Grid charging stays conditional until
confirmed. Refusal stops free and paid refills. Fees, access, meter checks, and
permissions remain separate.

### How the pilot compares Free 4

The source zero tier has no stated volume. The pilot assumes a shared
24 kWh window from 11:00 to 15:00. Possible refills run 10:00–11:00,
15:00–16:00, and 04:00–06:00. Preserve household load and replace only
later purchases that cost more after storage losses.

Flat credits trigger no stored sales, so Balanced and Maximise earnings
coincide. This repeating balance assumes advance knowledge of the day.
Use [dispatch](../dispatch/README.md) for chronological feasibility.

[Filters](#import-and-circuit-filters) narrow suggestions. Every in-date
version stays inspectable. Compare annual costs first, then winter
general use within the same circuit type. Keep all exact ties. A
`review` result means there is no supported choice.

### How to read costs

Seasonal flows are daily AC kWh means. Costs are AUD per day or per
365-day example. Integer ratios preserve precision through ranking.
Results use decimal strings with at most 12 places.

- The illustrative 10% `archivedPurchaseUpliftPercent` applies to archived
  purchases and supply. The AGL quote includes GST. Credits get no uplift.
- Zero direct sales need no credit. Missing inputs hold dependent amounts.
  Separate controlled-load circuits stay unpriced.
- Future X assumes kWh for a missing purchase unit and uses its undated
  3¢ credit conditionally. Its listed end falls within 365 days, so the
  annual amount stays unavailable.

## Explaining the comparison

A client can explain the
[four journeys](../../test/historical-comparisons.md#p9-household-api-mapping) from
one local result. Use exact keys throughout. Never match by plan title.

**What can I inspect?** — Start with `coverage`, then `comparison.displayKeys`
and `explanations.tracks`. Only homes with solar get a sell track. Read
`assumptions.strategy` for the battery controls.

**Which version is this?** — `explanations.byKey[key]` gives the reviewed plan,
retailer, and name for each active recurring version, even the quote or a
filtered pin. Use `quote` for its exact key and `versions[key]` for archive
identities and terms. Check `reference` for an unavailable pin and branch
separately for dated or unsupported products.

**Why this plan?** — Read `filters.byKey` for each mismatch, `filters.groups`
for version selection, and `recommendations.candidates` for action, omission,
and
retention. No action confers permission.

**What helps in this season?** — The `summer`, and `winter` fields of each
explanation name a positive daily quantity on the corresponding seasonal row.
For example, read the quote’s `storedSolarKWh` in summer and SolarMax’s
`freeChargeKWh` in winter. Null means no highlight. Show the actual net status
and caveats independently. A possible credit can coexist with unpriced imports.

**Which option leads?** — Use `comparison.picks` and `barKeys`, even when
display order changes. Show savings only from an indicative
`reference.savingsAUD`. Use `crossovers` for the actual pair, seasonal lead, and
limits. Never derive a tariff, saving, or intersection from rounded display
values.

The highlights illustrate use. They do not decompose the price difference. The
client still needs wording, formatting, and interactions. The pilot lacks full
timeline bands, manual rates, and arbitrary scenario edits.

In [evaluateHome](household.ts), check `status: 'unsupported'` and branch on
`exampleKind` before reading seasonal flows.
[Charging](dated.md#daily-24-kwh-windows) uses named days,
[surplus](dated.md#covau-evmax) and
[tiered sales](recurring.md#flow-sale-comparisons) use January and June,
[linked sales](dated.md#keeping-or-selling-morning-solar) use June alone. Only
[seasonal timers](dated.md#engie-seasonal-timers) use an array. Read the quote
from `result.quote`.

## Exact current plan and savings

Pass `lookup: { planId: 'GLO1127666MRE2@EME', endpoint: 'globird' }` to find
active keys in `versions`, including excluded and controlled versions. Match
the full ID and any supplied endpoint exactly. `lookup` is null until requested
and empty on a miss. Searching leaves the pin unchanged.

Pass `facts.key` as `current` on each edit. Use `quote.facts.key` for
[Battery Rewards](recurring.md#agl-battery-rewards). Omitting `current` clears
`reference` to null. Changed source bytes need a new choice. A correction on
the same key changes the catalogue ID and reprices both sides. See
[identity checks](../../test/integration/home/reference.test.ts).

For an indicative pin, `reference.savingsAUD[alternativeKey]` subtracts the
other exact annual cost from the current one before rounding. Positive saves
money. `'0'` is a tie. All other complete examples count, even siblings outside
the filters. Missing keys have no comparison. Inspect `annualAUD.reasons`.

For `status: 'held'`, show `reference.reasons` and omit savings. In addition to
the plan's annual holds, a pin can be outside the pilot
(`unsupported-postcode`), absent from the release (`missing-revision`), or out
of date (`outside-effective-dates`). Unsure assumes no separate usage.
Answering Yes to controlled load holds the whole-home comparison even with a
general-use pin. The individual examples remain available for inspection.

With 10 kW solar and 32 kWh usable, pin standard ZEROHERO without controlled
load. On Balanced, SolarMax saves an indicative **$281.29/year** and Battery
Rewards **$33.07**. On Maximise earnings the summer sale rises from 8.25 to
16.5 kWh. Battery Rewards now saves **$296.27** against **$294.38** for
SolarMax.

Confirm the address quote, clock, export rights, and reward access before
relying on a $1.89 margin. With Happy Hour current, a possible $5.40 summer
credit still leaves adjusted imports and the offer end unresolved. See the
[four journeys and remaining gaps](../../test/historical-comparisons.md#p9-household-api-mapping).

### Four first visits at 883fd6d

**Which Free 4 version should I inspect first?** The
[mixed catalogue](../../test/integration/home/first-visit.test.ts) uses the
test-only credit correction. The annual pick compares general-use Free 4
versions only. The examples assume 10 kW of solar and 32 kWh of usable battery
capacity where owned. Both battery homes start on Balanced.
[Changing strategy](../../test/historical-comparisons.md#why-the-winter-choice-changes)
can reverse the winter choice. The [quote](recurring.md#agl-battery-rewards)
has separate equipment and access checks.

| Postcode 5000 | Free 4 pick | Free 4 annual estimate | AGL quote annual result | OVO standing Saturday refill |
| --- | --- | ---: | --- | ---: |
| Both systems | 704475 | $751.83 | $422.81 indicative | 9.3964 kWh |
| Battery only | 704475 | $1,008.20 | Check access without solar | 3.9 kWh |
| Solar only | 704473 | $2,478.41 | Requires a battery | 0 kWh |
| Neither | 704473 | $2,591.40 | Both holds | 0 kWh |

The [standing offer](dated.md#reviewed-daily-allowances) OVO1110158SRE3@EME
supports a conditional split on 12 June 2027 even with the excess price
missing. A zero refill can mean no battery or a grid veto.
[FREELUNCH](dated.md#freelunch-hours) withholds the split for all four homes
because its hours conflict. [Radian](dated.md#radian-weekends) has no Monday
window. No result establishes permission or a bill.

For the [step 4 comparison](../../ROADMAP.md#earlier-foundations), use
the [portable selections](../../test/fixtures/archived.ts) at `883fd6d` in
recurring, dated, and subscription order. Build with `[createCorrection()]`, the
separate `aglRewards()` quote and the
[fixed instant](../../test/fixtures/home.ts) `2026-12-26T05:17:00Z`.

Pass only that instant, postcode, and ownership answers. The four complete
`compareHome` results in table order, including all 48 keys per visit, had
SHA-256 `5f60436be956a7af2590832b12a9ec39a42d0d9a2b94692809b6beedddf78eec` over
UTF-8 `JSON.stringify(results)` before and after. This records equality for
that selection. Use the independent household tests for correctness.

## Import and circuit filters

[Filter](filters.ts) verified general imports by `usage` (`time-of-use` by
default, `single-rate` or `any`) and `circuit` (`unsure` by default, `yes` for
separate controlled load or `no`). Timed free hours count even with one paid
rate. Hot water on a separate circuit adds no battery access.

With both systems, single rate returns Future X Anytime, AGL Standing, and Happy
Hour FP11199047MRE2@EME despite its timed exports and unpriced imports. Adding
controlled load Yes leaves no recurring matches. Coverage remains.

Read the selections on `filters`. Each recurring version and quote reports
`usage`, `controlledLoad`, `freeHours`, `eveningBoost`, `vppParticipation` and
mismatch `reasons` under `filters.byKey[key]`. An empty list means a match.
Dated examples and subscriptions stay outside these filters.

- `not-shortlisted` — Shortlist is on and this exact key has no star. The
  current plan stays pinned.

- `usage` — The general import type differs. Check `usage` even if the purchase
  rate is missing.

- `circuit` — The circuit differs. Only the AGL quote reports
  `controlledLoad: null`. It describes general use and matches No or Unsure.
  Check separate terms for Yes.

- `no-free-hours` — The general import schedule has no free window.

- `uncertain-free-hours` — Check the hours with the retailer. The evidence
  cannot establish a free window or rule one out.

- `vpp-assumed-required` — A VPP mention remains unresolved or indicates
  compulsory membership. Check whether the household can take the plan without
  joining.

- `no-evening-boost` — The evening credit is equal to or below the daytime
  credit.

- `uncertain-evening-boost` — Check the prices, credit dates, and selected
  incentive. At least one rate is unresolved.

- `equipment-excluded` — Read the exact row's `exclusions` for missing
  equipment.

- `no-solar-or-battery-action` — As in the
  [prototype](../../design/prototype.md#why-these-plans-appear-by-default),
  omit Origin Battery Earner when the home has neither system. Access remains
  unconfirmed.

Use `filters.alternativeKeys` for matching versions in catalogue order, with
the quote last when it matches. Keep the
[current plan](#exact-current-plan-and-savings) separate even if it falls
outside the filters. The savings map still covers every comparable alternative.
A filter change alone never reprices a plan.

The Free 4 suggestion compares all matching Free 4 versions including current.
It can favour staying put.
[Worked checks](../../test/integration/home/filters.test.ts) cover search, an
empty intersection and restoring a pin through a strategy change.

### Listed free hours

`freeHoursOnly` matches `listed`.
[Flow 4Free](../../test/integration/offers/flow.test.ts) can match with a missing
hourly cap and a held refill. A complete positive import schedule gives
`absent` even on adjusted Happy Hour. Missing hours give `uncertain`. Check
clock, cap, excess, and charging permission separately.

### Evening boost

`eveningBoostOnly` requires `higher` at 19:00 than 13:00 on the Adelaide
decision date. Compare first tiers, including the selected ZEROHERO incentive
but excluding its reward. Equal or lower gives `not-higher`. An expired or
missing first price gives `uncertain`. SolarMax can match at 15¢ versus 5¢
while the [sale](sales.ts) still depends on tier order, losses, and permission.
Declining sales leaves the comparison intact.

### No VPP

`noVppOnly` excludes `assumed-required` under the
[VPP label rule](../../DECISIONS.md#uncertain-offers-and-control). Keep
`optional` for [standard ZEROHERO](recurring.md#standard-zerohero), `separate`
for the [quote](recurring.md#agl-battery-rewards) and `not-indicated` when
there is no evidence. Confirm control separately.
[ENGIE subscriptions](recurring.md#engie-battery-set--forget-extra) stay
outside recurring matches.

All three filters default off. Removing either system clears evening boost and
No VPP. The [filter cases](../../test/integration/home/filters.test.ts) and
[first visits](../../test/integration/home/first-visit.test.ts) show how to
restore filtered stars without changing the pin or the savings map.

### Which version to inspect first

Read `filters.groups` in catalogue order. Only groups with matches appear.
[Reviewed membership](../ingest/catalogue.ts) groups Happy Hour’s two import
variants. [EV versions](pilot-access.ts) have distinct groups, even under
identical titles. The quote stands alone.

- `versionKeys` includes all active siblings. `matchingKeys` includes matches
  only. Never transfer terms.
- `inspectKey` prefers a matching kept key, then automatic selection. With
  `unsure` prefer general supply even with held prices. Show a leading pin once
  and keep siblings inspectable.
- `automatic.key` and `automatic.basis` preserve the default. `catalogue` takes
  the first matching circuit. Only Free 4 compares unrounded `annual` then
  `winter` costs. Open the first tie and show all `free4.keys`. On `review`
  open the first matching circuit without a cost suggestion.

### Keeping a version and shortlisting

**Can I keep 704475 while testing Set and forget?** Pass its exact key in
`keptKeys`. With a battery alone,
[the kept version](../../test/integration/home/filters.test.ts) stays open even
when 704473 becomes cheaper. If 704473 is also current, the reference and the
automatic result now agree. The kept alternative still costs $18.08 more per
year. Remove its key from `keptKeys` to return to automatic selection.

- Pass at most one active kept key per plan. Conflicting choices fail even if
  filters hide one. Read `keptKey` beside `inspectKey` on a matching group.
  Changing the circuit to Yes hides a kept general version from matches.
  Returning to No restores it if the request retains that key.
- Pass independent `starredKeys` and set `shortlistOnly: true` to narrow
  matches to those revisions. Empty lists and `false` are the defaults. With
  both systems,
  [star the AGL quote and SolarMax](../../test/integration/home/first-visit.test.ts)
  and pin ZEROHERO. Only the two starred alternatives appear. The unstarred pin
  still supports savings.
- Read `filters.groupedAlternativeKeys` for one key per matching plan after
  removing the exact pin. If the selected version is current, no sibling
  automatically takes its place. `filters.alternativeKeys` still includes every
  matching alternative.
- `filters.retained` lists each kept or starred key once, including choices
  without a matching group. Check `matching`, `outside-filters` with reasons in
  `byKey`, or `unavailable` when the key is absent from active recurring
  results. A [changed capture](../../test/integration/home/reference.test.ts)
  needs a new choice.

The caller holds both lists locally and sends their current state on each
comparison. In the [design reference](../../design/household.html) from
`e4d50ff`, starring a non-current variant also keeps it. To reproduce that
click, include the key in both lists. When removing a star, release only a
choice made by that star. Choosing automatic can leave a star in place. The
engine receives no click history.

## Suggested actions

**Should I still look at Battery Rewards if I stop paid charging?** With a
battery alone, Balanced uses 11.2 kWh of paid daytime charging on the winter
example. Origin buys about 6.65 kWh overnight. Both need an access check. Set
and forget uses neither refill. Six time-of-use matches remain, with four
automatic suggestions.

With solar too, the peak periods still offer different ways to time demand.
[All 16 combinations](../../test/integration/home/recommendations.test.ts)
reproduce the
[action review](../../design/prototype.md#p8a3c-household-action-review).

Read `recommendations.candidates` for each inspected alternative in catalogue
order. Each has a reviewed retailer and name, an exact key, a conditional
action or an omission, and whether that key was kept or starred. Pair the
[action](actions.ts) with the version’s seasonal quantities, checks, and holds.

- A sale needs positive stored exports in at least one season. A ZEROHERO
  reward takes precedence only when the example earns one. A free window can
  help the house without charging the battery. Unknown flows have separate
  reasons. Suggestions to check terms or consider shifting demand promise no
  measured benefit.
- Happy Hour needs a sale. Flow 4Free needs a free import or sale. Without
  direct exports, Future X illustrates anytime use when both flat alternatives
  match. Annual holds alone never remove a useful action.
- `suggestedKeys` includes up to two useful actions per retailer and twelve
  overall. A capped plan retains its action and gets a limit reason.
  `visibleKeys` in the default suggested view also includes matching inspected
  choices and stars beyond these limits. Set `allMatches: true` to restore
  every candidate. Shortlist takes precedence and shows all matching starred
  groups. The exact pin stays separate.

## Picks and display order

- `comparison.comparableKeys` follows selection order, with an indicative
  reference first. Only visible alternatives with whole-home annual estimates
  join it. A winter-only result can guide version inspection but cannot win a
  seasonal comparison. With controlled load Yes the pilot has no whole-home
  picks.
- `picks` is null below two comparable rows. Otherwise read `annual`, `summer`,
  and `winter` for all tied keys in selection order. `annualGapAUD` gives the
  margin over second place, zero on an exact tie. `seasonalAdvantageAUD`
  compares the best year with using the two seasonal lows, before switching
  costs or access checks. Both use unrounded totals.
- `sort` defaults to `retailer`. Choose `name`, `annual`, `summer`, or `winter`
  to change only display order. [Ordering](ordering.ts) uses the requested
  period even on partial rows, missing amounts last and retailer then name for
  ties. `displayKeys` starts with the exact reference, including a held or
  unavailable pin. Unmatched kept plans in `outsideKeys` come last for
  inspection. `barKeys` follows display order for comparable rows only.

## Export break-even

**How much solar would I need to shift into the evening?**
[Select SolarMax and Battery Rewards](../../test/integration/home/crossover.test.ts)
with 10 kW of panels and 32 kWh usable storage. Before evening sales SolarMax
leads by about $1.588 per summer day. Each stored kWh sold earns 26¢ versus
15¢, and Battery Rewards gives up 1¢ versus 5¢ on the input.

Its relative gain is 11¢ plus 4¢ divided by 0.95² per kWh delivered. That
changes the lead around **10.29 kWh offered**. Balanced offers 8.25 kWh and
Maximise earnings offers 16.5. SolarMax leads across the winter range. Neither
plan has confirmed export permission.

Pass two distinct exact keys in `exportPair` or let `crossovers.pair` take the
first two `optionKeys` in comparison order. Only comparable annual rows with a
known daytime price qualify. A requested pair stays explicit if a filter or a
missing price removes a member. Check the key’s filter reasons, recommendation,
annual holds and direct rate. A price hold on current need not exclude two
other priced alternatives.

- Read `summer`, and `winter` separately. A held result gives a reason,
  including declined sales, Set and forget, missing equipment, insufficient
  spare solar, or different monthly limits. With a 5 kW inverter, fixed AEST can
  leave SolarMax 12 kWh of summer sale room versus 11 on the quote. A shared
  axis would misstate at least one active example.
- An indicative result gives `points` from zero to the priced limit and
  `active` at the chosen strategy. Each shows daily mean `offeredKWh`, the
  exact `leaderKey` (null for a tie), and `first` and `second` in pair order
  with `netAUD` and `soldKWh`. Flat plans keep direct exports. Never extend a
  line past the last point. A non-null `truncated` identifies the key and
  missing price beyond it.
- [The calculation](crossover.ts) uses the same fraction of each month’s
  physical surplus after household demand, reserve, and equipment limits.
  Purchases, discounts, and rewards stay fixed. The 10 kW inverter ceiling
  cannot exceed the pilot export limit, so all unused solar displaces direct
  exports when stored. Revisit this if those limits diverge. Reprice every
  reachable monthly tier using [the existing sale rule](sales.ts). Between
  adjacent boundaries costs are linear. `crossingsKWh` reports only changes of
  lead, including at a tier. An empty list can mean one leader or equal costs.
  Inspect the point leaders to tell which.
