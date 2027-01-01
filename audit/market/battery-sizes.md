# Battery sizes and spare solar for evening exports

**Market context · 1 January 2027.** Large batteries can leave substantial room for evening exports after a household covers its own use. How much of that room fills with solar varies by season.

The Clean Energy Regulator’s [monthly data](https://cer.gov.au/document/qcmr-q3-2026-figure-3-2) puts average usable capacity at 24.8 kWh in July, 25.5 kWh in August, and 26 kWh in September 2026. Across May–September, 28% of approved installations exceeded 28 kWh. Enket’s 32 kWh example illustrates the larger end of a common range.

The [September quarter report, figures 3.2–3.6](https://cer.gov.au/markets/reports-and-data/quarterly-carbon-market-reports/quarterly-carbon-market-report-september-quarter-2026/consumer-energy-resources) covers the Cheaper Home Batteries Program, including some commercial sites. Solar systems installed alongside batteries averaged 10.6 kW in the quarter. These figures describe new installations. They cannot tell us how much energy a particular household has available to sell.

## One Adelaide household

Start with **5000 on SA Power Networks**, solar and battery both **Yes**, and both sizes blank. Keep 10 kW solar, Balanced, the 10% minimum charge, and the same [household needs](../../src/national/calculation.md#recurring-purchases-and-sales) on every plan. Change only usable battery capacity. These are annual estimates at the [31 December 2026 sample rates](prices.md#new-price-evidence).

On Origin Battery Earner, Balanced sells up to half the spare stored solar after allowing for evening use, overnight use, and the minimum charge. The table shows average daily sales from the battery, excluding direct solar exports.

| Usable battery | Summer sales | Winter sales | Lower annual estimate |
| --- | ---: | ---: | --- |
| 32 kWh example | 10.81 kWh | 0.78 kWh | Origin by $137.06 |
| 24 kWh | 7.39 kWh | 0.78 kWh | Origin by $45.04, [financially close](../../DECISIONS.md#approximate-yearly-costs) |
| 16 kWh | 3.97 kWh | 0.55 kWh | GloBird by $53.33 |
| 14 kWh | 3.12 kWh | 0.40 kWh | GloBird by $80.33 |

Moving from 24 to 32 kWh lets this home sell another 3.42 kWh each summer day on average. In winter the extra space goes unused because too little solar remains after household use. Origin’s evening credit wins in summer at all four sizes. GloBird FOUR4FREE’s free midday charging wins in winter. The annual gap compares the two lowest of three estimates. Check [metering, payment conditions, and permission to charge and export](../national/private.md#adelaide) before acting.

There is no general size cutoff. At **2311 on Essential Energy Standard**, Origin still leads at 16 kWh and 14 kWh. At [10 kWh, Alinta leads](prices.md#choices-to-try). These examples compare plans for an installed battery. They say nothing about whether buying more storage pays for itself.

## Evidence check

On `5cf5f62`, replayed the [private price selection](prices.md#reproduction) as of 23:04 UTC on 31 December 2026 for the 2027 comparison year. Used [initial settings](../../site/comparison.ts) and varied only `usableKWh` through blank, 32, 24, 16, 14, 13.5, and 10. The [minimum charge](../../site/ui/system.ts) scales with capacity. Checked three annual estimates in 5000 and four in 2311 against the [independent hourly ledger](prices.md#independent-checks) with 90% of usable capacity available above the minimum. Annual costs and both seasonal daily costs agreed within $0.0000001. Unpriced offers stayed outside the ranking. No live rate check or eligibility decision.
