# How much electricity can the household move?

**1 January 2027 · Research on `379e3e0`.** Give each plan the same household needs and the same opportunity to change routines. Start with a whole day of local demand. Let battery charging and sales respond to each plan. Show a separate comparison for a household willing to move appliances. These are recommendations. The [current comparison](household-use.md) still uses three windows.

## Can I rely on an evening sale?

At **2600 on Evoenergy**, 10 kW of panels produce [21.3 kWh on the June example day](../../design/solar-kwh-per-kw-day.csv). A 32 kWh battery with the default reserve has ample room. The question is how much solar remains after running the home.

| Household example for June | Daily use | Solar left after simultaneous use | Demand still to cover | Balance after storage losses |
| --- | ---: | ---: | ---: | ---: |
| Current three windows | 14.80 | 18.21 | 11.71 | +4.72 |
| ACT April–September hourly pattern, same total | 14.80 | 15.92 | 9.42 | +4.95 |
| Same pattern at its projected total | 19.59 | 14.35 | 12.64 | +0.31 |
| ACT June–August projection | 25.75 | 12.83 | 17.28 | −5.70 |

All figures are kWh. For each hour, meet demand with solar first. Multiply the day's remaining solar by 0.95 twice, then subtract the remaining demand. Use unrounded inputs. None of these June examples reaches the 27.36 kWh delivery limit. Assume a repeating day, no grid charging, and no drawdown of opening stock. A positive balance is an upper bound before sale timing, inverter sharing, the chosen sale fraction, and permission. A negative balance means that even keeping all the solar leaves a shortfall. The same June–August calculation gives **+7.91 kWh in Brisbane** with its local solar and Queensland load.

Keep the four source seasons under the two existing reporting periods. Combining cold months with milder months can hide a reason to keep energy for the house. These averages cannot predict tomorrow's weather.

## Does moving an appliance change the plan?

Using the [31 December price sample](prices.md#new-price-evidence), move 1 kWh every day from 4–8 pm to 11 am–3 pm, evenly across each window. Keep daily use, equipment, and Balanced fixed. Give every priced plan the cheaper of keeping the original routine and making this move all year. Repeat separately at 0.2 and 2 kWh. These are deliberate tests of flexibility.

- At 1 kWh, **no annual pick changed** in any of the four homes across 29 groups with competing years. With solar and storage, the improvement ranged from $8.51 to $39.49 a year. With storage alone it ranged from zero to $8.19. On Energex at 4000, the battery alone already covers the evening from free charging on the leading plan.
- At 2 kWh, only the home with neither system changed annual pick, in 10 groups. On Ausgrid at 2000, Nectr led by $200.73 before the move. GloBird led by just $22.54 afterwards. The effort matters.
- A move into sunshine can reduce energy available to charge the battery. On the leading Energex plan at 4000 with both systems, moving 1 kWh raised average winter stored sales from 6.64 to 6.91 kWh a day. Recalculate the whole day before suggesting a timer.

### How much does the starting pattern matter?

Separately reprice **only the two homes without storage** using all 24 hourly shares for each source season. Hold each day's original total fixed. Timing alone changed the annual pick in **5 of 29 groups with solar** and **15 of 29 with neither system**. Scaling the old three windows proportionally to the projected seasonal totals alone changed neither set of picks. The groups overlap geographically and have equal weight. These counts describe the reviewed offers, never population shares.

With the full seasonal amounts and hours together, try the same 1 kWh move. At **3105 on United Energy** with neither system, Nectr timed leads at $1,508.12 before moving. Afterwards GloBird FOUR4FREE costs $1,417.26 against Nectr's $1,423.95. A $6.69 lead depends on doing this every day. Show both choices. A 2 kWh uniform move would exceed some Victorian hours' entire demand, so reject that test on the new pattern.

## What can we assume about behaviour?

- The [Residential Baseline Study](https://www.energyrating.gov.au/industry-information/publications/report-2021-residential-baseline-study-australia-and-new-zealand-2000-2040) provides projected appliance demand by jurisdiction, season, and hour. Its dwelling averages include unoccupied homes. Battery owners, all-electric homes, and individual cities may differ. Let people scale the example using total home consumption from their energy app. [ACCC billing research, section 1.2](https://www.accc.gov.au/system/files/inquiry-national-electricity-market-report-june-2026.pdf#page=17) explains why grid purchases miss self-consumption.
- [AEMO, Figure 11](https://www.aemo.com.au/-/media/files/major-publications/qed/2026/qed-q3-2026.pdf#page=13) found 0.7 kW lower average evening net imports for homes with solar and storage than for solar alone in Q3 2026. Applying this reduction to appliance demand would risk counting the battery twice.
- In a [randomised Victorian trial of 6,005 participants, section 7](https://racefor2030.com.au/content/uploads/0239-Incentivising-within-day-shifting-Final-Report.pdf), solar homes offered 5¢/kWh for routine evening reductions drew 0.192 kWh less over 5–8 pm on average. The equivalent effect for non-solar homes was inconclusive. The trial measured net purchases floored at zero. It cannot establish how battery owners respond to premium feed-in prices.
- The [PLUS ES trial](https://arena.gov.au/assets/2024/11/PLUS-ES-South-Australia-Demand-Flexibility-Trial-Final-Knowledge-Sharing-Report.pdf#page=4) shifted 2.5 kWh per household per day on average through managed electric water heating. A household may have [no control over that circuit](https://www.energy.gov.au/rebates/solar-sharer-offer). The [AER's first Solar Sharer determination](https://www.aer.gov.au/system/files/2026-05/AER%20-%20Final%20determination%20-%20Default%20market%20offer%202026%E2%80%9327.pdf#page=94) assumed no additional shift for costing given limited evidence.

## Smallest useful next experiment

1. Keep postcode and ownership as the starting questions. Test four average days per region against monthly solar and actual tariff clocks. Preserve deliberate edits and the single overnight allowance. Cover morning demand before promising an evening sale.
2. Start with zero **additional** appliance movement. Offer “What if I move 1 kWh from evening to midday every day?” Compare the original routine with one feasible alternative per plan, using its own hours. Move the same energy once. Leave fixed loads alone. Keep extra consumption, such as more cooling, separate.
3. Recheck all four homes independently before adopting a change. Respect the [charging and sale rules](../../src/national/calculation.md#recurring-purchases-and-sales), including the house's first call on free allowances. Test opening and closing charge, early and late solar, clock changes, and held prices. A changed load shape invalidates the [flat evening ordering assumption](../../src/national/calculation.md#dated-tariff-schedules). Leave WA and NT daily examples separate. Defer appliance schedules, weather simulation, and automatic guesses about behaviour.

### Reproduction

Use the [same private groups](national-scope.md#how-to-repeat-the-review) and [workbooks and weighting](household-use.md#reproduce-the-amounts). For each hour exclude Generation and weight weekdays and weekends 5 to 2. For four seasons use December–February, March–May, June–August, and September–November. Hold year eligibility fixed in the independent price experiments. No live offer recheck or new permission.

Private helpers in ignored `.enket/usage-research/` use the existing household and P13c inputs. In a disposable copy from the root, run `mise exec -- node .enket/usage-research/probe.mjs > .enket/usage-research/out`, then run each helper with `python3 -B .enket/usage-research/<file>`. Use `verify.py` and `summary.py` for the current comparison, `seasons.py` and `move.py` for the independent homes without storage, and `four.py` for the energy balance. The independent ledger matched 400 annual and 824 seasonal amounts per current-model run. The hourly storage example is an energy check only. No annual battery ranking was calculated with the new shapes.
