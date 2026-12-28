# Enket checkpoint · 28 December 2026

**P9 step 6 is active. The [engineering quality milestone](ROADMAP.md#p9-engineering-quality) is complete.** In the [battery-only example](test/plan-comparison.md#why-the-winter-choice-changes), Balanced still favours 704475 and Set and forget favours 704473. [Paid refills](src/home/day.ts) must beat buying later after losses. A [solar-only credit](src/home/season.test.ts) still survives missing import prices while the annual comparison stays unavailable. No tariff, eligibility, offer selection or public result change.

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

## Engineering quality verification

The [survey](audit/p9-readability.md) and guidance landed in `adcbee2`, seasonal pricing in `ea76fa9`, daily pricing and access in `f8424ad`, catalogue admission in `2f5cc46` and trace and report checks in `55b6fc7`. The closing pass checked all 16 [engine exports](src/engine.ts) for JSDoc, clarified the timing and energy contracts and separated date applicability from window duration.

On the closing tree, [review:readability](TESTING.md#readability-review) reported zero functions above 20 and zero nested ternary findings in production, down from 35 and 42 at `f48ef38`. The [retained decisions](ROADMAP.md#p9-engineering-quality) still require judgment. No new CI limits. Existing integration suites protect catalogue admission, dispatch and settlement, worker rejection and report replay. The independent [season test](src/home/season.test.ts) covers the credit without priced purchases.

Both complete catalogues and [240 household comparisons](audit/p9-readability.md#comparison-baseline) matched `f48ef38` byte for byte. The eight portable [worked examples](README.md#worked-examples) and CSV also matched, including a separate mixed report and replay with held and excluded results.

Node 26.15.1 passed `check`, coverage (99.20% lines and 97.27% branches) and all 1,068 tests in Adelaide, New York and UTC with seed 47. Chromium ran outside the command sandbox with browser sandboxing enabled. Worker parity passed, including 140 household comparisons, both Adelaide clock changes, dispatch, settlement, file replay and CSV.

[Private replays](TESTING.md#private-replays) passed for discovery, national counts, matrix, frozen study, nine historical matches and 90 expanded outcomes. The seven-offer projection, discovery summary, retailer register, interpretation, eligibility, readiness, components, timed imports, exports, windows and offline snapshot checks passed during this milestone. The portable suite leaves CLI orchestration and some defensive paths uncovered. No live refresh, prototype changes or page checks, manual visual review, hosted CI or deployment.

> Continue Enket P9 step 6. Start with a grouping test beside src/home/filters.ts for reviewed plan membership and keep the exact current plan separate.
