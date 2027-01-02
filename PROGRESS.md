# Enket · current work

**2 January 2027 UTC · Static checks stage 2 passed locally · Private comparison only**

## Checkpoint

From `11d799d`, restored [automated warnings](TESTING.md#readability-review)
above 20 with owner approval to reduce noise. Manual review stays above 15.
Compared both reports by location and score. All 23 functions above 20
and three nested ternaries remain. Only the 80 scores from 16 to 20 dropped.

Both reviews remain advisory. Production src/ had no floating or misused
promise warnings. The earlier scratch refresh triggered both checks when
discarded and when used as a condition before resolving. Removed the example.

Both reviews ran. Prettier passed on the changed Oxlint configuration.
`mise exec -- npm run check` passed static checks, 2,304 Node tests,
and four probe examples. Tooling only, so no coverage, browser suites,
or private replays. Awaiting stage 3 approval.

Stage 1 (`7074c2d`) caught five scratch errors across explicit `any`,
compiler suppressions, and unused lint disables. The corrected example
passed and was removed. No existing violations or household changes.

At `eb16c08`, the [overnight study](audit/market/overnight.md) showed
why a 5024 household might change plans. With 10 kW solar, 32 kWh usable,
and winter use of 17 kWh/day, Flow led Origin by $2.47 at 50% sales.
At 73%, shifting the same overnight use to midnight–4 am put Origin
ahead by $2.30. Check meter fees, July prices, eligibility, and rewards.
The reference rates were illustrative. The website stayed unchanged.

The [README example](README.md#first-comparison) passed in an isolated
copy of `ac807f1` on desktop and emulated phone, including offline edits.
Six local catalogue and bookmark tests passed. No application changes.

For the later P13e.7 handover, start with 5024 and 2113 at 10 kW solar
and 32 kWh usable. Retain .enket/remaining/baseline.json, the store and
ledger in .enket/catalogues/8dc38cc5/, .enket/remaining/split/,
.enket/market-jan01, .enket/owner-plans.json, and .enket/nation/confirmed.json.
Preserve selectors and the preview.

## Next steps

> Continue [Tighten static checks](ROADMAP.md#tighten-static-checks).
> Report each stage and wait for owner approval before implementing it.
> For stage 3, inspect package.json, Prettier settings, and tracked files.
> Share formatting targets, include maintained configuration and site HTML,
> and align editor defaults. Protect evidence, generated files, and private
> inputs. Stage 4 checks TypeScript entry points, browser boundaries, and
> CI parity so routine edits preserve household comparisons. No private
> inputs needed. Keep both reviews advisory. Retain scratch failure evidence,
> document exceptions, run [applicable checks](TESTING.md#running-the-checks),
> and commit each approved stage locally. Stop at roadmap acceptance and
> hand over to P13e.7. No bulk rewrites, household or catalogue changes,
> hosting, publication, or push.
