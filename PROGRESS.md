# Enket checkpoint · 28 December 2026

**P9 step 6 remains open. The testing review is complete.** [Import and circuit filters](src/home/README.md#import-and-circuit-filters) now explain which exact versions match each of the [four household cases](test/plan-comparison.md#p9-household-api-mapping). With both systems, Single rate includes Happy Hour even with its timed export credit. Its imports still prevent an annual estimate. Adding a separate controlled load leaves no matching recurring alternatives in this pilot. The current plan stays pinned and searchable.

## Next steps

**P9 step 6** · Which version of each plan should I inspect first? Start with [per-version matches](src/home/filters.ts) and a colocated case for grouping matching recurring versions by reviewed membership. Check the result through the [four first visits](test/integration/home/first-visit.test.ts). Prefer general supply on Unsure, preserve the Free 4 strategy reversal and keep the exact reference separate. Only Free 4 has automatic suggestions today. Compare with the [prototype selection](design/README.md#why-these-plans-appear-by-default) before adding kept versions, stars, other filters and action-based suggestions. See the [remaining gaps](test/plan-comparison.md#p9-household-api-mapping).

Then check comparable picks and reachable export crossovers, including the 10.29 kWh summer switch between SolarMax and Battery Rewards. [Try another network](audit/p9-classification.md#what-carries-nationwide) with different clock or boundary conventions before fixing the regional format. See [delivery order and exit criteria](ROADMAP.md#p9-delivery-order). P9 remains open.

Run [checks and replays](TESTING.md#running-the-checks). Discovery needs `audit/raw/discovery/`, the SA study needs `.enket/p8a3/` and the historical join needs both.

## Current implementation

[Result version 30](src/home/README.md#compatibility) uses `home-30` and `adelaide-30`. The [portable pilot](test/fixtures/archived.ts) has **19 recurring revisions**, two without recognised windows, plus the dated and unsupported rows below. Exclude the separate AGL Battery Rewards quote from archive counts.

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

## Testing review during step 6

The earlier standards, portable fixtures, deterministic time and worker boundary still fit. The gap was diagnosis. Small changes to prices, permission or circuit selection could fail first in a retailer comparison. [Focused tests](TESTING.md#choosing-the-test-boundary) now cover those decisions, including the loss threshold, full contract days, unpriced tiers, eligibility checks and signed savings. [Current-plan resolution](src/home/reference.ts) moved out of comparison orchestration. Calendar and filter inputs were narrowed. The engine API, tariffs, selections and version 30 results are unchanged.

[One composition suite](test/integration/home/isolation.test.ts) replaces successive historical catalogue sizes. It compares each recurring family and the quote in isolation and together across the four homes, three strategies and both credit states. [Daily mappings](test/integration/home/daily.test.ts) check both dates together on each revision. Keep capture-to-offer agreement, actual access conditions, independent worked bills, dispatch and settlement, archive and report replay, household journeys and worker parity at their integration boundaries.

| Portable Node suites | `6c98831` tests / files | This milestone tests / files |
| --- | ---: | ---: |
| Colocated | 76 / 10 | 199 / 24 |
| Integration | 887 / 58 | 860 / 59 |
| Helpers | 8 / 1 | 8 / 1 |
| Total | 971 / 69 | 1,067 / 84 |

Node 26.15.1 passed `check` and coverage. Lines went from 98.92% to 99.19% and branches from 97.01% to 97.36%. All 1,067 passed in Adelaide, New York and UTC with seed 47. Focused suites detected eight deliberate faults in a temporary copy. The portable suite still leaves CLI orchestration and some defensive trace and cache paths uncovered.

Against `6c98831`, both complete portable catalogues and **232 complete comparisons** matched byte for byte. Each credit state covered 92 revisions plus the separate quote, four first visits, all strategy, circuit and import combinations with 704473 pinned, and the quote pinned with fixed AEST and both action vetoes.

Chromium ran outside the command sandbox with browser sandboxing enabled. Worker parity passed 140 household comparisons, eleven invalid catalogue rejections and the remaining worker checks. Desktop and phone journeys and the separate prototype correction passed. The solar-only pick changed from 704475 to 704473 in that experiment and the battery-only reversal remained.

[Private replays](TESTING.md#private-replays) passed, including discovery, national counts, matrix, frozen study, nine historical matches, all 90 expanded outcomes and the original P8a.3 checks. The seven-offer projection, discovery summary, retailer register, interpretation, eligibility, readiness, regional component and window replays and offline snapshot verification also passed. No live refresh, manual visual review, hosted CI or deployment.

> Continue Enket P9 step 6. Start with a grouping case beside src/home/filters.ts. Group matching versions by reviewed plan membership and keep the exact current plan separate.
