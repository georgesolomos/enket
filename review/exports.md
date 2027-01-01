# Rehearsing a timed export credit

**Which exports earn the evening rate?** The
[SolarMax archive](../audit/sapn/README.md#solarmax) has two prices for the
same hours. The household can see both prices, their dates and the possible
local windows while the credit remains unresolved. Even a successful
[import check](timed.md) cannot answer the export question.

## Worked example

On 26 December 2026, assume 1 kWh of direct solar exports in each half hour
starting at 17:30, 18:00 and 18:30 in Adelaide. The two tests use identical UTC
sales with zero padding to cover a complete day on each clock. Assume a
qualifying retailer solar agreement and no other benefit. Use the source prices
as GST-exclusive credits with no uplift for this exercise.

| Assumed clock | Evening window in Adelaide | Premium exports | Other exports | Test credit |
| --- | --- | ---: | ---: | ---: |
| Site local | 18:00–21:00 | 2 kWh | 1 kWh | 2 × 15¢ + 5¢ = **35¢** |
| Fixed AEST | 18:30–21:30 | 1 kWh | 2 kWh | 15¢ + 2 × 5¢ = **25¢** |

Only the 18:00 reading changes price. A household deciding when to sell would
need the retailer to confirm which clock applies. Battery owners also need to
know which stored energy qualifies. The
[pilot's 9.425 kWh physical battery export ceiling](../audit/sapn/README.md#independent-hardware-checks)
carries no assumed right to earn either rate.

## How the overlap is handled

All three retailer entries under `/electricityContract/solarFeedInTariff` have
one daily band at `timeVaryingTariffs/0`. They cover every weekday from 1 July
2026 through 30 June 2030. These are absolute dates. The offer revision and
test decision have their own validity periods.

| Entry | Recorded clock minutes, inclusive | Source AUD/kWh | Interpretation tested |
| --- | --- | ---: | --- |
| 0 | 18:00–20:59 | 0.15 | First 30 kWh of eligible evening sales each day |
| 1 | 18:00–20:59 | 0.05 | Only the excess in that window |
| 2 | 21:00–17:59 | 0.05 | All other sales, including after midnight |

The overlap alone establishes neither price stacking nor tier order. The
[test decision](../audit/sapn/exports.ts) explicitly chooses successive tiers,
one clock, a reset at contract midnight and inclusive sale dates. The
after-midnight part of the overnight window uses the date of sale. Prices and
the 30 kWh volume come from the verified detail. An evening kWh receives at
most one rate. Outside sales consume none of the evening allowance.

A separate stress test sells 30,001 Wh in the evening and 1,000 Wh on each side
of the window. The independent check is **30 × $0.15 + 0.001 × $0.05 + 2 ×
$0.05 = $4.60005**. The first excess Wh earns $0.00005. These artificial
readings exceed the pilot home's capabilities and include nighttime sales. They
check arithmetic only.

## Boundaries and verification

- [rehearseExports](../src/components/exports.ts) accepts only a separate test
  register. [Shared checks](../src/components/decisions.ts) bind a single
  current interpretation to exact source bytes, supporting bytes, revision,
  site, network tariff and validity. The
  [pilot replay](../audit/sapn/report.mjs) checks the original pin and listing.
  The [portable fixture](../test/fixtures/solarmax-review.ts) has a fictional
  identity and its own digest.
- The test assumes an existing customer, Type 4 smart meter qualification met,
  general supply, no controlled load, electronic direct debit, no government
  FiT, retailer solar agreement and peak eligibility. Actual qualifications and
  all three benefit questions remain visible. The specific offer summary, site
  conditions, tax, clock, benefit interaction, overnight treatment and reset
  still require real evidence.
- Each UTC reading must account for the metered Wh as direct PV, battery or
  unknown. A total alone cannot identify origin. For an unattributed reading
  put the entire sale in `unknownWh`. A single unknown or stored Wh holds the
  exercise credit because its entitlement and effect on the shared allowance
  are unresolved. This includes stored solar. No grid-charged resale rights are
  inferred.
- [settleExportBlock](../src/billing/blocks.ts) reuses the chronological
  [daily-block calculation](../src/billing/blocks.md) for one direction. It
  requires complete contract days, aligned midnights and consecutive readings.
  A positive sale straddling a price boundary holds the result. The test makes
  no import calculation. Fee and import holds remain. No full bill, dispatch,
  live approval or v1 file change follows.

Run the [portable tests](../test/integration/components/exports.test.ts)
anywhere. The other commands need the private discovery archive.

```sh
mise exec -- node --test test/integration/components/exports.test.ts
mise exec -- node audit/sapn/report.mjs --exports
mise exec -- node audit/sapn/report.mjs --exports --json
```
