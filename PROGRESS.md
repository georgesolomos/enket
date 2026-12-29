# Enket checkpoint · 29 December 2026

**P11e complete locally from `37fcb08`. P12a has not started.** The [acceptance review](audit/p11e.md#acceptance-review) covers 17 routes across 16 privately staged files. All four homes matched Node on both screens of a [physical Galaxy Z Fold8](audit/p11e.md#physical-phone). Changing solar size with 32 kWh usable took about 33 ms for an Adelaide comparison offline. The 181–197 ms cold medians include USB delivery. Real hosting and time for a person to choose remain unmeasured.

At 6725 require confirmation of the exact Broome town condition. Coverage gaps include the review date. The [monthly fallback](audit/p11e.md#monthly-fallback) preserves the last verified Perth example with its age until review expiry. Check changes at least weekly during active use and before known deadlines. No automatic approvals.

[Manual publication](audit/p11d.md#manual-release-procedure) requires a reviewed snapshot, private rights evidence and a separate signed human decision for each activation or rollback. [All four candidates remain held](audit/p11d.md#source-and-rights-review). No real operator key, approval or local activation. No public deployment or jobs.

[Regional measures](audit/p11c.md#regional-measures) · 13 of 2,221 feed postcodes plus three supplementary localities. 10,845 of 11,674 feed listings were in date. The private exercise reviewed 104 of those plus five manual tariffs. 107 of 109 support an example. Only ten have both seasonal net amounts and four have yearly estimates, all in Adelaide. No public reuse approval.

**[Pre-website review at `a215f07`](audit/pre-p12.md)** · Findings only. Zero export reversed the SolarMax versus ZEROHERO pair in the prototype. The shared request still lacks that limit. All 16 supported routes outside Adelaide returned active examples with no recurring display list. Check [switching access](audit/pre-p12.md#3-separate-switching-from-inspecting) before relying on suggestions. The [verified $3.79 pair](audit/pre-p12.md#4-explain-the-selected-action-and-uncertainty) can test close comparisons without the supplementary quote. No corrections or release changes made.

## Next steps

**Complete [P12a · Visual comparison and approximate costs](ROADMAP.md#p12a-visual-comparison-and-approximate-costs) in a fresh session.** Can a household see when to buy, charge or sell, and tell when a seasonal advantage matters more than a small annual difference?

1. Review [the findings and proposed checks](audit/pre-p12.md#decisions-in-priority-order) alongside the [visual comparison](ARCHITECTURE.md#visual-comparison), [two $50 decisions](DECISIONS.md#approximate-yearly-costs), [four journeys](test/plan-comparison.md#four-household-acceptance-cases) and [verified worker](src/home/README.md#static-updates-in-a-worker). Recheck the baseline, including the [uncorrected SA outcomes](audit/p11e.md#adelaide-journeys). Preserve partial results and explicit permissions.
2. Deliver the local-time timeline and editable demand and solar assumptions. Show caps, excess, control, eligibility, missing facts and what reverses a choice. Keep useful actions visible with held prices.
3. Test the modelling error target independently against matched detailed examples. Investigate annual errors outside ±$50 and changed choices. Verify the separate configurable close comparison on both sides of $50, exact equality, ties, holds, ordering, crossovers and seasonal trade-offs before rounding.
4. Review all P12a criteria and run [applicable checks and replays](TESTING.md#running-the-checks). Commit each milestone locally. Stop before P12b production frontend work. No prototype dependencies in production, settlement expansion, external publication, approvals, scheduling or push.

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

[Pre-website review checks](audit/pre-p12.md#verification-and-limits) at `a215f07` · Node 26.15.1 check, readability, 1,405 tests, 98.91% lines and 97.04% branches, 1,047 cases per host zone in eight zones, Chromium, prototype, private replays and repeated builds passed. Additional household and access probes are audit evidence. The phone results below remain from P11e.

[P11e acceptance evidence](audit/p11e.md#acceptance-review) · Device timing used regular Chrome on the Galaxy Z Fold8 over USB. No live release, measured human operator time or hosting evidence.

> Complete Enket P12a. Read AGENTS.md and PROGRESS.md. Start with the four household journeys and the two independent $50 decisions. Complete visual comparison and approximate costs, verify and commit each milestone locally. Follow the exclusions in Next steps and stop before P12b.
