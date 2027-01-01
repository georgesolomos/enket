# What a household can compare · P13a

**A household can compare a shortlist on very few supplies.** Of 10,835 in-date feed revisions, only 29 have a reviewed annual estimate anywhere for the default solar and battery home. They give at least two annual estimates on 27 of 2,981 possible supplies. Just 16 compare different retailer endpoints. There is no basis for naming the cheapest plan across the market.

A 5000 household could put Origin first at the listed rates, then prefer GloBird if it keeps stored energy for itself. In contrast, a 4005 household has evidence about shifting appliances but no comparable year. In Broome, the first decision is whether the home is on town supply at all. See the [inventory, supplementary schedules, and known omissions](inventory.md). All results are private diagnostic evidence at **31 December 2026 12:32:13.454 UTC**. No new tariff or review was admitted.

## What ran

1. [Reconcile](replay.mjs) the independent route inventory before comparison. Match every raw field, endpoint, full ID, update, and capture digest. [Observe](../../src/ingest/credits.ts) and [normalise](../../src/offer.ts) all 10,835 current details, including wholesale, restricted, and structurally unsupported records. No missing detail, observation failure, or interpretation exception. The stricter archive block check separately rejects **86** with a declared demand block. They stay in the counts.
2. [Classify](classify.ts) purchase terms. 4,114 have only single-rate blocks, including tiers. Of the remaining 6,721, the [existing mapper](../../src/ingest/timed.ts) accepts 1,030 complete hourly tracks and rejects 5,691. A mapped week alone cannot establish a price. The existing national contract needs reviewed supply, clocks, GST, credits, access, and other terms. There is no universal feed-to-bill path.
3. Check [existing national terms](analyse.mjs) against the live scope and digest. The 44 private revisions include 39 feed revisions. Seven more feed revisions have scoped evidence in the earlier twelve. Count the five overlapping manual schedules once. Reopen both original inputs against their independent commitments. Do not apply a price to another postcode, transfer a historic override, or count a disputed sale as a switch. Earlier sample results remain [separate](../README.md).
4. For unmatched candidates use a [non-switchable load test](scope.ts) in memory. The schema requires review metadata. The run timestamp marks the automated hold, with failed and disputed flags, null prices, an import hold, and no permission. The required clock and GST placeholders support no calculation. These rows measure processing cost and assert rejection. They are **not reviewed plans**. No such catalogue is saved. The diagnostic hash checks byte integrity only and has no approval authority.
5. Run [the builder](../../src/national/build.ts), verifier, and [comparison](../../src/national/compare.ts) with just postcode, solar ownership, and battery ownership. Use 10 kW and 32 kWh where installed. Resolve the first lookup for each supply, then exercise the confirmed branch. Each reviewed location runs separately using the existing example weather. Elsewhere group only identical sets of revision triples on the same distributor, with no local review or yield and the same test clock. Identity and tie order may vary by key. Only hold counts are reused. These clocks cannot support local advice. No routing, schema, or site change.

## Source and price gaps

**All** counts residential records with exact details. Now and Past partition them. No future starts. Reviewed means at least one exact national scope, including limited or disputed evidence. No review is the remainder of Now. Units, separate circuits, demand, rejected blocks, and purchase shapes overlap. Other shapes are mapper rejections outside the single-rate group. **Unpriced** counts current revisions with no comparable year anywhere on that network for each home. One priced scope cannot price its neighbours. Essential rows overlap, so never sum network counts for a national revision total.

AusNet means AusNet Services (electricity), SA Power means SA Power Networks, Essential labels refer to Essential Energy, and P&W means Power and Water. Throughout, slash-separated values follow **both systems / battery only / solar only / neither**. A single number applies to all four homes.

| Network | All | Now | Past | Reviewed | No review | Missing unit | Circuit | Demand | Block fail | Timed map | Other shapes | Unpriced |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| AusNet | 690 | 690 | 0 | 3 | 687 | 690 | 335 | 6 | 6 | 0 | 413 | 688 |
| Ausgrid | 1670 | 1549 | 121 | 3 | 1546 | 511 | 1021 | 342 | 0 | 191 | 847 | 1546/1547/1546/1547 |
| Citipower | 692 | 692 | 0 | 3 | 689 | 692 | 332 | 20 | 20 | 0 | 418 | 690 |
| Endeavour | 1584 | 1432 | 152 | 4 | 1428 | 511 | 946 | 234 | 0 | 184 | 737 | 1429/1430/1429/1430 |
| Energex | 1652 | 1423 | 229 | 4 | 1419 | 498 | 973 | 276 | 0 | 163 | 762 | 1420/1421/1420/1421 |
| Ergon | 74 | 74 | 0 | 2 | 72 | 26 | 54 | 4 | 0 | 10 | 38 | 74 |
| Essential | 1539 | 1383 | 156 | 2 | 1381 | 395 | 944 | 117 | 0 | 238 | 750 | 1381/1382/1381/1382 |
| Essential Far West | 1531 | 1375 | 156 | 2 | 1373 | 395 | 940 | 113 | 0 | 236 | 744 | 1373/1374/1373/1374 |
| Essential Standard | 1739 | 1583 | 156 | 3 | 1580 | 489 | 1055 | 117 | 0 | 265 | 829 | 1580/1581/1580/1581 |
| Evoenergy | 689 | 575 | 114 | 3 | 572 | 347 | 365 | 32 | 0 | 52 | 176 | 572/573/572/573 |
| Jemena | 681 | 681 | 0 | 4 | 677 | 681 | 327 | 18 | 18 | 0 | 408 | 679 |
| Powercor | 689 | 689 | 0 | 4 | 685 | 689 | 332 | 20 | 20 | 0 | 416 | 687 |
| SA Power | 681 | 624 | 57 | 5 | 619 | 279 | 285 | 8 | 0 | 136 | 209 | 621/622/621/622 |
| TasNetworks | 75 | 75 | 0 | 4 | 71 | 56 | 49 | 0 | 0 | 7 | 12 | 74 |
| United Energy | 688 | 688 | 0 | 4 | 684 | 688 | 328 | 22 | 22 | 0 | 414 | 686 |

## Which terms need work?

The following are overlapping flags on current revisions. Blocked imports include non-published terms and interpretation holds. Credit checks include ambiguous groups and unsupported or missing terms beyond the ordinary entitlement check. Zero and timed sale windows are leads only. VPP includes optional participation. Equipment exclusions are separate [source checks](../../src/eligibility.ts) on ownership alone. The diagnostic adapter for the earlier profile fills required battery fields from national defaults. The plan test reads ownership and supply membership, with meter, network tariff, government benefit, and consent unanswered. The eligibility screen runs once per revision and home because the only address checks are inclusion, exclusion, and distributor membership. Every retained scope meets them. A surviving offer remains uncertain.

Across unique revisions, 7,718 have import holds, 6,715 have credit flags, 978 have timed zero tiers, 1,121 have timed sale leads, and 180 indicate VPP participation. Equipment rules exclude **0/218/136/231**. This leaves **10,835/10,617/10,699/10,604** for further checks, including disputed and unreviewed terms. No confirmed entitlement count is implied.

The final column prioritises familiar timed purchases. Assign each revision once to the first applicable check for planning purposes. The sequence gives 6,410 circuit, 377 demand, 390 variable, 2,417 missing unit, 185 tier, 93 other, and 963 timed candidates. The last group has a purchase map without an identified import hold. It can still lack a defensible year or access.

| Network | Blocked imports | Credit check | Zero window | Timed sale | VPP | Equipment exclusions | Timed queue |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| AusNet | 690 | 690 | 75 | 120 | 0 | 0 | 0 |
| Ausgrid | 948 | 449 | 123 | 170 | 4 | 0/36/21/37 | 181 |
| Citipower | 692 | 692 | 77 | 120 | 0 | 0 | 0 |
| Endeavour | 843 | 395 | 126 | 123 | 60 | 0/39/28/44 | 174 |
| Energex | 884 | 1121 | 129 | 35 | 6 | 0/32/16/32 | 153 |
| Ergon | 34 | 2 | 4 | 0 | 0 | 0 | 10 |
| Essential | 607 | 313 | 103 | 128 | 2 | 0/48/25/49 | 230 |
| Essential Far West | 603 | 305 | 103 | 128 | 2 | 0/40/25/41 | 228 |
| Essential Standard | 730 | 414 | 132 | 134 | 56 | 0/50/31/55 | 255 |
| Evoenergy | 373 | 300 | 4 | 14 | 50 | 0/9/2/11 | 51 |
| Jemena | 681 | 681 | 75 | 112 | 0 | 0 | 0 |
| Powercor | 689 | 689 | 75 | 120 | 0 | 0 | 0 |
| SA Power | 360 | 566 | 76 | 27 | 4 | 0/32/18/32 | 126 |
| TasNetworks | 56 | 0 | 0 | 0 | 0 | 0 | 7 |
| United Energy | 688 | 688 | 74 | 124 | 0 | 0 | 0 |

## Household answers

**Pairs** count postcode and network combinations with two or more comparable annual estimates. Retailer pairs require different source endpoints, a proxy for retailer choice. Seasons count supplies with at least one plan priced in both seasons. Limited counts supplies with another answer short of a year, including directional comparisons, appliance shifts, purchase components, or an inspectable sale. These can overlap seasons and pairs. No answer means **no** annual, seasonal pair, or limited answer on that supply. A missing price never implies an unavailable plan.

The last three columns count **offer and supply combinations**. Access counts reviewed offers the engine lets the household investigate for switching subject to checks, including incomplete prices. Exclude equipment conflicts, disputed access, and inspection-only examples. Annual and No annual partition all scoped rows, including unsupported candidates. The three manual networks use the five applicable reviewed schedules at the named localities. See [additional manual gaps](#supplementary-denominators).

| Network | Supplies | Pairs | Retailer pairs | Seasons | Limited | No answer | Access | Annual rows | No annual rows |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| AusNet | 262 | 2 | 0 | 2 | 2 | 260 | 4 | 4 | 180776 |
| Ausgrid | 228 | 2 | 2 | 2 | 0 | 226 | 6/4/6/4 | 6/4/6/4 | 350128/350130/350128/350130 |
| Citipower | 47 | 3 | 0 | 3 | 3 | 44 | 6 | 6 | 32518 |
| Endeavour | 155 | 2 | 2 | 2 | 1 | 153 | 6/4/6/4 | 6/4/6/4 | 205774/205776/205774/205776 |
| Energex | 201 | 2 | 2 | 2 | 1 | 198 | 6/4/6/4 | 6/4/6/4 | 286015/286017/286015/286017 |
| Ergon | 242 | 0 | 0 | 0/2/0/2 | 2 | 240 | 4 | 0 | 17842 |
| Essential | 300 | 2/0/2/0 | 2/0/2/0 | 2 | 0 | 298 | 4/2/4/2 | 4/2/4/2 | 391692/391694/391692/391694 |
| Essential Far West | 300 | 2/0/2/0 | 2/0/2/0 | 2 | 0 | 298 | 4/2/4/2 | 4/2/4/2 | 389678/389680/389678/389680 |
| Essential Standard | 300 | 2/1/2/1 | 2/1/2/1 | 2 | 0 | 298 | 5/3/5/3 | 5/3/5/3 | 439243/439245/439243/439245 |
| Evoenergy | 26 | 2 | 2 | 2 | 0 | 24 | 6/4/6/4 | 6/4/6/4 | 14944/14946/14944/14946 |
| Horizon Power | 1 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 1 |
| Jemena | 62 | 2 | 0 | 2 | 2 | 60 | 4 | 4 | 42218 |
| P&W | 1 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 2 |
| Powercor | 314 | 2 | 0 | 2 | 2 | 312 | 4 | 4 | 216342 |
| SA Power | 333 | 2 | 2 | 2 | 1/0/0/0 | 331 | 6/4/6/4 | 6/4/6/4 | 207694/207696/207694/207696 |
| TasNetworks | 112 | 0 | 0 | 2 | 2 | 110 | 4 | 2 | 8398 |
| United Energy | 99 | 2 | 0 | 2 | 2 | 97 | 4 | 4 | 68108 |
| Western Power | 1 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 2 |
| Feed total | 2981 | 27/22/27/22 | 16/11/16/11 | 29/31/29/31 | 18/17/17/17 | 2949 | 73/57/73/57 | 67/51/67/51 | 2851370/2851386/2851370/2851386 |

The full pass found **46** feed revisions with a scoped national review and **10,789** without one. There are 95 reviewed feed rows after counting each exact location separately. **29/23/29/23** distinct revisions support any year. That leaves **10,806/10,812/10,806/10,812** without a supported annual comparison anywhere. Across the 95 rows there are 0/18/2/18 equipment exclusions and 73/57/73/57 switch candidates subject to checks. The remainder have inspection or example evidence only. Across all candidate scopes 2,851,342/2,851,360/2,851,344/2,851,360 have no usable action or cost for that home.

### Supplementary denominators

These are separate from feed revisions. Count each base family in the [manual inventory](inventory.md#other-supply) once. Treat closed references, legacy options, mixed use, solar overlays, and add-ons separately. Include EV Add On as a tariff because it replaces the daily and usage schedule. Count each remote subscription structure once. No extrapolation of the five reviewed locality examples.

| Supply | Current or conditional families | Reviewed | No projection | Unpriced for a year | Existing only |
| --- | ---: | ---: | ---: | ---: | ---: |
| Western Power | 4 | 2 | 2 | 4 | 4 |
| Horizon town | 1 | 1 | 0 | 1 | 1 family, 6 variants |
| Horizon remote | 3 | 0 | 3 | 3 | Unknown |
| NT main systems | 4 | 2 | 2 | 4 | 1 |
| NT remote | 2 | 0 | 2 | 2 | Unknown |
| Bass Strait islands | 1 | 0 | 1 | 1 | Unknown |
| Lord Howe | 1 domestic classification | 0 | 1 | 1 | Unknown |

All four homes lack an answer on each unprojected family. Missing locality or evidence stops comparison before a national row exists. The other island, isolated, and embedded populations remain unquantified. A licence alone in the [NT register](https://utilicom.nt.gov.au/electricity/licensing/register-of-electricity-licences-and-exemptions?queries_title_query=retail) cannot establish a residential product.

### Supplies with at least one answer

All other feed supplies have zero on the first four measures and every scoped candidate missing an answer. The existing website uses just its original 34 supplies. This diagnostic adds the earlier Energex component at 4005 and checks existing partial terms at shared locations, without modifying that site. The columns count rows except for distinct retailer endpoints among annual rows. Limited counts rows **without a year** and can include a seasonal pair.

| Supply | Annual rows | Distinct retailers | Both seasons | Limited | No answer |
| --- | ---: | ---: | ---: | ---: | ---: |
| AusNet 3062 | 2 | 1 | 2 | 1 | 687 |
| AusNet 3075 | 2 | 1 | 2 | 1 | 687 |
| Ausgrid 2113 | 3/2/3/2 | 3/2/3/2 | 3/2/3/2 | 0 | 1546/1547/1546/1547 |
| Ausgrid 2000 | 3/2/3/2 | 3/2/3/2 | 3/2/3/2 | 0 | 1546/1547/1546/1547 |
| Citipower 3011 | 2 | 1 | 2 | 1 | 689 |
| Citipower 3008 | 2 | 1 | 2 | 1 | 689 |
| Citipower 3104 | 2 | 1 | 2 | 1 | 689 |
| Endeavour 2113 | 3/2/3/2 | 3/2/3/2 | 3/2/3/2 | 1 | 1107/1108/1107/1108 |
| Endeavour 2150 | 3/2/3/2 | 3/2/3/2 | 3/2/3/2 | 0 | 1373/1374/1373/1374 |
| Energex 4000 | 3/2/3/2 | 3/2/3/2 | 3/2/3/2 | 0 | 1420/1421/1420/1421 |
| Energex 4005 | 0 | 0 | 0 | 1 | 1422 |
| Energex 4067 | 3/2/3/2 | 3/2/3/2 | 3/2/3/2 | 0 | 1420/1421/1420/1421 |
| Ergon 4810 | 0 | 0 | 0/2/0/2 | 2 | 72 |
| Ergon 4870 | 0 | 0 | 0/2/0/2 | 2 | 72 |
| Essential 2648 | 2/1/2/1 | 2/1/2/1 | 2/1/2/1 | 0 | 1340/1341/1340/1341 |
| Essential 2830 | 2/1/2/1 | 2/1/2/1 | 2/1/2/1 | 0 | 1348/1349/1348/1349 |
| Essential Far West 2648 | 2/1/2/1 | 2/1/2/1 | 2/1/2/1 | 0 | 1370/1371/1370/1371 |
| Essential Far West 2830 | 2/1/2/1 | 2/1/2/1 | 2/1/2/1 | 0 | 1340/1341/1340/1341 |
| Essential Standard 2648 | 2/1/2/1 | 2/1/2/1 | 2/1/2/1 | 0 | 1340/1341/1340/1341 |
| Essential Standard 2830 | 3/2/3/2 | 3/2/3/2 | 3/2/3/2 | 0 | 1525/1526/1525/1526 |
| Evoenergy 2600 | 3/2/3/2 | 3/2/3/2 | 3/2/3/2 | 0 | 572/573/572/573 |
| Evoenergy 2612 | 3/2/3/2 | 3/2/3/2 | 3/2/3/2 | 0 | 572/573/572/573 |
| Horizon Power 6725 | 0 | 0 | 0 | 1 | 0 |
| Jemena 3062 | 2 | 1 | 2 | 1 | 678 |
| Jemena 3011 | 2 | 1 | 2 | 2 | 677 |
| P&W 0800 | 0 | 0 | 0 | 2 | 0 |
| Powercor 3008 | 2 | 1 | 2 | 2 | 685 |
| Powercor 3220 | 2 | 1 | 2 | 1 | 686 |
| SA Power 5000 | 3/2/3/2 | 3/2/3/2 | 3/2/3/2 | 2/0/0/0 | 619/622/621/622 |
| SA Power 5067 | 3/2/3/2 | 3/2/3/2 | 3/2/3/2 | 0 | 621/622/621/622 |
| TasNetworks 7000 | 1 | 1 | 2 | 3 | 71 |
| TasNetworks 7250 | 1 | 1 | 2 | 3 | 71 |
| United Energy 3104 | 2 | 1 | 2 | 2 | 684 |
| United Energy 3130 | 2 | 1 | 2 | 1 | 685 |
| Western Power 6000 | 0 | 0 | 0 | 2 | 0 |

## Size and performance

Resolving the candidate set produced **2,851,437** feed rows in the existing format, against **13,533** distinct distributor and revision combinations. That is 2,837,904 repetitions beyond the first per network. Even the held representation across all feed scopes needs **2,537,511,577 bytes** of canonical network JSON before the manifest. No conclusion about final eligibility or full price-file sizes follows from this stress test.

Measured actual UTF-8 files from the builder for each group, including local sites and headers. Checked the canonical row-array contribution against each built file. Sum the array contents with commas under one header and all sites per network. The four-digit postcode and 64-character key vary at fixed length. This gives exact expanded lengths for these diagnostic rows without allocating multi-hundred-MiB strings. All 15 exceed the [decoded object limit](../../src/static.ts). The three manual examples together occupy 5,646 bytes.

| Network | Supplies | Scopes | Distinct | Unreviewed scopes | MiB | Over 4 MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| AusNet | 262 | 180780 | 690 | 180774 | 155.76 | Yes |
| Ausgrid | 228 | 350134 | 1549 | 350128 | 294.24 | Yes |
| Citipower | 47 | 32524 | 692 | 32515 | 27.37 | Yes |
| Endeavour | 155 | 205780 | 1432 | 205773 | 173.17 | Yes |
| Energex | 201 | 286021 | 1423 | 286014 | 240.81 | Yes |
| Ergon | 242 | 17842 | 74 | 17838 | 15.04 | Yes |
| Essential | 300 | 391696 | 1383 | 391692 | 331.89 | Yes |
| Essential Far West | 300 | 389682 | 1375 | 389678 | 333.54 | Yes |
| Essential Standard | 300 | 439248 | 1583 | 439243 | 376.61 | Yes |
| Evoenergy | 26 | 14950 | 575 | 14944 | 12.66 | Yes |
| Jemena | 62 | 42222 | 681 | 42215 | 35.39 | Yes |
| Powercor | 314 | 216346 | 689 | 216339 | 181.81 | Yes |
| SA Power | 333 | 207700 | 624 | 207692 | 176.86 | Yes |
| TasNetworks | 112 | 8400 | 75 | 8392 | 7.2 | Yes |
| United Energy | 99 | 68112 | 688 | 68105 | 57.61 | Yes |

### Dense comparisons

One actual postcode per network, including every in-date candidate there, with three reviewed rows and the rest held. Mac desktop, Node 26.15.1, and the built module worker in headless Chromium on an intercepted secure origin. One run, no throttling. Build includes the diagnostic terms digest, canonicalisation, and verification. Open rechecks the bytes. Node timings cover local comparison only. Worker wall time includes messaging and, for the first home, refresh from three local objects. Next three and the final repeat ran offline without more reads. Only counts, annual order, and annual amounts were compared in this benchmark. No remote transport, page rendering, production capacity estimate, or phone measurement.

| Network | Rows | Raw / gzip bytes | Build / open ms | Node ms by home | Worker ms by home | Worker repeat both ms | First reply JSON bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ausgrid 2113 | 1,549 | 1,366,948 / 155,273 | 93 / 65 | 2533/1166/2417/1167 | 2159/885/1870/758 | 2062 | 39,590,985 |
| Energex 4000 | 1,423 | 1,258,166 / 143,225 | 78 / 58 | 2150/911/1924/886 | 1846/709/1531/607 | 1612 | 36,722,449 |

JSON size is a proxy for result volume. The worker uses structured cloning. Repeating the current calculation for unpriced entries is already costly. Five actual postcode scopes produced **6,826,668 bytes** for 7,745 Ausgrid rows and **6,281,324 bytes** for 7,113 Energex rows. [Staging](../../src/ingest/edition.ts) rejected both before any object was written. Keep the guard. The full private preview's [largest object](../20261231-repository-review.md#catalogue-scale) was just 12,937 bytes.

## Independent checks and priorities

1. **Keep alternatives visible and on the correct supply.** All four homes on 2,949 feed supplies have no actionable answer. Address duplication and verify bounded downloads before transferring dense lists. At 2113 there are 1,549 Ausgrid and 1,111 Endeavour candidates, with only three annual amounts on each for both systems. At 2648 and 2830 check the exact Essential label. One Standard offer covers only 2830 of the two. Verify isolated and embedded sellers directly. Engineering effort is substantial, with separate address evidence needed.
2. **Protect decisions that can already reverse.** Independent [private billing](../national/private.md#reproduction) reproduced the exact saved selection and the worker’s supported costs to the cent on its flows. The 5000 household with both systems sees $272.81 Origin against $409.87 GloBird. Change only stored sales to decline and the same comparison becomes $795.97 against $621.54. Across the 27 routes with at least two annual estimates, the lead changed on eight when keeping stored energy. Two SA routes and six overlapping Essential routes at two postcodes account for all eight. On Essential, $378.41 Origin becomes $903.38 against $791.01 EnergyAustralia. Check solar eligibility, permissions, payment, and export terms first. Keep Flow's two SA MRE2 market revisions disputed. The [retailer index](https://flowpower.com.au/residential/pricing/sa-energy-fact-sheets/) still gives older sheets and closure wording. The historical worker still suggests disputed access. Its result cannot support a switch.
3. **Look for ordinary competition.** Homes without solar lose five cross-retailer pairs. Start with the 963 timed candidates and verify credits, eligibility, and ordinary costs against exact sources. The 2,417 remaining missing-unit cases after higher-priority flags need evidence, especially in Victoria. All 3,440 Victorian listings have a missing import-unit flag. Eleven priced routes there compare only one retailer each. Existing independently checked fact sheets cover a narrow subset. Never propagate them by name. Missing units also persist on the Endeavour and Jemena standing checks, the Powercor tiers, and the United Energy market zero. A displayed zero cannot establish free charging. Common terms may be inexpensive to check in groups, while conflicts need individual review.
4. **Separate circuit, demand, and battery conditions.** The 6,410 controlled-load records call for a general versus dedicated circuit check before attributing any benefit. Of 1,099 demand flags, the 86 strict block failures are 48 Origin, 20 Alinta, and 18 Energy Locals. Raw checks independently matched these counts, 6,183 missing units, and 988 zero-rate records. Of the latter, ten ENGIE single-rate tiers have no timed window. Check [subscription and control](https://engie.com.au/sites/default/files/2026-05/ENGIE%20battery%20set%20and%20forget%20terms%20and%20conditions%202026.pdf) separately. Another 78 records contain tiny positive rates. The [Energex market example](https://cdr.energymadeeasy.gov.au/momentum/cds-au/v1/energy/plans/MOM1162908MRE2%40EME) gives 6 × $0.181 = $1.086 versus 6 × $0.204 = $1.224. Its evening kW wording still conflicts with KWH and midnight fields. Hold the bill. Demand settlement and variable plans require more evidence than a simple clock check.
5. **Check options in thin markets individually.** No second annual amount in Tasmania, and no supported year on Ergon. [Aurora](https://www.auroraenergy.com.au/residential/products/residential-all-prices) still distinguishes 93 from 32. Keep the original parser mismatch in the historical join. Preserve the narrower later inspection checks. [Ergon](https://www.ergon.com.au/retail/residential/tariffs-and-prices/residential-tariffs) confirms the smart-meter requirement. All 20 regulated Ergon details end at 30 June 2027 00:00 UTC. The nine regulated Aurora listings do not specify an end. Neither circumstance extends a reviewed benefit. Check [DMO dates](https://www.aer.gov.au/industry/retail/default-market-offer) and each local successor separately. In WA and NT, a few schedules can change a real decision. With 2, 8, and 4 kWh across the three periods, moving 6 kWh drops Perth timed cost from $6.90 to $4.12 against $5.85 flat. In Darwin timed changes from $5.13 to $4.68 against $5.06. Broome stays at $5.85. These independent daily checks include supply and GST. No annualisation, battery permission, or assumed access to the additional tariffs.

## Verification and effort

The offline diagnostic took 4 min 35 s wall time alongside other checks. It built 90 distinct feed cases containing 90,665 rows, plus the three manual cases. All 372 comparisons completed, representing 11,936 first visits after grouping. No row failed diagnostic validation or vanished during comparison. The 2,851,342 unreviewed scopes still lack a real projection. A separate more granular run split groups by neighbouring networks, yielding 151 cases including manual. Confirmed identical per-network populations, bytes, annual totals, retailer counts, access, and seasonal counts. Limited counts above use the final equipment check, excluding unusable actions. The [original selection](../national/private.md#private-acceptance) still has 27/22/27/22 pairs and 16/11/16/11 across retailers. Independently checked annual and distinct endpoint counts from the scoped inputs for every supply.

Collection took 3 min 47 s, overlapping development. I estimate about four minutes of active source inspection and evidence reconciliation separately from about twelve minutes of engineering, verification, and reporting during this session. These are coarse agent effort estimates. They do not measure human review, signing, or a recurring service cost. Measurements depend on active workload. No review dates or public rights were renewed.

## Reproduction

Follow the [private capture procedure](inventory.md#private-replay) and [private regression checks](../../TESTING.md#private-website). Keep raw evidence and results in ignored storage. Recreate the independent digest from raw sets in a separate reader. For each `distributor/postcode` hash compact UTF-8 JSON of the sorted distinct arrays `[endpoint, planId, lastUpdated]`, then hash the compact object of digests sorted by key. No Unicode escaping. Use the independently observed digest below only for this inventory.

```sh
expected=98a956958a86f953a21008501242abbaad60ec78b57036a4b9831e8c1ef62f41
mise exec -- node audit/market/analyse.mjs market-dec31 "$expected"
mise exec -- npm run build
mise exec -- node audit/market/analyse.mjs market-dec31 "$expected" --dense
```

The [analysis](analyse.mjs) requires the original `.enket/beta/selection.json` and digest, the [reserved inputs](../national/reviewed.mjs), and the ignored feed capture. It stops on incomplete listings, changed review commitments, inventory disagreement, or a stale comparison deadline. Investigate failed rows before accepting totals. Results are newline-delimited JSON. Weight only the unreviewed groups by `repeat`. The [dense check](dense.mjs) requires local Chromium. Run it separately from other benchmarks. [Portable cases](../../test/integration/audit/market-comparison.test.ts) verify that a valid purchase schedule still needs eligibility, that changed scopes or bytes cannot inherit reviews, and that held and missing rows stay in the denominator.
