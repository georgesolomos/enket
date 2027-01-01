# P9 · National coverage inventory

**A household may need to choose its network before it can compare charging windows.** Of 2,221 postcodes in the December 2026 listings, 158 appear under more than one network group. Show the candidate networks locally and let the household check its bill. A missing plan detail, a plan without a recognised window and a location with limited retailer choice need different explanations.

[State and network counts](national-counts.md) · [Counting rules](national.ts) · [Portable tests](../../test/integration/audit/national.test.ts)

## What the archive can answer

| Population | Window evidence | Limit |
| --- | --- | --- |
| 11,674 residential electricity listings | 10,693 lack a captured detail | Distributor and postcode mentions alone say nothing about charging hours or export prices. |
| 920 selected details | 127 timed zero import tiers, 79 timed exports, 18 with both, 188 with either | The [selection](selection.ts) took 800 apparent families and 120 additional variants after deferring 524 listings. |
| 981 captures including pilots | 131 timed zero tiers, 105 timed exports, 22 with both, 214 with either | Includes the 920 above. Of the 61 extra captures, 26 have windows. Victorian networks account for 23 of those 26. |

These are counts of records before date and household checks. The sample favours variety. Neither its feature frequencies nor the number of listings measure how many choices a home has today. A zero tier may be capped. A timed export can pay zero. Battery rights, usable energy, savings and bills cannot be inferred from either count.

The [original presence check](features.ts) saw 80 timed export schedules in the sample and 106 across all captures. The [comparison rules](../../src/interpret/rules.ts) withhold one SA schedule whose description flags a possible estimate or indexed price. All window counts use the comparison rules. **Source timed export** retains the original presence test. **Near zero** counts a positive timed price up to $0.000001/kWh in the source. It can coexist with other tiers. Never round it to free.

### Geography and counting

- Count each endpoint and full plan ID once. Verify the revision timestamp and compare distributor, included and excluded postcode sets between listing and detail. Reject ambiguous joins or missing sampled details. Ignore ordering and repeats. Apply explicit exclusions before counting distinct four-digit postcode mentions. A malformed exclusion list provides no usable postcodes.
- The feed supplies distributor labels and postcode lists. It supplies no explicit state field here. Group networks under their main jurisdiction using the [AER distributor guide](https://www.aer.gov.au/consumers/understanding-energy/who-your-distributor) and [Victorian list](https://www.aer.gov.au/victoria). Essential Energy appears once under NSW for reporting, although it also serves parts of QLD, ACT and VIC. No postcode prefix, ID suffix or plan name determines a household’s state.
- All 11,674 listings have a recognised distributor and usable postcode evidence. The 1,509 multi-label listings all use combinations of Essential Energy, Standard and Far West. Preserve [each combination](national-counts.md#essential-energy-label-combinations). Eight listings name only Essential Energy and Standard together and have no captured detail. Do not substitute one service area for another in an eligibility check.
- Count a record once in each applicable group, once per state group and once nationally. Recompute totals from records. Never sum postcode counts across networks. A distributor list and a postcode list do not establish every possible pairing. Missing or unfamiliar distributors remain in national counts with separate diagnostics. The historical replay checks for any change to the zero gaps in those fields.
- Of the 2,221 distinct postcodes listed, 2,218 occur on a captured record and 2,106 on one with a recognised window. The 112 with captured details but no recognised window all belong to the TasNetworks group. The three postcodes without any detail are in Ergon. There is no independent denominator of Australian addresses or postcodes here.

## Gaps before a national comparison

The [national tariff guide](https://www.energy.gov.au/solar/financial-benefits-solar/electricity-pricing-plans-and-tariffs) distinguishes competitive markets from areas with limited choice. The following sources guide further checks. They supply no rates or permissions to this replay.

| Area | What to check before showing a shortlist |
| --- | --- |
| ACT · Evoenergy | One recognised timed export in 116 captures. Check missing variants and cross-border distributor evidence. Keep ordinary import prices and flat credits useful even when no window appears. |
| NSW · Ausgrid, Endeavour, Essential Energy | Resolve shared postcodes and the exact Essential service label. Preserve tariff and circuit restrictions when comparing midday allowances. The largest network detail gap is Essential with 1,674 uncaptured listings. |
| QLD · Energex and Ergon | Keep the two networks separate. Check the three Ergon postcode gaps and local retailer availability. [Queensland guidance](https://www.qld.gov.au/housing/buying-owning-home/energy-water-home/electricity/choosing-electricity-retailer) describes regional market offers and notified prices. Four zero-tier records in 21 Ergon captures do not establish four switch options. |
| SA · SA Power Networks | Keep the [13/71 discovery replay](../sapn/coverage.md) separate from the [90/624 in-date study](../sapn/study.md). The latter has its own 681 details, nineteen household examples and no supplementary quote. Check [remote supply schemes](https://www.energymining.sa.gov.au/consumers/energy-grid-and-supply/remote-area-energy-supply/about-raes) separately. |
| TAS · TasNetworks | No recognised window in 59 captures. Check the remaining 16 listings and compare ordinary tariffs. [Bass Strait Islands supply](https://www.economicregulator.tas.gov.au/Documents/26%204790%20Comparison%20of%20Electricity%20and%20Gas%20Prices%20Available%20to%20Small%20Customers%20in%20Australia%202026%20Report.pdf#page=22) needs separate evidence. |
| VIC · AusNet, CitiPower, Jemena, Powercor, United Energy | 102 of 298 captures have windows. Victoria accounts for 26 of the 27 near-zero records. Verify VEC end times, precision and benefit conditions before reusing an EME example. |
| WA · source missing | Check [Western Power and Horizon Power service areas](https://www.wa.gov.au/organisation/energy-policy-wa/electricity-industry) and [regulated household tariffs](https://www.wa.gov.au/organisation/energy-policy-wa/household-electricity-pricing). Typical small households on the South West Interconnected System use Synergy. Outside it, retail choice may exist in principle with only Horizon operating locally. Compare tariff and battery options even where switching is unavailable. |
| NT · source missing | Check [Power and Water’s retailer guidance](https://www.powerwater.com.au/customers/power/choosing-a-power-retailer) and [pricing orders](https://www.powerwater.com.au/customers/pricing-and-tariffs). Distinguish major centres from remote communities and towns served directly by Power and Water. Verify residential offers, export arrangements and prepayment terms locally. |

WA and NT have no source in this archive. Neither receives a zero-offer claim. Remote, embedded and other private networks need independent evidence wherever they occur. Keep unsupported areas visible. Before publishing, check source rights, dates, coverage and actual distributor boundaries. The household should never need to send a postcode or meter identifier to obtain these counts.

## Next comparison decision

The [shape check](population.ts) finds **seven** daily 24 kWh noon records and **two** weekend 15 kWh records across the 981 captures. All nine are in the [historical SA replay](../sapn/coverage.md). The separate [winter charging study](../sapn/charging.md#winter-charging-after-heating) examines 38 and two respectively in its own population. Keep the denominators separate.

The JSON field `midday` also counts **93** captures with at least one timed zero tier listing volume 24 and period P1D. **36** lack an explicit unit on such a tier and **16** show multiple zero tiers. Those groups overlap. Other networks include 11:00–13:59, repeated seasonal entries and VEC records ending at 14:00. A common volume cannot supply a unit, clock, reset, end-minute convention or a second allowance. Check the active season and competing windows before extending the Adelaide calculation.

The `repeated` check finds that all 16 have one all-week window per tier with volume 24 and P1D. Fourteen repeat the same source hours across seasons, thirteen on Ausgrid and one on Endeavour. The other two, on AusNet Services and Powercor, shift from a 10:00 start to 11:00 in May–September, end at 14:00 and omit the unit. None has the [SA seasonal pair](../sapn/charging.md#seasonal-aest-charging). Repeated source hours can still shift on a local clock when the contract uses fixed AEST.

In the original inventory only the SA replays measured independent hardware bounds, conditional amounts, exact household examples, permissions and priced bills. Keep the [subsequent regional examples](#subsequent-regional-checks) separate from those measures. The [AGL Battery Rewards quote](../../src/home/recurring.md#agl-battery-rewards) contributes to none of the archive counts.

## Offline replay

Run the portable tests anywhere with the locked dependencies. The other commands require the original ignored `audit/raw/discovery/` lists and details including pilots. The first diff also checks the separate electricity pagination used to reconcile duplicate IDs. The second checks every saved table. JSON includes the two populations’ separate window counts and geography diagnostics. No live requests or household inputs.

```sh
mise exec -- node --test test/integration/audit/national.test.ts test/integration/audit/seasonal.test.ts
mise exec -- node audit/discovery/report.mjs | diff - audit/discovery/summary.json
mise exec -- node audit/discovery/national.mjs | diff - audit/discovery/national-counts.md
mise exec -- node audit/discovery/national.mjs --json
```

## Subsequent regional checks

The [P9 regional review](regional.md) tested five exact revisions across Ausgrid, AusNet and Energex after this inventory. The historical counts above remain unchanged. [Local resolution](../../src/home/regions.ts) checks seven sample postcode mappings. At 2250 the archive names Ausgrid and Endeavour. Only Ausgrid has a reviewed sample file. At 4870 and 7000 a network is known but the regional samples contain no plans. At 0800 and 6000 the inventory lacks a source. None of those gaps establishes that a household cannot switch.
