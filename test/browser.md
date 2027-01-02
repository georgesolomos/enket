# Checking the interface

[Choose the required suites](../TESTING.md#running-the-checks) ·
[Four household journeys](plan-comparison.md#four-household-acceptance-cases) ·
[Find a failure](#finding-a-failure) · [Accessibility](#layout-and-accessibility)

## Local development

Choose one command for the changed surface. These examples check the
phone entry journeys, including the solar-only reversal at zero export.

```sh
mise exec -- npm run test:site:dev -- landing.spec.ts --project=phone --workers=2
mise exec -- npm run test:showcase:dev -- landing.spec.ts --project=phone --workers=2
```

Change the spec and project to match the work. Run one suite at a time.
Development scripts default to three workers, turn off tracing, and write
to `.enket/scratch/playwright-dev/`. The examples use two workers.
For test-only Storybook edits, append `--no-deps` after a successful
build. Rebuild when examples, application code, assets, or inputs change.

For a failure, remove `:dev` and `--no-deps` to capture a trace.
For final verification run each applicable suite without filters.

```sh
mise exec -- npm run test:site -- --workers=2
mise exec -- npm run test:showcase -- --workers=2
```

## Site

`test:site` builds the site, checks the [release](site/release.mjs), and
runs the Vite worker in a fresh context per test. A [loopback server](site/server.ts)
serves fictional files separately from `dist/`. The release check compares
served and rebuilt bytes, inspects both module graphs, verifies the font
and licence, and rejects unexpected files. Recheck [catalogue wording](site/catalogue-copy.spec.ts)
on the exact candidate before activation.

[Chromium](site/playwright.config.ts) covers the full site suite. WebKit
and Firefox repeat landing, guide, bookmark, and privacy checks at both
sizes. The landing cases appear under [households.ts](helpers/households.ts)
in listings. To isolate one browser, add `--project='webkit-*'` or
`--project='firefox-*'` after the worker flag above.

### Check a fictional home

Follow the [four visits](plan-comparison.md#four-household-acceptance-cases)
and [supply cases](plan-comparison.md#other-scenario-groups). The
[fixture](site/fixture.ts) fixes the page clock. The local preview uses
the device clock. A later date can change the available offers.

## Playwright component checks

The [root configuration](../playwright.config.ts) selects the showcase.
Desktop and phone share one [Storybook setup](showcase/storybook.setup.ts)
per invocation. It builds the examples and appears in the count. Never
run `build:storybook` concurrently. Both replace the same directory.

```sh
mise exec -- npx playwright test --list
mise exec -- npx playwright test --shard=2/6 --workers=2
```

Listing skips the build. The second command runs one CI shard. Append
`--list` to inspect a shard without running it.
After a matrix change, compare the combined project and test names with
the full list, retaining duplicates and accounting for setup per shard.

## Finding a failure

Open the standard suite’s trace **before rerunning**. The next run clears
its results directory. Use the reported path in `.enket/site-results/` or
`.enket/showcase-results/`.

```sh
mise exec -- npx playwright show-trace path/to/trace.zip
```

In CI, unpack `site-<group>-traces` or `showcase-<shard>-traces` within
seven days. Open the inner trace locally. Traces include page snapshots
and may contain form values and response bodies. Use fictional data only.

| Where does the journey break? | Component or helper | Built site |
| --- | --- | --- |
| Enter a home or choose supply | [Entry](showcase/entry.spec.ts), [confirmation](showcase/supply.spec.ts) | [Supply](site/supply.spec.ts), [limited offers](site/limited.spec.ts) |
| Return or retry | [Superseded visits](showcase/visits.test.ts), [retry](showcase/recovery.spec.ts) | [Bookmarks](site/home-link.spec.ts), [withdrawals](site/recovery.spec.ts), [guide](site/guide.spec.ts) |
| Change equipment or filter | [Usage](showcase/usage.spec.ts), [reserve](showcase/system.spec.ts), [limits](showcase/limits.spec.ts), [filters](showcase/quick.spec.ts) | [Reference](site/choices.spec.ts), [regional demand](site/regional-usage.spec.ts) |
| Compare a bill or saving | [Version](showcase/lookup.spec.ts), [bill](showcase/household.spec.ts), [savings](showcase/savings.spec.ts), [seasons](showcase/seasonal.spec.ts), [shortlist](showcase/shortlist.spec.ts) | [Bill and filters](site/choices.spec.ts), [shared journeys](helpers/households.ts) |
| Act on a price | [Terms](showcase/details.spec.ts), [payments](showcase/payments.spec.ts), [routine](showcase/routine.spec.ts), [clock](showcase/clock.spec.ts) | [Conditions](site/conditions.spec.ts), [timers](site/offers.spec.ts), [sales](site/scheduled.spec.ts) |

- Wait for named controls. Story setup also uses radio buttons. Use role
  and label locators, retrying assertions, and DOM measurements for layout.
- In Firefox, pause the first bookmark request before forwarding it.
  Delaying the response can block a second request to the same URL.
  Check the new home appears before the first request resumes.
- Check [privacy](site/privacy.spec.ts) offline. Expanding a plan must
  make no external request. Intercept only the expected [Energy Made Easy
  link](site/catalogue-copy.spec.ts). Check postcode, ID, absent referrer,
  separate tab, and retained comparison.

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

## Layout and accessibility

Use the [offline fixture](showcase/fixture.ts) and [built site checks](site/access.spec.ts).
Check keyboard and touch, focus order, names, zoom, and unexpected requests.
Axe checks WCAG A and AA through 2.2 with `target-size`. Keep independent
44 px target checks with one-pixel rounding tolerance. After helper
changes, verify two adjacent 14 px buttons fail and 44 px buttons pass.

- At 320 px, check the full ID and native menus in lookup and rates.
  Compare each select with a copy sized to its longest option. Overflow
  alone can miss clipped text.
- Check 16 and 32 px root text with Nunito Sans on desktop. On phone,
  block the font and repeat with system fallback and a wider stack
  preferring Verdana on macOS and DejaVu Sans on Linux. Inspect the table.
- At 900 px with doubled text, check Reward’s three-hour window beside
  four-hour windows. Reserve [real device and listening checks](../review/release-readiness.md#household-acceptance)
  for the actual candidate.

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

`mise exec -- npm run typecheck:all` checks [source](../tsconfig.src.json),
[root including tests](../tsconfig.json), [site](../site/tsconfig.json),
and [showcase](../showcase/tsconfig.json). Use type-only imports. Node uses
NodeNext. UI projects use ESNext, bundler resolution, and Vite types.
Only the showcase skips declaration checks for Storybook’s React types
and optional properties. Its JavaScript checking stays off for
`PreviewRender.svelte`.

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

[Worker](helpers/chromium.ts) and [Playwright](../playwright.config.ts)
use the locked Chromium shell. Local, self-hosted, and unknown environments
enable sandboxing. Only disposable GitHub-hosted runners use Playwright
defaults with sandboxing off. Keep hosted runs on intercepted, offline
fixtures. Reassess before loading external content or private data.
See the [runner comparison](ci.md#chromium-launch).
