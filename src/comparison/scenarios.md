# Interpreting a trace comparison

Use the [matched examples](README.md#matched-scenarios) to compare policies.
For one result, follow the [candidate](#reading-a-comparison) from evidence
to bill. Check the [three dates](#three-times) when a shortlisted offer
has no price. For archived offers use the
[private evidence rules](#private-evidence).

## Comparing several cases

Call [compareScenarios](scenarios.ts) with one decision instant, household,
list of cases, list of policies, and the candidates. Each case supplies a
scenario with a unique ID and optional independent day assumptions. The engine
runs every policy on every offer in each case. Each policy keeps the same
parameters across cases and only sees current interval information. All offers
share the load, PV, calendar, resolution, starting charge, and terminal rules
within a case.

- The optional `reference` selects a fixed offer and policy by zero-based input
  indices. `differenceAUD` subtracts the reference's displayed adjusted cost in
  the same case. Negative means cheaper. No reference, or either result missing
  a modelled cost, gives null. Reordering inputs requires updating the
  reference.
- Each offer retains its evidence, screening, and day estimates. Each policy
  has runs and coverage including missing outcomes. A missing case withholds
  the policy range. So do differing elapsed durations, interval lengths,
  initial charge, terminal minimum, or stored energy value across cases.
  Individual matched results stay available. Use separate calls to test changed
  assumptions. Best and worst retain tied scenario IDs. The cases carry no
  probabilities.
- `freeHouseholdWh` counts grid energy used directly by the home within the
  free allowance. `freeGridChargeWh` counts AC input to the battery.
  `selectedExport` tracks the chosen positive rate path, including passive
  solar and battery sales. A null selection means no matching active band. A
  zero quantity means the band was active but unused. A selected band may have
  an ordinary rate. The credit is withheld on diagnostic flows with unresolved
  settlement.
- Evening samples measure stored Wh above reserve at 20:00 in the site's time
  zone on each day, rounded down to whole Wh. This is an illustrative
  checkpoint after evening demand begins. It cannot establish outage support or
  deliverable AC energy. Missing battery or an interval straddling the
  checkpoint leaves the aggregate unknown. Prices can still be calculated.
- `focus` follows the owner's priority order, with duplicate priorities shown
  once. Lower downside shows the highest tested adjusted cost. Higher surplus
  shows the lowest, which can still be a cost. Reserve coverage shows the least
  evening headroom. Stable rates shows the contractual fixed flag, presence of
  variation wording, and the two pricing bases. Simpler operation highlights
  the required modes and actions. Changing the order leaves the calculations
  and offer order intact. There is no weighted score.

Use `--json` to inspect the projection locally. For a
[portable report](../report/README.md) including the original inputs, run
`mise exec -- node examples/report.ts`. See
[matched scenario tests](../../test/integration/comparison/scenarios.test.ts).

## Reading a comparison

[compareScenario](compare.ts) takes one household, decision instant, scenario,
policy, and optional [day assumptions](../opportunities/README.md), plus
candidates in display order. It returns one row per candidate. Keep these parts
separate.

- **evidence** contains brand, plan ID, revision, source clock, supply,
  import and export bands, decimal prices, volumes, periods, exact zero tiers,
  timed export pointers, VPP basis, unverified leads, and holds. Paths refer to
  the source detail's data object. The category flags wholesale or adjusted
  exposure in either direction. Inspect each direction's basis separately. An
  adjusted import can still have a zero tier worth investigating and a
  published export rate. A timed export need not be a premium. A listed tier
  has no implied battery rights. A null volume means absent. Absolute feed-in
  dates retain their year. Check them against the comparison calendar before
  treating a listed rate as applicable. The
  [SA pilot](../../audit/sapn/pilot.md) found two historical rates on a newer
  offer.
- **screen** reports plan and benefit checks by code, source path, and outcome,
  plus consent vetoes, outstanding questions, effort, and any retailer dispatch
  restriction. A shortlisted plan can still lack usable terms. Excluded rows
  keep their evidence for explanation. They receive no day estimate or
  dispatch.
- **assumptions** are trusted [scenario terms](../opportunities/day.ts) for
  this revision only. The original evidence holds stay visible even where an
  explicit scenario assumption resolves a feed-in question. Missing or
  mismatched terms leave the requirements unknown. A permission or veto from
  another revision cannot carry over.
- **day** keeps independent charging and export alternatives for the first
  complete contract day starting at the common instant. A hold on one direction
  can leave the other bounded. Mandatory retailer control can leave a physical
  ceiling with no value attached. Null means no day assessment was available or
  requested.
- **result** preserves the [dispatch outcome](../dispatch/README.md). Only
  modelled outcomes have adjusted costs. Unpriced runs keep energy summaries
  and an independently settled bill if only the stored energy value is missing.
  Missing, infeasible, excluded, and unresolved results have no implied cost.

## Three times

1. `at` is the explicit instant for availability and household screening. A
   revision can be available then even if the weather sample predates it. This
   checks only the supplied revision.
2. `scenario.start` sets the calendar for all offers. The same UTC instants,
   interval count, and duration define the half-open range. The billing engine
   applies each contract's weekday, season, UTC offset, and daylight saving
   rules. The entire priced range must fit the revision. An eligible September
   revision run against a July calendar stays shortlisted with a
   `revision-start` blocker. An end exactly at the revision limit is allowed.
   An earlier complete day can still be examined independently if a later day
   crosses expiry.
3. Optional `scenario.solarBasis.sourceStart` records the original weather
   start. To test July weather next winter, supply the intended new common
   calendar start explicitly and check the alignment of the input traces. No
   shifting, resampling, synthetic DST intervals, or contract extensions happen
   automatically.

A two-day Adelaide winter trace beginning at 14:30 UTC starts at local midnight
and 00:30 AEST. The AEST offer has a partial supply day. It keeps its source
windows but receives a `partial-contract-day` blocker. No extra half hour is
invented. On local DST transitions a complete first day can be 23 or 25 hours.

## Private evidence

Use [cachedCandidate](../interpret/inspect.ts) in Node with the collector root,
endpoint, and opaque plan ID. Pass the returned object to `compareScenario`.
Cached candidates carry the snapshot, detail digest, retrieval instant, review
ID, review state at read time, and any active expiry. They only supply
evidence. An approved human or AI-assisted interpretation cannot authorise a
tariff.

The [projection](evidence.ts) excludes raw details, display and contract prose,
private eligibility explanations, and review findings. The result still
describes a household's choices and is private. The
[report reader](../report/files.ts) accepts a versioned envelope and requires
independent candidates for replay.

[Portable tests](../../test/integration/comparison/scenario.test.ts) cover
mixed outcomes and clock boundaries.
[Cached evidence tests](../../test/integration/ingest/cached.test.ts) verify
that approval grants no permission. [Offline replay](../../audit/readiness.mjs)
checks evidence retention on the discovery archive.

## Detailed benchmark limits

At 20:00, use the [whole Wh](../dispatch/storage.ts) from the interval ending
at the checkpoint. The fractional display can lose precision. Starting at
16,384 Wh and adding 1 Wh at 0.999999999999 efficiency leaves 14,384 whole Wh
above a 2,000 Wh reserve. The exact balance misses a 16,385 Wh terminal
minimum. With a 25¢/kWh terminal value, the displayed credit is $0.00025.
[The comparison test](../../test/integration/comparison/scenario.test.ts)
checks the separate decisions.

A late gap or overlap invalidates the affected direction throughout the range.
Only a confirmed schedule with no free minutes establishes zero direct saving.
Complete days follow changes of civil date, including skipped and repeated
midnight. A declared empty metering list still leaves the total unresolved
without evidence of applicability.

Match the exact period, rate revision, eligibility, physical flows, and opening
and closing charge before using a run for validation. The
[v1 scenario difference](scenarios.ts) subtracts rounded amounts for display.
Neither it nor the rounded bill can establish either
[yearly threshold](../../DECISIONS.md#approximate-yearly-costs).

### Performance baseline

Run `mise exec -- npm run bench:scenarios` in a fresh process. The
[benchmark](../../test/benchmarks/scenarios.ts) measures
[three offers, three policies, and three two-day cases](../../examples/scenarios.ts)
together, including 18 modelled and nine unresolved results. It times the first
Node call after imports, warms up five times, and reports nearest-rank
percentiles over 30 more calls. Memory covers the entire Node process through
the comparison loop. Bundling runs afterwards.

At P8c on an Apple M1 Pro with Node 26.15.1, one run took 38.53 ms on the first
call, 9.83 ms at p50, and 11.49 ms at p95. Resident memory was 103.2 MiB before
the first call and peaked at 169.8 MiB. The minified engine was 510,043 bytes
(112,610 gzip). The classic parity worker including research code was 523,908
bytes (117,749 gzip). These are local reference measurements. See
[browser measurements](../../audit/regional/browser.md#local-performance) for
static loading, worker heap, and offline edits on desktop, emulated phone, and
a [physical Android phone](../../audit/regional/browser.md#physical-phone).
Time to a first shortlist remains a separate usability check. Timing is outside
the CI pass criteria.
