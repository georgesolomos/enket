# How much do busy evenings change the choice?

**SA sensitivity review, 2 January 2027, from 4331c95.** No change to
the website, catalogue, or eligibility. These are experiments with the
private [January offers](incentives.md), not measured household forecasts.

## Recommendation

Keep the existing daily inputs. For a close comparison, check a second
estimate varying just the heating and cooling already in the evening
profile. Flag a change of leader and show the gap. Keep the usual estimate
while the frequency and size of these changes remain uncertain. Avoid
adding appliance questions, weather simulation, or retailer-specific
battery scheduling.

Separately test using available battery energy as the home needs it
in clock order. Check this before presenting an expected number of
ZEROHERO credits. The choice of discharge rule can outweigh the choice
of demand profile.

## A 32 kWh battery in 5024

10 kW solar, 32 kWh usable, 10% reserve, 10 kW inverter and export
limit, Balanced, and no controlled load. Keep October–March at the
displayed SA average of 13.7 kWh/day. Change only April–September
between rows. Give every plan the same household. Figures show the
cheaper plan and its annual advantage, calculated before rounding.

| Winter kWh/day | Current | Vary evening heating and cooling | Wider evening variation |
| ---: | ---: | ---: | ---: |
| 13.7 | Flow $32.63 | Flow $30.25 | Flow $22.48 |
| 15 | Flow $21.09 | Flow $18.75 | Flow $8.58 |
| 16 | Flow $12.32 | Flow $9.44 | Origin $2.34 |
| 17 | Flow $2.47 | Origin $0.79 | Origin $13.63 |

At 17, Flow Happy Hour Plus falls from $376.27 annual credit to
$371.61 under the heating and cooling test. Origin Battery Earner
falls from $373.80 to $372.40. Higher purchases on busy days can
cost more than extra exports earn on quieter days. Check the actual
meter fee and export limit before acting on such small margins.
A second split with one quarter of days at three times the evening
conditioning load and the rest at one third also favoured Origin
by $2.88 at 17. None of these frequencies is an observed probability.

## What happens to smaller batteries?

Both seasonal averages start at 13.7 kWh/day. Each arrow goes from
the current profile to the wider evening test. Stored exports are
annual kWh on the leading plan. Negative costs are annual credits. ZEROHERO is a separate conditional study assuming
both benefits, with no event income. It cannot enter the ranking.

| Usable kWh | Same leader | Annual cost AUD | Stored exports kWh | ZEROHERO reward AUD | ZEROHERO cost AUD |
| ---: | --- | ---: | ---: | ---: | ---: |
| 5 | CovaU SolarMax | 247.49 → 270.95 | 0 → 23 | 273 → 273.25 | 984.69 → 1,029.25 |
| 8 | CovaU SolarMax | 130.18 → 145.47 | 187 → 218 | 365 → 342 | 552.85 → 623.87 |
| 10 | CovaU SolarMax | 83.94 → 93.08 | 418 → 446 | 365 → 349.75 | 440.16 → 497.00 |
| 20 | Origin Battery Earner | −146.76 → −146.06 | 1,833 → 1,826 | 365 → 365 | 262.65 → 267.30 |
| 32 | Flow Happy Hour Plus | −489.92 → −479.98 | 3,086 → 3,083 | 365 → 365 | 137.35 → 141.64 |

Fractional dollars for the daily reward are averages across scenarios.
A qualifying day still earns $1. Quiet days can create surplus even
when a busy day leaves nothing to sell. An automatic reduction in
export volumes or rewards would miss this.

## The 8 pm boundary

On a busy June day in the wider test, an 8 kWh battery with reserve
and discharge losses can deliver 6.84 kWh from full. After solar,
the home needs 1.871 kWh from 4–6 pm and 4.461 kWh from 6–9 pm.
That leaves 0.508 kWh. More heating could exhaust it.

[Current dispatch](../../src/national/activity.ts) allocates scarce
energy across 4–8 pm, then across 8 pm–midnight. The second allocation
leaves 0.715 kWh of imports from 8–9 pm even though charge remains.
In a separate run, serve each interval in order within each existing
block. Imports start after 9 pm instead. The household buys more energy
later in the night. Reprice those purchases too.

Across the wider mix, this change alone takes the 8 kWh reward from
$342 to $365 and the hypothetical ZEROHERO cost from $623.87 to
$599.71. SolarMax still leads. At 5 kWh the same reward moves from
$273.25 to $334.25. These runs cannot tell us how a particular inverter
operates, whether every day starts charged, or whether GloBird pays
a customer who schedules independently. The [hourly test](incentives.md)
still excludes disputed equality at 0.03 kWh.

## How to repeat the study

Use Node 26 via mise, the [regional inputs](whole-day.md), and the
private f88605ec store at 13:21:18.672 UTC on 1 January 2027. Use
openingQuery for 5024, reset the reserve to 10% of each capacity,
and apply the same solar, tariff clocks, equipment, and routines to
every offer. Reopen the region per profile to isolate cached prices.
Keep the [held study](incentives.mjs) separate and use the same hourly
demand in it. Change only gross Wh before solar and storage.

- **Heating and cooling.** Use the [source workbook](household-use.md#reproduce-the-amounts)
  for SA, 2027. Weight weekdays and weekends 5 to 2. For each season
  and hour from 16:00 to 22:00 local time, divide all Space conditioning
  rows by gross demand excluding Generation. Multiply the resulting
  share by that hour's scaled home use. Subtract that amount on one
  quarter of days, keep half unchanged, and add it on the last quarter.
  In June the 4–10 pm total is 3.906, 5.141, or 6.376 kWh. The source
  supplies timing and average shares, not day-to-day variation.
- **Wider evening test.** Use the same weights. Move 30% of that
  month's example daily total either side of the average. Allocate
  half in proportion to all 24 hours and half evenly across 4–10 pm.
  June evenings become 2.125, 5.141, or 8.157 kWh. The low day removes
  more than the entire evening heating component. Treat this as a
  stress test. Spreading the full change proportionally instead kept
  all five starting picks and gave the 10 kWh battery a $365 reward.
- **Combine after pricing.** Round cumulative adjustments to whole Wh
  and difference adjacent totals. Check the weighted mean of every
  hour against the original. Run each profile across all dates, weight
  annual costs for each ID, then rank once. Never pick a different plan
  for each type of day. All 131 comparable IDs remained available.
  No leading plan used a monthly export allowance or demand charge.
  Averaging separate years cannot reproduce mixed days within one
  billing period or carry charge between unlike days.

Private helpers in .enket/evening-days/ use disposable engine copies.
Run probe.mjs with base, allL, allH, eveL, eveH, heatL, heatH, twoL,
and twoH as separate arguments. extra.mjs and close.mjs vary the home.
chron.mjs and later.mjs isolate discharge order. check.py matched all
2,304 SA source rows. verify.py checked hourly conservation, the ZEROHERO
hold, candidate IDs, and six unchanged baselines against the
original engine. No live price refresh, human timing, or national
validation of the proposed profiles.

## Follow-up on 2 January

The comparison now serves the house in time order. The separate
[close choice check](../../src/national/calculation.md#close-battery-choices)
uses only the heating and cooling experiment. Keep the tables above as
pre-change observations. The 5024 home at 17 kWh/day in winter still
gets the $0.79 warning. At 16 kWh/day the smaller experiment retains
Flow. The wider 30% change could remove more than all evening heating
on a mild day, so keep it out of the comparison.
