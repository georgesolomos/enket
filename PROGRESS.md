# Enket checkpoint · 28 December 2026

**P9 step 5 is active.** The [CovaU general-use timer](audit/sapn/study.md#covau-standing-clock) now uses noon–3 pm Adelaide time for the verified June 2027 example. A missing review holds the split. The controlled version is still audit-only.

## Next steps

Add COV1165753SRE1@EME separately using the [reviewed daily profile](src/home/daily.ts), its own full response and reduced pins, three timed blocks dated only for 2026, its listed zero credit and independent expectations. Keep it outside discovery. Run [checks and replays](TESTING.md#running-the-checks) with `.enket/p8a3/` and `audit/raw/discovery/`.

## Current implementation

[Result version 21](src/home/README.md#compatibility) uses `home-21` and `adelaide-21`. The [portable pilot](test/fixtures/archived.ts) has **19 recurring revisions**, two without recognised windows, plus the dated and unsupported rows below. Exclude the separate AGL Battery Rewards quote from archive counts.

| Population | Explained outcomes |
| --- | --- |
| [Discovery, frozen](audit/sapn/coverage.md) | 13 windows among 71 Adelaide matches. Four recurring and nine dated. |
| [SA study, frozen](audit/sapn/study.md#what-could-a-home-compare) | 90 windows among 624 in date from 681 captures. 17 recurring window examples, ten with both seasonal nets and four with annual estimates. |
| [Expanded SA replay](audit/sapn/study.md#additional-dated-coverage) | **46 of 90** explained. 44 examples (17 recurring and 27 dated) plus two unsupported subscriptions. 44 remain audit-only. No confirmed permissions or priced bills. |

Of the dated examples, 23 have indicative Saturday charging splits including eight reviewed two-day examples, one has a held daily split, two have physical timer comparisons only and one compares sale dates. The [nine exact discovery matches](audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study) are already included.

## Open questions

The [ENGIE review](audit/sapn/study.md#engie-sre2-hours-review) found no reconciliation of the four-hour AEST listings with regulated local hours. Confirm the applicable tariff, cap treatment, battery access and overnight rollover. The eight-record audit still tests a hypothetical daily split. Neither selected revision inherits it. Recheck the determination after 30 June 2027.

[Amber](src/home/README.md#amber-fixed-standing) still needs smart-meter eligibility and billing frequency confirmed. Future X sign-off, SolarMax clock and tier order, OVO fair use and ZEROHERO resets remain open. See [P9 exit criteria](ROADMAP.md#evidence-and-exit-criteria) before declaring the phase complete.

## Step 5 verification

On the general-use correction after `90570e1`, Node 26.15.1 passed `check` with 775 tests and the Free 4 probe. Coverage passed at 98.79% lines and 97.31% branches. All 434 household, regional and comparison window tests passed with seed 47 in Adelaide, New York and UTC. Node and Chromium matched 126 household comparisons, rejected four invalid catalogues and passed the remaining worker checks. Chromium ran outside the command sandbox with browser sandboxing enabled. Both archives were available. Discovery, national counts, matrix, frozen study, historical join and expanded replay passed. No prototype changes, page or separate prototype correction rerun, manual visual review, hosted CI or deployment.

> Continue Enket P9 step 5. Add the separately reviewed CovaU controlled-load revision COV1165753SRE1 to the expanded selection.
