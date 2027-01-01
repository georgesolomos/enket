# How local is the comparison?

**1 January 2027 · Private launch review.** A Brisbane household can prefer an evening export plan for the year and free charging for winter. The winter choice depends on how much electricity the house uses at midday. The starting example assumes more winter use everywhere, even where a home uses more cooling in summer.

## What follows the postcode

The [national worker](../../src/national/compare.ts) uses the confirmed supply, its clock, and reviews for that postcode. A missing supply, uncertain network, or unpriced offer cannot fall back to postcode 5000. The [release check](../../test/site/release.mjs) excludes the pilot catalogue and prototype. The shared [Solar Sharer rule](../../src/home/solar-sharer.ts) distinguishes the reviewed SA noon start from 11 am on the other covered networks.

Checked all 2,984 postcode and distributor combinations in the [31 December 2026 selection](prices.md#new-price-evidence). For each named city, all twelve daily yields matched its [monthly series](../../design/solar-kwh-per-kw-day.csv). Only the 333 SA Power Networks entries used the Adelaide clock or solar profile. These are examples for broad areas. The choice of city does not establish the weather, roof output, or local clock at every address.

| Network group | Solar example where available | Supplies | At least two retailers with annual prices |
| --- | --- | ---: | ---: |
| Ausgrid, Endeavour, and three Essential labels | Sydney | 1,283 | 1,215 |
| Evoenergy | Canberra | 26 | 26 |
| Five Victorian networks | Melbourne | 784 | 784 |
| Energex | Brisbane | 201 | 201 |
| Ergon | Brisbane | 242 | 0 |
| SA Power Networks | Adelaide | 333 | 333 |
| TasNetworks | Hobart | 112 | 0 |
| Western Power and Horizon Power | Fixed daily examples | 2 | 0 |
| Power and Water | Fixed daily example | 1 | 0 |

The [network breakdown](prices.md#network-reconciliation) gives the same counts of alternatives for all four homes. **2,226 of 2,559 comparisons with annual alternatives were outside SA Power Networks.** Overlapping supply labels count separately. These figures cannot measure population coverage or the range of offers available to an individual.

- TasNetworks has one annual estimate per supply. Ergon has seasonal comparisons on 239 supplies without solar. Expiring credits limit solar comparisons.
- Perth, Broome town supply, and Darwin have [daily routine comparisons](experience.md#changing-routine-on-limited-supply). They cover only those examples in WA and the NT. No annual or statewide coverage follows.
- The 71 feed supplies with listings alone have no solar yield. They include 22 postcodes on each Essential label with unresolved clock or boundary questions. No prices transfer from neighbouring networks.

## What stays the same

On **4000, Energex**, start with solar and a battery, both sizes blank. Keep Balanced, 10 kW solar, 32 kWh usable, and all other settings fixed. In **Household settings**, reduce only April–September midday use. The winter figures below are average daily costs at the sample rates.

| Winter use from 11 am to 3 pm | GloBird | Origin | Winter pick | Annual pick |
| --- | ---: | ---: | --- | --- |
| 18.8 kWh starting example | $1.59 | $1.70 | GloBird | Origin |
| 4 kWh, matching summer | $1.12 | −$0.58 | Origin | Origin |

With less midday use, more solar can go into storage for later. A negative cost represents a modelled credit. Actual generation, export permission, and credit terms matter. The [starting profile](../../src/national/usage.ts) carries forward the [pilot’s winter heating example](../../design/prototype.md#suggested-days). It is editable and has no claim to be typical of any region.

The same winter edit changed the winter pick for homes with both systems in **25 of 29 groups** with annual alternatives. Each group shares a distributor, solar assumptions, and a set of reviewed offers. The annual pick was more stable for battery owners. Each column below starts from the original example and changes only one input.

| Household | Annual pick changed with winter midday use down to 4 kWh | Annual pick changed with summer midday use up to 18.8 kWh |
| --- | ---: | ---: |
| Solar and battery | 0 of 29 | 0 of 29 |
| Battery only | 0 of 29 | 0 of 29 |
| Solar only | 5 of 29 | 3 of 29 |
| Neither | 20 of 29 | 2 of 29 |

The groups carry equal weight here regardless of how many postcodes share the same offers. These counts cannot predict how often an Australian household would change plans. The reviewed offers remain a small [subset of the inventory](prices.md#what-remains-uncertain).

## How to repeat the review

On `ddfcfe1`, used the [private inputs and verifier](prices.md#reproduction) at 23:04 UTC on 31 December 2026. Rechecked all 11,936 saved first visits against the independent ledger. For fresh Node comparisons, group [the price selection](selection.mjs) within each distributor by clock, solar city, monthly yields, and ordered reviewed revisions. Use the first postcode in each group. Keep unpriced listings outside the ranking. The three manual supplies stay separate.

For each of 40 groups and [four homes](classify.ts), pass [initial settings](../../site/comparison.ts) to `queryFor`, then repeat separately with `usage.winterMiddayKWh = 4` and `usage.summerMiddayKWh = 18.8`. Check the defaults against the three saved picks for every group member. These 480 comparisons include groups without a year. In the independent hourly calculation, use 1 kW in place of 4.7 kW for the winter change and 4.7 kW in place of 1 kW for the separate summer change. All 400 supported yearly amounts per run agreed within $0.0000001. The independent calculation confirmed each annual and seasonal pick where a year was available.

The [portable journeys](../../test/helpers/australian-journeys.ts) check the expected clock, solar city, and January and June yields through Node and Chromium. Changing only Canberra’s fictional profile to Sydney’s passed the previous four Evoenergy visits. Both solar cases now reject it even though the clocks agree. Fictional fixtures deliberately include missing profiles and different supply coverage. They cannot verify a real edition. Recheck [household acceptance](../../review/release-readiness.md#household-acceptance) after changes and distribution exclusions.
