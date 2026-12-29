# Testing Enket

Write high-value tests that protect observable behaviour, business rules, important invariants and meaningful failure cases. Prefer independently derived expectations. Avoid tautological assertions, duplicated implementation logic, redundant scenarios and tests written solely to increase coverage.

Maintain minimum aggregate line and branch coverage of 90% across production source. Review uncovered behaviour according to its risk. Coverage is a safety net, never a development objective. Removing low-value tests is encouraged when the remaining suite provides stronger, clearer protection.

## Choosing what to test

Start with the mistake the test would catch and what it would cost a household. A refactor that preserves behaviour should usually leave the test intact.

- Protect decisions that change with reserve, efficiency, pricing, eligibility or consent. Check meaningful boundaries, including zero versus missing values, time zones and tariff transitions. Reproduce bugs with a focused regression test.
- Use independent worked values or invariants. For example, 1 kWh of AC input at 95% efficiency each way delivers 902.5 Wh. Assert that result directly. Calling the production conversion helper to calculate the expected value would let the same error pass twice.
- Test a shared rule thoroughly in one place. In retailer integration tests, focus on the distinctive mapping, conditions and consequences for the household. Keep exercise data synthetic or reduced and portable. Never rely on a private archive, live request or real household data.
- Preserve privacy and browser boundaries, worker parity and the [four household journeys](test/plan-comparison.md). When consolidating tests, identify where each important behaviour is still checked.

## Choosing the test boundary

Review every new module and changed rule. Identify the input that could change the decision and where a failure should point. Choose the smallest public operation of the module that expresses that decision. A unit test can use real value types, arithmetic and clocks. Keep private helpers private.

- **Independent rule** · Add or update a colocated test in the same milestone. Start with a small typed input. Prove a decision with a worked value, then vary the decisive input. At a threshold check equality and the nearest meaningful change on either side. Consider missing, zero, invalid and conflicting evidence separately. Assert which amounts or actions remain available as well as which ones are held.
- **Offer mapping or workflow** · Trace a reduced source through the actual boundary. Check the exact revision, distinctive terms and household consequence. Include a rejection or withdrawal when changed evidence could confer a benefit. Reuse the shared rule's tests for its remaining permutations.
- **Composition only** · Keep wiring, shared schemas, archive round trips and worker compatibility at the boundary that can actually fail. When retaining integration-only coverage, name the interaction and the test that protects it. Avoid manufacturing a second implementation of the catalogue, dispatch or settlement to isolate a call.

| Decision | Focused rule | Integration evidence |
| --- | --- | --- |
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

Prefer small, typed factory functions that produce fresh, deterministic test inputs. Use named overrides and keep decision-changing inputs explicit. Never silently grant eligibility, consent or contractual permissions through fixture defaults.

Share repetitive construction, mechanical operations and reusable assertions. Keep the behaviour under test, relevant inputs and independently derived expectations visible within each test. Prefer straightforward duplication over abstractions that obscure intent.

- Start with a literal for a simple one-off input. Extract a factory when a domain concept recurs or setup obscures the scenario. Use plain functions and named options. Avoid builder classes, generic deep merges and random defaults.
- Share immutable constants. Give every call its own mutable objects and arrays, including nested rates and weekday lists. A test that removes Sunday from one band must leave other windows and tests untouched.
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

Exercise real domain logic, validation, hashing and persistence together when their interaction matters. Keep production interfaces simple. Passing a dependency through unrelated functions solely for tests adds complexity and creates opportunities for callers to supply inconsistent values.

- Replace external I/O at its boundary. Prefer a small typed function returning synthetic bytes or a real `Response`. Inject a recording pause for retries. Never sleep or contact a retailer. Reject unexpected requests. When the [collector](src/ingest/snapshot.ts) catches failures, check the specific cause and the resulting state so a broken fake cannot satisfy the test.
- Assert interactions when they are observable requirements, such as [retry budgets](src/ingest/source.test.ts) or avoiding redundant downloads. Avoid mocking modules, spying on internal calls or building generic test environments. Use `t.mock` when its tracking or automatic restoration helps.
- Give each test fresh mutable state. Use [createTempDirectory(t)](test/helpers/temp-directory.ts) for real archive writes, locking, corruption and replay. It registers cleanup immediately. Random temporary paths are fine when they cannot affect results. Await all work and keep each case runnable alone or in any order.
- Keep related transitions such as approval and revocation together. Start independent failures from separate known-good states. Keep Node's default file isolation. Avoid changing process state. If essential, restore it even on failure and keep affected tests sequential within the file.

### Time

Pass a fixed instant into a rule when time is a business input. Keep decision time, scenario dates, source revision, capture and approval separate. Use ISO instants with an explicit offset and exercise real tariff clocks and daylight saving transitions.

- Use an existing clock dependency for an isolated operation such as [cache refresh](test/integration/ingest/snapshot.test.ts). Check meaningful cutoffs immediately before and at the boundary.
- When a workflow reads system time across modules, freeze only `Date` with `t.mock.timers.enable({ apis: ['Date'], now: Date.parse(at) })`. Move to explicit instants with `t.mock.timers.setTime`. All participants see the same current time. Keep live verification time outside household requests.
- Choose dates that isolate the rule. In the [review tests](test/integration/ingest/review.test.ts), approval lasts past the price change. Expiry has its own case. Avoid wall-clock-relative fixtures, far-future sentinel dates and test-only clock plumbing.

Run time-sensitive cases with different host time zones and use seeded order when checking independence. For example, `TZ=Australia/Adelaide mise exec -- node --test --test-randomize --test-random-seed=47 "test/integration/ingest/*.test.ts"`. Keep the seed to reproduce a failure.

## Numeric assertions

Use exact equality wherever the domain permits it. Apply numerical tolerances only where justified by representation or calculation precision. Missing and invalid values must never compare equal to zero.

- Compare integer Wh, published decimal rates, rounded monetary amounts, statuses and permissions exactly. Keep price thresholds in their original precision.
- Use [`assertNear`](test/helpers/assertions.ts) for decimal results checked against independently calculated floating-point values, such as weighted seasonal averages. The absolute difference must be less than `1e-10` in the stated unit. Zero is exact. Explain any different tolerance at the calculation.
- For arithmetic on a decimal result, check its status first and convert the value with `decimalNumber`. It rejects missing, blank, malformed, non-finite and underflowing values. Do not coerce a nullable amount with `Number()`.

## Running the checks

Follow [setup](README.md#setup-and-checks) first. From the root use `mise exec -- npm run <script>`. Combine the relevant rows. The [scripts](package.json) and [CI workflow](.github/workflows/check.yml) define what actually runs.

| Change | Verification |
| --- | --- |
| Documentation only | Check claims against implementation and available results, resolve local links and anchors, review the diff. |
| Code | `check` runs formatting, lint, both strict TypeScript projects, portable Node tests and the reduced [Free 4 probe](audit/p8b.md#reproduce-the-experiment). No browser or archive required. |
| Source or tests | Also run `test:coverage`. Review uncovered behaviour by risk. |
| Shared engine | Run `test:browser` for [Node and Chromium worker parity](test/browser.mjs), including rejection of invalid inputs. |
| Time-sensitive rules | Exercise real clock boundaries and [vary host time zones](#time). |
| Plan comparison page | Run `test:plan-comparison` and inspect the visible journey on desktop and phone. Check [additional private comparisons](#private-replays) for structural changes where available. |
| Hypothetical credit correction | Run `test:prototype` separately. Expect the solar-only suggestion to change and the battery-only winter reversal to remain. Keep [engine differences](src/home/README.md#shared-rules) explicit. |
| Research or catalogue coverage | Use portable expectations and the relevant [private replays](#private-replays) when available. Identify skipped checks and missing inputs. |

For a quick diagnosis run the relevant group with `mise exec -- node --test "src/**/*.test.ts"` or `mise exec -- node --test "test/integration/**/*.test.ts"`. The separate helper suite lives under `test/helpers/`. Run an individual suite with `mise exec -- node --test src/rates.test.ts`. For pilot changes see [household tests](src/home/README.md#compatibility).

For the [regional contract](src/home/README.md#static-regional-sample), run `mise exec -- node audit/discovery/build-regions.mjs` twice and verify the same manifest and content hashes. The [builder tests](src/ingest/regional-release.test.ts) exercise replacement and retention. The [loader tests](src/home/regions.test.ts) also tamper with files after recomputing their hashes. Include `test/integration/ingest/catalogue.test.ts`, `"src/home/*.test.ts"` and `"test/integration/home/*.test.ts"` in the seeded zone checks. The browser harness serves a synthetic secure origin from memory and goes offline before comparing. Run the [eight dated](test/regional-refresh.mjs) and [seven Adelaide](test/adelaide-refresh.mjs) steps in the same [regional worker](test/region-worker.mjs). Include the [local midnight and successor checks](src/home/rollover.test.ts) and [failed collection and credit expiry](test/integration/ingest/managed.test.ts). The same worker exercises all four first visits, a stale edit with a veto and a review expiry for each of the twelve [strategy files](src/ingest/national-sample.ts). Check [exact areas and decisions](test/integration/home/national.test.ts), [authority](src/home/strategy-region.test.ts) and [storage](src/home/strategy-day.test.ts) separately. Include Perth, Darwin and Hobart alongside UTC, Adelaide, Sydney, Melbourne and Brisbane in seeded time checks. The separate compatibility worker exercises the frozen pilot and scenarios. The [bundle checks](test/integration/engine/boundary.test.ts) inspect all outputs for dated reviews and shared postcode data. Check both regional outputs for pilot dependencies and full IDs. Compare `mise exec -- node test/region-results.mjs` with the [whole-result baseline](audit/regional/catalogues.md#before-migration). Add `--json` to inspect the canonical line locally. Run `mise exec -- node test/region-benchmark.ts` separately for [local timings](audit/regional/catalogues.md#local-measurements). Timing is advisory.

For [static publication](audit/regional/publication.md), repeat the portable builds and validation. Run the [candidate](src/ingest/candidate.test.ts), [operator](src/ingest/publication.test.ts) and [consumer](src/home/snapshot.test.ts) suites. Include them in the seeded zone checks. Test publication uses new keys and temporary stores only. Never use a real decision for tests. The [browser exercise](test/static-refresh.mjs) intercepts every request on a synthetic secure origin, checks exact request paths, takes the worker offline for edits and exercises a failed download, withdrawal and rollback. Keep this in `test:browser`. With all private archives, also repeat `mise exec -- node audit/sapn/study.mjs --dated --national --stage` and validate the printed digest privately. The [manual procedure](audit/regional/publication.md#manual-release-procedure) is separate from acceptance checks.

The [national browser replay](test/static-national.mjs) runs the 15-file portable edition inside `test:browser` on desktop and emulated phone. After staging the private join, run `mise exec -- node test/static-national.mjs` separately for all 16 files. Keep the intercepted origin, synthetic pointer and offline edits. Check [journey differences](audit/regional/browser.md#adelaide-journeys) before comparing counts across samples.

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

### Readability review

Run `mise exec -- npm run review:readability` for a list of production locations to inspect. It uses the locked Oxlint version with two extra warnings for nested ternaries and cyclomatic complexity above its default of 20. Warnings here are advisory. This separate command leaves `check` and CI unchanged. Use the [review guidance](AGENTS.md#readability) even for functions below that threshold.

For a refactor, compare the same inputs on both revisions. Check whole outputs, including reasons for withheld amounts, as well as the independent worked expectations. See the [P9 baseline](audit/sapn/baselines.md#comparison-baseline).

### Coverage and CI

- `npm test` and `npm run test:coverage` discover `*.test.ts` recursively under `src/` and `test/`.
- Editors and `npm run typecheck:all` use the [root project](tsconfig.json) so tests, examples and audits share the Node types and strict settings used by production code. `npm run typecheck` checks the [source project](tsconfig.src.json), which excludes test and spec files.
- [CI](.github/workflows/check.yml) runs coverage separately. It fails if **either** aggregate metric falls below 90% or a test is marked exclusive. Function coverage is informational. There are no per-file thresholds or requirements to maintain a previous high score.
- Measure TypeScript under `src/`, including files the tests never load. Exclude `*.test.ts` and `*.spec.ts`. Shared fixtures and helpers live outside `src/`. Keep code coverage separate from the number of electricity plans Enket can compare.

Prettier and Oxlint cover standalone JS and TS, including the two classic scripts loaded by the prototype. The embedded page code is exercised by the browser check. Use `npm run format` to apply formatting. Oxlint fails on warnings. Both strict compiler projects remain authoritative for types.

On GitHub open **Actions → Check Enket → portable** and find the first failed step or npm script. CI uses only portable data. Keep household data and private evidence out of screenshots, traces and reports.

The [Chromium launcher](test/chromium.mjs) disables sandboxing only for offline fixtures on a GitHub-hosted runner with the explicit workflow opt-out. Local and self-hosted runs keep it enabled. Revisit before loading external content or private data in CI.

### How the plan comparison check works

The [playwright-core script](test/plan-comparison.mjs) loads the local page once, aborts HTTP(S) and fails on attempted requests. Search for `Journey ·` or a scenario from the [regression inventory](test/plan-comparison.md). Some checks call page functions directly or inject examples. The Free 4 winter arithmetic uses independent expectations.

The first failure stops the script. Check the logged viewport and preceding setup. Reset leaves the viewport, media settings and catalogue mutations intact. Node assertions on values already read from the page run once.

On failure the script attempts a full-page screenshot in `test-results/plan-comparison.png`. A passing run leaves the last failure untouched. CI retains only that image as **plan-comparison-failure** for seven days.

## Private replays

Run from the repository root. Keep detailed JSON local. A fresh checkout lacks these archives. A live refresh cannot recreate them.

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

The [strategy replay](audit/discovery/strategies.mjs) includes the current listing check. It verifies document fingerprints, not PDF interpretation. Inspect the [manual sources](audit/regional/tariffs.md#wa-review) independently. The [joined replay](audit/discovery/nationwide.mjs) checks one example per network, counts each selected revision once and pins the Adelaide terms separately. Keep the original discovery, study and workload checks intact.

The original local P8a.3 scripts are also private. Before changing the prototype’s structure, run `mise exec -- node .enket/p8a3/collect.mjs --verify`, `mise exec -- node .enket/p8a3/report.mjs | diff - .enket/p8a3/report.json` and `mise exec -- node .enket/p8a3/check-expanded.mjs` where available. The report reads the page and guide directly. [Other historical replays](README.md#catalogue-discovery) have separate inputs.

### P11f private draw

Run `mise exec -- node audit/national/draw.mjs` with the 29 December listing pages. Check the [selection commitments](audit/national/draw.md#frozen-design) before opening any details. Preserve reserved families for P11g and P12a.

After the historical private replays, stage the joined edition as above and run `mise exec -- node audit/national/replay.mjs` with the additional private `.enket/p11f/` captures. It checks exact source agreement, the [worked components](audit/national/draw.md#independent-source-checks), five manual schedules and the separate enrolment conflict. Repeat `mise exec -- node test/static-national.mjs` for browser parity. No live fetch during replay.

The [portable national suite](test/integration/home/australia.test.ts) runs in `npm test`. Use `npm run test:browser` to repeat its [worked decisions](audit/national/draw.md#portable-comparisons) through the [national worker](src/national/worker.ts) with intercepted requests. Neither needs the listing pages.

### P11f discrepancies

Run `mise exec -- node --test test/integration/home/australia.test.ts` and `mise exec -- npm run test:browser`. All [twenty former discrepancies](test/helpers/australian-gaps.ts) now assert the household targets unconditionally through the [national worker](src/national/worker.ts). No environment switch. Keep replacement last in the shared browser session. Run `mise exec -- node audit/national/replay.mjs --browser` for the independent private billing components. Keep the [reserved validation procedure](audit/national/draw.md#acceptance-review) separate.

### National comparison and validation

For [regional-6](src/national/README.md), include `"src/national/*.test.ts"` with the eight seeded zone checks. The [portable workflow](test/helpers/portability.ts) runs in Node and Chromium. Exercise the same worker through addition, invalid replacement, offline editing and confirmed removal. [Bundle tests](test/integration/engine/boundary.test.ts) check both national entry points. To repeat the isolation test, copy the locked package files, non-test `src/national/*.ts` and only the shared source files allowed in [bundle.ts](test/bundle.ts) to an empty directory. Install with Node 26 and `npm ci`, then bundle both entry points with esbuild, browser platform and ESM output. No historical samples, prototype or archive are needed.

After the [private draw](#p11f-private-draw) and strategy replay, run `mise exec -- node audit/national/validation.mjs --browser`. This also requires the ignored [original targets](audit/national/validation.md#reserved-answers) in `.enket/p11g/`. Preserve the captures and answer file for repeat validation. Only the reduced projection enters local intercepted Chromium. A pass does not renew any review.

### Annual prices and local bands

With Node 26 run `mise exec -- node --test "src/national/*.test.ts" test/integration/home/annual.test.ts test/integration/home/australia.test.ts`. Include these in the seeded zone checks. The [independent ledger](test/helpers/year-ledger.ts) prices a dated sequence using explicit flows and closing charge. Check the [worked cases](audit/national/annual.md#independent-annual-answers) before comparing. Preserve the independent inputs. Compare exact amounts and all orders, including ties. Investigate differences beyond ±$50 and all changed choices. Test the separate strict [financial threshold](src/national/difference.test.ts) before rounding.

Run `test:browser` to compare the complete [annual replies](test/australia.mjs), request paths and offline pins in both runtimes. The [private validation](audit/national/validation.mjs) checks the original reserved hours and units, residual days and conditional sales with no annual pairs. Keep it separate from the synthetic prices. A new real estimate requires independent matching evidence for its own terms and period.

### National updates

With Node 26 run `mise exec -- node --test src/ingest/edition.test.ts src/ingest/update.test.ts src/ingest/store.test.ts src/ingest/publication.test.ts src/static.test.ts`. Include these suites in the eight seeded zone runs. The [edition tests](src/ingest/edition.test.ts) compare exact bytes across independent stores, including multibyte text at the 4 MiB limit for both kinds of object. The [operator rehearsal](src/ingest/update.test.ts) runs the CLI from an isolated working directory and uses temporary signing keys. Check that a rejected build leaves the pointer and review authority unchanged and that fresh approval cannot restore stale evidence or a confirmed withdrawal. Include monthly fallback. [Browser reset](test/reset.mjs) runs in `test:browser` on the intercepted origin. It compares exact staged bytes in Node and Chromium and repeats all four first visits and edits after recovery. See [worker recovery](#worker-recovery). Keep examples out of the release code.

For a clean build repeat [national isolation](#national-comparison-and-validation) with only `src/ingest/{edition,release,store,update}.ts` added. Supply the two JSON inputs from the [manual rehearsal](review/README.md#national-edition-pass) as data. Rebuild both digests and the private diff without copying tests, samples or example code. Confirm a repeat pass returns the same digests. No approval files required.

After the [private validation](#national-comparison-and-validation) run `mise exec -- node audit/national/editions.mjs`. This uses the archived [reviewed inputs](audit/national/reviewed.mjs), verifies the route candidates and rebuilds both real selections in independent temporary stores. Check all 18 rows against the [regional measures](audit/national/editions.md#regional-measures). Read each output row as mapped, postcode mentions, collected, collection frame, reviewed, actionable, both seasons and annual. Keep distinct labels even when their listing populations overlap.

### Worker recovery

Run `mise exec -- node --test src/national/worker.test.ts src/national/regions.test.ts src/static.test.ts src/home/snapshot.test.ts test/integration/home/portability.test.ts` and `mise exec -- npm run test:browser`. The [Node worker test](src/national/worker.test.ts) exercises the actual message handler with a local fetch stub. It checks abort signals, request privacy and exact replies. [Reset](test/reset.mjs) sends the same [malformed messages](test/fixtures/worker.ts) in Chromium. It also holds the pointer request, supersedes it with a move or local edit, releases it and checks both replies through a distinct follow-up edit. The [shared pointer tests](src/home/snapshot.test.ts) cover order, conflicts and broken links.

[Static visits](test/static-refresh.mjs) run both clients independently against one response map. Compare the paths and full replies. Specify which Node operation should fail and the expected error. A missing file rejects refresh. In the classic fixture, an invalid decision time can reject comparison after installation. Check the actual snapshot offline after either failure. Use `nationalWorker` for the national ESM entry and the classic default for historical fixtures. Reset appends an empty export so a classic loader fails even when the bundle has no exports. Keep worker errors generic and close each page in a `finally` block.

To challenge parity in a disposable run, serve `{` as the pointer in both runtimes. Wrap only the Node session's `refresh` to turn its `SyntaxError` into a resolved route. Leave the expected `{ refresh: SyntaxError }` and the browser unchanged. Require a missing rejection at `Node refresh` even though Chromium replies `{ failed: true }`. Remove the wrapper and repeat the normal suite.
