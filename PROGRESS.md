# Enket checkpoint · 28 December 2026

**P9 step 5 is active.** All [eight ENGIE seasonal references](audit/sapn/study.md#engie-home-business-and-meter-variants) compare physical limits. Four require a home business and confirmation of residential classification. None establishes free charging.

## Next steps

**Is waiting to sell worthwhile after earlier exports?** Complete the eight remaining [Flow sale comparisons](audit/p9-classification.md#sale-timing-and-competing-uses-of-solar--15) in [delivery order](ROADMAP.md#p9-delivery-order). Recheck `.enket/p8a3/` and current sources for the exact tiers, closures, Plus trial, EV requirements, pilot meter exclusions and market vetoes. Preserve existing [Flow access checks](audit/p9-classification.md#flow-access-review).

Then validate the API and a second network in step 6. Run [checks and replays](TESTING.md#running-the-checks). Discovery needs `audit/raw/discovery/`, the SA study needs `.enket/p8a3/` and the historical join needs both.

## Current implementation

[Result version 27](src/home/README.md#compatibility) uses `home-27` and `adelaide-27`. The [portable pilot](test/fixtures/archived.ts) has **19 recurring revisions**, two without recognised windows, plus the dated and unsupported rows below. Exclude the separate AGL Battery Rewards quote from archive counts.

| Population | Explained outcomes |
| --- | --- |
| [Discovery, frozen](audit/sapn/coverage.md) | 13 windows among 71 Adelaide matches. Four recurring and nine dated. |
| [SA study, frozen](audit/sapn/study.md#what-could-a-home-compare) | 90 windows among 624 in date from 681 captures. 17 recurring window examples, ten with both seasonal nets and four with annual estimates. |
| [Expanded SA replay](audit/sapn/study.md#additional-dated-coverage) | **82 of 90** explained. 80 examples (17 recurring and 63 dated) plus two unsupported subscriptions. Eight remain audit-only. Five standing offers with explicit inclusion of battery charging and five linked market offers with battery charging guidance. No confirmed household permissions or priced bills. |

Of the dated examples, 43 have indicative Saturday charging splits including 22 reviewed two-day examples, four have held daily splits, eight have physical timer comparisons only and three compare sale dates. The remaining five combine charging and sales, four with conditional refills. The [nine exact discovery matches](audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study) are already included.

## Open questions

[Five AGL and Origin revisions](audit/sapn/study.md#linked-sale-reviews) compare already spare solar. Four also compare selling a morning kWh and refilling for home use. Keep AGL’s general hours hold. Origin’s disputed outside rate can reverse the choice after earlier exports exhaust the peak allowance.

[Both EASYEV circuits](audit/sapn/study.md#easyev-sale-timing) leave 960 minutes unpriced. Check EV access, smart metering and both export rights.

All [38 matching noon schedules](audit/sapn/study.md#market-noon-offers) have household outcomes. Confirm Kogan’s excess rate and GloBird’s FREELUNCH hours. [Flow Standing](audit/sapn/study.md#flow-power-standing-offer) includes battery charging in the retailer guidance. Site permission remains unknown.

[Diamond’s rate sheet](audit/sapn/study.md#diamond-standing-pair) still conflicts with the verified noon start. Check the separate price and hours. The [ENGIE review](audit/sapn/study.md#engie-sre2-hours-review) found no reconciliation of the four-hour AEST listings with regulated local hours. Confirm the applicable tariff, cap treatment, battery access and overnight rollover. The eight-record audit still tests a hypothetical daily split. None of the eight household results inherits it. Recheck the determination after 30 June 2027.

[Amber](src/home/README.md#amber-fixed-standing) still needs smart-meter eligibility and billing frequency confirmed. Future X sign-off, SolarMax clock and tier order, OVO fair use and ZEROHERO resets remain open. See [P9 exit criteria](ROADMAP.md#evidence-and-exit-criteria) before declaring the phase complete.

## Step 5 verification

On the ENGIE batch after `ba07aee`, the live v1 page and six v3 details matched the private capture byte for byte. [Version 27](src/home/README.md#engie-seasonal-timers) preserves the home-business and meter restrictions. All 78 prior inputs matched. The four complete first visits matched after excluding the six new rows and normalising only the catalogue ID, rules and result version.

Node 26.15.1 passed `check` with 930 tests and the Free 4 probe. Coverage passed at 98.88% lines and 97.12% branches. All 930 tests passed with seed 47 in Adelaide, New York and UTC. Node and Chromium matched 126 household comparisons, rejected eight invalid catalogues including a removed SOHO restriction and passed the remaining worker checks. Chromium ran outside the command sandbox with browser sandboxing enabled. Both archives were available. Discovery, national counts, matrix, frozen study, historical join and expanded replay passed. Discovery, study and historical JSON matched `ba07aee` byte for byte. No prototype changes, page or separate prototype correction rerun, manual visual review, hosted CI or deployment.

> Continue Enket P9 step 5 with the eight Flow sale sensitivities. Verify historical access, exclusions and export balances.
