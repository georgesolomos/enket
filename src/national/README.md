# National household comparison

Use this guide to call the **`regional-8` worker** and explain its reply. The [private website](../../audit/market/website.md) illustrates annual comparisons with real offers. The [original twelve](../../audit/national/editions.md#regional-measures) still test conditional actions without yearly totals. The prices in the [runnable walkthrough](../../ARCHITECTURE.md#trace-a-comparison) and tests below use synthetic offers. For older results use the [Adelaide and regional-5 guide](../home/README.md).

[First visit](#make-a-first-visit) · [Recovery](#what-happens-if-an-update-stalls) · [Energy limits](#can-i-refill-or-export) · [Local times](#which-clock-should-i-use) · [Access](#can-i-inspect-this-option-or-switch) · [Timeline](#when-can-i-act) · [Savings](#is-it-worth-switching)

## Make a first visit

Send the [worker](worker.ts) a message like this [fixture visit](../../test/helpers/australian-journeys.ts). In the application supply the current instant on every edit. Ask the household only for postcode and ownership to begin.

```js
const query = {
  at: '2026-12-29T04:00:00Z',
  home: { postcode: '5000', solar: true, battery: true },
}
worker.postMessage({ id: crypto.randomUUID(), staticVisit: { query, refresh: true } })
```

Read the matching [reply](worker.ts) in this order.

1. **Can the worker compare this supply?** Handle [errors](#what-happens-if-an-update-stalls)
   first. Read `route`, `freshness`, `attribution`, and `coverage` even when
   `result` is null. For `choose-network`, show all candidates. Refresh
   with the exact `choice`. Confirm any town condition explicitly, even
   for one distributor. Clear a mismatched answer.
2. **Which version is this?** For a loaded result, let
   `c = result.comparison`. Follow `c.comparison.matchingKeys` into
   `c.versions[key]` for each row and `result.sources[key]` for its age.
   For lookup, send the full `planId` and optional `endpoint` in
   `query.lookup`. Read the active keys in `c.lookup`.
3. **What can the home do?** Read the row’s `kind`, `status`, [timeline](#when-can-i-act),
   and [access checks](access.ts). Only `annualAUD.status: 'indicative'`
   supplies a yearly `value`. For `held`, show the `reasons` and any
   supported quantities. A confirmed zero is still a result.
4. **What changed?** Send the complete [query](request.ts) to the same
   worker with `refresh: false` and the confirmed choice. Retain the exact
   `current`, `starredKeys`, and `keptKeys`. A name cannot restore a key.
   Only a refresh can fetch another network file.

**Unreviewed listings.** Show [private inventory](../../audit/market/website.md)
entries in `c.listings` separately, including separate circuits. Search by
endpoint, full ID, or name. Retain the update and source observation.
Without a reviewed key, a listing cannot be pinned, shortlisted, priced,
or recommended. Show `c.gaps` beside limited routines. A review gap says
nothing about how many retailers serve that address.

### Why can I see a timer or daily price but no yearly saving?

| Example | What survives | Why the year is held |
| --- | --- | --- |
| [3062, AusNet, battery only](../../test/helpers/australian-journeys.ts) | After network confirmation, `datedExamples.june` gives 13.3 kWh of useful input at 11:00–14:00 local. | [timerDay](timer.ts) returns `physical-only` with `conflicting-price` and a null `charging.conditional`. Even a priced timer would still be a `dated-example`. |
| [SHORT](compare.test.ts) | A supported winter day sorts first. | The offer ends on 1 January 2027. [Recurring costs](recurring.ts) return `offer-end`. The plan cannot win even the winter pick because picks require a comparable year. |
| [Older review](compare.ts) | Applicable prices, actions, and exact references remain available with the original source age. | A historical query before the review cannot use future evidence. |

## What happens if an update stalls?

The worker validates the entire message before downloading. Supply a
boolean `refresh` and, when needed, a distributor name or an exact
`{ distributor, confirmArea }` as `choice`. Invalid edits fail even if
the route is unavailable or the device clock is behind generation.

Use a new UUIDv4 per visit. A newer visit cancels an unfinished refresh,
even for an offline edit. Superseded visits receive no reply. Accept only
the latest matching ID.

| Reply | What to do |
| --- | --- |
| `{ id, response }` | Check the route and clock before reading the result. A valid response can have a null result. |
| `{ id, error }` | Distinguish `input`, `download` (including verification), and `comparison`. No URL or validation detail is returned. |
| Untagged call | Legacy callers receive the response directly or `{ failed: true }`. |

After a failure, send a valid request with `refresh: false` to the same
[session](snapshot.ts). The previous snapshot and network file can be
reused only as a pair. After a new prompt, both routes must agree on
the distributor and town condition. Verified loss of coverage clears
the fallback. Without a compatible pair, show the gap or initial failure.

**Trace a saved plan.** The [portability test](../../test/integration/home/portability.test.ts) runs [this sequence](../../test/helpers/portability.ts) through the same session as the worker.

1. A reviewed addition saves $40.15 a year in this example. A rehashed replacement fails review.
2. Retry offline with the added key pinned and starred. Setting the export limit to zero changes the flows. The pin remains the annual pick in this fixture.
3. A later verified withdrawal changes `reference.reasons` to `['withdrawn']` and the retained star’s status to `withdrawn`. [Selection](compare.ts) keeps the old key unavailable. Never assign it to the next pick.

The [static session](../static.ts) allows 15 seconds for the whole refresh, 4 KiB for the pointer and 4 MiB per snapshot or regional file. It checks declared lengths and counts streamed bytes after HTTP decoding, including when a length is absent. These provisional limits allow headroom above [measured samples](../../audit/regional/browser.md#bytes). They are local safeguards pending hosted tests.

Supply the current instant on each edit. Show the actual snapshot, `freshness.ageMs`, and each source's age and failure flag. The [maintenance policy](../../DECISIONS.md#catalogue-maintenance) sets no maximum age. The national `stale` flag signals an unusable timestamp or a failed check. The old `reviewAfter` and row `expiresAt` fields are optional metadata. If the clock is behind generation, the age and comparison are null and `clockBehind` is true. A fast clock can reach real offer ends early. Offline there is no independent clock or way to learn of a later withdrawal.

## Can I refill or export?

[Start](request.ts) with a postcode and two ownership answers. Balanced, 10 kW of panels and 32 kWh usable apply where installed. The export limit and shared inverter each default to 10 kW. Leave the whole-home import limit blank unless known. An explicit limit, including zero, covers the house and battery together. Inverter power, usable storage and tariff allowances still apply when it is blank. Missing site yield holds solar-dependent amounts until supplied. An edit in kWh/kW/day replaces all twelve daily means.

The default reserve tracks 10% of usable capacity. A 32 kWh battery protects 3.2 kWh, leaving 28.8 kWh in storage or 27.36 kWh delivered after discharge losses. A household can enter a different floor in kWh, including zero. [Access](access.ts) and energy balance use the same resolved settings. A fully reserved battery or zero inverter rules out compulsory grid charging and stored sales. Zero imports rule out charging from the grid and zero exports rule out selling. Only an explicit solar requirement excludes a battery-only home on that ground. The illustration can have no spare solar to sell even when equipment fits. Willingness leaves contractual permissions unknown.

### Recurring purchases and sales

The [request](request.ts) accepts `summerSolarPercent` for October–March and `winterSolarPercent` for April–September. Both start at 100. Scale each month independently by 0–150%, rounding to the nearest 0.01 kWh/kW/day (half up) and limiting yield to 24. The base is either the local profile or an explicit constant daily yield. Missing generation stays unknown. Solar adjustments leave the hourly distribution intact. A home without panels produces zero.

The summer midday and overnight edits affect the recurring comparison and household rates. [Standalone timers](#charging-on-a-specific-date) still isolate one midday load. [Fixed residual examples](#comparing-fixed-routines) retain their separate hours and quantities.

The [example day](day.ts) uses the [monthly hourly shares](../../design/README.md#hourly-solar-guide) of the site's named city. An edited daily yield keeps that timing. Clip generation at the inverter and meet coincident demand first. [Example use](usage.ts) starts with [regional totals](../../audit/market/household-use.md#starting-amounts) from 11–15, 8 kWh from 16–20, and 4 kWh from midnight to 04. Only a reviewed site can supply `usageRegion`. When absent, midday defaults to 4 kWh in summer or 18.8 kWh in winter. Both midday inputs stay optional until the site resolves. Each explicit edit overrides only its season, including zero. The comparison concentrates daily demand in those three windows. These are household loads before solar, battery charging and losses. No other hours add demand. `heatingKW` is the average total winter midday load over four hours, including other appliances. `summerMiddayKWh`, `eveningKWh` and `overnightKWh` are totals in kWh. Changing the overnight quantity retains the same total across short and long clock nights. Plan refills against the remaining demand. Spare solar can charge the battery throughout the day. Keep enough for later use first. Only store additional energy for an eligible sale that beats the lost export credit after losses. Export remaining surplus directly within the limit. Balanced offers half the available stored solar output. Maximising offers all. Set and forget or a stored sale veto offers none. A zero export connection also stops direct exports.

[Selected price observations](purchases.ts) and full [dated schedules](#dated-tariff-schedules) feed one calculation. Missing hours stay unknown. A sampled export price covers only 08–16 unless the terms explicitly establish an all-day direct credit. Full schedules supply their own defaults and exceptions. The example gives the home first use of a shared allowance. A noon start leaves the preceding hour at the shoulder rate. A grid charging veto stops both free and paid charging. Declining free charging alone leaves paid replenishment available. The separate [free-hours-only choice](../../design/eucalyptus.md#battery-preferences) sets `home.freeCharging` to `only`. Keep eligible zero-price refills within the remaining allowance. Skip paid refills, including the separate [fixed midday example](strategy.ts) where the price is positive or unverified. A disputed window still shows physical room only. The setting leaves the sale strategy and direct solar exports independent. Costs exceeding the import limit stay held. A [crossover](crossover.ts) varies the share of spare solar under the fixed sale terms. The curve is unavailable for general schedules with different opportunities. Annual amounts and exact gaps remain independent.

### How much would change the leader?

Use `leaderAtZero` even for a range with no crossing. Use the curve’s `ties` for all equalities in mean daily kWh offered. Each has inclusive `fromKWh` and `throughKWh`, the cheaper key on either side (`leaderBefore`, `leaderAfter`) and `reversal`. A null leader means the range ends there. `crossingsKWh` lists isolated reversals only. In the [two-tier example](crossover.test.ts), A costs $1 a day and B $1.10 before sales. B catches up at 1 kWh by paying 20¢ against 10¢. Both pay 10¢ on the next kWh. B then pays 10¢ against 5¢, leading by 66.8¢ at 15.36 kWh. A tie at the limit alone cannot show a change of leader.

### Charging on a specific date

[Timers](timer.ts) isolate the same heating load in January and June. Only 10:00–16:00 local is modelled. Count grid demand over the entire window, then compare charging from the opening with charging from noon or the opening, whichever comes later. The later start never releases the house share. A disputed price supports physical room alone. A missing allowance leaves the split unknown.

In the [Eucla example](timer.test.ts), noon–15:00 AEST becomes 10:45–13:45 local. On a 6 kW connection, heating at 3 kW from 11:00 uses 8.25 kWh. Starting at 10:45 leaves 1.5 + 8.25 = 9.75 kWh for charging, compared with 5.25 kWh from noon. A 12 kWh tier leaves only 3.75 kWh for either timer.

There is no modelled house load from 10:00–11:00 or 15:00–16:00. Even 10 W of solar is surplus there and precludes a simultaneous grid refill. In the 10:00–14:00 small-panel example this leaves 3 × 3.015 = 9.045 kWh of room. Zero yield restores the morning hour. In that fixed test profile only, April–September generation ends at 15:00. On 1 April in Sydney, a 12:00–15:00 AEST listing still reaches 16:00 local. The last hour can then contribute 6 kWh even with morning surplus. An individual inverter may behave differently.

### Comparing fixed routines

[Strategy examples](strategy.ts) use residual imports of 2, 8 and 4 kWh over 09–15, 15–21 and 21–09. Keep three midday hours for the house and three for shifting appliances or a 2 kW refill. The 6 kWh refill needs 5.70 kWh above reserve and replaces 5.415 kWh in the evening. A smaller load can still move directly. Spare solar assumes six additional kWh otherwise curtailed. These mutually exclusive alternatives are hypothetical. They do not predict available production, authorise a timer or establish a yearly bill.

Read `unchangedPriceBasis` alongside `unchangedAUD` and each alternative’s `priceBasis` alongside `purchasesAUD`. A null option means the refill is unavailable. An available routine can still lack a price because of an unknown unit or an import limit. The day summary is `mixed` when labels differ. In the [1 kW example](strategy.test.ts), 8 kWh cannot fit into six evening hours. Moving 3 kWh leaves 5 kWh in the evening and raises midday imports to 5 kWh. With $1 supply, 20¢ midday and overnight and 40¢ in the evening, the shifted day costs $4.80. The separate spare-solar day costs $3.234 if those 6 kWh would otherwise be curtailed.

## Which clock should I use?

Read `listedLocal` as the source hours converted to the site clock. For a conditional refill use `charging.from` through `charging.until`, or `noonTimer.start` through the same end. A [complete contract date](../calendar.ts) must fit the exact revision on both the listed and applicable local clocks. A converted endpoint carries its own date if it differs from the contract date. No overnight charging bands are supported.

- **Victorian Midday Power Saver** · The [AusNet review](../../audit/discovery/regional.md#ausnet-services-electricity) supports three ordered AEST seasons in the dated row’s `from` field. Each has inclusive month-day bounds and a start. January–April and October–December start at 10:00, May–September at 11:00. All end at 14:00. In Melbourne this gives 11:00–15:00 in January, 10:00–14:00 on 30 April and 11:00–14:00 on 1 May. The [independent standing benefit](https://www.energy.vic.gov.au/__data/assets/pdf_file/0035/802979/Victoria-Government-Gazette_8-September-2026.pdf) supports only 11:00–14:00 local here, from 1 October 2026 through 30 June 2027. Keep the missing listing unit visible. The extra hour needs its own evidence.
- **Solar Sharer** · Apply the [reviewed local hours](../../audit/sapn/solar-sharer.md#regulated-solar-sharer-evidence) from 1 July 2026 through 30 June 2027. The [AER explanation](https://www.aer.gov.au/system/files/2026-05/AER%20-%20Solar%20Sharer%20Offer%20fact%20sheet%20-%20DMO%208%20final%20determination.pdf#page=3) distinguishes noon–15:00 in SA from 11:00–14:00 in the covered NSW and Queensland areas. A fixed AEST listing can differ during daylight saving.

Both use the higher of 24 kWh and a separately verified daily allowance. Neither establishes household access or an excess price. [Edition validation](regions.ts) requires the reviewed class, location, listing and an effective period overlapping the determination. A successor outside that period needs new evidence. An open-ended revision still loses the regulated comparison at the cutoff. Unsupported seasonal mappings cannot replace a verified file. No name or matching schedule qualifies an offer.

## Can I inspect this option or switch?

The [comparison](compare.ts) evaluates each active revision before applying
filters. Inspect `checks`, `exclusions`, `ownerQuestions`, `ownerConflicts`,
and `blocks` separately. Equipment can fit even when the owner declines a
requirement. Both `ask` and `allow` leave permissions unknown.

### Find a saved plan

| Field | Which versions it includes |
| --- | --- |
| `comparison.matchingKeys` | Visible rows in table order, including a matching current plan in its normal position |
| `comparison.displayKeys` | The active current plan first, even outside the filters, then the other matches |
| `filters.retained` | Status for every starred or kept key. When listing filtered choices separately, skip the current plan. |

Keep lookup separate. Saving a version cannot override a refusal or
restore a filtered alternative. A withdrawal or replacement needs an
explicit reviewed notice.

### Narrow the table

All selected quick filters must match.

- `noVppOnly` excludes offers where virtual power plant (VPP) membership
  or retailer control is required or assumed required. Optional participation
  still matches. Willingness and permissions stay unchanged.
- `freeHoursOnly` finds a listed free window even if the battery is full.
- `eveningBoostOnly` finds evening premiums.
- `shortlistOnly` matches exact starred versions.

The table starts with `sort: "annual"`. Omitting `sort` selects retailer
order. Use `descending: true` to reverse `name`, `summer`, `winter`, or
`annual`. Retailer order stays ascending. Prices sort by exact cost,
with missing values last. Retailer and name sorts use each other as the
second field. Equal costs resolve by retailer, name, and exact key.

### Decide what can win

[Equipment exclusions](access.ts) withhold annual and seasonal net costs,
including exact amounts. Components and actions remain inspectable.
An annual hold alone, such as a known offer end, can leave a seasonal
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

The daily orders compare identical general-use loads before and after shifting. Each order omits only the prices held for that routine among the matching, unblocked examples. No ranking crosses the boundary between a recurring bill, an example day and [isolated hours](shift.ts). An hourly comparison moves up to 6 kWh, limited by residual evening demand and the import connection. A missing unit permits only a conditional comparison of listed numbers. A demand charge can reverse an energy saving. Neither the house nor the battery gets an unlimited free allowance.

[Reviewed terms](terms.ts) must state whether an export price covers the revision or has local dates. A null applicability holds a positive sale. Without exports the credit is zero. Known offer and credit ends can stop an annual comparison. Use the current timer separately from January and June examples after a regulatory cutoff. Reject an unrecognised release or changed scope and keep the last compatible comparison.

## When can I act?

Read each version's [timeline](timeline.ts) in `assumptions.zone` with its own `checks`, `blocks`, `ownerQuestions`, `ownerConflicts`, permissions and annual status. The shared assumptions give connection and inverter kW, reserve and capacity kWh, willingness and the monthly yield profile. A rate or a nonzero flow never confirms access. A query before the review has no timeline for that version. An empty span says nothing about prices there.

- `explanations.tracks` lists buy, charge where a battery is installed and sell where panels are installed. Use the band's track and action, half-open local `from` and `until`, AC `kWh` and `priceAUDPerKWh`. An earlier end wraps to the next day. Null means unavailable or inapplicable. Zero means a known price or no modelled flow. A tier's first kWh is daily. A shared tier covers house and charging together, house first. Read excess house use separately. Never extend a first rate across an unknown tail.
- Summer (October–March) and winter (April–September) show mean daily flows. A dated timeline shows actual example intervals. An undated timeline summarises repeating bands. Use `facts.purchaseGST` for listed buy rates, before payment discounts. A noon allowance leaves the preceding hour at shoulder. Paid charging follows the lowest supported prices before the evening. Zero charging shows an unused slot. The direct solar band spans the first through last producing hours in that season. The solar charging band spans the hours used for household storage, which can extend past 16:00. Solar for the house excludes the input to stored sales, given separately in `storedSaleInputKWh`. The 18–21 sale has its own tier and tail. A sale may be useful even with a purchase hold.
- Current and dated January and June periods use the applicable local window. Compare with the source's converted `listedLocal`. The opening and noon timers are alternatives. A physical-only band gives no priced allowance. Missing yield or infeasible imports leave confirmed hours but withhold quantities. Keep each period's gaps, including the missing listing unit even when a local determination independently supports zero.
- Example periods are either isolated raw energy components on a date or fixed residual purchases including GST. Use each routine’s own price basis. Appliance moves, spare solar and grid refills are separate alternatives. The 09–15 envelope includes three hours for the house. A fixed what-if action can be available under a preset that would skip it. Do not add it to the selected routine.

[Worked demand and solar reversals](../../audit/national/annual.md#local-actions) exercise offline changes without a bill upload.

## Is it worth switching?

The recurring `period` spans 365 local dates from the decision date, inclusive. Weights follow the actual months in this period, including 29 February. Internal review dates do not shorten the year or disable offline edits. The offer must still cover 365 days from the decision instant, and a credit must apply when used. See [the annual assumption](../../DECISIONS.md#approximate-yearly-costs). These are illustrations with the same price rules throughout the year, including any timed and seasonal exceptions. For seasonal results read `effort` alongside quantities. Even occasional paid or free refills, stored sales or rewards for avoiding evening imports can require a timer or monitoring. Payment discounts depend on the selected payment settings. Confirm the meter, participation, control and export conditions before relying on the price.

On recurring rows, [`annualBreakdownAUD`](recurring.ts) reports unsigned annual amounts for a supported year. Supply and purchases include applicable GST. Their sum is `gross`, before subtracting `discount`, `exports`, and `reward`. A held year returns `null` for the breakdown. Inspect the offer terms to distinguish an absent benefit from a zero deduction. Use `annualAUD` for the net and the worker’s differences for comparisons. Display rounding can leave a cent between the lines and total.

Use [annual gaps](difference.ts) for three separate questions.

- `comparison.leadingPair` compares the two cheapest comparable keys, in ranking order. The first remains the stable pick on an exact tie.
- `comparison.selectedPair` follows `exportPair` in the supplied order, defaulting to the leading pair. The annual comparison can stand even when the export curve is unavailable. An unsupported pair stays held.
- `reference.differences[key]` compares the current pin with that eligible alternative. It preserves the sign of `savingsAUD[key]`. A positive amount favours the alternative. Only compare keys present in the map.

In each case `differenceAUD` subtracts the second cost from the first. Summer and winter differences use **totals** for the months in that period. Use `cheaperKey`, `tie` and `seasonalTradeOff` even if two amounts round alike. A change of seasonal leader assumes no right to switch midyear. Use `crossovers` to see what an achievable change in daily stored sales could do. Keep the full tied interval.

`closeThresholdAUD` accepts nonnegative dollars to cents, default 50. The absolute annual difference must be **strictly below** that threshold before rounding. Zero disables the label, preserving exact ties. Never use the threshold to rank, establish eligibility or infer confidence. See [matched errors and boundary examples](../../audit/national/annual.md).


## Local edits and household prices

A whole `saleSharePercent` overrides the 50% or 100% example until cleared. Set and forget and a sale veto still offer nothing. `rewardPercent` tests the frequency of an existing no-import reward by exact key, including zero. Neither grants permission. The optional `usage` filter compares reviewed general purchases only. Unknown units stay in Any. Circuit conflicts remain inspectable.

Use either an exact `current` or a `manual` household reference. The latter needs the local postcode and distributor, GST-inclusive daily supply in AUD and a positive ordinary import rate in AUD/kWh. Use `periods.buy` and `periods.sell` for exceptions with `from`, `until`, `price` and `days` (daily, weekdays or weekends). Without an exception, the ordinary rate and optional direct credit apply. A missing direct credit holds exporting days. Explicit zero prices them. See [manual checks](manual.test.ts). The editor supports a single allowance and explicit excess price per period. It excludes seasonal dates, stored sales, demand fees, controlled load and incentives. The [worker](compare.ts) computes seasonal means and differences against comparable offers, keeping the household out of the catalogue, picks and stored-sale pairs. Moving supply holds this reference.

### Dated tariff schedules

The [resolver](schedule.ts) uses local supply dates and Unix minutes. AEST means fixed UTC+10. A period selects its starting weekday and inclusive season, even when it runs into tomorrow. The end minute belongs to the next price. Each occurrence shares one tier keyed by its rule and opening date. An explicit excess amount is required to price excess use. A missing default, unknown allowance and explicit zero have different meanings.

[Activity](activity.ts) uses the monthly production, clipping and demand budgets above. Split at hourly boundaries for local solar. For a supplied yield without a named city, the illustrative fallback assigns 60% to 11–15 in summer and 80% in winter. Each remaining hour takes 10% at 08–11 and 15–16 in summer or 09–11 in winter. Evening use is uniform over 16–20. The 4 kWh overnight budget is uniform over elapsed 00–04 minutes, including 23 and 25 hour days. Both the default sizes and edited sizes use this profile across offers.

[Dispatch](dispatch.ts) reserves solar and free energy for the evening and following morning, prioritising the evening. Distribute discharge in proportion to demand left after solar and inverter limits. The final night allocation opens the first date, so opening and closing inventory match. The previous date seeds only the allowance already used across midnight. Seasonal summaries run from 04:00 to 04:00. Overnight energy belongs to the previous evening, priced at the actual local time and applicable contract rate. The dated clock still displays each calendar date from midnight. Both conversions retain 95%. Household demand gets first use of the shared allowance. Grid charging from 04:00 to 16:00 uses remaining inverter and connection room. Try free energy first, then the cheapest eligible periods, including the default if strictly cheaper than the weighted evening purchase after losses. Skip paid arbitrage against uncertain marginal tiers. This is an illustrative routine, without intraday optimisation.

The [96 monthly profiles](sunlight.test.ts) all have declining or steady production from 16–20. With a flat load across those hours, surplus precedes shortfall. A [simple daily calculation](day.ts) can therefore cover evening demand from earlier solar. After 20:00, additional solar may reuse space freed by that demand for the following night. For example, in Adelaide in January the 10 kW example still produces 0.183 kWh from 20–21. If stored, it delivers 0.165 kWh after losses. It cannot supply 19–20. Recheck this ordering before changing the profiles or evening demand pattern.

Only separately eligible stored solar can earn a stored credit. Each sale can draw only on surplus already produced. A sale and battery charging cannot share an interval. The example sells after 16:00 in time order subject to shared inverter and export limits. It takes curtailed energy first and then the cheapest displaced direct exports. Direct Sell prices alone never start a battery sale. See the [independent amounts and energy checks](dispatch.test.ts).

### Shared evening export tier

Set `schedule.sharedExportTier` only for a reviewed single daily local evening period with identical direct and stored prices and limits, a positive declining or equal excess price, an ordinary direct credit below the lower price after both conversion losses, and no other stored period. The [resolver](schedule.ts) uses one opening date and period for both sources, so [dispatch](dispatch.ts) spends the first tier once. Earlier zero-value solar can still fund an eligible sale at the lower price. Other schedules keep separate allowances. The flag never establishes export permission. See the [Adelaide comparison](../../audit/national/private.md#adelaide).
