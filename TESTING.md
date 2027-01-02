# Testing Enket

[Find a test](test/README.md) · [Run the checks](#running-the-checks) · [Write a test](#choosing-the-test-boundary) · [Debug the interface](test/browser.md) · [Verify prices and updates](test/national.md) · [Replay private evidence](test/replays.md)

## Running the checks

Run from the repository root with [Node 26](README.md#setup-and-checks).
Choose one starting point. A fresh checkout includes all portable fixtures.

| Change | Verification |
| --- | --- |
| Documentation only | Check claims against code and results, resolve links and anchors, and review the diff. |
| Source or tests | `mise exec -- npm run check:coverage` |
| Other code or tooling | `mise exec -- npm run check` |

Both commands check formatting, lint, types, both Svelte workspaces,
the full Node suite, and the [Free 4 probe](audit/p8b.md#reproduce-the-experiment).
`check:coverage` runs that suite once with [coverage thresholds](#coverage-and-ci).
Use `test:coverage` alone to repeat just that step.

Add every applicable check below with `mise exec -- npm run <script>`. Install the
[browsers](README.md#working-on-the-interface) for the affected suites.

| What changed? | Also run |
| --- | --- |
| Shared engine | `test:browser` for [Node and worker parity](test/worker/parity.mjs), including invalid inputs |
| Dates or clocks | [Boundary cases in eight host zones](#time) |
| Shared components or showcase | [`test:showcase`](#playwright-component-checks) and a [visual comparison](test/browser.md#comparison-review-checks) on desktop and phone |
| Site, shared comparison UI, or release configuration | `test:site` for [release isolation and built journeys](#built-website) |
| Market pricing | [Whole-market comparison](#whole-market-comparison) |
| National results, files, or worker | [Prices, isolation, updates, and recovery](#national-comparison-and-validation) |
| Research or catalogue coverage | Portable expectations and available [private replays](#private-replays) |
| Historical pilot or regional release | [Regional checks](test/national.md#historical-regional-checks) with the [matching store](review/README.md#catalogue-checks) |
| Hypothetical credit correction | [Pilot expectations](test/integration/offers/free4.test.ts) and the scoped Free 4 probe |

### Focused Node tests

While editing, run the closest rule test or a named household case.
Pass flags before paths. Confirm the expected name and count in the
output. A pattern matching nothing can report the file as one passing test.

```sh
mise exec -- node --test src/national/sales.test.ts
mise exec -- node --test --test-name-pattern="Zero export" test/integration/home/australia.test.ts
```

For repeated edits, add `--watch` before `--test` in either command.
To start with the full suite and rerun affected files on changes, use
`mise exec -- npm run test:watch`. Stop with Ctrl+C before verification.
If watching fails with `EMFILE` in a sandbox, use one-off runs. Run
[seeded checks](#time) separately.

## Choosing the test boundary

Start with a mistake that could change a household’s decision. For the
fictional solar-only home in 5000, EXPORT saves $586.09 a year against
BASE. At zero export it costs $40.15 more. Each test answers a different
question about that reversal.

| Question | Where to test it |
| --- | --- |
| How much can the home sell? | Test [sales](src/national/sales.test.ts) and [unrounded differences](src/national/difference.test.ts) beside each module. |
| Does the catalogue apply the limit to the right offer? | Run the [independent example](test/helpers/australian-gaps.ts) through the [static catalogue](test/integration/home/australia.test.ts). |
| Can the household see the reversal offline? | Exercise the [four journeys](test/plan-comparison.md#four-household-acceptance-cases) on desktop and phone. |

- **Independent rule** — Add or update a colocated `*.test.ts` in the same
  milestone. Use the smallest public operation. Work out the answer
  independently, then vary one input. Test equality and both sides of a
  threshold. Distinguish missing, zero, invalid, and conflicting evidence.
  Check what remains available as well as what is withheld.
- **Mapping or workflow** — Use `test/integration/<feature>/`. Trace a
  reduced source through the exact revision, terms, and household result.
  Include rejection or withdrawal if a benefit could be granted in error.
  For wiring alone, name the interaction and its protecting test in the
  handover. Keep [catalogue isolation](test/integration/home/isolation.test.ts)
  separate from each retailer’s worked prices.
- **Browser interaction** — Reserve `*.spec.ts` for Playwright. Start with
  postcode and ownership alone. Keep household data and private evidence
  out of fixtures, screenshots, traces, and reports.

### Fixtures and isolation

Use `node:test` and `node:assert/strict`. Group related cases with `describe`
and name each `it` by its observable outcome. Give each scenario its own
name. Keep one-off inputs local. Share typed builders in `test/fixtures/`
and mechanics in `test/helpers/`. Return fresh nested values, make decisive
inputs explicit, and never imply consent or eligibility. See the
[national inputs](test/national.md#household-inputs) and [pilot helpers](test/national.md#pilot-fixtures).

Exercise real calculations and persistence. Stub external I/O, reject
unexpected requests, and record [retry delays](src/ingest/source.test.ts)
without sleeping or contacting retailers. Assert the failure and resulting
state. Use [temporary directories](test/helpers/temp-directory.ts) for writes
and `t.mock` for restoration. Await all work, retain Node file isolation,
and run cases sharing process state sequentially. Restore state on failure.

### Numeric assertions

Compare integer Wh, published rates, rounded amounts, statuses, and
permissions exactly. Apply thresholds before rounding. Check the status
before converting a decimal with [`decimalNumber`](test/helpers/assertions.ts).
`Number(null)` would turn a held amount into zero. For independent
floating-point calculations, `assertNear` requires an absolute difference
below `1e-10` in the stated unit. Zero is exact. Explain other tolerances.

### Time

Use fixed ISO instants with offsets. Separate decision time, scenario date,
revision, capture, and approval. Test immediately before and at cutoffs
using real tariff clocks and daylight saving transitions. Use an existing
[clock dependency](test/integration/ingest/snapshot.test.ts) or freeze only
`Date` across modules with `t.mock.timers.enable({ apis: ['Date'], now: Date.parse(at) })`.
Advance with `t.mock.timers.setTime`. Keep verification time out of household requests.

Repeat affected suites with a recorded seed. Replace the example glob as needed.

```sh
(
for zone in UTC Australia/Adelaide Australia/Sydney Australia/Melbourne \
  Australia/Brisbane Australia/Perth Australia/Darwin Australia/Hobart
do
  TZ="$zone" mise exec -- node --test --test-randomize --test-random-seed=47 \
    "test/integration/ingest/*.test.ts" || exit 1
done
)
```

## How the plan comparison check works

For [local development](test/browser.md#local-development), focus
`test:site:dev` or `test:showcase:dev` on one spec and project.
Use the standard scripts below for verification and failure traces.

The site and Storybook share [household assertions](test/helpers/households.ts).
`test:browser` compares full worker replies independently of the page.

### Playwright component checks

`test:showcase` builds Storybook once. Run `build:storybook` separately
to avoid overwriting files. See [focused runs](test/browser.md#playwright-component-checks)
and [live reload](test/browser.md#storybook-development-checks).

### Built website

`test:site` builds and checks the release, then exercises the worker
offline with fictional data. See [browser coverage](test/browser.md#site)
and [failure traces](test/browser.md#finding-a-failure). For interface
changes, repeat the [private walkthrough](#private-website) when available.

## National comparison and validation

For shared tariffs, exercise [scoped membership](src/ingest/share.test.ts)
and compare the [complete ledger](audit/market/nation.md#shared-terms)
with the ungrouped selection. Verify the exact local keys independently.

Run the [annual suite](test/national.md#annual-prices-and-local-bands) in
[eight zones](#time). Check [bundle isolation](test/national.md#bundle-isolation),
updates, and worker recovery below.

### National updates

[Rebuild independent stores](test/national.md#national-updates) and check
that a missed refresh preserves prices and rollback respects withdrawals.

### Worker recovery

Run [worker tests and `test:browser`](test/national.md#worker-recovery).
After a failed refresh or superseded visit, verify which snapshot the
next offline edit uses.

### Local benchmarks

Run `mise exec -- npm run bench` on an idle machine. [Node timings](test/national.md#local-benchmarks)
exclude rendering, messaging, and network delays.

### P11f discrepancies

The annual command includes [twenty portable cases](test/national.md#p11f-discrepancies).
Keep the [private draw](#p11f-private-draw) independent.

## Private replays

A fresh checkout lacks the captures. Record missing inputs and skipped checks.
Choose the [market diagnostic](test/replays.md#market-diagnostic) for coverage
or the [historical archives](test/replays.md#historical-inputs) for older results.

### Private website

Match the [shortlist, prices, and beta checks](test/replays.md#private-website)
to their dated inputs. Check [hourly profiles](audit/market/whole-day.md#check-a-new-selection)
separately from fixed price expectations. A replay grants no approval.

### P11f private draw

Verify [selection commitments](test/replays.md#p11f-private-draw) before
opening details. Preserve reserved captures for independent validation.

### Physical phone replay

Use the [staged join on a trusted handset](test/replays.md#physical-phone-replay).
Keep private files off remote device farms and public servers.

## Coverage and CI

Use `mise exec -- npm run format` to apply formatting. Lint and both Svelte
workspaces fail on warnings. See [TypeScript and editor diagnostics](test/browser.md#typescript-and-svelte).

[Package scripts](package.json) discover `*.test.ts` under `src/` and `test/`
and reject exclusive tests. Coverage includes unloaded TypeScript under
`src/` and excludes tests and specs. Lines and branches must each reach
90% overall. Functions are informational. Review gaps by household risk.

### GitHub Actions

All [CI jobs](.github/workflows/check.yml) must pass. `checks` runs static
checks and the probe, `coverage` runs Node tests, and `worker` checks
Chromium parity. Keep [site projects](test/site/playwright.config.ts)
and [showcase shards](test/browser.md#playwright-component-checks) in
sync with the full Playwright list. See [historical timings](test/ci.md).

### Chromium sandbox

Local and self-hosted runs keep sandboxing enabled. Only disposable GitHub
runners use [Playwright’s defaults](test/browser.md#chromium-sandbox).
Keep hosted browser jobs limited to intercepted, offline fixtures.

### Type-aware lint review

`mise exec -- npm run review:types` flags [unhandled promises](DECISIONS.md#static-checks)
in production TypeScript under `src/`. Check how callers handle rejection.

**Why this stays advisory.** In the trial based on `87852c3`, Oxlint 1.99.0 with `oxlint-tsgolint` 7.1.2000 caught a deliberately unawaited catalogue refresh. The promise rule was clean on 145 non-test files in `src/`. Median wall time over five local runs was 299 ms for this rule alone and 51 ms for ordinary lint on the same files.

The wider trial flagged 1,450 Node test registrations. The companion could not load the Svelte content mapper. Across non-test `src/` files the switch rule flagged six switches with default branches, and strict boolean checks produced 207 findings. Some checks deliberately group zero and absent flows when deciding whether a [routine needs an action](src/national/recurring.ts). Keep normal lint, compiler checks, and Svelte diagnostics in CI. Revisit broader enforcement when the mapper works and the rules distinguish these cases.

### Readability review

`mise exec -- npm run review:readability` flags nested ternaries and complexity
above 20. Both reviews are advisory. Apply the [reading guidance](AGENTS.md#readability)
throughout. For refactors, compare [whole outputs](audit/sapn/baselines.md#comparison-baseline)
on identical inputs, including holds and reasons, alongside independent expectations.

## Whole-market comparison

Repeat the [private build](review/editions.md#build-the-private-automatic-comparison)
after pricing changes. Keep every network in the ledger, including
supplies with a single routine and unassigned solar examples.
Compare annual membership, partial costs, exclusions, and gaps separately.
Check the [representative dates](src/national/dispatch.test.ts) against
all 365 dates before relying on a faster run. Check a missing yield,
a short circuit period, and a zero export limit separately.

For [P13e](ROADMAP.md#p13e-complete-the-private-comparison), compare
prices and access separately. Keep the
[combined ledger](audit/market/counts.md#which-picks-need-an-eligibility-check)
and replay the [website opening request](site/comparison.ts) for each
home. Check **No** and **Yes** separately where circuits are supported.
Verify an unanswered restriction, an opt-in, its removal, and any other
conditions on the same offer. Check the annual and seasonal picks,
suggestions, and savings alongside an exact current reference.

At each milestone record the largest decoded snapshot or network object
against the [4 MiB limit](src/static.ts), including its wrapper. Repeat
cold visits on a dense supply such as 2113 Ausgrid. Keep the home and
device fixed. Report edition, browser, device, individual timings, and
variation from final supply submission to usable picks. Compare with
the previous milestone.
[Hosted trials](review/release-readiness.md#hosted-verification)
set separate device and network conditions.

### Automatic comparison replay

Repeat the [private assessment](audit/market/processing.md#repeat-a-private-comparison)
against the last reconciled store and numbered ledger. Check the source
changes, matching sets, and losses independently. Compare every ownership
case on actual switchable keys. Check a same-byte rerun for zero losses,
a changed source for held corrections, a narrower supply for lost local
keys, and a new structure for a separate alert. See the
[refresh tests](src/ingest/refresh-scopes.test.ts) and
[monitor tests](test/integration/audit/monitor.test.ts).
