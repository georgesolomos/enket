# P6a · Compare evidence and one scenario

Run `mise exec -- node examples/comparison.ts` for the [winter example](../../examples/comparison.ts). Add `--json` to inspect the result in memory. All three offers are synthetic and use the same scheduled policy and two days of load and solar.

| Offer | Zero import tier | Independent evening export estimate | Bill | With end charge valued at 25¢/stored kWh |
| --- | --- | --- | ---: | ---: |
| Free tier | 11 am–2 pm, 12 kWh, P1D | Bounded | Pending | Pending |
| Free afternoon | 11 am–2 pm, assumed uncapped | Bounded | $3.54 | $2.48 |
| Flat | None | Bounded | $4.65 | $4.65 |

**What can the owner learn about the first offer?** There is a zero tier and a separate 28¢/kWh rate from 5 to 9 pm. Check tier order, how household usage shares the 12 kWh and when the allowance resets. The first offer has no assumed daily charging allowance. Even supplying one cannot clear the published tier hold.

The independent evening case assumes a full 13.5 kWh battery, 2 kWh reserve, 95% discharge efficiency and 500 W of household demand for four hours. That leaves up to 8.925 kWh for sale, worth $2.499 in gross credit under the synthetic export assumptions. The household may reach 5 pm with much less stored energy. Only dispatch links earlier charging to that evening. Never add an independent estimate to the bill.

## Reading a comparison

[compareScenario](compare.ts) takes one household, decision instant, scenario, policy and optional [day assumptions](../opportunities/README.md), plus candidates in display order. It returns one row per candidate. Keep these parts separate.

- **evidence** contains brand, plan ID and revision, source clock, supply, import and export bands, decimal prices, volumes, periods, exact zero tiers, timed export pointers, VPP basis, unverified leads and holds. Paths refer to the source detail's data object. The category flags wholesale or adjusted exposure in either direction. Inspect each direction's basis separately. An adjusted import can still have a zero tier worth investigating and a published export rate. A timed export need not be a premium. A listed tier has no implied battery rights. A null volume means absent.
- **screen** reports plan and benefit checks by code, source path and outcome, plus consent vetoes, outstanding questions, effort and any retailer dispatch restriction. A shortlisted plan can still lack usable terms. Excluded rows keep their evidence for explanation. They receive no day estimate or dispatch.
- **assumptions** are trusted [scenario terms](../opportunities/day.ts) for this revision only. The original evidence holds stay visible even where an explicit scenario assumption resolves a feed-in question. Missing or mismatched terms leave the requirements unknown. A permission or veto from another revision cannot carry over.
- **day** keeps independent charging and export alternatives for the first complete contract day starting at the common instant. A hold on one direction can leave the other bounded. Mandatory retailer control can leave a physical ceiling with no value attached. Null means no day assessment was available or requested.
- **result** preserves the [dispatch outcome](../dispatch/README.md). Only modelled outcomes have bill and adjusted amounts in P6a. Unpriced runs keep diagnostic energy summaries. Missing, infeasible, excluded and unresolved results have no implied cost.

## Three times

1. `at` is the explicit instant for availability and household screening. A revision can be available then even if the weather sample predates it. This is a check against the supplied revision, not a reconstruction of the catalogue at that instant.
2. `scenario.start` sets the calendar for all offers. The same UTC instants, interval count and duration define the half-open range. The billing engine applies each contract's weekday, season, UTC offset and daylight saving rules. The entire priced range must fit the revision. An eligible September revision run against a July calendar stays shortlisted with a `revision-start` blocker. An end exactly at the revision limit is allowed. An earlier complete day can still be examined independently if a later day crosses expiry.
3. Optional `scenario.solarBasis.sourceStart` records the original weather start. To test July weather next winter, supply the intended new common calendar start explicitly and check the alignment of the input traces. No shifting, resampling, synthetic DST intervals or contract extensions happen automatically.

A two-day Adelaide winter trace beginning at 14:30 UTC starts at local midnight and 00:30 AEST. The AEST offer has a partial supply day. It keeps its source windows but receives a `partial-contract-day` blocker. No extra half hour is invented. On local DST transitions a complete first day can be 23 or 25 hours.

## Private evidence

Use [cachedCandidate](../interpret/inspect.ts) in Node with the collector root, endpoint and opaque plan ID. Pass the returned object to `compareScenario`. Cached candidates carry the snapshot, detail digest, retrieval instant, review ID, review state at read time and any active expiry. They only supply evidence. An approved human or AI-assisted interpretation cannot authorise a tariff.

The [projection](evidence.ts) excludes raw details, display and contract prose, private eligibility explanations and review findings. The result still describes a household's choices and is private. It has no import contract or executable authority. [Portable tests](../../test/comparison.test.ts) cover mixed outcomes, approval and clock boundaries. [Offline replay](../../audit/readiness.mjs) checks evidence retention on the discovery archive.
