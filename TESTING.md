# Testing Enket

[Find a test](test/README.md) · [Four household journeys](test/plan-comparison.md) ·
[Browser failures](test/browser.md#finding-a-failure) · [Private replays](#private-replays)

## Running the checks

Use [Node 26](README.md#setup-and-checks) from the repository root.
Start with a [focused Node case](#focused-node-tests) or [one browser
spec and project](test/browser.md#local-development). Confirm the named
case ran. Stop watchers before verification.

**Choose one base check.** For a mixed change, source or test edits
take precedence. Run npm scripts with `mise exec -- npm run <script>`.

| Change | Before committing |
| --- | --- |
| Documentation only | Check claims against code and results, resolve links and anchors, and review the diff. |
| Source or tests | `mise exec -- npm run check:coverage` once |
| Other code or tooling | `mise exec -- npm run check` |

Both scripts check formatting, lint, types, both Svelte workspaces, all
Node tests, and the [Free 4 probe](audit/p8b.md#reproduce-the-experiment).
`check:coverage` runs that same suite with thresholds. Use `test:coverage`
only to repeat the coverage step.

**Add every matching row.** Run each suite once, sequentially. Install
the [browsers](README.md#working-on-the-interface) for the affected suites.

| What changed? | Additional evidence |
| --- | --- |
| Shared engine | `test:browser` compares [Node and worker replies](test/worker/parity.mjs), including invalid inputs. |
| Dates or clocks | Repeat affected tests in [eight zones](#time). |
| National results, files, or worker | [Annual prices, isolation, updates, and recovery](#national-comparison-and-validation) |
| Market pricing | [Whole-market comparison](#whole-market-comparison) including access, performance, and losses |
| UI | Check both Svelte workspaces, build the site and Storybook, and repeat the [private walkthrough](#private-website) when available. See [builds](#how-the-plan-comparison-check-works). |
| Site, shared comparison UI, or release configuration | `test:site -- --workers=2` for the release and [built journeys](#built-website) |
| Shared components or showcase | `test:showcase -- --workers=2` and [visual checks](test/browser.md#comparison-review-checks) on desktop and phone |
| Research or catalogue coverage | Portable expectations and available [private replays](#private-replays) |
| Pilot or regional release | [Regional checks](test/national.md#historical-regional-checks) with the [matching store](review/README.md#catalogue-checks) |
| Hypothetical credit correction | Confirm [pilot expectations](test/integration/offers/free4.test.ts) and the scoped probe in the base check. |

For example, a change to the shared shortlist needs both browser suites.
If it changes annual pricing too, follow the engine, national, and market
rows. A correct browser display alone cannot verify the bill.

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

A solar-only home in 5000 saves $586.09 with Export. At zero export
it costs $40.15 more. Test the smallest operation that could explain
the reversal.

| Question | Test boundary |
| --- | --- |
| How much can the home sell? | Colocate `*.test.ts` with [sales](src/national/sales.test.ts) and [unrounded differences](src/national/difference.test.ts). Test equality and both sides of each threshold. |
| Did the right offer receive the limit? | Trace [independent inputs](test/helpers/australian-gaps.ts) through the [catalogue](test/integration/home/australia.test.ts) in `test/integration/<feature>/`. Check rejection or withdrawal where a benefit could be granted in error. |
| Does the reversal appear offline? | Use Playwright `*.spec.ts` for the [four journeys](test/plan-comparison.md#four-household-acceptance-cases). Keep real household inputs and private evidence out of fixtures, traces, screenshots, and reports. |

Derive answers independently. Vary one input. Distinguish missing, zero,
invalid, and conflicting terms. Check what remains available and what
is withheld. Keep [isolation](test/integration/home/isolation.test.ts)
separate from worked prices. Explain integration-only coverage at handover.

### Fixtures and isolation

Use `node:test` and `node:assert/strict`. Group with `describe` and name
each `it` by outcome. Keep one-off inputs local. Share typed builders in
`test/fixtures/` and mechanics in `test/helpers/`. Return fresh nested
values. Make decisive inputs explicit. Never imply consent or eligibility.

Exercise real calculations and persistence in [temporary directories](test/helpers/temp-directory.ts).
Stub external I/O, reject unexpected requests, and record [retry delays](src/ingest/source.test.ts)
without sleeping. Assert both failure and resulting state. Await all work,
keep Node file isolation, serialise cases sharing state, and restore
state with `t.mock` even on failure.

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

The [four journeys](test/plan-comparison.md#four-household-acceptance-cases)
exercise the same fictional homes on two surfaces. Use the [standard
commands](test/browser.md#local-development) for final checks and traces.

### Built website

`test:site` runs `build`, verifies the release, and exercises the Vite
worker offline. `test:showcase` runs `build:storybook` through its setup
project and tests shared controls. The base check includes `check:ui`.
For UI edits run any missing build separately. Never overlap Storybook
builds. Development runs and reused builds cannot replace final checks.

## National comparison and validation

- Repeat the [annual suite](test/national.md#annual-prices-and-local-bands)
  in [eight zones](#time). It includes [twenty portable cases](test/national.md#p11f-discrepancies).
- Check [bundle isolation](test/national.md#bundle-isolation) and
  [independent stores](test/national.md#national-updates). A missed update
  preserves prices. Rollback must respect withdrawals.
- For shared tariffs, verify [membership](src/ingest/share.test.ts) and
  exact local keys independently. Compare the [full ledger](audit/market/nation.md#shared-terms)
  against the ungrouped selection.
- For performance work, run `mise exec -- npm run bench` on an idle machine.
  [Node timings](test/national.md#local-benchmarks) exclude rendering,
  messaging, and network delays.

### Worker recovery

Run [worker tests and parity](test/national.md#worker-recovery). Verify
which snapshot the next offline edit uses after failure or cancellation.

## Private replays

Fresh checkouts lack private archives. Record missing inputs and skipped
checks. A replay grants no approval.

| Question | Evidence |
| --- | --- |
| Did coverage change? | [Market diagnostic](test/replays.md#market-diagnostic) and [historical inputs](test/replays.md#historical-inputs) |
| Can I reproduce the P11f draw? | Verify [selection commitments](test/replays.md#p11f-private-draw) before opening details. Keep reserved answers independent. |
| Does recovery work on a phone? | [Trusted handset](test/replays.md#physical-phone-replay) only. Keep private files off device farms and public servers. |

### Private website

Match [shortlists, prices, and beta checks](test/replays.md#private-website)
to the dated inputs. Verify [hourly profiles](audit/market/whole-day.md#check-a-new-selection)
separately from fixed price expectations.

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

## Coverage and CI

[Scripts](package.json) discover `*.test.ts` in `src/` and `test/` and reject
exclusive tests. Coverage includes unloaded TypeScript in `src/`, excluding
tests and specs. Lines and branches each need 90% overall. Functions are
informational. Review gaps by household risk.

Use `mise exec -- npm run format` to apply formatting or `mise exec -- npm run format:check`
to check it. Both use the `prettier` script in [package.json](package.json).
Add maintained code, site HTML, and configuration there. Keep source
evidence, private files, generated output, and the design prototype outside
the list. [Editor defaults](.editorconfig) follow [Prettier](.prettierrc.json).

Lint and both Svelte workspaces fail on warnings. See
[editor diagnostics](test/browser.md#typescript-and-svelte).

[Oxlint](.oxlintrc.json) rejects explicit `any`, unused lint disables,
`@ts-ignore`, `@ts-nocheck`, and unexplained `@ts-expect-error` directives.
For a deliberate type error, explain why it should fail on the directive
line. TypeScript reports an unused `@ts-expect-error` in checked files.

### Type-checking scope

Local checks and CI run `check:static` with the same
[TypeScript and Svelte projects](test/browser.md#typescript-and-svelte).
The showcase includes [Vite configuration](vite.config.ts). The site
checks [main.js](site/main.js), but imports of [catalogue.js](site/catalogue.js)
resolve to its [declaration](site/catalogue.d.ts). A broken implementation
can pass until [P13e.7](ROADMAP.md#catalogue-wording-and-access) closes
that gap. Keep the [built label checks](test/site/catalogue-copy.spec.ts).

The [root project](tsconfig.json) explicitly checks the
[Vite release script](test/site/release.mjs). Other standalone audit,
benchmark, and test `.mjs` scripts receive ordinary lint. Checking all of
them would require a wider migration. Run the relevant scripts to test
their behaviour.

The [bundle tests](test/integration/engine/boundary.test.ts) inspect runtime
imports before tree shaking. The release script independently checks the
Vite page and worker graphs and compares the output with the shipped files.
The [private export study](src/national/incentives.ts) can supply a type
to the comparison. Its hypothetical prices must stay out of both the
catalogue builder and the household worker.

### GitHub Actions

All [jobs](.github/workflows/check.yml) must pass. CI splits static checks
and the probe, Node coverage, and Chromium parity across jobs. Compare
[site projects](test/site/playwright.config.ts) and the six [showcase shards](test/browser.md#playwright-component-checks)
with full test listings after matrix changes. See [historical timings](test/ci.md).

Keep [local sandboxing](test/browser.md#chromium-sandbox) enabled. Hosted
browser jobs use intercepted, offline fixtures only.

### Type-aware lint review

`mise exec -- npm run review:types` flags [unhandled and misused promises](DECISIONS.md#static-checks)
in production TypeScript under `src/`. Check rejection handling and ensure
a refresh has resolved before testing its result. The
[historical trial](test/ci.md#type-aware-lint-trial) explains why this
remains advisory.

### Readability review

`mise exec -- npm run review:readability` flags nested ternaries and complexity
[above 20](.oxlintrc.readability.json) in `src/` and `site/`. Both reviews
exclude tests and remain advisory.

The higher automated threshold keeps the report short. When editing a
function, follow the [readability guidance](AGENTS.md#readability) and
review complexity above 15. Check whether a reader can trace each offer
restriction to its effect on the shortlist. Keep related conditions together
when splitting them would make that harder.

For refactors, compare [whole outputs](audit/sapn/baselines.md#comparison-baseline)
on identical inputs, including holds and reasons, alongside independent expectations.
