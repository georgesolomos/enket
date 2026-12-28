# Enket checkpoint · 28 December 2026

**P9 step 5 is active.** [Red Energy’s four standing references](audit/sapn/study.md#red-energy-standing-references) share a noon–3 pm Adelaide timer. Red explicitly includes battery charging in the daily 24 kWh of primary load. Controlled load stays chargeable. Confirm interval metering, tariff, opt-in, concurrent demand, site restrictions and any lost market benefits.

## Next steps

**Should a Sumo household use a fixed AEST timer or Adelaide noon?** Continue [step 5](ROADMAP.md#p9-delivery-order) with [SUM1125533SRE3 and SUM1125536SRE4](audit/p9-classification.md#same-noon-calculation--32-remaining-of-38).

1. Check the SAPN listings and details in `.enket/p8a3/` for exact revisions, class, dates, smart-meter access, clock, daily tier and any timed circuit. Compare current primary sources with the [CovaU clock review](audit/sapn/study.md#covau-standing-clock). Verify any benefit outside the protected hours separately.
2. Check [private admission](src/ingest/daily.ts) and [exact profiles](src/home/daily.ts) before selecting either revision. Use [reduced inputs](test/fixtures/offers/daily.ts), [independent expectations](test/integration/home/daily.test.ts) and the [expanded selection](test/fixtures/archived.ts). Measure [upkeep](audit/p9-classification.md#measuring-upkeep) separately from review.
3. Run [checks and replays](TESTING.md#running-the-checks). Discovery needs `audit/raw/discovery/`, the SA study needs `.enket/p8a3/` and the historical join needs both.

## Current implementation

[Result version 23](src/home/README.md#compatibility) uses `home-23` and `adelaide-23`. The [portable pilot](test/fixtures/archived.ts) has **19 recurring revisions**, two without recognised windows, plus the dated and unsupported rows below. Exclude the separate AGL Battery Rewards quote from archive counts.

| Population | Explained outcomes |
| --- | --- |
| [Discovery, frozen](audit/sapn/coverage.md) | 13 windows among 71 Adelaide matches. Four recurring and nine dated. |
| [SA study, frozen](audit/sapn/study.md#what-could-a-home-compare) | 90 windows among 624 in date from 681 captures. 17 recurring window examples, ten with both seasonal nets and four with annual estimates. |
| [Expanded SA replay](audit/sapn/study.md#additional-dated-coverage) | **55 of 90** explained. 53 examples (17 recurring and 36 dated) plus two unsupported subscriptions. 35 remain audit-only. Four with explicit retailer inclusion of battery charging. No confirmed household permissions or priced bills. |

Of the dated examples, 32 have indicative Saturday charging splits including 17 reviewed two-day examples, one has a held daily split, two have physical timer comparisons only and one compares sale dates. The [nine exact discovery matches](audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study) are already included.

## Open questions

[Diamond’s rate sheet](audit/sapn/study.md#diamond-standing-pair) still conflicts with the verified noon start. Check the separate price and hours. The [ENGIE review](audit/sapn/study.md#engie-sre2-hours-review) found no reconciliation of the four-hour AEST listings with regulated local hours. Confirm the applicable tariff, cap treatment, battery access and overnight rollover. The eight-record audit still tests a hypothetical daily split. Neither selected revision inherits it. Recheck the determination after 30 June 2027.

[Amber](src/home/README.md#amber-fixed-standing) still needs smart-meter eligibility and billing frequency confirmed. Future X sign-off, SolarMax clock and tier order, OVO fair use and ZEROHERO resets remain open. See [P9 exit criteria](ROADMAP.md#evidence-and-exit-criteria) before declaring the phase complete.

## Step 5 verification

On the Red Energy addition after `c8e6885`, the live listing page and all four details matched the private capture byte for byte. [Version 23](src/home/README.md#red-energy-standing-solar-sharer) distinguishes the retailer’s battery statement from the household’s permission. A charging veto preserves the statement. A changed incentive holds both the split and the statement. All four references give conditional Saturday grid inputs of 9.3964 kWh with both systems, 3.9 kWh with a battery alone and zero without a battery. All 53 prior portable inputs matched. The four complete first visits matched after excluding the new rows and normalising the result version, rules and catalogue ID.

Node 26.15.1 passed `check` with 843 tests and the Free 4 probe. Coverage passed at 98.80% lines and 97.32% branches. All 843 tests passed with seed 47 in Adelaide, New York and UTC. Node and Chromium matched 126 household comparisons, rejected four invalid catalogues and passed the remaining worker checks. Chromium ran outside the command sandbox with browser sandboxing enabled. Both archives were available. Discovery, national counts, matrix, frozen study, historical join and expanded replay passed. Discovery, study and historical JSON matched `c8e6885` byte for byte. No prototype changes, page or separate prototype correction rerun, manual visual review, hosted CI or deployment.

> Continue Enket P9 step 5. Follow AGENTS.md and verify the Sumo standing revisions SUM1125533SRE3 and SUM1125536SRE4, especially the fixed AEST clock, before adding them.
