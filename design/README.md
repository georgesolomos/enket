# Enket design

The [Eucalyptus comparison design](eucalyptus.md) is the current UI plan. Review the [working components](eucalyptus.md#component-showcase) against the [household journeys](../test/plan-comparison.md#four-household-acceptance-cases). The [tariff examples](tariff-schedules.md) explain how to compare plans with different hours.

The remaining notes document the historical Adelaide example and its evidence. They explain older comparisons and do not define the new UI.

## Historical prototype

Open [household.html](household.html) directly from the checkout. On macOS run `open design/household.html` from the project root. No install or server is needed. Choose **Try the Adelaide example** for 10 kW solar and 32 kWh usable storage, or enter **5000** and both ownership answers.

Keep this working reference intact. When reviewing the Svelte design, compare the same tasks on desktop and phone.

1. Switch between the three strategies. Watch the annual, summer and winter choices update above the comparison.
2. Scan the aligned buy and sell bands across plans. Expand a row, compare versions, star an alternative and add a current plan.
3. Open **Comparison assumptions** and change a limit. Follow the effect through the rows, seasonal bars and break-even chart.

The page, scripts and [rooftop illustration](rooftop.svg) reproduce `e4d50ff`. Its December 2026 offers, prices and suggestions are historical examples. Use the [national engine](../src/national/README.md) for current calculations and eligibility.

### Explaining the battery assumptions

The prototype had separate switches for charging, free charging and sales. The [current controls](eucalyptus.md#battery-preferences) group grid charging into one choice.

### Why these plans appear by default

The prototype curated suggestions by household action and limited offers per retailer. See the [historical selection cases](../test/plan-comparison.md#suggestions-by-strategy). Current [national matching](../src/national/access.ts) preserves exact versions and incomplete offers.

### Payment discounts

Choose **Discounts** above the table or open **Comparison assumptions**. Direct debit and Pay on time start on for every home. These are editable examples. They do not authorise payment or establish eligibility. Changing strategy or sizes preserves them. Reset example values restores both.

- Both FOUR4FREE revisions list 2% for paying on time. The extra 1% explicitly requires paying on time by direct debit. Assume the two percentages add on the same usage and supply charges, including paid refills. Assume 2% with on-time payment alone and 0% whenever on-time payment is off. Check that both discounts can apply together.
- Supply and timeline prices stay as listed in the example. The breakdown deducts the discount before export credits, with no intermediate rounding. On the 10 kW Maximise earnings summer day, $1.98 supply × 0.97 − $1.65 evening credit gives $0.2706. Against ZEROHERO the annual difference falls from $206 more to $180 more. ZEROHERO’s separate $1 reward is counted only once.

One-off credits are excluded. The historical browser check tested a temporary note on one version. The current catalogue carries no such field. See the [historical 4.4 kW reversal](../src/home/README.md#four4free).

### First comparison

The [worked Adelaide comparison](../test/plan-comparison.md#first-comparison) records the annual and summer reversals at `e4d50ff`. The older fixed-flow comparison at `5d40d1a` assumed unchanged daytime exports and crossed at 4.86 kWh.

### P8a.3d worked journeys

The [four household cases](../test/plan-comparison.md#four-household-acceptance-cases) cover the blank first visit, close seasonal choice and unpriced current plan. The [historical review](../audit/p8b.md) records the Free 4 correction experiment.

### Suggested days

These assumptions describe the [original guide](guide.js) at `e4d50ff`. For the current model see [national energy flows](../src/national/README.md#can-i-refill-or-export).

- **Demand** · Every plan serves 4 kWh from midnight to 4 am, 4 kWh from 11 am to 3 pm and 8 kWh from 4 to 8 pm. Winter adds 3.7 kW of heating from 11 am to 3 pm. The heating and evening load are editable. The import limit is 6 kW.
- **Solar** · Use a repeated day for each month, weighted by calendar days. Summer covers October through March (182 days) and winter April through September (183 days). Spread 60% of summer generation and 80% of winter generation evenly over 11 am to 3 pm. Split the rest equally over 8–11 am and 3–4 pm in summer, or 9–11 am in winter. This rough timing shapes the free charging opportunity. The city data only provides daily totals.
- **Storage** · Solar serves the house first. Cover later evening demand and then overnight demand from surplus solar, eligible free imports, then cheaper paid top-ups if enabled. The illustrative controller leaves midday shortfalls to the grid. It assumes repeating conditions and the same stored energy at the start and end, with no net draw from yesterday. It can plan ahead for each monthly example. It does not forecast changing weather. Protect up to 2 kWh by default and allow 95% efficiency each way.
- **Charging** · Use free hours after the house, subject to connection and inverter headroom. Stop at 24 kWh combined for Free 4. Set and forget uses no paid battery charging. Otherwise allow a 4–6 am top-up where worthwhile. On the two Free 4 versions with cheaper shoulder prices, test a 10–11 am and 3–4 pm refill. On Dodo test 10 am–noon and 3–4 pm. On AGL Battery Rewards test 10 am–3 pm. Each refill uses available headroom after home use. No paid or free grid energy is resold.
- **Exports** · Only shift spare solar for a higher evening price that covers foregone direct credits. Use otherwise constrained surplus first. Never force battery sales under Set and forget. Direct solar exports still apply. Both the export and inverter examples default to 10 kW. Change them independently.
- **Pricing** · Use local hours, an illustrative 10% GST uplift on archived purchases and supply (only the separate AGL Battery Rewards quote already includes GST), and no uplift on export prices. If selected, the inclusive ZEROHERO 10¢ credit applies to the first 15 kWh at 6–9 pm, then 2¢. Separately assume the $1 reward on 85% of days with no modelled imports during that interval. Rates, eligibility, benefit interactions and equipment permissions are conditional. Annual examples exclude fees beyond supply, switching costs, wear and special events.

### Monthly solar guide

The [eight capital city estimates](solar-kwh-per-kw-day.csv) give average daily generation in kWh per kW of panels for each month. Multiply by panel capacity once. For Adelaide with 10 kW, that gives roughly 63 kWh/day in January and 20 in June. Use the same generation for every plan and strategy. These are illustrative city estimates. They cannot tell us how much solar arrives during a particular free hour or what a roof will produce on a cloudy day.

Use [Energy.gov.au's typical daily output by city](https://www.energy.gov.au/solar/get-know-solar-technology/solar-panels) as the annual baseline. Scale it by each month's average daily horizontal solar exposure divided by the full period's daily average. This assumes generation varies in proportion to available sunlight. Roof direction, shading, inverter clipping and local weather can change the result. The old page embedded only Adelaide. Current files carry local monthly values or an explicit gap.

Solar exposure comes from the [NASA POWER Project](https://power.larc.nasa.gov/docs/acknowledgements/) at NASA Langley Research Center. The [hourly point API](https://power.larc.nasa.gov/docs/services/api/temporal/hourly/) supplied all-sky horizontal radiation (`ALLSKY_SFC_SW_DWN`, Wh/m², UTC). Group hour midpoints by local standard month, 2016–2025 inclusive. Average over all calendar days, including leap days, and round the final factors to two decimals. The eight points (latitude, longitude) are Adelaide (-34.93, 138.60), Brisbane (-27.47, 153.03), Canberra (-35.28, 149.13), Darwin (-12.46, 130.84), Hobart (-42.88, 147.33), Melbourne (-37.81, 144.96), Perth (-31.95, 115.86), Sydney (-33.87, 151.21).

### Hourly solar guide

The [offline profiles](../src/national/sunlight.ts) use the hourly sunlight from those same eight points. Each of the twelve local months has 24 shares. Multiply the daily panel estimate by each share divided by 10,000, then apply the inverter limit. The profile approximates typical timing for a city. It does not forecast individual weather, panel orientation or shade.

The [generator](../audit/national/sunlight.mjs) reads NASA POWER UTC hours covering 31 December 2015 through 31 December 2025. Run `mise exec -- node audit/national/sunlight.mjs DIRECTORY` with the original Adelaide response as `hourly.json` and the others named by city, e.g. `Sydney.json`. Check coordinates, units and continuous coverage. Place each half of the observed hour in its local clock hour to handle the half-hour offsets. Use local daylight saving as observed from 2016 through 2025, including all 3,653 days. Transition months average the two clock settings. Round cumulative shares so each day sums to one. No raw files or external calls are needed to run the app.

For 10 kW in Adelaide, January averages 63.1 kWh before clipping. About 2.56 kWh arrives from 18–19. With a 2 kW load, 2 kWh goes to the home and 0.56 kWh remains for storage or direct export. With room in a battery, it can offset later demand or fund an eligible later sale. June has about 0.54 kWh from 16–17. Other cities can have quite different shoulders. A [site](../src/national/regions.ts) names its representative city explicitly. Sharing a time zone alone tells us little about local generation.

### Expanded Adelaide selection

**Coverage** · The local comparison contains 19 archived revisions and one AGL quote across eight retailers. The 26 December 2026 SA Power Networks study found 624 in-date records at 5000. These eleven plans are worked cases from that larger set and the supplementary quote. None has confirmed household eligibility or an approved bill.

#### P8a.3c household action review

The review at `ca793ea` compared both import filters across strategies. The [original curation](curation.js) kept Happy Hour only with an evening sale and 4Free with a sale or useful free imports. For a battery alone, retain AGL and Origin when their paid refills help. With solar, their peak periods also distinguish them. When both flat plans match without exports, show Future X first. With exports, contrast 3¢ and 0¢. Keep AGL Standing accessible. No weekend routine, VPP event or genuinely low fixed charge fills the remaining gaps. See [counts by strategy](../test/plan-comparison.md#suggestions-by-strategy).

#### Evidence and assumptions

The [pilot calculations](../src/home/README.md#worked-recurring-comparisons) explain the clocks, tier assumptions, limits and prices. Preserve the [intentional differences](../test/plan-comparison.md#differences-to-retain). The page prices SolarMax locally and leaves Dodo’s missing controlled allowance unresolved. Flow’s 35.581818¢ estimate assumes 5 kW solar and 12.5 kWh storage. Actual imports depend on monthly adjustments against five-minute wholesale prices. Never prefill it as a fixed rate.

The nine additions below use AUD/day before uplift. In each pair the second adds controlled load except Happy Hour, where imports become single rate.

| Plan | Archive ID including source suffix | Supply AUD/day |
| --- | --- | ---: |
| Solar Sharer | DOD1110329SRE1@EME, DOD1212809SRE1@EME | 1.636829 |
| FOUR4FREE | GLO1221670MRE1@EME, GLO1221671MRE1@EME | 1.80 |
| ZEROHERO with controlled load | GLO1127667MRE2@EME | 1.85 |
| Happy Hour | FP11199048MRE2@EME, FP11199047MRE2@EME | 2.275208 |
| 4Free | FP11199378MRE1@EME | 2.27520775 |
| Standing Offer | AGL15385SRE34@EME | 1.636828 |

### AGL and Origin evening exports

The [AGL Battery Rewards](https://www.agl.com.au/residential/energy/compare-plans/battery-rewards-plan) example comes from the owner’s GST-inclusive postcode 5000 SA Power Networks quote. The SA retailer page confirmed 26¢ total at 17–21 and 1¢ otherwise. Request the Basic Plan Information Document to confirm address rates. No street address, gas product, benchmark, controlled circuit or regulator ID enters the quote. Keep household scheduling separate from VPP enrolment. See the [midnight peak calculation](../src/home/README.md#agl-battery-rewards).

The three [Origin Battery Earner](https://www.originenergy.com.au/solar/battery-plans/origin-battery-earner/) records collected on 26 December began 27 October 2026. Before uplift, supply is $1.673/day, peak 53.6¢ and other imports 30¢. The [SA export window](https://www.originenergy.com.au/solar/battery-plans/) pays 27¢ at 17–21 and the records give 2¢ otherwise. See [exact circuits and peak overlap](../src/home/README.md#origin-battery-earner).

### P8a.3a Free 4 worked case

The [winter reversal](../test/plan-comparison.md#why-the-winter-choice-changes) explains why the first suggestion follows the preset. With Unsure prefer general supply. Within a circuit compare annual costs before rounding, then supported winter general use. If neither is available, show the version for review. Controlled circuits cannot win a whole-home year. Keep the same exact choice across costs, timeline, bars, savings and chart.

**Portable evidence for the exercise** · All four records in the 26 December 2026 regional collection use endpoint `ovo-energy`, SA Power Networks, postcode 5000, Type 4, local hours and a start date of 1 October 2026. Supply below is in source AUD per day before the guide's illustrative uplift. All update times are on 30 September 2026 UTC.

| Exact ID | Updated UTC | General usage outside 11 am–3 pm | Controlled load | Supply |
| --- | --- | --- | --- | ---: |
| OVO704473MRE26@EME | 14:07:51.065 | One paid rate | No | 1.8823 |
| OVO704474MRE26@EME | 14:07:45.942 | One paid rate | Yes | 1.882 |
| OVO704475MRE26@EME | 14:07:42.209 | Shoulder, overnight and peak | No | 1.8823 |
| OVO704476MRE26@EME | 14:07:42.394 | Shoulder, overnight and peak | Yes | 1.8817 |

- Daily general usage in source AUD/kWh is zero from 11 am to 3 pm. The one-rate versions charge 0.381 outside. The others charge 0.2959 from midnight to 6 am, 0.1549 from 10–11 am and 3–4 pm, and 0.5111 from 6–10 am and 4 pm to midnight. Keep the [24 kWh fair-use assumption](../audit/sapn/README.md#free-4) explicit. The structured zero tiers omit the volume.
- The archived controlled-load and retailer feed-in entries end on 30 June 2024, before the offers began. Do not price the separate circuit from these entries or assume free access for it. Label any general-use-only comparison.
- **Manual override example** · All four archived records contain a retailer credit of 1¢/kWh excluding GST. At review, Energy Made Easy also displayed that rate for each exact postcode 5000 listing, [704473](https://www.energymadeeasy.gov.au/plan?id=OVO704473MRE26&postcode=5000), [704474](https://www.energymadeeasy.gov.au/plan?id=OVO704474MRE26&postcode=5000), [704475](https://www.energymadeeasy.gov.au/plan?id=OVO704475MRE26&postcode=5000) and [704476](https://www.energymadeeasy.gov.au/plan?id=OVO704476MRE26&postcode=5000). The conflict concerns whether the credit applies to these revisions. Re-entering the same number alone leaves the stale end date in place.
- Under the [backend decision](../DECISIONS.md#evidence-and-corrections), a manual correction establishing that the credit applies would make 1¢/kWh authoritative for the specified revisions. The date conflict would remain in the private history. Government feed-in eligibility, controlled load, fair use and permission to resell stored energy remain independent. The current prototype still models the credit conditionally for 704475 alone.
