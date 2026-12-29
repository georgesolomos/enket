# Enket checkpoint · 29 December 2026

**P10 complete against the private review criteria. P11a dated regional work is underway.** See the [P10 evidence and workload](audit/p10.md) and [P9 household findings](audit/p9-acceptance.md). The owner prioritised [visual plan understanding](DECISIONS.md#first-comparison) before approximate costs. In the [Adelaide example](test/plan-comparison.md#p9-household-api-mapping) the $1.89 yearly gap between Battery Rewards and SolarMax will count as close. The 10.29 kWh summer crossover still helps explain how the choice changes. The [two $50 rules](DECISIONS.md#approximate-yearly-costs) are planned for P12a. P9 calculations and the prototype are unchanged.

## Next steps

**P11a · Prove a [refresh in one offline worker](ROADMAP.md#p11a-implementation-sequence).** The new [builder and loader](src/home/README.md#static-regional-sample) pass the previously blocked synthetic Ausgrid addition. Keep the [trusted inputs](DECISIONS.md#regional-sample-compatibility) outside both browser graphs. Exercise addition, bad refresh, withdrawal and a separate location change in [the harness](test/worker.mjs). Compare local measurements with `.enket/p11a/before.log`, assess remaining Adelaide pins and stop before P11b.

## Private review

[Managed decisions](review/README.md#managed-decisions) bind one field to an exact offer and archived citations. Free 4 keeps the hypothetical correction through harmless refreshes, flags contradictions and holds changed eligibility. Battery-only purchases remain comparable when export value is held. [Three regional previews](review/README.md#regional-findings) preserve two conditional timers and one physical limit. Earlier receipts survive withdrawal. The local release carries the five dated projections and seven postcode mappings. The journal remains separate. No live approvals.

[Workload and timing](audit/p10.md) · All 90 SA source records matched after one Red Energy pagination retry. 88 still support a comparison. No measured operator time or national churn rate. Weekly and monthly human budgets are scenarios. Prioritise retry and expiry checks in P11b. Recheck workload at a price change before scheduling.

Run [checks and replays](TESTING.md#running-the-checks). Discovery needs `audit/raw/discovery/`, the SA study needs `.enket/p8a3/` and the historical join needs both. The workload replay additionally needs `.enket/p10-workload/`. Keep all private.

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

Keep the disputed Victorian market price and ENGIE extra hour unresolved. Recheck regional standing periods beyond June 2027 and test [expiry between updates](ARCHITECTURE.md#freshness-and-expiry). WA and NT remain gaps in the [original inventory](audit/discovery/national.md). Both are in scope for [manual supplementary review](ROADMAP.md#p11c-nationwide-tariff-coverage), including areas where comparing battery strategies is more useful than switching retailer. No new tariffs have been admitted. The [earlier measurements](audit/discovery/regional.md#local-performance) include worker-resident facts. No deployment or settlement expansion.

[Flow sales](audit/sapn/study.md#flow-sale-reviews) retain five Type 0 exclusions and three historical market exposure vetoes. Check the Plus trial deadline, battery scheduling, any two-way network charge and 4Free credits. Happy Hour and Happy Hour EV are closed to new customers. Purchases remain unpriced.

[Five AGL and Origin revisions](audit/sapn/study.md#linked-sale-reviews) compare already spare solar. Four also compare selling a morning kWh and refilling for home use. Keep AGL’s general hours hold. Origin’s disputed outside rate can reverse the choice after earlier exports exhaust the peak allowance.

[Both EASYEV circuits](audit/sapn/study.md#easyev-sale-timing) leave 960 minutes unpriced. Check EV access, smart metering and both export rights.

All [38 matching noon schedules](audit/sapn/study.md#market-noon-offers) have household outcomes. Confirm Kogan’s excess rate and GloBird’s FREELUNCH hours. [Flow Standing](audit/sapn/study.md#flow-power-standing-offer) includes battery charging in the retailer guidance. Site permission remains unknown.

[Diamond’s rate sheet](audit/sapn/study.md#diamond-standing-pair) still conflicts with the verified noon start. Check the separate price and hours. The [ENGIE review](audit/sapn/study.md#engie-sre2-hours-review) found no reconciliation of the four-hour AEST listings with regulated local hours. Confirm the applicable tariff, cap treatment, battery access and overnight rollover. Four [SOHO listings](audit/sapn/study.md#engie-home-business-and-meter-variants) require a home business and confirmation of residential classification. The eight-record audit still tests a hypothetical daily split. None of the eight household results inherits it. Recheck the determination after 30 June 2027.

[Amber](src/home/README.md#amber-fixed-standing) still needs smart-meter eligibility and billing frequency confirmed. Future X sign-off, SolarMax clock and tier order, OVO fair use and ZEROHERO resets remain open. These remain evidence checks before relying on the affected amounts.

## Verification

P11a builder and loader on `1001a01` · Node 26.15.1 check, coverage (1,276 tests, 98.97% lines and 97.27% branches) and readability passed. Seed 47 passed 919 household and ingestion tests each in UTC, Adelaide, Brisbane, Melbourne and Sydney. The baseline Chromium harness matched 169 household comparisons, 24 regional visits and 15 timers offline. [Discovery and managed replays](TESTING.md#private-replays) passed. Two local builds produced the same three dated objects and manifest. All 119 canonical inner results matched `77b5572` (20 first visits and 99 exact pins). Rerun `mise exec -- node .enket/p11a/visits.mjs` against `.enket/p11a/before.json`. The pre-migration engine measured 613,348 bytes (142,905 gzip).

P10 through `0d8b92e` passed Node 26.15.1 check, coverage (1,234 tests, 98.95% lines and 97.28% branches) and readability. The 878 household and ingestion tests passed with seed 47 in UTC, Adelaide, Brisbane, Melbourne and Sydney. Chromium matched 169 household comparisons, 24 regional visits and 15 regional days offline. Phone and desktop prototype journeys and the separate credit experiment passed with browser sandboxing enabled.

All [private replays](TESTING.md#private-replays) passed, including the [regional journal workflow](audit/discovery/managed.mjs) which requires the original pinned bytes. [Snapshot and catalogue integration](test/integration/ingest/managed.test.ts) covers failure, withdrawal, expiry, privacy and reference stability. The collector verified 358 stored details independently. Original P8a.3 verification, report diff and expanded check passed. Three current regional listing and detail pairs matched discovery. ENGIE describes four hours in October–April without identifying the tariff clock. Retain the verified three-hour overlap until the extra hour is located. See [P10 evidence](audit/p10.md#evidence-and-household-outcomes).

> Continue Enket P11a. Prove refresh in one offline worker, compare measurements and assess remaining pilot dependencies. Stop before P11b.
