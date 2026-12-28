# Enket checkpoint · 28 December 2026

**P9 is active.** [Step 3](ROADMAP.md#p9-delivery-order) is complete. The [ENGIE SRE2 pair](src/home/README.md#engie-seasonal-timers) now compares two timers with the free split held. Pause offer additions for the [step 4 household engine refactor](ROADMAP.md#p9-household-engine-refactor).

## Next steps

**Can all four homes still make the same choices after the refactor?** Use the commit containing this checkpoint, `Compare ENGIE standing timers and hold disputed free hours`, as the baseline. Record its hash before editing.

1. Capture complete results for all four first visits on identical portable inputs. Start from the mixed catalogue in [test/browser.mjs](test/browser.mjs) and the [four journeys](test/plan-comparison.md#four-household-acceptance-cases). Include the quote, Free 4 picks, conditions, vetoes, amounts and holds by revision. Preserve invalid catalogue cases separately.
2. Follow the [refactor block](ROADMAP.md#p9-household-engine-refactor) in one behaviour-preserving milestone. Trace [daily projection](src/ingest/daily.ts), [reviewed facts](src/home/daily.ts), [dated actions](src/home/dated.ts) and [recurring results](src/home/compare.ts). Separate common checks from product restrictions. Keep independent expectations, clock checks and distinct energy allocations.
3. Compare complete before and after results. Run [required checks](TESTING.md#running-the-checks) and [private replays](TESTING.md#private-replays). Discovery needs `audit/raw/discovery/`, the SA study needs `.enket/p8a3/` and the historical join needs both. A refresh cannot reproduce either archive. Record retained duplication and any verification gaps before step 5.

## Current implementation

[Result version 20](src/home/README.md#compatibility) adds `exampleKind: 'timer'`. The [portable pilot](test/fixtures/archived.ts) has **19 recurring revisions**, two without recognised windows, plus the dated and unsupported rows below. Exclude the separate AGL Battery Rewards quote from archive counts.

| Population | Explained outcomes |
| --- | --- |
| [Discovery, frozen](audit/sapn/coverage.md) | 13 windows among 71 Adelaide matches. Four recurring and nine dated. |
| [SA study, frozen](audit/sapn/study.md#what-could-a-home-compare) | 90 windows among 624 in date from 681 captures. 17 recurring window examples, ten with both seasonal nets and four with annual estimates. |
| [Expanded SA replay](audit/sapn/study.md#additional-dated-coverage) | **46 of 90** explained. 44 examples (17 recurring and 27 dated) plus two unsupported subscriptions. 44 remain audit-only. No confirmed permissions or priced bills. |

Of the dated examples, 23 have indicative Saturday charging splits, one has a held daily split, two have physical timer comparisons only and one compares sale dates. The [nine exact discovery matches](audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study) are already included.

## Open questions

The [ENGIE review](audit/sapn/study.md#engie-sre2-hours-review) found no reconciliation of the four-hour AEST listings with regulated local hours. Confirm the applicable tariff, cap treatment, battery access and overnight rollover. The eight-record audit still tests a hypothetical daily split. Neither selected revision inherits it. Recheck the determination after 30 June 2027.

[Amber](src/home/README.md#amber-fixed-standing) still needs smart-meter eligibility and billing frequency confirmed. Future X sign-off, SolarMax clock and tier order, OVO fair use and ZEROHERO resets remain open. See [P9 exit criteria](ROADMAP.md#evidence-and-exit-criteria) before declaring the phase complete.

## Verification

For the step 3 change on `11a24fa`, Node 26.15.1 passed `check` including all 766 tests and the Free 4 probe. Coverage passed at 98.77% lines and 97.34% branches. The 46 seasonal, midday, timer and Solar Sharer tests passed with seed 47 in Adelaide, New York and UTC. Node and Chromium matched 125 household comparisons and the other worker checks, including rejection of a changed timer. Chromium ran outside the command sandbox with browser sandboxing enabled.

Both private archives were available. Discovery, national counts, matrix, frozen study, historical join and expanded replay passed. Live checks covered the SRE2 listings, details and linked primary sources only. No prototype changes, page or isolated correction rerun, manual visual review, hosted CI or deployment.

> Continue Enket P9 step 4. Follow AGENTS.md and capture the four household baselines at the ENGIE commit before refactoring the engine.
