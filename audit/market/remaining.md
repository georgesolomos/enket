# Pricing the remaining offers

Reviewed 2 January 2027 UTC against market-jan01. Preserve the
original CDR fields, dates, networks, and digests in the private
processing report. The [previous study](switching.md) records the
holds before the owner clarified how to treat these fees.

## What does GreenPower add?

In 2113 on Ausgrid with solar alone and general supply, Everyday
ENG1229676MRE1@EME stays at $846.76. The exact references for
ENG1229265MRE2@EME and ENG1229177MRE2@EME now give $898.88 each.
The difference is $52.122 before rounding. Each promises 100%
matching. [ENGIE](https://engie.com.au/extras) lists $1/week.
The owner accepts the daily 14.28¢ including GST in the contract.
Seven days round to the weekly charge. Include it once outside
usage and supply discounts on the 238 matching weekly revisions.
The 80 Victorian daily bundles retain the same charge. Keep optional
extras out. ENG1230837MRE1@EME lacks the tier and remains held.
See the [reader tests](../../src/ingest/conditions.test.ts).

## What does my hot water cost?

In 3061 on AusNet with a battery alone and controlled load, Flipped
FLI820027MR@VEC estimates $496.77 against $522.43 for RED816788MR@VEC.
Adding 10¢ a day to Flipped alone would reverse that $25.66 lead.
Check meter charges, overnight access, the 24 kWh midday limit, and
the June 2027 end. No referral credit included.

After the [individual sheet review](sheets.md), the owner approved
one daily supply charge when the tariff lists one and explicitly
prices one controlled circuit. Keep the warning beside the pick,
list, exact reference, and shortlist. A single resolved overnight
band from multiple source blocks is insufficient. Preserve explicit
fees, regulatory bundles, eligibility, and unrelated holds.
See [scope tests](../../src/ingest/circuit-sheets.test.ts).

From 918b1e2a to b15e8b00, all 81,787 combined records retained
scope. The separate 23,872 website cases retained all previous
annual prices. The new daily fee assumption covered 1,125 further
revisions. With a battery alone and controlled load, 784 Victorian
supplies changed annual, summer, and winter picks. With solar alone
and a separate circuit, 460 changed summer picks. No other pick
changed in this step.

## What if the meter fee applies?

At 3061 on AusNet with neither system and general supply, Tango
Everyday Easy TAN797773MR@VEC leads OVO811734MR@VEC by $0.69 at
the opening settings. The owner chose to exclude the conditional
$2.75 per meter per day on 70 Tango revisions. If applicable, one
meter adds $1,003.75 over 365 days. Check the Type 3–4 communications
requirement before relying on that narrow lead. Keep the full warning
on the listing, pick, current reference, and shortlist. A changed
fee or duplicate entry still needs review.

## What if the feed-in rate has ended?

On the January capture, 153 Sumo IDs have a flat zero credit for
1 April to 31 December 2026. The owner approved an illustration with
no export income when that credit has ended. Keep the current rate
unknown and the original expiry in the evidence. Apply only to the
website's listed-year comparison on the reviewed edition onwards.
The [comparison tests](../../src/national/compare.test.ts) retain
the strict hold, historical editions, unrelated plans, and expired
positive rates separately. The other 12 Sumo stepped credits remain
unresolved.

## Which hours are free?

- The [AER 2026–27 determination](https://www.aer.gov.au/system/files/2026-05/AER%20-%20Solar%20Sharer%20Offer%20fact%20sheet%20-%20DMO%208%20final%20determination.pdf)
  specifies a local three-hour general allowance of 24 kWh daily.
  Match 11 am–2 pm in NSW and noon–3 pm in SA on 35 standing
  revisions with an AEST label. Use local time for matching schedules.
  Keep 86 ENGIE revisions with longer windows held. Never erase a
  potential extra hour. Five [Dodo revisions](../../src/ingest/compile.ts)
  list a yearly period on the named free step. Apply the daily reset
  at the matching local hours and keep their actual excess prices.
- On 30 Victorian [Flow 4Free](https://flowpower.com.au/residential/)
  revisions with one separately priced controlled circuit, apply four
  independent general allowances of 8 kWh from 11 am to 3 pm. Keep
  the controlled circuit payable. The actual monthly adjustment
  remains uncertain.
- Ten Victorian FREELUNCH and 40 [FOUR4FREE](https://www.globirdenergy.com.au/four4free-plan-terms-and-conditions/)
  records pair a nominal $0.000001 purchase field with an explicit
  zero in the matching incentive. Use 24 kWh from 11 am–2 pm and
  30 kWh from 11 am–3 pm respectively, local time. Preserve excess
  prices and exclude controlled load. Ten ZEROHERO conflicts remain
  separate because of battery control and reward conditions.

## Which exports earn a credit?

Twenty GloBird EASYEV and FOUR4FREE records describe 4–11 pm and
all other hours but encode only 11 pm–midnight in the latter block.
Complete the explicit zero outside the evening window. Retain the
stepped excess where listed. Two Flow Happy Hour Plus revisions
describe 35¢/kWh for the first 15 kWh from 5:30–9:30 pm, 10¢/kWh
above that, and zero outside. Join the excess only when both hours
and prices agree. See [reader tests](../../src/ingest/tracks.test.ts).
A raw gap can already be corrected downstream. In particular, the
five CovaU SolarMax Victorian records already had the [verified
30 kWh daily limit](https://www.covau.com.au/wp-content/uploads/2026/09/CovaU_NonFixed_PricePlan_Onboarding_SM26-VIC_v2-04092026.pdf)
in the catalogue. Retain it once.

## Remaining evidence gaps

Rechecked against the 1 January capture and retailer material on
2 January 2027 UTC. Keep these open for final reconciliation.

- [ENGIE’s general guidance](https://engie.com.au/help-centre/understanding-the-solar-sharer-offer)
  describes at least three hours. ENG1118267SRE1@EME gives 10 am–2 pm
  AEST and ENG1118351SRE2@EME specifies different four-hour AEST
  windows by season. Confirm the actual timer before relying on
  either. Do not discard a possible extra hour.
- The remaining 10 Victorian ZEROHERO records have overlapping control
  and incentive questions. The other GloBird free-hour corrections
  apply to 50 source revisions. Five already have separate reviewed
  catalogue terms. Keep their existing decisions.
- Sumo Static in Energex previously paid 8.8¢/kWh on the first 8 kWh.
  The 12 expired steps cannot use the zero-income rule. Six CovaU
  TasNetworks offers have 2024 end dates on the retailer credit.
  No verified successor was established for these positive rates.
  Keep absent export prices unknown. The [OVO review](ovo-ev.md#other-october-revisions)
  resolves 70 other dates independently.
- The single missing GreenPower tier and 45 wholesale fee cases
  retain an additional fee hold. The explicit Ergon metering ranges,
  missing circuit structures, [unmapped solar profiles](switching.md#what-still-needs-evidence),
  and unrelated access restrictions stay separate. No new demand,
  wholesale, managed subscription, or successor model.

## Reproducing the comparison

Use the [private procedure](processing.md#repeat-a-private-comparison)
without writing the local selectors. Compare .enket/metering/baseline.json
and market-jan01 at 04:14 UTC on 2 January. Check the 18 ledgers and
each exact source, offer class, network, postcode set, and household.
Use .enket/remaining/baseline.json and split/ for future replays.
The website replay fixes 06:00 UTC on the same day, expanding equal
postcode groups over both circuit choices. It retains active prices
for an illustrative year. Keep the strict study separate.

At 5024 with 10 kW solar and 32 kWh usable and general supply, the
number of ranked offers rose from 148 to 163. On Ausgrid at 2113,
174 became 192. Happy Hour Plus and Origin Battery Earner respectively
retained the lead. The private offline walkthrough tested Tango,
Flipped, ENGIE, Sumo, and OVO in Chromium at 1434 and 390 px, with
320 px reflow. The Flipped and OVO examples switch the circuit on
offline. The largest wrapped object was 2,814,517 bytes. Full
365-day checks on 808 representative tariffs and homes matched
sampled seasonal charges and annual amounts with the offer end
removed solely for calculation parity.

### Results against 918b1e2a

Private 8dc38cc5 retains all 10,838 source revisions across 81,787
combined records. The strict ledger covers 2,851,730 revision and
supply matches per home. It gained 60,272 annual amounts per solar
case and 57,482 per non-solar case. No prior annual price changed
or disappeared. No lost scope.

In the separate 23,872 website cases, 372 distinct plan IDs gained
at least one ranking. The 300,714 gains below count each plan once
per supply and household case. An ID can therefore contribute to
many gains. All previously ranked amounts matched.

| Home | Controlled load | Added annual prices | Year pick changes | Summer | Winter |
| --- | --- | ---: | ---: | ---: | ---: |
| Neither | No | 19,307 | 262 | 262 | 0 |
| Neither | Yes | 47,356 | 262 | 262 | 0 |
| Battery | No | 19,307 | 0 | 0 | 0 |
| Battery | Yes | 47,356 | 784 | 784 | 784 |
| Solar | No | 34,666 | 0 | 0 | 0 |
| Solar | Yes | 48,043 | 0 | 460 | 0 |
| Both | No | 35,068 | 0 | 0 | 0 |
| Both | Yes | 49,611 | 0 | 0 | 0 |

Tango gained the changed annual picks with neither system and
Flipped gained those with a battery alone. CovaU gained the changed
summer picks with solar alone. The [OVO corrections](ovo-ev.md#other-october-revisions)
changed just the dates and checks of the 70 matched records from
c46378e3, apart from review timestamps. Eighteen IDs gained 4,211
rankings for each solar home on general supply. No picks changed at
that step. Retain eligibility, export limits, and other price holds.

## What if no feed-in tariff is listed?

**2 January 2027 · website only.** In 5024 with 10 kW solar, 32 kWh
usable storage, and general supply, the [zero-income assumption](../../DECISIONS.md#which-charges-count)
brings OVO Basic Standing Offer OVO934259SRE4@EME into the comparison
at $657.19 a year. Happy Hour Plus still leads. With solar alone the
same OVO estimate is $1,750.04. A positive rate would reduce the bill
by $10 per 1,000 kWh exported for each 1¢/kWh. Confirm the applicable
rate and eligibility before switching.

The 1 January [Energy Made Easy detail](https://www.energymadeeasy.gov.au/plan?id=OVO934259SRE4&postcode=5024)
for SA Power Networks, effective 1 July 2026, omitted
`electricityContract.solarFeedInTariff`. [OVO’s pricing page](https://www.ovoenergy.com.au/pricing)
linked the time-of-use standing offer by base ID and listed 0¢/kWh.
Keep the original omission. The retailer example supports this scenario
but cannot establish another offer’s rate.

Replayed market-jan01 from 8dc38cc5 at 04:16 UTC on 2 January.
The new edition 1ce9cdc0 marked 240 distinct IDs. Apart from review
times and this marker, all 18 network projections matched. The 81,787
strict ledger records were identical. No change to stored sale permissions.

For the website, repeated all four homes and both circuits in 5024
and 2113. No prior ranked amount changed. General supply with both
systems went from 163 to 173 matches in 5024 and 192 to 203 in 2113.
Separately, compared only marked candidates and previous annual and
seasonal winners against the [06:00 UTC website groups](#reproducing-the-comparison).
Across 10,508 solar household and supply cases on the 13 affected
networks, 141 IDs gained rankings. Solar alone and both systems each
gained 19,265 comparisons on general supply and 11,109 with controlled
load. No new candidate displaced a previous pick. These counts include
the same plan on multiple supplies.
