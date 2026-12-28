# Enket checkpoint · 28 December 2026

**P9 step 5 is active.** All [38 matching noon schedules](audit/sapn/study.md#market-noon-offers) have household outcomes. Six market revisions give conditional refills. Four FREELUNCH revisions retain physical limits only. Confirm Kogan’s excess rate and the GloBird hours. [Flow Standing](audit/sapn/study.md#flow-power-standing-offer) includes battery charging in the retailer guidance. Site permission remains unknown.

## Next steps

**Sell now or store a spare kWh?** Start with GloBird EASYEV GLO1221660MRE1 and GLO1221661MRE1. Compare [the two covered slots](audit/sapn/study.md#evidence-for-the-nine-revisions) against the [existing sale calculation](src/home/surplus.ts). Verify the EV and smart-meter requirements, circuit, source dates and 960 missing minutes in `.enket/p8a3/` and current primary sources. Leave uncovered rates unknown.

Group the remaining 21 by household decision in [delivery order](ROADMAP.md#p9-delivery-order). Keep [exact reviews and independent expectations](audit/p9-classification.md#measuring-upkeep) within each batch.

| Decision | Revisions |
| --- | ---: |
| [EASYEV sale timing](audit/p9-classification.md#sale-timing-and-competing-uses-of-solar--15) | 2 |
| [AGL morning solar versus evening export](audit/sapn/study.md#free-charging-or-keeping-solar-for-evening-exports), including disputed hours | 3 |
| [Origin Battery Charge](audit/p9-classification.md#sale-timing-and-competing-uses-of-solar--15), longer refill and disputed export terms | 2 |
| [ENGIE seasonal timers](audit/p9-classification.md#other-charging-questions--17), including four home-business restrictions | 6 |
| [Flow existing-plan access and export tiers](audit/p9-classification.md#flow-access-review) | 8 |

Then validate the API and a second network in step 6. Run [checks and replays](TESTING.md#running-the-checks). Discovery needs `audit/raw/discovery/`, the SA study needs `.enket/p8a3/` and the historical join needs both.

## Current implementation

[Result version 24](src/home/README.md#compatibility) uses `home-24` and `adelaide-24`. The [portable pilot](test/fixtures/archived.ts) has **19 recurring revisions**, two without recognised windows, plus the dated and unsupported rows below. Exclude the separate AGL Battery Rewards quote from archive counts.

| Population | Explained outcomes |
| --- | --- |
| [Discovery, frozen](audit/sapn/coverage.md) | 13 windows among 71 Adelaide matches. Four recurring and nine dated. |
| [SA study, frozen](audit/sapn/study.md#what-could-a-home-compare) | 90 windows among 624 in date from 681 captures. 17 recurring window examples, ten with both seasonal nets and four with annual estimates. |
| [Expanded SA replay](audit/sapn/study.md#additional-dated-coverage) | **69 of 90** explained. 67 examples (17 recurring and 50 dated) plus two unsupported subscriptions. 21 remain audit-only. Five with explicit retailer inclusion of battery charging. No confirmed household permissions or priced bills. |

Of the dated examples, 43 have indicative Saturday charging splits including 22 reviewed two-day examples, four have held daily splits, two have physical timer comparisons only and one compares sale dates. The [nine exact discovery matches](audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study) are already included.

## Open questions

[Diamond’s rate sheet](audit/sapn/study.md#diamond-standing-pair) still conflicts with the verified noon start. Check the separate price and hours. The [ENGIE review](audit/sapn/study.md#engie-sre2-hours-review) found no reconciliation of the four-hour AEST listings with regulated local hours. Confirm the applicable tariff, cap treatment, battery access and overnight rollover. The eight-record audit still tests a hypothetical daily split. Neither selected revision inherits it. Recheck the determination after 30 June 2027.

[Amber](src/home/README.md#amber-fixed-standing) still needs smart-meter eligibility and billing frequency confirmed. Future X sign-off, SolarMax clock and tier order, OVO fair use and ZEROHERO resets remain open. See [P9 exit criteria](ROADMAP.md#evidence-and-exit-criteria) before declaring the phase complete.

## Step 5 verification

On the market batch after `1766f48`, all four live v1 listing pages and ten v3 details matched the private capture byte for byte. [Version 24](src/home/README.md#market-noon-timers) checks exact market terms and distinguishes the October 23:00 and December 11:00 incentive claims. Each of the six agreed tiers gives conditional Saturday grid inputs of 9.3964 kWh with both systems, 3.9 kWh with a battery alone and zero without a battery. The three added conflicts remain held across all four homes. All 62 prior portable inputs matched. The four complete first visits matched after excluding the nine new rows and normalising only the catalogue ID, rules and result version.

Node 26.15.1 passed `check` with 892 tests and the Free 4 probe. Coverage passed at 98.83% lines and 97.27% branches. All 892 tests passed with seed 47 in Adelaide, New York and UTC. Node and Chromium matched 126 household comparisons, rejected four invalid catalogues and passed the remaining worker checks. Chromium ran outside the command sandbox with browser sandboxing enabled. Both archives were available. Discovery, national counts, matrix, frozen study, historical join and expanded replay passed. Discovery, study and historical JSON matched `1766f48` byte for byte. No prototype changes, page or separate prototype correction rerun, manual visual review, hosted CI or deployment.

> Continue Enket P9 step 5 in household decision batches. Start with both EASYEV revisions and verify the covered sale slots and access conditions.
