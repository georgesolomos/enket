# P6 · Compare offers and operating policies

**Would you take a lower bill today or keep energy for tomorrow?**
Compare both the bill and the value of the remaining charge. For
captured offers with unresolved terms, [compareWindows](windows.md) tests conditional clock and daily volume interpretations independently of dispatch.

## Matched scenarios

Run `mise exec -- node examples/scenarios.ts` for [three weather cases](../../examples/scenarios.ts) with identical equipment and household routines. Each case lasts two days. All figures are synthetic. The table uses 25¢ per stored kWh to account for differences in end charge.

| Offer and fixed policy | Sunny summer | Winter | Consecutive cloudy days | Worst tested cost | Least stored above reserve at 8 pm |
| --- | ---: | ---: | ---: | ---: | ---: |
| Free afternoon, self-consumption | −$2.80 | $5.46 | $10.93 | $10.93 | 0 kWh |
| Free afternoon, scheduled charging | −$2.81 | $2.29 | $3.72 | $3.72 | 5.157 kWh |
| Free afternoon, charging and selective export | −$5.66 | $2.34 | $4.41 | $4.41 | 0.736 kWh |
| Flat, self-consumption | −$3.08 | $4.65 | $8.75 | $8.75 | 0 kWh |
| Flat, scheduled charging | −$3.08 | $4.65 | $8.75 | $8.75 | 0 kWh |
| Flat, charging and selective export | −$5.66 | $4.70 | $8.75 | $8.75 | 0 kWh |
| Capped free tier, each policy | Pending | Pending | Pending | Unknown | Unknown |

The scheduled policy only buys for storage at zero or below, so it never triggers on the flat offer. On the free afternoon offer, selective export improves the sunny case by $2.85 but costs 69¢ more in the cloudy case. A household wanting more energy in reserve for the evening can see what it would give up for the extra export income.

**What changes the winter choice?** With selective export the battery sells 10.074 kWh at 28¢/kWh. The $2.82072 credit is included in the bill. The bill falls from $3.58 to $2.34. Scheduled charging ends with about 5.158 kWh more in storage. Rerunning the same weather and policies with different assumptions about that energy shows when the choice reverses.

| Value of stored energy | Scheduled adjusted cost | Selective adjusted cost | Selective minus scheduled |
| --- | ---: | ---: | ---: |
| 23¢/kWh | $2.39 | $2.34 | −$0.05 |
| 25¢/kWh | $2.29 | $2.34 | +$0.05 |
| Unknown | Withheld | Withheld | Withheld |

The two bills remain available in every row. The unrounded crossover is about 24.05¢ per stored kWh. The illustrative 25¢ assumption carries no prediction about tomorrow's weather or prices.

### API and interpretation

Call [compareScenarios](scenarios.ts) with one decision instant, household, list of cases, list of policies and the candidates. Each case supplies a scenario with a unique ID and optional independent day assumptions. The engine runs every policy on every offer in each case. Each policy keeps the same parameters across cases and only sees current interval information. All offers share the load, PV, calendar, resolution, starting charge and terminal rules within a case.

- The optional `reference` selects a fixed offer and policy by zero-based input indices. `differenceAUD` subtracts the reference's displayed adjusted cost in the same case. Negative means cheaper. No reference, or either result missing a modelled cost, gives null. Reordering inputs requires updating the reference.
- Each offer retains its evidence, screening and day estimates. Each policy has runs and coverage including missing outcomes. A missing case withholds the policy range. So do differing elapsed durations, interval lengths, initial charge, terminal minimum or stored energy value across cases. Individual matched results stay available. Use separate calls to test changed assumptions. Best and worst retain tied scenario IDs. The cases carry no probabilities.
- `freeHouseholdWh` counts grid energy used directly by the home within the free allowance. `freeGridChargeWh` counts AC input to the battery. `selectedExport` tracks the chosen positive rate path, including passive solar and battery sales. A null selection means no matching active band. A zero quantity means the band was active but unused. A selected band may have an ordinary rate. The credit is withheld on diagnostic flows with unresolved settlement.
- Evening samples measure stored Wh above reserve at 20:00 in the site's time zone on each day, rounded down to whole Wh. This is an illustrative checkpoint after evening demand begins. It cannot establish outage support or deliverable AC energy. Missing battery or an interval straddling the checkpoint leaves the aggregate unknown. Prices can still be calculated.
- `focus` follows the owner's priority order, with duplicate priorities shown once. Lower downside shows the highest tested adjusted cost. Higher surplus shows the lowest, which can still be a cost. Reserve coverage shows the least evening headroom. Stable rates shows the contractual fixed flag, presence of variation wording and the two pricing bases. Simpler operation highlights the required modes and actions. Changing the order leaves the calculations and offer order intact. There is no weighted score.

Use `--json` to inspect the projection locally. For a [portable report](../report/README.md) including the original inputs, run `mise exec -- node examples/report.ts`. See [matched scenario tests](../../test/integration/comparison/scenarios.test.ts).

## Evidence and one scenario

Run `mise exec -- node examples/comparison.ts` for the [winter example](../../examples/comparison.ts). Add `--json` to inspect the result in memory. All three offers are synthetic and use the same scheduled policy and two days of load and solar.

| Offer | Zero import tier | Independent evening export estimate | Bill | With end charge valued at 25¢/stored kWh |
| --- | --- | --- | ---: | ---: |
| Free tier | 11 am–2 pm, 12 kWh, P1D | Bounded | Pending | Pending |
| Free afternoon | 11 am–2 pm, assumed uncapped | Bounded | $3.58 | $2.29 |
| Flat | None | Bounded | $4.65 | $4.65 |

**What can the owner learn about the first offer?** There is a zero tier and a separate 28¢/kWh rate from 5 to 9 pm. Check tier order, how household usage shares the 12 kWh and when the allowance resets. The first offer has no assumed daily charging allowance. Even supplying one cannot clear the published tier hold.

The independent evening case assumes a full 32 kWh battery, 2 kWh reserve, 95% discharge efficiency and 500 W of household demand for four hours. The 5 kW inverter leaves 4.5 kW for sale, up to 18 kWh worth $5.04 in gross credit under the synthetic export assumptions. The household may reach 5 pm with much less stored energy. Only dispatch links earlier charging to that evening. Never add an independent estimate to the bill.

## Reading a comparison

[compareScenario](compare.ts) takes one household, decision instant, scenario, policy and optional [day assumptions](../opportunities/README.md), plus candidates in display order. It returns one row per candidate. Keep these parts separate.

- **evidence** contains brand, plan ID and revision, source clock, supply, import and export bands, decimal prices, volumes, periods, exact zero tiers, timed export pointers, VPP basis, unverified leads and holds. Paths refer to the source detail's data object. The category flags wholesale or adjusted exposure in either direction. Inspect each direction's basis separately. An adjusted import can still have a zero tier worth investigating and a published export rate. A timed export need not be a premium. A listed tier has no implied battery rights. A null volume means absent. Absolute feed-in dates retain their year. Check them against the comparison calendar before treating a listed rate as applicable. The [SA pilot](../../audit/sapn/README.md) found two historical rates on a newer offer.
- **screen** reports plan and benefit checks by code, source path and outcome, plus consent vetoes, outstanding questions, effort and any retailer dispatch restriction. A shortlisted plan can still lack usable terms. Excluded rows keep their evidence for explanation. They receive no day estimate or dispatch.
- **assumptions** are trusted [scenario terms](../opportunities/day.ts) for this revision only. The original evidence holds stay visible even where an explicit scenario assumption resolves a feed-in question. Missing or mismatched terms leave the requirements unknown. A permission or veto from another revision cannot carry over.
- **day** keeps independent charging and export alternatives for the first complete contract day starting at the common instant. A hold on one direction can leave the other bounded. Mandatory retailer control can leave a physical ceiling with no value attached. Null means no day assessment was available or requested.
- **result** preserves the [dispatch outcome](../dispatch/README.md). Only modelled outcomes have adjusted costs. Unpriced runs keep energy summaries and an independently settled bill if only the stored energy value is missing. Missing, infeasible, excluded and unresolved results have no implied cost.

## Three times

1. `at` is the explicit instant for availability and household screening. A revision can be available then even if the weather sample predates it. This is a check against the supplied revision, not a reconstruction of the catalogue at that instant.
2. `scenario.start` sets the calendar for all offers. The same UTC instants, interval count and duration define the half-open range. The billing engine applies each contract's weekday, season, UTC offset and daylight saving rules. The entire priced range must fit the revision. An eligible September revision run against a July calendar stays shortlisted with a `revision-start` blocker. An end exactly at the revision limit is allowed. An earlier complete day can still be examined independently if a later day crosses expiry.
3. Optional `scenario.solarBasis.sourceStart` records the original weather start. To test July weather next winter, supply the intended new common calendar start explicitly and check the alignment of the input traces. No shifting, resampling, synthetic DST intervals or contract extensions happen automatically.

A two-day Adelaide winter trace beginning at 14:30 UTC starts at local midnight and 00:30 AEST. The AEST offer has a partial supply day. It keeps its source windows but receives a `partial-contract-day` blocker. No extra half hour is invented. On local DST transitions a complete first day can be 23 or 25 hours.

## Private evidence

Use [cachedCandidate](../interpret/inspect.ts) in Node with the collector root, endpoint and opaque plan ID. Pass the returned object to `compareScenario`. Cached candidates carry the snapshot, detail digest, retrieval instant, review ID, review state at read time and any active expiry. They only supply evidence. An approved human or AI-assisted interpretation cannot authorise a tariff.

The [projection](evidence.ts) excludes raw details, display and contract prose, private eligibility explanations and review findings. The result still describes a household's choices and is private. The [report reader](../report/files.ts) accepts a versioned envelope and requires independent candidates for replay. [Portable tests](../../test/integration/comparison/scenario.test.ts) cover mixed outcomes and clock boundaries. [Cached evidence tests](../../test/integration/ingest/cached.test.ts) verify that approval grants no permission. [Offline replay](../../audit/readiness.mjs) checks evidence retention on the discovery archive.

## Detailed benchmark limits

At 20:00, use the [whole Wh](../dispatch/storage.ts) from the interval ending at the checkpoint. The fractional display can lose precision. Starting at 16,384 Wh and adding 1 Wh at 0.999999999999 efficiency leaves 14,384 whole Wh above a 2,000 Wh reserve. The exact balance misses a 16,385 Wh terminal minimum. With a 25¢/kWh terminal value, the displayed credit is $0.00025. [The comparison test](../../test/integration/comparison/scenario.test.ts) checks the separate decisions.

A late gap or overlap invalidates the affected direction throughout the range. Only a confirmed schedule with no free minutes establishes zero direct saving. Complete days follow changes of civil date, including skipped and repeated midnight. A declared empty metering list still leaves the total unresolved without evidence of applicability.

Match the exact period, rate revision, eligibility, physical flows, and opening and closing charge before using a run for validation. The [v1 scenario difference](scenarios.ts) subtracts rounded amounts for display. Neither it nor the rounded bill can establish either [yearly threshold](../../DECISIONS.md#approximate-yearly-costs).

### Performance baseline

Run `mise exec -- npm run bench:scenarios` in a fresh process. The [benchmark](../../test/benchmark.ts) measures [three offers, three policies, and three two-day cases](../../examples/scenarios.ts) together, including 18 modelled and nine unresolved results. It times the first Node call after imports, warms up five times, and reports nearest-rank percentiles over 30 more calls. Memory covers the entire Node process through the comparison loop. Bundling runs afterwards.

At P8c on an Apple M1 Pro with Node 26.15.1, one run took 38.53 ms on the first call, 9.83 ms at p50, and 11.49 ms at p95. Resident memory was 103.2 MiB before the first call and peaked at 169.8 MiB. The minified engine was 510,043 bytes (112,610 gzip). The classic parity worker including research code was 523,908 bytes (117,749 gzip). These are local reference measurements. See [browser measurements](../../audit/regional/browser.md#local-performance) for static loading, worker heap, and offline edits on desktop, emulated phone, and a [physical Android phone](../../audit/regional/browser.md#physical-phone). Time to a first shortlist remains a separate usability check. Timing is outside the CI pass criteria.
