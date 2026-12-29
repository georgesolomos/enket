# Enket

[Roadmap](ROADMAP.md) · [Current implementation](PROGRESS.md) · [Architecture](ARCHITECTURE.md) · [Decisions](DECISIONS.md) · [Testing](TESTING.md) · [Resuming a session](AGENTS.md)

**Which electricity plans could make my battery more valuable?** Enket helps Australian households compare free charging, evening export income, winter costs and the work involved in changing how they run a battery. A household can adapt its routine to a new plan. Last year's meter readings reflect the old one.

**Your household data stays on your device.** Enket calculates comparisons in your browser. You can inspect the [national engine](src/national/compare.ts), [worked examples](src/national/README.md) and [tests](test/integration/home/australia.test.ts) to see how the numbers are calculated. The [MIT licence](LICENSE) covers the codebase.

**Try the [one-page plan comparison](design/household.html)** in a local browser. It compares [eleven Adelaide plans from eight retailers](design/README.md#expanded-adelaide-selection) using suggested summer and winter days. Explore free refills and evening credits even where net costs remain unknown. Change the current plan or tap the export chart to see when the choice changes. No account, server, private archive or meter file required. The figures are illustrative.

Enter **5000** and answer the two ownership questions, or choose **Try the Adelaide example**. Other postcodes are outside the sample. The comparison starts without a current plan. Battery homes start on [Balanced](design/README.md#battery-presets). Use **Compare versions** on [OVO Free 4](design/README.md#p8a3a-free-4-worked-case) to see how a winter refill changes the choice. Choose **Any** under Usage rates to include single-rate alternatives.

[How suggestions work](design/README.md#why-these-plans-appear-by-default) · The Adelaide example starts with nine time-of-use suggestions. Seven have indicative annual costs. [Discounts](design/README.md#payment-discounts) lets you test direct debit and on-time payment. Each row explains an action and a trade-off. Try **Set and forget** without solar to narrow six matches to four free charging timers. **All matches** keeps the other plans available under the same filters. Stars and the current plan stay independent of suggestions.

## Developer guide

**Node.js 26** ([mise](mise.toml)) runs TypeScript directly as ES modules without a build step. **TypeScript 7.1.2** provides [strict type checking](tsconfig.json). Use explicit `.ts` extensions for local imports and keep TypeScript syntax erasable.

### Setup and checks

From the repository root with mise activated in your shell, run

```sh
mise install
npm ci
npm run check
```

If mise is installed but inactive, prefix each npm or Node command with `mise exec --`, for example `mise exec -- npm ci`. Use Node 26.14.0 or newer within Node 26. If mise already has an older Node 26 installed, run `mise upgrade node`. With a compatible Node and npm already on your PATH, you can skip `mise install`.

`npm run check` works without a browser or private data. See [required checks by change](TESTING.md#running-the-checks) for coverage, worker parity, prototype journeys and CI diagnostics. Install the matching Chromium shell after `npm ci` for browser checks.

```sh
node_modules/.bin/playwright-core install chromium --only-shell
```

For the [national comparison](src/national/README.md), package reviewed inputs with [buildRegionalRelease](src/national/build.ts). Use [createStaticCatalogue](src/national/snapshot.ts) in Node or the [dedicated worker](src/national/worker.ts) in a browser. [Local acceptance](audit/national/validation.md#acceptance-review) includes conditional day comparisons and held prices. There is no public catalogue. The [regional-5 replay](src/home/regions.ts), [pilot and research APIs](src/engine.ts) and Adelaide prototype remain separate historical exercises.

### Performance baseline

Run `npm run bench` in a fresh process. The [benchmark](test/benchmark.ts) measures [three offers, three policies and three two-day cases](examples/scenarios.ts) together, including 18 modelled and nine unresolved results. It times the first Node call after imports, warms up five times and reports nearest-rank percentiles over 30 more calls. Memory covers the entire Node process through the comparison loop. Bundling runs afterwards.

At P8c on an Apple M1 Pro with Node 26.15.1, one run took 38.53 ms on the first call, 9.83 ms at p50 and 11.49 ms at p95. Resident memory was 103.2 MiB before the first call and peaked at 169.8 MiB. The minified engine was 510,043 bytes (112,610 gzip). The classic parity worker including research code was 523,908 bytes (117,749 gzip). These are local reference measurements. See [browser measurements](audit/regional/browser.md#local-performance) for static loading, worker heap and offline edits on desktop, emulated phone and a [physical Android phone](audit/regional/browser.md#physical-phone). Time to a first shortlist remains a separate usability check. Timing is outside the CI pass criteria.

## First comparison

To reproduce the [worked example](design/README.md#first-comparison), choose **Yes** for both solar and battery. Leave the example sizes at 10 kW and 32 kWh. Select **Any** under Usage rates for the full worked table. Choose **Add my current plan → GloBird → ZEROHERO · General use** (`GLO1127666MRE2@EME`). Try 4 kW solar to see the annual choice change between Set and forget and Balanced. Try 5 kW for a summer export crossover. **Change plan** lets you search by retailer and name or exact ID, enter rates or clear the reference.

The plan comparison is a local design exercise. The TypeScript engine separately implements the [profile](examples/home.json), [rate lookup](src/rates.ts), [opportunity analysis](src/opportunities/README.md), [dispatch](src/dispatch/README.md), [synthetic billing](src/billing/README.md) and [private report replay](src/report/README.md). The rate lookup expects validated, clock-adjusted inputs. Public catalogue, production website and scheduled deployment remain planned.

## Worked examples

Run from the repository root with Node 26. All examples here use portable data.

| Household question | Command or guide |
| --- | --- |
| How do the shared rules handle real plan variants? | [Adelaide household pilot](src/home/README.md) and [prototype differences](test/plan-comparison.md#coverage-gaps-and-separate-checks) |
| Can a battery use the advertised free hours after heating? | `node examples/opportunities.ts` · [Hardware and break-even](src/opportunities/README.md) |
| Can I reproduce a $1.80 day from known flows? | `node examples/billing.ts` · [Independent billing](src/billing/README.md) |
| Should I keep energy for tomorrow or sell it tonight? | `node examples/dispatch.ts` · [Physical constraints](src/dispatch/README.md) |
| What can I compare when one allowance is uncertain? | `node examples/comparison.ts` · [Evidence and one scenario](src/comparison/README.md#evidence-and-one-scenario) |
| When does the value of stored energy reverse the winter choice? | `node examples/scenarios.ts` · [Matched cases](src/comparison/README.md#matched-scenarios) |
| Does the order of use change which kWh earn a premium? | `node examples/blocks.ts` · [Chronological settlement](src/billing/blocks.md) and `node examples/block-dispatch.ts` · [Policy comparison](src/dispatch/blocks.md) |
| Can I reproduce the same study privately? | `node examples/report.ts` · [v1 replay and CSV](src/report/README.md) |

Add `--json` to the comparison, scenarios or block examples for details. Use `--csv` with the report example for a summary.

### Catalogue discovery

[Audit guide](audit/README.md) · [Initial evidence](audit/sample.md) · [National sample](audit/discovery/README.md) · [Retailer gaps](audit/coverage/README.md) · [Interpretation](src/interpret/README.md) · [Eligibility](audit/eligibility.md)

The [local collector](review/README.md) can refresh selected retailers and prepare a private review queue. Refresh uses the network. Local checks and [historical replays](TESTING.md#private-replays) run independently. An archive records what was published at capture time. It cannot confirm current availability, household eligibility or rights to charge or sell.

| Private input | What to reproduce |
| --- | --- |
| `audit/raw/` | [Seven original offers](audit/sample.md#reproduce). With discovery captures, also run `node audit/interpret.mjs` and `node audit/eligibility.mjs`. |
| `audit/raw/discovery/` | [Discovery counts](audit/discovery/README.md#replay-with-node-26), [retailer register](audit/coverage/README.md#method-and-replay), [national inventory](audit/discovery/national.md), [regional pilot](audit/sapn/README.md#reproduction-and-limits) and [Adelaide coverage](audit/sapn/coverage.md). See [readiness](audit/readiness.md) for `node audit/readiness.mjs`. |
| `.enket/p8a3/` | [SA study and expanded dated replay](audit/sapn/study.md#reproduce-the-study). The [historical match](audit/sapn/coverage.md#reproduce-the-match) also needs discovery. |
| `.enket/` collector snapshot or `ENKET_HOME` | [Offline verification and review](review/README.md#cache-and-replay). Keep review files private. |

## Dispatch acceptance test

The [dispatch test](test/integration/dispatch/run.test.ts) uses two fictional offers with identical supply charges and export terms. A offers free imports from 11 am to 2 pm and charges 40 c/kWh otherwise. B charges 30 c/kWh all day. Hold household demand and solar constant between offers in each scenario.

| Day | Assumptions | A | B |
| --- | --- | ---: | ---: |
| Sunny summer | Solar covers all load and fills the battery | $0 | $0 |
| Cloudy winter | 4 kWh evening shortfall, empty battery, no grid charging | $1.60 | $1.20 |
| Same winter day | A can deliver 1 kWh from free charging | $1.20 | $1.20 |
| Same winter day | A can store 4 kWh during the free window | $0 | $1.20 |

These are incremental energy costs. Assume no other grid flows, 100% efficiency, enough power and headroom, same initial and final charge and no cycling cost. B can wait until evening. With only 1 kWh of free energy delivered to the evening load, A ties B. **The break-even point is 1 kWh delivered**, regardless of the advertised window length. Repeat with losses, reserve constraints and consecutive cloudy days. Separately test an evening export premium against the cost of refilling before morning.

## Source evidence

The [AER product reference guide](https://www.aer.gov.au/energy-product-reference-data) describes public access, per-retailer pagination, current offers and coverage (ACT, NSW, Qld, SA, Tas and Vic). Use the [CDR Energy APIs](https://consumerdatastandardsaustralia.github.io/standards/index.html#energy-apis) for wire schemas. Keep endpoint versions independent.

A live probe of the AGL list (x-v 1) and detail (x-v 3) for AGL1067312MRE5@EME returned a July–June period, LOCAL clock, a 09:59 end followed by a 10:00 start, and separate retailer and government feed-in entries. Verify inclusive minute conventions against descriptions before converting to half-open windows. This sample establishes a parsing case only. It says nothing about a particular household's entitlement.
