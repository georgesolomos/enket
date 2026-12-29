# Enket checkpoint · 29 December 2026

**P11d in progress from `405226a`.** The [private staging and rights review](audit/p11d.md) covers Ausgrid alone, the portable 15 files and the 16-file private join. The [manual path](audit/p11d.md#manual-release-procedure) checks signed decisions, per-output evidence, replacement and rollback in temporary stores. No operator key, human approval or reuse clearance. P11c complete locally through `842291f`. The [acceptance review](audit/p11c.md#acceptance) covers the criteria from `9aa47dc`. An eligible home in Perth or Darwin can compare moving evening use and charging at midday. On the example load the flat tariff leads before shifting. After shifting, time of use leads. On Broome A2 the same grid refill buys 585 Wh extra. Confirm town supply, meter, battery access, actual spare solar and sale terms.

[Regional measures](audit/p11c.md#regional-measures) · 13 of 2,221 feed postcodes plus three supplementary localities. 10,845 of 11,674 feed listings were in date. The private exercise reviewed 104 of those plus five manual tariffs. 107 of 109 support an example. Only ten have both seasonal net amounts and four have yearly estimates, all in Adelaide. No public reuse approval.

## Next steps

**Complete [P11d · Static publication](ROADMAP.md#p11d-static-publication) through local acceptance in a fresh session.** Can a household keep comparing the last verified release if part of the next update fails, or if the current plan disappears?

The [consumer](src/home/README.md#static-updates-in-a-worker) retains the previous comparison on failure and holds the saved CovaU reference on a verified removal. Finish the acceptance review against each criterion and record the checks in [the audit](audit/p11d.md). Update the handover and commit locally. Do not self-approve, push, deploy externally or schedule jobs. Exclude frontend work, settlement expansion and P11e performance or national acceptance.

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

P11d staging on `405226a` · Check, coverage (1,391 tests, 98.84% lines, 97.06% branches) and readability passed. All baseline private replays passed and the new 16-file staging replay repeated exactly. CLI build and validation exercised manually. On `662f82f` plus the manual pointer workflow, check, coverage (1,398 tests, 98.97% lines, 96.99% branches) and readability passed. Portable builds matched and the real pointer remained null. On `e968df7` plus the consumer, check, coverage (1,402 tests, 98.90% lines and 97.00% branches), readability, 1,044 cases in each of eight zones, repeated builds, worker parity, phone and desktop journeys, correction, private replays and all 119 historical comparisons passed. The [operator test](src/ingest/publication.test.ts) covers the full signed transition and exact pin. The [browser check](test/static-refresh.mjs) exercises actual fetch against intercepted paths.

[Checks at `842291f`](audit/p11c.md#acceptance) · Node 26.15.1 check, coverage (1,387 tests, 99.00% lines, 97.13% branches), readability and 1,029 cases in each of eight host zones passed. All 119 inner results matched. Repeated builds, Chromium worker parity, phone and desktop prototype journeys, correction and the private replays passed. No human approval or publication.

> Complete Enket P11d. Read AGENTS.md and PROGRESS.md. Start from the local regional-5 release and rights review. Complete the manual static publication path through local acceptance, verify and commit each milestone locally. Follow the exclusions in Next steps and stop before P11e.
