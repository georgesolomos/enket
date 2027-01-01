# Private website comparisons · 31 December 2026

## Adelaide

Open [Enket](../../README.md#start-enket) and enter 5000 with both systems. Leave the sizes blank. The 10 kW solar and 32 kWh usable battery example has the same demand, reserve, and connection limits on both plans. Star both, open the shortlist, and compare them. Return to the list, open **Adjust preferences**, and set **Spare stored solar to sell** to zero. Direct exports continue.

| At listed rates | Summer total | Winter total | Year | Year without battery sales |
| --- | ---: | ---: | ---: | ---: |
| Origin Battery Earner | −$370.71 | $643.53 | $272.81 | $795.97 |
| GloBird FOUR4FREE | $72.69 | $337.18 | $409.87 | $621.54 |

Balanced sells spare stored solar after household use and reserve. Origin's 17:00–21:00 evening credit makes summer exports worth more. GloBird's 11:00–15:00 allowance lets the home refill more cheaply in winter. The $137 yearly advantage reverses to about $174 behind without battery sales. At zero grid export GloBird leads by about $319. These are separately rounded, conditional illustrations. A negative cost means a modelled net credit. No assumption that the household can switch twice.

Checked both residential market listings and exact general-use SA Power Networks details via [AER](https://www.aer.gov.au/energy-product-reference-data) at 11:40 UTC. Both response hashes match the earlier experiment. Keep the exact IDs, updates, dates, full fields, and review inputs in the ignored store. Check [Origin eligibility](https://www.originenergy.com.au/terms-and-conditions/origin-battery-earner-terms-and-conditions/), net metering, government credits, and the 50 kW inverter or export limit. The selected listing specifies solar conditions. Conservatively withhold this comparison without solar pending confirmation. Check [GloBird's smart meter and standard circuit conditions](https://www.globirdenergy.com.au/four4free-plan-terms-and-conditions/) and the applicable hours in the welcome pack. Use the exact offer's 30 kWh daily allowance, then the listed excess rate. Assume on-time direct debit, GST added on purchases and supply, and quoted credits as listed. Confirm charge and export permissions, the network tariff, and applicable fees. No VPP income included.

The GloBird descriptions specify a daily export tier despite the annual period field. Apply one 30 kWh tier to combined eligible exports at 16:00–23:00, then the lower price. The original separate tracks could double-count the premium. The [small-tier regression](../../src/national/dispatch.test.ts) crosses it with both sources. The default example peaks at 17.69 kWh. Check this reading before switching.

## Reproduction

On this Mac, run `mise exec -- node .enket/beta/build.mjs` and compare the candidate with the separately retained selection. The private check compares listing fields, detail hashes, class, supply, clocks, dates, and independently entered prices. It reprices 365 days of physical flows, including the following night's purchases with each evening. It checks annual dollars and seasonal daily averages to the cent. This tests billing independently of worker prices, while relying on worker dispatch. Keep the [independent energy examples](annual.md) separate. Run `mise exec -- npm run build` then `mise exec -- node .enket/beta/site.mjs 5000` with local Chromium. The private scripts, response log, raw captures, and selection stay in ignored `.enket/beta/`. Never renew a date or overwrite a pin just to obtain a match.

## Network selection

The 11:53 UTC private selection uses **25 postcodes, 34 postcode and network combinations, and 44 distinct revisions**. The 93 rows include repeated supply scopes. Of the 44 revisions, 32 have recurring schedules, seven support only a two-hour check, and five illustrate limited-supply routines. For the default solar and battery home, 29 distinct revisions have yearly estimates. Never add these counts to the [frozen twelve](validation.md) or [historical join](../regional/tariffs.md). The selection favours repeatable general-use offers, matched fact sheets, and boundaries. It cannot estimate market share or address eligibility.

| Supply | Try | What can change the answer |
| --- | --- | --- |
| SA Power Networks | 5000, 5067 | The original pair above remains comparable. A third retailer gives homes without solar an alternative. |
| Ausgrid and Endeavour | 2113, plus 2000 and 2150 respectively | Confirm the network. With both systems, the leading annual estimate at 2113 changes from $27.33 to $61.08. The seasonal offer has different calendars on each network. |
| Energex | 4000, 4067 | Check the 16:00 opening. The leading modelled annual credit becomes a cost without stored sales. |
| Evoenergy | 2600, 2612 | Compare an evening sale with paid midday charging. Check the applicable meter and network tariff. |
| Essential Energy, Standard, and Far West | 2648, 2830 | Check the precise area. At 2648 the lead reverses without stored sales. The extra Standard offer includes 2830 and omits 2648. Elsewhere without solar only one annual price remains on these routes. |
| TasNetworks | 7000, 7250 | One market year. Compare the regulated weekday alternative only as seasonal illustrations. Check fixed AEST hours. |
| Ergon | 4810, 4870 | Compare 12D and 12E with a smart meter. June 2027 cutoffs prevent a year. Export credits run out during the example, holding solar net costs. Without exports the winter daily estimates are about $2.07 and $1.82 respectively for both systems. |
| AusNet Services, Citipower, Jemena, Powercor, and United Energy | 3062, 3075, 3008, 3011, 3104, 3220, and 3130 | Compare two tariffs from one retailer. Keep the second retailer visible with unverified units. Confirm the neighbour at 3062, 3008, 3011, or 3104. |
| Western Power, Horizon Power, and Power and Water | 6000, 6725, and 0800 respectively | Compare the usual day with moving 6 kWh to midday. Refuse the shift and flat leads in Perth and Darwin. Confirm Broome town supply. A2 gives no benefit for shifting. |

Use the [solar city examples](../../src/national/sunlight.ts) as proxies outside the capitals, particularly Sydney for inland NSW, Brisbane for northern Queensland, Hobart for Launceston, and Melbourne for Geelong. Adjust generation and export limits before relying on a small difference. The WA and NT residual routines use fixed demand instead.

### What was checked

- Repeated all 76 [AER](https://www.aer.gov.au/energy-product-reference-data) listings at 11:56–11:57 UTC in a new ignored store. Reproduced the [31 December changes](20261231-sources.md), 10,835 in-date listings, 2,221 postcode candidate sets, and all 23 targeted historical detail hashes. The earlier raw brand whitespace differences persist. No new unit evidence for the four reserved holds. The Energex demand and clock conflict remains. [Flow Power](https://flowpower.com.au/residential/pricing/sa-energy-fact-sheets/) still lists a closure and the exact adjusted MRE2 purchases remain unresolved. No new access to those offers. Repeat the GloBird change check **at or after 1 January 2027 00:00 UTC**.
- Matched all selected feed details to raw listing fields and checked each route against the complete candidate set. The [review helper](../../src/ingest/timed.ts) requires complete months, a constant daily charge across seasons, and an explicit positive per-kWh price for every hour. It handles daily, weekday, and weekend periods, including the November–March wrap. The reviewer supplies the clock, eligibility, credits, and other terms separately. Effective rates include EnergyAustralia's first-year guaranteed supply and usage discount and CovaU's guaranteed usage-only discount. No referral credit, event income, optional green surcharge, government feed-in scheme, or paper billing. Check these assumptions in Plan info. An explicit zero retailer credit differs from an absent rate.
- [Victorian fact sheets](https://www.globirdenergy.com.au/offers-rates/all-tariffs/all-tariffs-resident/) matched ten 20 December residential market IDs, networks, and GST-inclusive rates to displayed precision. Retained sixteen sheets across climate zones. The [timed offer](https://www.globirdenergy.com.au/shared-assets/Energy_Fact_Sheets/Victorian_Energy_Fact_Sheet_GLO820224MR_Electricity_CZ_6.pdf) and exact incentive explicitly confirm free purchases for the first 30 kWh daily. Applied that benefit over the tiny positive import field only on those verified revisions. Preserved the positive 0.000001 AUD/kWh outside export field despite display rounding. The [flat purchase alternative](https://www.globirdenergy.com.au/shared-assets/Energy_Fact_Sheets/Victorian_Energy_Fact_Sheet_GLO820131MR_Electricity_CZ_6.pdf) has time-varying export prices. Check battery export eligibility on both. A plan name alone cannot resolve the other retailer's missing units or inconsistent battery terms link.
- The [Aurora schedule](https://auroraenergy.com.au/sites/default/files/2026-06/residential_tariffs_brochure_JUN26.pdf) confirms Tariff 93 weekday hours and prices through 30 June. The single-rate listing calls its period 93 where the brochure identifies 32. Hold the amount. The older lights and power tariff requires an [existing connection](https://www.auroraenergy.com.au/residential/products/residential-all-prices). Keep it for inspection only. [Ergon](https://www.ergon.com.au/retail/residential/tariffs-and-prices/residential-tariffs) confirms daytime, peak, and night rates and smart metering. Respect the earlier exclusive listing end.
- Reused the [manual reviews](20261231-sources.md#supplementary-supply) on their original dates. Rechecked the [Synergy brochure](https://www.synergy.net.au/-/media/Files/PDF-Library/Standard_Electricity_Prices_Charges_brochure.pdf), [Horizon A2 and MyPower closure](https://www.horizonpower.com.au/pricing), and [Jacana domestic rates](https://jacanaenergy.com.au/residential/pricing). Horizon remained browser-readable but refused direct capture. Keep the 164 kWh daily billing average limit, meter, class, election, and upgrade conditions. No remote, embedded, prepayment, four-band EV, or closed capacity comparison.

## Private acceptance

At `0cce5b4` with the added [replay](private.mjs), each count below is out of 34 postcode and network combinations. One route can serve multiple homes. The second column includes the third.

| First visit | At least two yearly estimates | At least two retailers with yearly estimates | One estimate | No estimate |
| --- | ---: | ---: | ---: | ---: |
| Solar and battery | 27 | 16 | 2 | 5 |
| Battery only | 22 | 11 | 7 | 5 |
| Solar only | 27 | 16 | 2 | 5 |
| Neither | 22 | 11 | 7 | 5 |

The eleven Victorian routes have two tariffs from one retailer. The five routes without a year are two Ergon locations and the three manual supplies. The latter offer residual-day comparisons. In Perth, flat at $5.85 beats timed at $6.90 until moving appliances drops timed to $4.12. In Darwin the same change moves timed from $5.13 to $4.68 against $5.06 flat. Broome stays at $5.85. A paid 6 kWh grid refill adds 0.585 kWh to purchases on flat supply. Declining a refill preserves the appliance comparison.

Run the [private checks](../../TESTING.md#private-website) with the original local inputs. The browser proof challenges a changed capture with the same name and ID in memory. Both the old reference and star report replacement after refresh and offline. No change reaches the running server. On the device clock, retrying a missing Adelaide pointer restored three plans. Head to head showed $443.41 less for Origin over summer and $306.35 less for GloBird over winter. Setting the stored solar share to zero reversed the year on both widths. The independent ledger also checked a 25 kW solar example crossing the shared threshold.

**Boundary.** These are development results. No human review duration, representative coverage, or device performance claim. The [proposed network targets](editions.md#proposed-minimum-for-owner-agreement) and [December inventory](../../review/release-readiness.md#december-inventory) belong to this earlier selection. Follow the [current release checks](../../review/release-readiness.md#household-acceptance) for beta. Keep offer-specific uncertainties and the [source deadlines](20261231-sources.md#independent-baseline-and-deadlines) visible. The private build cannot establish current availability after a source change.
