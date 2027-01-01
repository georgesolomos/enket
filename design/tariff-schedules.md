# Time-of-use tariff schedules

**Could different peak hours change the best plan for the same home?**
Yes. In the [worked example](../src/national/schedule.test.ts), the home uses
2 kW from 16:00 to 20:00. Both plans charge 30¢/kWh outside their peaks.
Move only Plan A’s peak.

| Plan | Peak hours | Peak rate | Cost for the same 8 kWh |
| --- | --- | ---: | ---: |
| A, original | 16:00–20:00 | 60¢/kWh | $4.80 |
| B, unchanged | 16:00–20:00 | 40¢/kWh | $3.20 |
| A, later peak | 19:00–23:00 | 60¢/kWh | $3.00 |

With the later peak, A charges 30¢ for 6 kWh and 60¢ for the remaining
2 kWh. The 20¢ daily advantage gives A a $73 lead over 365 days when all
other costs match. In the [annual test](../src/national/compare.test.ts),
a bill entered with A’s prices ties A and stays outside the rankings.

## Implementation and evidence

### When should the battery refill?

In the eight battery-only Timed examples, the [independent ledger](../test/helpers/year-ledger.ts)
originally assumed a paid refill before dawn at 20¢/kWh. Every plan should
also get the chance to refill at midday. Timed charges 10¢/kWh then.
These examples include $1 daily supply.

| Charging assumption | Annual cost | Why it changes |
| --- | ---: | --- |
| Before dawn only | $1,720.93 | Original assumption |
| Midday available, 6 kW grid import limit | $1,464.44 | Winter demand leaves room for 5.2 kWh. The morning timer supplies the rest. |
| Midday available, grid limit blank | $1,397.39 | The 10 kW inverter permits the full midday refill in both seasons. |

At 95% efficiency each way, delivering 8 kWh takes 8 ÷ 0.9025 kWh.
With the 6 kW limit, the home can shift that full input on 182 summer days
and 5.2 kWh on 183 winter days. The first saving is
$0.10 × (182 × 8 ÷ 0.9025 + 183 × 5.2) = $256.49 after rounding.
Leaving the grid limit blank saves another $67.06 in this example.

Both changes exceed the $50 investigation threshold. With matching
assumptions, all [81 annual estimates](../test/integration/home/annual.test.ts)
agree with the independent calculation. The annual order, ties, and
winner stayed the same.

### Which day owns the overnight load?

For seasonal averages, keep 00:00–04:00 with the previous evening.
Grouping by calendar midnight shifted $0.37444 between seasons in the
winter example and obscured an exact summer tie. Prices, allowances, and
elapsed time still follow the [contract clock](../src/national/calculation.md#which-clock-should-i-use).

Timed leads winter at $4.57 with both timers. Remove paid top-ups and
Steady leads at $5.13 against $5.23.

### Which terms can the household enter?

Use GST-inclusive prices. A flat rate needs no period rows. A shared
allowance resets when its period starts. The house draws on it first.
Never infer an excess rate or permission to sell stored energy.

[Reviewed schedules](../ARCHITECTURE.md#scheduled-regional-terms-and-household-rates)
can use seasons and fixed AEST. The [bill editor](eucalyptus.md#household-rates)
uses local hours for every day, weekdays, or weekends. It accepts neither
seasonal dates nor a stored-sale offer. [Dated examples](../src/national/calculation.md#dated-tariff-schedules)
show a weekday and weekend per season. General schedules withhold
break-even curves. Fixed-tier examples retain them.

## What the household should see

Keep the [current-plan lookup](eucalyptus.md#current-plan). Selecting an exact catalogue version keeps its reviewed terms. For **Enter or edit rates**, start with the plan name, daily supply charge, default Buy price and, for solar homes, default Sell credit. Offer **Add time period** separately on each track. Each row has From, Until, Rate, and Days, initially Every day. Allow editing and removal. Show the next day explicitly for overnight periods.

An illustrative bill might look like this. Prices below are cents per kWh. Enter 30¢ as `30` in [Storybook](eucalyptus.md#household-rates) and store it as `0.30` AUD/kWh in the worker query.

| Direction | All other times | Exceptions |
| --- | --- | --- |
| Buy | 30¢ | 15¢ from midnight to 6 am daily, 0¢ from 11 am to 2 pm daily for the first 24 kWh then 30¢, 55¢ from 4 to 9 pm weekdays |
| Sell | 5¢ | 25¢ from 6 to 9 pm daily for eligible exports |

Preview the selected day using the [coloured Buy and Sell timeline](eucalyptus.md#price-legend-and-time-axis) and an exact text alternative. Let someone compare a weekday with a weekend. Wednesday at 7 pm shows 55¢ to buy and 25¢ to sell. Saturday at 7 pm shows 30¢ and 25¢. At 9 pm both revert to their defaults. The display alone confers no right to sell stored energy.

Keep bill entry optional. The first visit still needs only a postcode and the two ownership answers. Keep units visible and the dialog usable by keyboard and touch. Show an incomplete or conflicting row where it occurs. Keep the last valid reference until the user applies a valid edit. Preserve cancellation, clearing, re-editing, and the distinction between household rates and offers to join.
