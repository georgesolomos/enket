# Enket checkpoint · 28 December 2026

**P9 step 5 is active.** The [Diamond standing pair](audit/sapn/study.md#diamond-standing-pair) shares a noon–3 pm Adelaide timer for June 2027. Confirm the conflicting 11 am rate sheet, interval meter, network tariff, opt-in and charging rights. Only DIA1122062SRE2@EME adds a separate controlled load. Its price and simultaneous use need checking. Both Daylight market offers remain audit-only.

## Next steps

**Does EnergyAustralia’s incentive change which household loads qualify at noon?** Continue [step 5](ROADMAP.md#p9-delivery-order) with [ENE1147744SRE3 and ENE1147745SRE3](audit/p9-classification.md#same-noon-calculation--32-remaining-of-38).

1. Check the exact SAPN listings and details in `.enket/p8a3/` for class, revision, dates, access, clock, incentive wording and zero or three timed circuit blocks. Reconcile discrepancies against current primary sources.
2. Keep the incentive intact. Check [private admission](src/ingest/daily.ts) and [exact profiles](src/home/daily.ts) before selecting either offer. Use [reduced inputs](test/fixtures/offers/daily.ts), [independent expectations](test/integration/home/daily.test.ts) and the [expanded selection](test/fixtures/archived.ts). Measure [upkeep](audit/p9-classification.md#measuring-upkeep) separately from review.
3. Run [checks and replays](TESTING.md#running-the-checks). Discovery needs `audit/raw/discovery/`, the SA study needs `.enket/p8a3/` and the historical join needs both.

## Current implementation

[Result version 21](src/home/README.md#compatibility) uses `home-21` and `adelaide-21`. The [portable pilot](test/fixtures/archived.ts) has **19 recurring revisions**, two without recognised windows, plus the dated and unsupported rows below. Exclude the separate AGL Battery Rewards quote from archive counts.

| Population | Explained outcomes |
| --- | --- |
| [Discovery, frozen](audit/sapn/coverage.md) | 13 windows among 71 Adelaide matches. Four recurring and nine dated. |
| [SA study, frozen](audit/sapn/study.md#what-could-a-home-compare) | 90 windows among 624 in date from 681 captures. 17 recurring window examples, ten with both seasonal nets and four with annual estimates. |
| [Expanded SA replay](audit/sapn/study.md#additional-dated-coverage) | **49 of 90** explained. 47 examples (17 recurring and 30 dated) plus two unsupported subscriptions. 41 remain audit-only. No confirmed permissions or priced bills. |

Of the dated examples, 26 have indicative Saturday charging splits including 11 reviewed two-day examples, one has a held daily split, two have physical timer comparisons only and one compares sale dates. The [nine exact discovery matches](audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study) are already included.

## Open questions

The [ENGIE review](audit/sapn/study.md#engie-sre2-hours-review) found no reconciliation of the four-hour AEST listings with regulated local hours. Confirm the applicable tariff, cap treatment, battery access and overnight rollover. The eight-record audit still tests a hypothetical daily split. Neither selected revision inherits it. Recheck the determination after 30 June 2027.

[Amber](src/home/README.md#amber-fixed-standing) still needs smart-meter eligibility and billing frequency confirmed. Future X sign-off, SolarMax clock and tier order, OVO fair use and ZEROHERO resets remain open. See [P9 exit criteria](ROADMAP.md#evidence-and-exit-criteria) before declaring the phase complete.

## Step 5 verification

On the Diamond addition after `efb449c`, the live Diamond product list and two details matched the private capture byte for byte. The [review](audit/sapn/study.md#diamond-standing-pair) explains the timer decision and separate circuit. A stale review holds charging even with the listed 24 kWh. Both new rows give conditional Saturday grid inputs of 9.3964 kWh with both systems, 3.9 kWh with a battery alone and zero without a battery. All 49 prior portable inputs and all four complete first visits matched the baseline apart from the two additions and catalogue ID.

Node 26.15.1 passed `check` with 802 tests and the Free 4 probe. Coverage passed at 98.79% lines and 97.31% branches. All 802 tests passed with seed 47 in Adelaide, New York and UTC. Node and Chromium matched 126 household comparisons, rejected four invalid catalogues and passed the remaining worker checks. Chromium ran outside the command sandbox with browser sandboxing enabled. Both archives were available. Discovery, national counts, matrix, frozen study, historical join and expanded replay passed. Discovery, study and historical JSON matched `efb449c` byte for byte. No prototype changes, page or separate prototype correction rerun, manual visual review, hosted CI or deployment.

> Continue Enket P9 step 5. Follow AGENTS.md and check EnergyAustralia standing offers ENE1147744SRE3 and ENE1147745SRE3, including their incentives, before adding them.
