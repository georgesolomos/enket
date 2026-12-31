# Private website comparisons · 31 December 2026

## Adelaide

Use [the private server](../../site/README.md#real-plans-on-this-mac) and enter 5000 with both systems. Leave the sizes blank. The 10 kW solar and 32 kWh usable battery example has the same demand, reserve, and connection limits on both plans. Star both, open the shortlist, and compare them. Return to the list, open **Adjust preferences**, and set **Spare stored solar to sell** to zero. Direct exports continue.

| At listed rates | Summer total | Winter total | Year | Year without battery sales |
| --- | ---: | ---: | ---: | ---: |
| Origin Battery Earner | −$370.71 | $643.53 | $272.81 | $795.97 |
| GloBird FOUR4FREE | $72.69 | $337.18 | $409.87 | $621.54 |

Balanced sells spare stored solar after household use and reserve. Origin's 17:00–21:00 evening credit makes summer exports worth more. GloBird's 11:00–15:00 allowance lets the home refill more cheaply in winter. The $137 yearly advantage reverses to about $174 behind without battery sales. At zero grid export GloBird leads by about $319. These are separately rounded, conditional illustrations. A negative cost means a modelled net credit. No assumption that the household can switch twice.

Checked both residential market listings and exact general-use SA Power Networks details via [AER](https://www.aer.gov.au/energy-product-reference-data) at 11:40 UTC. Both response hashes match the earlier experiment. Keep the exact IDs, updates, dates, full fields, and review inputs in the ignored store. Check [Origin eligibility](https://www.originenergy.com.au/terms-and-conditions/origin-battery-earner-terms-and-conditions/), net metering, government credits, and the 50 kW inverter or export limit. The selected listing specifies solar conditions. Conservatively withhold this comparison without solar pending confirmation. Check [GloBird's smart meter and standard circuit conditions](https://www.globirdenergy.com.au/four4free-plan-terms-and-conditions/) and the applicable hours in the welcome pack. Use the exact offer's 30 kWh daily allowance, then the listed excess rate. Assume on-time direct debit, GST added on purchases and supply, and quoted credits as listed. Confirm charge and export permissions, the network tariff, and applicable fees. No VPP income included.

The GloBird descriptions specify a daily export tier despite the annual period field. Apply one 30 kWh tier to combined eligible exports at 16:00–23:00, then the lower price. The original separate tracks could double-count the premium. The [small-tier regression](../../src/national/dispatch.test.ts) crosses it with both sources. The default example peaks at 17.69 kWh. Check this reading before switching.

## Reproduction

On this Mac, run `mise exec -- node .enket/beta/build.mjs` and compare the candidate with the separately retained selection. The private check compares listing fields, detail hashes, class, supply, clocks, dates, and independently entered prices. It reprices 365 days of physical flows, including the following night's purchases with each evening. It checks annual dollars and seasonal daily averages to the cent. This tests billing independently of worker prices, while relying on worker dispatch. Keep the [independent energy examples](annual.md) separate. Run `mise exec -- npm run build` then `mise exec -- node .enket/beta/site.mjs 5000` with local Chromium. The private scripts, response log, raw captures, and selection stay in ignored `.enket/beta/`. Never renew a date or overwrite a pin just to obtain a match.
