# P11f · Australian household acceptance

## Frozen design

At `c410188` on 29 December 2026 the [static worker](../../src/home/snapshot.ts) has three mutually exclusive file types. A flat import can support a timing answer even when the price unit is missing. A saved example should remain inspectable. Neither fact justifies an annual ranking. Test those distinctions and refusals before changing any rules.

The [draw](draw.mjs) reads only the [03:19 UTC directory pass](../regional/tariffs.md#starting-point) in ignored `.enket/p11c/`. Across 76 endpoints take residential electricity at 04:00 UTC, inclusive start and exclusive end. 11,674 less 829 expired leaves 10,845. Count endpoint, full ID and update once before postcode expansion. Use exact labels in routing, group Essential only for counts. No screening on previous investigations, details, eligibility, availability of a parser or observed results.

Order by ascending SHA-256 of `enket-20261229-f/endpoint/planId/lastUpdated`. Take the first flat and timed title per network, fill to two in order, then union with the first two of each signal nationally. Title priority follows the table. These deliberately crude labels can miss tariffs and match unrelated words. Keep misses in the denominator. Review actual structures separately. The first five further records from distinct endpoints absent from the regression draw and distinct networks are sealed for P11g and P12a. These families are unseen in this experiment. Historical discovery may have touched the same retailer. Store their bytes now, leave terms and outcomes unexamined. On refresh retain the 26 network picks as historical regressions, redraw the national supplement with the new UTC date seed excluding reserved endpoints, preserve losses and refill vacancies explicitly. Seal fresh families after both validation runs.

| Signal | Inventory | Regression | Reserved |
| --- | ---: | ---: | ---: |
| Battery or VPP | 376 | 2 | 0 |
| Window | 658 | 2 | 0 |
| Variable | 10 | 2 | 0 |
| Demand | 364 | 2 | 0 |
| Circuit | 1,206 | 2 | 0 |
| Solar | 1,202 | 2 | 0 |
| Timed | 683 | 13 | 0 |
| Flat | 385 | 12 | 0 |
| Other | 5,961 | 4 | 5 |

Standing 12/2,135, market 27/8,681 and regulated 2/29. Reserve another three standing and two market. This intentionally overweights ordinary identifiable tariffs, small networks and rare wholesale signals. Opaque titles dominate the directory and all five validation slots. No inference about population reach, penetration or success rates.

Run `mise exec -- node audit/national/draw.mjs`. Ordered ID arrays as compact JSON have SHA-256 commitments

- Inventory `4328036a1766eb3b94b0590f769d49e7dba3411b123214cb00b4291cc879bdd8`
- Regression `3fb2f2a399ad9c7dd4d4e08e24c94e9fd59eff3c0da32a8f9754fc4c852323d4`
- Validation `d6557f0a92bafe84a120f469f0dce1596641308fc8b8818db83e61c6ebae52e8`

### Separate manual frame

Use July 2026 household schedules outside that directory. One per distinct decision on direct single-dwelling supply. Western Power flat, daily timed and conditional overnight EV, Horizon flat and contracted capacity, Power and Water standard, elected timed and prepayment. Take all eight. Exclude mixed use, embedded supply, caravan resale, other legacy contracts (retain the capacity plan as a closure check), additional dwellings and specialist concessions. Keep unverified eligibility and units held. Include a remote rejection. Repeated schedules across towns add no revisions.

### Comparison design

Before comparing, freeze the above draw and four ownership combinations per network, a shared postcode, town confirmation and unsupported supply. Test a 6 kWh shift across two prices, a lossy refill, and site limits around a binding threshold. Contrast free and paid charging, export with curtailment, optional and compulsory control, access conflict and closure. Exercise date boundaries and changed identities. Separate synthetic worker contracts from source coverage and [known defect reproductions](../regional/comparison.md#household-gaps-at-the-regional-baseline). No household inputs in requests. No publication.

## Independent source checks

On 29 December 2026 at 05:21 UTC fetched all 46 v3 details using [the public AER interface](https://www.aer.gov.au/energy-product-reference-data). Exact URLs follow [detailRequest](../../src/ingest/source.ts) from the ordered draw. Keep times, URLs, digests, full responses and access text in ignored `.enket/p11f/`. No validation terms read. [Private replay](replay.mjs) binds all 41 regression bodies in order, requires every listing field including geography, class, effective dates and update to agree, and checks all import block shapes. All matched. Sixteen single-rate and 25 timed structures, 15 with separate circuits across the two groups. A circuit never supplies a general battery in these answers.

Screened meter, channel, equipment and eligibility conditions for the limited decisions below. No assumption of availability to a particular address. Row numbers are zero based in the frozen regression order. On Tuesday 12 January 2027 move one 6 kWh load from 18:00 to noon **on the stated contract clock**. Multiply each inspected decimal per kWh by six. Assume inclusive last minutes for :59 ends and exclusive boundaries for adjoining whole hours. These are raw general energy components before tax adjustments, supply, discounts and extra charges. Fixed AEST noon in Hobart and Sydney is 13:00 civil that day. No proposal to switch follows.

| Region and supply | In date | Draw + sealed | Source decision, evening → noon in AUD where verified | Actual [billing component](../../src/billing/bill.ts) or unresolved test |
| --- | ---: | ---: | --- | --- |
| ACT Evoenergy | 575 | 2 + 0 | 16 equal bands 1.929 → 1.929. 17 channel restricted 2.7285 → 1.0764 | Both match, interval meter and circuit checks remain |
| NSW Ausgrid | 1,549 | 3 + 0 | 1 seasonal 2.8236 → 1.1274. 26 standing 3.283452 → 1.311204 | Both match for summer, no autumn benefit at these times |
| NSW Endeavour | 1,432 | 4 + 1 | 9 weekday 2.54028546 → 0.67350546 | Matches. 35 demand and 39 wholesale held out of cost comparisons |
| NSW Essential | 1,643 | 5 + 0 | 7 Standard 2.19 → 1.269, new customer and smart meter conditions | Matches. 33 Far West paid, despite window signal. 37 multiple labels, subscription and ambiguous battery units, no free-use inference |
| QLD Energex | 1,423 | 8 + 1 | 3 standing 2.60649816 → 0.38098908 | Matches. 27 home business, 28 capped, 31 installer, 36 loyalty and 40 mandatory VPP require separate decisions |
| QLD Ergon | 74 | 2 + 0 | 23 non-solar only 2.5749 → 0.38202 | Matches. 22 Type 4 with separate circuit, 24 kWh daily free then 0.07365 per kWh, no whole bill |
| SA Power Networks | 624 | 3 + 0 | 21 local 3.0666 → 0.92958 | Matches. 32 solar, inverter ceiling and channel conditions |
| TAS TasNetworks | 75 | 2 + 0 | 15 fixed weekday 1.9734 → 0.9282 | Matches. Weekend off peak throughout. 14 restricted existing supply |
| VIC AusNet | 692 | 3 + 0 | 34 timed with circuit, missing unit | Held as required. 19 positive tiny price cannot establish free usage |
| VIC Citipower | 694 | 2 + 0 | 25 cheaper numeric midday band, units omitted | Both amounts held, timing comparison conditional on common units |
| VIC Jemena | 683 | 2 + 1 | 13 eligibility names another distributor | Hold access. No exact resolution, 12 restricted channel |
| VIC Powercor | 691 | 2 + 1 | 10 single rate, no time benefit | Missing unit, 11 separate circuit and discount, no cost check |
| VIC United Energy | 690 | 3 + 1 | 4 and 5 channel restricted, 38 estimated variable imports | No fixed estimate from the variable rate |

**Household catalogue outcome for every feed row above** · Zero of 41 exact revisions found anywhere across the staged 17 routes. This measures missing evidence in the held edition. The separate billing check matched all 82 component answers in Node and offline Chromium. It does not admit any version to the household worker. For the 41 pairs the [exact expectations](replay.mjs) are

- 15 positive price pairs, including the restricted offers in rows 27, 29, 31 and 32. Row 33 uses a Broken Hill clock illustration. No inference about other towns or service rights.
- One pair of literal zero energy components in row 37. The subscription total stays unknown.
- 25 held pairs. Six unknown clocks, 16 missing units, two unconfirmed tiers and one demand structure. Count one reason per pair even when more apply. For example, row 35 also has demand charges. Node checks the reason. Chromium checks the held component on reduced inputs. A structured block in row 22 gives a conditional example of $0.07365 at 25 kWh, assuming no previous use and one shared daily tier. Generic billing lacks confirmation to apply that split. Keep conditional examples separate from bill settlement.

### Outside the directory

Checked the [July schedule and AMI conditions](../regional/tariffs.md#wa-review) again including brochure page 6, [Horizon prices and closure](https://www.horizonpower.com.au/pricing), [NT domestic order and supply scope](../regional/tariffs.md#nt-review) and [retailer schedule](https://jacanaenergy.com.au/residential/pricing). The same-day brochure, order and retailer files remain in `.enket/p11c/`. Horizon's pricing page was readable online but direct archive download returned 403. Retain the original A2 evidence and recheck closure before reuse. No extrapolation to remote communities.

Use general purchases of 2, 8 and 4 kWh at midday, evening and night. Moving six gives 8, 2 and 4. Multiply by GST-inclusive rates and add one day of supply. This comparison is possible only on the engine's current fixed example. Exact sums are in the replay.

| Supply | Sample / frame | Expected | Joined worker |
| --- | ---: | --- | --- |
| WA Western Power | 3/3 | Flat wins unchanged, timed wins after shift with AMI. Overnight EV needs registration, address and meter checks | $5.85 flat vs $6.90 → $4.12 timed. No four-band EV |
| WA Horizon | 2/2 | No shift benefit, capacity demonstration closed to new customers | $5.85 either way. No existing capacity reference |
| NT Power and Water | 3/3 | Flat wins unchanged, elected class 3a wins after shift, domestic billing average ≤164 kWh/day | $5.06 flat vs $5.13 → $4.68 timed. No prepayment comparison |

Five manual schedules matched, three additional situations missing. These frame counts describe decisions, not every possible capacity level or tariff in either jurisdiction. An existing prepayment meter is essential. Do not infer the GST-inclusive prepayment rate from the inconsistent ex-GST figure. No stored sale or permission established.

Separately, the [retailer access page](https://flowpower.com.au/residential/pricing/sa-energy-fact-sheets/) still warns about closure and links older MRE1 sheets. Fresh MRE2 details matched both staged source digests and the [earlier network, class and dates](../regional/comparison.md#happy-hour-enrolment). The first visit still suggests the timed revision. Keep switching disputed pending exact confirmation. This control is outside the draw.

## Portable comparisons

[Regional fixtures](../../test/fixtures/australia.ts) contain invented rates and identities. No catalogue selection, actual review or prototype inputs. Only the adapter uses the wire format's compulsory product codes, including the single recurring postcode. They say nothing about a real retailer. [Journey checks](../../test/helpers/australian-journeys.ts) run independently against the static API in [Node](../../test/integration/home/australia.test.ts) and [Chromium](../../test/worker/australia.mjs). Each asks only postcode and ownership at a fixed decision instant, then supplies a network or town answer if prompted. No pin. Defaults 10 kW and 32 kWh when installed. No inferred rights. All 64 first visits matched the following scoped expectations. These checks alone cannot establish visibility or safe suggestions.

| Routes | Expected and observed | Negative or boundary |
| --- | --- | --- |
| ACT 2601, NSW 2113 Endeavour and 2648 Far West, QLD 4810, TAS 7004, VIC 3002, 3040, 3350, 3150 | No timing benefit. With storage a 6 kWh charge delivers 5.415, adding 585 Wh of imports. Extra solar for charging requires both systems | Missing import unit holds dollars, no annual comparison. Separate labels at 2648 |
| NSW 2113 Ausgrid, QLD 4005 | At 4.7 kW, three hours take 14.1 kWh without solar. A 6 kW connection leaves 3.9 kWh for storage, delivering 3.51975. Noon timer gets 2.6. June solar at 10 kW leaves 1.62 and zero household imports respectively | January fixed 11–14 reads 12–15 in Sydney while the local entitlement stays 11–14. June Saturday coincides. Wrong network rejected |
| VIC 3062 AusNet | Physical 3.9 kWh still possible with battery only | Conflicting price holds the free split |
| WA 6000, NT 0800 | $1.20 + 14 × $0.27 = $4.98. Refill costs another $0.15795. Timed WA $5.90 → $3.50 moved or $3.7808 refilled. NT $5.16 → $4.20 or $4.3872 | Require meter or class confirmation. Grid refusal retains direct shift. Need 5.70 kWh above reserve and 2 kW. NT local midnight ends the revision at 14:30 UTC |
| WA 6725 | Flat $4.98 conditional on town confirmation | Reject wrong town and other network. No coverage for remote 0872 or island 7256 |
| SA 5000 | Battery only, 24 less 18.8 leaves 5.2 kWh. Neither, $1 supply + 8 × $0.40 + 4 × $0.20, plus 10% gives $5.50. Payment can remove $0, $0.275 or $0.55 | Missing allowance and controlled circuit hold the annual amount. Managed subscription retains both refusals, no price. Solar alone enables the sell track without storage |

For the recurring summer sale, 30 usable kWh above reserve deliver 28.5 kWh. After 12 for home use, half the remaining 16.5 gives 8.25 kWh. The first two at 30¢ plus 6.25 at 10¢ earn $1.225. Inclusive 15¢ then 5¢ gives $0.6125. The separate illustrative reward is 85% of 80¢, still conditional. Refusing stored sales removes that sale. None of these prices or physical examples enter real coverage.

## Household discrepancies at P11f

These 20 cases failed on the historical worker. They include repeated boundaries of the same defect. [P11g closed all 20](validation.md#acceptance-review). The [regression suite](../../test/helpers/australian-gaps.ts) now expects the household decisions. The rejected input names below were probes for missing capabilities.

| Region and tariff | Household expectation | Node and Chromium at P11f | Cases |
| --- | --- | --- | ---: |
| SA recurring export pair | With no export the lower supply charge wins | Rejects zero, declining stored sales still allows direct solar | 1 |
| NT timed, battery only | A separate 2 kW refill fits an otherwise vacant connection at 2 and 2.01 kW, fails at 1.99. A 32 kWh battery needs 5.70 kWh clear, so reserve 26.30 fits, 26.31 and 32 fail | Rejects import limit and reserve edits | 6 |
| QLD free window and NT timed | Three hours of 3 kW heating need 9 kWh. Zero yield cannot charge from solar. Reducing evening use to 2 kWh limits avoided evening purchases to two | Rejects heating, yield and evening edits | 3 |
| SA cheap night and free day | Decline free charging alone but still allow a paid refill at 20¢ to avoid 40¢ | Rejects separate choice. All-grid veto and a change of automation work independently | 1 |
| WA timed, ACT ordinary | Keep an active star with held pin. List a useful example outside annual picks | Star unavailable, ACT display empty | 2 |
| SA adjusted imports | Allow inspection and held pin, suppress automatic suggestions for disputed or closed access | Both suggested. No disputed state in the projection. Explicit closure is a check only | 2 |
| SA recurring membership | Declining required participation blocks suggestions whether the filter is on or off | Battery-only suggestion survives both. Explicit managed subscription conflicts are correctly recorded separately | 2 |
| SA discounted free window | Winter use 18.8 less 16 free leaves 2.8 at 20¢. Add 8 at 40¢ and 4 at 20¢, then 10% for $5.016 before discount | Holds the whole component as an unconfirmed tier despite a specified excess in this synthetic contract | 1 |
| WA timed routine | Show paid refill as a hypothetical under Set and forget | Same $3.7808 example, no selected-action distinction | 1 |
| SA mapped neighbour | 5006 needs an explanation that no terms were reviewed there | Manifest finds a file, inner comparison says unsupported | 1 |

**Worked reversal.** For any otherwise identical imports, paying an extra 10¢ daily before the example's 10% uplift costs $40.15 per year. Six extra cents per exported kWh beats that above 669⅙ kWh per year. Even without a regional yield assumption, 1,000 kWh exported saves $19.85, zero loses $40.15. At zero the spare energy must be curtailed or used locally. No deferred credit. As a separate adapter check, the current solar-only 5000 example has 11,299.5 kWh direct surplus. Monthly daily amounts from January through December are 59.1, 54, 42.6, 14.9, 5.2, 3.9, 4.3, 9.7, 20.5, 45.5, 52.9 and 60.1. Weight by calendar days. In June and July only shoulder production is spare. The signed pin saving is $637.82. Never transfer that yield to another region.

**Other boundaries.** The [contract-day cases](../../test/fixtures/contract-days.ts) buy one kWh per elapsed hour. At 12¢ a weekend hour the two Hobart transition Sundays cost $2.76 and $3.00. January Saturday costs $2.88 locally. Fixed AEST still has a Friday hour at 40¢, giving $3.16. A winter weekday costs $9.60. This is billing-worker evidence. The household interface cannot accept that arbitrary schedule. At 2113 changing network drops the old timer. A second synthetic edition replaces the ACT revision and removes WA timed supply. Neither pin transfers. Both report missing revision, so replacement and withdrawal still need separate explanations. Stalled refresh, future device clocks and trustworthy withdrawal notices remain [P11h](../../ROADMAP.md#p11h-repeatable-catalogue-updates). Matched annual modelling errors and closeness remain [P12a](../../ROADMAP.md#p12a-visual-comparison-and-approximate-costs).

## Acceptance review

P11f measures behaviour and gaps. [Selection](#frozen-design) preceded comparisons. [Real evidence](#independent-source-checks) stays separate from [portable answers](#portable-comparisons) and [defects](#household-discrepancies-at-p11f). Every jurisdiction has a positive decision and a rejection or hold. In Victoria this includes measured physical room despite conflicting price evidence and the independently verified cheaper timed band with unconfirmed units. It does not establish a Victorian dollar estimate. No operator approval, human review-time measurement or claim of representative population coverage.

- From `c410188` through `54748fc`, `204e55b`, `ba6214d` and the final P11f changes, no production rule or historical selection changed. The 119-result checksum stayed `138071ba322423a97a7f20ff41415b37e79ec58a05dcbf36dcb039d070eb4f5a`.
- Node 26.15.1. Final `check` and `test:coverage` passed 1,519 tests. Production 98.91% lines and 97.04% branches. Readability review clean. Node coverage misses real static fetch in the household session. Chromium exercises it on intercepted origins. Remaining regional branches include validation and holds. No hosting or transport-resilience claim.
- Eight seeded host zones from [Testing](../../TESTING.md#running-the-checks), 1,161 tests each, seed 47. All historical private replay commands, both historical diffs, staging, validation via the joined reader, private desktop and emulated phone journeys, draw and private component replay passed. No hardware, benchmark, prototype or deployment run in this phase.
- Archive-free export of tracked files plus the final test changes, separate offline locked install. Focused Node and full browser tests passed. 89 static journeys and five contract days met targets, 20 discrepancies reproduced. Strict Node replay exited 1 with exactly those 20 failures. In the disposable copy changing $3.7808 to $3.7908 failed exactly the two Western Power battery first visits. The remaining 112 checks ran successfully. Restored and reran.
- These are integration cases for projection, routing, time conversion, arithmetic and selection through existing interfaces. No new production rule. Keep the smaller rule tests intact. See [current verification](../../TESTING.md#p11f-discrepancies).

Keep ignored `.enket/p11f/validation.json` (SHA-256 `a4f23f654247a29eea2c021e30a9a53515ccff92daf75405e2924ee092ad8fe4`) and the five bodies. Each entry has URL, version, time, update and content hash. The five [reserved answers](validation.md#reserved-answers) were recorded before comparing them with the national worker. Preserve these targets separately. If the archive is unavailable, report a missing validation population. Never substitute regression fixtures.
