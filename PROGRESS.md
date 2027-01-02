# Enket · current work

**2 January 2027 UTC · P13e.6 passed locally · Private comparison only**

## Checkpoint

At `eb16c08`, the [overnight study](audit/market/overnight.md) showed
why a 5024 household might change plans. With 10 kW solar, 32 kWh usable,
and winter use of 17 kWh/day, Flow led Origin by $2.47 at 50% sales.
At 73%, shifting the same overnight use to midnight–4 am put Origin
ahead by $2.30. Check meter fees, July prices, eligibility, and rewards.
The reference rates were illustrative. The website stayed unchanged.

Earlier verification covered 43 focused tests, five revisions, 101 sale
settings, 24 annual calculations, both circuits for four homes, and offline
edits on desktop and emulated phone. No physical phone or national sweep.
The separate dependency refresh `8a88610` passed coverage, type-aware lint,
worker parity, both builds, and browser suites with one wide-screen skip.

The [national guide](src/national/README.md#reproduce-the-reversal)
now traces a fictional 5000 shortlist. From `1d4a7cc`, verified both reward
scenarios, 416 Node cases, worker parity, and local links. Documentation
only. No full UI suites or private replays. Static checks remain next.

For the later P13e.7 handover, start with 5024 and 2113 at 10 kW solar
and 32 kWh usable. Retain .enket/remaining/baseline.json, the store and
ledger in .enket/catalogues/8dc38cc5/, .enket/remaining/split/,
.enket/market-jan01, .enket/owner-plans.json, and .enket/nation/confirmed.json.
Preserve selectors and the preview.

## Next steps

> Complete [Tighten static checks](ROADMAP.md#tighten-static-checks).
> Catch mistakes that could hide a restriction or a failed refresh while
> preserving the household comparison. First run
> `mise exec -- npm run check:static`. Inspect package.json, .oxlintrc.json,
> the TypeScript projects, and .github/workflows/check.yml. No private inputs needed.
> Trial low-noise rules, align formatting and readability checks, then
> review entry points and browser boundaries. Keep type-aware lint advisory
> under [the current decision](DECISIONS.md#static-checks). Demonstrate a
> failure in scratch, remove it, and document material exceptions. Run
> [applicable checks](TESTING.md#running-the-checks), verify each milestone,
> and commit locally. Stop at roadmap acceptance and hand over to P13e.7.
> No bulk rewrites, catalogue changes, hosting, publication, or push.
