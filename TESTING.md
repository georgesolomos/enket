# Testing Enket

Start with the household choice that could change. Test the rule with an independent answer, then check how the result reaches the household. Keep private data out of portable fixtures.

[Required checks](#running-the-checks) · [Test design](#choosing-the-test-boundary) · [National worker](#national-comparison-and-validation) · [Recovery](#worker-recovery) · [Historical files](#historical-regional-checks) · [Private replays](#private-replays) · [Phone](#physical-phone-replay)

## Running the checks

Follow [setup](README.md#setup-and-checks) first. From the root use `mise exec -- npm run <script>`. Combine the relevant rows. After installing dependencies and the Chromium shell, all CI checks run offline without archives. The [scripts](package.json) and [CI workflow](.github/workflows/check.yml) define what actually runs.

| Change | Verification |
| --- | --- |
| Documentation only | Check claims against implementation and available results, resolve local links and anchors, review the diff. |
| Code | `check` runs formatting, lint, all TypeScript and Svelte checks, portable Node tests, and the reduced [Free 4 probe](audit/p8b.md#reproduce-the-experiment). No browser or archive required. |
| Source or tests | Also run `test:coverage`. Review uncovered behaviour by risk. |
| Shared engine | Run `test:browser` for [Node and Chromium worker parity](test/browser.mjs), including rejection of invalid inputs. |
| Time-sensitive rules | Exercise real clock boundaries and [vary host time zones](#time). |
| Eucalyptus components or showcase | Run `mise exec -- npx playwright test` and compare affected [components and examples](design/eucalyptus.md#component-showcase) with the original on desktop and phone. |
| Website, shared comparison UI, or release configuration | Run [`test:site`](#built-website) for release isolation and the built journeys. |
| Hypothetical credit correction | Run the [pilot expectations](test/integration/home/free4.test.ts) and [scoped probe](audit/p8b.md#reproduce-the-experiment). |
| Research or catalogue coverage | Use portable expectations and the relevant [private replays](#private-replays) when available. Identify skipped checks and missing inputs. |
| National results, catalogue files, or worker | Include [annual checks](#annual-prices-and-local-bands), [isolation](#national-comparison-and-validation), [updates](#national-updates) and [recovery](#worker-recovery) for the affected paths. |
| Historical pilot or regional release | Use [regional checks](#historical-regional-checks) and the matching [store](review/README.md#monthly-catalogue-pass). |

For a quick diagnosis run the relevant group with `mise exec -- node --test "src/**/*.test.ts"` or `mise exec -- node --test "test/integration/**/*.test.ts"`. The separate helper suite lives under `test/helpers/`. Run an individual suite with `mise exec -- node --test src/rates.test.ts`. For pilot changes see [household tests](src/home/README.md#compatibility).

### Coverage and CI

- `npm test` and `npm run test:coverage` discover `*.test.ts` recursively under `src/` and `test/`. Both reject exclusive tests such as `test.only()`.
- [CI](.github/workflows/check.yml) runs the Node suites once, under coverage. It fails if **either** aggregate line or branch coverage falls below 90% or a test is marked exclusive. Function coverage is informational. There are no per-file thresholds or requirements to maintain a previous high score.
- Measure TypeScript under `src/`, including files the tests never load. Exclude `*.test.ts` and `*.spec.ts`. Shared fixtures and helpers live outside `src/`. Keep code coverage separate from the number of electricity plans Enket can compare.

Use `npm run format` to apply formatting. The [Prettier config](.prettierrc.json) loads the Svelte plugin for editors, individual files, and the full check. `npm run lint` runs Oxlint and fails on warnings.

### Type-aware lint review

Run `mise exec -- npm run review:types` for an advisory check of unhandled promises in non-test TypeScript under `src/`. For example, dropping `await` from the [worker refresh](src/national/worker.ts) could let a comparison run before the catalogue is ready. Review how the caller handles rejection before discarding a result. See the [trial findings](DECISIONS.md#static-checks) for scope and exclusions.

### TypeScript and Svelte

Run `mise exec -- npm run typecheck:all` for all four projects. They inherit the Node 26 and strictest presets through the [root config](tsconfig.json). Use explicit type-only imports for types so native Node and the UI build agree on which imports run.

- `typecheck` checks the [source project](tsconfig.src.json), including the UI helpers, without test or spec files. Plain `tsc` checks the root project, adding tests, examples, audits, and Playwright configuration.
- `check:ui` runs `svelte-check` from each UI workspace and fails on warnings. The [site project](site/tsconfig.json) checks every component independently of Storybook, including the JavaScript entry point. Both UI projects use ESNext modules, bundler resolution, and Vite client types. This keeps `import.meta.url` valid in Svelte’s virtual files. `allowJs` lets editors resolve scriptless components such as [TimeAxis](site/ui/TimeAxis.svelte). The Node projects keep NodeNext.
- After preparing the synthetic examples, the [showcase project](showcase/tsconfig.json) inherits the site’s mapper and browser settings. It keeps JavaScript checking off because enabling it also checks Storybook’s internal `PreviewRender.svelte`. Only the showcase skips declaration checks because Storybook’s declarations assume React types and conflict with exact optional properties. Strict TypeScript checks on our code remain enabled.

For editor diagnostics, use the workspace TypeScript version. If only the editor reports errors, check both the TypeScript and Svelte language servers. The Svelte extension can use a different TypeScript version. Check [App](site/App.svelte) for TS1470 on the worker URL and [PlanTable](site/ui/PlanTable.svelte) for TS7016 on TimeAxis. An unknown prop on TimeAxis should still fail. TypeScript 7’s experimental Svelte mapper needs an editor client that permits external code in the trusted workspace (`runExternalCode` in the language server’s initialisation options). If you see TS18068, check that setting. To check the site directly without Storybook, run `mise exec -- npx svelte-check --workspace site --fail-on-warnings`. For plain TypeScript diagnostics use `mise exec -- npx tsc -p site --runExternalCode`.

### Storybook development checks

When changing [Storybook configuration](showcase/config/main.ts), check both [local modes](README.md#working-on-the-interface). In live mode enter 5000 and choose Yes twice. Make and revert a small markup edit to [ActionButton](site/ui/ActionButton.svelte). Check that Vite updates the button without clearing the draft. Verify that a disposable text file in `.enket/` is outside Vite’s file allowlist. Use a synthetic file for this check. Compare the annual, summer, and winter picks with the static preview for the same home.

### Playwright component checks

Run `build:storybook` separately from the Playwright component suite. Both rebuild the same directory. An overlapping build can remove the index and assets during a test.

Run `mise exec -- npx playwright test` from the root. The [configuration](playwright.config.ts) limits discovery to the showcase so Playwright cannot collect Node’s `*.test.ts` suites. The desktop and phone projects share a [Storybook setup project](test/showcase/storybook.setup.ts) that runs `build:storybook` once per invocation. Its setup case appears separately in the count and reports the build time. `npm run test:showcase` remains a shortcut.

- List cases without a build using `mise exec -- npx playwright test --list`.
- Run the phone entry journeys using `mise exec -- npx playwright test landing.spec.ts --project=phone`. Project and file filters still build fresh examples.
- Reproduce a CI shard using `mise exec -- npx playwright test --shard=2/4`. Compare the combined desktop and phone listings against the full list after changing the matrix. Include project names and duplicates. Expect one setup case on each shard.

Use Playwright’s isolated page per case, role and label locators for controls, and retrying assertions for changing UI state. Use DOM measurements for geometry and font checks. Keep interactions offline and exercise the public component behaviour.

The [accessibility helper](test/showcase/fixture.ts) runs axe’s WCAG A and AA checks through 2.2 and explicitly enables `target-size`. Keep the independent 44 px control checks. When changing the helper, verify that two adjacent 14 px buttons fail and that enlarging both to 44 px passes. Continue keyboard, focus, and zoom checks alongside axe.

The suite runs the [entry controls](test/showcase/entry.spec.ts), [comparison controls](test/showcase/filters.spec.ts), [current plan](test/showcase/lookup.spec.ts), [household rates](test/showcase/household.spec.ts), [savings](test/showcase/savings.spec.ts), [expanded plan details](test/showcase/details.spec.ts), [costs and plan status](test/showcase/costs.spec.ts), [price legend and time axis](test/showcase/clock.spec.ts), [routine summaries](test/showcase/routine.spec.ts), and [comparison examples](test/showcase/comparison.spec.ts) under the [desktop and phone settings](playwright.config.ts). The [shared fixture](test/showcase/fixture.ts) fulfils requests from local build files and checks for further requests after going offline. The entry checks exercise the isolated controls, including the four ownership combinations, leading zeroes, invalid and restored drafts, and native form values. The [landing checks](test/showcase/landing.spec.ts) start each household from a blank form, compare the fictional Adelaide offers offline, and exercise validation, focus, and returning to change equipment. Check that hidden equipment cannot leave a filter or error active. Check the [household tariff defaults](design/eucalyptus.md#household-settings), equipment-specific options, independent toggles, clearing filters, touch targets, and focus after removing a shortlisted row. Check the annual, summer, and winter picks, routine reversal, missing price, fixed price bands, clock alignment, text alternatives, focus and axe results.

The [recovery journeys](test/showcase/recovery.spec.ts) use the [landing stories](showcase/LandingPage.stories.ts). Each failure number interrupts that refresh at the pointer. Verify a retry without re-entry, a move without the new network file, and a successful retry that leaves the same catalogue age. Check the offline export reversal, focus order, and 44 px targets. The [session tests](test/showcase/visits.test.ts) cover superseded replies and withdrawals. The [age checks](test/showcase/catalogue.test.ts) keep source failures and UTC review times separate from the age of the catalogue.

The [supply tests](test/showcase/supply.test.ts) distinguish entry follow-ups from mismatched answers and available routes. Require a matching distributor and any explicit area confirmation. The [supply journeys](test/showcase/supply.spec.ts) start from the blank form. Check both networks in 2113, the unconfirmed town in 6725, and a changed postcode. Wait for the named control or heading before measuring the [review stories](showcase/LandingPage.stories.ts) because their setup also uses radio buttons.

For [coverage gaps](design/eucalyptus.md#coverage-panel), keep 0872 distinct from malformed input and the 0800 preview limit. Exercise all three 2648 choices. Check the exact network in each gap, the visible offer with a missing price unit, and the restored draft. Return to the Adelaide reference, shortlist, and winter difference offline. Preserve the [independent route expectations](test/helpers/australian-journeys.ts).

The [combined comparison checks](test/showcase/order.spec.ts) exercise all four headings in both directions, exact references outside filters, three separate savings, panel changes, and a controlled load. At 320, 390, 1280, and 1434 px start on All rates and verify that Free charging changes the count while the headings, first timeline, and annual total stay in view. Check that the [rate menu](design/eucalyptus.md#usage-rates) and Clear have separate targets. The [shared journeys](test/helpers/households.ts) combine rate and quick filters and open the selected controlled load answer from the home summary. The [worker cases](src/national/compare.test.ts) include different exact costs that serialise to the same amount.

The [quick filter checks](test/showcase/quick.spec.ts) cycle through all 16 combinations on the nine-offer Adelaide example. Compare visible names, picks and exact reference savings, including when a filtered current plan costs less. Verify no match, missing prices, star removal, restoring an open row, focus and offline edits. The [payment checks](test/showcase/payments.spec.ts) cover conditional visibility in Household settings, repricing both routines, keeping a hidden reference discount and preserving choices across usage resets.

Check the [annual components](src/national/recurring.test.ts) against independent supply, purchase, and discount amounts. The [shortlist rows](test/showcase/shortlist-lines.test.ts) distinguish missing rates, unknown allowances, and inactive routines. In [both review stories](design/eucalyptus.md#compare-shortlisted-plans), compare the same rows across plans, vary one input, and check the listed terms separately from quantities and credits.

The [shortlist label tests](test/showcase/shortlist.test.ts) check credit direction, close results, exact ties, and missing estimates. The [browser checks](test/showcase/shortlist.spec.ts) cover two to five matching stars, narrowing without unpinning, cancellation, filtered versions, sticky headings, and restoring the list. Run the [four entry journeys](test/showcase/landing.spec.ts) through the shortlist too. Check that a missing current price still permits comparing two alternatives and that a zero export limit can reverse their order.

The [seasonal tests](test/showcase/seasonal.test.ts) cover the shared zero, ties, close estimates, held differences, and a third plan. In the [chart checks](test/showcase/seasonal.spec.ts), change the routine until the winter pick ranks third for the year. Verify its whole-season difference against the annual pick after sorting. Check that filters, a change to the sale share, and a missing winter estimate update the chart offline. Compare [both widths](design/eucalyptus.md#cost-by-season) with the original daily bars.

At 320 px, check the full example ID and every native menu in plan lookup and household rates. The [showcase fixture](test/showcase/fixture.ts) compares each visible select with a copy sized to its longest option. A clipped select can report no overflow. Use 16 and 32 px root text with Nunito Sans on desktop. The phone checks block the font and repeat both sizes with the system fallback and a wider stack preferring Verdana on macOS and DejaVu Sans on Linux. Keep the 44 px target checks and the one-pixel rounding tolerance.

The [timeline check](test/showcase/clock.spec.ts) measures both edges of the free-window label and checks that the full allowance remains in the title and text alternative. The [comparison checks](test/showcase/comparison.spec.ts) exercise both fallback fonts in the actual table. At 900 px with doubled text, check Reward’s three-hour window as well as the wider four-hour windows.

The [lookup tests](test/showcase/lookup.test.ts) protect retailer scope, name fragments, exact suffixes, local revision dates and the supply price basis. In the [dialog checks](test/showcase/lookup.spec.ts), select the closed July version outside filters and switch to December using the same ID. Check immediate reopening after Escape, focus return, separate drafts, cancellation, clearing and a missing reference. A failed search can request rate entry without applying prices.

The [household rate tests](test/showcase/household.test.ts) cover compatible schedules, decimal precision, optional prices, supply identity and hidden credits. In the [editor](test/showcase/household.spec.ts), enter a bill offline, confirm a zero credit, correct invalid prices and cancel a change. Exercise failed searches with an existing pin and return to an exact version. The [worker tests](src/national/manual.test.ts) cover the effect of those inputs on costs.

The [savings tests](test/showcase/savings.test.ts) distinguish exact ties from rounded gaps, follow the worker’s close flag and withhold missing comparisons. In [Storybook](design/eucalyptus.md#savings-against-the-current-plan), reverse the current plan, compare a closed version in each direction and change the routine. Verify seasonal totals separately from daily estimates. Enter household rates offline, distinguish a blank credit from zero, cancel an edit, filter to a starred alternative and clear the reference.

The [row interaction check](test/site/access.spec.ts) covers clicks and taps on prices, rates, and padding. Check keyboard focus, star independence, text selection, and controls inside the open panel. The [wrapped name check](test/site/conditions.spec.ts) measures the gap between the last line and the arrow.

The [details tests](test/showcase/details.test.ts) check the GST basis of supply, signed credits, local dates, battery control and the distinction between stored solar and an export boost. In [expanded rows](test/showcase/details.spec.ts), check two plans together, switch routines and keep the star, savings and open calculation attached to the same version. Check that GST labels appear only on pre-tax prices and that only material gaps prompt “Ask the retailer”. Check label alignment and panel height at the default viewports. Open and close Plan info, then switch to Calculations without moving focus. Keep plan features, conditions and rates readable while the secondary detail changes. Compare daily amounts and test optional participation, required control, missing prices, keyboard and touch, focus return and visible season labels at high zoom.

Check [percentage conversion](test/showcase/system.test.ts) at the worker’s whole Wh precision. In the [System settings stories](test/showcase/system.spec.ts), resize without changing the chosen percentage, including zero. Check the four homes, invalid drafts, clearing limits, keyboard, touch, axe, narrow layouts and enlarged fallback text.

The [partial summary tests](test/showcase/partial.test.ts) separate an import limit from a missing excess rate and keep the only priced plan visible without declaring a winner. In the [connected examples](test/showcase/limits.spec.ts), change only the minimum charge to reverse a pick. Check both routine estimates, the exact reference, the open row and shortlist. Reduce the import limit until a winter estimate becomes unavailable, then clear it offline. Preserve daily prices and restore the comparison.

The [schedule tests](test/site/scheduled.test.ts) distinguish a daily battery credit from a shared tier, variable hours, an unpriced window, and a disabled sale. On the [built page](test/site/scheduled.spec.ts), turn sales off offline. The instruction should disappear and the listed price should remain. Check that [availability appears once](test/site/catalogue-copy.spec.ts) across catalogue labels, the shortlist, and limited results. Preserve the specific [conditions](test/site/conditions.spec.ts), refusal, and equipment labels. Compare a [reference selling stored solar](test/site/routines.test.ts) with an alternative that keeps it. A confirmed rate should never trigger a generic retailer question.

The [charging tests](test/showcase/charging.test.ts) check which prepared bands can supply instructions. In the browser, open the winter pick and verify focus, the exact version, its timer and its retailer checks when the annual pick differs. Switching routines should update one polite live region without moving focus. Verify the shared allowance appears without a generic retailer warning. A disputed listing can show physical room but must withhold a timer recommendation.

The [cost tests](test/showcase/costs.test.ts) distinguish sub-cent charges and credits from zero and missing estimates. In the browser, check the period, credit label, reasons, saved versions and current plan outside filters. The [price tests](test/showcase/prices.test.ts) check the visual thresholds, rounding and tier text separately. The [clock tests](test/showcase/clock.test.ts) check midnight, gaps and disputed hours per plan and direction. Verify tick positions against both tracks and filter to one plan to check the visible key. Try 320 px and 200% text with the chosen and fallback fonts. These examples exercise rendering and interaction. See [worker coverage and remaining page checks](#how-the-plan-comparison-check-works).

### GitHub Actions

On GitHub open **Actions → Check Enket** and inspect the failing job. All seven checks must pass. If enabling branch protection, require `checks`, `coverage`, `browser`, and all four `showcase` jobs. The former `portable` job is retired.

- `checks` runs `check:static` and `test:probe`. Locally, `check` also runs `npm test`. In CI the `coverage` job runs the same tests with the thresholds above.
- `browser` runs `test:browser` and `test:site`. Keep the ordered refresh, offline, and recovery steps together.
- Each `showcase` job runs one [Playwright shard](#playwright-component-checks) with its own build. CI uses `npx --no` to decline installing a missing command. Look for the `[storybook]` result in the Playwright log to separate build time from browser execution.

See the [hosted timings and runner choices](test/ci.md). CI uses only portable data. Keep household data and private evidence out of screenshots, traces, and reports.

### Chromium sandbox

The [worker launcher](test/chromium.ts) and [component checks](playwright.config.ts) use the same Playwright headless shell. On disposable GitHub-hosted runners, both use [Playwright’s default launch settings](https://playwright.dev/docs/api/class-browsertype#browser-type-launch-option-chromium-sandbox), which leave the Chromium sandbox off. GitHub supplies [`RUNNER_ENVIRONMENT`](https://docs.github.com/en/actions/reference/workflows-and-actions/variables). Local, self-hosted, and unrecognised environments keep sandboxing enabled. No project variables are needed.

The [Ubuntu 26.04 probe](https://github.com/georgesolomos/enket/actions/runs/52717696933) could not start the bundled shell with sandboxing enabled. [Sandboxed Chrome Stable](https://github.com/georgesolomos/enket/actions/runs/52718330199) passed, but its version follows the runner image. We kept the [standard Playwright setup](https://playwright.dev/docs/ci#github-actions) so the lockfile selects the same browser revision locally and in CI. Keep the hosted browser jobs limited to intercepted, offline fixtures. Revisit the sandbox before loading external content or private data.

### Readability review

Run `mise exec -- npm run review:readability` for a list of production locations to inspect. It uses the locked Oxlint version with two extra warnings for nested ternaries and cyclomatic complexity above its default of 20. Warnings here are advisory. This separate command leaves `check` and CI unchanged. Use the [review guidance](AGENTS.md#readability) even for functions below that threshold.

For a refactor, compare the same inputs on both revisions. Check whole outputs, including reasons for withheld amounts, as well as the independent worked expectations. See the [P9 baseline](audit/sapn/baselines.md#comparison-baseline).

## Choosing what to test

Name the mistake and its consequence. Protect changes in reserve, efficiency, price, eligibility, consent, privacy and time. Reproduce bugs at the smallest boundary. A refactor should usually preserve the test. When consolidating, identify where each risk is still checked. Skip tests that only repeat code or raise coverage.

For example, 1 kWh AC at 95% efficiency each way delivers 902.5 Wh. Assert that value independently of the production converter. Keep retailer-specific mapping and [journey tests](test/plan-comparison.md) focused on what differs.

## Choosing the test boundary

Review every new module and changed rule. Identify the input that could change the decision and where a failure should point. Choose the smallest public operation of the module that expresses that decision. A unit test can use real value types, arithmetic and clocks. Keep private helpers private.

- **Independent rule** · Add or update a colocated test in the same milestone. Start with a small typed input. Prove a decision with a worked value, then vary the decisive input. At a threshold check equality and the nearest meaningful change on either side. Consider missing, zero, invalid and conflicting evidence separately. Assert which amounts or actions remain available as well as which ones are held.
- **Offer mapping or workflow** · Trace a reduced source through the actual boundary. Check the exact revision, distinctive terms and household consequence. Include a rejection or withdrawal when changed evidence could confer a benefit. Reuse the shared rule's tests for its remaining permutations.
- **Composition only** · Keep wiring, shared schemas, archive round trips and worker compatibility at the boundary that can actually fail. When retaining integration-only coverage, name the interaction and the test that protects it. Avoid manufacturing a second implementation of the catalogue, dispatch or settlement to isolate a call.

| Decision | Focused rule | Integration evidence |
| --- | --- | --- |
| Would an export limit reverse the choice? | [Direct and stored sales](src/national/sales.test.ts) and [unrounded differences](src/national/difference.test.ts) | [Zero export](test/helpers/australian-gaps.ts) through the [static catalogue](test/integration/home/australia.test.ts) |
| Will a paid refill beat buying later? | [Loss threshold and energy delivered](src/home/day.test.ts) | [Free 4 winter choice and strategy reversal](test/integration/home/free4.test.ts) |
| Can the home use the listed tier? | [Hours and volume](src/ingest/windows.test.ts), [revision conflicts](src/home/daily.test.ts) and [house-first allocation](src/home/midday.test.ts) | [Review, withdrawal and circuit mapping](test/integration/home/daily.test.ts) |
| Which version should I inspect? | [Circuit preference, holds and exact ties](src/home/filters.test.ts) | [Import classification and a retained pin](test/integration/home/filters.test.ts) |
| Would switching save money? | [Annual support](src/home/season.test.ts) and [signed differences before rounding](src/home/reference.test.ts) | [Exact identity and withdrawal](test/integration/home/reference.test.ts) and [four households](test/integration/home/first-visit.test.ts) |

Before adding another full comparison, identify what it can catch that the focused tests cannot. [Mixed catalogue isolation](test/integration/home/isolation.test.ts) compares each recurring family alone and alongside the others. Keep independent expected prices in the worked examples. Avoid rebuilding every earlier catalogue size in each new retailer suite. Review the balance by failure diagnosis and distinct risks, without targeting a ratio or a test count.

## Placement and style

Use `node:test` and `node:assert/strict`. Choose the location by the behaviour being protected. For example, the [midday tests](src/home/midday.test.ts) check how much charging remains after heating. The [study tests](test/integration/audit/midday.test.ts) check which captured offers support that calculation.

| Scope | Location |
| --- | --- |
| One module's behaviour | Beside the implementation, e.g. [rates.test.ts](src/rates.test.ts) |
| Interactions between modules | `test/integration/<feature>/*.test.ts` |
| Reusable inputs and helpers | `test/fixtures/` and `test/helpers/`. Keep single-use setup in its suite. |
| Browser and worker checks | Keep separate from the Node suites. Reserve `*.spec.ts` for the [P12 Playwright tests](ROADMAP.md#p12-build-the-website). |

Group related behaviour with `describe` and name each `it` case by its observable outcome. Keep nesting shallow. Separate arrangement, action and assertions with blank lines where helpful. Comments are optional. Explain why an expectation matters when it is hard to derive from the example.

Check one behaviour per case. Related assertions can stay together. Give distinct parameterised scenarios their own names so a failure identifies the relevant input and the other cases still run.

## Fixtures, factories and helpers

Start with a literal for a one-off input. Use a typed function with named overrides for repeated setup. Share immutable constants and mechanics. Return fresh nested arrays and objects so removing Sunday from one band affects only that case. Avoid random defaults, generic deep merges and implicit eligibility or consent. Omit a decisive value only to test its default.

For national cases, [ask](test/helpers/australian-journeys.ts) supplies a fixed time and ownership. Exercise [in-memory files](test/fixtures/australia.ts) through the same [session](src/national/snapshot.ts) as the worker. Keep expected answers independent of the data builder. The four first visits on each fictional route check the clock, the assigned city, and [January and June generation](design/solar-kwh-per-kw-day.csv). Keep a missing solar profile distinct from zero production without panels. Check [actual supply coverage](audit/market/national-scope.md) separately. For regional consumption, check [individual overrides](src/national/request.test.ts), [region and profile agreement](src/national/regions.test.ts), and the [offline price reversal and reset](test/site/regional-usage.spec.ts). Keep the [regional preview](audit/market/household-use.md#check-a-new-selection) separate from fixed P13c price expectations.

For historical pilot cases use these helpers.

- [`createHome` and `createRequest`](test/fixtures/home.ts) start with postcode 5000, solar and a battery. The request adds a fixed decision time. Sizes, strategy, willingness and other optional fields stay absent unless supplied. Specify any value that drives the expected outcome, even when it matches a default. Omit it when testing the default itself.
- [`createCatalogue`](test/fixtures/catalogue.ts) projects reduced offers without corrections. Keep corrections explicit and the [supplementary quote](test/fixtures/offers/agl-rewards.ts) separate from [archived revisions](test/fixtures/archived.ts). Use `buildCatalogue` directly when testing projection or supplying a quote.
- Call `compareHome` in the test. [`onlyVersion` and `versionFor`](test/helpers/comparison.ts) select recurring comparisons and fail on missing or ambiguous matches. Use `onlyDatedVersion` for a single dated result and `seasonal` to check a recurring row selected by key. A selector should never choose a strategy, retailer or consent setting.

The [Flow comparison](test/integration/home/flow.test.ts) keeps the household choice visible. The [charging limits](src/home/adjusted.test.ts) and [export tier](src/home/sales.test.ts) have independent boundary tests.

```ts
const catalogue = createCatalogue(fourFree())
const request = createRequest({
  home: { solarKW: 10, usableKWh: 32 },
  strategy: 'maximise-earnings',
})

const result = compareHome(catalogue, request)

const offer = onlyVersion(result)
assert.equal(offer.summer.creditAUD, '3.075')
assert.equal(offer.summer.purchasesAUD, null)
```

## Mocking, isolation and determinism

Exercise real calculation, validation, hashing and persistence when their interaction matters. Replace external I/O at its boundary. Return synthetic bytes or a real `Response`, record retry pauses and reject unexpected requests. Never sleep or contact retailers. Check both the [collector’s](src/ingest/snapshot.ts) failure cause and resulting state.

Assert observable interactions such as [retry budgets](src/ingest/source.test.ts). Avoid internal spies and module mocks. Use `t.mock` for tracking or automatic restoration. Use [createTempDirectory(t)](test/helpers/temp-directory.ts) for real writes, locks and corruptions. Keep related transitions together and start independent failures from fresh state. Await all work, retain Node file isolation and restore process state on failure. Run cases sharing process state sequentially.

### Time

Pass a fixed instant into a rule when time is a business input. Keep decision time, scenario dates, source revision, capture and approval separate. Use ISO instants with an explicit offset and exercise real tariff clocks and daylight saving transitions.

- Use an existing clock dependency for an isolated operation such as [cache refresh](test/integration/ingest/snapshot.test.ts). Check meaningful cutoffs immediately before and at the boundary.
- When a workflow reads system time across modules, freeze only `Date` with `t.mock.timers.enable({ apis: ['Date'], now: Date.parse(at) })`. Move to explicit instants with `t.mock.timers.setTime`. All participants see the same current time. Keep live verification time outside household requests.
- Choose dates that isolate the rule. In the [review tests](test/integration/ingest/review.test.ts), approval lasts past the price change. Expiry has its own case. Avoid wall-clock-relative fixtures, far-future sentinel dates and test-only clock plumbing.

Use seeded order for independence. Repeat affected suites under UTC and Australia/Adelaide, Australia/Sydney, Australia/Melbourne, Australia/Brisbane, Australia/Perth, Australia/Darwin and Australia/Hobart. Keep the seed for reproduction.

```sh
TZ=Australia/Adelaide mise exec -- node --test --test-randomize --test-random-seed=47 "test/integration/ingest/*.test.ts"
```

## Numeric assertions

Use exact equality wherever the domain permits it. Apply numerical tolerances only where justified by representation or calculation precision. Missing and invalid values must never compare equal to zero.

- Compare integer Wh, published decimal rates, rounded monetary amounts, statuses and permissions exactly. Keep price thresholds in their original precision.
- Use [`assertNear`](test/helpers/assertions.ts) for decimal results checked against independently calculated floating-point values, such as weighted seasonal averages. The absolute difference must be less than `1e-10` in the stated unit. Zero is exact. Explain any different tolerance at the calculation.
- For arithmetic on a decimal result, check its status first and convert the value with `decimalNumber`. It rejects missing, blank, malformed, non-finite and underflowing values. Do not coerce a nullable amount with `Number()`.

## National comparison and validation

For [`regional-8`](src/national/README.md) repeat the relevant suites below in the [eight host zones](#time). Run `mise exec -- npm run test:browser` for intercepted requests, complete replies and offline edits. [Portability](test/helpers/portability.ts) adds an offer, rejects an invalid replacement, edits offline and confirms removal in both runtimes.

**Isolation.** [Bundle checks](test/integration/engine/boundary.test.ts) cover the worker and builder. To reproduce a clean build, copy locked package files, non-test `src/national/*.ts` and only the shared modules allowed in [bundle.ts](test/bundle.ts) into an empty directory. Install with Node 26 and `npm ci`. Bundle `src/national/worker.ts` and `src/national/build.ts` with esbuild for browser ESM. Keep pilot fixtures, prototype and archives out.

### Local benchmarks

Run `mise exec -- npm run bench` (or `bench:national`) in a fresh process on an idle machine. The [national benchmark](test/national-benchmark.ts) times an in-memory refresh and first comparison separately. It then pins Base and alternates the export limit for the [solar-only home in 5000](ARCHITECTURE.md#trace-a-comparison). It checks both annual differences and verifies that edits read no more catalogue files. After five warm-ups, it reports p50 and p95 over 30 edits, then bundles the national worker to measure its size.

These are advisory Node timings. They exclude fixture generation, network latency, worker messaging, and rendering. Use `mise exec -- npm run bench:scenarios` for the [original two-day comparison](src/comparison/README.md#performance-baseline). Compare like workloads on the same machine.

### Annual prices and local bands

```sh
mise exec -- node --test "src/national/*.test.ts" test/integration/home/annual.test.ts test/integration/home/australia.test.ts
```

The [ledger](test/helpers/year-ledger.ts) uses independent flows and closing charge. Sum the Adelaide hourly surplus before and after 16:00 separately. Record imports at 11–12, 11–15 and 16–20 after self-use. Each integer represents 0.00001 kWh. The eight flat-yield supplements deliberately retain a fixed profile to isolate prices. The [city checks](src/national/sunlight.test.ts) cover all 96 monthly distributions, late self-use, evening refills, reuse of space after discharge, later sales, export splits and limits. The default 10 kW example already has enough early solar whenever there is late surplus. Keep the separate small battery and low yield tests to catch an accidental afternoon charging cut-off. The [annual test](test/integration/home/annual.test.ts) checks the same scenarios using sampled hours and explicit periods. For Timed, test the 10¢ midday refill before the 20¢ morning top-up. [Resolver tests](src/national/schedule.test.ts) isolate calendar and overlap rules. [Dispatch tests](src/national/dispatch.test.ts) keep physical flows and monetary consequences together. The [worker journeys](test/helpers/portability.ts) include a scheduled offer and a local bill across a failed refresh. Compare [matched cases](audit/national/annual.md#independent-annual-answers), exact amounts, all orders and ties. Investigate errors beyond ±$50 and every changed choice. Test the separate [strict financial threshold](src/national/difference.test.ts) before rounding. [Browser parity](test/australia.mjs) checks annual replies and pins. Real estimates need matching evidence for their own terms and dates.

### P11f discrepancies

The same portable command checks all [twenty former discrepancies](test/helpers/australian-gaps.ts) without switches. Keep replacement last in the shared browser session. [Private validation](#p11f-private-draw) exercises a different population.

### National updates

```sh
mise exec -- node --test src/ingest/edition.test.ts src/ingest/update.test.ts src/ingest/store.test.ts src/ingest/publication.test.ts src/static.test.ts
```

[Edition tests](src/ingest/edition.test.ts) compare independent stores and multibyte text at both 4 MiB limits. The [operator](src/ingest/update.test.ts) runs with temporary keys. Check unchanged prices after a missed refresh, activation and rollback with older observations, and rejection of failed collections or lost withdrawals. Verify explicit permission limits separately. [Reset](test/reset.mjs) repeats all four visits after recovery.

For operator isolation add only `src/ingest/{edition,release,store,update}.ts` to the clean build above. Supply the two JSON inputs from the [manual rehearsal](review/README.md#national-edition-pass). Rebuild both digests and the private diff twice without tests, examples or approvals.

### Worker recovery

Run `mise exec -- node --test src/national/worker.test.ts src/national/regions.test.ts src/static.test.ts src/home/snapshot.test.ts test/integration/home/portability.test.ts` and `mise exec -- npm run test:browser`. The [Node worker test](src/national/worker.test.ts) exercises the actual message handler with a local fetch stub. It checks abort signals, request privacy and exact replies. [Reset](test/reset.mjs) sends the same [malformed messages](test/fixtures/worker.ts) in Chromium. It also holds the pointer request, supersedes it with a move or local edit, releases it and checks both replies through a distinct follow-up edit. The [shared pointer tests](src/home/snapshot.test.ts) cover order, conflicts and broken links.

[Static visits](test/static-refresh.mjs) run both clients independently against one response map. Compare the paths and full replies. Specify which Node operation should fail and the expected error. A missing file rejects refresh. In the classic fixture, an invalid decision time can reject comparison after installation. Check the actual snapshot offline after either failure. Use `nationalWorker` for the national ESM entry and the classic default for historical fixtures. Reset appends an empty export so a classic loader fails even when the bundle has no exports. Keep worker errors generic and close each page in a `finally` block.

To challenge parity in a disposable run, serve `{` as the pointer in both runtimes. Wrap only the Node session's `refresh` to turn its `SyntaxError` into a resolved route. Leave the expected `{ refresh: SyntaxError }` and the browser unchanged. Require a missing rejection at `Node refresh` even though Chromium replies `{ failed: true }`. Remove the wrapper and repeat the normal suite.

## Historical regional checks

Use [`regional-5`](src/home/README.md#static-regional-sample) fixtures and temporary stores. Never supply a real decision.

1. Run `mise exec -- node audit/discovery/build-regions.mjs` twice. Compare manifest and object hashes. For [publication](audit/regional/publication.md#build-and-validate) repeat all portable builds and validate each digest.
2. Include `test/integration/ingest/catalogue.test.ts`, `test/integration/ingest/managed.test.ts`, `"src/home/*.test.ts"`, `"test/integration/home/*.test.ts"` and `src/ingest/{regional-release,candidate,publication}.test.ts` in the [zone checks](#time). Exercise [rehashed changes](src/home/regions.test.ts), [midnight and successors](src/home/rollover.test.ts), [exact areas](test/integration/home/national.test.ts), [authority](src/home/strategy-region.test.ts) and [storage](src/home/strategy-day.test.ts).
3. In `test:browser` the [regional worker](test/region-worker.mjs) runs [eight dated](test/regional-refresh.mjs) and [seven Adelaide](test/adelaide-refresh.mjs) steps. Each of twelve strategy files covers four homes, an offline veto, and a missed review with the same tariff. [Static refresh](test/static-refresh.mjs) checks paths, failures, withdrawal and rollback. The [15-file exercise](test/static-national.mjs) runs on desktop and emulated phone. The compatibility worker separately covers the frozen pilot and scenarios. Check [bundle boundaries](test/integration/engine/boundary.test.ts) for pilot dependencies, full IDs, dated reviews and shared postcode data.
4. Compare `mise exec -- node test/region-results.mjs` with the [whole-result baseline](audit/regional/catalogues.md#before-migration). Add `--json` to inspect the canonical line. Run `mise exec -- node test/region-benchmark.ts` separately for [advisory timings](audit/regional/catalogues.md#local-measurements).

### How the plan comparison check works

The [four journeys](test/plan-comparison.md#four-household-acceptance-cases) use [shared assertions](test/helpers/households.ts) in the Svelte site and Storybook. The old TypeScript UI suite is available at `6d7708f`. Its results do not establish coverage of the Svelte page.

- Run the [desktop and phone component checks](#playwright-component-checks) or focus on the shortlist with `mise exec -- npx playwright test quick.spec.ts --project=phone`. The fixture serves only the built stories and checks that edits stay offline.
- Run `mise exec -- npm run test:browser` for [worker parity](test/australia.mjs) across all four homes. The Node suite covers [bundle boundaries](test/integration/engine/boundary.test.ts). Neither substitutes for a full page test.
- Run `mise exec -- npm run test:site` for the [built website](#built-website). Use `mise exec -- npm run test:site -- landing.spec.ts --project=phone` for the phone journeys alone.

## Private replays

Run from the repository root. Keep detailed JSON local. A fresh checkout lacks these archives. A live refresh cannot recreate them.

### Market diagnostic

Use the [independent inventory and replay](audit/market/README.md#private-replay), then [verify all four homes](audit/market/results.md#reproduction). The diagnostic requires ignored captures and both original review commitments. Check annual rows, restricted access, limited answers, missing terms, and route denominators separately. Keep the [private website regression](#private-website) and fictional release isolated. Run the [dense worker experiment](audit/market/results.md#dense-comparisons) on its own after building the site.

For the [private inventory](audit/market/website.md#replay), check independent route digests, exact reviewed keys, and the built worker before inspecting the page. The [listing test](test/site/listings.spec.ts) uses an invented supply with no reviewed plans to check pagination and search offline.

### Historical inputs

- `audit/raw/` holds the [seven originals](audit/sample.md#reproduce). With discovery captures run `mise exec -- node audit/interpret.mjs` and `mise exec -- node audit/eligibility.mjs`. See [readiness](audit/readiness.md) and the [coverage register](audit/coverage/README.md#method-and-replay) for their separate procedures.
- The following checks build up from [discovery](audit/discovery/README.md#replay-with-node-26) to the joined historical selection. Keep the two expected diffs empty.

```sh
# audit/raw/discovery/
mise exec -- node audit/discovery/regional.mjs
mise exec -- node audit/discovery/managed.mjs
mise exec -- node audit/sapn/coverage.mjs --json
mise exec -- node audit/discovery/national.mjs | diff - audit/discovery/national-counts.md
mise exec -- node audit/sapn/report.mjs | diff - audit/sapn/matrix.json

# .enket/p8a3/
mise exec -- node audit/sapn/study.mjs --json
mise exec -- node audit/sapn/study.mjs --dated

# Both archives
mise exec -- node audit/sapn/study.mjs --historical

# Both archives plus the 29 December .enket/p10-workload/ sample
mise exec -- node audit/sapn/workload.mjs

# Discovery and the private 29 December .enket/p11c/ listing, detail and document captures
mise exec -- node audit/discovery/current.mjs
mise exec -- node audit/discovery/strategies.mjs

# Also requires .enket/p8a3/ and .enket/p10-workload/
mise exec -- node audit/sapn/study.mjs --dated --national
```

The [strategy replay](audit/discovery/strategies.mjs) includes the current listing check. It verifies document fingerprints. PDF interpretation requires review. Inspect the [manual sources](audit/regional/tariffs.md#wa-review) independently. The [joined replay](audit/discovery/nationwide.mjs) checks one example per network, counts each selected revision once and pins the Adelaide terms separately. Keep the original discovery, study and workload checks intact.

For publication repeat `mise exec -- node audit/sapn/study.mjs --dated --national --stage` and validate the printed digest with [publish.ts](audit/regional/publication.md#build-and-validate). Run `mise exec -- node test/static-national.mjs` separately for all 16 files with intercepted requests and offline edits. Check [journey differences](audit/regional/browser.md#adelaide-journeys) before comparing counts.

The original private P8a.3 report and expanded checks read both the [reference page](design/household.html) and historical guide text. Replay them only with the matching historical tree at `e4d50ff`. Keep the private captures intact. The portable checks and current private national replays require no page extraction.

### P11f private draw

Run `mise exec -- node audit/national/draw.mjs` with the 29 December `.enket/p11c/` listing pages. Check the [selection commitments](audit/national/draw.md#frozen-design) before opening any details. Preserve reserved families for P11g and P12a.

1. After staging the historical join, run `mise exec -- node audit/national/replay.mjs` with additional `.enket/p11f/` captures. Verify source agreement, [independent components](audit/national/draw.md#independent-source-checks), five manual schedules and the enrolment conflict. Repeat with `--browser` for billing parity.
2. After the draw and strategy replay run `mise exec -- node audit/national/validation.mjs --browser`. Preserve [.enket/p11g/targets.json](audit/national/validation.md#reserved-answers) and the reserved captures. Only reduced data enters intercepted Chromium. Verify hours, units, residual days and conditional sales with no annual pairs. A pass renews no dates.
3. Run `mise exec -- node audit/national/editions.mjs`. It rebuilds both selections in independent temporary stores. Check all 18 [regional measures](audit/national/editions.md#regional-measures) against [reviewed inputs](audit/national/reviewed.mjs). Keep mapped, postcode mentions, collected, collection frame, reviewed, actionable, both seasons and annual separate.

### Browser measurements on the historical join

For [browser measurements](audit/regional/browser.md#local-performance) use `mise exec -- node test/static-benchmark.mjs` separately on an idle machine with the private join staged. The benchmark checks the worker graph and exact paths. Keep memory probes separate from edits and distinguish phone emulation from hardware. Timing is advisory.

### Physical phone replay

For regular Chrome on an authorised Android handset use the [USB replay](test/static-android.mjs). Stage and validate the joined edition first. Keep the phone awake with Chrome in front. Use a data cable and [authorise USB debugging](https://developer.chrome.com/docs/devtools/remote-debugging/) for this Mac. Run this from the repository root in a subshell with Android platform tools on PATH.

```sh
(
  set -eu
  port=$(adb -d forward tcp:0 localabstract:chrome_devtools_remote)
  trap 'adb -d forward --remove "tcp:$port"' EXIT
  mise exec -- node test/static-android.mjs "$port"
)
```

Use only the new local forward to the trusted device. The command opens a test tab, attaches to that tab and its workers and closes the tab on exit. It serves the synthetic origin from memory with no-store responses. Chrome may retain the test URL in history. For offline edits the tab rejects requests and the runner checks that none were attempted. No browser restart, tab inventory or profile-wide offline switch. Do not navigate the test tab. Repeat separately after changing screens. Remove the forward on interruption and switch off USB debugging when finished. Keep output private.

For a separate Playwright run use a trusted local test handset and a clean disposable Chromium profile with a dedicated Playwright context. Keep private files off remote device farms and public servers. After staging the join, supply the connected context without viewport overrides. The caller owns the context and its cleanup.

```js
import { checkDevice } from './test/static-benchmark.mjs'

try {
  await checkDevice(context)
} finally {
  await context.close()
}
```

The check requires an empty context without service workers. It intercepts the static origin, runs all joined journeys and takes fresh pages through the three [performance cases](audit/regional/browser.md#local-performance). A connected device reuses its browser context. Record the physical model, OS, Chromium version, connection and any unsupported heap probes. Compare results with the same staged bytes. A local desktop context can exercise the adapter without qualifying as a phone.

## Built website

Run `mise exec -- npm run test:site` for site changes. This builds the website and runs [Playwright](test/site/playwright.config.ts) independently of Storybook. Each test uses a fresh browser context and a [loopback server](test/site/server.ts) on a private port. The server holds fictional catalogue files separately from `dist/`. The browser runs the Vite module worker. Only the [test page](test/site/fixture.ts) fixes time. See [preview instructions](site/README.md#local-private-preview) to explore with the device clock. Keep [worker parity](#national-comparison-and-validation) and the esbuild dependency checks independent.

- The [release check](test/site/release.mjs) inspects the Vite page and worker module graphs, compares rebuilt bytes with the served files, checks the font and licence, and rejects unexpected files. Keep [esbuild isolation](test/bundle.ts) separate.
- [Supply](test/site/supply.spec.ts) and [offer](test/site/offers.spec.ts) cases distinguish a coverage gap, a missing unit, a disputed price, and a usable partial result. [Interaction checks](test/site/choices.spec.ts) include exact lookup, GST-inclusive bill entry, all sixteen filters, a seasonal leader outside the annual pair, and tie labels for a subset of the shortlist.
- [Home link tests](test/site/home-link.test.ts) cover the three permitted fields, explicit example sizes, leading zeroes, and malformed fragments. [Built navigation](test/site/home-link.spec.ts) covers direct visits, reloads, changed equipment, supply prompts, offline reuse, and late replies. Verify that the address changes only for the submitted home and that [requests and referrers](test/site/privacy.spec.ts) contain no fragment or household values.
- [Recovery](test/site/recovery.spec.ts) tests stalled and malformed refreshes, superseded visits, offline age, retry, missing files, clock warnings, and withdrawal. [Privacy](test/site/privacy.spec.ts) checks requests, storage, URLs, interpolation, and diagnostics. The test context restricts requests to its loopback origin before navigation. The [household journeys](test/helpers/households.ts) switch offline after initial results.
- [Catalogue wording](test/site/catalogue-copy.spec.ts) uses fictional files to test the default, unknown, private, and beta HTML markers on both layouts. Verify entry, failed download, retry, comparison, shortlist, limited supply, and unsupported postcode. Recheck the final wording against the approved files before activation.
- [Access checks](test/site/access.spec.ts) exercise validation, keyboard, touch, focus, live regions, target geometry, axe, and 320 px reflow at normal and doubled text sizes with local and fallback fonts. Use the [Storybook development checks](#storybook-development-checks) when changing the shared Vite setup. Emulation cannot establish physical device or screen-reader usability.

## Private website

For interface changes, repeat the [realistic shortlist and limited-supply walkthrough](audit/market/experience.md#local-review) with the ignored P13d driver where available. It checks the exact bill reference, the full 64 pages at 2321, and one slider step at 3105. It requires the dated inputs below. Keep user feedback separate from automated results.

For the priced preview run the [worker, page, and independent price checks](audit/market/prices.md#reproduction). Keep the [P13b inventory replay](audit/market/website.md#replay) at its own decision instant. The [ledger verifier](audit/market/verify.mjs) requires the independently committed prices, IDs, and complete worker output. Check that a false annual amount, a wrong lead, and a zero replacing a hold fail. Repeat the [short and late timer offers](test/site/limited.spec.ts) on the built site. Compare all four default website queries on every confirmed supply with the independent revision sets and annual keys. Inspect zero-review, single-retailer, and shared supplies separately.

**Original selection regression.** After `mise exec -- npm run build`, run `mise exec -- node audit/national/private.mjs` on the Mac with the [reviewed private inputs](audit/national/private.md#reproduction). The [replay](audit/national/private.mjs) compares the exact built worker with Node at the selection's generation time. It checks every mapped supply, four first visits, offline charging and sale refusals, unpriced offers, and replacement of a saved version. Compare its coverage table with the [independent handover](audit/national/private.md#private-acceptance). A replay cannot renew a review or approve a price.

For the 31 December selection, run `mise exec -- node .enket/beta/confirm.mjs` to check the second listing pass and fact sheets. Run the separate pricing script and compare `.enket/beta/candidate.json` with `.enket/beta/selection.json` using `cmp`. Run `WIDTH=1434 mise exec -- node .enket/beta/site.mjs` and repeat with `WIDTH=390` for the actual page, neighbour answers, offline stars, and stored sales slider. The extra device-clock and manual routine checks are in `.enket/beta/extra.mjs`. These local exercises require ignored evidence and are outside CI. Keep the [fictional site checks](#built-website) independent.
