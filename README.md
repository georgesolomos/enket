# Enket

**Which electricity plan makes my battery more useful?** Enket helps Australian households compare when to buy, charge, or sell electricity. A free afternoon refill can help in winter. A higher evening credit can be worth less than it looks once storage losses and forgone daytime sales count.

[Architecture](ARCHITECTURE.md) · [Current work](PROGRESS.md) · [Roadmap](ROADMAP.md) · [Feature backlog](BACKLOG.md) · [Decisions](DECISIONS.md) · [Testing](TESTING.md) · [Agent guide](AGENTS.md)

## What works today

The [website](site/README.md) compares plans on your device. Start with
fictional plans. The [private preview](site/README.md#real-plans-on-this-mac)
needs archived evidence. [Public distribution](review/release-readiness.md#distribution-holds)
remains on hold.

## Setup and checks

From the repository root, use [mise](mise.toml) to install Node 26 and the
locked dependencies. The [standard checks](TESTING.md#running-the-checks)
need no browser or private files.

```sh
mise install
mise exec -- npm ci
mise exec -- npm run check
```

Use Node 26.14.0 or later within Node 26. If mise selects an older version,
run `mise upgrade node`. With compatible Node and npm on your path, you can
omit `mise exec --`. Source files use native ESM TypeScript, explicit `.ts`
imports, and erasable syntax.

## First comparison

```sh
mise exec -- npm run preview:site
```

Open the [fictional preview](http://127.0.0.1:4174/). Enter **5000**, choose
**Yes** for solar and **No** for a battery, and select **Compare plans**.
Leave the size blank to use the example.

**Would a higher solar credit cover a higher daily charge?**

1. Select **Add my current plan**, choose retailer **example**, and use
   **Base**. The **Export** row shows a saving of $586.09 a year.
2. Open **System settings** and set **Grid export in kW** to zero.
   With no credit to offset the extra 11¢ a day, Export costs $40.15 more.

The [worked test](ARCHITECTURE.md#trace-a-comparison) fixes the date so
you can repeat the calculation offline. The preview uses the device
clock. Stop the server with Ctrl+C.

Try **2113** to choose a network or **6000** to compare midday routines.
[Coverage varies](audit/market/national-scope.md). You may see seasonal
prices, a daily example, or listings without a reviewed price. Check the
address, meter, and network tariff before relying on an offer.

With [private evidence](site/README.md#real-plans-on-this-mac), run
`mise exec -- npm run preview:private` and open the
[real-plan preview](http://127.0.0.1:4177/). Start with **4000** on Energex
and both systems. See the [worked winter choice](audit/market/whole-day.md#what-moved-in-the-comparison)
for the assumptions behind the result.

### What stays on the device?

The [worker](src/national/README.md) resolves the postcode locally. The host
can infer the region from the catalogue file requested on refresh. Keep
the page open to edit settings offline. Anyone with a [bookmark](site/README.md#bookmark-a-home)
can read the postcode, solar capacity, and usable battery capacity.
See [privacy commitments](DECISIONS.md#privacy-and-transparency) and the
[MIT licence](LICENSE).

### Working on the interface

For [browser checks](TESTING.md#running-the-checks), install Chromium after
`npm ci`. These commands check worker parity, the built site, and Storybook
on desktop and emulated phone.

```sh
mise exec -- npx playwright install --only-shell chromium
mise exec -- npm run test:browser
mise exec -- npm run test:site
mise exec -- npx playwright test
```

Use `mise exec -- npm run <script>` for local development.

| Script | What it serves or builds |
| --- | --- |
| `dev` | Website with live updates |
| `build`, then `preview` | Static site in `dist/`, without plans. Building replaces that directory. |
| `storybook` | [Live examples](http://127.0.0.1:6006/?path=/story/examples-landing-page--first-visit). Restart after changing [example generation](showcase/prepare.ts). |
| `preview:storybook` | Rebuilt examples on the same port. Stop the other server first. |
| `build:storybook` | [Offline examples](TESTING.md#playwright-component-checks) in `.enket/storybook/` without a server |

Use [local benchmarks](TESTING.md#local-benchmarks) to compare performance
and [type-aware lint](TESTING.md#type-aware-lint-review) to review promises.

## Where to look next

| Question | Start here |
| --- | --- |
| Why can I see a timer without a price? | [Read the worker response](src/national/README.md#why-can-i-see-a-timer-or-daily-price-but-no-yearly-saving) |
| What happens to my shortlist if refresh fails? | [Recovery and withdrawal](src/national/README.md#what-happens-if-an-update-stalls) |
| Which evidence survives a price change? | [Review a changed credit](review/README.md#when-a-credit-changes) and [find the original study](audit/README.md) |
| What should each household see? | [Comparison design](design/eucalyptus.md) and [four journeys](test/plan-comparison.md#four-household-acceptance-cases) |
| Can the battery follow the schedule over several days? | [Dispatch](src/dispatch/README.md), [matched scenarios](src/comparison/README.md#matched-scenarios), and [local reports](src/report/README.md) |
