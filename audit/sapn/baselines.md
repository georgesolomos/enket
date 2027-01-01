# P9 · South Australian regression baselines

Use the revision named in each section to reproduce a historical comparison. For new work see the [national tests](../../TESTING.md#national-comparison-and-validation).

## Daily revision migration

At `05316f1`, a single record per endpoint blocked a second circuit even when the general-use timer matched.

**Measured against the next population.** I used the pinned [study loader](study.ts) and [driver's selection](study.mjs). For the 38 unmatched `midday.shape === 'daily-24kWh'` records, I checked the cohort by digest and tried each separately through `buildCatalogue` in memory, using its exact scope, recorded circuit presence, null fair-use example and no corrections. I also inspected `dailyTerms` separately to locate the boundary. This diagnostic grants no approval.

| Observed at this commit | Records | Consequence |
| --- | ---: | --- |
| Existing daily revisions accepted | 6 | Keep as controls. |
| Standing, same endpoint, parsed with conditional split, rejected at the catalogue refinement | 5 | One Alinta, one GloBird, two Lumo and one Powershop. Compared with the existing row at each endpoint, four differ in controlled-load block count. One Lumo matches on count, meter list, clock, season, availability and tail. All need separate evidence review. |
| Other rejections | 27 | Product, endpoint or circuit shape failed earlier. Two market records even gave a split when calling the parser alone. Keep the outer product checks. |

The 38 span **14 endpoints**. The [broader study](charging.md#winter-charging-after-heating) has 38 physical examples, 34 conditional splits and four conflicting hours. Its screening question differs from admission to this catalogue. Neither count justifies lowering the checks to accept a seventh.

After [classifying all 90 revisions](revisions.md), `c6c784e` replaced the endpoint singleton with [exact lookup](../../src/home/daily.ts) within 5000/SAPN. Match endpoint, full ID and update before checking terms. Reject duplicate and absent matches. [Catalogue validation](../../src/home/catalogue.ts) and [dated results](../../src/home/dated.ts) use the same record.

[Portable tests](../../test/integration/offers/daily.test.ts) kept independent expectations for the original six and exercised a synthetic pair without shipping test approvals. A one-off comparison against `ac08237` matched 80 complete JSON responses by key and byte. The [mixed test](../../test/integration/offers/radian.test.ts) checks catalogue and response compatibility together. The later Lumo and GloBird additions use [separate dated coverage](study.md#additional-dated-coverage). The [historical join](historical.ts) still depends on `!r.household` meaning no recurring example.

The later [regional contract](../regional/catalogues.md) moved changing facts into reviewed files and retained independent validation. Check the [listing](revisions.md#listing-agreement) and [incentive](revisions.md#lumo-incentive-review) failures separately from membership.

## Worked checks at `05316f1`

For battery only on 12 and 14 June 2027, the first six daily offers allowed the same physical refill. The original fixed-AEST CovaU timer was later superseded by the [local standing review](daily.md#covau-standing-clock).

[`example` and `household`](../../src/home/day.ts) default to 32 kWh usable, 2 kWh protected, 10 kW inverter and 6 kW import. With 4.7 kW heating, six half hours give 14.1 kWh inside and 4.7 outside. The battery has space and later demand for more than **(6 − 4.7) × 3 = 3.9 kWh AC input**. `allocate` uses `firstTier` to put the house first. Of the remaining 9.9 kWh, 6 kWh goes unused. Delivery is 3.9 × 0.95² = **3.51975 kWh**. Declining grid charging leaves the physical 3.9, house 14.1 and unused 9.9. Permission remains unknown even on Allow.

[Quantity tests](../../src/home/midday.test.ts) isolate power, demand, reserve and exhaustion. [Daily integration tests](../../test/integration/offers/daily.test.ts) fix both dates, the clock exception, different meter lists, tails, veto, expiry, missing evidence and mutated worker inputs. With 10 kW solar, 3.9 kWh is now the **solar charge** and the useful grid refill is 9.396398891967 kWh. [Regional replay](coverage.mjs) uses that second home. It cannot stand in for the battery-only test.

### Why EVMax earns separate behaviour

[`saleExample` and `storedSaleHold`](../../src/home/dated.ts) assume 1 spare AC kWh after home use at 16:00, even though the monthly model has no solar then. In a half hour that requires 2 kW of array and inverter, with spare capacity assumed. Storing needs 0.95 kWh above reserve. Test 1.99/2 kW and 2.94/2.95 kWh usable. No battery, Set and forget or a veto leaves only direct sale. Balanced's recurring sale fraction has no role here.

| Adelaide sample | Paying hours from 16–23 AEST | Direct at 16:00 | 0.9025 kWh at 20:30 | Gain from waiting |
| --- | --- | ---: | ---: | ---: |
| 12 January 2027 | 16:30–23:30 | 0¢ | 1.805¢ | +1.805¢ |
| 12 June 2027 | 15:30–22:30 | 2¢ | 1.805¢ | −0.195¢ |

The previous overnight band must also apply. A missing outside price holds January's direct amount and difference while preserving the evening amount and June comparison. [Tests](../../test/integration/offers/evmax.test.ts) check both missing-price directions, the overnight join and the last second of a complete day. Replacing this with [`solarSale`](../../src/home/sales.ts) would optimise away the losing route and conceal why waiting loses in June. Keep both questions.

## Nationwide cost

Local measurements at `05316f1` used different workloads. The trace benchmark runs 27 two-day scenarios. Compare the household result only with the same fixtures.

| Local measurement on M1 Pro, Node 26.15.1 | First / warm p50 / p95, ms | Process RSS before / peak, MiB |
| --- | --- | --- |
| README trace reference | 38.53 / 9.83 / 11.49 | 103.2 / 169.8 |
| Fresh `npm run bench` at review | 36.87 / 9.55 / 11.11 | 105.6 / 173.3 |
| Separate one-off `compareHome` run | 27.62 / 6.87 / 11.75 | 113.5 / 168.6 |

The [benchmark](../../test/benchmarks/scenarios.ts) measured minified engine and research parity worker at 550,477 and 565,921 bytes (125,097 and 130,934 gzip), up from 510,043 and 523,908 (112,610 and 117,749 gzip) in the README. The difference covers intervening work. It cannot be attributed to daily offers alone.

For the household row I built the [mixed worker catalogue](../../test/worker/parity.mjs) once in a fresh Node process using [19 recurring and nine dated inputs](../../test/fixtures/archived.ts), test correction and separate quote. Timed `compareHome` with `createRequest()` after build, five warm-ups then 30 calls, nearest ranks 15 and 29. RSS includes imports, fixtures and builder. Compact JSON was 22,062 bytes (4,168 gzip) in and 68,663 bytes out. No network, UI, worker startup or message copying was timed.

## Production survey

Oxlint 1.99.0 at `f48ef38` reported 35 functions above complexity 20 and 42 nested ternaries. The largest catalogue and daily terms scores were 115 and 76. Use the [current review procedure](../../TESTING.md#readability-review) when changing code.

| Area | Functions above 20 | Nested ternaries | First question to trace |
| --- | ---: | ---: | --- |
| Household | 9 | 13 | Can the home still use a sale estimate when purchases are unknown? |
| Ingestion | 9 | 8 | Which exact revision passes the product and circuit checks? |
| Interpretation | 4 | 3 | Is the rate applicable to this time and quantity? |
| Billing and dispatch | 3 | 1 | When do tariffs change and how much can the battery deliver? |
| Comparison, components and opportunities | 6 | 10 | Which partial comparison survives a missing term? |
| Reports | 2 | 2 | Can a saved comparison be independently replayed? |
| Top-level source | 2 | 5 | Do household preferences or eligibility exclude a plan? |

## Comparison baseline

The original P9 comparison used the fixtures at `f48ef38`.

Use identical portable inputs from each revision. Compare UTF-8 `JSON.stringify` output for each complete catalogue and result in order. Keep captures local. The [independent tests](../../TESTING.md#choosing-the-test-boundary) establish expected prices and decisions separately.

1. Build each catalogue at the [fixture instant](../../test/fixtures/home.ts) with [archivedInputs, studyDatedInputs and studySubscriptionInputs](../../test/fixtures/archived.ts) in that order and the [separate quote](../../test/fixtures/offers/agl-rewards.ts). Use listed credits first, then the [test correction](../../test/fixtures/pilot.ts).
2. For each catalogue use postcode 5000 with both systems, solar only, battery only and neither. Start each case from a fresh `createRequest`. Leave optional settings absent unless specified.
3. Capture the first visit, then all 27 combinations of strategy, import filter and circuit with the exact OVO704473MRE26@EME revision pinned.
4. Capture the quote pinned with fixed AEST and both grid charging and stored sales declined. Finally use no pin, Maximise earnings, fixed AEST, late payment, no evening incentive, zero reward percentage and no assumed daily tier.

That gives two catalogues of 92 revisions plus the quote and 240 comparisons. Check [worker parity and relevant private replays](../../TESTING.md#running-the-checks) separately.
