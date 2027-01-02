# Reading a national result

**A visible plan can have a price without being open to this household.**
After a [successful visit](README.md#make-a-first-visit), check the
revision, the evidence for its price, and the conditions for switching
before showing a saving.

Use `c = response.result.comparison` and `order = c.comparison` below.
In the [fictional 5000 example](README.md#reproduce-the-reversal), nine
versions match the opening filters. Five can compete on annual cost.

| Question | Where to look |
| --- | --- |
| Did we find the exact offer? | [Versions, lookup, and retained keys](#find-a-saved-plan) |
| Why is the price missing? | [Supported amounts and holds](#why-can-i-see-a-timer-or-daily-price-but-no-yearly-saving) |
| Can the household switch? | [Access and ranking](#can-i-inspect-this-option-or-switch) |
| When would the battery run? | [Timeline and effort](#when-can-i-act) |
| Which version costs less? | [Pairs and bill references](#is-it-worth-switching) |

## Find a saved plan

Read `c.versions[key]` for an active local revision and
`response.result.sources[key]` for its source age. Search by full
`query.lookup.planId` and optional `endpoint`. Read the active keys
in `c.lookup`. Never transfer a saved choice by matching names.

| Field | Meaning |
| --- | --- |
| `order.matchingKeys` | Filtered rows in requested order. A matching current plan keeps its sorted position. |
| `order.displayKeys` | Active current plan first, even outside filters, followed by other matches. |
| `c.filters.retained` | Status for each starred or kept version. Avoid repeating the current plan when listing filtered choices. |
| `order.comparableKeys` | Eligible annual comparisons, cheapest first regardless of table sort. |

An absent key can be outside its effective dates, missing from the
selection, or on a supply without reviewed plans. Report a withdrawal
or replacement only with a [reviewed notice](compare.ts). Keep the
unavailable version identifiable until the household chooses another.

## Why can I see a timer or daily price but no yearly saving?

First distinguish an inspection-only listing from a reviewed version.

- **Listing.** Search `c.listings` by endpoint, full ID, or name. Retain
  dates, source observation, and circuit details. Without a reviewed key
  it cannot be pinned, starred, priced, or ranked. Show `c.gaps` on both
  layouts. Gaps cannot establish how many retailers serve an address.
- **Reviewed version.** Inspect `kind`, `status`, and `annualAUD`. Only
  `status: 'indicative'` on `annualAUD` supplies an annual `value`. A
  confirmed zero counts. For `held`, show the reasons and any supported
  hours, quantities, or components. A held year has no annual breakdown.

| Example | What remains useful |
| --- | --- |
| [3062, AusNet, battery only](../../test/helpers/australian-journeys.ts) | `datedExamples.june` has room for 13.3 kWh at 11:00–14:00 local. A conflicting price leaves `physical-only` and null `charging.conditional`. Even a priced timer remains a dated example. |
| [Circuit or fee gap](recurring.ts) | `missing-supply` means main supply. `missing-circuit-supply` means an extra circuit charge. An installation-dependent meter fee can also apply. |
| [Managed subscription](../ingest/managed-subscription.ts) | Apparent all-day zero purchases cannot establish free energy. Keep supply and export figures visible. Consent, filtering, or bill lookup cannot resolve the missing price. |

For automatic offers, `usageOnlyAUD` can preserve both seasons’ known
metered purchases including GST when specified fees, demand, discounts,
or export terms hold the net. It excludes supply, other charges, and
credits. Never use it for rankings or savings. An expired offer or
unsupported circuit cannot establish a full year of purchases. See the
[subscription review](../../audit/market/subscriptions.md) for how to
distinguish a monthly allowance from wholesale membership.

### Which dates count?

[Effective dates](compare.ts) determine which revisions can enter the
comparison at `query.at`. The start is inclusive and the end exclusive.
A decision before the review gives `review-inactive` and no timeline.
An older review alone does not disable editing.

The recurring `period` covers 365 local dates from the decision date,
including 29 February when it falls inside the period. Weight each month
by the dates present. Check the request before interpreting a short offer.

| Request | Treatment |
| --- | --- |
| Website opening and edits, `estimateAtListedRates: true` | Project an active schedule over the year. Extend only a credit covering the local decision date and a single active circuit rate ending with the offer. Keep missing charges unresolved. |
| Option omitted or false | The strict study requires offer coverage through the 365-day boundary and credit coverage when used. An `offer-end` hold can leave a priced seasonal day. |

Inspect `projectedEnds.offer` and `projectedEnds.credit` when present.
Keep original dates from `facts`. Never assume a successor rate or
extend sign-up. Unknown credit applicability holds affected exports.
For [missing feed-in tariffs](../../DECISIONS.md#which-charges-count),
the website values direct exports at zero only when the compiler records
`automatic.missingFeedInTariff`. The source must omit the tariff list
or supply an empty list without conflicting price terms. Older files
lack this evidence. Rebuild from source to distinguish missing tariffs
from unresolved ones. The sell rate stays unknown and the row’s checks
explain the estimate when solar flows out. This grants no stored sale.
Zero exports need no credit. See [boundary tests](compare.test.ts) and
the [listed-rate decision](../../DECISIONS.md#approximate-yearly-costs).

## Can I inspect this option or switch?

[Access](access.ts) separates equipment exclusions, outstanding checks,
owner questions, refusals, and ranking blocks. Read `exclusions`, `checks`,
`ownerQuestions`, `ownerConflicts`, and `blocks` independently. Equipment
exclusions withhold net prices while preserving supported components.
Both `ask` and `allow` leave contractual permissions unknown.

### Who can join?

The [compiler](../ingest/conditions.ts) records special barriers in
`signUp`. Reviewed [ordinary direct offers](../../audit/market/switching.md)
can rank with new-customer and channel checks visible. Confirm address,
meter, and returning-customer conditions. Unrecognised clauses need review.
Malformed eligibility can leave enrolment disputed.

`includeOffers` takes both `seniors` and `ev`, initially false. Each
scenario can satisfy its matching comparison condition. Other requirements
still apply. Neither a scenario nor a plan ID proves eligibility, unlocks
an unsupported rate, or grants control. See the [access cases](../../audit/market/eligibility.md).

### Narrow the table

All selected [filters](access.ts) must match.

| Field | Effect |
| --- | --- |
| `noVppOnly` | Exclude required or assumed compulsory VPP membership or retailer control. Optional participation can remain. [SA ZEROHERO](../../audit/market/incentives.md) still needs sign-up consent. A refusal blocks switching. |
| `freeHoursOnly` | Find a listed free window even if the battery is full. |
| `eveningBoostOnly` | Find evening export premiums. |
| `shortlistOnly` | Match exact starred versions. A star grants no access. |
| `usage` | Use the listed general Buy tariff where available. Unknown classifications remain under `any`. |
| `search` | A worker query filters by name, full ID, or endpoint. It can change the competing set. |

The [website search](../../site/ComparisonView.svelte) operates locally
on returned rows. Search, tab, and page changes leave picks intact.
The website starts with annual order. Omitting `sort` in the worker
selects ascending retailer order. Reverse `name`, `summer`, `winter`, or
`annual` with `descending: true`. Sort exact prices with missing amounts
last. Break price ties by retailer, name, then key.

### Decide what can win

Annual and seasonal picks require matching, unblocked recurring versions
with annual estimates. Separate circuits also require a supported whole
home calculation. A priced season alone can sort without winning.
`summerTie` and `winterTie` use the cheapest two in that season, which
may differ from the annual leaders.

A comparable current plan can win. A filtered one stays a reference.
`c.recommendations.suggestedKeys` excludes the pin and blocked offers.
Check annual comparability separately before promising a saving.

The [daily orders](compare.ts) compare fixed routines for the same
demand. Each omits unavailable prices for that routine. Keep days,
[isolated hours](shift.ts), and annual bills separate. A shift moves up
to 6 kWh subject to load and import limits. Missing units allow only a
conditional comparison. Demand charges can reverse an energy saving.

## When can I act?

Read the [timeline](timeline.ts) in `c.assumptions.zone` against the
[contract clock](calculation.md#which-clock-should-i-use). Check the
version’s permissions and `effort` even for occasional actions.

- `c.explanations.tracks` includes Buy, Charge with a battery, and Sell
  with panels. Bands give local `from` inclusive, `until` exclusive,
  AC `kWh`, and `priceAUDPerKWh`. An earlier end wraps past midnight.
  Null means unavailable or inapplicable. Zero is a known price or
  unused flow. A blank span supplies no price.
- Read listed Buy rates with `facts.purchaseGST` before discounts.
  `facts.pricingModel` distinguishes `SINGLE_RATE` and `TIME_OF_USE`
  independently of circuit type or merged bands. An all-day daily volume
  tier can be single rate. Incomplete all-day schedules can stay unclassified.
  A [quote label](../../site/ui/names.ts) cannot supply a missing rate.
- Recurring seasons show daily means. Dated bands show example intervals.
  Direct solar spans producing hours. Solar charging for household use
  can extend past 16:00. `storedSaleInputKWh` separates energy stored for
  sale. Check shared limits and excess before acting on a first rate.
- For dated plans use `currentTimer` for today and compare `listedLocal`
  with the January and June examples. Missing yield or infeasible imports
  can leave hours without quantities. Keep listing gaps visible even if
  a separate determination supports a zero price.
- A [fixed routine](calculation.md#comparing-fixed-routines) can be
  available as a hypothetical alternative even when the selected preset
  skips it. Read its own price basis. Never add alternatives together.

## Is it worth switching?

Read `annualAUD.value` for the net in dollars. Negative means a credit.
Use the worker’s [exact differences](difference.ts) before display rounding.

| Field | First cost minus second cost |
| --- | --- |
| `order.leadingPair` | Cheapest comparable plan minus runner-up. The first key remains stable on an exact tie. |
| `order.selectedPair` | The two distinct `exportPair` keys in supplied order. Defaults to the leading pair. An unsupported pair is held. |
| `c.reference.differences[key]` | Current bill minus eligible alternative. Positive `differenceAUD` means the alternative saves money. Read only keys present in `savingsAUD`. |

Summer and winter differences are **season totals**. Use `cheaperKey`,
`tie`, and `seasonalTradeOff` even when prices round alike. A reversal
does not guarantee a household can switch twice.

`closeThresholdAUD` accepts nonnegative dollars to cents. The absolute
annual gap must be strictly below the threshold, initially $50. Zero
disables the label but preserves ties. Closeness cannot rank plans or
measure confidence. See the [two $50 rules](../../DECISIONS.md#what-does-50-a-year-mean).

`order.eveningChange` can identify a cheaper alternative and `savingAUD`
under [different evening use](calculation.md#close-battery-choices).
It leaves picks and savings unchanged. Silence can mean the check was
unavailable. Likewise, a held [export curve](calculation.md#how-much-would-change-the-leader)
can coexist with a supported annual difference.

## Local edits and household prices

Choose one reference. Both use the same demand as the candidates.

- **Exact version.** Set `current` to its key. A supported closed,
  disputed, or restricted current bill can supply differences and an
  explicit pair for inspection. Ignore only those joining blocks for
  the reference. Refusals, incompatible equipment, missing versions,
  and circuit mismatches still matter. A restricted destination cannot
  earn switching savings.
- **[Manual bill](manual.test.ts).** Supply `manual` with name, postcode,
  distributor, GST-inclusive `supplyAUD` per day, and positive
  `usageAUDPerKWh`. Omitted `directAUDPerKWh` holds exporting days.
  Explicit zero prices them. Use `periods.buy` and `periods.sell` for
  exceptions with `from`, `until`, `price`, and `days` (daily, weekdays,
  or weekends). For a capped period supply its allowance and excess price.
  The editor excludes seasonal dates, stored sales, demand fees, controlled
  load, and incentives. Changing supply holds the reference. It never
  enters the catalogue, picks, or stored-sale pairs.
