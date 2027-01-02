# Can I keep ZEROHERO and run my own battery?

## Self-managed SA estimate

**Reviewed 2 January 2027 on 30b7fc4e.** At 5024 with 10 kW solar,
32 kWh usable, Balanced, and no controlled load, compare the new
ZEROHERO estimate of **$137.35 to pay** with the estimated **$489.92
credit** on Flow Happy Hour Plus. Choosing ZEROHERO as the bill
reference gives a $627.27 difference. Confirm the existing contract
before leaving it. At 5 kW export, Battery Earner takes the lead.

The earlier assessment held the full amount because VPP terms reserve
control. The owner chose a conditional estimate after the
[battery FAQ](https://www.globirdenergy.com.au/energy-saver/battery/)
distinguished the sign-up checkbox from providing inverter details.
It describes scheduling without connection and exporting from storage.
The [plan page](https://www.globirdenergy.com.au/energy-saver/zerohero/)
still requires qualifying equipment and continuing compliance. Confirm
both credits and dispatch rights before relying on them.

### Exactly which offers changed?

Only GLO1231516MRE1@EME and GLO1231517MRE1@EME. The [review](../../src/ingest/sa-battery.ts)
pins each SA Power Networks detail, including its geography, update,
class, effective date, and circuit type. Both have the same Buy and Sell
schedules. The controlled load version has a separate $0.23/kWh rate
and an explicit $0.00 extra supply charge before GST. Its existing
overnight example gives **$211.47 to pay**. No new circuit rule here.

- **Joining.** For a home with both systems, move the relevant offer
  into Matches. Require confirmation of compatible equipment, smart
  metering, connection terms, and consent. Declining VPP consent blocks
  switching. Self-management assumes no connection or automatic
  dispatch. Keep the plan under No required VPP. The three other
  ownership cases stay restricted and unpriced.
- **Charging.** Use the structured local daily tier from noon to 3 pm.
  Share 30 kWh across the home and grid charging, then 11¢/kWh including
  GST. The product page also refers to a standard 28-day cycle. Ask how
  it applies. Do not bank unused daily allowances.
- **Reward.** Estimate $1 for each modelled day below 0.03 kWh of grid
  imports in each local hour from 6 pm to 9 pm. Withhold equality as
  explained below. A different routine, greater consumption, or lower
  inverter limit can lose the reward. The $365 listing repeats this
  benefit. Never add it again.
- **Sales.** Count the inclusive 10¢/kWh once for the first shared
  15 kWh daily in the same evening window, then 1¢/kWh. Only direct solar
  gets 1¢/kWh on the adjoining 4–6 pm and 9–11 pm periods. Use surplus
  stored solar only. Exclude all critical event payments.

### Checks on the current edition

The [replay](incentives.mjs) compares the new schedule with the
independent direct-only schedule plus the original study assumptions.
Run from the root with the reviewed private edition.

```sh
mise exec -- node audit/market/incentives.mjs .enket/catalogues/30b7fc4e/store
```

All four original dollar examples below still agree for 5024. Turning
off stored sales alone gives $445.93 to pay. The opening split is now
188 Matches, 152 Restricted, and 132 annual candidates. The VPP filter
removes the two Restricted Ezi plans, leaving 188 Matches, 150 Restricted,
and 132 annual candidates. Keep the [filter recommendation](#does-the-vpp-filter-help)
for a separate decision. With a separate circuit the split is 157,
129, and 82. The annual picks stay the same. Check the three local
hours, annual reward, consent, and event exclusion alongside AGL
Battery Rewards offline.

For the general offer in 5024, keep 10 kW solar, a 10% battery
reserve, and the opening summer use. Change April–September daily
consumption and usable capacity. Each dollar represents one qualifying
day under the ordinary regional profile.

| Winter average | 8 kWh battery | 32 kWh battery |
| --- | ---: | ---: |
| Opening example, about 13.7 kWh/day | $365 | $365 |
| 25 kWh/day | $304 | $365 |
| 30 kWh/day | $273 | $335 |

Repeated daily profiles can lose a whole month's rewards together.
Real days vary. The [evening check](../../src/national/calculation.md#close-battery-choices)
flags close changes of leader separately. It does not reduce the
displayed reward by an assumed percentage.

Compared with f88605ec, only the two SA rows changed terms apart from
review times. Across 333 supplies this adds 666 annual comparisons for
homes with both systems in the combined ledger. No lost scopes or
changes of annual leader. The earlier discharge change repriced 1,248
Evoenergy and 1,232 TasNetworks comparisons. Moving the start date
also changed amounts on SA Power Networks and Energex. Repricing
those networks at the same instant isolated the two SA revisions.
All 10,838 feed revisions remain. Largest decoded file 2,789,169 bytes.

At 2113 on Ausgrid with both systems, timed three fresh local visits
per width in Chromium 161.0.8219.4 on macOS. From final submission to
usable picks, the median at 390 px went from 2.880 s to 2.907 s.
At 1434 px it went from 2.854 s to 2.846 s. All twelve visits picked
Origin Battery Earner at $602.71 annual credit. These are local samples
with variable background activity. Neither width measures a physical
phone or a hosted download.

## Earlier January study

The following findings and filter counts describe f88605ec before
the SA decision and chronological discharge. Keep that private edition
and use its matching code at 8b99000 for the earlier replay.

**January 2027 private comparison, reviewed 1 January UTC.** For 5024
with 10 kW solar, 32 kWh usable, Balanced, 10 kW export, and no separate
circuit, check **Flow Happy Hour Plus** first. Ask GloBird for the terms
on your bill before giving up an existing offer. The replacement IDs
cannot establish what an existing customer keeps.

## Control and payment

[GloBird’s battery FAQ](https://www.globirdenergy.com.au/energy-saver/battery/)
distinguishes consent at sign-up from connection using inverter details.
It describes setting timers independently and selling battery energy.
The [product page](https://www.globirdenergy.com.au/energy-saver/zerohero/)
conditions credits on eligibility. Under the linked
[VPP agreement 240603](https://www.globirdenergy.com.au/wp-content/uploads/securepdfs/2024/10/240603_VPP_Terms_and_Conditions.pdf),
clauses 3 and 4 and the definition of VPP Period, payment depends on
commencement, and GloBird can override operation without notice during
that period. Being able to set a timer does not guarantee sole control.

The older [specific review](../sapn/README.md#zerohero) supported an
unconnected customer on earlier IDs. On these replacements, keep both
participation and control as assumed requirements. Ask when the period
starts without connection, whether dispatch can be refused, and which
credits survive. No inferred permission, event frequency, or payment.
Five-minute metering and a notice matter for critical exports.

## Replacement evidence

Read each January market detail against its own ID, update, network,
start, tariff, terms, eligibility, and incentives. The private ledger
retains the full update instant, source digest, and supply coverage.
Each pair covers ordinary and controlled load. The EME pairs start
1 January 2027 at 00:00 UTC, updated 31 December at 14:05:19 UTC with
distinct milliseconds. The VEC pairs start 31 December at 13:00 UTC,
updated 30 December at 22:06:25 UTC.

| Network | First ID | Second ID |
| --- | --- | --- |
| Ausgrid | GLO1231508MRE1@EME | GLO1231509MRE1@EME |
| Endeavour | GLO1231510MRE1@EME | GLO1231511MRE1@EME |
| Energex | GLO1231512MRE1@EME | GLO1231513MRE1@EME |
| Essential | GLO1231514MRE1@EME | GLO1231515MRE1@EME |
| SA Power Networks | GLO1231516MRE1@EME | GLO1231517MRE1@EME |
| AusNet | GLO820758MR@VEC | GLO820759MR@VEC |
| Citipower | GLO820760MR@VEC | GLO820761MR@VEC |
| Jemena | GLO820762MR@VEC | GLO820763MR@VEC |
| Powercor | GLO820764MR@VEC | GLO820765MR@VEC |
| United Energy | GLO820766MR@VEC | GLO820767MR@VEC |

- **Noon to 3 pm local time.** One 30 kWh daily allowance across
  general demand and charging. Separate circuits stay outside.
  EME shows zero then $0.10/kWh before GST. Victoria lists $0.000001
  alongside free wording. Preserve that discrepancy and the pricing hold.
- **6 pm to 9 pm local time.** EME descriptions and Victorian incentive
  eligibility specify $1 a day at or below 0.03 kWh per hour. The product
  page uses a strict threshold. Withhold equality. Sum residual household
  imports, grid charging, and any separate imports in each clock hour.
  No netting exports or averaging across hours. Confirm meter aggregation
  and circuit coverage. The EME $365 discount describes the same credit.
- **Exports in those three hours.** First 15 kWh daily at a total of
  10¢/kWh on EME or 8¢/kWh in Victoria. The listing expressly includes
  the other tariff. The private study assumes one meter, direct exports
  first, stored solar sharing the cap, and 1¢/kWh thereafter. It assumes
  both credits can coexist and leaves out discretionary events.

## What could reverse the comparison?

The [private study](incentives.mjs) keeps GLO1231516MRE1@EME held.
It uses the same 365-day household, supply of $843.15 including GST,
and $0 purchases. All example days qualify. Actual meter readings can
differ. With both benefits, the $365 reward and $340.80 exports leave
**$137.35 to pay**. At half frequency the bill is $319.85, and with
no daily payment it is $502.35. Separately, keep every daily payment
and reduce only the premium to the base price. Exports fall to $45.54
and the cost rises to $432.61. Either change puts ZEROHERO behind
Battery Charge and FOUR4FREE. Even full payment leaves it $627.27
behind Flow. These examples cannot establish a switchable price.

| Other 5024 offer | Annual estimate |
| --- | ---: |
| Flow Happy Hour Plus, both tariffs | $489.92 credit |
| Origin Battery Earner | $457.28 credit |
| AGL Battery Rewards, 5000 quote | $394.25 credit |
| CovaU SolarMax SA Residential TOU | $178.50 credit |
| Origin Battery Charge | $204.79 cost |
| GloBird FOUR4FREE | $245.62 cost |

[Flow](https://flowpower.com.au/residential/battery-happy-hour/) describes
customer control. Keep the [exact January rates](estimates.md#flow-power)
and check metering and the monthly adjustment. Reducing just export
capacity to 5 kW favours Battery Earner. Check the
[AGL estimate](battery-rewards.md) against address rates.

Replay with Node 26 from the repository root against the private build.

```sh
mise exec -- node audit/market/incentives.mjs .enket/p132/candidate/store
```

## Does the VPP filter help?

**Historical counts for f88605ec.** See the [current comparison](#checks-on-the-current-edition)
for the change to ZEROHERO.

At 5024, with both systems and no controlled load, **No required VPP**
leaves 187 Matches, 131 ranked estimates, and both leading Flow tariffs
unchanged. Restricted falls from 153 to 150. Search was blank, and
neither optional sign-up condition was selected.

- ZEROHERO GLO1231516MRE1@EME has both assumed requirements.
- Ezi Peak SLV1230753MRE1@EME and Ezi Market SLV1230759MRE1@EME
  have assumed VPP membership. Retailer control is unstated. Keep
  wholesale pricing outside the comparison.
- Battery Rewards remains in Matches. Participation is optional,
  and the estimate includes scheduled exports without VPP payments.
  The other 186 matches have no indicated membership or control
  requirement. That is insufficient evidence of exclusive control.

Across all 18 projections every compulsory or assumed requirement
also had a sign-up restriction in this edition. Matches therefore
avoids those offers on first visit. The [two tests](../../src/national/access.test.ts)
are independent. A future open offer can require remote control even
when membership is optional. Restricted and starred plans can also
matter to someone deciding whether to stay.

**Recommend renaming the existing filter to “Hide plans that may
require a VPP or retailer control”.** It screens offers during
inspection. Neither tab nor filter certifies self-management. A firm
refusal would apply across comparisons, including reference checks,
so belongs in Household settings if the owner later chooses to ask.
No control or preference change here.

## Reconciliation

Compared 754d420b with f88605ec at 13:21:18.672 UTC on 1 January.
All 13,592 projected rows retain their source and prices. Earlier Buy
metadata appears on rebuild. Control and credit warnings changed for
20 IDs. Each first listed supply gave the same purchases, rewards,
and exports across 54 sampled dates and 365 individual dates for its
private study. This checks the calculation under assumed terms.
Every one of those offers remains held.

The 18 combined network ledgers matched after the snapshot headers.
No gains, losses, or changes to the pick for any supply or ownership
combination. In 5024 the website requests gave these annual candidate
counts. The circuit comparison is separate from the first visit.

| Equipment | No controlled load | With controlled load |
| --- | --- | --- |
| Both | 131 · Happy Hour Plus | 81 · Battery Earner |
| Battery only | 131 · Diamond Everyday | 80 · Diamond Everyday |
| Solar only | 122 · SolarMax | 80 · Flexi Plan |
| Neither | 130 · 1st Emerald TOU | 80 · 1st Emerald Single Rate + Controlled Load |

With a separate circuit and both systems, the filter removes only
GLO1231517MRE1@EME from 130 restricted offers. All 156 matches remain.
The circuit fees and operating hours still need their own review.
With no separate circuit, EV and then Seniors Card moved Matches from
187 to 195 and 199. Clearing both restored 187. The exact ZEROHERO
reference stayed held through all three changes.

### Replaying the comparisons

The [scheduled plan test](../../test/site/scheduled.test.ts) checks
how a held credit and an included stored sale appear together. In the
private site, star AGL Battery Rewards in Matches and ZEROHERO in
Restricted, then compare the shortlist offline. Inspect the $1
threshold, 10¢ total, event exclusion, and connection warning alongside
AGL’s assumed 5 pm to 9 pm sales. Change just the grid export limit to
5 kW and restore it to 10 kW in the full list.

The largest decoded local object grew from 2,749,024 to 2,795,497
bytes, including its wrapper. Both sets of 20 files reopened and
matched their hashes. The separate [tariff work](#reviewed-tariffs)
is included in this comparison with the older baseline.

Cold visits on 2113 Ausgrid, 10 kW solar and 32 kWh usable, on the
same local Mac in Chromium 161.0.8219.4. Timed from final submission
to settled picks in fresh contexts over loopback after the test suites.
Both files used the final build. Battery Earner led throughout.

| Viewport | 754d420b, ms | f88605ec, ms |
| --- | --- | --- |
| Emulated phone, 390 px | 2878, 2880, 2899 | 2890, 2894, 2894 |
| Desktop, 1434 px | 2837, 2839, 2841 | 2844, 2847, 2851 |

Median increases were 14 and 8 ms. Earlier baseline visits ranged
from 2973 to 3045 ms during other work. The small differences here
cannot separate catalogue effects from host variation. No hosted or
physical device claim.

## Reviewed tariffs

At `8e2655f`, [market preparation](../../src/ingest/market.ts) restored
the source tariff on 74 more rows, including Ausgrid Origin Battery Earner.
[AGL Battery Rewards](battery-rewards.md) used estimated timed purchases
despite one observed April price. Confirm address terms. The January
rebuild `27163223` matched `ee0d45a8` on all 18 network ledgers for
all four homes, with no lost scopes or changed prices.
