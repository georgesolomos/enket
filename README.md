# Enket

**Which electricity plan makes my battery more useful?** Enket helps Australian households compare when to buy, charge, or sell electricity. A free afternoon refill can help in winter. A higher evening credit can be worth less than it looks once storage losses and forgone daytime sales count.

[Architecture](ARCHITECTURE.md) · [Current work](PROGRESS.md) · [Roadmap](ROADMAP.md) · [Feature backlog](BACKLOG.md) · [Decisions](DECISIONS.md) · [Testing](TESTING.md) · [Agent guide](AGENTS.md)

## What works today

The [static website](site/README.md) runs the [national engine](src/national/README.md) in a browser worker. The default preview uses fictional plans. The [separate private comparison](audit/market/prices.md) covers the 31 December residential inventory. Search unpriced listings separately from the reviewed offers. Availability depends on your address, meter, and network tariff. Open a plan for its conditions and the [battery routine behind the estimate](site/README.md#evening-exports-in-2040). [Public distribution](review/release-readiness.md#distribution-holds) remains on hold.

After [setup](#setup-and-checks), enter a postcode, answer the two [ownership questions](design/eucalyptus.md#first-visit), and choose **Compare plans**. Stop the server with Ctrl+C.

- **Fresh checkout** · Run `mise exec -- npm run preview:site` and open [the fictional preview](http://127.0.0.1:4174/). Try **2113** to choose a network, **6000** to compare midday routines, or **5000** to compare annual plans.
- **With the [private evidence and commitments](site/README.md#real-plans-on-this-mac)** · Run `mise exec -- npm run preview:private` and open [the real-plan preview](http://127.0.0.1:4177/). Try **4000** on Energex with both systems and blank sizes. In **Household settings**, raise winter midday use from 3.2 to 18.8 kWh. Compare the [winter and annual picks](audit/market/household-use.md#try-the-winter-choice).

[Coverage varies across Australia](audit/market/national-scope.md). Some supplies have only seasonal prices, daily routines, or unpriced listings. Reviewed supplies start with [regional midday use](audit/market/household-use.md). Adjust consumption and solar generation to suit the home. The fictional walkthrough retains its fixed example.

Comparisons run on the device. A [bookmark](site/README.md#bookmark-a-home) includes the postcode, solar capacity, and usable battery capacity. Anyone with the link can read them. The national worker downloads catalogue data only on refresh. The host can infer the region requested. Once loaded, comparisons can run offline. See [privacy commitments](DECISIONS.md#privacy-and-transparency) and the [MIT licence](LICENSE).

## Setup and checks

Use [mise](mise.toml) from the repository root. Node 26.14.0 or newer within Node 26 runs native ESM TypeScript. Use explicit `.ts` imports and erasable syntax.

```sh
mise install
mise exec -- npm ci
mise exec -- npm run check
```

With a compatible Node and npm on your path you can omit mise. If mise selects an older Node 26, run `mise upgrade node`. The standard check needs no private archive or browser. Coverage also runs in Node. For [browser checks](TESTING.md#running-the-checks), install the matching Chromium shell after `npm ci`.

```sh
mise exec -- npx playwright install --only-shell chromium
mise exec -- npm run test:browser
mise exec -- npm run test:site
mise exec -- npx playwright test
```

From the repository root, `npx playwright test` builds Storybook once and checks the components on desktop and emulated phone. To try just the four household journeys and related entry checks on a phone, run `mise exec -- npx playwright test landing.spec.ts --project=phone`. The separate `test:browser` command compares calculations and offline worker behaviour with Node.

For a quick [performance comparison](TESTING.md#local-benchmarks), run `mise exec -- npm run bench` for the national engine or `mise exec -- npm run bench:scenarios` for the original two-day scenarios. The optional [type-aware review](TESTING.md#type-aware-lint-review) runs with `mise exec -- npm run review:types`.

### Working on the interface

Run `mise exec -- npm run dev` for the website. Run `mise exec -- npm run build` and then `mise exec -- npm run preview` to serve [the static build](site/README.md). The build replaces `dist/` and contains no catalogue. To include plans, use one of the [local previews](#what-works-today).

- Run `mise exec -- npm run storybook` for live editing. Open [First visit](http://127.0.0.1:6006/?path=/story/examples-landing-page--first-visit) and save a Svelte or CSS change to see Vite update the page. Restart the command after changing how [the examples](showcase/prepare.ts) are generated.
- Run `mise exec -- npm run preview:storybook` to rebuild and serve a fixed copy of the examples. Both commands use `127.0.0.1:6006`. Stop one with Ctrl+C before starting the other.
- Run `mise exec -- npm run build:storybook` to build the [offline test files](TESTING.md#playwright-component-checks) in `.enket/storybook/` without starting a server.

## First comparison

**Is a higher solar credit worth a higher daily charge?** Run this offline case against the national engine with synthetic plans.

```sh
mise exec -- node --test --test-name-pattern='Zero export' test/integration/home/australia.test.ts
```

The [test](test/helpers/australian-gaps.ts) checks a solar-only home in 5000. With direct exports, switching saves $586.09 a year. Set the export limit to zero and the extra 11¢ daily supply charge makes switching cost $40.15 more. [Trace the comparison](ARCHITECTURE.md#trace-a-comparison) from postcode to signed saving.

## Where to look next

| Question | Start here |
| --- | --- |
| Why can I see a timer without a price? | [Read the worker response](src/national/README.md#why-can-i-see-a-timer-or-daily-price-but-no-yearly-saving) |
| What happens to my shortlist if refresh fails? | [Recovery and withdrawal](src/national/README.md#what-happens-if-an-update-stalls) |
| Which evidence survives a price change? | [Review a changed credit](review/README.md#when-a-credit-changes) and [find the original study](audit/README.md) |
| What should each household see? | [Comparison design](design/eucalyptus.md) and [four journeys](test/plan-comparison.md#four-household-acceptance-cases) |
| Can the battery follow the schedule over several days? | [Dispatch](src/dispatch/README.md), [matched scenarios](src/comparison/README.md#matched-scenarios) and [local reports](src/report/README.md) |
