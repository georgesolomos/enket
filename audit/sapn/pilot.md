# Four-offer pilot on SA Power Networks

Adelaide 5000 · P7a · 24 December 2026 archive · checked 25 December 2026 ·
[Reduced data and exact revisions](matrix.json)

**A fourth hour helps this home when heating takes up connection capacity.**
With 1 kW going to the house, either a three- or four-hour window can take the
battery from reserve to effectively full. At 3.7 kW of household imports, the
extra hour allows up to 2.3 kWh more into the charger. Whether the retailer
will treat that energy as free is a separate question.

See the [review priorities](README.md#review-priorities) for the evidence
behind each window.

The four offers below provide four supply charges, three zero-price windows, and
two sets of timed exports. We can test hardware against all three zero windows
and both evening opportunities. One flat supply and import subtotal reconciles
independently. **No complete bill or dispatch permission is approved.** The
matrix is a dated, private research artefact. It is outside the public
catalogue and cannot authorise a schedule.

## Selection and scope

Use the [historical pilot](pilot.ts) with 8 kW solar, 13.5 kWh battery, Type 4
smart meter, 5 kW shared inverter, 6 kW import limit, and no government feed-in
entitlement. The [scenario examples](../../examples/home.json) use a larger
system. Assume no controlled load for the questions below. Profile v1 cannot
establish that last condition.

Check it explicitly before applying a non-controlled-load offer. The decision
instant is 25 December 2026 at 00:00 UTC. The two seasonal clock examples fall
within each listed revision's apparent dates.

The [P0 Alinta comparator](../sample.md) lists only Type 6, so it would exclude
this household. Future X has one import rate, one retailer feed-in entry, and a
matching meter. One SolarMax, four Free 4, and two ZEROHERO listings matched
postcode and distributor in the [discovery archive](../discovery/sample.md).
Use the specific sampled detail for each.

Other variants require independent checks. All four selected details matched
the archived listings, geography, meter, and dates. No new API fetch was
necessary for this historical check. Current availability and the site's actual
network tariff remain open.

[Future X Anytime](https://www.energymadeeasy.gov.au/plan?id=FXP1125552SRE1&postcode=5000)
· FXP1125552SRE1@EME

- Endpoint and period from the detail, UTC — future-x · 2026-07-01 to 2027-06-30
- Imports and daily supply in source AUD — LOCAL · 0.38100273 flat ·
  1.63682909/day
- Exports and review — 0.03 retailer rate. Confirm solar contract, battery
  origin, and network eligibility. See the
  [flat component check](README.md#first-flat-component-check).

[CovaU SolarMax](https://www.energymadeeasy.gov.au/plan?id=COV1117616MRE3&postcode=5000)
· COV1117616MRE3@EME

- Endpoint and period from the detail, UTC — covau · from 2026-10-01
- Imports and daily supply in source AUD — AEST in detail · 11 am–2 pm first 50
  kWh at zero then 0.3197 · 1.5636/day
- Exports and review — 6–9 pm first 30 kWh at 0.15 then 0.05, otherwise 0.05.
  Entries dated 2026-07-01 to 2030-06-30. Resolve clock and solar contract.

[OVO Free 4](https://www.energymadeeasy.gov.au/plan?id=OVO704475MRE26&postcode=5000)
· OVO704475MRE26@EME

- Endpoint and period from the detail, UTC — ovo-energy · from 2026-10-01
- Imports and daily supply in source AUD — LOCAL · 11 am–3 pm at zero, volume
  absent · 1.8823/day
- Exports and review — Retailer 0.01 and government 0.44 both dated 2023-07-01
  to 2024-06-30. Both predate the offer. Obtain current terms.

[GloBird ZEROHERO](https://www.energymadeeasy.gov.au/plan?id=GLO1127666MRE2&postcode=5000)
· GLO1127666MRE2@EME

- Endpoint and period from the detail, UTC — globird · from 2026-07-03
- Imports and daily supply in source AUD — LOCAL · noon–3 pm first 50 kWh at
  zero then 0.28 · 1.85/day
- Exports and review — 0.02 at 4–11 pm, zero otherwise. Separate unverified 6–9
  pm incentive of 0.10 total for the first 15 kWh. Confirm earning conditions.

All four allow price variation. The amounts above preserve source precision.
The
[CDR v3 tariff schema](https://consumerdatastandardsaustralia.github.io/standards/index.html#energy-apis)
(`EnergyPlanTariffPeriodV2`) describes daily supply and ordinary import rates
excluding GST. Check field-specific evidence before displaying payable prices.

The `EnergyPlanSolarFeedInTariffV3` schema has absolute application dates. The
[comparison projection](../../src/comparison/evidence.ts) and
[report reader](../../src/report/evidence.ts) now preserve those dates. Billing
still withholds absolute-dated rates. Repeating the month and day every year
would revive expired offers.

For this sample only, read a final minute such as 13:59 as included. The next
band begins at 14:00. The [offline check](report.mjs) verifies that this
convention covers exactly 1,440 wall-clock minutes without overlaps on every
weekday for all three timed import schedules. This is evidence for the
interpretation, independent of elapsed time across DST. Never generalise it to
every source. Keep multiple export entries separate until a reviewed rule
determines how they interact.

## Independent hardware checks

Each calculation restarts with a known battery state. The
[P4 bounds](../../src/opportunities/bounds.ts) omit commercial caps in this
hardware-only experiment. No energy is labelled eligible, free, or credited. The
13.5 kWh battery has a 2 kWh reserve, 5 kW charging and discharging, 95%
efficiency each way, 5 kW available inverter, and 5 kW export limit. Use
constant household imports and no PV during charging. Use a full battery and
500 W residual household demand for the separate evening test.

| Independent question | Three hours | Four hours |
| --- | ---: | ---: |
| AC input to charger starting at reserve, house imports 1 kW | 12.105 kWh | 12.105 kWh |
| Same test with 3.7 kW imports for the house | 6.9 kWh | 9.2 kWh |
| Total grid draw in the heating test including the house | 18 kWh | 24 kWh |
| Maximum battery exports starting full, after serving the house | 9.425 kWh | 8.925 kWh |

The heating case reaches OVO's advertised 24 kWh threshold with the house and
battery together. Its extra charging opportunity could matter over successive
cloudy days. The three-hour export test applies to the evening windows on
SolarMax and the separate ZEROHERO incentive. Neither 30 kWh nor 15 kWh is
reachable with this starting state and load.

A longer export period with a fixed starting charge can reduce sales when the
house must be served throughout. The four-hour export figure is a sensitivity
check only. Never add the independent charge and sale maxima or treat them as a
day of dispatch.

## Conditional comparisons

P7b links the independent bounds to [specific evidence paths](windows.ts) and
checks both seasons against the original responses. Run the local table with
the private archive, or add `--json` for complete evidence and reasons.

```sh
mise exec -- node audit/sapn/report.mjs --windows
```

The example holds heating at 3.7 kW and starts charging at reserve. It
separately tests a full battery with 500 W evening demand. The clock changes
when to run a schedule. Under constant power it leaves the volume unchanged.

| Window | Site total | Battery share | What the evidence supports |
| --- | ---: | ---: | --- |
| SolarMax midday | 18 kWh | 6.9 kWh | Under either daily reading, 32 kWh of the first block would remain. |
| SolarMax evening | 9.425 kWh | 9.425 kWh | Under the two-tier reading, 20.575 kWh of the premium block would remain. |
| Free 4 midday | 24 kWh | 9.2 kWh | At the fair-use threshold. The allowance and marginal price remain unknown. |
| ZEROHERO midday | 18 kWh | 6.9 kWh | Hardware only while daily and 28-day terms conflict. |
| ZEROHERO evening | 9.425 kWh | 9.425 kWh | The unverified inclusive incentive would have 5.575 kWh left. The base rate cannot be added. |

These are five independent questions across three offers. Future X stays
visible with no timed question. All four screens need confirmation. Read the
[API and limits](../../src/comparison/windows.md) and
[component review checks](../../review/components.md). No commercial
permissions have been issued.

## Reproduction and limits

Run from the repository root. The first command works without private data. The
second requires the local discovery archive.

```sh
mise exec -- node --test test/integration/audit/pilot.test.ts test/integration/comparison/windows.test.ts test/integration/components/flat.test.ts test/integration/components/imports.test.ts
mise exec -- node audit/sapn/report.mjs | diff - audit/sapn/matrix.json
```

The [pins](pilot.ts) record endpoint, ID including suffix, last update, and full
response SHA-256. The archive used list v1 and detail v3 requests. The original
discovery capture lacks per-response fetch timestamps and observed headers.
Keep the snapshot date separate from plan availability and the research check
date. Missing or changed bytes stop replay and require a new review. Generic
retailer pages and the linked documents provide cross-checks only. The matrix
contains neither executable permissions nor human approvals. Before
publication, check freshness, licence, and redistribution terms separately.
