# Would my battery change the plan pick?

**Product research · 1 January 2027.** Check usable capacity before relying on an evening export plan. Two homes in the same national size band can favour different plans even when their solar, consumption, and willingness to sell are identical.

## One Adelaide household

Start with **5000 on SA Power Networks**, solar and battery both **Yes**, and both sizes blank. Keep 10 kW solar, Balanced, the 10% minimum charge, and the same [household needs](../../src/national/README.md#recurring-purchases-and-sales) on every plan. Change only usable battery capacity. These are annual estimates at the [31 December 2026 sample rates](prices.md#new-price-evidence).

| Usable battery | Origin Battery Earner | GloBird FOUR4FREE | Annual advantage |
| --- | ---: | ---: | --- |
| 32 kWh example | $272.81 | $409.87 | Origin by $137.06 |
| 24 kWh | $427.08 | $472.11 | Origin by $45.04, [financially close](../../DECISIONS.md#approximate-yearly-costs) |
| 16 kWh | $591.97 | $538.65 | GloBird by $53.33 |
| 14 kWh | $637.25 | $556.92 | GloBird by $80.33 |

These are the two lowest estimates of three. Each gap is rounded separately from the bills. Origin stays cheaper in summer and GloBird in winter. At 24 kWh the example sells 7.39 kWh of stored solar per summer day on Origin. At 16 kWh it sells 3.97 kWh after protecting the home’s needs. The summer advantage shrinks enough for GloBird’s winter savings from free midday charging to carry the year. Check [metering, payment conditions, and permission to charge and export](../national/private.md#adelaide) before acting.

There is no general size cutoff. At **2311 on Essential Energy Standard**, Origin still leads at 16 kWh and 14 kWh. At [10 kWh, Alinta leads](prices.md#choices-to-try). These examples compare plans for an installed battery. They say nothing about whether buying more storage pays for itself.

## Which sizes to try

The supplied 2025–26 Australian battery research prompted this check. The Clean Energy Regulator’s [September quarter report, figures 3.2–3.6](https://cer.gov.au/markets/reports-and-data/quarterly-carbon-market-reports/quarterly-carbon-market-report-september-quarter-2026/consumer-energy-resources) covers approved Cheaper Home Batteries Program installations, including some commercial sites.

- **Keep a large example and check smaller ones.** The share above 28 kWh was 75% in April 2026 and 28% across May–September. In the [monthly data](https://cer.gov.au/document/qcmr-q3-2026-figure-3-2), the share above 14 and up to 28 kWh ranged from 54.2% to 60.2% across those five months. Both 16 and 24 kWh fall inside that band. Exactly 14 kWh belongs to the lower band. These are useful comparisons alongside 32 kWh, with no reason to treat any one size as typical of visitors.
- **Allow for existing panels.** Around 59% of approved batteries installed in May–September accompanied new or upgraded solar within 90 days. The rest were retrofits. That percentage answers a different question from the share of new solar systems that came with batteries. A retrofit still has solar. Keep the two ownership answers independent and let the household enter its own panel size.
- **Use postcode for supply.** The [30 November postcode release](https://cer.gov.au/markets/reports-and-data/small-scale-installation-postcode-data) counted 620,004 battery installations since July 2025. Records can include replacements and upgrades, and claims can arrive up to 12 months later. Counts cannot identify unique active homes, visitor demand, or an individual system. [Announced incentive changes](https://cer.gov.au/news-and-media/news/2026/december/changes-announced-to-cheaper-home-batteries-program) could shift the mix again. They confer no retail plan benefit.

## What to watch for

Can someone tell which size the result assumes and how to correct it? The [entry field](../../site/ui/CapacityField.svelte) calls 32 kWh an example. The [home summary](../../site/ComparisonView.svelte) displays the resolved size. A [bookmark](../../site/home-link.ts) is identical whether someone left the field blank or entered 32. A returning household may therefore need a reminder to check usable kWh. That is a hypothesis for [informal feedback](../../DECISIONS.md#regional-evidence-and-rollout). No visitor behaviour was measured.

## Evidence check

On `5cf5f62`, replayed the [private price selection](prices.md#reproduction) as of 23:04 UTC on 31 December 2026 for the 2027 comparison year. Used [initial settings](../../site/comparison.ts) and varied only `usableKWh` through blank, 32, 24, 16, 14, 13.5, and 10. The [minimum charge](../../site/ui/system.ts) scales with capacity. Checked three annual estimates in 5000 and four in 2311 against the [independent hourly ledger](prices.md#independent-checks) with 90% of usable capacity available above the minimum. Annual costs and both seasonal daily costs agreed within $0.0000001. Unpriced offers stayed outside the ranking. No live rate check or eligibility decision.

For a portable check, use the [fictional 5000 example](../../site/README.md#compare-and-revise) on Balanced. At both 32 and 14 kWh, Export leads the full list for the year. Restrict each comparison to Base, Reward, and Discount. Reward leads at 32 kWh and Base at 14 kWh. Keep this separate from the Adelaide retailer results.
