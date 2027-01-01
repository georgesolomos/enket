# Checking the interface

Use the
[four household journeys](plan-comparison.md#four-household-acceptance-cases)
on desktop and phone. Start from a blank form with postcode and ownership
alone. Compare the same home in [the built site](#site) and
[Storybook](#playwright-component-checks). Check the
[worker replies](national.md#worker-recovery)
separately. The retired TypeScript UI suite at `6d7708f` predates Svelte.

## Site

Run `mise exec -- npm run test:site` for site changes. This builds the
website and runs [Playwright](site/playwright.config.ts) independently
of Storybook. Each test uses a fresh context and a
[loopback server](site/server.ts)
on a private port. Fictional files stay outside `dist/`. The browser runs
the Vite worker. Only the [test page](site/fixture.ts) fixes time.
The [preview](../README.md#setup-and-checks) uses the device clock.
Keep [worker parity](../TESTING.md#national-comparison-and-validation) and
esbuild
isolation independent.

To isolate the phone journeys, run
`mise exec -- npm run test:site -- landing.spec.ts --project=phone`.
To run both WebKit sizes, use
`mise exec -- npm run test:site -- --project='webkit-*'`.
The [site projects](site/playwright.config.ts) repeat the four household
types, offline changes, bookmarked visits, and privacy checks in WebKit.
Keep physical Safari checks in the [release review](../ROADMAP.md#p13f-verify-the-release-candidate).

The [release check](site/release.mjs) inspects both Vite module graphs,
compares rebuilt bytes with served files, verifies the font and licence,
and rejects unexpected files. Recheck
[catalogue wording](site/catalogue-copy.spec.ts)
against the approved files before activation.

### Check a fictional home

Use [the local demo](../README.md#setup-and-checks) for exploration.
The [fixture](site/fixture.ts) pins 04:00 UTC on 29 December 2026,
28 hours after generation. The device clock can change which offers
remain in date in the demo.

| Postcode | What to check |
| --- | --- |
| 2113 | [Choose between two networks](../design/eucalyptus.md#network-and-town-confirmation) |
| 6725 | Confirm the town before comparing |
| 0872 | Keep the leading zero and explain the [coverage gap](../design/eucalyptus.md#coverage-panel) |
| 2648 | Two coverage gaps and one offer with a missing unit |
| 0800 | Limited results outside the landing story’s five postcodes |

### Compare and revise

Yearly estimates apply the listed rates to a full year of household use. Actual
prices can change. See **Calculations** for the dates and **Plan info** for the
review date. An [older review](../DECISIONS.md#catalogue-maintenance) still
supports a comparison. A genuine offer end or missing credit can limit the
estimate.

Enter **5000** with both systems and leave both sizes blank. Compare Export
with Reward, open the winter pick, and inspect Calculations. The two displayed
sale quantities belong to different seasons. Change **System settings** to 1 kW
grid export and then zero. The [four journeys](helpers/households.ts) check the
independent worked expectations in both the site and Storybook.

The [rate menu](../design/eucalyptus.md#usage-rates) beside the plan count
starts on **All rates**. The fictional Adelaide example shows nine plans with
five yearly estimates. Selecting **Time of use** leaves six plans with the same
five estimates. Select **No controlled load** in the home summary to check the
assumption. Choosing **Yes** removes whole-home estimates and picks.

To try the
[battery routines example](../design/eucalyptus.md#battery-preferences), start
with the same home at its default limits. Star Base, Reward, and Discount, then
choose **Shortlist · 3**. Switch presets and watch the charging preference,
stored solar sale limit, and annual pick change together. Open **Adjust
preferences** to vary one setting at a time.

On Base, change only winter solar generation to 0%. **Calculations** compares
Balanced ($420.92 per year) with Set and forget ($539.68). Both use free
charging. The $118.76 difference depends on setting an extra paid top-up timer.
Neither sells stored solar. At 100% winter generation that extra timer drops
out.

Use **Add my current plan** to find an exact ID or enter prices including GST.
A filtered reference still supports differences. An unsupported reference
cannot supply a saving. Star plans and open **Shortlist** to compare two to
four. The [built checks](site/choices.spec.ts) cover the sixteen filter
combinations, a seasonal winner outside the annual pair, joint leaders, and
changing supply. Check the [paid winter timer](site/offers.spec.ts) separately.

### Limited offers

Check both routines on the [example day](../site/LimitedOffer.svelte).
At a [1 kW import limit](../src/national/calculation.md#comparing-fixed-routines),
an 8 kWh evening exceeds six hours of capacity. Moving 3 kWh to midday
leaves 5 kWh in the evening. Check the $4.80 day against the worker
calculation. At 0 kW neither routine fits.

With missing units, compare hourly rates only on the condition that both
are per kWh. Neither example establishes a yearly cost.

## Playwright component checks

Open
[the blank form](http://127.0.0.1:6006/?path=/story/examples-landing-page--first-visit),
[compare without a current plan](http://127.0.0.1:6006/?path=/story/plan-comparison--without-current-plan),
or
[start with Base](http://127.0.0.1:6006/?path=/story/plan-comparison--quick-filters).
Reorder the rows and open a pick to inspect its version and timer.

Run `build:storybook` separately from the Playwright component suite. Both
rebuild the same directory. An overlapping build can remove the index and
assets during a test.

Run `mise exec -- npx playwright test` from the root. The
[configuration](../playwright.config.ts) limits discovery to the showcase so
Playwright cannot collect Node’s `*.test.ts` suites. The desktop and phone
projects share a [Storybook setup project](showcase/storybook.setup.ts) that
runs `build:storybook` once per invocation. Its setup case appears separately
in the count and reports the build time. `npm run test:showcase` remains a
shortcut.

- List cases without a build using `mise exec -- npx playwright test --list`.
- Run the phone entry journeys using
  `mise exec -- npx playwright test landing.spec.ts --project=phone`. Project
  and file filters still build fresh examples.
- Reproduce a CI shard using `mise exec -- npx playwright test --shard=2/4`.
  Compare the combined desktop and phone listings against the full list after
  changing the matrix. Include project names and duplicates. Expect one setup
  case on each shard.

Use Playwright’s isolated page per case, role and label locators for controls,
and retrying assertions for changing UI state. Use DOM measurements for
geometry and font checks. Keep interactions offline and exercise the public
component behaviour.

The [accessibility helper](showcase/fixture.ts) runs axe’s WCAG A and AA checks
through 2.2 and explicitly enables `target-size`. Keep the independent 44 px
control checks. When changing the helper, verify that two adjacent 14 px
buttons fail and that enlarging both to 44 px passes. Continue keyboard, focus,
and zoom checks alongside axe.

Use the [fixture](showcase/fixture.ts) to serve built stories and
detect requests after going offline. Check keyboard, touch, focus order,
accessible names, and zoom throughout. Emulation cannot establish physical
device or screen-reader usability.

## Finding a failure

The site and Storybook suites retain a trace for each failed test, even
with zero retries. Open it before rerunning the suite, which clears its
results directory. Use the path in the failure output under
`.enket/site-results/` or `.enket/showcase-results/`.

```sh
mise exec -- npx playwright show-trace path/to/trace.zip
```

In GitHub Actions, download and unpack `site-traces` or the failing
`showcase-<shard>-traces` artifact within seven days. Open the inner
`trace.zip` locally to inspect actions, page snapshots, and requests.
Keep these runs on fictional fixtures. Traces can contain form values
and response bodies.

**Choose a supply**

- Components — [Entry](showcase/entry.spec.ts) and
  [confirmation](showcase/supply.spec.ts). Wait for the named control because
  story setup also uses radio buttons.
- Built site — [Coverage gaps](site/supply.spec.ts) and
  [partial results](site/offers.spec.ts).

**Return to a home or retry offline**

- Components — [Superseded visits](showcase/visits.test.ts) and
  [retry](showcase/recovery.spec.ts).
- Built site — [Bookmarks](site/home-link.spec.ts),
  [privacy](site/privacy.spec.ts), and [withdrawals](site/recovery.spec.ts).

**Narrow the list or change equipment**

- Components — [Quick filters](showcase/quick.spec.ts),
  [reserve](showcase/system.spec.ts), and [limits](showcase/limits.spec.ts).
- Built site — [Reference outside filters](site/choices.spec.ts) and
  [regional demand](site/regional-usage.spec.ts).

**Check a saving**

- Components — [Exact version](showcase/lookup.spec.ts),
  [bill entry](showcase/household.spec.ts),
  [seasonal picks](showcase/seasonal.spec.ts), and
  [shortlist](showcase/shortlist.spec.ts).
- Built site — [Bill and filter interactions](site/choices.spec.ts) and
  [shared journeys](helpers/households.ts).

**Act on a price**

- Components — [Terms](showcase/details.spec.ts),
  [routines](showcase/routine.spec.ts), and [timeline](showcase/clock.spec.ts).
- Built site — [Conditions](site/conditions.spec.ts) and
  [turning sales off while retaining the listed rate](site/scheduled.spec.ts).

## Layout and accessibility

Check [the built page](site/access.spec.ts) as well as the components.
At 320 px, check the full ID and every native menu in lookup and household
rates. A clipped select can report no overflow. The
[fixture](showcase/fixture.ts)
compares each visible select with a copy sized for its longest option.
Keep the 44 px target checks and one-pixel rounding tolerance.

- Desktop uses Nunito Sans at 16 and 32 px root text.
- On phones, block the font and repeat both sizes with the system fallback
  and a wider stack preferring Verdana on macOS and DejaVu Sans on Linux.
  Check both fallbacks in the actual table.
- At 900 px with doubled text, check Reward’s three-hour window alongside
  the four-hour windows. See
  [worker and page checks](../TESTING.md#how-the-plan-comparison-check-works).

## Storybook development checks

When changing [Storybook configuration](../showcase/config/main.ts), check both
[local modes](../README.md#working-on-the-interface). In live mode enter 5000
and choose Yes twice. Make and revert a small markup edit to
[ActionButton](../site/ui/ActionButton.svelte). Check that Vite updates the
button without clearing the draft. Verify that a disposable text file in
`.enket/` is outside Vite’s file allowlist. Use a synthetic file for this
check. Compare the annual, summer, and winter picks with the static preview for
the same home.

## TypeScript and Svelte

Run `mise exec -- npm run typecheck:all` for all four projects. Use explicit
type-only imports so native Node and the UI build agree on runtime imports.

| Check | Scope |
| --- | --- |
| `typecheck` | [Source and UI helpers](../tsconfig.src.json), excluding tests and specs |
| `mise exec -- npx tsc` | [Root](../tsconfig.json), including tests, examples, audits, and Playwright configuration |
| `check:ui` | [Site](../site/tsconfig.json) and [showcase](../showcase/tsconfig.json) with synthetic examples. Both fail on warnings. |

The UI projects use ESNext modules, bundler resolution, and Vite client
types. Node uses NodeNext. Only the showcase skips declaration checks
because Storybook assumes React types and conflicts with exact optional
properties. Its JavaScript checking stays off to avoid checking Storybook’s
internal `PreviewRender.svelte`.

If only the editor reports errors, check the workspace TypeScript version
in both language servers. Run the site alone with
`mise exec -- npx svelte-check --workspace site --fail-on-warnings` or
`mise exec -- npx tsc -p site --runExternalCode` for TypeScript diagnostics.

- **TS1470** on the [worker URL](../site/App.svelte) can indicate that
  `import.meta.url` is being checked with the wrong module settings.
- **TS7016** in [PlanTable](../site/ui/PlanTable.svelte) can indicate that
  `allowJs` is missing for scriptless components such as
  [TimeAxis](../site/ui/TimeAxis.svelte). An unknown prop should still fail.
- **TS18068** can indicate that the TypeScript 7 Svelte mapper needs
  `runExternalCode` in the server’s initialisation options for a trusted
  workspace.

## Chromium sandbox

The [worker launcher](chromium.ts) and
[component checks](../playwright.config.ts) use the same Playwright headless
shell. On disposable GitHub-hosted runners, both use
[Playwright’s default launch settings](https://playwright.dev/docs/api/class-browsertype#browser-type-launch-option-chromium-sandbox),
which leave the Chromium sandbox off. GitHub supplies
[`RUNNER_ENVIRONMENT`](https://docs.github.com/en/actions/reference/workflows-and-actions/variables).
Local, self-hosted, and unrecognised environments keep sandboxing enabled. No
project variables are needed.

The
[Ubuntu 26.04 probe](https://github.com/georgesolomos/enket/actions/runs/52717696933)
could not start the bundled shell with sandboxing enabled.
[Sandboxed Chrome Stable](https://github.com/georgesolomos/enket/actions/runs/52718330199)
passed, but its version follows the runner image. We kept the
[standard Playwright setup](https://playwright.dev/docs/ci#github-actions) so
the lockfile selects the same browser revision locally and in CI. Keep the
hosted browser jobs limited to intercepted, offline fixtures. Revisit the
sandbox before loading external content or private data.
