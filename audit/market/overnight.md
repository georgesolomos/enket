# How much stored solar should I sell?

At 5024, selling half the spare solar gives Flow Happy Hour Plus an
estimated **$376.27 annual credit**, just $2.47 ahead of Origin Battery
Earner. Check the meter fee first. Even 1¢ extra per day on Flow would
put Origin ahead. Check the export agreement, actual export limit, and
whether you can use or cash out the credit.

## Two changes of leader

Use 10 kW of solar, 32 kWh usable, 3.2 kWh protected, a 10 kW inverter,
a 10 kW export limit, and general supply on SA Power Networks. Start
with Balanced and change winter use to 17 kWh/day. Leave summer at
13.7. The example household rates are $1.10/day and 35¢/kWh including
GST, with 5¢/kWh for direct exports. They give a $66.70 annual credit.
These are invented rates. Check the revision on a real bill before
using a listing with the same name.

Only the share offered for sale changes below. Positive figures are
estimated annual credits in dollars. Compare the two offers before
rounding. Other plans can beat both, especially with sales off.

| Spare solar offered | Flow credit | Origin credit | Annual lead |
| ---: | ---: | ---: | --- |
| 49% | 353.75 | 359.85 | Origin $6.10 |
| 50% | 376.27 | 373.80 | Flow $2.47 |
| 73% | 694.80 | 694.71 | Flow $0.09 |
| 74% | 705.11 | 708.66 | Origin $3.55 |
| 100% | 925.98 | 1,071.43 | Origin $145.45 |

Flow pays 40¢/kWh for the first 15 kWh of direct and stored exports
combined from 5.30–9.30 pm, then 10¢. Origin pays 27¢ from 5–9 pm.
Flow's higher initial rate can cover its higher fixed cost. Once
summer exports pass the tier, Origin gains faster. At 50%, both sell
11.18 kWh/day from storage in summer and 4.26 in winter. Flow leads
summer by $42.27 and Origin leads winter by $39.80.

Across all 101 whole percentages, Flow leads annually at 50–73%,
in October–March at 44–70%, and in April–September at 67–100%.
Origin leads elsewhere on this shortlist. At zero, Origin costs
$323.82 and Flow costs $749.66. CovaU SolarMax costs $149.11.
A higher sale share can improve both prices while changing the pick.

These are listed-rate estimates for a year from 2 January 2027.
Flow's trial sign-up ends 28 February and the revision ends in July.
Check July prices, monthly wholesale adjustments, two-way tariffs,
and any separate meter charge. Check Origin's net metering and
feed-in scheme conditions. A sale setting cannot grant access.

## What should be left after selling?

**On the May example, leave about 8.56 kWh at 9.30 pm on Flow.**
That includes the 3.2 kWh backup. The battery needs another 5.36 kWh
to supply the home until solar takes over. This use is already in the
daily total. Adding it to the backup setting would count it twice.

On 15 May the home needs 5.594 kWh from 8 pm to 6 am. By the end of
Flow's sale window it has used 1.1055 kWh of that. After 6 am it needs
another 0.6002 kWh after sunlight. Divide the remaining 5.0887 kWh
by 0.95 for discharge losses. Origin's window ends half an hour
earlier, so allow 5.4172 ÷ 0.95 above backup, or 8.90 kWh in total.
These are checkpoints for one example night. The model sets aside
the home's needs before any sale. Moving from 50% to 73% raises
stored exports from 3.43 to 5.01 kWh on both plans that day without
using the overnight allocation.

On 15 June neither plan sells stored energy. Both cover all 7.285 kWh
from 8 pm to 6 am, then buy 0.363 kWh during 7–8 am. A zero midnight
purchase does not guarantee a self-sufficient morning. At 50%,
raising the backup alone from 10% to 11% cuts space for sales and
puts Origin ahead by $2.43 a year. At 100% backup there are no
battery sales or deliveries. Keep the 10% default.

## Does the time of use matter?

Keep the same 5,598.666 kWh for the year. Redistribute only each
night's existing 8 pm–6 am use. Keep every other hour, solar production,
and charging choice fixed. Each column compares the same sale setting.

| Overnight use | Annual lead at 50% | Annual lead at 73% |
| --- | ---: | ---: |
| Regional hourly profile | Flow $2.47 | Flow $0.09 |
| Evenly across 8 pm–6 am | Flow $2.47 | Flow $0.09 |
| Evenly across midnight–4 am | Flow $2.19 | Origin $2.30 |

At 73%, concentrating use gives Flow $691.54 credit and Origin
$693.84. Some summer sunlight now goes to the grid. On 15 January,
the 8 pm hour changes from 0.704 kWh of use to zero, freeing 0.183 kWh
of direct exports. Stored sales fall from 16.557 to 16.423 kWh.
The plans pay differently for those exports. At 50% the gap narrows
without changing the choice. There is no evidence that this household
actually runs everything after midnight.

### Check the circuit separately

On 15 June the regional midnight–4 am load is 2.975 kWh. On the
[controlled-load example](circuits.md), ZEROHERO assigns half to
that meter. Over 8 pm–6 am the battery supplies 5.7975 kWh and the
circuit supplies 1.4875 kWh. The total stays 7.285 kWh. Concentrating
all use into four hours would also change the circuit allocation.
Keep that out of the timing comparison above.

For a separate [fallback check](../../src/national/day.test.ts),
remove the usage region and daily scaling, retain Adelaide sunlight,
and set 5 kWh midday, 8 evening, and 4 overnight all year. This is
a synthetic 17 kWh day. Across 365 days it uses 6,205 kWh. On the
same June night, general supply leaves 4 kWh for the battery to
deliver after midnight. The separate circuit takes 2 kWh and leaves
2 kWh for the battery. No additional evening or morning hours inherit
regional demand. This example cannot measure a timing effect against
the regional household because consumption also differs.

## How often must a reward pay?

At 50% on general supply, compare GloBird ZEROHERO with Origin
**Battery Charge** on a separate shortlist. Keep exports unchanged.
Origin estimates $246.24 to pay. GloBird costs $535.62 before its
$1 daily reward. With 289 paid days it costs $246.62 and Origin wins.
At 290 it costs $245.62 and GloBird wins. The worker's 79% and 80%
examples give $247.27 and $243.62 respectively. Those percentages
weight the reward, without predicting the number of qualifying days.
Even all 365 rewards leave $170.62 to pay, behind the original pair.

Check [GloBird's conditions](incentives.md) before relying on either
credit. Keep imports below 0.03 kWh in each hour from 6–9 pm.
Confirm VPP consent, remote control, self-scheduling, and the free
allowance. Exclude event income. Check Origin's monthly export
allowance, meter, and battery access. Keep these conditions beside
prices. The owner chose to keep the overnight arithmetic here.

## Reproduce the comparison

Use Node 26 via mise at deb7333 with private edition 8dc38cc5 from
[the pricing review](remaining.md). Match ledger 0 to the January
capture by response digest, plan ID, and last update. The five IDs are
`FP11215332MRE1@EME`, `ORI1214874MRE1@EME`, `GLO1231516MRE1@EME`,
its circuit counterpart `GLO1231517MRE1@EME`, and `ORI1202136MRE1@EME`.

1. Use [openingQuery](../../site/comparison.ts) at 06:00 UTC on
   2 January 2027 with the household rates above. Use the website's
   listed-rate year. For direct [repricing](../../src/national/recurring.ts)
   clear the offer end only in the study copy. Keep credit dates.
   Vary saleSharePercent from 0 to 100, declining stored sales at zero.
   Compare unrounded totals. Repeat both offers with all 365 dates at
   0, 43, 44, 49, 50, 66, 67, 70, 71, 73, 74, and 100%. Both seasonal
   charge breakdowns matched the sampled calculation in all 24 runs.
2. For timing, in an isolated copy use all dates and bypass the
   [monthly cache](../../src/national/activity.ts). After scaling
   [hourly demand](../../src/national/day.ts), combine the last four
   hours with the next date's first six before solar. Split those Wh
   into ten or four parts by differencing rounded cumulative shares.
   Zero the other six hours for the four-hour test. Keep clock changes
   and the cyclic year. Check next morning's delivery against midnight
   carry and daily battery output against 27.36 kWh after losses.
3. Restore the original profile for reserve, circuit, and reward checks.
   For reward frequency change only rewardPercent on the exact 5024
   GloBird key. Keep the household reference and other prices fixed.

The [website cases](../../test/plan-comparison.md#four-household-acceptance-cases)
matched the saved 5024 supply group for both circuit choices, including
annual prices by ID and all three picks. Other equal-priced rows can
change order between postcodes. The combined ledger retains its own
date and eligibility rules. No scheduled crossover curve was inferred.
