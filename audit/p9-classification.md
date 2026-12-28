# P9 · What it takes to compare 90 South Australian window offers

**Historical classification at `b675c61`.** The ledger records the original 90 without reclassifying later additions. The [lookup change](p9-review.md#daily-revision-migration) and three [measured additions](sapn/study.md#review-effort-for-daily-additions) are complete. See [current priorities](../ROADMAP.md#p9-delivery-order) before using the estimates below.

**Before adding whole groups, make sure the household can see the conditions.** Three unselected Flow plans passed the catalogue builder while losing the specific EV requirement. The [access review](#flow-access-review) now protects those conditions. All three remain outside the worked selection.

Without solar, heating at 4.7 kW on a 6 kW connection leaves just **3.9 kWh** for charging over three hours. Across 38 noon offers the arithmetic is the same. What changes is which circuit qualifies, when to start the timer and whether the household can rely on the allowance at all. Reuse the calculation and review those conditions separately.

The frozen December 2026 evidence grants no approval and makes no claim about current offers. [Reproduction and checks](#reproduction-and-checks) · [Sequence](#recommended-sequence) · [All 19 priorities](#review-of-the-19-priorities).

## How much is already possible?

Each row below counts **revisions**, once each. Import means a recognised timed zero tier. Export means a recognised timed export, which can pay zero.

| Primary work for the household question | Import only | Export only | Both | Total |
| --- | ---: | ---: | ---: | ---: |
| Already in the recurring comparison | 6 | 5 | 6 | 17 |
| Already in dated examples | 8 | 1 | 0 | 9 |
| Reviewed data and tests after the lookup change | 5 | 0 | 0 | 5 |
| Small change to inputs, checks or results | 30 | 8 | 2 | 40 |
| New comparison of alternative actions | 8 | 0 | 4 | 12 |
| Conflicting hours require more evidence | 4 | 0 | 1 | 5 |
| Leave the calculation unsupported | 2 | 0 | 0 | 2 |
| **In-date windows** | **63** | **14** | **13** | **90** |

- **26 had a household answer at classification.** Only ten have both seasonal nets and four have an indicative annual amount for the default home. The nine dated examples contribute none. The [study](sapn/study.md#what-could-a-home-compare) counts recurring results in `household`. Its other 73 include all nine [exact discovery matches](sapn/coverage.md#nine-exact-matches-to-the-26-december-study). Matching the two selections leaves **64** outside both.
- **45 of the 64 can reuse an existing household question.** Five were candidates for data-only additions. The other 40 need some code. These variations change a parameter, an access check or which facts reach the calculation. It can still take careful work to admit the evidence safely. Each requires an individual review.
- **12 need two new comparisons in the household interface.** Compare two timer strategies over changing dates, or decide whether to free up solar for sale while protecting later demand. Both already have calculation helpers exercised by the audit. The existing battery model is sufficient for these examples. A single June refill would be easier on all twelve and would miss the decision that distinguishes them.
- **Five conflicts and two managed plans** still deserve a place in the results. The five are the only conflicts that prevent the chosen comparison under the study's assumptions. Missing evidence elsewhere is recorded alongside each group. Across all 90, the study confirmed no battery action permissions and priced no bills from meter readings.

### Counting decisions

Use the first useful question demonstrated for each group, without requiring a total bill. Count a supported recurring or dated answer first even if other questions remain. For the rest, keep a managed subscription outside independent scheduling. Give an unresolved conflict priority when it stops the target comparison. Otherwise count a new choice between actions before considering a parameter change or a data-only addition.

For mixed offers, ask whether a refill can release solar for sale where the study supports testing that link. Count the disputed AGL timer once under evidence. Keep its independent sale. On the two excluded Flow versions only the already-spare sale is supported by the study. Count those under variations, with the refill held. An alternative classification by arithmetic alone would move all twelve new comparisons into reuse. That would hide the work needed to choose dates, enforce mutually exclusive actions and explain the results for the actual request.

The 73 outside the recurring selection split **57 import only + 9 export only + 7 both**. The audit found physical examples on 60 of their 64 imports, conditional splits on 55 and separate sale examples for all 16 exports. Removing eight dated imports and one dated export leaves **49 + 8 + 7 = 64** records, with 52 physical examples, 47 splits and 15 sale examples. The two counts of 64 describe different sets. Audit calculations alone never confer catalogue membership.

## Revision ledger

Each ID in the tables below takes the common `@EME` suffix. In the pinned study the endpoint and full ID select exactly one update and digest. Each appears in just one ledger row. Keep the suffix, timestamp, source digest, network, postcode and effective bounds in any real selection. The grouping is for review only. A controlled load is a separate circuit, often used for hot water. P1D and P1Y are daily and yearly period fields in the feed. They can disagree with reviewed terms. Separate controlled loads remain outside general-use estimates.

### Already answered · 17 recurring and nine dated

[Recurring examples](../src/home/README.md) use Balanced with 10 kW solar and 32 kWh usable, without corrections. A seasonal net covers general use. Only the four specifically marked annual versions have annual estimates. [Dated results](../src/home/dated.ts) answer a particular day or sale and stay outside recurring suggestions.

| Answer | Endpoint and IDs | What a household can compare and what could change it |
| --- | --- | --- |
| Recurring · 4 | ovo-energy · OVO704473MRE26 OVO704474MRE26 OVO704475MRE26 OVO704476MRE26 | Free 4 refill under a 24 kWh hypothesis. Stale retailer credit dates hold both nets for this home. The battery-only winter pick still changes with strategy. Keep the credit experiment separate. |
| Recurring · 2 | dodo · DOD1110329SRE1 DOD1212809SRE1 | Noon heating and paid top-up, both seasons. Credit expires within the year. The controlled version lacks a listed volume and excess price but has a reviewed minimum. |
| Recurring · 1 | covau · COV1117616MRE3 | SolarMax has an annual estimate. Clock choice can reverse the comparison with ZEROHERO. Check resets and export tiers. |
| Recurring · 2 | globird · GLO1127666MRE2 GLO1127667MRE2 | ZEROHERO has an annual estimate on the first version only. Keep optional VPP, daily versus 28-day limits, inclusive credit and low-import reward separate. |
| Recurring · 2 | globird · GLO1221670MRE1 GLO1221671MRE1 | FOUR4FREE has an annual estimate on the first version only. Payment choices can reverse the result. Check discount stacking, daytime gap and export reset. |
| Recurring · 3 | origin · ORI1214874MRE1 ORI1206310MRE1 ORI1214875MRE1 | Battery Earner has an annual estimate on the first version only. Only 6 of 8 evening kWh justify a paid refill. Check export access and the other two circuits. |
| Recurring · 3 | flow-power · FP11199378MRE1 FP11199047MRE2 FP11199048MRE2 | 4Free refill versus Happy Hour sales, with conditional tier order. Adjusted imports hold all nets. Check equipment and enrolment. |
| Dated · 2 | radian · IOR1219569MRE1 IOR1219570MRE1 | Weekend only. Saturday heating exhausts 15 kWh, lighter demand leaves 11 kWh, Monday has no window. Check Type 4 and tariff. |
| Dated · 2 | alinta · ALI1138361SRE2 and powershop · PSH1221650SRE1 | June noon refill, three timed blocks versus one separate block. Verify smart meter, network and qualifications. |
| Dated · 2 | future-x · FXP1125577SRE1 and globird · GLO1128317SRE2 | June noon refill. Both have an exclusive June end. GloBird lists Type 4 and a separate circuit. |
| Dated · 1 | lumo · LUM1116702SRE3 | Noon refill subject to meter clock, primary load and reasonable use. |
| Dated · 1 | covau · COV1117999SRE1 | Fixed AEST gives 11:30–14:30 in June instead of local noon. Confirm clock before programming. |
| Dated · 1 | covau · COV1117615MRE3 | EVMax, one spare kWh at 16:00. Waiting until 20:30 gains 1.805¢ in January and loses 0.195¢ in June under AEST. Check surplus and sale rights. |

The **19 worked archived versions** also include two flat offers, AGL Standing Offer and Future X Anytime. Neither qualifies here. The separate AGL Battery Rewards quote has no archive identity. The [earlier 13/71](sapn/coverage.md) has four recurring and nine dated windows. Its geography count has no date filter. Never add the two studies.

### Same noon calculation · 32 remaining of 38

The [daily parser](../src/ingest/daily.ts) and [private builder](../src/ingest/catalogue.ts) answer different questions. I checked all 38. Across 14 endpoints all have the same four P1D general-use band shapes, with a 24 kWh first block and an excess price equal to that revision's shoulder price. Prices, clocks and access terms vary. At `b675c61`, six of 38 built, five more failed at the [exact catalogue check](../src/home/catalogue.ts), two failed on timed controlled loads, 14 failed the endpoint list and 11 failed the product gate (ten market and one Flow standing). The last 27 split into **23 variations and four evidence holds**.

For the following groups the target is a conditional June refill after heating, assuming a fresh shared tier and household use first. Unless noted, the audit can show the split. No claim of a regulated minimum follows. A 32 kWh battery cannot overcome the connection limit. With solar, the same June load leaves about 9.3964 kWh of useful grid refill after 3.9 kWh of solar charging. [Assumptions and independent quantities](sapn/study.md#winter-charging-after-heating).

| Work | Endpoint and IDs | Smallest change or evidence needed |
| --- | --- | --- |
| Data · 1 | lumo · LUM1116704SRE3 | Same general-only profile as the existing Lumo. Check the reference tariff, meter clock, network, primary load and reasonable use independently. |
| Data · 1 | lumo · LUM1116703SRE3 | One separate single-rate block. Keep it out of the primary-load allowance and check access. |
| Data · 1 | alinta · ALI1138360SRE2 | General only, unlike the three-block neighbour. Retain smart-meter, tariff, contract and qualification checks. |
| Data · 1 | globird · GLO1128316SRE2 | General only, same Type 4 and expiry checks, no controlled-load warning. |
| Data · 1 | powershop · PSH1221614SRE1 | General only. Verify smart meter, tariff and qualifications independently of the controlled standing version. |
| Variation · 2 | lumo · LUM1116705SRE3 and covau · COV1165753SRE1 | Validate three timed blocks on these exact revisions. The original parser expected single-rate blocks at both endpoints. See [timed Lumo](sapn/study.md#timed-lumo-controlled-load). Retain Lumo's conditions and CovaU's AEST. |
| Variation · 2 | 1st-energy · 1ST1123336SRE1 1ST1166240SRE1 | [Standing pair](sapn/study.md#1st-energy-standing-pair) added with Type 4/4a and a conditional shared reset. Check the single-rate block’s dates on 1ST1166240SRE1. |
| Variation · 2 | diamond · DIA1122061SRE2 DIA1122062SRE2 | New standing endpoint. Check daily wording, ordered meter list, July expiry and optional circuit. |
| Variation · 2 | energyaustralia · ENE1147744SRE3 ENE1147745SRE3 | Smart meter, separate incentive to review and zero or three timed blocks. Do not discard the incentive to fit the parser. |
| Variation · 4 | red-energy · RED1116698SRE3 RED1116701SRE3 RED1116700SRE3 RED1116699SRE3 | Two general, one single-rate and one timed controlled-load version. Check each primary-load condition, reasonable use and daylight-saving meter qualification. |
| Variation · 2 | sumo-power · SUM1125533SRE3 SUM1125536SRE4 | New standing endpoint with fixed AEST and smart meter, including a three-block version. Verify actual timer. |
| Variation · 2 | tango · TAN1128312SRE2 TAN1128313SRE2 | Preserve the OTHER opt-in and meter condition. Show the structured AEST hypothesis with the local adjustment caveat. Confirm clock before relying on it. |
| Variation · 1 | flow-power · FP11199353SRE1 | Admit a specific published standing schedule with Type 4 and June expiry. The builder currently routes Flow to adjusted products. Keep this case separate. |
| Variation · 2 | diamond · DIA1122059MRE2 DIA1122060MRE2 | Daylight market terms, both circuits. Verify applicable tariff and daily wording separately from Diamond standing. |
| Variation · 2 | kogan · KOG1221648MRE1 KOG1221651MRE1 | Smart-meter market pair. Preserve market class despite SRE in the IDs and Solar Sharer in the titles. |
| Variation · 2 | powershop · PSH1221610MRE1 PSH1221649MRE1 | Both give a split through the parser alone. Admit only as separately reviewed market terms. No standing inheritance. |
| Evidence · 4 | globird · GLO1176090MRE2 GLO1176091MRE2 GLO1176090MRE3 GLO1176091MRE3 | FREELUNCH market offers. The MRE2 incentives start at 11 pm and MRE3 at 11 am against structured noon. Keep labelled physical limits only. Seek revision-specific SA hours, reset and circuit scope before a split. |

**Why Lumo is a good test and a poor measure of household progress.** The two general Lumo versions have identical archived electricity contract fields. Their parsed details and listings differ only in ID, display name and update. Even endpoint plus circuit count would collide. The second ID matters for finding an exact reference. It adds no new timer. The subsequent [GloBird addition](sapn/study.md#review-effort-for-daily-additions) gave a home without controlled load a new circuit choice.

### Other charging questions · 17

| Work | Endpoint and IDs | Smallest change or evidence needed |
| --- | --- | --- |
| Variation · 3 | agl · AGL1123054SRE3 AGL1175154SRE3 AGL1175153SRE3 | [Solar Sharer](sapn/study.md#consecutive-winter-days-on-agl) across general, single and timed circuits. Project the reviewed daily minimum separately from P1Y. Repeat the refill on two days. Missing export terms on two versions supply no zero price. |
| Variation · 2 | ovo-energy · OVO1110158SRE3 OVO1110157SRE3 | [Standing pair](sapn/study.md#which-revisions-are-regulated) without listed volume or excess price. Show the reviewed minimum only. Flag expired controlled-load dates on the second and check smart metering. |
| Variation · 1 | origin · ORI1139976SRE4 | [Standing example](sapn/study.md#origin-standing-excess-rate) added. Keep P1Y with no volume, the reviewed daily allowance and the Solar Soak price distinct. Keep Battery Earner and Battery Charge independent. |
| Variation · 1 | amber · AMB1127898SRE1 | [Fixed standing case](sapn/study.md#amber-solar-sharer-and-winter-charging). Scope the exposure finding to this revision. Show a self-set timer, no SmartShift and zero retailer credit. Retain Type 0 versus smart-meter conflict, opt-in and billing checks. |
| New comparison · 4 | engie · ENG1118352SRE2 ENG1118351SRE2 ENG1118353SRE1 ENG1118354SRE1 | [Seasonal timer](sapn/study.md#seasonal-aest-charging) for general use, with and without controlled load. Compare following the active AEST band with one common local timer. Check smart meter, daily reset and overnight rollover. |
| New comparison · 4 | engie · ENG1118357SRE2 ENG1118358SRE2 ENG1118355SRE3 ENG1118356SRE3 | Same timer decision, restricted to home business customers. Retain that restriction before any suggestion. |
| Unsupported · 2 | engie · ENG1230062MRE1 ENG1230061MRE1 | [Battery Set and Forget Extra](sapn/study.md#which-revisions-are-regulated). Show subscription, required VPP and retailer control, carry-forward and reserve questions. Respect vetoes. Three zero bands do not give the owner a free timer. |

**Separate what was listed from what applies.** The six [AGL, OVO and Origin reviews](sapn/solar-sharer.ts) and [Amber review](sapn/amber.ts) support the existing [2026–27 rule](../src/home/solar-sharer.ts) within their exact scope. A listed-only daily split requires P1D, a volume and an excess price. The [AGL and OVO additions](sapn/study.md#reviewed-agl-and-ovo-allowances) reuse the effective allowance and [two-day calculation](../src/home/midday.ts) through a distinct reviewed basis. Preserve source fields, apply the rule on each example date, respect any verified higher benefit and withhold uncovered excess. Leave unrelated standing and market rows untouched. The battery-only AGL example delivers 7.0395 kWh over two days. Amber illustrates why accepting a fixed plan can coexist with unresolved meter access. Its historical brand veto remains in the audit.

**Is changing a timer worth the trouble?** [The audit](sapn/seasonal.ts) picks exactly one active band on each of twelve dates and checks the daytime joins. The household result needs to compare schedules across contract season changes and Adelaide daylight saving. Reuse `middayCharging` with the timer limiting only the battery. At 4.7 kW heating, following the window allows 7.55 kWh in versus 3.9 with a fixed 11:30–14:30 timer. With 10 kW solar the shorter timer suffices in June and July but misses all 3 kWh in May and August. A household might change the timer only in those months. Keep this conditional on the listed four-hour windows. Check how any regulated local period interacts with the retailer benefit. A six-hour overnight overlap in May and gap in October under the starting-day convention block pricing those days.

The two subscriptions would require an opening monthly balance, carry and anniversary rules, usage including retailer charging, equipment eligibility and an assumption about retailer dispatch. Even a willing owner cannot specify that dispatch here. Leave amounts and independent charging actions out of scope. Explain what giving up control means.

### Sale timing and competing uses of solar · 15

| Work | Endpoint and IDs | Smallest change or evidence needed |
| --- | --- | --- |
| Variation · 2 | globird · GLO1221660MRE1 GLO1221661MRE1 | EASYEV. Compare the two covered local slots on both circuits. Check EV access at home and smart meter. Preserve 960 missing minutes. Only the separate noon example uses the reviewed outside-hours wording. |
| Variation · 2 | flow-power · FP11199031MRE2 FP11199034MRE2 | Happy Hour, single and time of use. Conditional sale after earlier exports. Historical comparison only, closed to new customers in the review. Type 0 excludes the pilot, purchases unresolved. |
| Variation · 2 | flow-power · FP11199061MRE2 FP11199062MRE2 | Happy Hour Battery + Solar + EV, both usage types. Same closure. Preserve EV and equipment checks and the pilot veto on adjusted purchases. |
| Variation · 2 | flow-power · FP11215332MRE1 FP11215331MRE1 | Happy Hour Plus, both usage types. Higher first tier. Keep Type 0 discrepancy, trial join-by date, possible two-way charge and prior enrolment assumption visible. |
| Variation · 1 | flow-power · FP11199364MRE1 | 4Free. Separate sale with the 20¢ then 5¢ tiers. Type 0 exclusion, unresolved purchases and unverified zero tier. No linked refill. |
| Variation · 1 | flow-power · FP11199377MRE1 | 4Free EV. Same sale, EV and equipment requirements, adjusted import veto. Keep hourly limits separate from the total. No linked refill. |
| Evidence · 1 | agl · AGL1175228MRE2 | Three for Free. Resolve 11:00–14:00 versus noon–15:00 for this exact market version. Keep the structured physical example and independent 15¢ evening sale. Hold the split and linked sale. |
| New comparison · 2 | agl · AGL1175233MRE2 AGL1175234MRE3 | Three for Free. Test keeping or selling the morning kWh under conditional noon hours. Check tariff, controlled circuits, generator and per-phase limits. No transfer from standing terms. |
| New comparison · 2 | origin · ORI1202136MRE1 ORI1202137MRE2 | Battery Charge. Same choice with 28 kWh from 11:00 and a separate billing-period export balance. Check net metering, government credit, export setup, disputed outside rate and excess rate. |

**When the energy is already spare**, reuse [the one-kWh sale](../src/home/surplus.ts). On EASYEV both 16:00 and 20:30 pay 2¢, so conversion loses 0.195¢ even in January. The gap need never be filled to answer this. For Flow pass explicit remaining balances to the existing tier calculation. After 14.5 kWh of qualifying exports the next 0.9025 kWh spans two prices. On Happy Hour, 0.5 × 35¢ + 0.4025 × 10¢ = 21.525¢. After 15 kWh, Happy Hour and Plus both give 9.025¢. Preserve overlapping bands, mixed P1D/P1Y fields where present and the reviewed successive-rate assumption. Unknown balances warrant scenarios. These are [conditional credits](sapn/study.md#when-to-sell-spare-solar), never whole-plan savings or a way around exclusions.

**A successful build can lose a restriction.** I tried the eight unselected Flow sale records with the corresponding existing family, exact scope and no tier-order decision. Five lacked the eligibility array required by the equipment check. All three EV records built. Each carries the EV condition under OTHER. [requiresSystems](../src/ingest/windows.ts) checks for three required codes and [adjustedTerms](../src/ingest/adjusted.ts) projects just solar, battery and smart meter. [compareHome](../src/home/compare.ts) returned a generic other-conditions check and needs-confirmation, with no EV-specific check. None is in the worked selection. Require an explicit access condition before admitting them. A named restriction can change the shortlist even if the credit is identical. Keep the historical exclusions and the separate import questions, including 8 kWh per hour without carry versus 32 kWh total.

**When the energy is needed at home**, [the linked choice](sapn/study.md#free-charging-or-keeping-solar-for-evening-exports) changes the answer. Keeping all the morning solar requires 9.3964 kWh of grid refill with 10 kW solar. Selling one solar kWh now or storing it for sale requires 10.3964 kWh for home use. At 5 kW the AGL home is already 1.44075 kWh short. Origin's extra hour covers the diversion. At 10 kW with 15 kWh usable there is room for direct sale but too little storage to wait. Reuse [juneDiversion](../src/home/midday.ts) and the [sale cases](sapn/combined.ts) as alternatives under one revision. Enforce reserve, inverter limits, prior load, willingness and separate rights. Never sell the grid refill or sum alternative gains.

For Origin the 10 kWh per day average applies across the bill. With the peak allowance exhausted and a hypothetical 3¢ tail, waiting returns 2.7075¢. That beats 2¢ now and loses to 3¢ now. Show both readings pending exact terms. No price choice or midnight reset is justified. A real running billing balance would be new work beyond this sensitivity. Likewise, linking either Flow refill to exports would need evidence and hourly feasibility first.

## Flow access review

**Evidence rechecked on 27 December 2026.** At `99238c2`, I replayed the pinned study at `2026-12-26T05:17:18.132Z` and inspected six eligibility arrays. The three worked versions shared the same estimate wording without an EV condition. The other three shared an explicit EV requirement followed by an estimate in the same OTHER description. Driving distance and assumed system sizes do not set access thresholds. With the exact scope and no evening order, all three built with only solar, battery and smart meter in `requires`. A first visit returned `other-conditions` and no EV check. The [reduced cases](../test/integration/home/flow.test.ts) also failed before the fix.

| Revision outside selection | What the household needs to know |
| --- | --- |
| FP11199061MRE2@EME and FP11199062MRE2@EME | Both [Happy Hour EV tariffs](sapn/study.md#when-to-sell-spare-solar) require an EV. The earlier retailer review found them closed to new customers. Keep them for historical comparisons only. |
| FP11199377MRE1@EME | [4Free EV](sapn/study.md#free-charging-or-keeping-solar-for-evening-exports) requires an EV. Enrolment remains unconfirmed. The 8 kWh hourly and 32 kWh total limits remain distinct. |

**Engineering.** The private selection supplies reviewed additional requirements and a fixed SHA-256 of the [canonical](../src/ingest/store.ts) complete eligibility array. [Projection](../src/ingest/adjusted.ts) rejects missing reviews, extra codes and changed evidence, even with a valid fresh capture digest. Array order matters, so reordering also requires review. The [worker](../src/home/catalogue.ts) checks the exact endpoint, ID, update, family, usage and requirements in the fixed Adelaide region. Only requirement codes cross the boundary. The [household checks](../src/home/README.md#flow-power) leave permissions unknown, adjusted purchases held and evening bands visible. No new pricing, questionnaire or catalogue membership follows.

**Replay.** From the repository root run `mise exec -- node --test test/integration/home/flow.test.ts` with no archive needed. With the private study, `mise exec -- node audit/sapn/study.mjs --json` now probes the three outside the counts, using separate pins from the synthetic fixtures. The historical market veto remains in force. No live terms were checked.

## Listing agreement

**Could a battery household still choose Free 4 after expiry?** At `3eab1a8`, the [portable case](../test/integration/ingest/catalogue.test.ts) for OVO704473MRE26@EME returned an indicative $1,316.1560071 at `2026-12-26T05:17:00Z` with the test credit correction. Setting only the listing end to `2026-11-30T00:00:00Z` left both the estimate and catalogue ID unchanged. The detail supplied no end. This was a synthetic refresh. No retailer evidence or membership changed.

The [private builder](../src/home/README.md#private-build) now rejects that selection with `Missing detail effectiveTo`. Two different ends also stop the build, even if both are in the future. If both sources give the November end, the household can still replay an earlier comparison. The end falls within the example year, so the annual amount is held and the winter comparison remains available until the last millisecond. At expiry the revision leaves both the results and suggestions.

**Scope.** Daily, EVMax and Dodo now share the same checks as Free 4 and Radian. A mismatched Dodo listing previously withheld only the regulated minimum. It now prevents selection because even the offer's availability or class could be wrong. With agreement, a missing or changed review digest still withholds just that authority. Keep the [study check](sapn/study.ts) and [historical join](sapn/historical.ts) independent. Exact comparison also flags reordered geography arrays or differently written instants for review.

## Lumo incentive review

**Can the battery use the remaining free tier?** At `d1c0309`, appending “Battery charging is excluded.” to the [reduced incentive](../test/fixtures/offers/daily.ts) and rebuilding with `createCatalogue` still gave `firstChargeKWh: "3.9"` on Monday 14 June 2027 for both TU and SR. The [wording check](../src/ingest/daily.ts) still found all five phrases. The new capture digest passed integrity checks. This was a synthetic change, with no finding about current retailer terms.

**Evidence rechecked on 27 and 28 December 2026.** The [four study references](sapn/study.md#timed-lumo-controlled-load) TU, SR, SRCL and TUCL share an undated incentive covering primary load, the daily 24 kWh limit, noon–3 pm and reasonable use. It explicitly preserves controlled-load charges. SRCL lists a single-rate circuit and TUCL lists three timed blocks. The TU incentive also matches discovery. The reduced examples omit the archived category and display name and use shorter wording. Each reference has its own review in the [portable fixtures](../test/fixtures/offers/daily.ts) and a separate [archive review](sapn/regional.ts) for the [expanded replay](sapn/study.mjs). Discovery uses only the TU review. The frozen study and historical join keep their independent checks.

**Engineering.** The private selection supplies `primaryLoadSha256`, a fixed SHA-256 of [canonical](../src/ingest/store.ts) `[scope, incentives]`. Include endpoint, full ID, update, distributor, postcode and the complete array before field selection. A new field or even a punctuation change needs review. Object key order and unrelated changes to the plan name do not. Keep the undated wording and schedule checks. Never generate the review pin from a refresh as part of the build.

With missing, changed or crossed evidence, [dailyTerms](../src/ingest/daily.ts) leaves the assumption null. [The dated examples](../src/home/dated.ts) keep the listed 24 kWh tier and excess rate in the facts. For the battery-only Monday the house draws 4.7 kW for three hours, leaving (6 − 4.7) × 3 = **3.9 kWh of physical input**. The split is held with `shared-daily-tier`. No free refill, delivered energy or charge permission follows. Run `mise exec -- node --test test/integration/home/daily.test.ts` for the [portable cases](../test/integration/home/daily.test.ts).

## FREELUNCH hours review

**Can a household rely on a free refill?** For GLO1176090MRE3@EME, [the example](../src/home/README.md#freelunch-hours) shows the physical limit under the listed hours. The house could pay for an hour at either end if it chose the wrong timer. Leave the split held. Do not recommend the overlap or apply a standing offer minimum.

**Evidence review on 28 December 2026** · About a minute from private inspection through the public cross-check and initial projection probe. Replayed the pinned [SA study](sapn/study.md#additional-dated-coverage). The listing agreed with the detail on all supplied fields. Residential market, SAPN 5000, update `2026-12-14T23:32:48.584Z`, effective 15 December 2026 to 30 June 2027 at 00:00 UTC, end exclusive. Type 4, general time of use and a separate single-rate controlled load. The four local bands join every day. The structured general-use tier at 12:00 through 14:59 lists 24 kWh at zero per day then $0.178756/kWh. The incentive says 11 am–2 pm. GLO1176090MRE2@EME has the same structured hours but says **11 pm**. It stays outside the selection.

[GloBird's residential tariffs](https://www.globirdenergy.com.au/offers-rates/all-tariffs/all-tariffs-resident/) link the SAPN controlled-load entry dated 28 September to [Energy Made Easy](https://www.energymadeeasy.gov.au/plan?id=GLO1176090MRE) without the revision suffix. The retailer's comparison with Solar Sharer does not establish the December market terms. Seek revision-specific confirmation of local hours, reset, circuit scope and battery access. No correction or live collection.

**Engineering** · At `05bcb71`, [middayEvidence](sapn/midday.ts) reported `conflicting-hours` but [project](../src/ingest/catalogue.ts) rejected the market class. Calling [dailyTerms](../src/ingest/daily.ts) alone retained the tier and lost the reason. Version 15 binds class to the exact [daily revision](../src/home/daily.ts). A separate `conflictingHoursSha256` covers the full incentive array and scope as for Lumo. The [portable](../test/fixtures/offers/daily.ts) and [archive](sapn/study.mjs) pins identify different text. Recheck both wording and review on refresh. Only the bounded reason and hours reach the worker. A missing or changed review cannot reinstate a split.

[datedResult](../src/home/dated.ts) uses the existing clock and charging arithmetic. The [tests](../test/integration/home/freelunch.test.ts) distinguish the held quantity from a vetoed zero on the standing offer and reject crossed classes or an injected split. The [expanded replay](sapn/study.mjs) adds one exact reference and no timer, permission or bill. Keep the [independent audit tests](../test/integration/audit/midday.test.ts) and frozen selections separate.

## Managed subscription review

**Can I keep control and count on a refill every day?** Neither Battery Set & Forget Extra version supports that comparison. The [household result](../src/home/README.md#engie-battery-set--forget-extra) explains the trade-off even when the owner declines control. Enket cannot know the monthly balance, retailer dispatch or available backup from the three zero rates.

**Evidence review on 28 December 2026** · Two private listing and detail pairs in the pinned [SA study](sapn/study.md#which-revisions-are-regulated), one shared product review and two public pages. No separate review duration recorded. Both are residential market offers for SAPN 5000, effective 16 December 2026 at 00:00 UTC with no listed end. Both list Type 4 and 4a meters. The three general-use bands cover 01–06, 06–10 plus 15–01, and 10–15 AEST every day. Each lists $0.00/kWh with no volume. The P1D field supplies no daily allowance.

| Exact revision | Update on 16 December UTC | Separate controlled load |
| --- | --- | --- |
| ENG1230062MRE1@EME | 00:54:55.424 | None |
| ENG1230061MRE1@EME | 00:54:55.538 | Three timed blocks, outside the general-use comparison |

[ENGIE’s product page](https://engie.com.au/residential/energy-efficiency/set-and-forget) describes a weekly subscription and carry-forward. [Special conditions 2, 4 and 6](https://engie.com.au/set-and-forget-special-conditions) require VPP registration and control. ENGIE may charge, pause and export. Its grid charging counts against monthly usage. Unused allowance carries until the anniversary. The 20% buffer concerns breaches. Confirm the applicable level, monthly allowance, opening balance, connectivity and site export limit. No arithmetic or permission follows.

**Equipment remains unresolved.** The listing gives 5–10 kW for the solar inverter, the product page gives 6–10 kW and the special conditions give 5–15 kW. The battery listing uses a power unit for capacity. Confirm the model and capacity separately. The page advertises 24% reserve, while clause 6 distinguishes a 20% Tesla Powerwall floor from a system-specific reserve for other batteries. Confirm the household’s terms before using a number. These pages support the management model but cannot verify individual access, availability or a revision-specific price.

**Engineering** · At `59c838c`, [volumeEvidence](sapn/volume.ts) and its [portable test](../test/integration/audit/volume.test.ts) already held the split. The household API had no such outcome. The [expanded replay](sapn/study.mjs) checks that classification before strict selection. Each independent archive pin covers the entire detail. The [reduced fixtures](../test/fixtures/offers/subscription.ts) have separate pins. A changed response needs fresh review even if the three zero bands still match. Recheck the public conditions independently on refresh.

One [private projection](../src/ingest/subscription.ts), [schema introduced in version 16](../src/home/catalogue.ts) and [result path](../src/home/subscription.ts) cover both references. The worker validates exact class, revision, dates, clock, circuit, rates and management terms. The [tests](../test/integration/home/subscription.test.ts) distinguish owner conflicts from equipment exclusions and keep unsupported calculations out of picks. The [worker check](../test/browser.mjs) rejects a release claiming self-scheduling. Preserve whole-release failure for invalid data. Last-good publication and rollback remain P11 work.

## Recommended sequence

Completed the [daily migration](p9-review.md#daily-revision-migration) and tested the second Lumo reference and general-only GloBird separately. The remaining work follows the [roadmap](../ROADMAP.md#p9-delivery-order).

1. **Make evidence failures visible before widening admission.** Keep the [Flow access checks](#flow-access-review), [listing agreement](#listing-agreement) and [Lumo incentive review](#lumo-incentive-review). Preserve the [FREELUNCH physical limit and hours hold](#freelunch-hours-review). Keep the [unsupported subscription result](#managed-subscription-review) separate from catalogue errors. Finish the remaining hours conflicts as their questions migrate.
2. **Familiar circuits reviewed.** The [five additions](sapn/study.md#review-effort-for-daily-additions) add one further general-only reference and four circuit choices. All reuse the existing timer and refill for their respective neighbours. Only versions with a separate circuit carry the controlled-load check. Keep Lumo SRCL’s paid circuit outside the primary-load allowance.
3. **Separate listed allowances from verified minimums.** The [three-block Lumo](sapn/study.md#timed-lumo-controlled-load) now uses the same primary-load split as SRCL. The [1st Energy pair](sapn/study.md#1st-energy-standing-pair) added an endpoint and a circuit choice without a new timer or calculation. The [five AGL and OVO revisions](sapn/study.md#reviewed-agl-and-ovo-allowances) now share a dated allowance path. [Origin](sapn/study.md#origin-standing-excess-rate) uses the same path with a separate excess price. [Amber’s reviewed fixed offer](sapn/study.md#amber-fixed-offer-in-the-household-comparison) preserves the meter conflict. Next test the seasonal ENGIE standing pair before extending the daily pattern. Use these tests to guide the remaining standing variants and separately reviewed market terms. Avoid another endpoint switch for each of the 23. Check calendar design before generalising noon across regions.
4. **Test decisions that change the shortlist.** Start with EASYEV's covered slots. Add the AGL linked choice with one conflict and one usable conditional refill, then Origin's longer refill and disputed export scenarios. Complete the seasonal and home-business variants. Use the eight Flow sensitivities for existing-plan and access explanations, with closures, vetoes and missing terms intact. Leave subscription arithmetic and wholesale pricing deferred.
5. **Close the loop on coverage.** Report each of the 90 through the household interface, including explicit holds, alongside the unchanged historical studies. Check the four homes, exact references and strategy reversals. Try a second network with a different clock or boundary convention before settling the regional format. Reassess recurring pricing only when a specific choice depends on it.

**Measure upkeep separately.** For each batch, record (a) one-time changes to checks, calculation, response and shared fixtures, (b) per-revision facts, reduced input, independent expectations and replay selection, and (c) review time, sources checked, unresolved questions and rechecks after refresh. A familiar revision should require zero edits to calculation, routing and response shape. Record a failure even if the example total is unchanged. The pilot still needs a build for each change to the list of reviewed revisions. These counts give no reliable days-per-offer estimate.

Track exact references, distinct actions, conditions visible, hardware limits, conditional quantities, usable sale comparisons, seasonal and annual amounts, confirmed permissions and bills separately. Record losses as well as additions. Keep the [historical join](sapn/historical.ts) stable by measuring new results beside the frozen selection. Never turn a failed projection into a claim that no offers exist.

## Review of the 19 priorities

The [previous proposal](p9-review.md) correctly separated household comparison from chronological dispatch and billing. Two assumptions deserve changing. A retailer endpoint cannot decide which contract checks apply, and successful parsing cannot establish that the household has been told the relevant conditions. The 38 matching schedules and three accepted EV inputs exposed both problems. Priorities 1–4 below describe the [completed migration](p9-review.md#daily-revision-migration). The first hours conflict in 7 and the managed subscriptions in 14 now reach the household API.

| # | Decision and timing | Evidence and check for success |
| ---: | --- | --- |
| 1 | Keep multiple daily revisions first | Five collisions across four existing endpoints. Match the combination of endpoint, full ID and update within the fixed region. Two Lumo versions even share the same circuit count. Keep six real entries in the refactor. |
| 2 | Share exact lookup in the same change | [Validation](../src/home/catalogue.ts) and [dated checks](../src/home/dated.ts) must agree in either order. Reject duplicate or absent matches. Verify dates, meter order, circuit count, season, clock and tail after lookup. Keep independent worker validation. |
| 3 | Start with distinct [fixtures](../test/fixtures/offers/daily.ts) | Use a synthetic pair with different checks and effective dates. Vary update independently of ID. Exercise both orders and mismatches. Keep literal expectations for all six outside the production table. No synthetic approvals in a release. |
| 4 | Narrow compatibility cleanup | Centralise repeated release literals in one mixed test if touched. Keep incompatible-release rejection, older row comparisons and pick assertions. No broad test rewrite or version bump for identical behaviour. New result shapes later need an explicit compatibility decision. |
| 5 | Reconcile listings before broader builds | [Private selection](#listing-agreement) checks type, geography and dates. Keep missing evidence, disagreement and agreed expiry distinct. Preserve independent [study checks](sapn/study.ts). |
| 6 | Move restriction checks ahead of batch additions | The [Flow access review](#flow-access-review) protects the three EV checks and rejects unreviewed eligibility changes. [Lumo](#lumo-incentive-review) retains physical limits when incentive evidence changes. A fresh hash alone proves integrity, never prior review. |
| 7 | Add specific reasons with the first conflict | Separate contradictory hours, absent volume, unverified sharing, missing excess and closed enrolment. OVO can support an allowance without an excess price. FREELUNCH cannot support a timer recommendation. Preserve independent facts. |
| 8 | Support multiple questions at the first linked sale | Seven additional mixed records, four linked examples. Return independent sale, conditional refill and exclusive alternatives under one key. Avoid a new product family for every combination or forcing every row through every calculation. |
| 9 | Consolidate only common production decisions as they move | Extract the repeated four-band check apart from class, incentives and circuit review. Keep exact product gates. Preserve [minute joins](sapn/midday.ts), known local times, population counts and the [independent incremental sale check](../test/integration/audit/surplus.test.ts). |
| 10 | Defer splitting recurring calculations until the next interacting rule | No remaining first question needs a new annual model. When a purchase, sale or reward changes, isolate it before extending [season aggregation](../src/home/compare.ts). Protect discount reversal, reward counted once and annual holds. |
| 11 | Reuse clocks now, defer a universal allocator | Use existing contract-day conversion and [half-hour limits](../src/home/midday.ts) for seasonal examples. Dodo's uniform blocks, SolarMax's shifted overlap and chronological meter readings have different assumptions. Share more only on demonstrated equivalent inputs and outputs. |
| 12 | Keep managed corrections in P10 | A verified rule and an offer-specific override have different scopes. Prove refresh, overlap, withdrawal and reversion first on [Free 4](p8b.md#proposed-correction-boundary). Resolve timed facts before all dependent views if a timed correction arises. |
| 13 | Trial variable facts during SA expansion, move authority before P11 | Use typed reviewed entries for recurring variations. If each new endpoint still needs worker branches, revisit the representation immediately. Before removing worker pins bind a compatible regional manifest to validated content. A well-formed catalogue ID alone cannot do this. |
| 14 | Pull unsupported versus invalid forward to P9 | The two subscriptions are valid evidence. Classify before strict selection and retain an explained outcome. An invalid trusted release must fail validation. Keep the last good release with age on publication failure. |
| 15 | Split calendar work from national geography | Seasonal AEST and expiring entitlements need per-offer clocks and valid example dates in P9. Keep the frozen 2027 tests. Replace Adelaide-only assumptions and global `localHours` as decision inputs before another network. |
| 16 | Keep performance measurement before P11 | Measure a real regional mix, cold load, parse, repeat requests, message copies and memory on phone and desktop. The [29-example Node run](p9-review.md#nationwide-cost) omits worker startup and copying. Optimise only measured bottlenecks. |
| 17 | Check result usefulness in P9, finish API review before P12 | A precise Lumo reference need not earn another suggestion. [Suggestions today](../src/home/compare.ts) choose only Free 4. Test exact pins, filters, comparable savings and reachable crossovers against the four journeys before freezing an API. |
| 18 | Move partial result meanings alongside 7 | A zero Saturday refill, absent Monday window, veto, unknown rate, conditional credit and excluded offer require different explanations. Carry a reason per affected action. Preserve earlier outputs until a versioned change is needed. |
| 19 | Keep retirement conditional on P12 replacements | Preserve the [four journeys](../design/README.md#p8a3d-worked-journeys), separate correction experiment and DOM checks through migration. Replace each with an engine expectation or production browser check and record intentional differences. |

Keep one local call. The private publisher should validate the evidence and send only the reviewed facts and conditions needed for each question. The worker can then calculate from those facts and household choices. Preserve separate models for monthly examples, dated comparisons, chronological dispatch, settlement and private v1 replay. A precomputed audit sample cannot adapt to a smaller battery or a veto. Recalculate using the request. Preserve the independent 3.9 kWh, 0.9025 kWh and local clock checks when retiring duplicate logic. Two paths calling the same helper cannot validate its maths.

## What carries nationwide?

The [national sample](discovery/national.md#next-comparison-decision) contains only seven exact noon and two weekend shapes, all in the earlier Adelaide sample. Across 981 captures, 93 have a 24 kWh P1D timed zero tier, 36 of those lack an explicit unit and 16 have multiple tiers. The last groups overlap. Fourteen repeat hours across seasons. None has this SA seasonal pair. Use an active season, explicit unit and end-minute convention before reusing quantities. Keep higher verified retailer benefits. Never infer class or local time from a name, price or suffix.

A useful second test is an Ausgrid record with repeated seasonal hours, followed by a Victorian record with a different source boundary. Verify the actual network, offer class, dates, daylight saving and units first. For the reviewed 2026–27 rule the NSW networks in scope and Energex use 11:00–14:00 local, unlike SAPN noon. Victoria also accounts for 26 of 27 near-zero examples. Preserve precision. A tiny positive rate is still a purchase.

Of 11,674 national listings, 10,693 lack captured detail. The 214 windows among 981 selected captures cannot predict national prevalence or engineering effort. Of 2,221 listed postcodes, 158 span network groups. Resolve locally, offer a network choice when ambiguous and keep service-area labels exact. Distinguish missing sources in WA and NT, limited retail choice and areas with ordinary rates but no recognised window. A household can still compare its tariff where switching is limited.

Publish versioned static regional files independently of visits. Keep household data and postcode out of requests, URLs and logs. A host can see the region requested. After loading, edits must recalculate offline. Measure regional performance and reviewer workload before expanding the release size or promising coverage. The main ongoing cost is likely to be recognising changed conditions across revisions. Test that expectation with actual review time.

## Reproduction and checks

Run from the repository root with Node 26. The first four commands need the private study in `.enket/p8a3/`, discovery in `audit/raw/discovery/`, or both. Keep detailed output local. The final command uses portable fixtures.

```sh
mise exec -- node audit/sapn/study.mjs --json
mise exec -- node audit/sapn/study.mjs --historical
mise exec -- node audit/sapn/coverage.mjs --json
mise exec -- node audit/discovery/national.mjs | diff - audit/discovery/national-counts.md
mise exec -- node --test "test/integration/audit/*.test.ts" "src/home/*.test.ts" "test/integration/home/*.test.ts" test/integration/ingest/catalogue.test.ts
```

1. Use [the driver's pinned manifest and selection](sapn/study.mjs) with [loadStudy and studyCoverage](sapn/study.ts) at `2026-12-26T05:17:18.132Z`. Verify object hashes and listing agreement. SAPN and 5000 match all 681. Exclude 57 expired including eight with windows. Start inclusive, end exclusive. Apply [hasWindow](discovery/population.ts) before screening. Of 624 in date, 76 + 27 − 13 = 90 across 21 endpoints. The earlier Type 4 pilot screen gives 78 pending and 12 excluded. Its meter and market veto are not first-visit answers.
2. Take the 17 window rows with `household`, then join [the nine historical matches](sapn/historical.ts) on exact scope, update, digest and effective bounds. As a cross-check, pair [datedInputs](../test/fixtures/archived.ts) selections with those nine later captures by exact scope, build without corrections or quote and run Balanced at the later instant. All nine version results matched the discovery replay.
3. For the 64 left, take 32 daily `midday`, eight `seasonal`, three standing `resets`, three standing and two subscription `volume`, one `amber`, eight `surplus` and seven `combined`. Assign `combined` before counting resets or missing volumes to avoid five duplicates. Use `hoursConflict` for the four daily holds and the conflicting-hours reason for the fifth. Keep the two excluded combined records sale-only. Match ledger IDs to the resulting groups, then count direction by nonempty `freeImport` and `timedExport`.
4. In memory try each of the original 38 daily captures individually through `buildCatalogue` with observed scope, actual circuit presence, family `daily-24kWh`, null fair-use example and no corrections. Compare with `dailyTerms` on the same observation. Check [daily and singleRate](../src/ingest/windows.ts) against the four general-use bands independently of admission. To reproduce the original omission, use `99238c2`. For the eight unselected Flow sales use `happy-hour` or `flow-4free` according to the study product, omit `eveningOrder` and inspect requirements and household checks. These probes exercise existing gates only.

Both archives were available. All four replays and **316 portable tests** passed on Node 26.15.1. No live collection, current retailer verification, new tariff decisions, browser runs or implementation in this assessment.
