# Enket checkpoint · 28 December 2026

**P9 step 5 is active.** [Tango’s two standing references](audit/sapn/study.md#tango-standing-access-and-clock) require residential opt-in, the right distribution area and a smart meter. Use noon–3 pm Adelaide time for the protected general-use window through 30 June 2027. Confirm Tango’s AEST adjustment, printed rate units, replacement controlled-load price, battery access and feed-in eligibility.

## Next steps

**Does Flow’s standing offer give a household a published noon tariff?** Continue [step 5](ROADMAP.md#p9-delivery-order) with [FP11199353SRE1](audit/p9-classification.md#same-noon-calculation--32-remaining-of-38).

1. Check the SAPN listing and detail in `.enket/p8a3/` against current primary sources for exact revision, class, dates, Type 4 access, clock, allowance, pricing basis and any additional restrictions. Verify any benefits above the regulated minimum separately.
2. Inspect the [Flow product gate](src/ingest/catalogue.ts), [daily admission](src/ingest/daily.ts) and [exact profiles](src/home/daily.ts). Keep the published standing case separate from Flow’s adjusted market products. Preserve their access checks and holds. Use [reduced inputs](test/fixtures/offers/daily.ts), [independent expectations](test/integration/home/daily.test.ts) and the [expanded selection](test/fixtures/archived.ts). Measure [upkeep](audit/p9-classification.md#measuring-upkeep) separately from review.
3. Run [checks and replays](TESTING.md#running-the-checks). Discovery needs `audit/raw/discovery/`, the SA study needs `.enket/p8a3/` and the historical join needs both.

## Current implementation

[Result version 23](src/home/README.md#compatibility) uses `home-23` and `adelaide-23`. The [portable pilot](test/fixtures/archived.ts) has **19 recurring revisions**, two without recognised windows, plus the dated and unsupported rows below. Exclude the separate AGL Battery Rewards quote from archive counts.

| Population | Explained outcomes |
| --- | --- |
| [Discovery, frozen](audit/sapn/coverage.md) | 13 windows among 71 Adelaide matches. Four recurring and nine dated. |
| [SA study, frozen](audit/sapn/study.md#what-could-a-home-compare) | 90 windows among 624 in date from 681 captures. 17 recurring window examples, ten with both seasonal nets and four with annual estimates. |
| [Expanded SA replay](audit/sapn/study.md#additional-dated-coverage) | **59 of 90** explained. 57 examples (17 recurring and 40 dated) plus two unsupported subscriptions. 31 remain audit-only. Four with explicit retailer inclusion of battery charging. No confirmed household permissions or priced bills. |

Of the dated examples, 36 have indicative Saturday charging splits including 21 reviewed two-day examples, one has a held daily split, two have physical timer comparisons only and one compares sale dates. The [nine exact discovery matches](audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study) are already included.

## Open questions

[Diamond’s rate sheet](audit/sapn/study.md#diamond-standing-pair) still conflicts with the verified noon start. Check the separate price and hours. The [ENGIE review](audit/sapn/study.md#engie-sre2-hours-review) found no reconciliation of the four-hour AEST listings with regulated local hours. Confirm the applicable tariff, cap treatment, battery access and overnight rollover. The eight-record audit still tests a hypothetical daily split. Neither selected revision inherits it. Recheck the determination after 30 June 2027.

[Amber](src/home/README.md#amber-fixed-standing) still needs smart-meter eligibility and billing frequency confirmed. Future X sign-off, SolarMax clock and tier order, OVO fair use and ZEROHERO resets remain open. See [P9 exit criteria](ROADMAP.md#evidence-and-exit-criteria) before declaring the phase complete.

## Step 5 verification

On the Tango addition after `d0ee653`, the live listing page and both details matched the private capture byte for byte. [Version 23](src/home/README.md#daily-24-kwh-windows) rejects changes to the reviewed OTHER entry and holds the free split after changed adjustment wording. Both revisions give conditional Saturday grid inputs of 9.3964 kWh with both systems, 3.9 kWh with a battery alone and zero without a battery. All 59 prior portable inputs matched. The four complete first visits matched after excluding the new rows and normalising only the catalogue ID.

Node 26.15.1 passed `check` with 875 tests and the Free 4 probe. Coverage passed at 98.81% lines and 97.32% branches. All 875 tests passed with seed 47 in Adelaide, New York and UTC. Node and Chromium matched 126 household comparisons, rejected four invalid catalogues and passed the remaining worker checks. Chromium ran outside the command sandbox with browser sandboxing enabled. Both archives were available. Discovery, national counts, matrix, frozen study, historical join and expanded replay passed. Discovery, study and historical JSON matched `d0ee653` byte for byte. No prototype changes, page or separate prototype correction rerun, manual visual review, hosted CI or deployment.

> Continue Enket P9 step 5. Follow AGENTS.md and verify Flow Power standing revision FP11199353SRE1 before admitting it separately from adjusted market products.
