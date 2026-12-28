# Enket checkpoint · 29 December 2026

**P9 complete. P10 has not started.** See the [five acceptance findings](audit/p9-acceptance.md). The owner prioritised [visual plan understanding](DECISIONS.md#first-comparison) before approximate costs. In the [Adelaide example](test/plan-comparison.md#p9-household-api-mapping) the $1.89 yearly gap between Battery Rewards and SolarMax will count as close. The 10.29 kWh summer crossover still helps explain how the choice changes. The [two $50 rules](DECISIONS.md#approximate-yearly-costs) are planned for P12a. P9 calculations and the prototype are unchanged.

## Next steps

**P10 · Make private review manageable.** Start the [implementation sequence](ROADMAP.md#p10-implementation-sequence) with the [Free 4 refresh tests](test/integration/ingest/catalogue.test.ts). Trace [resolveCredits](src/ingest/credits.ts) and [buildCatalogue](src/ingest/catalogue.ts). The existing test retains a correction through reordered entries and a conflicting price. First add focused tests for the [review outcome](DECISIONS.md#evidence-and-corrections) before implementing private history. Harmless changes retain the correction, an in-scope contradiction also raises an alert, and a material eligibility change holds the affected calculation. A new revision requires fresh approval. Reuse [wording research](review/README.md#what-survives-a-rate-change) for triage only.

Next prove the workflow on clock, allowance and unresolved price evidence. Measure the human work on a real batch before deciding what to schedule. [P11a–e](ROADMAP.md#p11-publish-the-catalogue-and-comparison-api) retain monthly manual updates as a fallback. [P12a–c](ROADMAP.md#p12-build-the-website) cover visual comparison, production UI and private usability checks.

Run [checks and replays](TESTING.md#running-the-checks). Discovery needs `audit/raw/discovery/`, the SA study needs `.enket/p8a3/` and the historical join needs both.

## Current implementation

[Static sample files](src/home/README.md#static-regional-sample) cover seven postcode mappings and four networks. The [five newly checked revisions](audit/discovery/regional.md) add dated decisions on Ausgrid, AusNet and Energex. Starting at 11 am instead of noon brings an extra 1.3 kWh inside the window for the battery-only example. With both systems, June grid refill varies from zero in Brisbane to about 9.14 kWh in Sydney and 10.32 kWh in Melbourne. These are illustrative city profiles. Check eligibility, actual solar and access.

[Result version 39](src/home/README.md#compatibility) uses `home-39` and `adelaide-39`. The [portable pilot](test/fixtures/archived.ts) has **19 recurring revisions**, two without recognised windows, plus the dated and unsupported rows below. Exclude the separate AGL Battery Rewards quote from archive counts.

| Population | Explained outcomes |
| --- | --- |
| [Discovery, frozen](audit/sapn/coverage.md) | 13 windows among 71 Adelaide matches. Four recurring and nine dated. |
| [SA study, frozen](audit/sapn/study.md#what-could-a-home-compare) | 90 windows among 624 in date from 681 captures. 17 recurring window examples, ten with both seasonal nets and four with annual estimates. |
| [Expanded SA replay](audit/sapn/study.md#additional-dated-coverage) | **90 of 90** explained. 88 examples (17 recurring and 71 dated) plus two unsupported subscriptions. Five standing offers with explicit inclusion of battery charging and five linked market offers with battery charging guidance. No confirmed household permissions or priced bills. |

Of the dated examples, 43 have indicative Saturday charging splits including 22 reviewed two-day examples, four have held daily splits, eight have physical timer comparisons only and three compare sale dates. Five combine charging and sales, four with conditional refills. Eight Flow rows compare sale balances only. The [nine exact discovery matches](audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study) are already included.

## Open questions

Keep the disputed Victorian market price and ENGIE extra hour unresolved. Recheck regional standing periods beyond June 2027 and test [expiry between updates](ARCHITECTURE.md#freshness-and-expiry). WA and NT remain gaps in the [original inventory](audit/discovery/national.md). Both are in scope for [manual supplementary review](ROADMAP.md#p11c-nationwide-tariff-coverage), including areas where comparing battery strategies is more useful than switching retailer. No new tariffs have been admitted. The [local measurements](audit/discovery/regional.md#local-performance) include worker-resident facts. No deployment or settlement expansion.

[Flow sales](audit/sapn/study.md#flow-sale-reviews) retain five Type 0 exclusions and three historical market exposure vetoes. Check the Plus trial deadline, battery scheduling, any two-way network charge and 4Free credits. Happy Hour and Happy Hour EV are closed to new customers. Purchases remain unpriced.

[Five AGL and Origin revisions](audit/sapn/study.md#linked-sale-reviews) compare already spare solar. Four also compare selling a morning kWh and refilling for home use. Keep AGL’s general hours hold. Origin’s disputed outside rate can reverse the choice after earlier exports exhaust the peak allowance.

[Both EASYEV circuits](audit/sapn/study.md#easyev-sale-timing) leave 960 minutes unpriced. Check EV access, smart metering and both export rights.

All [38 matching noon schedules](audit/sapn/study.md#market-noon-offers) have household outcomes. Confirm Kogan’s excess rate and GloBird’s FREELUNCH hours. [Flow Standing](audit/sapn/study.md#flow-power-standing-offer) includes battery charging in the retailer guidance. Site permission remains unknown.

[Diamond’s rate sheet](audit/sapn/study.md#diamond-standing-pair) still conflicts with the verified noon start. Check the separate price and hours. The [ENGIE review](audit/sapn/study.md#engie-sre2-hours-review) found no reconciliation of the four-hour AEST listings with regulated local hours. Confirm the applicable tariff, cap treatment, battery access and overnight rollover. Four [SOHO listings](audit/sapn/study.md#engie-home-business-and-meter-variants) require a home business and confirmation of residential classification. The eight-record audit still tests a hypothetical daily split. None of the eight household results inherits it. Recheck the determination after 30 June 2027.

[Amber](src/home/README.md#amber-fixed-standing) still needs smart-meter eligibility and billing frequency confirmed. Future X sign-off, SolarMax clock and tier order, OVO fair use and ZEROHERO resets remain open. These remain evidence checks before relying on the affected amounts.

## Verification

The roadmap update after `1bce650` changes documentation only. Checked the approved decisions against the existing Free 4 refresh and withdrawal tests, regional loader and dated examples, and verified local links and anchors. No code or workflow changes. The results below are from P9.

At `84b563a`, Node 26.15.1 passed `check`, coverage (1,211 tests, 99.29% lines and 97.43% branches), readability and [all archive checks](audit/p9-acceptance.md#verification). The 800 home and catalogue tests passed in UTC, Adelaide, Brisbane, Melbourne and Sydney with seed 47. Offline Chromium matched 169 household results, 24 regional visits and 15 regional days. Phone and desktop prototype journeys and the separate credit experiment passed. Browser sandboxing remained enabled. Exact source, eligibility and export fields have mapping checks at the private replay and [regional workflow](test/integration/home/regions.test.ts) boundaries. No unresolved P9 blocker.

> Continue Enket P10. Read AGENTS.md and PROGRESS.md, then extend the Free 4 refresh tests to distinguish harmless changes, a retained correction with a conflict alert and a hold for material eligibility changes.
