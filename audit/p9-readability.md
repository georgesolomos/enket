# P9 readability review at `f48ef38`

Where can a maintainer see why a missing export rate prevents a savings estimate for a solar owner while a home without solar can still compare plans? Follow the [engineering quality plan](../ROADMAP.md#p9-engineering-quality) before adding more selection rules.

## Production survey

The [advisory command](../TESTING.md#readability-review) applies Oxlint 1.99.0 to production `src/`. At this revision there were **35 functions above 20** and **42 nested ternary findings**. These are counts of warnings. Boolean conditions, early exits and optional access all contribute to complexity. Review the decision before changing the code.

| Area | Functions above 20 | Nested ternaries | First question to trace |
| --- | ---: | ---: | --- |
| Household | 9 | 13 | Can the home still use a sale estimate when purchases are unknown? |
| Ingestion | 9 | 8 | Which exact revision passes the product and circuit checks? |
| Interpretation | 4 | 3 | Is the rate applicable to this time and quantity? |
| Billing and dispatch | 3 | 1 | When do tariffs change and how much can the battery deliver? |
| Comparison, components and opportunities | 6 | 10 | Which partial comparison survives a missing term? |
| Reports | 2 | 2 | Can a saved comparison be independently replayed? |
| Top-level source | 2 | 5 | Do household preferences or eligibility exclude a plan? |

- [Seasonal pricing](../src/home/season.ts) (47) mixes monthly import and export accumulation with discounts and holds. [Daily pricing](../src/home/day.ts) (38) mixes tariff windows, peak overlap and paid refill order. [Result summaries](../src/home/recurring.ts) (27) repeat decisions about which quantities can be shown. Trace zero, unknown and inapplicable values separately.
- [Catalogue projection](../src/ingest/catalogue.ts) (115) combines revision identity, retailer exceptions, review applicability and routing. [Daily terms](../src/ingest/daily.ts) (76) also inspect product and circuit restrictions. Review apparent duplication against the [independent checks](p9-review.md#what-to-consolidate-and-retire) before consolidating it.
- [Schedule compilation](../src/billing/schedule.ts) (40), [eligibility](../src/eligibility.ts) (39) and [report links](../src/report/files.ts) (45) deserve separate reviews. Keep validation order and precise rejection reasons observable.

No production TypeScript file contained a JSDoc block. Useful line comments and [worked examples](../src/home/README.md#shared-rules) already exist. Put the contract at the call site through JSDoc, especially where a `bigint` could represent either energy or money, or where an estimate depends on permission.

## Comparison baseline

Use identical portable inputs from each revision. Compare UTF-8 `JSON.stringify` output for each complete catalogue and result in order. Keep captures local. The [independent tests](../TESTING.md#choosing-the-test-boundary) establish expected prices and decisions separately.

1. Build each catalogue at the [fixture instant](../test/fixtures/home.ts) with [archivedInputs, studyDatedInputs and studySubscriptionInputs](../test/fixtures/archived.ts) in that order and the [separate quote](../test/fixtures/offers/agl-rewards.ts). Use listed credits first, then the [test correction](../test/fixtures/pilot.ts).
2. For each catalogue use postcode 5000 with both systems, solar only, battery only and neither. Start each case from a fresh `createRequest`. Leave optional settings absent unless specified.
3. Capture the first visit, then all 27 combinations of strategy, import filter and circuit with the exact OVO704473MRE26@EME revision pinned.
4. Capture the quote pinned with fixed AEST and both grid charging and stored sales declined. Finally use no pin, Maximise earnings, fixed AEST, late payment, no evening incentive, zero reward percentage and no assumed daily tier.

That gives two catalogues of 92 revisions plus the quote and 240 comparisons. Check [worker parity and relevant private replays](../TESTING.md#running-the-checks) separately.
