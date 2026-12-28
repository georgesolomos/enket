# Enket checkpoint · 28 December 2026

**P9 step 6 is active.** The [four Adelaide household journeys](test/plan-comparison.md#p9-household-api-mapping) now have selection, recommendation, comparison and export results. With 10 kW solar and a 32 kWh battery, Maximise earnings puts Battery Rewards ahead of SolarMax by $1.89 a year. The summer lead changes at 10.29 kWh offered. Confirm the quote, clock and sale rights. With a battery alone, Set and forget changes the Free 4 winter choice from $3.45 to $5.13 and drops two paid refills.

## Next steps

**P9 step 6** · [Four journeys through regional files](test/plan-comparison.md#regional-household-mapping) and [local measurements](audit/discovery/regional.md#local-performance) are verified. Next reconcile the five exit criteria, record acceptance and prepare the P10 handover.

Since `abe3af8`, Node 26 passed check, coverage (1,211 tests, 99.29% lines and 97.43% branches), readability, all seven private replays, discovery summary and three P8a.3 checks. The 800 household and catalogue tests passed under UTC, Adelaide, Brisbane, Melbourne and Sydney with seed 47. Offline Chromium matched 24 regional visits, 15 timers and 169 household results. Phone and desktop plan comparison and the separate credit experiment passed. Exact export facts are mapping checks through the private replay and integration journey. No publication.

Run [checks and replays](TESTING.md#running-the-checks). Discovery needs `audit/raw/discovery/`, the SA study needs `.enket/p8a3/` and the historical join needs both.

## Current implementation

[Result version 39](src/home/README.md#compatibility) uses `home-39` and `adelaide-39`. The [portable pilot](test/fixtures/archived.ts) has **19 recurring revisions**, two without recognised windows, plus the dated and unsupported rows below. Exclude the separate AGL Battery Rewards quote from archive counts.

| Population | Explained outcomes |
| --- | --- |
| [Discovery, frozen](audit/sapn/coverage.md) | 13 windows among 71 Adelaide matches. Four recurring and nine dated. |
| [SA study, frozen](audit/sapn/study.md#what-could-a-home-compare) | 90 windows among 624 in date from 681 captures. 17 recurring window examples, ten with both seasonal nets and four with annual estimates. |
| [Expanded SA replay](audit/sapn/study.md#additional-dated-coverage) | **90 of 90** explained. 88 examples (17 recurring and 71 dated) plus two unsupported subscriptions. Five standing offers with explicit inclusion of battery charging and five linked market offers with battery charging guidance. No confirmed household permissions or priced bills. |

Of the dated examples, 43 have indicative Saturday charging splits including 22 reviewed two-day examples, four have held daily splits, eight have physical timer comparisons only and three compare sale dates. Five combine charging and sales, four with conditional refills. Eight Flow rows compare sale balances only. The [nine exact discovery matches](audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study) are already included.

## Open questions

[Flow sales](audit/sapn/study.md#flow-sale-reviews) retain five Type 0 exclusions and three historical market exposure vetoes. Check the Plus trial deadline, battery scheduling, any two-way network charge and 4Free credits. Happy Hour and Happy Hour EV are closed to new customers. Purchases remain unpriced.

[Five AGL and Origin revisions](audit/sapn/study.md#linked-sale-reviews) compare already spare solar. Four also compare selling a morning kWh and refilling for home use. Keep AGL’s general hours hold. Origin’s disputed outside rate can reverse the choice after earlier exports exhaust the peak allowance.

[Both EASYEV circuits](audit/sapn/study.md#easyev-sale-timing) leave 960 minutes unpriced. Check EV access, smart metering and both export rights.

All [38 matching noon schedules](audit/sapn/study.md#market-noon-offers) have household outcomes. Confirm Kogan’s excess rate and GloBird’s FREELUNCH hours. [Flow Standing](audit/sapn/study.md#flow-power-standing-offer) includes battery charging in the retailer guidance. Site permission remains unknown.

[Diamond’s rate sheet](audit/sapn/study.md#diamond-standing-pair) still conflicts with the verified noon start. Check the separate price and hours. The [ENGIE review](audit/sapn/study.md#engie-sre2-hours-review) found no reconciliation of the four-hour AEST listings with regulated local hours. Confirm the applicable tariff, cap treatment, battery access and overnight rollover. Four [SOHO listings](audit/sapn/study.md#engie-home-business-and-meter-variants) require a home business and confirmation of residential classification. The eight-record audit still tests a hypothetical daily split. None of the eight household results inherits it. Recheck the determination after 30 June 2027.

[Amber](src/home/README.md#amber-fixed-standing) still needs smart-meter eligibility and billing frequency confirmed. Future X sign-off, SolarMax clock and tier order, OVO fair use and ZEROHERO resets remain open. See [P9 exit criteria](ROADMAP.md#evidence-and-exit-criteria) before declaring the phase complete.

## Selection and verification

[Filters](src/home/README.md#import-and-circuit-filters) through `c0b6c72` were already implemented and reverified. [Recommendations](src/home/README.md#suggested-actions) in `fc5a661` reproduce all 16 combinations. [Picks](src/home/README.md#picks-and-display-order) in `46337e3` keep exact ties and partial estimates independent of display sorting. [Curves](src/home/README.md#export-break-even) in `62586bc` stop at unsupported tiers and hold different sale limits. This acceptance revision adds [seasonal explanations](src/home/README.md#explaining-the-comparison) and checks pins, tracks and the full matrix in worker parity.

With the test correction the four visits show **9, 6, 5 and 4 suggestions** with **6, 4, 4 and 4 annual comparisons**. [Differences](test/plan-comparison.md#differences-to-retain) include Dodo’s expiry and the solar-only Free 4 choice. Name search, editable rates and scenarios, timeline bands, interaction and usability remain outside this API review. No new evidence or eligibility decisions. The [first visits](test/integration/home/first-visit.test.ts) test track and exact-key wiring together because the risk is attaching the wrong explanation to a version. [Action tests](src/home/actions.test.ts) cover the independent seasonal priorities.

On the acceptance changes since `62586bc`, Node 26.15.1 passed `check`, coverage (1,153 tests, 99.26% lines and 97.44% branches), readability and all six private replays. All 742 household and catalogue tests passed under UTC and Australia/Adelaide with seed 47. Chromium matched 169 household comparisons. The unchanged phone and desktop prototype passed `test:plan-comparison` and the separate `test:prototype` credit experiment passed. Chromium ran outside the command sandbox with browser sandboxing enabled. No live refresh or deployment.

> Continue Enket P9 step 6. Start with the Ausgrid seasonal-hours check in audit/p9-classification.md before deciding the regional format.
