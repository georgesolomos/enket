# Enket checkpoint · 29 December 2026

**P11e in progress from `37fcb08`.** All four [pinned builds](audit/p11d.md#build-and-validate) repeated and validated, including the 16-file private join. The real pointer was null. The [static API](src/home/README.md#static-updates-in-a-worker) now asks again if the town condition changes and dates coverage gaps. Both regressions failed at baseline. Node 26.15.1 check, coverage (1,404 tests, 98.91% lines and 97.02% branches), readability and Chromium parity passed on this change. The 119 historical results matched before the change. The [national browser replay](audit/p11e.md) passed in both sizes for the 15-file sample and private 16-file join with the `4ee3c92` consumer. Repeated check, coverage, readability and Chromium parity passed. Seed 47 passed 1,046 cases per zone in eight zones. Timing and the monthly rehearsal remain open.

**P11d complete locally through `9a8df29`.** The [acceptance review](audit/p11d.md#acceptance) covers the criteria from `405226a`. At 2250 a failed download leaves the last Ausgrid comparison usable. A household can still decline grid charging and see the original data age. A verified removal holds the exact saved version. The coverage exercise leaves GloBird available and retains Endeavour as a network choice. No claim of a market withdrawal.

[Manual publication](audit/p11d.md#manual-release-procedure) requires a reviewed snapshot, private rights evidence and a separate signed human decision for each activation or rollback. [All four candidates remain held](audit/p11d.md#source-and-rights-review). No real operator key, approval or local activation. No public deployment or jobs.

[Regional measures](audit/p11c.md#regional-measures) · 13 of 2,221 feed postcodes plus three supplementary localities. 10,845 of 11,674 feed listings were in date. The private exercise reviewed 104 of those plus five manual tariffs. 107 of 109 support an example. Only ten have both seasonal net amounts and four have yearly estimates, all in Adelaide. No public reuse approval.

## Next steps

**Complete [P11e · Performance and national acceptance](ROADMAP.md#p11e-performance-and-national-acceptance) locally.** Can a household load the right local comparison, see coverage limits and change its battery choices promptly on a phone or desktop?

1. Reuse [the static worker](src/home/README.md#static-updates-in-a-worker), [private build and manual fallback](audit/p11d.md#build-and-validate) and [national gaps](audit/p11c.md#regional-measures). Use the pinned builds, including the 16-file private join via `audit/sapn/study.mjs --dated --national --stage`. See private dependencies below. Run `mise exec -- node test/static-national.mjs` after staging to repeat the private journeys.
2. Measure actual file sizes, cold loading, validation, memory, message copying and repeated comparisons on desktop and phone. Distinguish emulation from real devices. Compare the [regional Node measurements](audit/discovery/regional.md#local-performance) and [earlier baseline](audit/p9-review.md#nationwide-cost). Review the consumer API and resolve decision-changing gaps.
3. Test the monthly manual fallback. Use actual refresh and review evidence to recommend a sustainable cadence and automation priorities. Separate engineering from operator time. Review every exit criterion, run [applicable checks and private replays](TESTING.md#running-the-checks), update the handover and commit milestones locally. Do not self-approve, publish externally, push, schedule jobs, expand settlement or begin P12.

## Private review

[Managed decisions](review/README.md#managed-decisions) bind one field to an exact offer and archived citations. Free 4 keeps the hypothetical correction through harmless refreshes, flags contradictions and holds changed eligibility. Battery-only purchases remain comparable when export value is held. [Three regional previews](review/README.md#regional-findings) preserve two conditional timers and one physical limit. Earlier receipts survive withdrawal. The original regression sample carries five dated projections and seven mappings. The journal remains separate. No live approvals.

[Workload and timing](audit/p10.md) · All 90 SA source records matched after one Red Energy pagination retry. 88 still support a comparison. No measured operator time or national churn rate. Weekly and monthly human budgets are scenarios. Recheck workload at a price change before scheduling.

Run [checks and replays](TESTING.md#running-the-checks). Discovery needs `audit/raw/discovery/`, the SA study needs `.enket/p8a3/` and the historical join needs both. The workload replay additionally needs `.enket/p10-workload/`. The national replays also use `.enket/p11c/` for the 29 December pages, detail timestamps and manual documents. Keep all private.

## Current implementation

The [national exercise](src/home/README.md#national-strategy-examples) uses `regional-5` with `strategies-1+timers-2+adelaide-39`. The 15-file in-memory build excludes SA. The [private join](audit/discovery/nationwide.mjs) adds exactly 90 SA records. New strategy reviews stop at 1 February 2027 UTC. Only the original five dated records use the [separate regional timer review](audit/discovery/regional.md). Keep the standing window [rollover](src/home/README.md#regulatory-rollover) independent of example dates. The 30 kWh successor remains fictional.

The [portable exercise](src/home/README.md#static-regional-sample) covers seven postcode mappings with files for four networks. The local sample command writes three dated files. Adelaide is exercised in memory. The [five reviewed revisions](audit/discovery/regional.md) add dated decisions on Ausgrid, AusNet and Energex. Starting at 11 am instead of noon brings an extra 1.3 kWh inside the window for the battery-only example. With both systems, June grid refill varies from zero in Brisbane to about 9.14 kWh in Sydney and 10.32 kWh in Melbourne. These are illustrative city profiles. Check eligibility, actual solar and access.

[Result version 39](src/home/README.md#compatibility) uses `home-39` and `adelaide-39`. The [portable pilot](test/fixtures/archived.ts) has **19 recurring revisions**, two without recognised windows, plus the dated and unsupported rows below. Exclude the separate AGL Battery Rewards quote from archive counts.

| Population | Explained outcomes |
| --- | --- |
| [Discovery, frozen](audit/sapn/coverage.md) | 13 windows among 71 Adelaide matches. Four recurring and nine dated. |
| [SA study, frozen](audit/sapn/study.md#what-could-a-home-compare) | 90 windows among 624 in date from 681 captures. 17 recurring window examples, ten with both seasonal nets and four with annual estimates. |
| [Expanded SA replay](audit/sapn/study.md#additional-dated-coverage) | **90 of 90** explained. 88 examples (17 recurring and 71 dated) plus two unsupported subscriptions. Five standing offers with explicit inclusion of battery charging and five linked market offers with battery charging guidance. No confirmed household permissions or priced bills. |

Of the dated examples, 43 have indicative Saturday charging splits including 22 reviewed two-day examples, four have held daily splits, eight have physical timer comparisons only and three compare sale dates. Five combine charging and sales, four with conditional refills. Eight Flow rows compare sale balances only. The [nine exact discovery matches](audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study) are already included.

## Open questions

Keep the disputed Victorian market price and ENGIE extra hour unresolved. Recheck actual standing terms beyond June 2027. The [expiry rehearsal](audit/p11b.md#five-independent-clocks) supplies no current evidence. WA and NT remain gaps in the [original inventory](audit/discovery/national.md). Recheck the [limited WA and NT examples](audit/p11c.md#household-choices) before reuse. Remote supply and the two mismatched Aurora details remain unsupported. No deployment or settlement expansion.

[Flow sales](audit/sapn/study.md#flow-sale-reviews) retain five Type 0 exclusions and three historical market exposure vetoes. Check the Plus trial deadline, battery scheduling, any two-way network charge and 4Free credits. Happy Hour and Happy Hour EV are closed to new customers. Purchases remain unpriced.

[Five AGL and Origin revisions](audit/sapn/study.md#linked-sale-reviews) compare already spare solar. Four also compare selling a morning kWh and refilling for home use. Keep AGL’s general hours hold. Origin’s disputed outside rate can reverse the choice after earlier exports exhaust the peak allowance.

[Both EASYEV circuits](audit/sapn/study.md#easyev-sale-timing) leave 960 minutes unpriced. Check EV access, smart metering and both export rights.

All [38 matching noon schedules](audit/sapn/study.md#market-noon-offers) have household outcomes. Confirm Kogan’s excess rate and GloBird’s FREELUNCH hours. [Flow Standing](audit/sapn/study.md#flow-power-standing-offer) includes battery charging in the retailer guidance. Site permission remains unknown.

[Diamond’s rate sheet](audit/sapn/study.md#diamond-standing-pair) still conflicts with the verified noon start. Check the separate price and hours. The [ENGIE review](audit/sapn/study.md#engie-sre2-hours-review) found no reconciliation of the four-hour AEST listings with regulated local hours. Confirm the applicable tariff, cap treatment, battery access and overnight rollover. Four [SOHO listings](audit/sapn/study.md#engie-home-business-and-meter-variants) require a home business and confirmation of residential classification. The eight-record audit still tests a hypothetical daily split. None of the eight household results inherits it. Recheck the determination after 30 June 2027.

[Amber](src/home/README.md#amber-fixed-standing) still needs smart-meter eligibility and billing frequency confirmed. Future X sign-off, SolarMax clock and tier order, OVO fair use and ZEROHERO resets remain open. These remain evidence checks before relying on the affected amounts.

## Verification

[Checks through `9a8df29`](audit/p11d.md#acceptance) · Node 26.15.1 check, coverage (1,402 tests, 98.90% lines, 97.00% branches), readability and 1,044 cases per host zone in eight zones passed. All 119 historical results matched. Repeated builds, Chromium worker parity including static fetch and failure, phone and desktop prototype journeys, correction and private replays passed. Operator transitions used only isolated temporary stores. Live hosting, national device performance and measured human workload remain open.

> Complete Enket P11e. Read AGENTS.md and PROGRESS.md. Start with the verified static worker and private national join. Complete performance and national acceptance, verify and commit each milestone locally. Follow the exclusions in Next steps and stop before P12.
