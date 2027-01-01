# What happens after the premium runs out?

A full battery at 7 pm has nowhere to put another 1.2 kWh of surplus solar. The
household has already sold 3 kWh at 15¢/kWh. If the next kWh earns 5¢, it can
still export the surplus for another 6¢. The owner can keep a 15¢ minimum for
draining the battery while accepting 5¢ for solar that would otherwise be lost.

Run the [example](../../examples/block-dispatch.ts) with
`mise exec -- node examples/block-dispatch.ts`. Add `--json` for the flows and
daily pricing. The comparison uses [the dispatch traces](README.md) and
[the fictional tariff](../billing/blocks.md). Each Adelaide day has 5 kWh free
from 11 am to 2 pm and 3 kWh of premium exports from 6 pm to 9 pm. Other
imports cost 31.97¢/kWh and other exports earn 5¢/kWh.

## Two winter days

The same 32 kWh battery starts at its 2 kWh reserve in every run. Scheduled
charging targets 12 kWh at zero or lower prices. Both sales policies also
schedule charging and keep 6 kWh against discretionary sales. The house may use
that energy down to reserve.

| Policy | Free imports | Evening sales at 15¢ | Evening sales at 5¢ | Net energy cost | Final charge | Adjusted cost at 25¢ per stored kWh |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Self-consumption | 0 | 0 | 0 | $2.61 | 2.001 kWh | $2.61 |
| Scheduled charging | 10 kWh | 0 | 0 | $1.10 | 6.547 kWh | −$0.03 |
| Sell from 15¢ | 10 kWh | 6 kWh | 0 | $1.02 | 2.932 kWh | $0.79 |
| Sell from 5¢ | 10 kWh | 6 kWh | 0.6 kWh | $1.09 | 2.617 kWh | $0.94 |

**The 90¢ premium sales credit translates into about 8.0¢ less in net energy
costs.** The 15¢ policy spends $1.9233152 on imports and earns $0.90. Scheduled
charging spends $1.102965 and has no exports. The difference between their
unrounded net amounts is $0.0796498. The sales policy leaves 3.615 kWh less in
storage.

The choice changes at about **2.20¢ per stored kWh** for this pair of days. At
1¢, selling costs $1.01 after adjustment versus $1.06 for charging alone. At
2¢, selling costs $1.00 and charging alone costs $1.01. At 3¢, charging alone
costs $0.97 versus $1.00 for selling. These values describe how much the
household values the remaining charge. They do not predict the next day's
prices or weather.

On the consecutive cloudy days all three scheduled policies use the full 10 kWh
free allowance and finish at $4.09 adjusted. None can spare energy for evening
sales above the chosen floor. On sunny summer days the 5¢ policy sells another
15.2 kWh beyond the premium blocks, yet produces a smaller adjusted credit than
the 15¢ policy.

## Controller and settlement

Call [compareBlockPolicies](blocks.ts) with one profile, scenario, synthetic
contract and ordered list of policies. Each run starts with fresh storage and
counters. The contract combines one set of `pricing` terms with explicit
`gridCharging` and `batteryExport` permissions and operating modes. The example
assumes scheduled operation and permits both actions.

A required action also needs enabled equipment, owner consent and willingness.
The experiment assumes the same import rates for the house and charger and the
same export rates for solar and stored energy.

- **Imports.** Eligible demand uses the grid first, then the charger can use
  the balance. With 5 kWh free and 1.8 kWh going to the house, at most 3.2 kWh
  remains free for charging. The charger can continue across a price change if
  the next rate meets its inclusive ceiling. The same ceiling applies outside
  the window. When a price is too high, storage serves demand before
  unavoidable imports.
- **Exports.** A selective policy requires a positive `minAUDPerKWh`. Within
  the export window, qualifying surplus solar has priority over storage, then
  the battery may sell above its floor. Outside that window or below the
  threshold, store solar first and export remaining surplus at positive rates.
  Nonpositive prices cause curtailment of otherwise unsold surplus. A
  qualifying sale window takes precedence over simultaneous cheap charging.
- **Timing.** Decisions use the current interval averages, current prices and
  remaining volumes. They cannot skip a rejected tier to reach a better rate.
  No forecast, future readings or terminal valuation guide dispatch. Both daily
  counters reset at contract midnight. Storage carries through. Use full days
  with aligned windows, including across DST. Misaligned window edges hold
  dispatch even if the eventual reading might be zero.
- **Accounting.** The shared [physical model](flows.ts) enforces connection,
  inverter, battery, and reserve limits.
  [Daily settlement](../billing/blocks.ts) independently prices the resulting
  flows and checks against the controller's remaining daily volumes. A mixed
  reading crossing a volume threshold retains bounds on the battery's share.
  The controller's priorities determine quantities and cannot establish meter
  ordering inside that reading.
- **Outcomes.** An unresolved action holds only the policies that request it.
  Missing physical limits or conflicting solar evidence hold the study. Invalid
  inputs throw. Unmet load or terminal minimum gives an infeasible run. A
  changed final charge without a valuation retains the energy settlement and
  withholds the comparison. Otherwise add the stored energy adjustment to the
  exact net before rounding once to cents.

These are energy-only comparisons. Supply, taxes, fees, degradation, forecast
control, and retailer eligibility are outside the experiment. The older
[dispatch API](run.ts) still treats numeric caps as diagnostic limits with no
assumed excess prices. The [v1 files](../report/README.md) and
[review decisions](../../review/components.md) remain separate. See the
[regression tests](../../test/integration/dispatch/blocks.test.ts).
