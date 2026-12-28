# Enket checkpoint · 28 December 2026

**P9 engineering quality stage 3 is complete.** [Daily pricing](src/home/day.ts) separates the free allowance, peak overlap and paid refill order. The [Free 4 reversal](test/plan-comparison.md#why-the-winter-choice-changes) still depends on buying only when avoided purchases cover battery losses. Missing terms still withhold the affected amount.

## Next steps

**Continue [quality stage 4](ROADMAP.md#p9-engineering-quality)** with [catalogue projection](src/ingest/catalogue.ts) and [daily evidence](src/ingest/daily.ts). Separate revision admission, review applicability and product routing. Preserve rejection reasons and independent worker checks. Other calculations, reports and the final documentation review follow.

**After the quality milestone, resume P9 step 6.** Which version of each plan should I inspect first? Start with [per-version matches](src/home/filters.ts) and a colocated case for grouping matching recurring versions by reviewed membership. Check the result through the [four first visits](test/integration/home/first-visit.test.ts). Prefer general supply on Unsure, preserve the Free 4 strategy reversal and keep the exact reference separate. Only Free 4 has automatic suggestions today. Compare with the [prototype selection](design/README.md#why-these-plans-appear-by-default) before adding kept versions, stars, other filters and action-based suggestions. See the [remaining gaps](test/plan-comparison.md#p9-household-api-mapping).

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

After `ea76fa9`, the household pass also separated [equipment checks](src/home/access.ts), [dated allowance checks](src/home/dated.ts) and [daily revision matching](src/home/daily.ts). The advisory report has no remaining household findings. No changed rules. Existing worked cases protect mappings and [day tests](src/home/day.test.ts) protect the loss threshold.

Node 26.15.1 passed `check`, coverage and all 1,068 tests in Adelaide, New York and UTC with seed 47. The sandboxed Chromium worker matched Node including 140 household comparisons. Two catalogues and all [240 comparisons](audit/p9-readability.md#comparison-baseline) matched `f48ef38` byte for byte. Discovery, national counts, matrix, frozen study, historical join and expanded SA replay passed. Coverage reached 99.20% lines and 97.35% branches.

> Continue Enket P9 engineering quality stage 4. Review admission in src/ingest/catalogue.ts.
