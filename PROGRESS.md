# Enket · current work

**2 January 2027 UTC · Static checks passed locally · Private comparison only**

## Checkpoint

From `cd9a639`, the [release check](test/site/release.mjs) now receives
strict TypeScript checks. Scratch imports of the private export study
passed the former builder and Vite checks. Both now reject them. A typo
in the Vite plugin API also failed. Removed the probes. No study prices
were found in the real worker. No household or catalogue changes.

The [entry point review](TESTING.md#type-checking-scope) found all tracked
TypeScript and Svelte files in the projects. A broken catalogue label
implementation passed behind its declaration. Fix in P13e.7. The remaining
45 audit and 13 test scripts in .mjs have lint only. Both advisory reviews
ran with no production promise warnings, 23 complexity warnings above 20,
and three nested ternaries. Earlier stages verified lint failures and
shared formatting. Manual complexity review stays above 15.

Four focused bundle tests, check:coverage (2,304 tests, 99.42% lines,
95.31% branches, four probes), worker parity, the release check, and all
260 site tests passed locally. Boundary checks exercise integrated builds.
CI uses the same checks. No hosted run, showcase suite, or private replay.
No pending edits or blockers.

The [overnight study](audit/market/overnight.md) at `eb16c08` found that
shifting identical winter use to midnight–4 am could put Origin ahead
of Flow in 5024 at 73% sales. Rates were illustrative. Check meter fees,
July prices, eligibility, and rewards. Keep circuit tariffs distinct.

## Next steps

> Complete [P13e.7](ROADMAP.md#p13e7-comparison-clarity-and-usability).
> Help a household tell which offers it can switch to and keep the right
> shortlist. First reproduce 5024 and 2113 with 10 kW solar and 32 kWh
> usable storage. Trace both circuits through src/national/access.ts,
> site/ComparisonView.svelte, and audit/market/coverage.mjs. Preserve
> .enket/remaining/baseline.json, the store and ledger in
> .enket/catalogues/8dc38cc5/, .enket/remaining/split/, .enket/market-jan01,
> .enket/owner-plans.json, .enket/nation/confirmed.json, selectors, and preview.
> Separate unpriced plans, compare ENGIE versions, clarify catalogue scope
> and check its implementation, add retailer exclusions, then opt-in
> preferences and the guide. Obtain approval for the visit-only exception
> in DECISIONS.md before persistence. Verify each roadmap criterion locally,
> including exact versions, reconciled counts, unchanged picks while browsing,
> all four homes offline on desktop and phone, and private replays. Commit
> milestones locally. Stop before P13e.8. No refresh baseline changes,
> hosting, publication, or push.
