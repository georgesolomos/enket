# Energy and tariff calculations

Start with the [first-visit settings](README.md#what-the-first-visit-assumes).
Each plan must serve the same demand. A routine can change when the
home buys energy and how much it sells. The worker keeps recurring
costs, [dated timers](#charging-on-a-specific-date), and
[fixed routines](#comparing-fixed-routines) separate.

For a change to when energy is cheap, check
[dated schedules](#dated-tariff-schedules)
and the [shared evening tier](#shared-evening-export-tier). For what a
household can act on, see [results](results.md).

[Hourly dispatch](dispatch.ts) reuses the exact integer value of repeated
price strings. A full hour takes its hourly energy unchanged, and a
fully covered interval takes its full demand. Fractional hours and
partial discharge still use the same scaled integer arithmetic. No
household choice or eligibility decision enters the price cache.

## Can I refill or export?

An explicit import limit, including zero, covers the house and battery
together. Inverter power, usable storage, and tariff allowances still apply
when it is blank. Missing site yield holds solar-dependent amounts until
supplied. An edit in kWh/kW/day replaces all twelve daily means.

After the default reserve, a 32 kWh battery has 28.8 kWh in storage or 27.36
kWh delivered after discharge losses. A household can enter a different floor
in kWh, including zero. [Access](access.ts) and energy balance use the same
resolved settings. A fully reserved battery or zero inverter rules out
compulsory grid charging and stored sales.

Zero imports rule out charging from the grid and zero exports rule out selling.
Only an explicit solar requirement excludes a battery-only home on that ground.
The illustration can have no spare solar to sell even when equipment fits.
Willingness leaves contractual permissions unknown.

### Recurring purchases and sales

The [website controls](../../design/comparison.md#household-settings)
use average kWh per day. Summer covers October–March and winter covers
April–September. Reset uses the original profile, including the precision
behind the displayed amounts.

- `summerDailyKWh` and `winterDailyKWh` describe consumption before
  solar or battery flows. Divide the target by the unrounded mean demand
  in that half-year. Apply the ratio to every underlying hourly amount
  (each window total for the fallback), rounding to Wh. The same edit
  applies across every recurring plan and the household's own prices.
  Zero removes demand for that season. Keep the original timing.
- `summerSolarKWh` and `winterSolarKWh` describe total panel generation
  before inverter limits. Each target scales the monthly profile for
  that half-year. Preserve hourly timing. Use the reference calendar
  for both sets of estimates and actual dates for bills. The maximum
  keeps scaling within 150% of typical production and each monthly
  yield within 24 kWh/kW/day. Edited yields retain four decimal places.
  Missing generation stays unknown. Without panels, production is zero.
- Existing callers can still supply `summerSolarPercent` or
  `winterSolarPercent` (whole percentages from 0 to 150, default 100).
  These scale the original monthly series to hundredths of a kWh/kW/day.
  A non-default percentage and an absolute target cannot share a season.

[Standalone timers](#charging-on-a-specific-date) still
isolate one midday load. [Fixed residual examples](#comparing-fixed-routines)
retain their separate hours and quantities.

The [example day](day.ts) uses the
[monthly hourly shares](../../audit/national/solar.md#hourly-solar-guide)
of the site's named city. An edited daily yield keeps that timing.
Clip generation at the inverter and meet coincident demand first.

- Where the reviewed site supplies `usageRegion`, [hourly demand](demand.ts)
  covers each local day, with or without solar. The
  [four seasonal profiles](../../audit/market/whole-day.md)
  use the same regional assumptions across offers. The original window
  values below define the starting shape. Only the whole-day averages
  are editable on the website.

- Without an assignment, use the original three windows. Midday starts
  at 4 kWh in summer and 18.8 in winter, evening at 8, and overnight at
  4. Other hours add no household demand.
- `heatingKW` is average household power over 11–15 in April–September.
  `summerMiddayKWh` covers the same hours in October–March.
  `eveningKWh` and `overnightKWh` cover 16–20 and 00–04 year-round.
  The latter three fields take kWh.

Keep enough stored energy for the home first. Only store additional
energy for an eligible sale that beats the lost export credit after
losses. Export remaining surplus directly within the limit. Balanced
offers half the available stored solar output. Maximising offers all.
Set and forget or a stored sale veto offers none. A zero export
connection also stops direct exports.

[Selected price observations](purchases.ts) and full
[dated schedules](#dated-tariff-schedules) feed one calculation. Missing hours
stay unknown. A sampled export price covers only 08–16 unless the terms
explicitly establish an all-day direct credit. Full schedules supply their own
defaults and exceptions. The example gives the home first use of a shared
allowance. A noon start leaves the preceding hour at the shoulder rate.

A grid charging veto stops both free and paid charging. Declining free charging
alone leaves paid replenishment available. The separate
[free-hours-only choice](../../site/ui/preferences.ts) sets
`home.freeCharging` to `only`. Keep eligible zero-price refills within the
remaining allowance.

Skip paid refills, including the separate [fixed midday example](strategy.ts)
where the price is positive or unverified. A disputed window still shows
physical room only. The setting leaves the sale strategy and direct solar
exports independent. Costs exceeding the import limit stay held.

A [crossover](crossover.ts) varies the share of spare solar under the fixed
sale terms. The curve is unavailable for whole-day demand or general schedules
with different opportunities. Annual amounts and exact gaps remain independent.

### How much would change the leader?

Use `leaderAtZero` even for a range with no crossing. Use the curve’s `ties`
for all equalities in mean daily kWh offered. Each has inclusive `fromKWh` and
`throughKWh`, the cheaper key on either side (`leaderBefore`, `leaderAfter`),
and `reversal`. A null leader means the range ends there. `crossingsKWh` lists
isolated reversals only.

In the [two-tier example](crossover.test.ts), A costs $1 a day and B $1.10
before sales. B catches up at 1 kWh by paying 20¢ against 10¢. Both pay 10¢ on
the next kWh. B then pays 10¢ against 5¢, leading by 66.8¢ at 15.36 kWh. A tie
at the limit alone cannot show a change of leader.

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
09–15, 15–21, and 21–09. Keep three midday hours for the house and three for
shifting appliances or a 2 kW refill. The 6 kWh refill needs 5.70 kWh above
reserve and replaces 5.415 kWh in the evening. A smaller load can still move
directly. Spare solar assumes six additional kWh otherwise curtailed. These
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

## Which clock should I use?

Read `listedLocal` as the source hours converted to the site clock. For a
conditional refill use `charging.from` through `charging.until`, or
`noonTimer.start` through the same end. A
[complete contract date](../calendar.ts) must fit the exact revision on both
the listed and applicable local clocks. A converted endpoint carries its own
date if it differs from the contract date. No overnight charging bands are
supported.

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

## Dated tariff schedules

The [resolver](schedule.ts) uses local supply dates and Unix minutes. AEST
means fixed UTC+10. A period selects its starting weekday and inclusive season,
even when it runs into tomorrow. The end minute belongs to the next price. Each
occurrence shares one tier keyed by its rule and opening date. An explicit
excess amount is required to price excess use. A missing default, unknown
allowance, and explicit zero have different meanings.

[Activity](activity.ts) uses the monthly production, clipping, and demand
budgets in the [recurring example](#recurring-purchases-and-sales). Split at
hourly boundaries for local solar. For a supplied yield without a named city,
the illustrative fallback assigns 60% to 11–15 in summer and 80% in winter.
Each remaining hour takes 10% at 08–11 and 15–16 in summer or 09–11 in winter.
Only the three-window fallback spreads evening use uniformly.
On clock-change nights, spread the 00–04 budget over the actual elapsed
minutes. Other regional nights keep each hour's share.

[Dispatch](dispatch.ts) reserves solar and free energy for 16–20, then
for later demand. [Serve each interval](activity.test.ts) in time order.
An empty battery can leave a shortfall at a later, higher rate. With
a regional profile, serve 20–24 and carry the
remaining allocation into the next morning until the first solar surplus
or 10 am, whichever comes first. Allow grid refills from that point
until 16:00. This single daily cycle can miss an earlier cheap refill.
Once an evening shortfall begins, keep any later surplus for direct
export within limits. This prevents an earlier discharge relying on
future generation.

The last date supplies the first morning. Price every flow on its own
local date. Keep the existing 04:00 reporting boundary and the 16–20
evening reward check. Both conversions retain 95%. Reserve the house's
share of each allowance before charging. Try free energy first, then
eligible paid periods strictly cheaper than the weighted evening purchase
after losses. Skip paid arbitrage against uncertain marginal tiers.

**Fallback only.** Grid refills can begin at 04:00. The
[96 monthly profiles](sunlight.test.ts) all have declining or steady production
from 16–20. With a flat load across those hours, surplus precedes shortfall. A
[simple daily calculation](day.ts) can therefore cover evening demand from
earlier solar.

After 20:00, additional solar may reuse space freed by that demand for the
following night. For example, in Adelaide in January the 10 kW example still
produces 0.183 kWh from 20–21. If stored, it delivers 0.165 kWh after losses.
It cannot supply 19–20. Recheck this ordering before changing the profiles or
evening demand pattern.

Only separately eligible stored solar can earn a stored credit. Each sale can
draw only on surplus already produced. A sale and battery charging cannot share
an interval. The example sells after 16:00 in time order subject to shared
inverter and export limits. It takes curtailed energy first and then the
cheapest displaced direct exports. Direct Sell prices alone never start a
battery sale. See the
[independent amounts and energy checks](dispatch.test.ts).

### Shared evening export tier

Set `schedule.sharedExportTier` only for a reviewed single daily local evening
period with identical direct and stored prices and limits, a positive declining
or equal excess price, an ordinary direct credit below the lower price after
both conversion losses, and no other stored period. The [resolver](schedule.ts)
uses one opening date and period for both sources, so [dispatch](dispatch.ts)
spends the first tier once. Earlier zero-value solar can still fund an eligible
sale at the lower price. Other schedules keep separate allowances. The flag
never establishes export permission. See the
[Adelaide comparison](../../audit/national/private.md#adelaide).

## Automatic household examples

For a separately metered tariff, the first [private example](../../audit/market/nation.md#first-private-household-pass)
takes half of the same demand between midnight and 4 am for a
dedicated load. This is a sensitivity example for overnight hot water.
It is not an estimate of typical appliance use. The other half remains
on the main circuit. The [activity calculation](activity.ts) removes
the dedicated portion from battery service before charging and checks
both imports against one connection limit. Confirm the meter, hours,
and applicable circuit before relying on it. Use the first listed
supported circuit covering the full year. Missing daily charges
withhold the whole bill. Keep annual purchases when all the energy
can still be priced. A sole timed band can carry its own daily fee.
Across multiple bands require explicit zeroes to resolve the extra
charge without evidence of how those fees combine. See the
[hot-water examples](../../audit/market/circuits.md#what-could-reverse-the-choice).

For a [matched Victorian fact sheet](../ingest/circuit-sheets.ts),
count the listed daily price once. The estimated extra amount is zero
only for the reviewed scope. Keep installation holds and the assumed
fee warning. [Vary that fee alone](../../audit/market/sheets.md#how-much-could-an-extra-charge-matter)
when checking a close comparison.

[Recurring costs](recurring.ts) include seasonal supply, the second
circuit charge, applicable metering, and membership. Apply discounts
to their own base. Compare a continuing year of electronic bills and
fee-free payment, without one-off acquisition credits or optional
extras. An unanswered recurring charge holds the net independently of
usage. Check the actual local term and circuit dates before ranking.

The [metering reader](../ingest/compile.ts) includes an exact daily
charge. A notice without a price, including a zero minimum alone,
leaves the fee out of the estimate. Check the installation with the
retailer. An explicit range, conflicting prices, or an unsupported
billing period still holds the affected total. See the
[decision](../../DECISIONS.md#approximate-yearly-costs).

On a [single listed charge](../../audit/market/remaining.md) the
estimate counts the main supply once when one priced controlled
circuit has no separate fee. Keep that assumption visible for picks,
references, and shortlisted offers. Include the bundled GreenPower
daily charge outside usage and supply discounts.

On the [January Sumo flat zero cases](../../audit/market/remaining.md),
only the listed-year cash calculation assumes no export income.
Retain the source expiry and unknown current price. Separate the
cached result from any offer without that assumption. For the
[verified OVO corrections](../../audit/market/ovo-ev.md#other-october-revisions),
use each revision’s confirmed direct rate. Neither treatment grants
permission to export stored energy.

For [fixed memberships](../../audit/market/switching.md#does-membership-pay),
count the ongoing GST-inclusive fee once across the two seasons.
Check who may join separately. A first-year waiver can reverse the
choice. A promised GreenPower bundle needs a reconciled charge even
when ordinary customers may opt out on a different offer.

### Testing evening incentives without granting access

The [two reviewed SA entries](../../audit/market/incentives.md#self-managed-sa-estimate)
now use the [local hourly test](activity.ts) and the normal shared
export schedule. The [engine-only request](incentives.ts) independently
applies an inclusive export price for the original study.
Household imports come after battery service. Include charging and
separate imports, and never offset purchases with exports. Split at
each clock hour before testing the 0.03 kWh threshold. The study
withholds equality and uses the plan key for reward frequency.

Use one shared 15 kWh export tier per local day. Removing the premium
leaves the same assumed stored sale access at the ordinary rate.
The existing 4 pm to 8 pm zero-import example stays separate. Neither
the catalogue nor the browser accepts study callbacks. Use only the
shared tier for stored sales. A direct-only period beside the tier
cannot grant another sale. The case with less equipment remains held.

### Close battery choices

[Evening demand](demand.ts) takes the rounded, scaled gross Wh before
solar. The [regional shares](demand-data.ts) use the same 2027 workbook
as the [hourly profiles](../../audit/market/whole-day.md). Within each
season and hour from 4 pm to 10 pm, divide the weighted space conditioning
rows by all weighted demand excluding generation. Round the shares to
parts per million and changes to cumulative whole Wh. Add and subtract
the same amount. This preserves each hour's mean.

For battery homes with regional demand, [compare](difference.ts) eligible
annual offers within the existing close threshold of the pick, including
ties. Give half the weight to normal use, a quarter to no evening heating
or cooling, and a quarter to double. These are sensitivity weights. They
cannot predict weather. Price each case before combining. Skip missing
prices, demand peaks, and monthly or quarterly export allowances because
mixing separate years cannot reproduce a bill's extremes or pooled usage.
Report a strictly cheaper alternative against the annual pick. Leave
the rankings, savings, and bill reference at the original usage.
