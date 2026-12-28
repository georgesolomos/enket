# P9 acceptance · 28 December 2026

**Complete against the [five exit criteria](../ROADMAP.md#evidence-and-exit-criteria) at `84b563a`.** A household can inspect every Adelaide window reference, including an offer it cannot price. A second network changes both the timer and the solar competing for a refill. Nationwide publication, managed corrections and the production interface are separate milestones.

## Regional outcomes

[Study replay](sapn/study.md#reproduce-the-study) · 681 captured, 624 in date, 90 with windows on 26 December. Count 76 timed imports plus 27 timed exports less 13 overlaps. The [expanded replay](sapn/study.mjs) reconciles the sorted IDs, capture identity, updates and reduced results. **90 visible, 88 worked, two unsupported, zero missing.**

| Primary household result | Revisions | Decision boundary |
| --- | ---: | --- |
| Recurring | 17 | Ten with both seasonal general-use nets, four with annual estimates in the uncorrected study. Exact circuit references can lack whole-home savings. |
| Charging | 47 | 43 indicative first-tier splits including 22 reviewed two-day examples. Four FREELUNCH conflicts retain physical limits only. |
| Seasonal timers | 8 | Physical limits only. Keep ENGIE's hours conflict and four home-business checks. |
| Surplus sale dates | 3 | Compare covered slots. Keep gaps and check direct and stored export rights separately. |
| Linked charging and sales | 5 | Five spare sales, four conditional refills. One timer conflict. No double use of solar. |
| Flow sales | 8 | Balance comparisons only. Preserve access exclusions, closures, exposure vetoes and unpriced imports. |
| Managed subscriptions | 2 | Explain control and monthly limits. No independent dispatch or annual estimate. |

Of the 73 outside recurring, 64 have timed imports. The [audit](sapn/study.md#what-could-a-home-compare) has physical examples on 60/64, conditional splits on 55/64 and sale examples on 16/16 timed exports. The **household API** retains those 60 physical examples and 16 sale comparisons but only **47/64** conditional imports. The eight hypothetical ENGIE splits stay out. Of all 90, the older independent hardware study covers three and conditionally allocates two. **0/90** confirm household battery permissions and **0/90** price metered bills. A new circuit can change which version to check without adding a new timer.

The [earlier discovery study](sapn/coverage.md) retains 13/71, four recurring and nine dated. The nine exact matches are included once in the 90. The portable 92 add two ordinary recurring offers. The supplementary quote and credit experiment have separate provenance.

## Household decisions

[Four Adelaide journeys](../test/plan-comparison.md#p9-household-api-mapping) · With test inputs the four homes get 9/6, 6/4, 5/4 and 4/4 suggestions/comparable estimates. The battery-only winter choice reverses with strategy. The solar-only correction changes the version. The 10 kW and 32 kWh home can favour the quote over SolarMax by $1.89 per year, subject to credit, clock and sale assumptions. Dodo expiry and the prototype differences remain explicit. No simulation is required.

[Regional journeys](../test/plan-comparison.md#regional-household-mapping) · Keep a single daily entitlement across Ausgrid seasons. Compare the 11 am start with noon. Respect the separate Victorian standing period despite missing units. Withhold the disputed market split. Show when Brisbane solar removes grid room. These are dated examples only. The [SA evidence review](sapn/study.md#regulated-solar-sharer-evidence) preserves additional retailer benefits separately from the regulatory floor. No eligibility follows from the examples.

## Verification

On the implementation through `84b563a` with Node 26.15.1 and locked dependencies, `check`, `test:coverage` (1,211 tests, 99.29% lines, 97.43% branches) and `review:readability` passed. The 800 home and catalogue tests passed in UTC, Adelaide, Brisbane, Melbourne and Sydney with seed 47. [Required checks](../TESTING.md#running-the-checks) include independent dispatch and settlement, refresh, conflicting source, permission, withdrawal and threshold cases.

The Chromium parity harness matched 169 household comparisons, 24 regional visits and 15 regional timer days offline, plus validation failures and existing research checks. The phone and desktop plan comparison and separate prototype credit experiment passed. Browser sandboxing stayed enabled. All [seven private replays](../TESTING.md#private-replays), discovery summary, original P8a.3 verification, report diff, expanded check and historical Free 4 prototype probe passed. Five live detail responses matched the discovery bytes during the [regional review](discovery/regional.md).

The [selection refactor](../src/home/selection.ts) preserved complete outputs for the same 169 comparisons and 15 timer days. Reviewed the new exports, date boundaries, non-null assertions and validation branches. The active-season lookup requires exactly one match. A region can default only to a single independently verified candidate. Explicit dates, missing units and eligibility are checked through archive and integration mappings. The underlying clock, physical limits and split rules have focused tests. See [local measurements](discovery/regional.md#local-performance) for the limits of this comparison.

## Consumer API

[Regional contract](../src/home/README.md#static-regional-sample) · The UI can show matching and retained versions, exclusions, star and pin status, retailer diversity, suggestions, display and pick order, signed savings, crossover points, held reasons, clock differences, quantities and unknown permissions. A postcode or network change cannot substitute a same-name reference. The [inventory](../test/plan-comparison.md#coverage-gaps-and-separate-checks) keeps interaction, editable scenarios, search, timeline rendering and usability for P12. Preserve prototype checks until replaced.

## National gaps

[National inventory](discovery/national.md) · 11,674 listings, 10,693 without captured detail, 214 recognised windows among 981 selected captures including pilots, 158 shared postcodes among 2,221 mentioned. Five exact extra reviews do not alter those denominators. No national prevalence or address coverage follows. Missing WA and NT sources, no recognised window in the TasNetworks sample and potentially limited regional Queensland retail choice require different follow-up. Verify Essential service labels and cross-border areas independently. Seven sample postcode mappings suffice to exercise selection and missing coverage. P11 still needs source rights, wider review, trusted release generation, refresh and rollback, and delivery measurements.
