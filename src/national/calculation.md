# Energy and tariff calculations

**What changes when the household can export less?** Every offer serves
the same demand with the same equipment and flexibility. A tariff can
change when the battery charges, what the home buys, and whether selling
stored solar pays. A missing term can leave part of the bill unknown.

[Reproduce the example](README.md#reproduce-the-reversal) ·
[Follow the energy](#can-i-refill-or-export) · [Check the clock](#which-clock-should-i-use) ·
[Check fees](#automatic-household-examples) · [Read the result](results.md)

## What goes into the bill?

For a supported recurring year, [`annualBreakdownAUD`](recurring.ts)
reports dollar amounts before display rounding.

```text
gross = supply + purchases
net   = gross − discount − exports − reward
```

In the fictional 5000 home, changing only the export limit changes
the export credits. The other components stay fixed in this example.

| Annual amount | Export | Reward |
| --- | ---: | ---: |
| Supply | $441.65 | $401.50 |
| Purchases | $0.00 | $28.51 |
| Discount | $0.00 | $0.00 |
| Reward | $0.00 | $248.20 |
| Export credits at 10 kW | $754.53 | $151.55 |
| **Net at 10 kW** | **$312.88 credit** | **$30.26 cost** |
| Export credits at 1 kW | $234.30 | $49.49 |
| **Net at 1 kW** | **$207.35 cost** | **$132.31 cost** |

At 1 kW, Export loses $520.23 in credits while Reward loses $102.06.
The [fixture](../../test/fixtures/australia.ts) assumes 80¢ for avoiding
evening imports on 85% of qualifying days. All 365 days qualify here,
so 365 × $0.80 × 0.85 gives $248.20. Confirm that assumption before
relying on the result. A real household might miss the reward.

Use the [exact difference](results.md#is-it-worth-switching). At 10 kW,
adding the two displayed magnitudes gives $343.14. The actual advantage
rounds to $343.13. A zero deduction can also mean a benefit was absent.
Read the terms before interpreting it.

## Can I refill or export?

Start with the [resolved home](README.md#what-the-first-visit-assumes).
The 32 kWh example protects 3.2 kWh, leaving at most 28.8 kWh above
reserve. Discharging that much delivers 27.36 kWh. Charging and discharging
each retain 95%, so a full round trip retains 90.25%. An explicit
`reserveKWh` can be zero. A full reserve or zero inverter rules out
compulsory refills and stored sales.

An import limit covers the house, battery, and separate circuit together.
Blank removes only that constraint. Zero stops imports. Zero export stops
both direct and stored sales. A stored-sale refusal still allows direct
solar exports. A battery alone can meet a storage requirement without
having solar to sell. [Equipment fit](access.ts) grants no permission.

### Recurring purchases and sales

Summer spans October–March and winter April–September. The [daily
controls](../../design/comparison.md#household-settings) use a reference
calendar for averages. Bills follow actual local dates. Reset restores
the original precision.

| Input | Calculation |
| --- | --- |
| `summerDailyKWh`, `winterDailyKWh` | Scale gross consumption by target divided by the unrounded seasonal mean. Round each hour or fallback window to Wh. Zero removes that season’s demand. |
| `summerSolarKWh`, `winterSolarKWh` | Scale monthly panel output before inverter clipping. Keep timing and four decimal places in edited yields. [Limits](usage.ts) cap edits at 150% of typical production and each month at 24 kWh/kW/day. |
| `solarYieldKWhPerKW` | Replace all twelve daily means. Missing site yield holds dependent amounts until supplied. Without panels production is zero. |
| `summerSolarPercent`, `winterSolarPercent` | Older requests scale the original monthly series to hundredths. Use whole percentages from 0 to 150. Only the default 100 can accompany an absolute target for the same season. |

A reviewed `usageRegion` selects [whole-day demand](demand.ts) with or
without panels. Apply the same [regional profile](../../audit/market/whole-day.md)
and edits to every offer and household bill. The [fallback](usage.ts)
uses three windows with no demand elsewhere.

| Local hours | Fallback demand |
| --- | --- |
| 00:00–04:00 | `overnightKWh`, 4 kWh |
| 11:00–15:00 | `summerMiddayKWh`, 4 kWh in summer. Winter `heatingKW` averages 4.7 kW for four hours, giving 18.8 kWh. |
| 16:00–20:00 | `eveningKWh`, 8 kWh |

### Follow one battery cycle

1. **Meet demand first.** [Daylight](day.ts) follows the city’s
   [monthly hourly shares](../../audit/national/solar.md#hourly-solar-guide).
   Clip at the inverter, meet coincident demand, then reserve solar for
   evening and later household use. Count overnight demand once.
2. **Find a refill.** [Dispatch](dispatch.ts) reserves the household
   share of allowances, then tries the cheapest eligible slots before
   16:00. Use free energy first. Paid refills must beat the weighted
   avoided evening purchase after losses. Skip uncertain marginal tiers.
   An import breach holds the cost.
3. **Serve intervals in order.** Supply 16:00–20:00 first, then later
   demand. The battery can run out before a dearer hour. Regional homes
   carry remaining energy through midnight until the first morning solar
   surplus or 10:00, whichever comes first. The last day supplies the
   first morning. Price each flow on its own date. This single cycle
   can miss an earlier cheap refill.
4. **Sell eligible surplus.** Use only solar produced before the sale.
   After 16:00, sell in time order within inverter and export limits.
   Charging and selling cannot share an interval. Use curtailed energy
   first, then displace the cheapest direct exports only when profitable
   after losses. Export the remaining surplus directly within limits.
   A direct credit alone never starts a battery sale.

For regional homes, once evening demand needs the battery, later surplus
can only export directly. The fallback can reuse space after 20:00.
For example, 0.183 kWh at 20:00–21:00 in Adelaide in January can
deliver 0.165 kWh later. It cannot supply the previous hour. Recheck
the [96 monthly profiles](sunlight.test.ts) before changing this order.
Fallback grid refills can start at 04:00.

### Which choices override the routine?

| Choice | Effect |
| --- | --- |
| Balanced or Maximise earnings | Offer 50% or 100% of available stored solar respectively. Whole `saleSharePercent` overrides that share. |
| Set and forget | Skip paid refills and stored sales, even with a sale percentage. |
| `storedSales: 'decline'` | Stop stored sales regardless of the percentage. |
| `gridCharging: 'decline'` | Stop free and paid grid charging. |
| `home.freeCharging: 'decline'` | Skip free charging. Paid refills can still qualify. |
| `home.freeCharging: 'only'` | Skip paid refills, including positive or unverified fixed midday prices. Show physical room alone for disputed windows. |

See [website presets](../../site/ui/preferences.ts) and [sale limits](sales.test.ts).
Payment choices, access, and household needs stay independent.

## Dated tariff schedules

[Observed rates](purchases.ts) cover only reviewed hours. A noon start
leaves 11:00–12:00 at shoulder. Sampled direct credits cover 08:00–16:00
unless `directAllDay` is explicit. A full schedule supplies its own
defaults and exceptions. A missing default, unknown allowance, and
explicit zero have different consequences.

The [resolver](schedule.ts) uses local supply dates and Unix minutes.
AEST means fixed UTC+10. A period follows its opening weekday and
inclusive season even across midnight. The end minute belongs to the
next price. Allowances reset by opening date. Periods with the same
reviewed pool draw on one allowance. Excess use needs an explicit excess price.

[Activity](activity.ts) splits local hours for solar. For a supplied yield
without a city, assign 60% to 11:00–15:00 in summer and 80% in winter.
Allocate 10% per hour at 08:00–11:00 and 15:00–16:00 in summer or
09:00–11:00 in winter. On clock-change nights spread the 00:00–04:00
budget over actual elapsed minutes. Otherwise preserve regional hourly
shares. Only the fallback spreads evening demand uniformly.

Use scaled integer arithmetic for fractional hours and partial discharge.
The [price cache](day.ts) reuses repeated rate strings independently
of household choices. Check [flows and totals](dispatch.test.ts) against
independent expectations.

### Shared evening export tier

[Validation](schedule.ts) requires identical daily direct and stored
terms for one shared evening tier. Spend its allowance once. The two
supported settings differ.

| `schedule.sharedExportTier` | How it works |
| --- | --- |
| `true` | One local evening window. Even the lower price must beat the displaced ordinary credit after both losses. The first rate must be at least as high. |
| `'direct-first'` | Reserve direct exports against the common tier before funding stored sales. The shared window lies within 18:00–21:00 on the contract clock. Direct-only shoulders confer no battery sale rights. |

Direct credits can step twice. Check [bill averaging](recurring.ts)
separately from the daily timer. Reviewed monthly or quarterly examples
pool eligible volume and limits by calendar month or quarter, including
stored sales only on a verified shared meter. Actual billing dates can
change the result.

## Automatic household examples

**Would off-peak hot water change the pick?** On a supported separate
circuit, move half of the same midnight–04:00 demand to that circuit.
This tests one assumption about hot water. Keep the other half on
general supply. The battery cannot serve or refill from the dedicated
circuit. Both imports share the connection limit. Confirm the meter and
hours before switching.

Use the first supported circuit covering the comparison year, subject
to the [listed-rate rule](results.md#which-dates-count). Preserve priced
purchases when the whole bill is held. A sole timed band can carry its
own fee. Multiple bands need explicit zeroes or evidence of how charges
combine. [Vary one fee](../../audit/market/sheets.md#how-much-could-an-extra-charge-matter)
at fixed demand to test a close result.

### Annual charges and exceptions

In [recurring costs](recurring.ts), `supply` can include much more than
the daily rate. Check the following before treating a difference as an
energy saving. Apply GST where required. Use continuing electronic bills
and fee-free payment. Exclude welcome credits and optional extras.

| Component | Treatment |
| --- | --- |
| Supply and circuit | Include seasonal fees. Prefer explicit terms and [verified bundles](../../audit/market/circuits.md). Count supply once for [matched sheets](../ingest/circuit-sheets.ts) or the [single priced circuit assumption](../../audit/market/remaining.md). Flag estimates on picks, references, and shortlists. |
| Meter | Include exact supported charges. Omit and disclose an unspecified notice or a zero minimum alone. A range, conflicting prices, or unsupported period still holds the affected total. |
| Demand | For supported peaks, use the maximum half-hour kW of house and grid charging in the reviewed window per modelled month. Apply it to the represented days. Exclude the separate meter. Level hourly demand cannot capture appliance spikes. |
| Membership and GreenPower | Count the GST-inclusive [ongoing membership](../../audit/market/switching.md#does-membership-pay) once across seasons. A waiver can reverse the first year. Keep bundled GreenPower outside usage and supply discounts. |
| Discounts and rebates | Apply each discount to its own base and check payment settings. Include supported scheduled rebates. An unresolved recurring charge can hold the net even with known usage. |

For [reviewed January Sumo cases](../../audit/market/remaining.md),
only the listed-year cash calculation assumes no export income. Preserve
the expired dates and unknown current rate. Cache this outcome separately.
Use [confirmed OVO corrections](../../audit/market/ovo-ev.md#other-october-revisions)
only for the exact revision. Neither establishes permission to sell stored energy.

### Testing evening incentives without granting access

For [two reviewed SA offers](../../audit/market/incentives.md#self-managed-sa-estimate),
test each local hour from 18:00 to 21:00 after battery service. Include
grid charging and separate imports. Never offset them with exports.
At 0.03 kWh the hour fails. Apply `rewardPercent` by exact key only
after qualification, including an explicit zero. Keep the separate
16:00–20:00 zero-import example distinct.

The [engine-only study](incentives.ts) tests one shared 15 kWh daily
export tier. Removing its premium preserves assumed access at the ordinary
rate. Less equipment can still leave a hold. Neither browser nor catalogue
accepts study callbacks. Check [participation](../interpret/participation-reviews.ts)
and [pricing holds](../ingest/compile.ts) for each revision. The
[earlier pilot](../home/recurring.md#standard-zerohero) grants no rights.

### Close battery choices

For battery homes with regional demand, [vary evening use](demand.ts)
from 16:00 to 22:00. The [regional shares](demand-data.ts) divide
weighted space conditioning by all demand excluding generation for
each season and hour. Apply parts per million to scaled gross Wh before
solar. Add and subtract the same cumulative rounded Wh to preserve the
mean.

[Price each case](difference.ts) before weighting ordinary use by half,
no evening heating or cooling by a quarter, and double by a quarter.
These weights test sensitivity. They cannot predict weather. Compare
eligible offers strictly inside the close threshold, including ties
when the threshold is positive. Skip missing prices, demand peaks,
and pooled monthly or quarterly credits. Mixing separate years cannot
reproduce maxima or pools. Report only a cheaper alternative. Preserve
the original rankings, savings, and reference.

### How much would change the leader?

The [curve](crossover.ts) varies the share of spare solar under fixed
sale terms. The engine returns `scheduled-curve` for regional whole-day
demand or a schedule on either plan. Declining sales or choosing Set and
forget stops the curve.
Annual amounts and exact differences stand independently.

Use `leaderAtZero` even for a range with no crossing. Use the curve’s `ties`
for all equalities in mean daily kWh offered. Each has inclusive `fromKWh` and
`throughKWh`, the cheaper key on either side (`leaderBefore`, `leaderAfter`),
and `reversal`. A null leader means the range ends there. `crossingsKWh` lists
isolated reversals only.

In the [two-tier example](crossover.test.ts), A costs $1 a day and B $1.10
before sales. B catches up at 1 kWh by paying 20¢ against 10¢. Both pay 10¢ on
the next kWh. B then pays 10¢ against 5¢, leading by 66.8¢ at 15.36 kWh. A tie
at the limit alone cannot show a change of leader.

## Shorter comparisons

A [dated timer](#charging-on-a-specific-date) answers when to start.
A [fixed routine](#comparing-fixed-routines) answers which use of a
limited window costs less. Neither supplies an annual saving.

### Charging on a specific date

[Timers](timer.ts) isolate the same heating load in January and June. Only
10:00–16:00 local is modelled. Count grid demand over the entire window, then
compare charging from the opening with charging from noon or the opening,
whichever comes later. The later start never releases the house share. A
disputed price supports physical room alone. A missing allowance leaves the
split unknown.

In the [Eucla example](timer.test.ts), noon–15:00 AEST becomes 10:45–13:45
local. On a 6 kW connection, heating at 3 kW from 11:00 uses 8.25 kWh. Starting
at 10:45 leaves 1.5 + 8.25 = 9.75 kWh for charging, compared with 5.25 kWh from
noon. A 12 kWh tier leaves only 3.75 kWh for either timer.

There is no modelled house load from 10:00–11:00 or 15:00–16:00. Even 10 W of
solar is surplus there and precludes a simultaneous grid refill. In the
10:00–14:00 small-panel example this leaves 3 × 3.015 = 9.045 kWh of room. Zero
yield restores the morning hour. In that fixed test profile only,
April–September generation ends at 15:00. On 1 April in Sydney, a 12:00–15:00
AEST listing still reaches 16:00 local. The last hour can then contribute 6 kWh
even with morning surplus. An individual inverter may behave differently.

### Comparing fixed routines

[Strategy examples](strategy.ts) use residual imports of 2, 8, and 4 kWh over
09:00–15:00, 15:00–21:00, and 21:00–09:00 by default. Keep three midday
hours for the house and three for shifting appliances or a 2 kW refill.
The 6 kWh refill needs 5.70 kWh of space above reserve and replaces
5.415 kWh in the evening. A smaller load can still move directly.
Spare solar assumes six additional kWh otherwise curtailed. These
mutually exclusive alternatives are hypothetical. They do not predict available
production, authorise a timer, or establish a yearly bill.

Read `unchangedPriceBasis` alongside `unchangedAUD` and each alternative’s
`priceBasis` alongside `purchasesAUD`. A null option means the refill is
unavailable. An available routine can still lack a price because of an unknown
unit or an import limit. The day summary is `mixed` when labels differ. In the
[1 kW example](strategy.test.ts), 8 kWh cannot fit into six evening hours.

Moving 3 kWh leaves 5 kWh in the evening and raises midday imports to 5 kWh.
With $1 supply, 20¢ midday and overnight, and 40¢ in the evening, the shifted
day costs $4.80. The separate spare-solar day costs $3.234 if those 6 kWh would
otherwise be curtailed.

For the [supplementary example](../../audit/market/nation.md#supplementary-supply),
spread 4 kWh over 12 hours. A 23:00–06:00 rate applies for seven.
An included overnight allowance requires its own daily charge. Neither
changes midday refill room or grants vehicle or community access.

### Which clock should I use?

Read `listedLocal` as the source hours converted to the site clock. For a
conditional refill use `charging.from` through `charging.until`, or
`noonTimer.start` through the same end. A
[complete contract date](../calendar.ts) must fit the exact revision on both
the listed and applicable local clocks. A converted endpoint carries its own
date if it differs from the contract date. These dated timer examples exclude
overnight charging bands.

- **Victorian Midday Power Saver** · The
  [AusNet review](../../audit/discovery/regional.md#ausnet-services-electricity)
  supports three ordered AEST seasons in the dated row’s `from` field. Each has
  inclusive month-day bounds and a start. January–April and October–December
  start at 10:00, May–September at 11:00. All end at 14:00. In Melbourne this
  gives 11:00–15:00 in January, 10:00–14:00 on 30 April, and 11:00–14:00 on 1
  May. The
  [independent standing benefit](https://www.energy.vic.gov.au/__data/assets/pdf_file/0035/802979/Victoria-Government-Gazette_8-September-2026.pdf)
  supports only 11:00–14:00 local here, from 1 October 2026 through 30 June 2027.
  Keep the missing listing unit visible. The extra hour needs its own evidence.
- **Solar Sharer** · Apply the
  [reviewed local hours](../../audit/sapn/solar-sharer.md#regulated-solar-sharer-evidence)
  from 1 July 2026 through 30 June 2027. The
  [AER explanation](https://www.aer.gov.au/system/files/2026-05/AER%20-%20Solar%20Sharer%20Offer%20fact%20sheet%20-%20DMO%208%20final%20determination.pdf#page=3)
  distinguishes noon–15:00 in SA from 11:00–14:00 in the covered NSW and
  Queensland areas. A fixed AEST listing can differ during daylight saving.

Both use the higher of 24 kWh and a separately verified daily allowance.
Neither establishes household access or an excess price.
[Edition validation](regions.ts) requires the reviewed class, location,
listing, and an effective period overlapping the determination. A successor
outside that period needs new evidence. An open-ended revision still loses the
regulated comparison at the cutoff. Unsupported seasonal mappings cannot
replace a verified file. No name or matching schedule qualifies an offer.
