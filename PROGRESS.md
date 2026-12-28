# Enket checkpoint · 28 December 2026

**P9 step 5 is active.** The [EnergyAustralia pair](audit/sapn/study.md#energyaustralia-standing-pair) shares a noon–3 pm Adelaide timer in June 2027. The daily guarantee covers the example. The billing-period average can help on higher-use days. PowerResponse events are voluntary. Check smart-meter eligibility, opt-in, charging rights, any separate program and simultaneous use on ENE1147745SRE3@EME. No rebate or bill balance is assumed.

## Next steps

**Which Red Energy reference fits the home’s circuit, and does the meter follow daylight saving?** Continue [step 5](ROADMAP.md#p9-delivery-order) with [RED1116698SRE3, RED1116701SRE3, RED1116700SRE3 and RED1116699SRE3](audit/p9-classification.md#same-noon-calculation--32-remaining-of-38).

1. Check the exact SAPN listings and details in `.enket/p8a3/` for class, revision, dates, access, clock, primary-load and reasonable-use wording. Verify the general, single-rate and timed circuit variants. Reconcile discrepancies against current primary sources.
2. Check [private admission](src/ingest/daily.ts) and [exact profiles](src/home/daily.ts) before selecting any revision. Keep the [Lumo review](audit/p9-classification.md#lumo-incentive-review) independent. Use [reduced inputs](test/fixtures/offers/daily.ts), [independent expectations](test/integration/home/daily.test.ts) and the [expanded selection](test/fixtures/archived.ts). Measure [upkeep](audit/p9-classification.md#measuring-upkeep) separately from review.
3. Run [checks and replays](TESTING.md#running-the-checks). Discovery needs `audit/raw/discovery/`, the SA study needs `.enket/p8a3/` and the historical join needs both.

## Current implementation

[Result version 22](src/home/README.md#compatibility) uses `home-22` and `adelaide-22`. The [portable pilot](test/fixtures/archived.ts) has **19 recurring revisions**, two without recognised windows, plus the dated and unsupported rows below. Exclude the separate AGL Battery Rewards quote from archive counts.

| Population | Explained outcomes |
| --- | --- |
| [Discovery, frozen](audit/sapn/coverage.md) | 13 windows among 71 Adelaide matches. Four recurring and nine dated. |
| [SA study, frozen](audit/sapn/study.md#what-could-a-home-compare) | 90 windows among 624 in date from 681 captures. 17 recurring window examples, ten with both seasonal nets and four with annual estimates. |
| [Expanded SA replay](audit/sapn/study.md#additional-dated-coverage) | **51 of 90** explained. 49 examples (17 recurring and 32 dated) plus two unsupported subscriptions. 39 remain audit-only. No confirmed permissions or priced bills. |

Of the dated examples, 28 have indicative Saturday charging splits including 13 reviewed two-day examples, one has a held daily split, two have physical timer comparisons only and one compares sale dates. The [nine exact discovery matches](audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study) are already included.

## Open questions

[Diamond’s rate sheet](audit/sapn/study.md#diamond-standing-pair) still conflicts with the verified noon start. Check the separate price and hours. The [ENGIE review](audit/sapn/study.md#engie-sre2-hours-review) found no reconciliation of the four-hour AEST listings with regulated local hours. Confirm the applicable tariff, cap treatment, battery access and overnight rollover. The eight-record audit still tests a hypothetical daily split. Neither selected revision inherits it. Recheck the determination after 30 June 2027.

[Amber](src/home/README.md#amber-fixed-standing) still needs smart-meter eligibility and billing frequency confirmed. Future X sign-off, SolarMax clock and tier order, OVO fair use and ZEROHERO resets remain open. See [P9 exit criteria](ROADMAP.md#evidence-and-exit-criteria) before declaring the phase complete.

## Step 5 verification

On the EnergyAustralia addition after `724de5e`, the live list and both details matched the private capture byte for byte. [Version 22](src/home/README.md#energyaustralia-standing-solar-sharer) distinguishes the retailer’s bill average from a daily quantity. A changed incentive holds both the split and the average. Both new rows give conditional Saturday grid inputs of 9.3964 kWh with both systems, 3.9 kWh with a battery alone and zero without a battery. All 51 prior portable inputs matched. The four complete first visits matched after excluding the new rows and normalising the result version, rules and catalogue ID.

Node 26.15.1 passed `check` with 818 tests and the Free 4 probe. Coverage passed at 98.79% lines and 97.31% branches. All 818 tests passed with seed 47 in Adelaide, New York and UTC. Node and Chromium matched 126 household comparisons, rejected four invalid catalogues and passed the remaining worker checks. Chromium ran outside the command sandbox with browser sandboxing enabled. Both archives were available. Discovery, national counts, matrix, frozen study, historical join and expanded replay passed. Discovery, study and historical JSON matched `724de5e` byte for byte. No prototype changes, page or separate prototype correction rerun, manual visual review, hosted CI or deployment.

> Continue Enket P9 step 5. Follow AGENTS.md and check the four Red Energy standing revisions, including primary load, meter clock and circuit terms, before adding them.
