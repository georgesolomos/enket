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
