# Comparing offers and operating policies

Use this [scenario API](../engine.ts) for matched traces. The website’s
[annual comparison](../national/README.md) has its own price, eligibility, and
ranking rules.

**Would you take a lower bill today or keep energy for tomorrow?**
Compare both the bill and the value of the remaining charge. For
captured offers with unresolved terms, [compareWindows](windows.md) tests
conditional clock and daily volume interpretations independently of dispatch.

## Matched scenarios

Run `mise exec -- node examples/scenarios.ts` for
[three weather cases](../../examples/scenarios.ts) with identical equipment and
household routines. Each case lasts two days. All figures are synthetic. Summer
is sunny. Cloudy covers consecutive cloudy days. The last column shows the
least energy above reserve. The table uses 25¢ per stored kWh to account for
differences in end charge.

| Offer and policy | Summer | Winter | Cloudy | Worst | Least at 8 pm |
| --- | ---: | ---: | ---: | ---: | ---: |
| Free afternoon, self-consumption | −$2.80 | $5.46 | $10.93 | $10.93 | 0 kWh |
| Free afternoon, scheduled charging | −$2.81 | $2.29 | $3.72 | $3.72 | 5.157 kWh |
| Free afternoon, charging and selective export | −$5.66 | $2.34 | $4.41 | $4.41 | 0.736 kWh |
| Flat, self-consumption | −$3.08 | $4.65 | $8.75 | $8.75 | 0 kWh |
| Flat, scheduled charging | −$3.08 | $4.65 | $8.75 | $8.75 | 0 kWh |
| Flat, charging and selective export | −$5.66 | $4.70 | $8.75 | $8.75 | 0 kWh |
| Capped free tier, each policy | Pending | Pending | Pending | Unknown | Unknown |

The scheduled policy only buys for storage at zero or below, so it never
triggers on the flat offer. On the free afternoon offer, selective export
improves the sunny case by $2.85 but costs 69¢ more in the cloudy case. A
household wanting more energy in reserve for the evening can see what it would
give up for the extra export income.

**What changes the winter choice?** With selective export the battery sells
10.074 kWh at 28¢/kWh. The $2.82072 credit is included in the bill. The bill
falls from $3.58 to $2.34. Scheduled charging ends with about 5.158 kWh more in
storage. Rerunning the same weather and policies with different assumptions
about that energy shows when the adjusted costs reverse.

| Stored value | Scheduled | Selective | Selective minus scheduled |
| --- | ---: | ---: | ---: |
| 23¢/kWh | $2.39 | $2.34 | −$0.05 |
| 25¢/kWh | $2.29 | $2.34 | +$0.05 |
| Unknown | Withheld | Withheld | Withheld |

The two bills remain available in every row. The unrounded crossover is about
24.05¢ per stored kWh. The illustrative 25¢ assumption carries no prediction
about tomorrow's weather or prices.

At 20:00 local each day, compare whole Wh above reserve. A missing battery
or an interval spanning the checkpoint leaves this measure unknown.
See
[case coverage and reference differences](scenarios.md#comparing-several-cases).

## Evidence and one scenario

Run `mise exec -- node examples/comparison.ts` for the
[winter example](../../examples/comparison.ts). Add `--json` to inspect the
result in memory. All three offers are synthetic and use the same scheduled
policy and two days of load and solar. The export estimate is independent.
Adjusted costs value end charge at 25¢ per stored kWh.

| Offer | Zero import tier | Evening export | Bill | Adjusted |
| --- | --- | --- | ---: | ---: |
| Free tier | 11 am–2 pm, 12 kWh, P1D | Bounded | Pending | Pending |
| Free afternoon | 11 am–2 pm, assumed uncapped | Bounded | $3.58 | $2.29 |
| Flat | None | Bounded | $4.65 | $4.65 |

**What can the owner learn about the first offer?** There is a zero tier and a
separate 28¢/kWh rate from 5 to 9 pm. Check tier order, how household usage
shares the 12 kWh, and when the allowance resets. The first offer has no
assumed daily charging allowance. Even supplying one cannot clear the published
tier hold.

The independent evening case assumes a full 32 kWh battery, 2 kWh reserve, 95%
discharge efficiency, and 500 W of household demand for four hours. The 5 kW
inverter leaves 4.5 kW for sale, up to 18 kWh worth $5.04 in gross credit under
the synthetic export assumptions. The household may reach 5 pm with much less
stored energy. Only dispatch links earlier charging to that evening. Never add
an independent estimate to the bill.

## Follow the calculation

[compareScenario](compare.ts) screens each offer, checks independent
[one-day opportunities](../opportunities/README.md), and runs
[dispatch](../dispatch/README.md) on the trace. [compareScenarios](scenarios.ts)
repeats that calculation across policies and weather cases. See the
[result fields](scenarios.md#reading-a-comparison) and
[benchmark limits](scenarios.md#detailed-benchmark-limits).
Save a [private report](../report/README.md) to replay the study.
