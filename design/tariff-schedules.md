# Time-of-use tariff schedules

**Household question** · Can I enter the hours on my bill and compare two plans with different peak, charging or export times against the same home?

## Implementation and evidence

Enket compares the same illustrative home across plans. The aim is to help someone shortlist plans and understand which timer matters. Use the [example day](../src/national/README.md#dated-tariff-schedules), [catalogue and household rates](../ARCHITECTURE.md#scheduled-regional-terms-and-household-rates), and [editor guide](eucalyptus.md#household-rates) for current behaviour.

- **Move the price, keep the load.** The [2 kW example](../src/national/schedule.test.ts) switches from B to A. In the [annual comparison](../src/national/compare.test.ts) that same change puts A $73 ahead, including identical usage outside the evening. A bill with the same prices ties A and remains outside the rankings.
- **Choose the lower-cost refill on every plan.** The [independent ledger](../test/helpers/year-ledger.ts) originally assumed a paid refill only before dawn. In the eight battery-only Timed examples, 10¢ midday electricity replaces 20¢ purchases. With an explicit 6 kW import limit, summer has room for all 8 ÷ 0.9025 kWh. Winter allows 5.2 kWh and the morning timer supplies the balance. The difference is 10¢ × (182 × 8 ÷ 0.9025 + 183 × 5.2), or $256.49 per year. At $1 daily supply the cost goes from $1,720.93 to $1,464.44. Leaving the connection limit blank now lets the 10 kW inverter refill at midday in both seasons. This saves another $67.06 per year, bringing this example to $1,397.39. Both changes exceed the $50 investigation threshold and follow from the charging assumptions. Under matched assumptions the [81 exact annual estimates](../test/integration/home/annual.test.ts) agree with the independent calculation. No annual order, tie or winner changed.
- **Keep a night together.** Seasonal means run from 04:00 to 04:00. Calendar-midnight grouping moved $0.37444 of difference between the two seasons in the winter example because one overnight draw crossed a season boundary. Grouping it with the previous evening preserves the exact summer tie. The actual price, allowance and elapsed time still follow the contract clock. Timed leads winter at $4.57 with both timers. Removing paid top-ups puts Steady ahead at $5.13 against $5.23.
- **Keep the guide simple.** Use GST-inclusive prices. A flat plan needs no rows. One optional allowance resets when each period starts and the house uses it first. No implied excess rate or stored-sale rights. Full reviews support seasons and fixed AEST. Household entry is local with every day, weekday and weekend choices, no seasonal dates or stored-sale offer. The dated examples show a weekday and a weekend per season. Break-even curves stay held for general schedules. The fixed-tier examples retain their curves.

## What the household should see

Keep the [current-plan lookup](eucalyptus.md#current-plan). Selecting an exact catalogue version keeps its reviewed terms. For **Enter or edit rates**, start with the plan name, daily supply charge, default Buy price and, for solar homes, default Sell credit. Offer **Add time period** separately on each track. Each row has From, Until, Rate and Days, initially Every day. Allow editing and removal. Show the next day explicitly for overnight periods.

An illustrative bill might look like this. Prices below are cents per kWh. Enter 30¢ as `30` in [Storybook](eucalyptus.md#household-rates) and store it as `0.30` AUD/kWh in the worker query.

| Direction | All other times | Exceptions |
| --- | --- | --- |
| Buy | 30¢ | 15¢ from midnight to 6 am daily, 0¢ from 11 am to 2 pm daily for the first 24 kWh then 30¢, 55¢ from 4 to 9 pm weekdays |
| Sell | 5¢ | 25¢ from 6 to 9 pm daily for eligible exports |

Preview the selected day using the [coloured Buy and Sell timeline](eucalyptus.md#price-legend-and-time-axis) and an exact text alternative. Let someone compare a weekday with a weekend. Wednesday at 7 pm shows 55¢ to buy and 25¢ to sell. Saturday at 7 pm shows 30¢ and 25¢. At 9 pm both revert to their defaults. The display alone confers no right to sell stored energy.

Keep bill entry optional. The first visit still needs only a postcode and the two ownership answers. Keep units visible and the dialog usable by keyboard and touch. Show an incomplete or conflicting row where it occurs. Keep the last valid reference until the user applies a valid edit. Preserve cancellation, clearing, re-editing and the distinction between household rates and offers to join.
