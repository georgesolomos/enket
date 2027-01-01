# Running a battery across consecutive days

Use this simulation for a supplied load and solar trace. The
[website calculation](../national/calculation.md) starts with a household
example and uses its own daily charging rules.

**Is selling tonight worth having less stored tomorrow?** Run
`mise exec -- node examples/dispatch.ts` from the root. The
[example](../../examples/dispatch.ts)
compares three operating policies on two fictional plans across three
pairs of days. Each run starts at reserve and carries charge across midnight.

## What changes the result?

| Input | Assumption for these traces |
| --- | --- |
| Free-window plan | Free imports 11:00–14:00, 40¢/kWh otherwise |
| Flat plan | 30¢/kWh all day |
| Both plans | $1.10 daily supply. Exports earn 28¢/kWh at 17:00–21:00 and 2¢/kWh otherwise. No caps. |
| Equipment | 10 kW solar, 32 kWh battery, 2 kWh reserve, and 5 kW shared inverter |
| Limits and losses | 6 kW imports, 5 kW exports, and 95% efficiency each way |

In winter on the free-window plan, scheduled charging costs **$3.58** and
leaves 7.159 kWh. Selective export cuts the bill to **$2.34** and leaves
2.001 kWh. Valuing the extra 5.158 kWh at 25¢ adds about $1.29 of value
to the charging option. That outweighs the $1.24 bill difference.

The [matched scenarios](../comparison/README.md#matched-scenarios) show
the choice reversing near 24.05¢ per stored kWh before rounding. If the
household expects abundant solar tomorrow, that energy may be worth less.
Weather labels carry no statistical weight. The AC production series
stays fixed across the example system size change. A negative adjusted
cost can include the value of remaining charge.

For daily limits with known excess prices, the [block comparison](blocks.md)
uses the same physical model and adjusts charging and sales as the next
kWh changes price.

## Dispatch acceptance test

**How much free charging makes the higher evening price worthwhile?** The
[idealised test](../../test/integration/dispatch/run.test.ts) uses the same two
prices with a 4 kWh battery, no reserve, 100% efficiency, and no exports. It
starts and ends empty. Compare import charges alone because both plans add
$1.10 supply.

| Day | Assumptions | Free window (A) | Flat (B) |
| --- | --- | ---: | ---: |
| Sunny summer | Solar covers all load and fills the battery | $0 | $0 |
| Cloudy winter | 4 kWh evening shortfall, empty battery, no grid charging | $1.60 | $1.20 |
| Same winter day | A can deliver 1 kWh from free charging | $1.20 | $1.20 |
| Same winter day | A can store 4 kWh during the free window | $0 | $1.20 |

Without charging, A costs 40¢ extra. Each free kWh delivered in the evening
saves 40¢ on A. **One kWh delivered breaks even** regardless of window length.
The [two-day examples](#what-changes-the-result) add losses, reserve, export
income, and the value of remaining energy.

## Running a scenario

Call [dispatch](run.ts) with one normalised offer, household profile,
[opportunity terms](../opportunities/README.md), and a
[scenario and policy](scenario.ts). Reuse the same household, load, solar,
initial charge, terminal rule, and information budget across candidates.
Explicit permission for a battery action covers the selected offer, operation,
energy origin, and price windows. Terms come from trusted scenario code. No
current retailer evidence enables live billing.

- **Self-consumption** serves demand from PV and then storage above reserve.
  Surplus PV fills the battery, then exports at a positive authorised price.
  Curtail the remainder.
- **Scheduled charging** uses a maximum import price and stored energy target.
  At qualifying prices the grid serves residual demand and charges towards the
  target. Household demand takes priority over charging. The example targets 12
  kWh at zero or negative prices. On the flat plan that condition never occurs.
- **Selective export** serves the house first. In the selected positive rate
  band, sell surplus PV first, then discharge above the greater of reserve and
  the export floor. A sale window takes priority over a cheap charging window.
  In other intervals the policy uses its optional charging rule or
  self-consumption. The example keeps 6 kWh against discretionary exports.
  Household load can still use this energy down to reserve.

All three rules see only the current interval's average flows, tariff, and
carried state. They have no weather forecast, hindsight, or optimisation step.
In particular, selective export can leave the household buying back power later
in the same window. A future policy with perfect foresight would be an upper
bound on attainable value.

## Physical and monetary boundaries

- Supply equal-length, whole Wh traces of gross load and available AC solar, a
  minute-aligned UTC start, elapsed interval length, and provenance. A meter
  trace from a previous plan cannot supply these separately. Scenarios cover
  complete contract days up to the [billing](../billing/README.md) horizon. Use
  finer readings if a segment boundary falls inside a dispatch interval. The
  clock can produce 23 or 25 hour days.
- Record the source of the solar data in `provenance`. For generated traces set
  `solarBasis.arrayPeakW` to the source array rating. A mismatch with
  `site.solarPeakW` leaves the run unresolved, even on a cloudy day. For older
  inputs without this field, dispatch reports a null basis. The interval check
  still applies, but cannot detect a different array producing plausible
  readings.
- Available solar is AC energy before the model's shared inverter limit. By
  default an interval above the site nameplate × elapsed hours, rounded up to
  whole Wh, triggers review. If a documented AC maximum differs from nameplate,
  specify `solarBasis.maxAvailableACW` with the matching source array and
  explain it in provenance. A reading over this maximum also holds dispatch.
  Source data stays unchanged. For example, a 4.8 kW array with 5.2 kW
  documented available output can supply a 5.1 kWh hourly reading. A 5 kW
  shared inverter still clips at least 100 Wh.
- The [flow model](flows.ts) assumes a shared AC power budget for PV used,
  additional grid charging, and battery discharge. Available PV beyond inverter
  capacity is clipped. Solar charging counts once in PV used. Every interval
  conserves energy, including curtailment, and forbids simultaneous grid import
  and export or battery charge and discharge. Watt limits convert to whole AC
  Wh rounded down per interval. This conservative approximation can leave some
  power unused. Sub-interval peaks, separate inverter topologies, standby
  losses, degradation, and source tracking within the battery are outside this
  model.
- [Storage](storage.ts) uses exact integer ratios for efficiencies. Stored
  energy increases by AC charge times charge efficiency and decreases by AC
  discharge divided by discharge efficiency. Fractional stored Wh carry through
  midnight and all later decisions. State values shown in the trace are
  informational. The meter trace remains whole Wh for
  [billing](../billing/bill.ts).
- A terminal minimum is mandatory. If final energy differs from initial energy,
  supply a common positive `terminalValueAUDPerKWh` or the comparison stays
  unpriced. The adjustment equals initial minus final stored kWh times that
  value. Add it to the unrounded net, then round once. `bill.totalAUD` remains
  the charge for the simulated flows. `comparisonAUD` includes the adjustment.
- Screening and permission checks precede simulation. Missing required limits,
  unresolved schedules, and unsupported mandatory retailer dispatch block the
  run. Scenario numeric allowances can constrain a diagnostic trace only.
  Household imports use the free volume first, and PV exports use the selected
  paid volume first. Allowances reset on contract dates. A real schedule tier
  hold still stops dispatch. No paid tail is inferred.

## Reading results

A modelled result includes per-interval flows, a meter trace, minimum and final
stored energy, total imports, exports, free grid charging, the bill, and the
comparison adjustment. An excluded or pending offer retains its eligibility and
preference reasons. Unresolved inputs have issues or a boundary explanation.

Infeasible runs identify unmet load or a failed terminal minimum. Unpriced runs
retain diagnostic flows. With a valid settlement and missing terminal valuation
they also include the bill. A diagnostic cap still prevents settlement. Check
for a bill independently of the comparison status.

The [matched comparison](../comparison/README.md#matched-scenarios) separates
direct free grid use from grid charging and splits the selected export quantity
into solar and battery contributions. Selected export credit is part of total
export credit. It has no value assigned until settlement succeeds. Never treat
an absent cost as zero. Malformed inputs throw. See the
[dispatch tests](../../test/integration/dispatch/run.test.ts) for runnable
cases.
