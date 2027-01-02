# Does switching still save money with off-peak hot water?

The [later fact sheet review](sheets.md) changes the 3061 pick.
This page records the earlier standing tariff comparison.

**2 January 2027 UTC · private January comparison.** In 3061 on AusNet
with 10 kW solar, 32 kWh usable, and a separate circuit, CovaU Basics
Residential Single estimates $71.21 a year. Against EnergyAustralia
TRU796396SR@VEC at $380.18, that
saves $308.97. The general supply pick, Origin Battery Earner, cannot
serve as the reference for this change of meter arrangement.

Check standing offer access, the network tariff, and switching hours.
The CovaU feed lists 4.9¢/kWh for direct exports. Confirm that credit
and the applicable solar scheme before switching. The estimate repeats
today's rates beyond June. It cannot establish the next regulated price.

## Which charge is included?

The [Essential Services Commission](https://www.esc.vic.gov.au/electricity-and-gas/prices-tariffs-and-benchmarks/victorian-default-offer)
published final domestic flat and three-period tariffs on 25 May 2026
for 1 July 2026 to 30 June 2027. The tables cover general use with
controlled load in one supply charge. On AusNet the flat rates include
GST at $1.2824/day, 31.98¢/kWh for ordinary use, and 22.11¢/kWh for
controlled use. In the 1 January capture, COV763327SR@VEC updated
2026-06-29T02:24:50Z lists 1.1658, 0.2907, and 0.201 before GST.
Both quarterly general blocks have the same price.

The owner approved applying this bundled charge only to verified
standing offers. The [review list](../../src/ingest/vdo-revisions.ts)
covers 92 flat and 64 time-of-use revisions. Retain the archived
observations and their precision. The [compiler](../../src/ingest/vdo.ts)
sets only the additional daily fee to zero, explains the inclusion,
and preserves other holds. The review window applies at compilation.
Recheck the date on an older offline edition before relying on it.
No change to the regional-8 or household-4 contract. The existing
reader already understands explicit zero and missing fees.

To reproduce the review on 30b7fc4e, use .enket/circuits/pin.py and
checkpins.py from the repository root. Compare the scratch recheck.ts
with the committed list. Require residential STANDING, the exact VEC
revision, a current start in the tariff year, one full-year tariff
period, a single undated controlled rate, and no separate meter
schedule. Check the details against their captured digests. Compare
the main daily rate, circuit use, and all general rates after GST to
the regulator's four decimal places in dollars. For timed rates check
local 11 am–4 pm and 4–9 pm every day with off-peak otherwise.
Check Jemena's flat and timed supply separately. Exclude flexible
models, additional periods, and unresolved purchase conditions.
Never extend this finding to a market offer by matching prices.

Each commitment hashes the [canonical](../../src/canonical.ts) scope
in the order defined by the compiler, including the complete source
digest covering postcode applicability. Changed bytes, network,
schedule, or revision require a fresh decision. Keep the regulator's
page and response bodies private. Recheck reuse before publication.

## What remains uncertain?

The [CDR circuit definition](https://consumerdatastandardsaustralia.github.io/standards/#cdr-energy-api_schemas_tocSenergyplancontrolledloadv2)
does not give a default fee or applicable days. Rechecked the
[original holds](counts.md#which-daily-charge-is-missing) against the
1 January details and .enket/nation/final/ledger. Of 928 circuit holds,
801 single and six timed rates ended before January. Another 93 single
and one timed rate ended within the year. The remaining 27 timed
revisions omit days on the after-midnight window. Do not borrow days
from an earlier window. The [website](../../src/national/compare.ts)
separately repeats a sole active circuit ending with the offer.

Of 999 installation holds, 985 have a minimum alone and 14 a daily
range. General supply accounts for 398 and two respectively.
The [Flow sheet for FP11215332MRE1](https://flowpower.com.au/residential/wp-content/uploads/Flow_Power_SA_SA_Power_Networks_Home_Happy_Hour_Plus_Generally_Available_Single_Rate_FP11215332MRE1.pdf)
allows variable metering costs. Keep the [existing minimum example](estimates.md)
scoped to Flow. A $0 minimum alone cannot establish an ordinary
installation cost elsewhere.

In the [independent example](../../src/national/recurring.test.ts),
16 kWh/day at 30¢ plus $1/day before GST costs $2,328.70 a year.
Moving 2 kWh/day to a 10¢ circuit cuts usage to $1,766.60 including
GST. With an explicit zero extra fee the bill is $2,168.10. Adding
20¢/day before GST gives $2,248.40. Without the fee keep only usage.
In 3061, 1ST787445MR@VEC retains $37.58 of purchases for the home
above. No whole bill or saving is available against that reference.

## What could reverse the choice?

Keep demand fixed. Vary the first eligible circuit and the percentage
of midnight–4 am use independently. Recalculate from a fresh price
cache for each variation. Across all four homes in 2113, 4000, and
5024 the source order and 50% share remain examples.

- In 4000 with solar only, EnergyAustralia Flexi Plan
  ENE379819MRE35@EME ties ENE379820MRE35@EME at $682.25 on Tariff 31.
  Selecting its second circuit, Tariff 33, costs $682.87 and breaks
  the tie. [Energex](https://www.energex.com.au/manage-your-energy/tariffs/economy-tariffs)
  distinguishes those connections. A household cannot assume either.
- In 5024 with neither system, 1st Emerald single rate
  1ST1161462MRE1@EME leads time of use 1ST1166243MRE1@EME by $5.48.
  Both list $1.325/day and a zero circuit fee before GST. At 25%
  time of use leads by $8.38. Confirm switching times with the
  [meter provider](https://www.sapowernetworks.com.au/public/download.jsp?id=226273#page=26).
- In 2113 with neither system, 1ST1213176MRE1@EME lists $1.282/day
  plus $0.035/day for Controlled Load 1 before GST. It leads
  1ST1213172MRE1@EME by $1.27. At 100% the latter leads by $21.63.

## What changed across the market?

The original 1,294 potential gains with both systems had no ranked
year anywhere and only the missing fee on at least one supply.
Recheck the same revisions after the sign-up review and this decision.

| Remaining obstacle | Revisions |
| --- | ---: |
| None, newly ranked | 95 |
| Circuit fee alone | 440 |
| Restricted sign-up alone | 41 |
| Circuit fee and restricted sign-up | 718 |

The other 20 of 156 verified revisions have an offer end and either
an export hold or restricted sign-up. The combined ledger gained
15,645 annual plan and supply combinations per home. The website's
current-rate assumption also admits ten expiring revisions without
solar. No previous annual price changed or disappeared.

| Home | Annual rows priced with No | Annual rows priced with Yes | New with Yes | Supplies without a pick for each answer |
| --- | ---: | ---: | ---: | ---: |
| Both | 372,127 | 382,230 | 15,645 | 74 |
| Battery only | 377,256 | 375,871 | 17,213 | 5 |
| Solar only | 351,016 | 377,238 | 15,645 | 74 |
| Neither | 373,974 | 375,871 | 17,213 | 5 |

No gains with **No**. For every home **Yes** gained first annual,
summer, and winter picks on 314 Powercor, 262 AusNet, 99 United
Energy, 62 Jemena, and 47 CitiPower supplies. No previous pick
changed. Three supplies have no separate variant at all, one each
on Western Power, Horizon Power, and Power and Water. Two Ausgrid
supplies also lack picks. With solar, add 22 on each Essential Energy
label and three on Ergon.

### Reproduction

Use the [private procedure](processing.md#repeat-a-private-comparison)
with market-jan01, .enket/market-baseline.json, and 2027-01-02T01:05:23Z.
Preserve .enket/circuits/candidate and its numbered combined ledger.
Compare projections apart from review instants. Only the 156 additional
fees and their checks changed. No dependency changes or processing alerts.
The final timed reader matched the prior extraction on all 6,998
captured details with controlled loads, including non-current entries.

Use .enket/circuits/run.sh via mise with a fresh output name and the
store path for each edition. This wraps [outcomes](outcomes.mjs) with
the [opening request](../../site/comparison.ts) at the same instant.
Keep **before** and **after** distinct. Use the groups of identical
local terms and sites to expand every answer. The private households.csv
retains all 23,872 supply, equipment, and circuit cases, including
prices available, usage-only counts, and three picks on both editions.
The grouped files keep the actual ranked IDs and prices. The combined
ledger remains independent of this website comparison.

### Size and cold visits

Largest decoded object including its wrapper on each edition was
2,789,169 bytes, below 4 MiB. From final supply submission to usable
picks on Ausgrid 2113, both systems, **No**, local Chromium
161.0.8219.4 on the same Mac, fresh contexts and loopback files.

| Width | 30b7fc4e, ms | 066b96ef, ms |
| --- | --- | --- |
| 390 px, emulated touch | 2,894, 2,883, 2,899 | 2,897, 2,885, 2,894 |
| 1,434 px | 2,845, 2,837, 2,844 | 2,851, 2,853, 2,846 |

The phone median held and desktop rose 7 ms. Origin Battery Earner
kept its estimated $602.71 credit. Three trials cannot establish a
device budget. On AusNet 3061, checked the offline change to **Yes**
and back, the inclusion note, and 320 px reflow at enlarged text.
