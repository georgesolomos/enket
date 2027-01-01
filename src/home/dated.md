# Adelaide charging and sales on specific dates

These [pilot examples](README.md#compatibility) test whether a household
can move a timer or sell a spare kWh. They do not supply annual bills.

- For a winter refill, compare [seasonal hours](#engie-seasonal-timers)
  with [weekend access](#radian-weekends).
- For a shared allowance, [trace CovaU](#trace-the-covau-timer), then
  check the [daily evidence](../../audit/sapn/daily.md) for the exact
  circuit. A missing excess price can still leave a useful quantity.
- For [evening sales](#dated-sale-options), compare the same energy
  now and later. Use the [sales study](../../audit/sapn/sales.md) for
  the source review and independent checks.

## Dated charging rules

### Independent June charging evidence

The [June quantity check](midday.ts) uses the same household, reserve, solar,
inverter, and [house-first tier allocation](day.ts) for the
[SA winter study](../../audit/sapn/charging.md#winter-charging-after-heating).
A 6 kW site with 4.7 kW of heating can put 3.9 kWh into storage over three
hours. Both weekend versions have six hours, yet heating alone can exhaust
their 15 kWh tier.

[Quantity tests](midday.test.ts) protect the crossover and vetoes.
[Study tests](../../test/integration/audit/midday.test.ts) check missing
evidence and clock joins. The study still runs independently.
[Radian](#radian-weekends) and the
[daily standing revisions](#daily-24-kwh-windows) also use this calculation
through the catalogue. Its inputs are local half-hour boundaries and an
explicit daily hypothesis. A null hypothesis preserves physical quantities
only. No new family, price, or permission is inferred.

The [seasonal check](../../audit/sapn/charging.md#seasonal-aest-charging)
reuses this calculation through `middayCharging`. Supply a local month from 1
to 12 for the solar profile. An optional charging timer must fit within the
local tariff window. It narrows useful grid input while preserving the full
physical ceiling and the household's entire share of the tier.

The [seasonal tests](midday.test.ts) compare following the four-hour window
against keeping one three-hour timer year-round. With solar the shorter timer
suffices in June but misses 3 kWh in August.

The
[two-day check](../../audit/sapn/solar-sharer.md#consecutive-winter-days-on-agl)
uses `junePair` for two identical June days. `dailyKWh` renews the balance
before the second window. A null allowance withholds both splits. The household
uses its share first, then the battery takes only what it can use later.
[Synthetic tests](midday.test.ts) still exercise `sharedOpeningKWh` and
unrounded carry between windows. This alternative is absent from the AGL
comparison.

### Regulated Solar Sharer

The [private study](../../audit/sapn/solar-sharer.ts) checks membership against
the reviewed revision before supplying the network and verified retailer
quantity to [solarSharerWindow](solar-sharer.ts). Keep these facts out of
household inputs. The
[2026–27 determination](../../audit/sapn/solar-sharer.md#regulated-solar-sharer-evidence)
uses the customer's local calendar date and local hours.

For confirmed membership, `retailerDailyKWh: null` means the daily calculation
uses the 24 kWh minimum. Check `billingPeriodAverageKWhPerDay` separately for a
verified benefit across the bill. A larger verified daily quantity takes
precedence. No excess rate or upper limit follows from the minimum. Null
membership, an unsupported network, or an out-of-period day yields no regulated
window. [Boundary tests](../../src/home/solar-sharer.test.ts) exercise all five
regions and both clock changes.

### ENGIE seasonal timers

**Is it worth changing the timer?** First confirm which hours ENGIE will
honour. The
[eight standing revisions](../../audit/sapn/charging.md#engie-home-business-and-meter-variants)
list four hours on fixed AEST. The common 11:30–14:30 Adelaide timer fits both
local versions of those hours. It begins half an hour before the regulated SA
period. Neither timer is a recommendation.

With 4.7 kW heating and no solar, following the listed window allows **7.55
kWh** of useful grid input, against **3.9 kWh** on the fixed timer. The house
still imports 16.45 kWh during the four hours. With 10 kW solar and 32 kWh
usable, the fixed timer suffices in June and July. In May and August only the
final 15:00–15:30 half-hour can add a useful refill of 3 kWh. In May that
half-hour falls outside the regulated period. August needs the next
determination. Different sun or heating could change the choice.

**Reading the result** · For `exampleKind: 'timer'`, compare
`following.usefulInputKWh` and `fixed.usefulInputKWh` on each of the
[twelve dates](../../audit/sapn/charging.md#when-to-change-the-timer). They are
alternatives for the same home. `physicalInputKWh` covers the entire listed
window in both.

Declining grid charging removes the useful input while retaining the physical
ceiling and household imports. Check the smart meter, tariff, opt-in, ability
to schedule and charging rights. Four references have three separate timed
controlled-load blocks. Assume no draw on that circuit.

**Can I get the SOHO offer?** Check whether ENGIE treats your home business as
a residential account. Four listings require a home business. The retailer
excludes business customers from Solar Sharer. Look for
`facts.homeBusinessOnly`, `home-business-only`, and `residential-account`. All
eight require a smart meter even where Types 5 and 6 appear. The household
answers establish neither condition.

- `facts.listedWindows` retains both first tiers and excess rates. Only one
  season applies. The [projection](../ingest/timer.ts) requires the full detail
  review and checks the schedule. A missing or stale review stops admission.
- `regionalReference` describes the regulated offer in Adelaide through 30 June
  2027 and is null afterwards. It supplies no allowance to these listings. The
  [dated results](dated.ts) hold the split for `conflicting-hours` with
  `assumedDailyKWh` and `conditional` both null. No price, bill or permission
  follows. The [tests](../../test/integration/offers/timer.test.ts) cover the
  changes of clock and season, access, circuit, and vetoes.

### Radian weekends

**Should I set a weekend timer?** Both
[archived versions](../../audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study)
list 10 am–4 pm Adelaide time on Saturday and Sunday. A battery-only home
heating at 4.7 kW for four hours uses 18.8 kWh. Even with 17.2 kWh of physical
charging room, there is no first-tier refill left if the house takes its share
first.

Charging early could push more heating onto the listed 0.072727 AUD/kWh tail.
At 1 kW of house demand, 11 kWh remains for charging. With 10 kW of example
solar and the original heating, 9.3964 kWh of grid input covers the remaining
refill.

The [private projection](../ingest/radian.ts) checks the `radian` endpoint with
the `io-energy` brand, the two exact revisions, Type 4 meter list, circuit and
full weekly schedule. The 15 kWh daily example needs supporting general-use
wording and a two-tier schedule. The controlled-load circuit on IOR1219570MRE1
stays separate. Check access and charging rights on both versions.

Read `versions[key].datedExamples` for [these results](dated.ts). Each example
needs a complete local day inside the revision. Monday 14 June 2027 (`monday`)
is `inapplicable` with reason `no-window`. Saturday 12 June (`saturday` and
`lightSaturday`) uses the requested equipment and willingness with independent
4.7 kW and 1 kW loads.

An `indicative` split can have `firstChargeKWh: "0"`. A veto preserves house
use and physical limits. A `held` split omits the first-tier quantities and
retains independent limits when the hours are supported. All three net costs
are held. These examples supply no seasonal flows or picks. Run
`mise exec -- node --test test/integration/offers/radian.test.ts` with the
[reduced fixtures](../../test/fixtures/offers/radian.ts).

## Daily 24 kWh windows

**How much of the free window can I use while heating?** On both Monday 14 June
and Saturday 12 June 2027, a battery-only home drawing 4.7 kW has 1.3 kW left
on a 6 kW connection. Over three hours the house imports 14.1 kWh and the
battery can take 3.9 kWh, delivering 3.51975 kWh after losses. That leaves 6
kWh of the assumed shared tier unused. Another 4.7 kWh of heating falls outside
the window. With 10 kW solar and 32 kWh usable, the June example needs 9.3964
kWh from the grid for later demand.

Use the local hours in each [indicative example](dated.ts). The standing offers
in this group list noon through 14:59 on the contract clock, including the
[six discovery revisions](../../audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study).
The June standing examples use noon–3 pm in Adelaide. `assumptions.localHours`
remains false when a listing uses AEST, even if a reviewed window resolves to
local time. Separate controlled loads never enter the split.

### Trace the CovaU timer

1. Match [the reviewed pair](../../audit/sapn/daily.md#covau-standing-clock).
   `COV1117999SRE1@EME` is general use. `COV1165753SRE1@EME` adds three timed
   blocks that end in December 2026. The June 2027 general-use example
   survives. Only the latter needs `controlled-load-dates`.
2. After [listing agreement](pilot.md#private-build), the
   [daily adapter](../ingest/daily.ts) checks the weekly schedule, eligibility,
   block types, and dates. [Pilot validation](catalogue.ts) checks the
   [exact revision](pilot-daily.ts), meter order, circuit, dates, clock, and
   prices. A private projection alone cannot add a new pilot member.
3. [chargingWindow](dated.ts) keeps `facts.freeWindow.clock` at AEST. With the
   exact review, use noon–15:00 Adelaide time. Without it, 11:30–14:30 gives
   physical bounds only, `unverified-hours`, and no `firstChargeKWh`. A
   half-hour error could put 0.65 kWh outside the window. The SolarMax switch
   has no effect.
4. Follow the
   [CovaU standing clock tests](../../test/integration/offers/daily.test.ts)
   through a borrowed review and a changed circuit. Confirm opt-in, smart
   metering, timer settings, and grid charging rights before acting.

### Other standing revisions

Use the [daily cases](../../test/integration/offers/daily.test.ts) for these same
June loads. Check the exact revision and its separate circuit in the linked
evidence. A positive rate on a separate circuit still applies during free
general use. Assume it draws no power while charging.

**Leave a fixed AEST timer running?** —
[Sumo](../../audit/sapn/daily.md#sumo-standing-clock) and
[Tango](../../audit/sapn/daily.md#tango-standing-access-and-clock) need the
same local clock review. Check Sumo credit dates, Tango access, units, and
legacy feed-in rights.

**Start at 11?** — [Diamond](../../audit/sapn/daily.md#diamond-standing-pair)
prints conflicting hours. Only local noon–15:00 is supported here.

**Rely on last year’s hot water price?** —
[1st Energy](../../audit/sapn/daily.md#1st-energy-standing-pair) has separate
dates on the controlled version.
[GloBird, Powershop, and Alinta](../../audit/sapn/daily.md#review-effort-for-daily-additions)
illustrate different block counts and expiry. Check the exclusive ends on
GloBird and Future X separately from their recurring products.

**Select a Lumo reference?** —
[TU and SR](../../audit/sapn/daily.md#review-effort-for-daily-additions) have
general use only, SRCL adds one rate and
[TUCL](../../audit/sapn/daily.md#timed-lumo-controlled-load) adds three. A
changed [incentive](../../audit/sapn/revisions.md#lumo-incentive-review) holds
the split while preserving the 24 kWh listing and physical room.

A listed tier alone needs a quantity, tail, and supporting terms. A shared daily
reset and house-first allocation remain assumptions unless independently
reviewed. A charging veto gives zero while preserving house use. A hold omits
the quantity.

### Reviewed daily allowances

**If I use 18 kWh on Saturday, will I have enough left to refill on Sunday?**
For [Flow Standing](recurring.md#flow-power), the
[five AGL and OVO standing offers](../../audit/sapn/daily.md#reviewed-agl-and-ovo-allowances),
[Origin Standing](#origin-standing-solar-sharer),
[Amber](#amber-fixed-standing),
[CovaU](../../audit/sapn/daily.md#covau-standing-clock),
[Diamond](../../audit/sapn/daily.md#diamond-standing-pair),
[Red Energy](#red-energy-standing-solar-sharer),
[Sumo](../../audit/sapn/daily.md#sumo-standing-clock) and
[Tango](../../audit/sapn/daily.md#tango-standing-access-and-clock), Sunday
starts with another 24 kWh. On 12 and 13 June 2027 a battery-only home can use
14.1 kWh for heating and draw 3.9 kWh for charging each day. That delivers
**7.0395 kWh** over two evenings after losses. With 10 kW solar and 32 kWh
usable storage the two grid refills deliver **16.9605 kWh**. A grid veto keeps
the house share and removes both refills.

| General-use evidence | AGL Solar Sharer | OVO Basic Standing Solar Sharer |
| --- | --- | --- |
| Captured period and quantity | P1Y with a 24 kWh block | P1D without a quantity |
| Reviewed example | 24 kWh daily, noon–3 pm Adelaide time | Same daily allowance and hours |
| Excess rate | $0.178756/kWh | Unknown. The nearby Solar Sponge rate cannot fill the gap. |
| What to check | Smart meter, network tariff, reasonable use, and any separate circuit | Smart meter even if Type 5 is listed. The separate CL1 dates ended in June 2024. |

The example connection can draw at most 18 kWh in three hours. The missing OVO
excess price stays visible without blocking this example. Check opt-in, fees,
simultaneous loads and grid charging rights. The calculation reserves
general-use house imports first and assumes no separate circuit uses connection
capacity during the window. These reviewed offers remain outside annual
estimates and picks.

**Reading the result** · `facts.freeWindow` preserves `period`, any
`listedBlockKWh` and the actual `excessAUDPerKWh`. All reviewed rows here have
`listedDailyKWh: null`. The [private selection](../ingest/catalogue.ts) binds
`solarSharerSha256` to a complete reviewed detail. Only `reviewedSolarSharer`
crosses the boundary as evidence of that match.

[Each example](dated.ts) resolves `solarSharer` for its local date,
independently of the decision instant. `consecutiveDays` repeats the heating
profile on Saturday and Sunday. Its totals already include Saturday. Never add
them to the separate Saturday example.

Missing, borrowed, or stale reviews leave the physical bounds. Check
`solar-sharer-review` and the held reason, `unverified-reset` on AGL or
`missing-volume` on OVO. On Diamond a listed 24 kWh with a stale review gives
`unverified-allowance`. A missing quantity gives `missing-volume`. A date or
clock outside the reviewed rule cannot establish the allowance. Run
`mise exec -- node --test test/integration/offers/solar-sharer.test.ts` for the
[portable cases](../../test/integration/offers/solar-sharer.test.ts).

### Red Energy Standing Solar Sharer

[All four references](../../audit/sapn/daily.md#red-energy-standing-references)
explicitly include charging in primary load.
`solarSharer.retailerBatteryCharging: 'included-in-primary-load'` survives a
veto but disappears on stale review. Neither `gridPermission` nor the example’s
`permission` follows from it. Lumo cannot borrow it.

### EnergyAustralia Standing Solar Sharer

[Both revisions](../../audit/sapn/daily.md#energyaustralia-standing-pair)
average 24 kWh per day over the bill. Read `billingPeriodAverageKWhPerDay`
separately from `dailyKWh`. The 6 kWh unused in this example cannot establish
the bill balance. A stale review withholds the average and split. Check
voluntary `power-response-events` and opt-out separately. No dispatch, event
payment or legacy credit enters either example.

### Amber fixed standing

**Can I use Amber’s free hours if I want to avoid wholesale prices?**
[AMB1127898SRE1@EME](../../audit/sapn/study.md#amber-solar-sharer-and-winter-charging)
offers fixed rates and zero retailer credit for exports. Switching means giving
up the Amber app and SmartShift. There is no subscription. Check that you can
set your own noon–3 pm Adelaide timer and charge from the grid.

The feed lists Type 0 only. Confirm smart-meter and tariff eligibility with
Amber before opting in. Also check direct debit, fees, and whether billing is
monthly as listed or quarterly as Amber describes.

**Will that cover the evening?** With 4.7 kW heating and a 6 kW connection, the
battery can draw 3.9 kWh in three hours. After losses that leaves **8.48025
kWh** of the 12 kWh evening and overnight demand to cover each day. With a 32
kWh battery and 5 kW solar the June example leaves **1.44075 kWh**. With 10 kW
solar it covers the full demand. Check `consecutiveDays.firstShortfallKWh` and
`secondShortfallKWh`. Those gaps account for stored solar as well as the grid
refill.

**Reading the result** · The [private builder](../ingest/daily.ts) checks
`fixedPriceSha256` independently of `solarSharerSha256`. Only this exact
revision can have `facts.fixedOffer`. Its reviewed terms resolve market
exposure while `meter-conflict` and `billing-frequency` remain open. The source
lists a 24 kWh P1D block at zero then $0.178756/kWh. Read the effective
allowance from each dated example. The listed block alone cannot activate the
split.

- A null `fixedOffer` holds the split as `unverified-pricing` and the retailer
  credit as unresolved. Retain the physical limit and check the pricing review.
- Withdrawing only the allowance review keeps the fixed terms and zero credit.
  The split is held as `unverified-allowance`. Neither hold means the volume is
  missing.
- [Portable tests](../../test/integration/offers/amber.test.ts) cover both
  withdrawals and the historical brand screen. Neither the exception nor a
  preset establishes eligibility, a working timer, or permission.

### Origin Standing Solar Sharer

**What happens above 24 kWh?** On
[ORI1139976SRE4@EME](../../audit/sapn/daily.md#origin-standing-excess-rate),
the reviewed terms point to Solar Soak, listed at $0.17875/kWh. The example’s 6
kW connection limits three hours of imports to 18 kWh. The excess rate makes no
difference to that refill. It matters if a home can draw more than 24 kWh in
the window. Confirm local availability, smart metering, enrolment, charging
rights, fees, and feed-in eligibility.

**Would a lower excess rate help with winter heating?** With 5 kW of solar and
32 kWh usable storage, the house draws 8.25 kWh and the charger can take 9.75
kWh. That leaves 6 kWh of allowance unused and a **1.44075 kWh shortfall** for
later demand after solar and losses. A longer window could help this home. A
lower excess price cannot increase its charging time.

**Reading the result** · The annual period remains `P1Y`. The noon band has no
quantity or second price. Read the daily allowance from the example’s
`solarSharer` and the reviewed reference from `facts.freeWindow.namedExcess`. A
null reference means the price is held. Withdrawing just the price link
preserves the reviewed refill.

A stale full review holds both, retains the physical limit, and flags the reset,
absent quantity and excess price. The
[portable checks](../../test/integration/offers/origin-standing.test.ts) keep
this evidence separate from OVO Solar Sponge and Origin’s market offers.

### Market noon timers

**Does a market plan give me the same refill as standing Solar Sharer?** The
[six reviewed market references](../../audit/sapn/daily.md#market-noon-offers)
list 24 kWh of general use from noon to 3 pm Adelaide time each day. On the
June heating example that leaves a conditional 3.9 kWh for the battery with no
simultaneous controlled load.

Check grid charging rights, connection limits, and the applicable circuit.
Daylight needs interval metering and opt-in. Kogan and Powershop require a
smart meter and card or direct debit details at sign-up. Confirm Kogan’s excess
rate before relying on it above 24 kWh.

Read `offerType: 'MARKET'` and `freeWindow.reviewedMarketTerms` for these
examples. A match supports the house-first split for each independent day.
There is no regulated guarantee or two-day result. On changed or missing
evidence look for `market-terms-review`. A held result preserves physical
limits and identifies missing quantity, missing excess, or
`unverified-market-terms`. The [private review](../ingest/daily.ts) covers the
entire detail. Keep the digest and raw terms out of the worker.

### FREELUNCH hours

**Can I set my battery timer for 11 am?** Wait for GloBird to confirm the
[exact reference](../../audit/sapn/daily.md#market-noon-offers). The SA tariff
lists **noon–3 pm** on both circuits. December MRE3 incentives say **11 am–2
pm**. October MRE2 incentives say **11 pm–2 pm**. Treat 23:00 as a disputed
start. It establishes no overnight window. Confirm hours, the 24 kWh reset,
circuit scope and grid charging access before scheduling.

**How much charging room would I have?** Using only the listed hours on Monday
14 June 2027, a battery-only home running 4.7 kW of heating on a 6 kW
connection has 1.3 kW left. Over three hours that gives **up to 3.9 kWh of
battery input**. With just 1 kW running on Saturday the limit rises to 15 kWh.
Neither figure tells you how much will be free. The separate controlled load
stays outside both examples.

[Run the portable case](../../test/integration/offers/freelunch.test.ts) with
`mise exec -- node --test test/integration/offers/freelunch.test.ts`. Read
`facts.freeWindow.from` and `until` as the listed band, and `hoursHold` for the
[competing claim](../../audit/sapn/revisions.md#freelunch-hours-review). A held
example with `hoursBasis: 'listed-only'` has no timer recommendation or free
split. Show the physical limit beside the reason.

- `held / conflicting-hours` — The two sources disagree. Confirm both ends of
  the window before setting a timer.

- `held / unverified-hours` — A changed or missing incentive or review leaves
  the hours unresolved. The previous claim drops out.

- `held / missing-volume` or `missing-excess-price` — Check the allowance or
  the price above it. Both questions can also appear in `checks` during an
  hours dispute.

- `held / shared-daily-tier` — Check whether the house and battery can share
  the tier under the remaining terms.

- `indicative` with `firstChargeKWh: "0"` — The example allocates zero to
  charging, for instance after a veto or when the house uses up the allowance.

## Dated sale options

### CovaU EVMax

**Sell one spare solar kWh at 4 pm or wait until 8:30 pm?** The
[historical revision](../../audit/sapn/sales.md#evidence-for-the-nine-revisions)
lists 2¢/kWh from 16:00 to 23:00 fixed AEST, end exclusive, and zero otherwise.
Check the smart meter and clock before relying on these Adelaide times. The
SolarMax setting has no effect here.

| Example day | Paying hours in Adelaide | Direct at 16:00 | Stored at 20:30 | Change from waiting |
| --- | --- | ---: | ---: | ---: |
| 12 January 2027 | 16:30–23:30 | 0¢ | 1.805¢ | +1.805¢ |
| 12 June 2027 | 15:30–22:30 | 2¢ | 1.805¢ | −0.195¢ |

[These examples](dated.ts) assume 1 AC kWh left after household use in the half
hour starting at 16:00, with spare inverter and export capacity. The ordinary
monthly day has no solar then. At 95% each way, storing the kWh requires 0.95
kWh above reserve and delivers 0.9025 kWh for sale. [surplusKWh](surplus.ts)
compares conditional credits for that quantity only. No grid refill, wear cost,
change in household purchases or proposed dispatch enters the calculation.

Read `datedExamples.january` and `.june`. Missing solar or less than 2 kW of
array or inverter power leaves the schedule visible. No battery, insufficient
space above reserve, Set and forget or declining stored sales leaves only the
direct option. An unanswered preference allows a conditional illustration.
Check export origin, eligibility, `directExportPermission` and
`storedExportPermission` separately. Both rights stay unknown. A missing price
holds only dependent amounts. Inspect `directHold` and `storedHold` when a
credit is null.

The [private projection](../ingest/evmax.ts) requires both daily bands,
including the overnight outside hours. The [catalogue](catalogue.ts) checks the
exact market revision and the [dated result](dated.ts) needs a full AEST day
inside the revision and benefit, including the previous overnight start.
Seasonal and annual costs stay held. Run
`mise exec -- node --test test/integration/offers/evmax.test.ts` with the
[portable fixture](../../test/fixtures/offers/evmax.ts).

### GloBird EASYEV

**Should I keep a spare kWh until 8:30 pm?** Selling at 4 pm earns **2¢** on
[both SA references](../../audit/sapn/sales.md#easyev-sale-timing). At 95%
efficiency each way, waiting delivers 0.9025 kWh at the same price and earns
**1.805¢**. Both dates use Adelaide time, including January. The
[spare energy and hardware assumptions](#covau-evmax) apply. This choice
assumes the home has already met its own needs. Check both export rights and
the origin of the energy.

Confirm a Type 4 smart meter and an EV you own or regularly access and charge
at home (`ev-at-home`). Only GLO1221661MRE1 has a separate controlled load. No
purchases, charging allowances, or annual costs enter this
[comparison](../../test/integration/offers/easyev.test.ts).

Read `datedExamples.january` and `.june` on the `surplus` row. The
[projection](../ingest/easyev.ts) requires a full market terms review. Both
undated P1Y export bands use the offer interval. The 0¢ rate in
`facts.retailer.listedOutside` covers 11 pm to midnight only. `gapMinutes` is
960 and `outsideAUDPerKWh` stays null. The separate noon audit uses wording
that the household calculation never applies.

### Keeping or selling morning solar

**Can I sell a morning kWh and still cover the evening and night?** On 12 June
2027 the 10 kW solar and 32 kWh battery home needs 9.3964 kWh of free charging
if it keeps all its solar. Selling one kWh directly from 9–11 am or storing it
for sale at 8:30 pm requires **10.3964 kWh** instead. The extra grid kWh serves
the home. Only the solar earns a credit.

Read [the June result](linked.ts) in `datedExamples.june`. Treat the three
questions independently.

- `charging` gives the physical room and the house-first split with no
  diversion. Confirm access even when `retailerBatteryCharging` reports product
  guidance. A charging veto keeps the house share.
- `spareSale` assumes an extra AC kWh already spare in a morning half hour with
  sufficient capacity. A grid veto or disputed refill need not prevent this
  price comparison. A stored-sale veto leaves only the direct option.
- `alternatives` compares keeping all the solar, selling directly, and waiting.
  Choose one. The [June allocation](midday.ts) preserves 8 kWh for the evening,
  4 kWh overnight and 2 kWh reserve. `reason` explains a missing alternative.
  With 15 kWh usable, direct sale fits but waiting needs another 0.95 kWh of
  storage. Read `cases` only within the relevant question. Never add gains or
  treat a conditional sale as a bill.

**AGL Three for Free** · Confirm SA hours, network tariff, smart meter,
qualifying generator and the inverter or export limit of 10 kVA per phase. The
general reference keeps
[its hours conflict](../../audit/sapn/sales.md#linked-sale-reviews). The other
two use noon–3 pm and 24 kWh daily conditionally. At 5 kW solar the home falls
1.44075 kWh short even without a sale. A genuinely spare kWh returns 0¢
directly or 13.5375¢ after storage. The 15¢ rate applies to this example sale
only.

**Origin Battery Charge** · The fourth hour from 11 am lets the 5 kW home
replace a sale. Check tariff, smart meter, net metering, government feed-in
status and separate battery export setup. The reviewed 28 kWh resets daily. The
export allowance averages 10 kWh per day **over the bill**. The
[test cases](../../test/integration/offers/linked.test.ts) leave 1, 0.5, or 0 kWh
after earlier qualifying exports. They test both disputed outside rates with a
hypothetical 3¢ excess. With no peak allowance left, waiting earns 2.7075¢,
beating 2¢ now but losing to 3¢. Verify both rates and the balance before
choosing.
