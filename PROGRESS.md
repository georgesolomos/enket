# Enket · current work

**2 January 2027 UTC · Static checks stage 1 passed locally · Private comparison only**

## Checkpoint

From `ac807f1`, [ordinary lint](.oxlintrc.json) now catches explicit
`any` that could hide a misspelt offer restriction, compiler suppressions
as described in [Testing](TESTING.md#running-the-checks), and unused lint
disables. No existing violations, source edits, or comparison changes.
The existing CI job runs the same `check:static` command.

A scratch offer failed with all five expected diagnostics. The corrected
example with an explained `@ts-expect-error` passed and was removed.
Prettier passed on the config. `mise exec -- npm run check` passed static
checks, 2,304 Node tests, and four probe examples. Tooling only, so no
coverage, browser suites, or private replays. Awaiting stage 2 approval.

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
> For stage 2, first inspect package.json, .oxlintrc.json, and TESTING.md.
> Trial both floating and misused promises in production src/ to catch
> failed refreshes. Review complexity above 15. Keep both reviews advisory
> under [the current decision](DECISIONS.md#static-checks). Stage 3 aligns
> formatting and editor defaults. Stage 4 checks TypeScript entry points,
> browser boundaries, and CI parity. No private inputs needed. Retain the
> stage 1 failure evidence, document exceptions, run [applicable checks](TESTING.md#running-the-checks),
> and commit each approved stage locally. Stop at roadmap acceptance and
> hand over to P13e.7. No bulk rewrites, household or catalogue changes,
> hosting, publication, or push.
