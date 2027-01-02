# Can I keep ZEROHERO and run my own battery?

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
