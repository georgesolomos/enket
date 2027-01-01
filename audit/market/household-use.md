# How much of the midday window does the home need?

> Historical review at `379e3e0`. See [whole-day use](whole-day.md) for the current profiles and verification.

**1 January 2027 · Regional starting examples.** The [earlier review](national-scope.md) found that applying the Adelaide pilot’s winter heating load everywhere could favour free midday charging. The [private preview](../../site/README.md#real-plans-on-this-mac) now starts with a reviewed state or territory example. The household can change either season independently.

## Try the winter choice

Enter **4000 on Energex**, answer **Yes** twice, and leave the sizes blank. Keep 10 kW solar, 32 kWh usable storage, Balanced, and the summer setting of 3.6 kWh. Change only winter use from 11 am to 3 pm in **Household settings**.

| Winter midday use | Origin Battery Earner per winter day | GloBird FOUR4FREE per winter day | Winter pick |
| --- | ---: | ---: | --- |
| 3.2 kWh Queensland example | −$0.65 | $1.10 | Origin |
| 18.8 kWh with extra heating | $1.70 | $1.59 | GloBird |

With less midday demand, more solar can supply the evening and leave energy for sale. With heating, free purchases matter more. Origin still leads for the year in both cases. A negative amount is a possible credit. Check actual generation, export permission, and credit terms. These are conditional estimates for the [31 December sample](prices.md#new-price-evidence). **Reset usage** restores the regional example.

## Starting amounts

These are projected average **kWh per dwelling from 11 am to 3 pm**, before solar and storage. Each region has one pair of values, including for homes without panels. The city identifies the matching solar example. The household figures cover a wider area than the city.

| Region | Solar example | October–March | April–September | Slider values, summer / winter |
| --- | --- | ---: | ---: | ---: |
| ACT | Canberra | 2.3311 | 2.8418 | 2.4 / 2.8 |
| NSW | Sydney | 2.8362 | 2.7586 | 2.8 / 2.8 |
| QLD | Brisbane | 3.5642 | 3.1961 | 3.6 / 3.2 |
| SA | Adelaide | 2.5682 | 2.1858 | 2.6 / 2.2 |
| TAS | Hobart | 2.9047 | 3.6575 | 3.0 / 3.6 |
| VIC | Melbourne | 2.3173 | 2.0344 | 2.4 / 2.0 |

The [2021 Residential Baseline Study](https://www.energyrating.gov.au/industry-information/publications/report-2021-residential-baseline-study-australia-and-new-zealand-2000-2040) from EnergyConsult for the Equipment Energy Efficiency programme models demand behind the meter. Its hourly shapes draw on research from 2012–2020. The 2027 figures are projections across dwellings, including unoccupied dwellings in the denominator. They cannot identify who is home, how a battery owner uses electricity, or which hours an individual runs a heater. Use actual household consumption where known. Grid purchases alone can miss self-consumed solar.

### Reproduce the amounts

1. In [Power demand by time of use](https://www.energyrating.gov.au/sites/default/files/2022-12/power_demand_by_time_of_use_data.xlsx), use `Demand.Data` columns A–G, year 2027. Read all rows for each Australian region, season, day type, and hour. Sum the power in MW across all end uses except `Generation`. Repeated space conditioning rows contribute separately. Solar is already modelled by Enket.
2. Sum hours 11, 12, 13, and 14 at one hour each. Weight weekdays and weekends 5 to 2. Multiply MWh by 1,000 and divide by the corresponding 2027 dwelling count from [Australian output tables v1.9.2](https://www.energyrating.gov.au/sites/default/files/2022-12/2021%20RBS_OutputTablesV1.9.2-AU.xlsx), `HH-State` AC7:AC14. Match by region.
3. October–March has 90 summer, 61 spring, and 31 autumn days. Divide the weighted sum by 182. April–September has 92 winter, 61 autumn, and 30 spring days. Divide by 183. Round once to the nearest 0.2 kWh for the [existing sliders](../../site/ui/HouseholdSettings.svelte).
4. Check the units using all 24 hours. Across the eight jurisdictions the annual totals were within 0.1% of `Energy.Elec.EndUse-State` row 35, converting MWh to PJ at 0.0000036. Keep both original workbooks outside the site. Their SHA-256 digests in the order above are `f90d221d0f03d62706ad7c911253d80f9bde399cc9a11cdafff3281c77adaec4` and `bf12c04a33d563cc656dcbb8de7cf6e9ee5d517b956962698f71f9eedc23436b`.

## Why stop at midday?

The four-hour midday window is directly comparable with the household control and competes with charging. Substituting the study’s literal 4–8 pm and midnight–4 am readings as well would discard demand during the other twelve hours. For example, the three Queensland windows together average 8.26 kWh against 15.61 kWh for the full day. That would leave too much stored energy available for sale. Retain the editable 8 kWh evening and 4 kWh overnight examples. The result is an illustrative day, with no claim to reproduce the state’s full demand profile.

Keep [solar timing](../../design/README.md#hourly-solar-guide) and tariff clocks local. A state average cannot establish equipment size, an individual connection limit, controlled load, or eligibility. The [WA and NT comparisons](experience.md#changing-routine-on-limited-supply) use separate residual purchases for one day. Adding gross midday consumption there would double count household use.

## Check a new selection

The [private mapping](selection.mjs) binds `usageRegion` to 2,910 reviewed sites. Leave the 71 listing-only supplies and three manual supplies unchanged. Independently reconstructed the original P13c projections from the private listings and review sets, verified their existing digests, and assigned each named city the region in the table above. The aggregate digest of the sorted distributor-to-projection hashes must agree before the preview uses the new inputs. The original P13c replay retains the fixed example for historical comparisons. Recheck the location, source, and digest when changing a selection.

For the [40 supply groups](national-scope.md#how-to-repeat-the-review), 32 have a named city. Compare the four homes at the original settings, changing only winter, changing only summer, and then changing both. Among 29 groups with competing years, changing winter alone switched the winter pick in 25 for homes with both systems. The annual choice held for both battery journeys. Five solar-only groups and 20 groups without either system changed annual pick. Changing summer alone changed no annual pick. Each group counts once. These are tests of the reviewed combinations, with no population weighting.

The regional worker and website requests agreed with the explicit two-slider edits on all 128 mapped first visits. An independent hourly ledger confirmed 400 annual, 412 summer, and 412 winter amounts within $0.0000001. Its first run rounded the Tasmanian summer source to 2.90 before applying the slider step, putting the value on a half-step. Keeping 2.9047 through the conversion gives 3.0 kWh and resolves the discrepancy. No change to worker prices.

To repeat privately, use a disposable copy with the [P13c dependencies](prices.md#reproduction) and ignored `.enket/household-use/`. In that directory, `python3 get.py` reads the hourly workbook and `python3 windows.py` reproduces the unrounded values. From the repository root, `python3 -B .enket/household-use/pin.py` repeats the independent mapping. Run the following in order. The sensitivity pass uses the original selection with explicit usage settings. The next pass compares the same supplies using the regional selection and a blank first visit.

```sh
mise exec -- node .enket/household-use/sensitivity.mjs > .enket/household-use/scenarios.log
mise exec -- node .enket/household-use/post.mjs
python3 -B .enket/household-use/verify-use.py
mise exec -- npm run build
mise exec -- node .enket/household-use/private-ui.mjs
```

The first three checks need the private archive. The final browser check uses the new local files, a loopback origin, and a fixed comparison time. The [fictional test](../../test/site/regional-usage.spec.ts) needs no private inputs. It checks that a Queensland home without solar can change its annual pick, reset offline, and keep a deliberate zero when returning to the same supply.
