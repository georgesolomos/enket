# Reading a national result

After a [successful visit](README.md#make-a-first-visit), check what
the exact revision supports. An open charging window, a priced day,
and an offer the household can switch to are separate findings.

## Why can I see a timer or daily price but no yearly saving?

- [3062, AusNet, battery only](../../test/helpers/australian-journeys.ts) —
  After network confirmation, `datedExamples.june` gives physical room for 13.3 kWh
  of input at 11:00–14:00 local. [timerDay](timer.ts) returns `physical-only` with
  `conflicting-price` and a null `charging.conditional`. Even a priced timer
  would still be a `dated-example`.

- [SHORT](compare.test.ts) — The website compares an active short
  offer over 365 days at listed rates. A date-bounded study can still
  report `offer-end` and show the supported winter day separately.

- [Older review](compare.ts) — Applicable prices, actions, and exact references
  remain available with the original source age. A historical query before the
  review cannot use future evidence.

## Can I inspect this option or switch?

The [comparison](compare.ts) evaluates each active revision before applying
filters. Inspect `checks`, `exclusions`, `ownerQuestions`, `ownerConflicts`,
and `blocks` separately. Equipment can fit even when the owner declines a
requirement. Both `ask` and `allow` leave permissions unknown.

### Who can join?

The [compiler](../ingest/conditions.ts) records additional joining
barriers in `signUp`. Reviewed [direct switches](../../audit/market/switching.md)
keep new customer and joining channel conditions in `checks`. They
can rank without proving that an existing or returning customer can
join. Address and meter checks still apply. An unrecognised clause
stays under review. Malformed eligibility leaves enrolment disputed.

[Access](access.ts) checks every term. The optional `includeOffers`
request contains two booleans, `seniors` and `ev`, both false by
default. These scenarios change ranking only. They cannot remove a
purchase requirement, approve a rate, answer an equipment question,
or authorise control. Keep special rates with unresolved evidence
out of the calculation even when the household supplies a plan ID.

A restricted row can still have an indicative price. Inspect it or use
its exact revision as the current bill. [References](compare.ts) ignore
joining blocks for that bill only. Keep other blocks, including a
mismatched circuit or a refusal. No restricted destination appears in
switching savings. Check the [worked examples](../../audit/market/eligibility.md).

### Find a saved plan

Within `result.comparison`, use the exact version keys to read `versions`.

- `comparison.matchingKeys` — Visible rows in table order, including a matching
  current plan in its normal position.

- `comparison.displayKeys` — The active current plan first, even outside the
  filters, then the other matches.

- `filters.retained` — Status for every starred or kept key. When listing
  filtered choices separately, skip the current plan.

Keep lookup separate. Saving a version cannot override a refusal or
restore a filtered alternative. A withdrawal or replacement needs an
explicit reviewed notice.

### Narrow the table

All selected quick filters must match.

- `noVppOnly` excludes offers where virtual power plant (VPP) membership
  or retailer control is required or assumed required. Optional participation
  still matches. Willingness and permissions stay unchanged. The
  [SA ZEROHERO estimates](../../audit/market/incentives.md) require
  solar and a battery. The sign-up checkbox needs confirmation even
  when connection is optional. Declining VPP consent blocks switching.
- `freeHoursOnly` finds a listed free window even if the battery is full.
- `eveningBoostOnly` finds evening premiums.
- `shortlistOnly` matches exact starred versions.

The table starts with `sort: "annual"`. Omitting `sort` selects retailer
order. Use `descending: true` to reverse `name`, `summer`, `winter`, or
`annual`. Retailer order stays ascending. Prices sort by exact cost,
with missing values last. Retailer and name sorts use each other as the
second field. Equal costs resolve by retailer, name, and exact key.

The [website list](../../design/comparison.md#browsing-plans)
uses the worker’s full ordering. Search, the active tab, and the number
of rows shown leave the picks unchanged. The displayed order can
include plans without a yearly estimate.

### Decide what can win

[Equipment exclusions](access.ts) withhold annual and seasonal net costs,
including exact amounts. Components and actions remain inspectable.
An annual hold alone, such as a missing separate circuit, can leave a seasonal
amount available for sorting.

Annual picks, seasonal picks, and the default chart pair all require
matching, unblocked recurring rows with annual estimates. A matching
current plan can win. A filtered one stays a reference only. `summerTie`
and `winterTie` use each season’s two lowest exact costs. Changing the
table order cannot decide a tie.

**Switching still needs confirmation.** The worker never suggests the
current plan, a refused requirement, a closed offer, or a disputed
enrolment. Positive savings favour the matching alternative.

A closed or disputed current plan with supported costs can still supply
savings and an explicit `exportPair` for inspection. Refused requirements,
incompatible equipment, a missing or expired version, and unsupported
controlled load still block comparison. Refusing stored sales blocks
the sale curve even if direct exports alone support an annual result.

The daily orders compare identical general-use loads before and after shifting.
Each order omits only the prices held for that routine among the matching,
unblocked examples. No ranking crosses the boundary between a recurring bill,
an example day, and [isolated hours](shift.ts). An hourly comparison moves up
to 6 kWh, limited by residual evening demand and the import connection.

A missing unit permits only a conditional comparison of listed numbers. A
demand charge can reverse an energy saving. Neither the house nor the battery
gets an unlimited free allowance.

[Reviewed terms](terms.ts) must state whether an export price covers the
revision or has local dates. A null applicability holds a positive sale.
Without exports the credit is zero. Both opening and edited website
requests set `estimateAtListedRates` to true. An active offer can
then contribute a full year at today's schedule. Repeat only a credit
covering the local decision date, and only a single current circuit
ending with the offer. Use those rates for dispatch, comparisons,
and savings. `projectedEnds` identifies the affected offer or credit.
Read its original dates from `facts`. No new permission follows.
Omitting the option retains the date-bounded assessment used by
the private coverage ledger. Use the current timer separately from January and June
examples after a regulatory cutoff. Reject an unrecognised release or changed
scope and keep the last compatible comparison.

## When can I act?

Check the [contract clock](calculation.md#which-clock-should-i-use) before
turning a listed hour into a timer.

Read each version's [timeline](timeline.ts) in `assumptions.zone` with its own
`checks`, `blocks`, `ownerQuestions`, `ownerConflicts`, permissions, and annual
status. The shared assumptions give connection and inverter kW, reserve and
capacity kWh, willingness, and the monthly yield profile. A rate or a nonzero
flow never confirms access. A query before the review has no timeline for that
version. An empty span says nothing about prices there.

- `explanations.tracks` lists buy, charge where a battery is installed, and
  sell where panels are installed. Use the band's track and action, half-open
  local `from` and `until`, AC `kWh`, and `priceAUDPerKWh`. An earlier end
  wraps to the next day. Null means unavailable or inapplicable. Zero means a
  known price or no modelled flow. A tier's first kWh is daily. A shared tier
  covers house and charging together, house first. Read excess house use
  separately. Never extend a first rate across an unknown tail.
- For recurring offers, optional `facts.pricingModel` identifies the
  listed general tariff. The [compiler](../ingest/compile.ts) keeps
  `SINGLE_RATE` or `TIME_OF_USE` separately from controlled load. Equal
  rates can share a band without changing that classification.
  [Reviewed offers](../ingest/market.ts) retain their prices and take
  the general tariff from the matching source revision on that network.
  Missing metadata, including flexible models and earlier files, leaves
  the listed type unknown. The [quote label](../../site/ui/names.ts)
  describes estimated timed purchases separately. Never infer the tariff
  from the band count or use the label to price a missing interval.
- [Usage filtering](access.ts) prefers the listed general tariff to the
  price pattern. When only a schedule is available, an all-day daily
  volume step with a known price fits Single rate. An incomplete,
  seasonal, or weekday-only all-day schedule without a listed type
  remains available under All rates.
- Summer (October–March) and winter (April–September) show mean daily flows. A
  dated timeline shows actual example intervals. An undated timeline summarises
  repeating bands. Use `facts.purchaseGST` for listed buy rates, before payment
  discounts. A noon allowance leaves the preceding hour at shoulder. Paid
  charging follows the lowest supported prices before the evening. Zero
  charging shows an unused slot. The direct solar band spans the first through
  last producing hours in that season. The solar charging band spans the hours
  used for household storage, which can extend past 16:00. Solar for the house
  excludes the input to stored sales, given separately in `storedSaleInputKWh`.
  The 18–21 sale has its own tier and tail. A sale may be useful even with a
  purchase hold.
- Current and dated January and June periods use the applicable local window.
  Compare with the source's converted `listedLocal`. The opening and noon
  timers are alternatives. A physical-only band gives no priced allowance.
  Missing yield or infeasible imports leave confirmed hours but withhold
  quantities. Keep each period's gaps, including the missing listing unit even
  when a local determination independently supports zero.
- Example periods are either isolated raw energy components on a date or fixed
  residual purchases including GST. Use each routine’s own price basis.
  Appliance moves, spare solar, and grid refills are separate alternatives. The
  09–15 envelope includes three hours for the house. A fixed what-if action can
  be available under a preset that would skip it. Do not add it to the selected
  routine.

[Worked demand and solar reversals](../../audit/national/annual.md#local-actions)
exercise offline changes without a bill upload.

## Is it worth switching?

The recurring `period` spans 365 local dates from the decision date, inclusive.
Weights follow the actual months in this period, including 29 February.
Internal review dates do not shorten the year or disable offline edits. The
offer must still cover 365 days from the decision instant, and a credit must
apply when used.

See [the annual assumption](../../DECISIONS.md#approximate-yearly-costs). These
are illustrations with the same price rules throughout the year, including any
timed and seasonal exceptions. For seasonal results read `effort` alongside
quantities. Even occasional paid or free refills, stored sales, or rewards for
avoiding evening imports can require a timer or monitoring.

Payment discounts depend on the selected payment settings. Confirm the meter,
participation, control, and export conditions before relying on the price.

On recurring rows, [`annualBreakdownAUD`](recurring.ts) reports unsigned annual
amounts for a supported year. Supply and purchases include applicable GST.
Their sum is `gross`, before subtracting `discount`, `exports`, and `reward`. A
held year returns `null` for the breakdown. Inspect the offer terms to
distinguish an absent benefit from a zero deduction. Use `annualAUD` for the
net and the worker’s differences for comparisons. Display rounding can leave a
cent between the lines and total.

Use [annual gaps](difference.ts) for three separate questions.

- `comparison.leadingPair` compares the two cheapest comparable keys, in
  ranking order. The first remains the stable pick on an exact tie.
- `comparison.selectedPair` follows `exportPair` in the supplied order,
  defaulting to the leading pair. The annual comparison can stand even when the
  export curve is unavailable. An unsupported pair stays held.
- `reference.differences[key]` compares the current pin with that eligible
  alternative. It preserves the sign of `savingsAUD[key]`. A positive amount
  favours the alternative. Only compare keys present in the map.

In each case `differenceAUD` subtracts the second cost from the first. Summer
and winter differences use **totals** for the months in that period. Use
`cheaperKey`, `tie`, and `seasonalTradeOff` even if two amounts round alike. A
change of seasonal leader assumes no right to switch midyear. Use `crossovers`
to see what an achievable change in daily stored sales could do. Keep the full
tied interval.

`closeThresholdAUD` accepts nonnegative dollars to cents, default 50. The
absolute annual difference must be **strictly below** that threshold before
rounding. Zero disables the label, preserving exact ties. Never use the
threshold to rank, establish eligibility, or infer confidence. See
[matched errors and boundary examples](../../audit/national/annual.md).

For close battery offers, optional `comparison.eveningChange` gives the
alternative key and `savingAUD` when [varying evening heating and cooling](calculation.md#close-battery-choices)
changes the leader. It leaves the original order and bill differences
intact. Missing results include cases outside the sensitivity check.

## Local edits and household prices

A whole `saleSharePercent` overrides the 50% or 100% example until cleared. Set
and forget and a sale veto still offer nothing. `rewardPercent` tests the
percentage of qualifying daily rewards paid by exact key, including zero.
For SA ZEROHERO the hourly import test runs before this adjustment. Neither
grants permission. The optional `usage` filter compares reviewed general
purchases only. Unknown units stay in Any. Circuit conflicts remain
inspectable.

Use either an exact `current` or a `manual` household reference. The latter
needs the local postcode and distributor, GST-inclusive daily supply in AUD,
and a positive ordinary import rate in AUD/kWh. Use `periods.buy` and
`periods.sell` for exceptions with `from`, `until`, `price`, and `days` (daily,
weekdays, or weekends). Without an exception, the ordinary rate and optional
direct credit apply. A missing direct credit holds exporting days. Explicit
zero prices them. See [manual checks](manual.test.ts). The editor supports a
single allowance and explicit excess price per period. It excludes seasonal
dates, stored sales, demand fees, controlled load, and incentives. The
[worker](compare.ts) computes seasonal means and differences against comparable
offers, keeping the household out of the catalogue, picks, and stored-sale
pairs. Moving supply holds this reference.
