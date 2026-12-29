# Enket checkpoint · 29 December 2026

**P11b in progress from `d1b0eb7`.** At `066b995` the [collector](review/README.md#cache-and-replay) now rejects partial responses, malformed import blocks and unsafe listings. Bounded retries retain a saved plan and the original age on failure. [Synthetic tests](test/integration/ingest/snapshot.test.ts) cover exhausted retries, rejected evidence and a complete smaller-page recovery. The 119 inner results started at `138071ba322423a97a7f20ff41415b37e79ec58a05dcbf36dcb039d070eb4f5a`. Node 26 check, coverage (1,332 tests) and readability passed for this milestone. No live requests.

[Archive recovery](review/README.md#interrupted-writers) now protects the previous pointer through a process exit. A live or unknown writer stays locked. Cleanup keeps every digest, including unlinked receipts. Node 26 check and coverage passed after `066b995`. The [store tests](src/ingest/store.test.ts) use temporary archives only.

**P11a complete locally at `1b51f21`.** The [acceptance review](audit/p11a.md#acceptance-at-1b51f21) covers each criterion. A 5000 household can compare familiar reviewed revisions without rebuilding the [regional worker](src/home/regions.ts). A synthetic 20¢ daily supply cut saved $80.30 over the year and changed the annual pick. The summer crossover moved from 10.29 to 11.71 kWh. No real prices changed. The [existing household example](test/plan-comparison.md#p9-household-api-mapping) still has a $1.89 gap. Eligibility, export permission and actual flows remain uncertain. Keep [visual plan understanding](DECISIONS.md#first-comparison) and the [two $50 rules](DECISIONS.md#approximate-yearly-costs) for P12a.

## Next steps

**Complete [P11b · Reliable collection and refresh](ROADMAP.md#p11b-reliable-collection-and-refresh) through acceptance.** Can a household still identify its saved plan, see the age of the evidence and tell which benefits remain valid when a refresh fails?

The [manual rehearsal](review/README.md#rehearse-without-network-access) after `6d92780` flags failed and silently ageing retailers across the queue, inspection and private reports. Node check and coverage passed. The listing-only regression, typecheck and readability passed after simplifying change detection.

The [offline contract](DECISIONS.md#offline-evidence) after `7edd542` now carries source ages and exact credit expiry. Failed collection retained an original pin. The hypothetical credit expired while battery-only purchases remained comparable. A full withdrawal removed the pin. Check, coverage and readability passed, then the focused cases and Chromium (26 regional visits) passed with the final fallback handling. All 119 baseline comparisons matched.

After `577bb9f` the [rollover](src/home/README.md#regulatory-rollover) holds July terms separately from June history. Only the synthetic continuing revision has a hypothetical successor in tests. Node check, coverage, readability and sandboxed Chromium passed, including eight dated steps. No live successor or permission.

Final review at `1d35599` exposed a [business reclassification](test/integration/ingest/managed.test.ts) previously called a withdrawal. The complete listing now distinguishes those cases. Both remove the offer from household choices. Check, coverage, readability, private replays and verification of 358 cached details passed on this change.

**Review acceptance.** Follow the [assignment workflow](AGENTS.md#scope-of-an-assignment), check every P11b criterion, run [applicable checks and replays](TESTING.md#running-the-checks) and update the handover. Stop before P11c. Keep live collection, scheduling, tariff admission, settlement expansion, push and deployment outside this local exercise.

Use [regional-4](src/home/README.md#adelaide-evidence) with a trusted manifest. Recheck postcode candidates, exact sources and expected terms before release. Changing both trusted inputs can authorise different facts. Failed refreshes retain the previous comparison with its own age. A withdrawn key reports `missing-revision` even when lookup finds a successor. The [direct pilot](DECISIONS.md#adelaide-compatibility) stays frozen. Scenario eligibility is separate.

## Private review

[Managed decisions](review/README.md#managed-decisions) bind one field to an exact offer and archived citations. Free 4 keeps the hypothetical correction through harmless refreshes, flags contradictions and holds changed eligibility. Battery-only purchases remain comparable when export value is held. [Three regional previews](review/README.md#regional-findings) preserve two conditional timers and one physical limit. Earlier receipts survive withdrawal. The local release carries the five dated projections and seven postcode mappings. The journal remains separate. No live approvals.

[Workload and timing](audit/p10.md) · All 90 SA source records matched after one Red Energy pagination retry. 88 still support a comparison. No measured operator time or national churn rate. Weekly and monthly human budgets are scenarios. Prioritise retry and expiry checks in P11b. Recheck workload at a price change before scheduling.

Run [checks and replays](TESTING.md#running-the-checks). Discovery needs `audit/raw/discovery/`, the SA study needs `.enket/p8a3/` and the historical join needs both. The workload replay additionally needs `.enket/p10-workload/`. Keep all private.

## Current implementation

The [portable exercise](src/home/README.md#static-regional-sample) covers seven postcode mappings with files for four networks. The local sample command writes three dated files. Adelaide is exercised in memory. The [five reviewed revisions](audit/discovery/regional.md) add dated decisions on Ausgrid, AusNet and Energex. Starting at 11 am instead of noon brings an extra 1.3 kWh inside the window for the battery-only example. With both systems, June grid refill varies from zero in Brisbane to about 9.14 kWh in Sydney and 10.32 kWh in Melbourne. These are illustrative city profiles. Check eligibility, actual solar and access.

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

Baseline `684a18c` to `1b51f21` · [All 119 inner comparisons](test/region-results.mjs) matched byte for byte. [Local measurements](audit/p11a.md#local-measurements) show 2,639 fewer compressed bytes in the regional loader and 5,525 more in the SA file. Repeated dated builds matched. The combined compatibility engine grew.

Node 26.15.1 passed check, coverage (1,324 tests, 99.00% lines, 97.33% branches) and readability. Seed 47 passed 966 tests each in UTC, Adelaide, Brisbane, Melbourne and Sydney. Sandboxed Chromium matched 24 regional visits, five dated and seven Adelaide refresh steps in the same [offline worker](test/region-worker.mjs). The separate compatibility harness passed 169 direct comparisons and 15 timers. Prototype phone and desktop journeys, layout inspection and hypothetical credit correction passed. The unchanged prototype structure did not require the extra private P8a.3 structural checks.

All [private replay commands](TESTING.md#private-replays) passed, including discovery, managed previews, SA study, historical join and workload. An additional in-memory comparison matched four visits across 92 original projections. The earlier [live workload](audit/p10.md) remains historical. The [terms](src/home/terms.test.ts) and [daily evidence](src/home/adelaide.test.ts) have focused tests. Assembly, comparison wiring and retaining the last good file are integration cases because they depend on the builder, loader and caller working together.

> Complete Enket P11b. Read AGENTS.md and PROGRESS.md. Start with final acceptance review, then work autonomously through all remaining milestones and the final acceptance review. Verify and commit each milestone locally. Follow the exclusions in Next steps and stop before P11c.
