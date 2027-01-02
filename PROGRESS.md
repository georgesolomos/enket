# Enket · current work

**2 January 2027 UTC · P13e.6 passed locally · Private comparison only**

## Checkpoint

At `eb16c08`, the [overnight study](audit/market/overnight.md) showed
why a 5024 household might change plans. With 10 kW solar, 32 kWh usable,
and winter use of 17 kWh/day, Flow led Origin by $2.47 at 50% sales.
At 73%, shifting the same overnight use to midnight–4 am put Origin
ahead by $2.30. Check meter fees, July prices, eligibility, and rewards.
The reference rates were illustrative. The website stayed unchanged.

Earlier checks covered 43 focused tests, five revisions, 101 sale settings,
24 annual calculations, both circuits for four homes, and offline edits
on desktop and emulated phone. No physical phone, national sweep, fresh
collection, rebuild, or full suites. No pending implementation edits.

Dependency refresh on `0085690` updated Svelte, Nunito Sans, Oxlint, and
Prettier. Seven TypeScript files changed only in formatting. A clean
install, zero-export reversal, coverage (2,304 tests), type-aware lint,
worker parity, both builds, 260 site tests, and 488 showcase tests passed.
The phone project skips one wide-screen test. No new private replays.

## Next steps

> Complete [P13e.7](ROADMAP.md#p13e7-comparison-clarity-and-usability).
> Help a household find offers it can use and keep its shortlist.
> First replay 5024 and 2113 with 10 kW solar and 32 kWh usable.
> Reconcile circuit, access, and price in src/national/access.ts,
> site/ComparisonView.svelte, and audit/market/coverage.mjs. Use
> .enket/remaining/baseline.json, the store and ledger in
> .enket/catalogues/8dc38cc5/,
> .enket/remaining/split/, .enket/market-jan01, .enket/owner-plans.json,
> and .enket/nation/confirmed.json. Preserve selectors and the preview.
>
> Separate Matches, Restricted, and Unpriced. Audit missing prices,
> group equivalent tariffs including ENGIE, and clarify coverage.
> Verify exclusions before opt-in local preferences. Record the
> visit-only exception before enabling storage. Finish How Enket works.
> Check all roadmap criteria, exact references, conditions, privacy,
> recovery, and all four homes offline on desktop and phone. Run
> [local checks](TESTING.md#running-the-checks) and private replays.
> Verify and commit each milestone locally. Stop at P13e.7 acceptance
> or documented blockers after independent work. No scheduled curves,
> P13e.8 work, activation, hosting, publication, or push.
