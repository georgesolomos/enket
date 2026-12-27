# Enket

[Product roadmap and release criteria](ROADMAP.md) · [Implementation checkpoint](PROGRESS.md) · [Resuming a session](AGENTS.md)

**Which electricity plans could make my battery more valuable?** Enket helps Australian households compare free charging, evening export income, winter costs and the work involved in changing how they run a battery. A household can adapt its routine to a new plan. Last year's meter readings reflect the old one.

**Your household data stays on your device.** Enket calculates comparisons in your browser. You can inspect the [open-source code](src/engine.ts), [worked examples](src/home/README.md) and [tests](test/integration/home/free4.test.ts) to see how the numbers are calculated. The [MIT licence](LICENSE) covers the codebase.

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

If mise is installed but inactive, prefix each npm or Node command with `mise exec --`, for example `mise exec -- npm ci`. With Node 26 and npm already on your PATH, you can skip `mise install`.

`npm run check` needs neither a browser nor private data. It runs these checks in order.

- `npm run format:check` checks Prettier formatting. Use `npm run format` to apply it. `npm run lint` runs Oxlint correctness rules and fails on warnings. Both cover standalone TypeScript and JavaScript in `src`, `test`, `examples`, `audit` and `design`. Keep the two classic script globals consumed by the HTML page. The embedded page code is exercised by the plan comparison check.
- `npm run typecheck` checks source and dependency declarations. `npm run typecheck:all` [extends that project](tsconfig.all.json) to tests, examples and audit TypeScript with the same strict settings. Neither emits JavaScript.
- `npm test` runs Node's portable tests, including browser bundle checks. `npm run test:probe` exercises the [four Free 4 revisions](audit/p8b.md#reproduce-the-experiment) with reduced facts.

Follow the [testing guidelines](TESTING.md) for test placement, structure and independent expectations. CI runs `npm run test:coverage` separately with Node 26.14 or later. It enforces **90% aggregate line coverage and 90% aggregate branch coverage** across TypeScript in `src/`, including unloaded files and excluding tests and specs.

The [household pilot](src/home/README.md) has independent browser-free tests for four Free 4 revisions, [two flat offers](src/home/README.md#agl-standing-offer), three Flow Power revisions, both circuits of standard ZEROHERO, [FOUR4FREE](src/home/README.md#four4free) and [Dodo Solar Sharer](src/home/README.md#dodo-solar-sharer), the [SolarMax clock alternatives](src/home/README.md#solarmax), [three Origin circuits](src/home/README.md#origin-battery-earner) and the [supplementary AGL quote](src/home/README.md#agl-battery-rewards). Keep code coverage separate from the regional offer counts.

To run the remaining [CI checks](.github/workflows/check.yml), install the matching Chromium shell once after `npm ci`.

```sh
node_modules/.bin/playwright-core install chromium --only-shell
npm run test:browser
npm run test:plan-comparison
npm run test:prototype
```

The [worker](test/browser.mjs) must match Node on synthetic inputs and the reduced household catalogues. The [plan comparison script](test/plan-comparison.mjs) exercises the current prototype. The [isolated experiment](audit/p8b.mjs) then tests the hypothetical credit correction in a fresh page. It changes the solar-only suggestion and preserves the battery-only winter reversal. Keep the prototype expectations separate from the [P9 results](src/home/README.md#shared-rules). No private replay, live collection or retailer approval is part of CI.

### How the plan comparison check works

`npm run test:plan-comparison` runs one Node script using `playwright-core` and `node:assert/strict`. It sits outside `npm test`. The [regression inventory](test/plan-comparison.md) maps the named scenarios to household decisions, expected values, P9 engine gaps and [P12 production interactions](ROADMAP.md#p12-build-the-website). Look for `Journey ·` in the script for the [four worked visits](design/README.md#p8a3d-worked-journeys).

- The [launcher](test/chromium.mjs) opens Chromium. The script loads [household.html](design/household.html) from disk once. The page contains the example catalogue and loads [pricing](design/guide.js) and [curation](design/curation.js) locally. The request handler aborts HTTP(S) requests and records them as failures.
- Helpers such as `enter()` and `choose()` drive the UI. Calls to `page.evaluate()` also exercise page functions directly, measure layout and inject temporary examples. For the Free 4 case, the script computes expected winter costs independently and compares them with the guide's output.
- All scenarios share one page. `reset()` clicks the site's Reset button. The viewport, media settings and any changes to the in-memory catalogue survive that click. The final network coverage example changes the catalogue until the browser closes.

The first failure stops the script. Find the scenario and viewport above the original stack, then check the preceding setup. Playwright waits for actionable controls, but Node assertions on values already read from the page run once. The script logs page measurements and saves a full-page screenshot to `test-results/plan-comparison.png` when the page is available. The ignored file shows the last captured failure. A passing run leaves it untouched.

On a failed comparison step, [CI](.github/workflows/check.yml) uploads only that PNG as **plan-comparison-failure** for seven days. Download it from the run summary. Keep fixtures portable and private data out of diagnostics.

### Why Oxlint

We chose [Oxlint](.oxlintrc.json) for fast local feedback, built-in TypeScript rules and a small configuration. Enket has no dependency on ESLint-specific plugins. Prettier owns formatting. Oxlint checks for likely mistakes in standalone JavaScript and TypeScript. Both strict `tsc` projects remain authoritative for type errors.

The current lint command uses Oxlint's own parser and scope analysis. It does not call the TypeScript 7 compiler API or enable [type-aware linting](https://oxc.rs/docs/guide/usage/linter/type-aware). For example, it catches a duplicate price key but can miss a call to an asynchronous catalogue refresh whose promise is silently discarded. Strict TypeScript also accepts that call.

**Future direction** · Trial type-aware Oxlint with `oxlint-tsgolint` alongside both compiler checks. Start with unhandled promises in collection and missing cases when comparison outcomes change. Evaluate boolean checks on prices and allowances, where zero and missing have different meanings. Verify coverage of tests, examples and audits as well as source, review false positives and measure the added runtime before making individual rules mandatory in CI.

### Reading a GitHub Actions run

The [Check Enket workflow](.github/workflows/check.yml) has one job, `portable`. Its steps share a fresh Ubuntu 24.04 x64 runner and a 15-minute time limit. A push checks the pushed revision. For a mergeable pull request, GitHub normally checks the prospective merge with the target branch. Pushing to a branch with an open pull request can trigger both runs.

Linux CI installs [Chromium and its system dependencies](https://playwright.dev/docs/browsers) with the locked Playwright CLI. The disposable GitHub-hosted job uses [Playwright’s default of disabled Chromium sandboxing](https://playwright.dev/docs/api/class-browsertype#browser-type-launch-option-chromium-sandbox) for the offline fixtures. The [shared launcher](test/chromium.mjs) requires both a [GitHub-hosted runner](https://docs.github.com/en/actions/reference/workflows-and-actions/variables) and the job’s explicit opt-out. Local and self-hosted runs keep sandboxing enabled. Revisit this choice before loading external content or private data in CI.

In GitHub, open **Actions → Check Enket → a run → portable** and expand the first failed step. Steps using `uses` invoke reusable actions such as checkout and Node setup. Steps using `run` execute shell commands. For a failure in `npm run check`, find the last npm script heading in the log and rerun that script locally. Later steps normally skip after a failure. The workflow reports results. Requiring a passing check to merge is a separate repository setting.

### Module boundaries

- Import [`src/engine.ts`](src/engine.ts) for the supported local Node and worker API. Use `compareHome` for the [household pilot with nineteen recurring comparisons, eight dated charging examples and a separate quote](src/home/README.md), `compareScenario` for one trace and policy, `compareScenarios` for a matched study and the [v1 file functions](src/report/README.md) for private profile and report exchange. Callers provide trusted candidates separately. Imported results and review notes cannot authorise pricing.
- [Ingestion](src/ingest/snapshot.ts), [archived inspection](src/interpret/inspect.ts), [normalisation](src/offer.ts) and [component decisions](src/components/decisions.ts) stay on the private side. A candidate can contain raw terms. Never publish that shape. The [private pilot builder](src/ingest/catalogue.ts) projects only the [household catalogue fields](src/home/catalogue.ts).
- [Window bounds](src/comparison/windows.md), [daily blocks](src/billing/blocks.md) and [block dispatch](src/dispatch/blocks.md) have separate research entry points. The [parity worker](test/worker.mjs) exercises those as well. [Bundle tests](test/integration/engine/boundary.test.ts) check the engine exports and both runtime dependency graphs. Only portable inputs cross into this worker. The [design guide](design/guide.js) remains a separate prototype.

### Performance baseline

Run `npm run bench` in a fresh process. The [benchmark](test/benchmark.ts) measures [three offers, three policies and three two-day cases](examples/scenarios.ts) together, including 18 modelled and nine unresolved results. It times the first Node call after imports, warms up five times and reports nearest-rank percentiles over 30 more calls. Memory covers the entire Node process through the comparison loop. Bundling runs afterwards.

On an Apple M1 Pro with Node 26.15.1, one run took 38.53 ms on the first call, 9.83 ms at p50 and 11.49 ms at p95. Resident memory was 103.2 MiB before the first call and peaked at 169.8 MiB. The minified engine was 510,043 bytes (112,610 gzip). The classic parity worker including research code was 523,908 bytes (117,749 gzip). These are local reference measurements. Browser memory, catalogue loading and time to a first shortlist still need separate measurements. Timing is outside the CI pass criteria.

## First comparison

To reproduce the [worked example](design/README.md#first-comparison), choose **Yes** for both solar and battery. Leave the example sizes at 10 kW and 32 kWh. Select **Any** under Usage rates for the full worked table. Choose **Add my current plan → GloBird → ZEROHERO · General use** (`GLO1127666MRE2@EME`). Try 4 kW solar to see the annual choice change between Set and forget and Balanced. Try 5 kW for a summer export crossover. **Change plan** lets you search by retailer and name or exact ID, enter rates or clear the reference.

The plan comparison is a local design exercise. The TypeScript engine separately implements the [profile](examples/home.json), [rate lookup](src/rates.ts), [opportunity analysis](src/opportunities/README.md), [dispatch](src/dispatch/README.md), [synthetic billing](src/billing/README.md) and [private report replay](src/report/README.md). The rate lookup expects validated, clock-adjusted inputs. Public catalogue, production website and scheduled deployment remain planned.

The [SA Power Networks pilot](audit/sapn/README.md) checks four archived offers. It shows when a fourth charging hour helps, why a tariff clock can shift a battery schedule by half an hour and how a flat usage subtotal can be verified while a complete bill remains unresolved.

With the private discovery archive, run `mise exec -- node audit/discovery/national.mjs | diff - audit/discovery/national-counts.md` to reproduce the [national inventory](audit/discovery/national.md). Add `--json` to the Node command for aggregate diagnostics. The [counting tests](test/integration/audit/national.test.ts) need no archive.

Run `mise exec -- node audit/sapn/coverage.mjs` with the private discovery archive to [replay all thirteen historical Adelaide window cases](audit/sapn/coverage.md). Add `--json` for the 71 regional records. The [counting tests](test/integration/audit/regional.test.ts) work without private data.

Run `mise exec -- node audit/sapn/study.mjs` with the separate private 26 December study to [replay the 90 window records among 624 in date](audit/sapn/study.md). Add `--json` for all 681 outcomes. The [portable tests](test/integration/audit/study.test.ts) include all nineteen worked revisions. The supplementary quote stays separate. [Both Dodo revisions](audit/sapn/study.md#worked-dodo-solar-sharer-revisions) support the winter general-use example within the regulated minimum. The [winter charging check](audit/sapn/study.md#winter-charging-after-heating) compares 38 noon records and two weekend versions independently. The [seasonal comparison](audit/sapn/study.md#seasonal-aest-charging) checks eight more records against fixed and adjusted Adelaide timers. The [two-day comparison](audit/sapn/study.md#consecutive-winter-days-on-agl) checks six AGL records, including [three verified Solar Sharer daily allowances](audit/sapn/study.md#regulated-solar-sharer-evidence). The [seven records without a listed volume](audit/sapn/study.md#zero-tiers-without-a-listed-volume) separate three regulated standing offers, two daily market allowances and two managed subscriptions. The [nine timed-export-only cases](audit/sapn/study.md#when-to-sell-spare-solar) compare one spare kWh now with a later battery sale. The [seven combined cases](audit/sapn/study.md#free-charging-or-keeping-solar-for-evening-exports) test whether a free refill can release one morning solar kWh without drawing on reserve. Run `mise exec -- node --test "test/integration/audit/*.test.ts" "src/home/*.test.ts" test/integration/home/dodo.test.ts test/integration/home/flow.test.ts` without the archive.

[Amber Solar Sharer](audit/sapn/study.md#amber-solar-sharer-and-winter-charging) keeps the pilot market veto visible alongside the verified fixed offer. The [coverage summary](audit/sapn/study.md#coverage-of-all-73-unmatched-records) counts each unmatched revision once per measure.

Run `node audit/sapn/report.mjs --windows` with the private discovery archive to [compare conditional windows](src/comparison/windows.md) in summer and winter. The [portable tests](test/integration/comparison/windows.test.ts) use the reduced data without the archive.

Run `node audit/sapn/report.mjs --components` with the same archive to [check supply and flat imports independently](review/components.md). The historical exercise uses test decisions and keeps the full bill withheld.

Run `node audit/sapn/report.mjs --timed` with the archive to [compare the two SolarMax clock assumptions](review/timed.md). The same five readings produce different import costs. The actual clock remains unresolved.

Run `node audit/sapn/report.mjs --exports` with the archive to [check overlapping SolarMax feed-in rates](review/exports.md). The same direct solar exports earn 35¢ or 25¢ under two test clocks. Battery export rights remain open.

Run `node examples/blocks.ts` to [compare daily allowances in time order](src/billing/blocks.md). See how identical daily imports and exports can yield a credit or a cost under the same synthetic plan.

Run `node examples/block-dispatch.ts` to [compare battery policies under the same daily allowances](src/dispatch/blocks.md). In winter, selling 6 kWh at the premium price saves about 8¢ in net energy costs and leaves 3.6 kWh less in storage.

Start with hardware and preferences. Two owners with identical systems may choose differently because one wants an unattended schedule and the other will trade control for upside. Show what each benefit requires and which conditions the user can decline. Historical meter data is optional.

Run `node examples/report.ts` to export the synthetic study as [versioned JSON](src/report/README.md), or add `--csv` for a spreadsheet summary. The example verifies replay against the original offers.

Run `node examples/scenarios.ts` to [compare fixed policies across weather cases](src/comparison/README.md#matched-scenarios). See how a change from 23¢ to 25¢ per stored kWh reverses a winter decision and how much energy each policy leaves above reserve at 8 pm.

Run `node examples/comparison.ts` to [compare three fictional offers](src/comparison/README.md) on one winter scenario. One has a 12 kWh zero-price tier with unresolved conditions. Its free hours and independent evening export estimate remain visible alongside the other two bills. Add `--json` for the full evidence and decision details.

Run `node examples/opportunities.ts` to compare three synthetic days on the same hardware. In the cloudy winter example, heating leaves only 0.9 kWh of free imports for the charger. The battery alone misses the break-even point, yet free household heating puts the plan ahead. See [the calculations and limits](src/opportunities/README.md).

Run `node examples/dispatch.ts` to compare two plans and three operating policies over sunny, winter and consecutive cloudy days. The example separates the bill from the value of energy left in the battery. See [the results and assumptions](src/dispatch/README.md).

The [P0 evidence and support matrix](audit/README.md) covers seven SA Power Networks offers. Free charging can have a volume cap, export rewards can sit outside feed-in tables, and a single rate can represent a wholesale estimate. The private collector retains source bytes alongside derived fields.

### Catalogue discovery

P1a found 11,674 residential electricity listings across 38 brands. A sample of 920 details supports deterministic extraction of timed imports, free allowances and timed feed-in rates, with separate evidence for text-only benefits. Treat plan families as review aids. Assume VPP participation for VPP offers unless explicitly optional or covered by a manual exception. Check dispatch rights separately. Defer wholesale simulation.

P1b adds incremental source snapshots and a [review queue](review/README.md). Run `npm ci`, then `node src/ingest/cli.ts refresh globird` and `node src/ingest/cli.ts verify`. Review is optional and independent of any AI provider. [P1c interpretation](src/interpret/README.md) separates published export opportunities from import pricing, preserves review evidence and compares operating effort with household preferences. P2 adds [normalisation and eligibility](audit/eligibility.md). Run `node src/ingest/cli.ts assess globird 'GLO1127666MRE2@EME' examples/home.json 2026-12-24T06:00:00Z` after caching the example revision.

[P2b](audit/coverage/README.md) found seven unmatched names among 26 advertised plan families. Keep a small supplementary review list for these and for conditions missing from matched offers. The [evidence register](audit/coverage/register.md) tracks them separately from billable plans.

## Dispatch acceptance test

The [dispatch test](test/integration/dispatch/run.test.ts) uses two fictional offers with identical supply charges and export terms. A offers free imports from 11 am to 2 pm and charges 40 c/kWh otherwise. B charges 30 c/kWh all day. Hold household demand and solar constant between offers in each scenario.

| Day | Assumptions | A | B |
| --- | --- | ---: | ---: |
| Sunny summer | Solar covers all load and fills the battery | $0 | $0 |
| Cloudy winter | 4 kWh evening shortfall, empty battery, no grid charging | $1.60 | $1.20 |
| Same winter day | A can deliver 1 kWh from free charging | $1.20 | $1.20 |
| Same winter day | A can store 4 kWh during the free window | $0 | $1.20 |

These are incremental energy costs. Assume no other grid flows, 100% efficiency, enough power and headroom, same initial and final charge and no cycling cost. B can wait until evening. With only 1 kWh of free energy delivered to the evening load, A ties B. **The break-even point is 1 kWh delivered**, regardless of the advertised window length. Repeat with losses, reserve constraints and consecutive cloudy days. Separately test an evening export premium against the cost of refilling before morning.

## Architecture and storage

The [product commitment](ROADMAP.md#privacy-and-transparency) is a static site with no account or application backend required for comparison. A separate scheduled Node job will prepare and publish public plan files. The browser will match the postcode locally and download the relevant regional catalogue. The host can see that file request. The postcode, bills, meter readings, settings and results stay on the device. Once the files load, the browser worker can recalculate offline using the same TypeScript engine we test in Node.

| Boundary | Proposed storage and contract |
| --- | --- |
| Source archive | Private object storage, exact response bytes keyed by SHA-256. Record list pages and details with URI, request parameters, response version, fetch time and status in a run manifest. Keep snapshots because expired offers can disappear. |
| Static public files | `/v1/latest.json` lists the snapshot ID, generation time, retailer coverage and catalogue URLs. Cache immutable regional files such as `/v1/catalogues/{id}.json` and revalidate the manifest. |
| Household | Versioned Profile JSON file. Keep in memory by default, opt in to local IndexedDB persistence. Store interval series separately by scenario. No address or NMI required. |
| Export | Versioned Report JSON embeds selected safe offer facts, provenance, traces, profile, assumptions, engine version and results. Treat it as private. Derive a summary CSV for spreadsheets. A profile alone should be enough to start a new comparison. |

Parse all external JSON as unknown. Use [strict runtime schemas](src/report/files.ts) at the file boundary, derive types from them and migrate older formats explicitly. Reject unknown versions. Validate timestamps, IANA zones, finite values, units, bounds, unique IDs and references, matching trace lengths and file size. Keep postcodes as strings. Missing limits need a stated assumption or an unresolved result. Schema, snapshot, adapter and engine versions vary independently.

## Implementation background

The list below records the original engineering goals through the regional pilot. See the [current roadmap](ROADMAP.md) for the sequence through public beta and [PROGRESS.md](PROGRESS.md#next-steps) for the next task.

1. **P0 · Audit real offers.** [Initial sample complete](audit/README.md). Resolve flagged questions against revision-specific terms before enabling affected calculations.
2. **P1 · Make collection repeatable.** Maintain retailer base URIs from the AER list. Page through lists, fetch details for new or changed (base URI, plan ID, lastUpdated) tuples and periodically recheck unchanged entries. Start daily with bounded concurrency, backoff and Retry-After. Validate identity, page counts and duplicates. Publish atomically after validation. On failure retain the previous retailer snapshot with visible age and error. Infer withdrawals only from a complete successful listing. Test an interrupted refresh, a new plan ID and replay from the archive without network access.
3. **P2 · Normalise and check eligibility.** Separate source facts from household-specific decisions. Filter residential electricity, dates, included/excluded postcodes, distributor, meter and network tariff. Return eligible, ineligible or needs confirmation with reasons. Require evidence for combining export schemes. Preserve contract variation terms, fees, tax basis and unsupported fields. Block affected totals for unresolved demand, tiering, controlled load, dynamic rates or material conditions. Still show verified windows and restrictions. Exit when every fixture has an explained outcome.
4. **P2b · Audit retailer coverage.** [Initial audit of 15 retailers](audit/coverage/README.md) complete. Compare public battery, solar and EV offers from 10–15 retailers against the full residential list and sampled details. Distinguish unmatched products from add-ons, trials, aliases and missing benefits. Record sources, uncertainty and what can be shown independently. Decide whether manual curation, monitoring or bespoke adapters are justified before automating retailer access.
5. **P3 · Compile schedules and verify billing independently.** [Synthetic cases complete](src/billing/README.md). The compiler supports daily supply, flat and timed imports, and a single confirmed export scheme. Preserve decimal strings, compile UTC intervals against local time or fixed AEST and round the net once. Run `node examples/billing.ts` to reproduce a hand-worked $1.80 day. Keep live offers out until evidence supports the relevant assumptions.
6. **P4 · Compare hardware opportunities.** [Synthetic cases complete](src/opportunities/README.md). No history required. Apply explicit vetoes on retailer control and operation first. Bound free charging by window duration, shared allowance, connection, inverter, efficiency and available capacity. Bound exports by reserve, discharge power, shared inverter, export limit, window and paid volume. Show assumptions for unknown headroom or load. Compare summer, winter and cloudy-day needs. Show break-even conditions and avoid adding incompatible maxima. Verify identical hardware produces different shortlists when control preferences differ.
7. **P5 · Model physical dispatch.** [Synthetic cases complete](src/dispatch/README.md). Use explicit load and PV traces for sunny, cloudy and winter multi-day scenarios. Meter import/export reflects the old controller's decisions and cannot uniquely recover gross load, PV or battery state. Use NEM12 for fixed-flow replay or calibration later. For counterfactuals request inverter data or label synthetic assumptions. Enforce energy balance, reserve, efficiency, power, shared inverter and connection limits, export permissions and no simultaneous charge/discharge or grid import/export. Compare self-consumption, scheduled grid charging and selective export under the same information budget. Require equal terminal energy or account for its value. Label perfect foresight as an upper bound. Pass the worked example and conservation tests.
8. **P5a · Address review findings.** [Completed](PROGRESS.md#completed-and-checked). Mixed VPP clauses retain mandatory participation. Malformed demand charges hold dependent pricing. Mandatory control limits owner actions to physical estimates. Solar trace checks flag incompatible systems before simulation.
9. **P6 · Compare and export locally.** [Comparison](src/comparison/README.md) and [private files](src/report/README.md) complete. Compare windows, limits, actions and unresolved conditions alongside supported bills on a shared calendar. Compare matched scenarios and policies. Highlight free use, premium exports, backup headroom, effort and downside according to owner priorities. Keep contractual stability separate from tested cost. The separate Chromium worker test checks exports and replay against Node.
10. **P7 · Test a regional sample.** The [SA Power Networks pilot](audit/sapn/README.md) investigates what can be displayed, bounded and priced independently. Use it to test the limits of the engine. Production catalogue coverage and publication are separate milestones.

## Source evidence

The [AER product reference guide](https://www.aer.gov.au/energy-product-reference-data) describes public access, per-retailer pagination, current offers and coverage (ACT, NSW, Qld, SA, Tas and Vic). Use the [CDR Energy APIs](https://consumerdatastandardsaustralia.github.io/standards/index.html#energy-apis) for wire schemas. Keep endpoint versions independent.

A live probe of the AGL list (x-v 1) and detail (x-v 3) for AGL1067312MRE5@EME returned a July–June period, LOCAL clock, a 09:59 end followed by a 10:00 start, and separate retailer and government feed-in entries. Verify inclusive minute conventions against descriptions before converting to half-open windows. This sample establishes a parsing case only. It says nothing about a particular household's entitlement.

