# Testing Enket

Write high-value tests that protect observable behaviour, business rules, important invariants and meaningful failure cases. Prefer independently derived expectations. Avoid tautological assertions, duplicated implementation logic, redundant scenarios and tests written solely to increase coverage.

Maintain minimum aggregate line and branch coverage of 90% across production source. Review uncovered behaviour according to its risk. Coverage is a safety net, never a development objective. Removing low-value tests is encouraged when the remaining suite provides stronger, clearer protection.

## Choosing what to test

Start with the mistake the test would catch and what it would cost a household. A refactor that preserves behaviour should usually leave the test intact.

- Protect decisions that change with reserve, efficiency, pricing, eligibility or consent. Check meaningful boundaries, including zero versus missing values, time zones and tariff transitions. Reproduce bugs with a focused regression test.
- Use independent worked values or invariants. For example, 1 kWh of AC input at 95% efficiency each way delivers 902.5 Wh. Assert that result directly. Calling the production conversion helper to calculate the expected value would let the same error pass twice.
- Test a shared rule thoroughly in one place. In retailer integration tests, focus on the distinctive mapping, conditions and consequences for the household. Keep exercise data synthetic or reduced and portable. Never rely on a private archive, live request or real household data.
- Preserve privacy and browser boundaries, worker parity and the [four household journeys](test/plan-comparison.md). When consolidating tests, identify where each important behaviour is still checked.

## Placement and style

Use `node:test` and `node:assert/strict`. Apply these conventions to new and migrated suites. Existing suites at the root of `test/` remain runnable during cleanup.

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
- Call `compareHome` in the test. [`onlyVersion` and `versionFor`](test/helpers/comparison.ts) select results and fail on missing or ambiguous matches. A selector should never choose a strategy, retailer or consent setting.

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

## Numeric assertions

Use exact equality wherever the domain permits it. Apply numerical tolerances only where justified by representation or calculation precision. Missing and invalid values must never compare equal to zero.

- Compare integer Wh, published decimal rates, rounded monetary amounts, statuses and permissions exactly. Keep price thresholds in their original precision.
- Use [`assertNear`](test/helpers/assertions.ts) for decimal results checked against independently calculated floating-point values, such as weighted seasonal averages. The absolute difference must be less than `1e-10` in the stated unit. Zero is exact. Explain any different tolerance at the calculation.
- For arithmetic on a decimal result, check its status first and convert the value with `decimalNumber`. It rejects missing, blank, malformed, non-finite and underflowing values. Do not coerce a nullable amount with `Number()`.

## Running the checks

Use the [repository setup](README.md#setup-and-checks) with a current Node 26 release. The coverage command needs Node 26.14 or later for `--test-forbid-only`.

```sh
mise exec -- node --test src/rates.test.ts
mise exec -- npm run check
mise exec -- npm run test:coverage
```

- `npm test` and `npm run test:coverage` discover `*.test.ts` recursively under `src/` and `test/`. The full TypeScript project checks both trees. The source project excludes test and spec files.
- [CI](.github/workflows/check.yml) runs coverage separately. It fails if **either** aggregate metric falls below 90% or a test is marked exclusive. Function coverage is informational. There are no per-file thresholds or requirements to maintain a previous high score.
- Measure TypeScript under `src/`, including files the tests never load. Exclude `*.test.ts` and `*.spec.ts`. Shared fixtures and helpers live outside `src/`. Keep code coverage separate from the number of electricity plans Enket can compare.
