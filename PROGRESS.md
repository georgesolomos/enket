# Enket checkpoint · 29 December 2026

**P11a dated regional release workflow complete locally. Adelaide membership now loads separately. Both offline exercises passed. Final review pending.** See the [P10 evidence and workload](audit/p10.md) and [P9 household findings](audit/p9-acceptance.md). The owner prioritised [visual plan understanding](DECISIONS.md#first-comparison) before approximate costs. In the [Adelaide example](test/plan-comparison.md#p9-household-api-mapping) the $1.89 yearly gap between Battery Rewards and SolarMax will count as close. The 10.29 kWh summer crossover still helps explain how the choice changes. The [two $50 rules](DECISIONS.md#approximate-yearly-costs) are planned for P12a. P9 calculations and the prototype are unchanged.

## Next steps

**P11a · [Daily addition](test/integration/home/adelaide.test.ts) works in regional-3.** Direct home-39 still rejects it. The [baseline](audit/p11a.md) and [compatibility decision](DECISIONS.md#adelaide-compatibility) are recorded at `5f9a252`. The regional graph now excludes pilot and scenario membership. The [offline worker](test/region-worker.mjs) now exercises both refresh sequences. Final checks passed after moving the residual daily endpoint list to the direct pilot. Next record the measurements and assess each phase criterion in audit/p11a.md. P11b has not started.

The [dated release](src/home/README.md#build-the-local-sample) can change familiar membership and locations without rebuilding either browser entry point. At 2250 choose Ausgrid or Endeavour even when only Ausgrid has a file. A failed refresh keeps the last good age. A withdrawn pin reports `missing-revision` even if lookup finds the same plan ID. The [trust decision](DECISIONS.md#regional-sample-compatibility) relies on reviewed candidate sets and exact projections. Hashes alone cannot establish source agreement or geographic completeness. No live additions or publication.

## Private review

[Managed decisions](review/README.md#managed-decisions) bind one field to an exact offer and archived citations. Free 4 keeps the hypothetical correction through harmless refreshes, flags contradictions and holds changed eligibility. Battery-only purchases remain comparable when export value is held. [Three regional previews](review/README.md#regional-findings) preserve two conditional timers and one physical limit. Earlier receipts survive withdrawal. The local release carries the five dated projections and seven postcode mappings. The journal remains separate. No live approvals.

[Workload and timing](audit/p10.md) · All 90 SA source records matched after one Red Energy pagination retry. 88 still support a comparison. No measured operator time or national churn rate. Weekly and monthly human budgets are scenarios. Prioritise retry and expiry checks in P11b. Recheck workload at a price change before scheduling.

Run [checks and replays](TESTING.md#running-the-checks). Discovery needs `audit/raw/discovery/`, the SA study needs `.enket/p8a3/` and the historical join needs both. The workload replay additionally needs `.enket/p10-workload/`. Keep all private.

## Current implementation

[Static sample files](src/home/README.md#static-regional-sample) cover seven postcode mappings and four networks. The [five reviewed revisions](audit/discovery/regional.md) add dated decisions on Ausgrid, AusNet and Energex. Starting at 11 am instead of noon brings an extra 1.3 kWh inside the window for the battery-only example. With both systems, June grid refill varies from zero in Brisbane to about 9.14 kWh in Sydney and 10.32 kWh in Melbourne. These are illustrative city profiles. Check eligibility, actual solar and access.

[Result version 39](src/home/README.md#compatibility) uses `home-39` and `adelaide-39`. The [portable pilot](test/fixtures/archived.ts) has **19 recurring revisions**, two without recognised windows, plus the dated and unsupported rows below. Exclude the separate AGL Battery Rewards quote from archive counts.

| Population | Explained outcomes |
| --- | --- |
| [Discovery, frozen](audit/sapn/coverage.md) | 13 windows among 71 Adelaide matches. Four recurring and nine dated. |
| [SA study, frozen](audit/sapn/study.md#what-could-a-home-compare) | 90 windows among 624 in date from 681 captures. 17 recurring window examples, ten with both seasonal nets and four with annual estimates. |
| [Expanded SA replay](audit/sapn/study.md#additional-dated-coverage) | **90 of 90** explained. 88 examples (17 recurring and 71 dated) plus two unsupported subscriptions. Five standing offers with explicit inclusion of battery charging and five linked market offers with battery charging guidance. No confirmed household permissions or priced bills. |

Of the dated examples, 43 have indicative Saturday charging splits including 22 reviewed two-day examples, four have held daily splits, eight have physical timer comparisons only and three compare sale dates. Five combine charging and sales, four with conditional refills. Eight Flow rows compare sale balances only. The [nine exact discovery matches](audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study) are already included.

## Open questions

Keep the disputed Victorian market price and ENGIE extra hour unresolved. Recheck regional standing periods beyond June 2027 and test [expiry between updates](ARCHITECTURE.md#freshness-and-expiry). WA and NT remain gaps in the [original inventory](audit/discovery/national.md). Both are in scope for [manual supplementary review](ROADMAP.md#p11c-nationwide-tariff-coverage), including areas where comparing battery strategies is more useful than switching retailer. No new tariffs have been admitted. No deployment or settlement expansion.

[Flow sales](audit/sapn/study.md#flow-sale-reviews) retain five Type 0 exclusions and three historical market exposure vetoes. Check the Plus trial deadline, battery scheduling, any two-way network charge and 4Free credits. Happy Hour and Happy Hour EV are closed to new customers. Purchases remain unpriced.

[Five AGL and Origin revisions](audit/sapn/study.md#linked-sale-reviews) compare already spare solar. Four also compare selling a morning kWh and refilling for home use. Keep AGL’s general hours hold. Origin’s disputed outside rate can reverse the choice after earlier exports exhaust the peak allowance.

[Both EASYEV circuits](audit/sapn/study.md#easyev-sale-timing) leave 960 minutes unpriced. Check EV access, smart metering and both export rights.

All [38 matching noon schedules](audit/sapn/study.md#market-noon-offers) have household outcomes. Confirm Kogan’s excess rate and GloBird’s FREELUNCH hours. [Flow Standing](audit/sapn/study.md#flow-power-standing-offer) includes battery charging in the retailer guidance. Site permission remains unknown.

[Diamond’s rate sheet](audit/sapn/study.md#diamond-standing-pair) still conflicts with the verified noon start. Check the separate price and hours. The [ENGIE review](audit/sapn/study.md#engie-sre2-hours-review) found no reconciliation of the four-hour AEST listings with regulated local hours. Confirm the applicable tariff, cap treatment, battery access and overnight rollover. Four [SOHO listings](audit/sapn/study.md#engie-home-business-and-meter-variants) require a home business and confirmation of residential classification. The eight-record audit still tests a hypothetical daily split. None of the eight household results inherits it. Recheck the determination after 30 June 2027.

[Amber](src/home/README.md#amber-fixed-standing) still needs smart-meter eligibility and billing frequency confirmed. Future X sign-off, SolarMax clock and tier order, OVO fair use and ZEROHERO resets remain open. These remain evidence checks before relying on the affected amounts.

## Verification

Final review after `f6a0435` · A new synthetic endpoint passes the regional noon check. Node check, 1,324 coverage tests, readability, 966 tests in five seeded zones, Chromium parity and private replays passed. The prototype journeys also passed. All 119 results matched. Final records remain to be written.


Offline harness after `477c215` · All 119 canonical inner results matched the `684a18c` baseline byte for byte. Node check, coverage and readability passed. Chromium matched 24 regional visits, five dated and seven Adelaide steps in one worker plus the separate direct pilot and trace matrix. Only the caller can verify replacement of the open file during offline edits, so this is a workflow test.

Regional split after `22e0652` · Node check, coverage (1,315 tests), readability and the existing Chromium parity matrix passed. [Terms tests](src/home/terms.test.ts) cover product restrictions. [Regional integration](test/integration/home/adelaide.test.ts) verifies assembly, exact quote identity and new Flow access. Assembly only packages reviewed data. The [bundle boundary](test/integration/engine/boundary.test.ts) excludes frozen membership.

Daily migration at `22e0652` · The synthetic noon addition failed at the old regional pilot validator and now gives the battery-only home 3.9 kWh conditionally. The shared household calculation is wiring covered by the four whole-result comparisons. Profile rules have focused tests. Node check, coverage, readability and offline Chromium passed. Zone runs, private replays, prototype, final measurements and phase acceptance await the remaining dependencies.


P11a · [Trust decision](DECISIONS.md#regional-sample-compatibility) at `1001a01`, builder and loader at `dd91ac2`, offline harness in this checkpoint. [Local measurements](audit/discovery/regional.md#p11a-local-release-comparison) compare against `77b5572`. All 119 canonical inner results matched. Two builds reproduced the same manifest and immutable objects. The outer schema and hashes changed. The compressed engine shrank by 351 bytes. The dated files grew and took longer to open.

Node 26.15.1 check, coverage (1,276 tests, 98.97% lines and 97.27% branches) and readability passed. Seed 47 passed 919 household and ingestion tests each in UTC, Adelaide, Brisbane, Melbourne and Sydney on the migrated engine. Sandboxed Chromium matched Node for 169 household comparisons, 24 regional visits, 15 timers and [five refresh steps](test/regional-refresh.mjs) offline. The [worker harness](test/worker.mjs) tests retaining a manifest and comparison together because the caller owns that interaction. The loader, supported terms and builder have separate focused tests. Phone and desktop prototype journeys and the separate credit experiment passed.

All [private replay commands](TESTING.md#private-replays) passed for regional sources, journal previews, discovery, SA, historical join and workload. The prototype structure was unchanged, so the additional private P8a.3 structural checks were not repeated. The [P10 live checks](audit/p10.md#evidence-and-household-outcomes) remain historical. No new collection, scheduling, push or deployment.

> Continue Enket P11a. Record the acceptance evidence in audit/p11a.md and replace this checkpoint. Stop before P11b.
