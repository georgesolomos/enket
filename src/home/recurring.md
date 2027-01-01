# Adelaide plan costs and credits

Use these examples to check the
[pilot’s annual comparison](pilot.md#how-to-read-costs).
Evening credits can change which plan costs less, but a credit alone
cannot establish a net bill. The
[revision ledger](../../audit/sapn/revisions.md)
records the source decisions. Check [dated actions](dated.md) separately.

## Worked recurring comparisons

- [Pay for a refill](#origin-battery-earner) — Only purchases displaced after
  losses count. See [Origin](../ingest/origin.ts) and
  [quote](#agl-battery-rewards). Check against
  [Peak hours](../../test/integration/offers/origin.test.ts).

- [Sell stored solar](#flow-power) — Adjusted purchases prevent a net bill. See
  [Flow](../ingest/adjusted.ts). Check against
  [Credits](../../test/integration/offers/flow.test.ts).

- [Accept a reward](#standard-zerohero) or [pay on time](#four4free) —
  Participation and payment conditions differ. See
  [GloBird](../../audit/sapn/README.md#zerohero). Check against
  [Payment reversal](../../test/integration/offers/four4free.test.ts).

- [Move a timer](#solarmax) — AEST moves the heating overlap. See
  [SolarMax](../../audit/sapn/README.md#solarmax). Check against
  [Clock reversal](../../test/integration/offers/solarmax.test.ts).

- [Start heating at 11](#dodo-solar-sharer) — Noon protection leaves an earlier
  paid hour. See
  [Dodo](../../audit/sapn/solar-sharer.md#worked-dodo-solar-sharer-revisions).
  Check against [Circuit split](../../test/integration/offers/dodo.test.ts).

- [Stay on flat rates](#agl-standing-offer) — Equal blocks remove the need for
  prior usage. See [AGL](../ingest/agl-standing.ts). Check against
  [Future X comparison](../../test/integration/offers/agl-standing.test.ts).

### Flow Power

[Standing FP11199353SRE1@EME](../../audit/sapn/daily.md#flow-power-standing-offer)
explicitly includes charging in the daily 24 kWh. A changed review removes that
statement and holds the split. The
[market fixtures](../../test/fixtures/offers/flow.ts) below leave adjusted
purchases unresolved.

| Daily example at 10 kW solar, 32 kWh usable | 4Free | Happy Hour, time of use or single rate |
| --- | ---: | ---: |
| Summer, Set and forget, no stored sales | $0 | $0 |
| Summer, Balanced, 8.25 kWh sold | $1.65 | $2.8875 |
| Summer, Maximise earnings, 16.5 kWh sold | $3.075 | $5.40 |
| Winter, free house use and battery input | 0.80 and 3.06 kWh | Neither |
| Seasonal net and annual cost | Held | Held |

- **Access.** No reviewed EV requirement on these three rows.
  [Separate probes](../../audit/sapn/revisions.md#flow-access-review) add `ev`
  and `requires-ev`. Happy Hour EV also needs an `existing-customer` and flags
  `closed-to-new-customers`. Missing equipment keeps exclusion reasons without
  flows.
- **Sales.** [Assume](../ingest/adjusted.ts) volume order in the overlapping
  17:30–21:30 bands. After 15 kWh daily, 4Free drops from 20¢ to 5¢ and Happy
  Hour from 35¢ to 10¢. The overnight band pays zero. Hold dependent credits
  without an order or a needed tail. Supply remains visible. Adjusted import
  estimates cannot justify a paid refill.
- **Capacity.** [After reserve and home use](adjusted.ts), (32 − 2) × 0.95 − 12
  = 16.5 kWh remains. The 18–21 sale shares two inverter hours with the house.
  Deduct diverted solar from direct exports. Never sell a grid refill. Balanced
  offers half. Set and forget or `storedSales: 'decline'` leaves physical room
  only.
- **Free imports.** Count house use first against both 4Free limits at 11–15.
  Apply 8 kWh each hour without carry and 32 kWh daily.
  [Tests](adjusted.test.ts) vary each cap beyond the normal 6 kW connection.
  Missing evidence holds a used window. `none` records verified absence.

#### Flow sale comparisons

**Do earlier exports change the value of keeping another kWh?** Yes. With 14.5
kWh already exported in the 5:30–9:30 pm window, only the next 0.5 kWh earns
the premium. Compare selling one spare solar kWh for zero at 4 pm with
exporting 0.9025 kWh after storage at 8:30 pm. Assume eligibility and room
above reserve for this example only.

| Earlier qualifying exports | Happy Hour including EV | Happy Hour Plus | 4Free including EV |
| --- | ---: | ---: | ---: |
| None | 31.5875¢ | 36.1¢ | 18.05¢ |
| 14.5 kWh | 21.525¢ | 24.025¢ | 12.0125¢ |
| 15 kWh or more | 9.025¢ | 9.025¢ | 4.5125¢ |

Read `datedExamples.january.cases` and `.june.cases` for the
[eight exact references](../../audit/sapn/sales.md#flow-sale-reviews). Each
`remainingWh` describes one possible daily balance across all qualifying
exports. Never add the cases. A storage veto preserves only the independent
direct sale. A missing second price holds a sale crossing the tier. Neither
free charging nor a bill follows.

All eight are `comparisonOnly`. Keep the [P7 screen](flow-sale.ts) (five Type 0
and three market exposure exclusions) separate from household eligibility.
Happy Hour and EV are closed. Plus assumes enrolment by 31 December 2026. The
4Free limits fund no sale. Check two-way tariffs, direct debit, EV access and
export rights. [Full review](../ingest/flow-sale.ts) and
[tests](../../test/integration/offers/flow-sale.test.ts) cover tier order, veto
and expiry.

### Standard ZEROHERO

[Both circuits](../ingest/zerohero.ts) require solar, a battery, and a smart
meter. Missing equipment excludes flows and prices. The
[sign-up checkbox](../../audit/sapn/README.md#zerohero) still allows
self-scheduling. VPP connection needs separate inverter details. `vpp` and
`retailerControl` default to `ask`. Even `allow` grants no permission. Exclude
event payments. Set these assumptions under `zerohero`.

**`assumeDailyTier`** — `true` tests the listed 50 kWh daily block at noon–3
pm, shared with house use. The conflicting 28-day rule and possible pauses
still need checking. Set to `false` to hold days that use the block. A missing
limit also holds those days.

**`eveningIncentive`** — `true` tests 10¢ total for the first 15 kWh at 6–9 pm,
then the 2¢ base. Set to `false` for the base alone. Declining stored sales
leaves direct solar at the published daytime 0¢.

**`rewardPercent`** — `85` tests the separate $1 reward on 85% of days with no
modelled 6–9 pm imports. Use an integer from 0 (off) to 100. Count it once,
including when an annual equivalent appears under discounts. Leave equality at
0.03 kWh/hour unresolved.

The [monthly example](day.ts) buys the 11 am heating shortfall at 45¢ before
uplift. Free charging shares the remaining three hours with the home. Balanced
and Maximise earnings can buy at 45¢ at 4–6 am to displace 52¢ peak purchases
after losses. Grid refills are for home use only. The controlled-load version
gives general-use days and holds the annual total.

**What changes the result?** At 10 kW and 32 kWh, Balanced offers 8.25 kWh of
stored solar on a summer day. Indicative daily cost is $2.035 supply − $0.825
export credit − $0.85 reward = **$0.36**. With only the base credit it becomes
$1.02. With the incentive but no reward it becomes $1.21. Maximise earnings
sells 16.5 kWh for $1.53 with the incentive.

[Independent tests](../../test/integration/offers/zerohero.test.ts) also check
the 4.4 kW Balanced reference at about $648/year for the
[payment example](../../design/prototype.md#payment-discounts). No annual
ranking or permission follows from these examples.

### FOUR4FREE

**Does paying on time change the choice?** In the
[portable comparison](../../test/integration/offers/four4free.test.ts), a 4.4 kW
solar home with 32 kWh usable and Balanced pays an indicative **$648.34/year on
standard ZEROHERO**. Both plans use the same equipment, usage, and weather.
These examples use the general versions.

| Pay on time | Direct debit | Assumed discount | FOUR4FREE per year | Lower annual example |
| --- | --- | ---: | ---: | --- |
| Yes | Yes | 3% | $639.49 | FOUR4FREE by $8.84 |
| Yes | No | 2% | $646.72 | FOUR4FREE by $1.62 |
| No | Yes | 0% | $661.17 | ZEROHERO by $12.84 |
| No | No | 0% | $661.17 | ZEROHERO by $12.84 |

**How to reproduce it.** Pass
`home: { postcode: '5000', solar: true, battery: true, solarKW: 4.4 }` with the
fixture instant to [compareHome](compare.ts). The optional `payment.payOnTime`
and `payment.directDebit` booleans both default to true. The
[test](../../test/integration/offers/four4free.test.ts) constructs the two-plan
catalogue and runs all four cases. Neither switch authorises a payment or
establishes eligibility.

The winter refill covers remaining household needs. Summer supplies 615.282715
kWh of evening sales over 182 days after home use, losses, and the half-share on
Balanced. The annual example is 365 × $1.98 × (1 − discount fraction) −
$61.5282715. **Compare before rounding.** With the extra 1% the difference is
$8.8448772, which the prototype displays as $9.

The extra 1% requires both conditions. Confirm that the discounts add on the
same charges. Where energy purchases occur, discount supply and all usage
including paid refills before subtracting credits. Keep gross amounts and the
deduction separate. Missing or conflicting evidence holds a requested discount
and the net, leaving independent amounts visible. A one-off credit is an
excluded note confined to its revision. Neither selected revision has one.

**What the hours mean.**
[Both versions](../../test/fixtures/offers/four4free.ts) share the first 30 kWh
of general use daily at 11 am–3 pm between the house and battery. The listed
20¢ excess before uplift is beyond the example connection's four-hour maximum
of 24 kWh. With a battery alone, winter heating leaves 5.2 kWh for charging.

Balanced can buy another 3.6643 kWh at 4–6 am to cover the evening peak after
losses. Check smart metering, access, and charging rights. The controlled
version retains general-use days and holds the annual amount.

**What the exports assume.** From 4–11 pm the listed prices are 10¢ then 6¢ on
the general version, or 8¢ then 5¢ with controlled load. The
[private projection](../ingest/four4free.ts) retains the yearly period and the
11 pm–midnight zero band. A daily reset after the first 30 kWh needs matching
wording and an explicit tier interpretation.

Extending zero to daytime separately needs the all-other-hours clause. Verify
both assumptions and stored-solar rights. The 6–9 pm example cannot reach the
tail, so the tests also price 29,999, 30,000, and 30,001 Wh directly against
each projected schedule.

### SolarMax

**Which timer should I set?** The
[selected Adelaide revision](../../test/fixtures/offers/solarmax.ts) lists
fixed AEST. The [plan terms](../../audit/sapn/README.md#solarmax) describe a
local default with exceptions. Confirm which takes precedence. Pass
`solarMaxClock: 'LOCAL'` (the prototype default) or `'AEST'` to
[compareHome](compare.ts). Each run keeps one SolarMax row with the same key,
unresolved clock precedence and the assumed timer in Adelaide time. Other plans
keep their own hours.

| Assumption | Free imports, Adelaide | Evening sales, Adelaide |
| --- | --- | --- |
| Local all year | 11 am–2 pm | 6–9 pm |
| Fixed AEST in daylight time | 11:30 am–2:30 pm | 6:30–9:30 pm |
| Fixed AEST in standard time | 10:30 am–1:30 pm | 5:30–8:30 pm |

**The clock can change the choice.** With 6 kW of solar, a 32 kWh usable
battery and Balanced, the indicative SolarMax cost is **$485.09/year on local
time** or **$572.06/year on fixed AEST**. General ZEROHERO is **$549.62/year**
under either assumption, including its conditional incentive and reward. Fixed
AEST moves the last half hour of winter heating into peak rates.

The additional free half hour at 10:30 am already has solar. The example avoids
a simultaneous surplus and grid refill. Daily winter purchases rise from about
70¢ to $1.18. In the
[battery-only case](../../test/integration/offers/solarmax.test.ts) the early
half hour is available, so charging increases from 3.9 to 6.25 kWh. Higher
heating costs still outweigh the saving on overnight refills.

**Two ways to check the clock.** Keep the same December readings to reproduce
the [import](../../review/timed.md) and
[direct export](../../review/exports.md) exercises. Local versus fixed AEST
gives $1.0041 versus $1.3238 before purchase uplift and 35¢ versus 25¢ of
direct credits. The [household example](solarmax.ts) instead moves the battery
timers.

It splits demand and charging at half hours, keeps heating at 11 am–3 pm,
serves 4–8 pm before midnight–4 am and considers cheap top-ups at 4–6 am.
Summer uses the daylight offset of 15 January 2027 and winter the standard
offset of 15 July 2027. The repeated days approximate the transition months.
They cannot verify a chronological bill.

**What a sale gives up.** At the default 10 kW and 32 kWh, Balanced sells 8.25
kWh on a summer evening for $1.2375. It diverts 8.25 ÷ 0.95² kWh of daytime
solar worth about 46¢. The remaining direct credit is about $1.49. Together
they cover $1.71996 supply and leave a **$1.01 credit**. `displacedCreditAUD`
explains the difference and has already been removed from `daytimeCreditAUD`.

[Shift only when the price covers losses](sales.ts). Never sell grid energy.
The shared inverter limits larger sales to 26 kWh local or 27 in daylight time
and 25 in standard time with fixed AEST.

**Conditions to check.** The [private projection](../ingest/solarmax.ts)
verifies the all-week schedule and absolute feed-in dates. Assume
contract-midnight resets and the first 50 kWh shared between the home and
charging at zero, then 31.97¢ before uplift. Assume successive evening tiers of
15¢ for 30 kWh then 5¢, with 5¢ outside.

The example connection and inverter cannot reach either tail. The portable
tests cross each limit by one Wh. Without a tier interpretation, hold dependent
sales and retain the independent direct rate. Check smart metering, general
supply without controlled load, overnight access, tax basis, solar agreement,
stored-solar rights and benefit interactions. No scenario grants permission.

### Dodo Solar Sharer

**When can I start heating?** Both
[Adelaide standing offers](../../test/fixtures/offers/dodo.ts) start the zero
rate at noon local time. A battery-only home using 4.7 kW for heating from 11
am to 3 pm has 1.3 kW left on its 6 kW connection. The
[winter comparison](../../test/integration/offers/dodo.test.ts) keeps the 11 am
purchase in `beforeNoonHouseKWh` even if the noon terms are incomplete.

| Winter day, Balanced | House purchases at 11 am | Free house use | Free battery input |
| --- | ---: | ---: | ---: |
| Free 4, 11 am–3 pm | 0 kWh paid | 18.8 kWh | 5.2 kWh |
| Solar Sharer, noon–3 pm | 4.7 kWh paid | 14.1 kWh | 3.9 kWh |
| Solar Sharer with controlled load, general use only | 4.7 kWh paid | 14.1 kWh | 3.9 kWh |

Both versions cover the first 24 kWh per day shared by the house and battery.
The version without controlled load also lists the excess price of 17.8756¢/kWh
before uplift. The example connection can draw at most 18 kWh in three hours.
Separate tests cross the listed threshold by one Wh.

Balanced can buy another 12 ÷ 0.95² − 3.9 = **9.3964 kWh** at 10 am–noon and
3–4 pm at the same shoulder price. This brings the indicative winter day to
**$4.57** including supply. Set and forget skips paid charging. A grid charging
veto stops both refills and leaves household imports in place.

**Does the missing volume change the choice?** The
[two verified revisions](../../audit/sapn/solar-sharer.md#worked-dodo-solar-sharer-revisions)
give the same general-use examples. With 10 kW solar and 32 kWh usable, both
give **$1.41/day in summer and $2.26/day in winter**. The separate
controlled-load circuit is excluded from both seasonal examples and holds the
whole-home annual amount.

The [private selection](../ingest/catalogue.ts) supplies a reviewed digest
independent of the incoming capture. The worker uses
`facts.freeWindow.reviewedSolarSharer` to resolve `solarSharer` on the Adelaide
decision date. The controlled version keeps `listedDailyKWh` and
`excessAUDPerKWh` null. It can use the
[regulated minimum](dated.md#regulated-solar-sharer) through 30 June 2027.

Above that quantity, household imports need an excess price. With a missing
review or after expiry, a used window needs independent evidence. The prototype
retains the earlier hold.

**Will I receive the 1¢ credit?** Check opt-in, network tariff, Type 4 or 4a
metering, grid charging rights, and eligibility for an ongoing small solar
contract. Both panel and inverter ratings must be at most 10 kW. A larger
rating or an unverified condition holds the credit on positive direct exports.
No stored sales are proposed.

The listed credit runs from 1 July 2026 through 30 June 2027 inclusive in
Adelaide. The seasonal examples use the decision date. Unlike the prototype,
the December 2026 comparison withholds a full year depending on that credit
because it ends during the year. A battery-only home needs no credit.

### AGL Standing Offer

**Will a flat plan reward a battery timer?** Neither
[Standing Offer](../../test/fixtures/offers/agl-standing.ts) nor
[Future X Anytime](../../test/fixtures/pilot.ts) has cheap hours. Shifting grid
purchases through the battery would add losses. The
[portable comparison](../../test/integration/offers/agl-standing.test.ts) buys 4
× 4.7 kWh of heating, 8 kWh in the evening, and 4 kWh overnight on both plans
for a battery-only winter day.

| Indicative daily example | AGL Standing Offer | Future X Anytime |
| --- | ---: | ---: |
| Winter, battery only, 30.8 kWh bought | $14.71 | $14.71 |
| Winter, 10 kW solar and 32 kWh usable | $4.04 | $4.00 |
| Summer, same systems | $1.80 | $0.63 |

**What changes the choice?** Both plans store spare solar for the house. In
summer that takes 12 ÷ 0.95² kWh of input and leaves 39.04 kWh/day for direct
export. Future X’s conditional 3¢ credit is worth about $1.17/day. AGL lists
0¢. Neither example sells stored energy. A missing credit holds only days with
exports. Future X’s end date still prevents a full-year comparison at the
December decision date.

**Why can we use one import price?** The
[private projection](../ingest/agl-standing.ts) checks the exact Adelaide
general-use revision. Both prices in the annual block are $0.381002/kWh before
the illustrative 10% uplift. The first covers 4,000 kWh. The
[catalogue](catalogue.ts) keeps both decimal strings and requires exact
equality before using a flat price.

A difference would require knowing how much the home has already bought in the
tariff year. A sunny day buying nothing still needs only supply and direct
credits when the block structure and optional charge are known.

**What to confirm.** Both offers assume kWh for the missing import unit. AGL
supply is $1.636828/day before uplift. Exclude optional 100% GreenPower at
1.1¢/kWh. Confirm the applicable network tariff, meter, fees, export
entitlement and tax basis. Keep the separate
[Battery Rewards quote](../../design/prototype.md#agl-and-origin-evening-exports)
outside this archived offer.

### Origin Battery Earner

**How much is worth buying overnight?** The
[three portable versions](../../test/fixtures/offers/origin.ts) share a 5–9 pm
local peak every day. The 4–8 pm example uses 2 kWh per hour. Only 5–8 pm
overlaps, so the [day calculation](day.ts) reserves battery output for those 6
kWh first. The first 2 kWh and the 4 kWh midnight load cost the same as a
refill. Buying extra for them would waste energy in conversion.

| Battery only, 32 kWh usable | Set and forget | Balanced or Maximise earnings |
| --- | ---: | ---: |
| 4–6 am grid charging | 0 kWh | 6.6482 kWh |
| Peak purchases | 6 kWh | 0 kWh |
| Winter day including supply | $13.56 | $12.22 |
| Annual amount | Access unconfirmed | Access unconfirmed |

The illustrative 10% uplift gives $1.8403/day supply, 58.96¢/kWh peak, and 33¢
otherwise. Winter heating uses another 18.8 kWh off peak. At 95% efficiency
each way, buying 6 ÷ 0.95² kWh saves about $1.34 on that day. A charging veto
leaves the 6 kWh purchase at peak. Smaller inverters can limit both the
two-hour refill and the three hours of discharge. The
[tests](../../test/integration/offers/origin.test.ts) check those limits
separately.

**What changes with solar?** With 10 kW solar and the same battery, Balanced
sells 8.25 kWh of spare stored solar from 6–9 pm on the example summer day. The
27¢ credit earns $2.2275 and displaces about 18.28¢ of direct solar at 2¢. The
[sale](sales.ts) uses one rate per window, with no uplift or stacking. A tie
after losses favours direct export.

Grid energy never earns a credit. The general version gives a **$0.99 summer
daily credit, $3.45 winter daily cost, and $452.09 annual example**. The annual
calculation uses unrounded monthly days.

**Which circuit?** The [private adapter](../ingest/origin.ts) checks each exact
revision, all seven weekdays, and the overnight band. ORI1214874MRE1@EME covers
general use. ORI1206310MRE1@EME also lists a 20.172¢ single-rate circuit.
ORI1214875MRE1@EME lists 12.679¢ from 9:30 am to 4:30 pm, 26.125¢ from 11:30 pm
to 6:30 am, and 38.324¢ otherwise. These separate prices are before uplift.
Neither circuit contributes battery charging or household consumption. Both
versions retain general-use days and withhold whole-home annual amounts.

**What to confirm.** Check Type 4 or 4a metering, network tariff, net metering,
absence of a premium feed-in tariff, the 50 kW inverter or export limit,
scheduling, and stored-solar rights. The three OTHER conditions leave access
without solar unanswered. The comparison keeps daily examples and holds the
annual amount in that case. No preset establishes eligibility or permission.

### AGL Battery Rewards

**What happens at midnight?** The
[postcode 5000 quote](../../design/prototype.md#agl-and-origin-evening-exports)
charges 48.004¢/kWh at 6–10 am and 3 pm–1 am. All 8 kWh of the 4–8 pm load and
the first 1 kWh of the following midnight–4 am load fall at peak. The remaining
3 kWh cost 31.207¢/kWh. Supply is $1.74603/day. All these prices and the
22.055¢/kWh daytime rate include GST.

| Battery only, 32 kWh usable, winter | Set and forget | Balanced or Maximise earnings |
| --- | ---: | ---: |
| 10 am–3 pm grid charging | 0 kWh | 11.2 kWh |
| Delivered after losses | 0 kWh | 10.108 kWh |
| Peak purchases | 9 kWh | 0 kWh |
| Other overnight purchases | 3 kWh | 1.892 kWh |
| Day including supply | $11.15 | $8.95 |

The 6 kW connection leaves 6 kWh for charging from 10–11 am. Heating and
household demand leave another 1.3 kWh per hour for four hours. At 95%
efficiency each way the battery covers all 9 kWh of peak use first. A smaller
inverter can leave room for an additional 4–6 am refill to cover peak demand.
The [day calculation](day.ts) limits discharge separately for the evening and
overnight loads. Grid energy never earns an export credit.

**Which plan could cost less?** With 10 kW solar and 32 kWh usable storage,
Balanced shifts 8.25 kWh of spare solar to 6–9 pm within the 5–9 pm window. The
26¢ total rate earns $2.145 and displaces about 9.14¢ of direct credit at 1¢.
Origin earns $2.2275 at 27¢. Origin costs less in summer, but AGL’s cheaper
refill helps in winter.

The quote gives a **$0.70 summer daily credit, $3.00 winter daily cost, and
$422.81 annual example** against Origin’s $452.09. SolarMax beats both on
Balanced. Maximise earnings puts the quote just $1.89 ahead of SolarMax over
the example year. Check address-specific prices and stored-solar rights before
relying on that margin.

**What to confirm.** The worked quote requires a battery. A battery-only home
retains daily examples pending confirmation of access without solar. Confirm
digital metering, the network tariff, absence of a government feed-in tariff,
and the inverter or export limit of 10 kVA per phase. The example’s kW settings
cannot establish compliance. The household schedules exports and VPP enrolment
is separate. No controlled-load terms were quoted. Eligibility, charging, and
export permissions remain unconfirmed.

**How to reproduce it.** Pass the
[portable quote](../../test/fixtures/offers/agl-rewards.ts) as the fourth
argument to `buildCatalogue`. It can stand alone or accompany archived
selections. The quote changes the catalogue ID and has its own key under
`result.quote.facts`. It has no regulator ID, inferred validity dates, or
archive provenance.

Omitting it or comparing outside 5000 returns `quote: null`. The
[tests](../../test/integration/offers/agl-rewards.test.ts) cover all four homes,
missing inputs, vetoes, and the nineteen archived results.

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

[Both subscriptions](../../audit/sapn/revisions.md#managed-subscription-review)
require VPP registration and retailer control. ENG1230061MRE1@EME adds timed
controlled load. ENG1230062MRE1@EME covers general use only. Zero general rates
throughout the AEST day sit inside a weekly subscription. VPP grid charging
uses the monthly allowance. Check usage, carry to anniversary, 20% fair-use
buffer, and actual backup reserve.

[subscriptionResult](subscription.ts) returns `unsupported` with
`monthly-allowance-and-retailer-control` inside pilot coverage. Retain facts
but withhold costs, timers, and independent actions. Missing solar or battery
excludes the home. `ownerQuestions` keeps unanswered choices. `ownerConflicts`
includes refusals of grid charging and stored sales as the retailer can charge,
pause, or export. The preset cannot answer these questions. See
[subscription tests](../../test/integration/offers/subscription.test.ts).
