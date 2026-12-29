# Enket

**Which electricity plan makes my battery more useful?** Enket helps Australian households compare when to buy, charge or sell electricity. A free afternoon refill can help in winter. A higher evening credit can be worth less than it looks once storage losses and forgone daytime sales count.

[Architecture](ARCHITECTURE.md) · [Current work](PROGRESS.md) · [Roadmap](ROADMAP.md) · [Decisions](DECISIONS.md) · [Testing](TESTING.md) · [Agent guide](AGENTS.md)

## What works today

The [national comparison engine](src/national/README.md) runs locally in Node and a browser worker. The [reviewed national sample](audit/national/editions.md#regional-measures) supports conditional actions but no yearly bills. The [static site](site/README.md) is ready for local testing with synthetic examples and [catalogue distribution](audit/regional/publication.md#source-and-rights-review) remains on hold.

Household answers and calculations stay on the device. The national worker requests catalogue data only on refresh. The host can infer the selected region from the file requested. Once loaded, the worker can recalculate offline. See [privacy commitments](DECISIONS.md#privacy-and-transparency) and the [MIT licence](LICENSE).

After [setup](#setup-and-checks), run `mise exec -- npm run preview` and open [the local comparison](http://127.0.0.1:4173). Enter **5000** and answer the two questions. Try [a winter timer, a managed plan or an export limit](site/README.md#try-a-decision). These files are synthetic. Stop with Ctrl+C.

For the **Svelte design review**, run `mise exec -- npm run storybook` and open [Solar and battery](http://127.0.0.1:6006/?path=/story/plan-comparison--solar-and-battery). Compare the Buy and Sell bands. Try **Set and forget**, then open **Winter** and **Disputed Timer**. The [component guide](design/eucalyptus.md#component-showcase) explains the examples and their limits.

For the **original design reference**, open [design/household.html](design/household.html) directly in a browser and choose **Try the Adelaide example**. It runs offline with the [original interactions and archived examples](design/README.md#historical-prototype). The preview command above serves the separate national site.

## Setup and checks

Use [mise](mise.toml) from the repository root. Node 26.14.0 or newer within Node 26 runs native ESM TypeScript. Use explicit `.ts` imports and erasable syntax.

```sh
mise install
mise exec -- npm ci
mise exec -- npm run check
```

With a compatible Node and npm on your path you can omit mise. If mise selects an older Node 26, run `mise upgrade node`. The standard check needs no private archive or browser. Coverage also runs in Node. For [browser checks](TESTING.md#running-the-checks), install the matching Chromium shell after `npm ci`.

```sh
mise exec -- node_modules/.bin/playwright-core install chromium --only-shell
mise exec -- npm run build
mise exec -- npm run test:site
mise exec -- npm run test:showcase
```

## First comparison

**Is a higher solar credit worth a higher daily charge?** Run this offline case against the national engine with synthetic plans.

```sh
mise exec -- node --test --test-name-pattern='Zero export' test/integration/home/australia.test.ts
```

The [test](test/helpers/australian-gaps.ts) checks a solar-only home in 5000. With direct exports, switching saves $637.82 a year. Set the export limit to zero and the extra 11¢ daily supply charge makes switching cost $40.15 more. [Trace the comparison](ARCHITECTURE.md#trace-a-comparison) from postcode to signed saving.

## Where to look next

| Question | Start here |
| --- | --- |
| Why can I see a timer without a price? | [Read the worker response](src/national/README.md#why-can-i-see-a-timer-or-daily-price-but-no-yearly-saving) |
| What happens to a saved plan if refresh fails? | [Recovery and withdrawal](src/national/README.md#what-happens-if-an-update-stalls) |
| Which evidence survives a price change? | [Review a changed credit](review/README.md#when-a-credit-changes) and [find the original study](audit/README.md) |
| What should each household see? | [Design decisions](design/README.md) and [four journeys](test/plan-comparison.md#four-household-acceptance-cases) |
| Can the battery follow the schedule over several days? | [Dispatch](src/dispatch/README.md), [matched scenarios](src/comparison/README.md#matched-scenarios) and [local reports](src/report/README.md) |
