# P1a · Catalogue discovery

24 December 2026 · [Machine-readable counts and endpoint coverage](summary.json)

**Use deterministic extraction first.** Extract timed imports, zero-price blocks, volume limits and export schedules as independent features. Group repeated wording for review. Keep the decision to apply a benefit tied to an exact offer and network. Wholesale modelling and AI interpretation can wait.

## Coverage

The later [P9 national inventory](national.md) breaks down the listings, the 920 selected details and the 981 captures including pilots by network. It reconciles the original 80 timed export schedules in the sample with 79 recognised by the comparison rules.

The [AER January directory](https://www.aer.gov.au/documents/consumer-data-right-energy-retailer-base-uris-and-cdr-brands) supplied 76 unique base paths. All returned lists. 37 returned residential electricity offers across 38 distinct trimmed CDR brands. An endpoint can carry multiple brands. These counts describe the [AER feed](https://www.aer.gov.au/energy-product-reference-data), including Victorian records. They exclude WA, NT and products absent from that directory.

| List measure | Count |
| --- | ---: |
| Residential electricity offers keyed by endpoint and plan ID | 11,674 |
| Energy Made Easy / Victorian Energy Compare ID suffixes | 8,224 / 3,450 |
| Market / standing / regulated | 9,302 / 2,343 / 29 |
| Distinct titles within endpoint, brand and offer type | 1,749 |
| Apparent families after name cleanup | 842 |
| Deferred Amber and wholesale or estimate title matches | 524 |
| Remaining offers / apparent families | 11,150 / 800 |

Origin returned 3,962 rows across all fuels with four repeated IDs. Re-querying with fuelType=ELECTRICITY gave 3,197 unique rows and the identical set of 1,762 residential electricity IDs. Check uniqueness as well as page totals before inferring withdrawals.

[Grouping](selection.ts) removes common geography, date, tariff and controlled-load modifiers. It can merge different products or split a single product. The groups are research hypotheses. Never inherit prices, eligibility or control requirements by title. The wholesale filter is deliberately approximate. Seven retained details still mentioned wholesale or spot prices, which warrants checking before pricing.

## What the sample tells us

We took one deterministic example per retained family and a second example for 120 families with a different distributor set. All 920 details matched the listed identity, title, brand and last update. This gives broad coverage of naming variants and **does not estimate market prevalence**. A pair can also differ by meter type or tariff. Geography alone cannot explain the differences.

| Evidence in 920 details | Offers | Endpoints |
| --- | ---: | ---: |
| Scheduled import bands | 555 | 33 |
| A timed import tier priced at exactly zero | 127 | 26 |
| Zero-priced tier with explicit volume | 114 | 25 |
| Positive timed rate up to $0.000001/kWh | 9 | 2 |
| Timed export schedule | 80 | 12 |
| Multiple distinct prices across timed export entries | 73 | 12 |
| Export volume field | 99 | 16 |
| Demand charges | 94 | 12 |
| Controlled load | 542 | 31 |

Rows overlap. A zero tier is evidence of a pricing opportunity. Check eligibility, tier order, daily or billing-period allowance, circuit exclusions and grid-to-battery rights. Missing volume does not establish unlimited charging. Different export prices may belong to separate schemes. Confirm applicability and stacking before calling a rate a premium.

The sample contained five pricing models and 66 coarse tariff structures. [The structure test](features.ts) combines pricing model, import block kinds, tiering, season ranges, demand, controlled load, export types and export volumes. It excludes actual times and prices. Only **28 of 120** pairs shared even this structure. Each offer needs its own parsed schedule.

### What can be reviewed once?

| Text source | Entries | Distinct wording | Identical wording across pairs with either side present |
| --- | ---: | ---: | ---: |
| Incentives | 702 | 141 | 42 / 58 |
| Eligibility | 673 | 206 | 54 / 79 |
| Discounts | 274 | 55 | 27 / 38 |
| Contract terms | 920 | 137 | 79 / 120 |

Wording combines available labels, information, descriptions and incentive eligibility. Normalisation folds case and whitespace while retaining numbers. Pair comparison uses sorted lists including duplicates. Unique counts describe text, not independent rules. Group identical text for triage and version decisions with their surrounding tariff and jurisdiction. Never propagate permission or a credit solely on a wording match.

### Three checks that changed the design

* **Preserve decimals.** Four-hour free usage appears in GLO820252MR@VEC with a $0.000001 tier. MOM1123751SRE2@EME contains $0.00000001. Across the sample, 39 offers had timed rates requiring more than six decimal places. Keep exact source prices and flag near-zero values separately. All five free-text hits without an exact zero window had a near-zero tier.
* **Look beyond the rate table.** In GLO764992MR@VEC, incentive eligibility text contains the 15 kWh evening export limit, 10¢ inclusive rate and low-import threshold. The structured feed-in entry is single-rate. The [SA example](../README.md) puts similar details in incentive descriptions. Capture both. Separate membership, enrolment, permission to dispatch and reward-specific requirements. The [current participation rule](../../src/interpret/README.md#interpretation-contract) assumes enrolment for VPP-labelled offers unless explicitly optional or covered by a manual exception. An owner declining enrolment can therefore exclude the offer. Dispatch rights remain separate.
* **Treat text matches as leads.** Three premium keyword hits lacked differing timed export prices. One was the Victorian ZEROHERO example. Two Momentum Solar Surplus records used “extra export” in a volume-tier explanation. A keyword alone would misclassify both. There is no independently labelled market-wide dataset here to establish precision or recall.

## Decisions at the discovery checkpoint

1. P1b should archive raw versioned responses with timestamps, validate every page, reconcile duplicates and retain the last good snapshot on partial failure. Separate changes in prices, schedules and contractual wording.
2. P1c should prioritise free charging and premium export extraction. Preserve source field paths for each feature and collect uncertain claims for review. Measure the remaining review workload before considering AI. Leave wholesale-linked offers visible as a distinct category without modelling returns.

## Replay with Node 26

From the repository root, the first two commands use the network for missing entries. They reuse ignored files in audit/raw/discovery. Use a clean checkout for a new capture. The directory is pinned in endpoints.txt. The live feed changes and cannot reproduce withdrawn revisions.

```sh
node audit/discovery/fetch.mjs list
node audit/discovery/fetch.mjs details
node audit/discovery/report.mjs | diff - audit/discovery/summary.json
node --test test/*.test.ts
```

Lists use x-v 1 with 1,000 rows per page. Detail requests use x-v 3, at most three workers. Within each family the smallest SHA-256 of endpoint/planId selects the first offer, then the first different distributor set. Pairs are selected by the first offer's hash. The offline report reads only selected details. Raw responses remain local. Tests run without cached data.
