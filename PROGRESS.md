# Enket checkpoint · 28 December 2026

**P9 is active.** [Step 4](ROADMAP.md#p9-household-engine-refactor) is complete. The [four first visits](src/home/README.md#four-first-visits-at-883fd6d) retain the same choices, conditions, holds and amounts as `883fd6d`. No offer, price, permission or release change.

## Next steps

**Can a CovaU household with controlled load use the same June battery timer as a general-use home?** Start [step 5](ROADMAP.md#p9-delivery-order) with the [standing variation COV1165753SRE1](audit/p9-classification.md#same-noon-calculation--32-remaining-of-38). It remains audit-only.

1. Check the exact SA Power Networks listing and detail in `.enket/p8a3/` against COV1117999SRE1. Verify revision, dates, meter and access terms, fixed AEST, three timed circuit blocks and the allowance before reusing the [daily profile](src/home/daily.ts). Keep circuit demand out of general use. Reconcile decision-changing discrepancies against current primary sources.
2. If supported, add the exact reference, [reduced fixture](test/fixtures/offers/daily.ts), [independent expectations](test/integration/home/daily.test.ts) and [expanded selection](test/fixtures/archived.ts). Measure [upkeep](audit/p9-classification.md#measuring-upkeep) separately from review. Preserve the frozen discovery and SA study populations.
3. Run [checks and replays](TESTING.md#running-the-checks). Discovery needs `audit/raw/discovery/`, the SA study needs `.enket/p8a3/` and the historical join needs both. A live refresh cannot recreate either archive.

## Current implementation

[Result version 20](src/home/README.md#compatibility) still uses `home-20` and `adelaide-20`. The [portable pilot](test/fixtures/archived.ts) has **19 recurring revisions**, two without recognised windows, plus the dated and unsupported rows below. Exclude the separate AGL Battery Rewards quote from archive counts.

| Population | Explained outcomes |
| --- | --- |
| [Discovery, frozen](audit/sapn/coverage.md) | 13 windows among 71 Adelaide matches. Four recurring and nine dated. |
| [SA study, frozen](audit/sapn/study.md#what-could-a-home-compare) | 90 windows among 624 in date from 681 captures. 17 recurring window examples, ten with both seasonal nets and four with annual estimates. |
| [Expanded SA replay](audit/sapn/study.md#additional-dated-coverage) | **46 of 90** explained. 44 examples (17 recurring and 27 dated) plus two unsupported subscriptions. 44 remain audit-only. No confirmed permissions or priced bills. |

Of the dated examples, 23 have indicative Saturday charging splits, one has a held daily split, two have physical timer comparisons only and one compares sale dates. The [nine exact discovery matches](audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study) are already included.

## Open questions

The [ENGIE review](audit/sapn/study.md#engie-sre2-hours-review) found no reconciliation of the four-hour AEST listings with regulated local hours. Confirm the applicable tariff, cap treatment, battery access and overnight rollover. The eight-record audit still tests a hypothetical daily split. Neither selected revision inherits it. Recheck the determination after 30 June 2027.

[Amber](src/home/README.md#amber-fixed-standing) still needs smart-meter eligibility and billing frequency confirmed. Future X sign-off, SolarMax clock and tier order, OVO fair use and ZEROHERO resets remain open. See [P9 exit criteria](ROADMAP.md#evidence-and-exit-criteria) before declaring the phase complete.

## Step 4 engineering and verification

The [engine](ARCHITECTURE.md#household-comparison) now separates access, arithmetic and results. One shared noon schedule check serves Dodo and the dated offers. Five more groups share reviewed conditions across 12 of the 22 daily revisions. Each retains its own identity and circuit facts. The [reduced fixtures](test/fixtures/offers/daily.ts) share setup independently. Four new first-visit tests and one extra worker case cover the mixed selection. Zero new revisions, review pins or changes to independent worked amounts. No live offer review.

Keep separate allocation rules for uniform monthly hours, shifted SolarMax bands and narrower dated timers. They share slot quantities where equivalent. The private minute joins, local clock expectations, worker validation and literal test expectations remain independent. Reviewed facts still require a rebuild. The [consumer API and second network](ROADMAP.md#p9-delivery-order) remain ahead.

On Node 26.15.1 the step 4 tree matched the clean `883fd6d` portable inputs, projection, all four complete results and all 125 original worker-suite household outputs byte for byte. Four invalid inputs and their validation issues matched separately. Local captures are under `.enket/p9-step4/883fd6d/` and `.enket/p9-step4/after/`. Two Dodo boundary tests caught stale derived demand during refactoring. The first hour now follows the supplied load and both tests pass unchanged.

`check` passed 770 tests and the Free 4 probe. Coverage passed at 98.78% lines and 97.30% branches. All 427 household, seasonal audit and comparison window tests passed with seed 47 in Adelaide, New York and UTC. Node and Chromium matched 126 household comparisons, rejected all four invalid catalogues and passed the other worker checks. Chromium ran outside the command sandbox with browser sandboxing enabled. Both archives were available. Discovery, national counts, matrix, frozen study, historical join and expanded replay passed. No prototype changes, page or separate prototype correction rerun, manual visual review, hosted CI or deployment.

> Continue Enket P9 step 5. Follow AGENTS.md and check CovaU COV1165753SRE1 against the general-use standing offer before adding it.
