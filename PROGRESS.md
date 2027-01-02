# Enket · current work

**2 January 2027 UTC · Static checks stage 3 passed locally · Private comparison only**

## Checkpoint

From `96d8779`, both formatting commands share the Prettier targets in
[package.json](package.json). The initial check flagged only site/index.html.
The write command covered exactly 741 expected files and only reformatted
the inline body rule. No change to layout values or household decisions.
Checked editor defaults on code and configuration, plus exclusions for
evidence, private files, design prototypes, and generated output.

`mise exec -- npm run check:coverage` passed static checks, 2,304 Node tests,
99.42% lines, 95.31% branches, and four probe examples. Storybook built.
Format check passed again after excluding private paths from editor settings.
Chromium initially closed on launch in the workspace sandbox. With browser
access, the site build, release checks, and all 260 site tests passed.
No shared UI or behaviour changes, so no showcase suite or private replay.
Awaiting stage 4 approval.

Earlier stages caught five scratch lint errors and two promise mistakes.
Removed the examples. Both [reviews](TESTING.md#type-aware-lint-review)
remain advisory. Manual complexity review starts above 15, warnings above 20.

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
> For stage 4, first compare maintained entry points with the TypeScript
> projects and inspect [browser boundaries](test/integration/engine/boundary.test.ts).
> Close small gaps that could affect a household comparison. Verify local
> and CI parity in package.json and .github/workflows/check.yml. No private
> inputs needed. Keep both reviews advisory. Retain scratch failure evidence,
> document exceptions, run [applicable checks](TESTING.md#running-the-checks),
> and commit locally. Stop at roadmap acceptance and hand over to P13e.7.
> No bulk rewrites, household or catalogue changes, hosting, publication,
> or push.
