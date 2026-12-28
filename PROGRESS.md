# Enket checkpoint · 28 December 2026

**P9 step 5 is active.** The [CovaU standing pair](audit/sapn/study.md#covau-standing-clock) now shares a noon–3 pm Adelaide timer in June 2027. Only COV1165753SRE1@EME flags three separate timed blocks ending in 2026. Confirm the replacement rates, meter clock, opt-in, simultaneous load and charging rights. A missing review holds the split.

## Next steps

**Can a Diamond household put its battery on the same timer with and without controlled load?** Continue [step 5](ROADMAP.md#p9-delivery-order) with the [Diamond standing pair](audit/p9-classification.md#same-noon-calculation--32-remaining-of-38), DIA1122061SRE2 and DIA1122062SRE2. Both remain audit-only.

1. Check the exact SAPN listings and details in `.enket/p8a3/` for class, revision, dates including July expiry, ordered meter list, access, clock, daily wording and separate circuit. Reconcile discrepancies against current primary sources. Keep Diamond market offers separate.
2. If supported, check the [endpoint gate](src/home/catalogue.ts), add [reviewed daily profiles](src/home/daily.ts), [reduced fixtures](test/fixtures/offers/daily.ts), [independent expectations](test/integration/home/daily.test.ts) and [expanded selection](test/fixtures/archived.ts). Measure [upkeep](audit/p9-classification.md#measuring-upkeep) separately from review.
3. Run [checks and replays](TESTING.md#running-the-checks). Discovery needs `audit/raw/discovery/`, the SA study needs `.enket/p8a3/` and the historical join needs both.

## Current implementation

[Result version 21](src/home/README.md#compatibility) uses `home-21` and `adelaide-21`. The [portable pilot](test/fixtures/archived.ts) has **19 recurring revisions**, two without recognised windows, plus the dated and unsupported rows below. Exclude the separate AGL Battery Rewards quote from archive counts.

| Population | Explained outcomes |
| --- | --- |
| [Discovery, frozen](audit/sapn/coverage.md) | 13 windows among 71 Adelaide matches. Four recurring and nine dated. |
| [SA study, frozen](audit/sapn/study.md#what-could-a-home-compare) | 90 windows among 624 in date from 681 captures. 17 recurring window examples, ten with both seasonal nets and four with annual estimates. |
| [Expanded SA replay](audit/sapn/study.md#additional-dated-coverage) | **47 of 90** explained. 45 examples (17 recurring and 28 dated) plus two unsupported subscriptions. 43 remain audit-only. No confirmed permissions or priced bills. |

Of the dated examples, 24 have indicative Saturday charging splits including nine reviewed two-day examples, one has a held daily split, two have physical timer comparisons only and one compares sale dates. The [nine exact discovery matches](audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study) are already included.

## Open questions

The [ENGIE review](audit/sapn/study.md#engie-sre2-hours-review) found no reconciliation of the four-hour AEST listings with regulated local hours. Confirm the applicable tariff, cap treatment, battery access and overnight rollover. The eight-record audit still tests a hypothetical daily split. Neither selected revision inherits it. Recheck the determination after 30 June 2027.

[Amber](src/home/README.md#amber-fixed-standing) still needs smart-meter eligibility and billing frequency confirmed. Future X sign-off, SolarMax clock and tier order, OVO fair use and ZEROHERO resets remain open. See [P9 exit criteria](ROADMAP.md#evidence-and-exit-criteria) before declaring the phase complete.

## Step 5 verification

The [clock correction](audit/sapn/study.md#covau-standing-clock) in `140fa8c` supersedes the earlier AEST split. The frozen study still measures the listed hours. Adding the controlled revision preserved all 48 prior portable inputs and all four complete first visits apart from the added row and catalogue ID. The new row gives 9.3964 kWh with both systems, 3.9 kWh with a battery alone and zero with no battery. Its P1D feed-in entry is unsupported. The general offer has no listed credit.

On the controlled-load addition after `140fa8c`, Node 26.15.1 passed `check` with 786 tests and the Free 4 probe. Coverage passed at 98.79% lines and 97.31% branches. All 445 household, regional and comparison window tests passed with seed 47 in Adelaide, New York and UTC. Node and Chromium matched 126 household comparisons, rejected four invalid catalogues and passed the remaining worker checks. Chromium ran outside the command sandbox with browser sandboxing enabled. Both archives were available. Discovery, national counts, matrix, frozen study, historical join and expanded replay passed. Discovery, study and historical JSON matched `140fa8c` byte for byte. No prototype changes, page or separate prototype correction rerun, manual visual review, hosted CI or deployment.

> Continue Enket P9 step 5. Follow AGENTS.md and check Diamond standing offers DIA1122061SRE2 and DIA1122062SRE2 before adding them.
