# Finding a test

[Run a file or named case](../TESTING.md#focused-node-tests) while editing.
[Verify the change](../TESTING.md#running-the-checks) before committing.
Find rule tests beside their implementation in [src](../src/).
For a household decision, follow the same example through the layers below.

| What do you need to check? | Where to look | npm script |
| --- | --- | --- |
| Does a reviewed allowance apply to this offer? | [Offer integrations](integration/offers/) and [offer inputs](fixtures/offers/) | `test` |
| Does a change to the export limit reverse the choice? | [Household integrations](integration/home/) and [other workflows](integration/) | `test` |
| Does the browser calculate the same answer as Node? | [Worker parity](worker/parity.mjs) | `test:browser` |
| Can the household see the change offline? | [Built website](site/) and [shared journeys](helpers/households.ts) | `test:site` |
| Does the control work in isolation? | [Storybook](showcase/) | `test:showcase` |
| How long does a comparison take? | [Benchmarks](benchmarks/) and [measurement scope](national.md#local-benchmarks) | `bench`, `bench:scenarios` |

Run scripts from the repository root with `mise exec -- npm run <script>`.
Keep reusable inputs in [fixtures](fixtures/) and shared assertions,
launchers, and build helpers in [helpers](helpers/).

## Guides

- [Four household journeys](plan-comparison.md)
- [Historical pilot, prototype, and regional comparisons](historical-comparisons.md)
- [Browser projects, accessibility, and failure traces](browser.md)
- [National prices, catalogue updates, and worker recovery](national.md)
- [Private evidence and device replays](replays.md)
- [Historical CI timings](ci.md)
