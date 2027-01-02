# SA Power Networks coverage on 26 December 2026

Adelaide 5000 · [Reproduce the study](#reproduce-the-study) · [Frozen results](#what-could-a-home-compare) · [Expanded selection](#additional-dated-coverage) · [P9 acceptance](#regional-outcomes)

The study found 90 revisions with windows. Keep the 17 recurring examples fixed for historical comparisons. The expanded replay explains the other 73 separately. Neither run establishes battery permission or a metered bill.

| Decision to check | Evidence |
| --- | --- |
| Which circuit and version match? | [Revision ledger](revisions.md#revision-ledger), [daily additions](daily.md), [managed subscriptions](revisions.md#managed-subscription-review) |
| What remains after heating? | [Connection limit](charging.md#winter-charging-after-heating), [seasonal timers](charging.md#seasonal-aest-charging), [Amber](#amber-solar-sharer-and-winter-charging) |
| What if the feed omits or contradicts a limit? | [Dodo](solar-sharer.md#worked-dodo-solar-sharer-revisions), [daily resets](solar-sharer.md#consecutive-winter-days-on-agl), [missing volume](solar-sharer.md#zero-tiers-without-a-listed-volume) |
| Sell now or store for later? | [Spare solar](sales.md#when-to-sell-spare-solar), [linked charging](sales.md#free-charging-or-keeping-solar-for-evening-exports), [Flow revisions](sales.md#flow-sale-reviews) |

## Reproduce the study

Run from the repository root. The [tests](../../test/integration/audit/study.test.ts) and [Chromium worker check](../../test/worker/parity.mjs) use portable fixtures. The [offline replay](study.mjs) requires the original private `.enket/p8a3/capture.json` and its object store. Keep detailed JSON local.

```sh
mise exec -- node --test "test/integration/audit/*.test.ts" "src/home/*.test.ts" test/integration/offers/dodo.test.ts test/integration/offers/flow.test.ts
mise exec -- npm run test:browser
mise exec -- node audit/sapn/study.mjs
mise exec -- node audit/sapn/study.mjs --json
mise exec -- node audit/sapn/study.mjs --dated
```

The [loader](study.ts) checks the pinned manifest digest and reads only the accepted list pages and their SA Power Networks residential electricity details. It verifies object hashes and reconciles each detail with its listing. Rejected pagination attempts stay outside the sample. The original [private verification and report commands](../../TESTING.md#private-replays) provide an independent check.

Count once per endpoint and full plan ID. All **681** details included postcode 5000 and SA Power Networks with no postcode exclusion. At the collection start, `2026-12-26T05:17:18.132Z`, **57** had ended, including eight with windows. The [date check](study.ts) includes the start, excludes the end and accepts an absent end. Missing starts, malformed dates and reversed intervals stay outside the in-date count. The JSON accounts for each omitted record.

| Evidence | All details | Within listed dates |
| --- | ---: | ---: |
| Records | 681 | 624 |
| Timed zero import tier | 84 | 76 |
| Timed export | 27 | 27 |
| Both | 13 | 13 |
| Either | 98 | 90 |

Of 345 in-date time-of-use records, 86 have a window. The remaining four window records are Flow Power single-rate versions with timed exports. A single import price can still leave a reason to shift sales. A timed export can pay zero. A zero import tier can be capped or conditional. These historical figures measure recognised features before any household screen. They say nothing about current availability.

### Collection and filter observations

The original collection covered 76 directory endpoints and returned SAPN details from 27 brands, including 39 details normally deferred by collector selection v2. Origin and Red Energy repeated IDs across pages of 1,000. Retrying with 950 reconciled counts and unique IDs. Keep rejected attempts outside replay. All 71 Adelaide discovery hashes matched. Of the postcodes seen, 332 shared the full set and 5960 omitted 92 ENGIE records. The pilot remains scoped to 5000.

Across the 624 in date, 141 of 283 titles repeated within endpoint, brand and offer type. Even with Type 4 listed and no controlled load, 84 of 90 repeated titles spanned single-rate and time-of-use models. There were 285 records with controlled load, 330 with explicit eligibility, 74 with guaranteed discounts and 51 with conditional discounts. Of 345 time-of-use records, 37 had guaranteed and 32 had conditional discounts. Among the 86 with windows, ten had conditional discounts and none had guaranteed discounts, SENIOR_CARD or LOYALTY_MEMBER. OTHER can still carry membership restrictions such as AGL Velocity.

These are original collection observations. The window count misses Ezi Peak's conditional VPP dispatch because wholesale wording suppresses the export bands. Keep Momentum's two tiny positive prices distinct from zero. The [national study](../discovery/national.md) measures a different population.

## What could a home compare?

The measures overlap. Hardware, conditional splits, household examples, permissions and bills answer separate questions. A record counts once per measure, even with several bands or clocks.

| Measure | Of 624 in date | Of 90 with windows |
| --- | ---: | ---: |
| Exact P7 study | 3 | 3 |
| Independent hardware bound | 3 | 3 |
| Conditional volume split | 2 | 2 |
| Recurring P9 household example | 19 | 17 |
| Indicative summer net | 12 | 10 |
| Indicative winter net | 12 | 10 |
| Indicative annual net | 5 | 4 |
| Confirmed battery action permissions | 0 | 0 |
| Priced trace bills | 0 | 0 |

**P7** uses the [pilot home](pilot.ts) with 8 kW solar, 13.5 kWh usable and a Type 4 meter. Among the 90, 78 need confirmation and 12 are excluded by metering or market exposure. The [independent heating and export questions](windows.ts) apply only to the three pinned responses. The trace receives no billing terms.

**P9** uses [compareHome](../../src/home/README.md) with Balanced, 10 kW solar, 32 kWh usable and no corrections. The study start supplies the test catalogue time and the decision instant. Exact membership requires the [worked selection](../../test/fixtures/archived.ts), matching geography, endpoint, ID, revision timestamp and response digest from the pinned manifest. The replay checks the resulting amounts and holds against the portable examples. All nineteen still need eligibility confirmation. The first comparison leaves permissions unknown. In particular, Flow's sales remain visible here even though the P7 home declines market exposure.

| Worked versions with windows | What the household can see |
| --- | --- |
| SolarMax, ZEROHERO, FOUR4FREE and Origin Battery Earner, one general-use version each | Both seasonal nets and an annual estimate, subject to the [household assumptions](../../src/home/README.md). |
| ZEROHERO and FOUR4FREE with controlled load, plus two Origin circuits | General-use days only. Separate circuit consumption is missing from the annual comparison. |
| Two Dodo Solar Sharer versions | Both show general-use days in summer and winter. Retailer credit dates end within the example year. |
| Four OVO Free 4 versions | Conditional charging with a 24 kWh example. Stale retailer credit dates hold the seasonal and annual nets. |
| Flow 4Free and two Happy Hour versions | Conditional sales survive adjusted imports. Net costs stay unpriced. |

The other two examples have flat usage and no recognised window. AGL Standing Offer supplies seasonal and annual estimates. Future X Anytime supplies seasonal nets and ends within the example year. The [AGL Battery Rewards quote](../../src/home/recurring.md#agl-battery-rewards) has no archived revision and contributes to none of these counts.

**73 window records lack a recurring example in the frozen study.** In this study, “unmatched” refers to those 73, including the [dated examples](#additional-dated-coverage). Of these, 57 have only a timed zero tier, nine only timed exports and seven both. The [same shape check](../discovery/population.ts) as the earlier study finds 38 daily 24 kWh noon tiers and two weekend 15 kWh tiers. Another 24 have other import or combined patterns. Matching schedules cannot settle circuit scope, clocks, allowance resets, excess prices or battery rights. The JSON retains these records, their bands and the pilot screen even when the household result is null.

The [13/71 historical replay](coverage.md) keeps its original discovery population and decision instant. The two samples overlap. Never add their counts or interpret the difference as growth in the market.

### Coverage of all 73 unmatched records

The [replay](study.ts) counts **57 import only + 9 export only + 7 both = 73**. All have an investigation or an explicit hold. Of 64 with import windows, **60** have physical examples and **55** have conditional splits, including Amber's independent example. Five have conflicting hours. Two ENGIE subscriptions require a monthly balance and retailer control. Two excluded Flow records have independent export comparisons only. All **16** with timed exports have a one-kWh comparison. Five of the seven combined records also appear under resets or missing volumes. Count each record once per measure. The 17 worked window records, historical pilot screens, permissions and bill counts are unchanged.

## Additional dated coverage

Run `--dated` to measure the [dated and managed selections](../../test/fixtures/archived.ts) separately from the frozen results above. It uses only the pinned SA archive. The [driver](study.mjs) checks that every selected revision is in the 90, outside the recurring set and present in the household result. It compares the dated outcomes, availability, checks, meters, circuits, controlled-load block counts and charging windows with portable fixtures. Capture keys and unrelated prices differ.

See [P9 outcomes](#regional-outcomes) for totals. Count recurring and dated results as household examples. [FREELUNCH](revisions.md#freelunch-hours-review) and the [ENGIE SRE2 pair](charging.md#engie-sre2-hours-review) contribute physical examples with the free split held. [Managed subscriptions](revisions.md#managed-subscription-review) count as explained outcomes outside the examples. None of these additions establishes a seasonal or annual amount, a confirmed permission or a priced bill.

The driver runs all four first visits and reconciles **17 recurring + 71 dated + 2 managed = 90** by exact ID. Count the [nine discovery matches](coverage.md#nine-exact-matches-to-the-26-december-study) only once. See the [outcomes by action](#regional-outcomes) and [revision ledger](revisions.md#revision-ledger) for the breakdown.

- [Daily reviews](daily.md) cover circuit variants and [market hours conflicts](daily.md#market-noon-offers). The [paired tests](../../test/integration/offers/daily.test.ts) exercise both input orders, swapped circuits and GloBird’s exclusive expiry. Lumo SR adds a reference. SRCL, TUCL and the general-only GloBird, Alinta and Powershop additions change circuit choice without changing the refill.
- [ENGIE](charging.md#engie-sre2-hours-review) contributes eight timers with disputed free hours. [Amber](#amber-fixed-offer-in-the-household-comparison) has an independent fixed-price review.
- [EASYEV](sales.md#easyev-sale-timing) adds both circuits. [AGL and Origin](sales.md#linked-sale-reviews) add five sales, four with conditional refills. [Flow](sales.md#flow-sale-reviews) adds eight sale comparisons.

## Amber Solar Sharer and winter charging

**A household declining wholesale prices can consider this fixed standing offer.** Confirm the smart meter, opt-in and battery charging terms first. Set a local timer on the battery if supported. Amber supplies neither SmartShift nor its app on this plan, and the retailer pays zero for exports. The household would need another way to cover a winter shortfall.

### How dependable is the refill?

Repeat 12 and 13 June 2027 in Adelaide with a 32 kWh usable battery starting at its 2 kWh reserve, 10 kW inverter, 6 kW grid import limit and 95% efficiency each way. The house takes its share first. Assume 4.7 kW of demand from 11 am to 3 pm. Only the last three hours fall within the free period. Keep 8 kWh for the evening and 4 kWh overnight. Use stored solar and free charging only. These are conditional examples for general use, with no paid top-up or assumed permission.

| Each day | House imports in window | Solar into storage | Grid into storage | Demand still to cover later |
| --- | ---: | ---: | ---: | ---: |
| Battery only | 14.1 kWh | 0 | 3.9 kWh | 8.48025 kWh |
| 5 kW solar | 8.25 kWh | 1.95 kWh | 9.75 kWh | 1.44075 kWh |
| 10 kW solar | 2.4 kWh | 3.9 kWh | 9.3964 kWh | 0 |

The connection can import at most 18 kWh in three hours. Without solar, heating leaves (6 − 4.7) × 3 = 3.9 kWh for charging and **6 kWh of the daily allowance goes unused**. The refill delivers 3.51975 kWh later each day. The remaining 8.48025 kWh would need other supply or less demand. A larger battery alone cannot close that gap.

Without solar, covering 12 kWh later requires 12 ÷ 0.95² ≈ 13.2964 kWh into the battery. A steady **1.56 kW** house load in the window leaves enough room. At **1.57 kW** the home falls short by 0.005775 kWh. That boundary illustrates the effect of moving loads, with no allowance for real-world variability. With 10 kW of panels the example June generation suffices. On two sunless days the same system would face the battery-only result. The [two-day calculation](../../src/home/midday.ts) reports each day's gap against the full 12 kWh after stored solar and grid charging losses, even if the battery or inverter is small. [Portable checks](../../test/integration/audit/amber.test.ts).

### Evidence for AMB1127898SRE1@EME

Checked 27 December 2026. [Amber’s fact sheet index](https://www.amber.com.au/factsheets/factsheets) links the SA Power Networks Solar Sharer standing offer by base ID. The current [Energy Made Easy product data](https://www.aer.gov.au/energy-product-reference-data) matched the archived listing field for field and the detail byte for byte using endpoint `amber`, list v1 and detail v3. The [private study](amber.ts) pins the full ID, endpoint, distributor, timestamp and digest. The residential electricity standing revision was updated at `2026-07-01T23:27:23.537Z`, starts at `2026-07-02T00:00:00.000Z` and lists no end.

- **Exposure** · The [original classifier](../../src/interpret/rules.ts) withholds both directions as wholesale at `/brand`. That makes the structured zero tier `verify` and triggers the owner's market veto. Preserve the pilot result. On this exact revision `isFixed` is true and the variation excludes wholesale access. [Amber’s FAQ](https://help.amber.com.au/hc/en-us/articles/47020992588045-Solar-Sharer-3-free-hours-vs-Amber-s-wholesale-offer-what-you-need-to-know) confirms fixed usage rates without wholesale pass-through, no subscription or SmartShift and zero retailer credit. An excess usage charge does not imply market exposure. No wholesale simulation or brand-wide change.
- **Hours and cap** · Both dates fall within the [2026–27 determination](solar-sharer.md#regulated-solar-sharer-evidence). The LOCAL general-use bands join with an inclusive 14:59 end. The first 24 kWh from noon to 3 pm each day are free. Amber confirms the cap and charges above it. Preserve the source P1D, 0.00 and 0.178756 AUD/kWh excess separately from the flat zero retailer credit. No bill or tax conversion. Recheck after 30 June 2027.
- **Access** · The source lists Type 0 only, excluding the Type 4 pilot independently. [Electricity Retail Code section 11](https://www.legislation.gov.au/F2019L00530/2026-08-08/2026-08-08/text/original/epub/OEBPS/document_1/document_1.html) and Amber describe smart-meter access and affirmative enrolment. Keep the mismatch for verification without remapping meter codes or assuming eligibility. Confirm the applicable tariff, ability to schedule and grid charging rights. The API lists monthly billing while Amber describes quarterly billing for Solar Sharer. Leave billing frequency open.
- **Scope** · The [collector](../../src/ingest/source.ts) still defers Amber. This check uses the separate SA study. A new response needs a fresh review. It supplies no catalogue correction, automatic shortlist entry or pricing approval.

### Amber fixed offer in the household comparison

**Evidence review** · Rechecked on 28 December 2026, about a minute including the pre-change probe. The [sources above](#evidence-for-amb1127898sre1eme) still identify the SA standing offer, fixed usage prices, zero retailer credit, opt-in and loss of automation. Checked sections 11 and 11A of the Electricity Retail Code and table 10.1 of the [2026–27 determination](solar-sharer.md#regulated-solar-sharer-evidence). The current Energy Made Easy v1 listing matched the archived entry after parsing. The v3 detail matched byte for byte. The archived listing and detail agreed on all listing fields, including SAPN coverage for 5000. The API’s trailing brand space is trimmed by the existing parser. Neither the meter nor billing discrepancy is resolved.

The single July–June general-use schedule has four P1D bands, no separate circuit and no incentive. The flat P1Y retailer entry lists $0.00/kWh with no volume threshold or dates. Direct debit is the only listed payment option. Check dishonour, connection and disconnection fees. Optional GreenPower is outside the example. The source prices retain their original precision. Recheck the full capture and retailer terms on refresh.

**Engineering** · At `e23d843` the daily endpoint list rejected Amber and the [historical interpretation](../../src/interpret/rules.ts) withheld both schedules. The [exact revision](../../src/home/daily.ts) now permits a separate fixed-price review. [Projection](../../src/ingest/daily.ts) requires the historical brand screen in both directions and checks the fixed flag, full variation, credit structure, billing and payment fields. It checks the raw import schedule using the existing daily rules. The reviewed digest is supplied separately for pricing and the allowance. The [expanded replay](study.mjs) uses the [archive review](amber.ts) and cross-checks both days against the independent audit. [Portable inputs](../../test/fixtures/offers/solar-sharer.ts) have their own digest.

One exact reference, one new explanation of exposure and effort, no new timer or calculation. The [worker](../../src/home/catalogue.ts) rejects a substituted meter, inconsistent credit or split without a pricing review. See [withdrawal behaviour](../../src/home/dated.md#amber-fixed-standing). The pilot exclusion, automatic collection policy and two frozen selections are unchanged. About 70 seconds through the first expanded replay and another three minutes through checks and review, excluding documentation and commit.

## Regional outcomes

**[P9 acceptance](../../ROADMAP.md#earlier-foundations) · 28 December 2026 · `84b563a`**

A household can inspect every Adelaide window reference, including an offer it cannot price. A second network changes both the timer and the solar competing for a refill. Nationwide publication, managed corrections and the production interface are separate milestones.

[Study replay](#reproduce-the-study) · 681 captured, 624 in date, 90 with windows on 26 December. Count 76 timed imports plus 27 timed exports less 13 overlaps. The [expanded replay](study.mjs) reconciles the sorted IDs, capture identity, updates and reduced results. **90 visible, 88 worked, two unsupported, zero missing.**

| Primary household result | Revisions | Decision boundary |
| --- | ---: | --- |
| Recurring | 17 | Ten with both seasonal general-use nets, four with annual estimates in the uncorrected study. Exact circuit references can lack whole-home savings. |
| Charging | 47 | 43 indicative first-tier splits including 22 reviewed two-day examples. Four FREELUNCH conflicts retain physical limits only. |
| Seasonal timers | 8 | Physical limits only. Keep ENGIE's hours conflict and four home-business checks. |
| Surplus sale dates | 3 | Compare covered slots. Keep gaps and check direct and stored export rights separately. |
| Linked charging and sales | 5 | Five spare sales, four conditional refills. One timer conflict. No double use of solar. |
| Flow sales | 8 | Balance comparisons only. Preserve access exclusions, closures, exposure vetoes and unpriced imports. |
| Managed subscriptions | 2 | Explain control and monthly limits. No independent dispatch or annual estimate. |

Of the 73 outside recurring, 64 have timed imports. The [audit](#what-could-a-home-compare) has physical examples on 60/64, conditional splits on 55/64 and sale examples on 16/16 timed exports. The **household API** retains those 60 physical examples and 16 sale comparisons but only **47/64** conditional imports. The eight hypothetical ENGIE splits stay out. Of all 90, the older independent hardware study covers three and conditionally allocates two. **0/90** confirm household battery permissions and **0/90** price metered bills. A new circuit can change which version to check without adding a new timer.

The [earlier discovery study](coverage.md) retains 13/71, four recurring and nine dated. The nine exact matches are included once in the 90. The portable 92 add two ordinary recurring offers. The supplementary quote and credit experiment have separate provenance.

### Household decisions

[Four Adelaide journeys](../../test/historical-comparisons.md#p9-household-api-mapping) · With test inputs the four homes get 9/6, 6/4, 5/4 and 4/4 suggestions/comparable estimates. The battery-only winter choice reverses with strategy. The solar-only correction changes the version. The 10 kW and 32 kWh home can favour the quote over SolarMax by $1.89 per year, subject to credit, clock and sale assumptions. Dodo expiry and the prototype differences remain explicit. No simulation is required.

[Regional journeys](../../test/historical-comparisons.md#regional-household-mapping) · Keep a single daily entitlement across Ausgrid seasons. Compare the 11 am start with noon. Respect the separate Victorian standing period despite missing units. Withhold the disputed market split. Show when Brisbane solar removes grid room. These are dated examples only. The [SA evidence review](solar-sharer.md#regulated-solar-sharer-evidence) preserves additional retailer benefits separately from the regulatory floor. No eligibility follows from the examples.

### Verification

On the implementation through `84b563a` with Node 26.15.1 and locked dependencies, `check`, `test:coverage` (1,211 tests, 99.29% lines, 97.43% branches) and `review:readability` passed. The 800 home and catalogue tests passed in UTC, Adelaide, Brisbane, Melbourne and Sydney with seed 47. [Required checks](../../TESTING.md#running-the-checks) include independent dispatch and settlement, refresh, conflicting source, permission, withdrawal and threshold cases.

The Chromium parity harness matched 169 household comparisons, 24 regional visits and 15 regional timer days offline, plus validation failures and existing research checks. The phone and desktop plan comparison and separate prototype credit experiment passed. Browser sandboxing stayed enabled. All [seven private replays](../../TESTING.md#private-replays), discovery summary, original P8a.3 verification, report diff, expanded check and historical Free 4 prototype probe passed. Five live detail responses matched the discovery bytes during the [regional review](../discovery/regional.md).

The [selection refactor](../../src/home/selection.ts) preserved complete outputs for the same 169 comparisons and 15 timer days. Reviewed the new exports, date boundaries, non-null assertions and validation branches. The active-season lookup requires exactly one match. A region can default only to a single independently verified candidate. Explicit dates, missing units and eligibility are checked through archive and integration mappings. The underlying clock, physical limits and split rules have focused tests. See [local measurements](../discovery/regional.md#local-performance) for the limits of this comparison.

### Consumer API

[Regional contract](../../src/home/regional.md#static-regional-sample) · The UI can show matching and retained versions, exclusions, star and pin status, retailer diversity, suggestions, display and pick order, signed savings, crossover points, held reasons, clock differences, quantities and unknown permissions. A postcode or network change cannot substitute a same-name reference. The [inventory](../../test/plan-comparison.md#coverage-gaps-and-separate-checks) keeps interaction, editable scenarios, search, timeline rendering and usability for P12. Preserve prototype checks until replaced.

### National gaps

[National inventory](../discovery/national.md) · 11,674 listings, 10,693 without captured detail, 214 recognised windows among 981 selected captures including pilots, 158 shared postcodes among 2,221 mentioned. Five exact extra reviews do not alter those denominators. No national prevalence or address coverage follows. Missing WA and NT sources, no recognised window in the TasNetworks sample and potentially limited regional Queensland retail choice require different follow-up. Verify Essential service labels and cross-border areas independently. Seven sample postcode mappings suffice to exercise selection and missing coverage. See [P11c](../regional/tariffs.md) for the subsequent sample.
