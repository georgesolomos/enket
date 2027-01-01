# Daily allowances in time order

**Charging earlier can move more battery energy into the free block without
saving the household a cent.** If the same total amount still passes through
the meter during the window, the household just pays for a different part of
its consumption. Moving energy outside the window can change the net amount.

Run the [example](../../examples/blocks.ts) with
`mise exec -- node examples/blocks.ts`. Add `--json` for the daily breakdown.
It uses a fictional flat price outside the windows and one tenth of the
[regional pilot](../../audit/sapn/README.md#solarmax) volumes to make the
limits easy to reach.

| Adelaide time | First block | Excess and outside |
| --- | --- | --- |
| Imports from 11 am until 2 pm | First 5 kWh at zero | 31.97¢/kWh |
| Exports from 6 pm until 9 pm | First 3 kWh at 15¢/kWh total | 5¢/kWh |

Every case imports 2 kWh for the house and 4 kWh for charging. It exports 1.2
kWh of solar and 2.4 kWh from the battery. All values are AC meter flows. These
traces illustrate arithmetic without claiming a particular battery state or
controller.

| Order | Free charging | Premium battery sales | Import cost | Export credit | Net energy cost |
| --- | ---: | ---: | ---: | ---: | ---: |
| House and PV first | 3 kWh | 1.8 kWh | $0.3197 | $0.48 | −$0.16 |
| Battery first | 4 kWh | 2.4 kWh | $0.3197 | $0.48 | −$0.16 |
| Last charge and sale delayed | 2 kWh | 1.2 kWh | $0.6394 | $0.42 | $0.22 |

The first two cases have identical half-hour meter readings. Only the source or
use of each reading changes. The first 3 kWh of exports earn 45¢ and the
remaining 0.6 kWh earn 3¢ once. In the last case a 2 kWh charge moves from 1 pm
to 2 pm and a 1.2 kWh sale from 7 pm to 9 pm. This leaves 1 kWh of unused free
volume and 0.6 kWh of unused premium volume. The daily totals alone cannot
distinguish this case.

[Block dispatch](../dispatch/blocks.md) derives the meter flows from battery
policies and then prices them with this calculation. It uses the same synthetic
prices and daily allowances.

## How to read the calculation

Call [settleDailyBlocks(range, terms, trace)](blocks.ts) with a
[billing range](schedule.ts), explicit synthetic terms and a time-ordered
trace. It calculates energy charges and credits for fixed flows. Supply, fees,
tax conversions, stored energy value and dispatch are outside this calculation.
Positive `netEnergyAUD` is a cost. No complete bill or permissions are
produced.

- `BlockTerms` specifies LOCAL or fixed AEST and one hard daily limit per
  direction. Use half-open wall-minute windows in the range 0–1440. Split
  overnight windows at midnight. Multiple disjoint windows in a direction share
  one allowance. Both counters reset at contract midnight, including on 23- and
  25-hour days. Every rate is an all-in signed decimal AUD/kWh string.
  `firstAUDPerKWh` includes any base rate. There is no additive bonus field.
- `FlowTrace` requires equal elapsed intervals and an explicit UTC start on
  each reading. Supply consecutive, complete contract days with each midnight
  on a boundary. Use whole nonnegative Wh in `gridToLoad`, `gridToBattery`,
  `solarToGrid` and `batteryToGrid`. The fields correspond to
  [dispatch flows](../dispatch/flows.ts). A meter total alone cannot establish
  these quantities. Missing or duplicate readings, opposing grid flows, invalid
  terms and partial days throw.
- A reading entirely in a window uses the remaining allowance first. Only the
  excess goes to the tail. `exhaustedIn` identifies the start of the reading
  that used the last Wh. It gives no precise instant inside that interval.
  Outside readings never consume an allowance. If a nonzero reading crosses a
  window edge, the direction for that day is held. `crossing` identifies the
  reading needing higher resolution. Known daily volumes, other days and the
  opposite direction survive.
- Each priced day separates `first`, `tail` and `outside`. The bucket's
  `existingWh` refers to household imports or PV exports. When the last block
  is shared within a reading, both sources have bounds. With 1,000 Wh left and
  a reading of 700 Wh household plus 900 Wh charging, the battery can receive
  300–900 Wh in the first block. Its tail share is 0–600 Wh. Pair the first
  minimum with the tail maximum and vice versa. The total 600 Wh in the tail is
  exact under the assumed common rate.
- Amounts use the
  [settlement precision convention](README.md#settlement-convention). All days
  and both directions are combined before rounding the net to cents. Never sum
  rounded component displays. Any held day withholds the affected direction's
  aggregate and the net.

## Limits and independent checks

[The window calculation](../comparison/windows.md) reserves room for all
existing flow first in a hardware experiment. Here, later demand or PV cannot
displace earlier battery use. In the larger synthetic example, the window
calculation reserves 12 kWh for the house out of 50 kWh and 9 kWh for PV out of
30 kWh.

With those flows spread over three equal hourly readings, 40–42 kWh of charging
and 24–27 kWh of battery exports enter the respective first blocks. These are
separate questions about maximum throughput and chronological attribution.

[Settlement tests](blocks.test.ts) independently sum prices Wh by Wh for both
possible orderings at 65 allowance sizes.
[Nine dispatch traces](../../test/integration/billing/blocks.test.ts) also
reconcile to the schedule bill when limits do not bind. No real offer or review
record enters this API. A hard daily volume, common eligibility for both
sources, and explicit excess rates are required. OVO fair use, conflicting
ZEROHERO periods, and unverified incentives remain outside settlement.
