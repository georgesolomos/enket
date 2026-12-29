# Enket checkpoint · 29 December 2026

**P11b complete locally through `78c96e8`. P11c is underway from `9aa47dc`. The [national baseline](audit/p11c.md) matches 11,674 listings and all five dated details on 29 December. No new tariff is admitted yet.** The [acceptance review](audit/p11b.md) covers every criterion from `d1b0eb7`. A household can keep comparing a saved revision through a failed refresh and see the age of its own evidence. When the hypothetical Free 4 correction expires, solar-dependent savings are held while battery-only purchases remain comparable. A complete listing distinguishes withdrawal from reclassification. Neither lends the pin to another offer.

Use [regional-4](src/home/README.md#static-regional-sample) with a trusted manifest and matching worker. The [current standing window](src/home/README.md#regulatory-rollover) is separate from the historical January and June examples. After local midnight on 1 July 2027 a current allowance needs a new exact review. The 30 kWh successor is fictional and appears only in tests. The [direct pilot](DECISIONS.md#adelaide-compatibility) stays frozen. No changed live terms or permissions. An offline client cannot discover a new withdrawal or revocation until it receives a refresh.

## Next steps

**Complete [P11c · Nationwide tariff coverage](ROADMAP.md#p11c-nationwide-tariff-coverage) through acceptance in a fresh session.** Which plans or battery strategies can a household actually compare in its service area, and what could change the choice?

1. Use the [recorded denominators and gaps](audit/p11c.md). Replay with `mise exec -- node audit/discovery/current.mjs` using private `.enket/p11c/` and discovery. Check source evidence for limited switching and the remaining network groups. Keep study populations separate.
2. Check current AER and Victorian evidence where available. Investigate the roadmap’s WA and NT comparisons using primary sources, recording reuse rights, service boundaries, revision, dates, meter and clock, eligibility, import and export conditions. Keep raw material private. Admit only supported, explicitly reviewed tariff facts.
3. Exercise useful household decisions including areas with limited switching. Preserve uncertain offers, hold unsupported amounts and show network choices and unsupported areas. Recheck exact keys, independent expiry, first visits and all four journeys. Report the five regional coverage measures with denominators and gaps.
4. Review every criterion, run [applicable checks and private replays](TESTING.md#running-the-checks), update the evidence and handover, and commit each milestone locally. Stop before P11d. Exclude publication, scheduling, deployment, push, frontend work and speculative settlement expansion.

## Private review

[Managed decisions](review/README.md#managed-decisions) bind one field to an exact offer and archived citations. Free 4 keeps the hypothetical correction through harmless refreshes, flags contradictions and holds changed eligibility. Battery-only purchases remain comparable when export value is held. [Three regional previews](review/README.md#regional-findings) preserve two conditional timers and one physical limit. Earlier receipts survive withdrawal. The local release carries the five dated projections and seven postcode mappings. The journal remains separate. No live approvals.

[Workload and timing](audit/p10.md) · All 90 SA source records matched after one Red Energy pagination retry. 88 still support a comparison. No measured operator time or national churn rate. Weekly and monthly human budgets are scenarios. Recheck workload at a price change before scheduling.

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

Keep the disputed Victorian market price and ENGIE extra hour unresolved. Recheck actual standing terms beyond June 2027. The [expiry rehearsal](audit/p11b.md#five-independent-clocks) supplies no current evidence. WA and NT remain gaps in the [original inventory](audit/discovery/national.md). Both are in scope for [manual supplementary review](ROADMAP.md#p11c-nationwide-tariff-coverage), including areas where comparing battery strategies is more useful than switching retailer. No new tariffs have been admitted. No deployment or settlement expansion.

[Flow sales](audit/sapn/study.md#flow-sale-reviews) retain five Type 0 exclusions and three historical market exposure vetoes. Check the Plus trial deadline, battery scheduling, any two-way network charge and 4Free credits. Happy Hour and Happy Hour EV are closed to new customers. Purchases remain unpriced.

[Five AGL and Origin revisions](audit/sapn/study.md#linked-sale-reviews) compare already spare solar. Four also compare selling a morning kWh and refilling for home use. Keep AGL’s general hours hold. Origin’s disputed outside rate can reverse the choice after earlier exports exhaust the peak allowance.

[Both EASYEV circuits](audit/sapn/study.md#easyev-sale-timing) leave 960 minutes unpriced. Check EV access, smart metering and both export rights.

All [38 matching noon schedules](audit/sapn/study.md#market-noon-offers) have household outcomes. Confirm Kogan’s excess rate and GloBird’s FREELUNCH hours. [Flow Standing](audit/sapn/study.md#flow-power-standing-offer) includes battery charging in the retailer guidance. Site permission remains unknown.

[Diamond’s rate sheet](audit/sapn/study.md#diamond-standing-pair) still conflicts with the verified noon start. Check the separate price and hours. The [ENGIE review](audit/sapn/study.md#engie-sre2-hours-review) found no reconciliation of the four-hour AEST listings with regulated local hours. Confirm the applicable tariff, cap treatment, battery access and overnight rollover. Four [SOHO listings](audit/sapn/study.md#engie-home-business-and-meter-variants) require a home business and confirmation of residential classification. The eight-record audit still tests a hypothetical daily split. None of the eight household results inherits it. Recheck the determination after 30 June 2027.

[Amber](src/home/README.md#amber-fixed-standing) still needs smart-meter eligibility and billing frequency confirmed. Future X sign-off, SolarMax clock and tier order, OVO fair use and ZEROHERO resets remain open. These remain evidence checks before relying on the affected amounts.

## Verification

[Checks and results](audit/p11b.md#verification) · Node 26.15.1 check, coverage (1,355 tests, 98.96% lines, 97.12% branches), readability and 997 cases per host zone with seed 47 passed through `78c96e8`. All nine private replays passed. The managed regional preview relies on original private captures. Temporary-archive integration tests cover collection, queue, receipt and household reference interactions. [Source age](src/freshness.test.ts), [credit fallback](src/home/validity.test.ts) and [regulatory boundaries](src/home/rollover.test.ts) have focused tests.

Through `1d35599` all 119 inner results matched, repeated builds agreed and sandboxed Chromium matched Node for 26 regional visits, eight dated and seven SA refresh steps. The separate direct harness, prototype phone and desktop journeys and hypothetical correction passed. The final private collector fix left the browser graph unchanged. No prototype structural change, live collection, approval, deployment or push. Retain all digest objects and monitor private disk growth. [Writer recovery](review/README.md#interrupted-writers) assumes a single host.

> Complete Enket P11c. Read AGENTS.md and PROGRESS.md. Start with the national coverage baseline and complete all remaining milestones through acceptance. Verify and commit each milestone locally. Follow the exclusions in Next steps and stop before P11d.
