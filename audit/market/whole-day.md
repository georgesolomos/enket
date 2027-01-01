# How much can the household keep or sell?

> The window controls and worked midday edit below describe `b05420f`.
> The [current website](preview.md#real-plans-on-this-mac) keeps these starting
> profiles and lets households scale the whole day. The original browser
> driver targets the old controls. Use the [daily controls test](../../test/site/regional-usage.spec.ts)
> for the current interface.

**1 January 2027 · Regional household examples.** On a first visit, enter
**2600** and answer **Yes** twice. The June example uses 25.88 kWh with
21.3 kWh of solar. Even with 32 kWh of usable storage, this example needs
purchases. At **4000 on Energex**, the June example uses 16.12 kWh with
25.9 kWh of solar. After household demand and both conversions, about
8 kWh could be available from storage for sale. Balanced offers half,
subject to timing, prices, equipment, and permission.

These are average days. The ACT example for April–September still has
stored energy to sell in some months. A seasonal average cannot establish
a reliable daily export or a right to sell.

## What changes with the postcode?

The [reviewed mapping](household-use.md#check-a-new-selection) selects a state
or territory for 2,910 supplies in the private preview. A regional projection
cannot identify the particular house, its appliances, or its occupants.
The four existing sliders show mean kWh per window. The daily totals include
the other twelve hours as well. All figures are before solar and storage.

| Region | 11 am–3 pm Oct–Mar / Apr–Sep | 4–8 pm | Midnight–4 am | Whole day Oct–Mar / Apr–Sep |
| --- | ---: | ---: | ---: | ---: |
| ACT | 2.4 / 2.8 | 3.8 | 1.6 | 13.0 / 19.7 |
| NSW | 2.8 / 2.8 | 3.2 | 1.8 | 14.1 / 15.8 |
| QLD | 3.6 / 3.2 | 3.4 | 1.4 | 15.9 / 15.2 |
| SA | 2.6 / 2.2 | 3.2 | 2.0 | 13.7 / 13.7 |
| TAS | 3.0 / 3.6 | 3.8 | 2.2 | 16.2 / 23.3 |
| VIC | 2.4 / 2.0 | 2.6 | 1.2 | 11.3 / 11.1 |

Every plan sees the same consumption. Charging and exports can differ.
No additional appliance movement is assumed. **Reset usage** restores
the local example. An explicit zero removes just that window. Keep the
fixed WA and NT daily comparisons separate. The 71 listing-only supplies
gain no prices or household assignment.

## Reproduce the profiles

Use the [2021 Residential Baseline Study](https://www.energyrating.gov.au/industry-information/publications/report-2021-residential-baseline-study-australia-and-new-zealand-2000-2040)
by EnergyConsult for the Equipment Energy Efficiency programme. Keep
the [two original workbooks and their digests](household-use.md#reproduce-the-amounts)
private. Use the 2027 projections and the same dwelling counts, which
include unoccupied dwellings. Check usage in the household's energy app
where possible. A bill can omit consumption met directly by solar.

1. For each region, season, and hour, sum MW for every end use except
   Generation. Weight a weekday five times and a weekend day twice,
   divide by seven, multiply by 1,000,000, and divide by dwellings.
   Round each hour to the nearest Wh for the [static table](../../src/national/demand-data.ts).
2. Use December–February, March–May, June–August, and September–November.
   Weight the four-hour totals by days in the 2027 calendar for each
   half-year at midday and across the year for evening and overnight.
   Round each starting control to 0.2 kWh.
3. For each controlled hour, multiply its Wh by the selected window
   total divided by the unrounded mean window total in the same units.
   Round to whole Wh. Apply this to defaults and edits alike. Retain
   all other hours. This explains small differences from the unrounded
   [research examples](flexible-use.md). Average all 24 hours by day
   across each reporting period and display to 0.1 kWh/day.
4. The [worker](../../src/national/calculation.md#dated-tariff-schedules)
   uses the actual dates for billing. Check charge through breakfast,
   supply limits, late solar, and the season boundary before changing
   the demand or solar hours.

## What moved in the comparison?

At **4000** with both systems, change only winter midday use from 3.2 to
18.8 kWh. In the [31 December price sample](prices.md#new-price-evidence),
Origin Battery Earner leads FOUR4FREE in winter at −$0.87 against $1.01
per day. With extra heating, FOUR4FREE leads at $1.56 against $1.58.
Origin leads for the year in both cases. A negative estimate is a possible
credit. Check terms and eligibility before relying on any result.

Against the [midday-only revision](household-use.md), the annual pick held
for both battery journeys in all 29 groups with competing years. Three
Jemena groups changed winter pick from GloBird CLASSIC to FOUR4FREE.
At **3011** the new winter lead is only about $4.22 across 183 days.
Five solar-only groups and 15 groups with neither system changed annual
pick. The groups cover distinct combinations of offers and supply
assumptions, including overlapping networks. They carry equal weight
and cannot measure how many Australians would switch.

## Check a new selection

Use the [original grouping](national-scope.md#how-to-repeat-the-review) and
the four homes on each of the 32 groups with a mapped city. Keep the
fixed P13c checks intact. Recheck the city, region, and clock on every
supply after a refresh. Compare the first visit with the site's explicit
initial settings. Verify rates, purchases, direct and stored credits,
and carried energy independently. A gap in a sampled price stays unknown.

For the dated review, the ignored helpers under `.enket/whole-day/` need
the [P13c inputs](prices.md#reproduction), the [workbook extract](household-use.md#check-a-new-selection),
and the [research helpers](flexible-use.md#reproduction). In a disposable
copy from the root, run the following with Node 26 and Python 3.

```sh
mise exec -- node .enket/whole-day/probe.mjs > .enket/whole-day/results.json
python3 -B .enket/whole-day/check.py
python3 -B .enket/whole-day/summary.py
mise exec -- npm run build
mise exec -- node .enket/whole-day/ui.mjs
```

The separate hourly calculation used the same source observations and
independently applied the four window targets, monthly solar, next-day
demand, discounted purchases, and export tiers. All 400 annual and
824 seasonal amounts matched within $0.0000001. The [portable checks](../../src/national/dispatch.test.ts)
also cover changing clocks and opening and closing storage. No live
offer refresh or extension of any reviewed terms.
