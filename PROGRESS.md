# Enket checkpoint · 28 December 2026

**P9 step 6 is active.** A home with both systems can now [compare plans without joining a VPP](src/home/README.md#no-vpp). Both standard ZEROHERO versions allow self-scheduling despite the sign-up checkbox. VPP enrolment is separate on the Battery Rewards quote. Plans with no mention of a VPP stay visible for confirmation. The filter leaves the owner's participation and control choices unchanged.

## Next steps

**P9 step 6** · Which plans are worth inspecting if I stop paid charging? Start with a focused test beside [filters.ts](src/home/filters.ts) for [action-based curation](design/README.md#why-these-plans-appear-by-default). A battery-only home has six matching plans. On Set and forget the prototype suggests four because the AGL and Origin paid refills drop out. Check [the prototype rules](design/curation.js) against [recurring flows](src/home/recurring.ts). Keep matching plans, explicit choices, stars and the exact pin distinct from automatic suggestions. Verify the four visits and worker parity.

Then check comparable picks and reachable export crossovers, including the 10.29 kWh summer switch between SolarMax and Battery Rewards. See the [remaining gaps](test/plan-comparison.md#p9-household-api-mapping). [Try another network](audit/p9-classification.md#what-carries-nationwide) with different clock or boundary conventions before fixing the regional format. See [delivery order and exit criteria](ROADMAP.md#p9-delivery-order). P9 remains open.

Run [checks and replays](TESTING.md#running-the-checks). Discovery needs `audit/raw/discovery/`, the SA study needs `.enket/p8a3/` and the historical join needs both.

## Current implementation

[Result version 35](src/home/README.md#compatibility) uses `home-35` and `adelaide-35`. The [portable pilot](test/fixtures/archived.ts) has **19 recurring revisions**, two without recognised windows, plus the dated and unsupported rows below. Exclude the separate AGL Battery Rewards quote from archive counts.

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

## Selection and verification

The [four first visits](test/integration/home/first-visit.test.ts) now group 17, 13, 12 and 9 matching versions into **9, 6, 5 and 4 plans**. These are matches before curation. With the test credit correction, the initial versions support **6, 4, 4 and 4 annual estimates**. [Dodo's credit end](src/home/README.md#dodo-solar-sharer) holds one annual amount for each solar home compared with the prototype. The [Flow checks](test/integration/home/filters.test.ts) keep EV products distinct despite identical titles. The separate access probes do not expand the pilot.

The [selection tests](src/home/filters.test.ts) distinguish optional membership, separate enrolment, silence and assumed requirements. [No VPP](test/plan-comparison.md#p9-household-api-mapping) keeps all nine plans with both systems. The other homes clear the hidden control. [Synthetic listing changes](test/integration/home/filters.test.ts) screen out VPP-labelled versions before grouping while retaining the exact pin and savings. [Saved choices](src/home/README.md#keeping-a-version-and-shortlisting) still need both lists on each call. The prototype owns click behaviour and action-based curation.

On the No VPP changes since `25773be`, Node 26.15.1 passed `check`, coverage (1,110 tests, 99.23% lines and 97.37% branches) and the advisory readability review. All 699 [household and catalogue tests](src/home/README.md#compatibility) passed under UTC and Australia/Adelaide with seed 47. Node and Chromium workers matched, including 151 household comparisons. The unchanged prototype passed `test:plan-comparison` on phone and desktop. Chromium ran outside the command sandbox with browser sandboxing enabled. All six [private replays](TESTING.md#private-replays) passed. A separate local check matched all 19 portable recurring classifications against [the frozen SA study](audit/sapn/study.mjs), two optional and 17 without an indication. No live refresh, prototype correction experiment or deployment.

> Continue Enket P9 step 6. Start with a battery-only curation test beside src/home/filters.ts for the switch to Set and forget.
