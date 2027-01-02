# Checking the interface

Use the
[four household journeys](plan-comparison.md#four-household-acceptance-cases)
on desktop and phone. Start from a blank form with postcode and ownership
alone. Compare the same home in [the built site](#site) and
[Storybook](#playwright-component-checks). Check the
[worker replies](national.md#worker-recovery)
separately. The retired TypeScript UI suite at `6d7708f` predates Svelte.

## Local development

Start with one spec and one project. For example, check whether the
phone shortlist changes when a household stops exporting solar.

```sh
mise exec -- npm run test:site:dev -- landing.spec.ts --project=phone
mise exec -- npm run test:showcase:dev -- landing.spec.ts --project=phone
```

Choose the affected surface. Both commands build fresh, use three
workers, and skip tracing. Results stay in `.enket/scratch/playwright-dev/`
so existing failure traces survive. Append `--workers=2` to leave more
CPU available. Run one suite at a time.

For **test-only** edits after a successful Storybook build, append
`--no-deps` to the showcase command to reuse it. Rebuild whenever the
examples, application, assets, or build inputs change.

For a failure, remove `:dev` and `--no-deps` to [capture a trace](#finding-a-failure).
For final verification, use the [required suites](../TESTING.md#running-the-checks)
without filters. Append `-- --workers=2` to either standard npm script
for a quieter run with all cases and failure traces.

## Site

Run `mise exec -- npm run test:site` for site changes. This builds the
website and runs [Playwright](site/playwright.config.ts) independently
of Storybook. Each test uses a fresh context and a
[loopback server](site/server.ts)
on a private port. Fictional files stay outside `dist/`. The browser runs
the Vite worker. Only the [test page](site/fixture.ts) fixes time.
[Enket](../README.md#start-enket) uses the device clock.
Keep [worker parity](../TESTING.md#national-comparison-and-validation) and
esbuild isolation independent.

To isolate the phone journeys, run
`mise exec -- npm run test:site -- landing.spec.ts --project=phone`.
The [site projects](site/playwright.config.ts) repeat the four household
types, offline changes, the [guide and return](site/guide.spec.ts),
bookmarked visits, and privacy checks in WebKit and Firefox. Run either
browser at both sizes with the matching command.

```sh
mise exec -- npm run test:site -- --project='webkit-*'
mise exec -- npm run test:site -- --project='firefox-*'
```

The [stalled bookmark test](site/home-link.spec.ts) pauses the first
catalogue request before forwarding it. With Playwright interception in
Firefox, delaying the server response can block the next request for the
same URL. The new home must still appear before the first request resumes.
Keep physical device checks in the [release review](../ROADMAP.md#p13f-verify-the-release-candidate).

The [release check](site/release.mjs) inspects both Vite module graphs,
compares rebuilt bytes with served files, verifies the font and licence,
and rejects unexpected files. Recheck
[catalogue wording](site/catalogue-copy.spec.ts)
against the approved files before activation.

### Check a fictional home

Use the built website tests for these examples.
The [fixture](site/fixture.ts) pins 04:00 UTC on 29 December 2026,
28 hours after generation. The device clock can change which offers
remain in date when running Enket locally.

| Postcode | What to check |
| --- | --- |
| 2113 | [Choose between two networks](showcase/supply.spec.ts) |
| 6725 | Confirm the town before comparing |
| 0872 | Keep the leading zero and explain the [coverage gap](site/supply.spec.ts) |
| 2648 | Two coverage gaps and one offer with a missing unit |
| 0800 | Limited results outside the landing story’s five postcodes |

### Compare and revise

Yearly estimates apply the listed rates to a full year of household use. Actual
prices can change. See **Calculations** for the dates and **Plan info** for the
review date. An [older review](../DECISIONS.md#catalogue-maintenance) still
supports a comparison. A genuine offer end or missing credit can limit the
estimate.

In the [four journeys](plan-comparison.md#four-household-acceptance-cases),
try 5000 with both systems. Star Export and Reward and compare them
side by side. Change only the grid export limit to 1 kW. Reward now
costs $75.04 less for the year, while Export costs $23.32 less for
summer. At zero, Reward leads both seasons. The
[pair checks](showcase/shortlist.spec.ts) compare the same two plans
even if a third moves up the full list.

With the original settings, change one assumption at a time.

- **Controlled load** — Choosing Yes removes whole-home estimates and
  picks. Returning to No leaves separate circuits available to inspect.
- **Battery routine** — Use the [three starred plans](../showcase/Comparison.stories.ts)
  in Battery routines. Check that the presets change the annual pick.
  [Household assertions](helpers/households.ts) give the expected costs.
- **Winter solar** — On Base, lower generation to zero. The extra
  [paid timer](site/offers.spec.ts) saves $118.76 a year. It drops out
  when winter generation returns to 100%.
- **Bill entry** — Check the [GST reversal](../design/tariff-schedules.md#why-the-gst-reminder-matters)
  before testing a timed bill.

### Limited offers

Check both routines on the [example day](../site/LimitedOffer.svelte).
At a [1 kW import limit](../src/national/calculation.md#comparing-fixed-routines),
an 8 kWh evening exceeds six hours of capacity. Moving 3 kWh to midday
leaves 5 kWh in the evening. Check the $4.80 day against the worker
calculation. At 0 kW neither routine fits.

With missing units, compare hourly rates only on the condition that both
are per kWh. Neither example establishes a yearly cost.

## Comparison review checks

Run [Storybook](../README.md#working-on-the-interface) and check the
[shared view](../site/ComparisonView.svelte) on desktop and phone.
Check the shared interactions on the built site with its own fixtures.
Use the [Adelaide prototype](../design/prototype.md) to compare
interactions. Its prices use older assumptions.

- In [Quick filters](http://127.0.0.1:6006/?path=/story/plan-comparison--quick-filters),
  choose Free charging. The match count must visibly change even when
  all three picks stay put. Check that the first timelines stay in view.
- In [Winter](http://127.0.0.1:6006/?path=/story/plan-comparison--winter),
  open the winter pick and switch to Set and forget. The paid timer
  disappears, the listed rate stays, and
  [the leader changes](../design/tariff-schedules.md#which-day-owns-the-overnight-load).
  Compare the [disputed window](site/offers.spec.ts), which supports
  physical room alone.
- Return from a shortlist with the keyboard. Check focus, open plans,
  and the reference after filtering and sorting. Repeat the
  [layout checks](#layout-and-accessibility) with the settings open.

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
- Reproduce a CI shard using `mise exec -- npx playwright test --shard=2/6`.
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

The standard suites retain a trace for each failed test, even
with zero retries. Open it before rerunning the suite, which clears its
results directory. Use the path in the failure output under
`.enket/site-results/` or `.enket/showcase-results/`.

```sh
mise exec -- npx playwright show-trace path/to/trace.zip
```

In GitHub Actions, download and unpack the failing `site-<group>-traces` or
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
- The [Energy Made Easy check](site/catalogue-copy.spec.ts) intercepts
  only the expected plan URL. Check the postcode, ID, absent referrer,
  separate tab, and retained comparison. Expanding a plan alone must
  make no external request.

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

When changing [Storybook configuration](../showcase/config/main.ts), run
`mise exec -- npm run storybook` to check live updates. Enter 5000 and
choose Yes twice. Make and revert a small markup edit to
[ActionButton](../site/ui/ActionButton.svelte). Check that Vite updates the
button without clearing the draft. Verify that a disposable text file in
`.enket/` is outside Vite’s file allowlist. Use a synthetic file for this
check. Stop Storybook, then run `mise exec -- npm run preview:storybook`
to check the built components on the same port. Compare the annual,
summer, and winter picks for the same home.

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

The [worker launcher](helpers/chromium.ts) and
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
