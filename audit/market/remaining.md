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
