# OVO EV export credit in South Australia

**1 January 2027 UTC · owner-approved correction.** A household in
5024 with solar and a battery can compare two more yearly estimates
when it selects EV ownership and charging at home. Both come to
$608.96 for this example with 10 kW solar, 32 kWh usable storage,
and no controlled load. Neither displaces Origin Battery Earner.
Different demand or solar output can separate the two tariffs.

## What the retailer lists

Both SA Power Networks market revisions took effect on 1 October 2026.
The private January capture gives a single retailer rate of $0.01/kWh
excluding GST, with dates 1 July 2023 to 30 June 2024. Those dates are
entirely before either revision. The same end appears on 72 OVO
records across three product families. That recurrence suggests a
data issue but cannot establish a current price.

[OVO's pricing table](https://www.ovoenergy.com.au/pricing) links the
two base IDs and lists 1¢/kWh excluding GST for each. Matched the
following prices against the full revisions after adding GST to the
feed purchase and supply prices. The EV band rounds to 4.5¢/kWh.

| Feed ID | OVO link ID | Peak ¢/kWh | Shoulder ¢/kWh | EV ¢/kWh | Supply ¢/day |
| --- | --- | ---: | ---: | ---: | ---: |
| OVO723748MRE23@EME | OVO723748MRE | 60.709 | 18.403 | 4.5 | 194.447 |
| OVO723777MRE23@EME | OVO723777MRE | 45.254 | — | 4.5 | 194.447 |

The links omit the revision number. Match the complete source digest,
last update, market class, effective dates, network, and exact original
credit before applying the [decision](../../src/ingest/ovo-credit.ts).
The source digest also binds the available postcodes. Preserve the
original feed response and the private pricing-page capture. Review
the rate again if the terms or evidence change.

## What changes

Use the listed retailer rate for direct solar for the revision.
The correction grants no EV eligibility, stored battery sales, or
government premium. Do not transfer the decision to controlled
loads, other networks, or later versions. The [tests](../../src/ingest/ovo-credit.test.ts)
check both pins, changed terms, and $25.54 for 2,554 kWh of direct
exports. Rebuilding the private catalogue changed only these two
rows apart from review timestamps. The rate, import schedule,
and original eligibility requirements stayed intact.

This is separate from [estimating beyond a future end](../../DECISIONS.md#approximate-yearly-costs).
A credit that had already ended needs evidence before entering a price.

## Other October revisions

**2 January 2027 UTC · separate owner approval.** The earlier two
SA corrections remain independent. For the remaining 70 October
market revisions, the [retailer pricing table](https://www.ovoenergy.com.au/pricing)
lists each base plan ID exactly once. Its links end in MRE, without
the feed revision number. Match the network, plan family, usage
prices, controlled rates, and total daily supply including any
separate fee. Convert ex-GST purchase and supply amounts to inclusive
cents and check to three decimals. Compare export credits excluding
GST. All matched.

- The One Plan had 28 matches, Free 4 had 22, and EV had 20.
  Of the 70, 46 pay 1¢/kWh, six pay 2¢/kWh, and 18 pay 3¢/kWh.
  They span Ausgrid, Endeavour, Essential Energy Standard, Energex,
  and SA Power Networks. There were 46 with a separate circuit.
- On Ausgrid, OVO704478MRE25@EME lists 29.491¢/kWh for general
  purchases, 19.305¢/kWh on CL1, 136.631¢ per day, and 3¢/kWh for
  direct solar. At 2,554 kWh exported the credit would be $76.62.
  Use the current tariff for this comparison. Confirm any subsequent
  change before switching.
- Every original credit ran from 1 July 2023 to 30 June 2024,
  entirely before the 1 October 2026 offer start. Treat each matched
  credit as part of the revision. Never extend permission to sell
  stored energy or bypass a sign-up or allowance question. The
  [tests](../../src/ingest/ovo-credit.test.ts) cover mismatched terms.

The private copy of the pricing page in .enket/remaining/ovo.html
has SHA-256
`4569faeffbfd2beb35587dc74a8784eccc50abe2df318ee69365347e6b859a80`.
Keep matched.json with its table fields and scope arrays. The
[reader](../../src/ingest/ovo-credit.ts) checks the endpoint, class,
offer dates, old credit dates, and review time. Each additional digest
covers the canonical array of full plan ID, original detail digest,
last update, network, controlled-load flag, general supply in AUD/day,
and direct price in AUD/kWh. Recheck changed records separately.
