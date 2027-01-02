# Checking national prices and catalogue changes

Start with the [required checks](../TESTING.md#running-the-checks). For
[`regional-8`](../src/national/README.md), repeat the affected Node suites in
[all eight host zones](../TESTING.md#time). Use fictional files here. [Private replays](replays.md)
check different selections.

## Annual prices and local bands

```sh
mise exec -- node --test "src/national/*.test.ts" test/integration/home/annual.test.ts test/integration/home/australia.test.ts
```

Use the independent [ledger](helpers/year-ledger.ts) to check flows
and closing charge. Each integer represents 0.00001 kWh.

- **Solar and storage.** Sum Adelaide surplus before and after 16:00
  separately. Check [all 96 monthly distributions](../src/national/sunlight.test.ts),
  late self-use, refills, reuse of storage, and export limits. Keep the
  small battery and low yield cases. The default 10 kW example has enough
  early solar to hide an afternoon charging cut-off.
- **Prices.** Keep the eight flat-yield supplements fixed. Record imports
  after self-use at 11–12, 11–15, and 16–20. For Timed, use the 10¢ midday
  refill before the 20¢ morning top-up. Check [calendar overlaps](../src/national/schedule.test.ts)
  separately from [dispatch](../src/national/dispatch.test.ts) and the
  [sampled hours and explicit periods](integration/home/annual.test.ts).
- **Choice.** Compare [matched amounts](../audit/national/annual.md#independent-annual-answers),
  orders, and ties. Investigate every changed choice and errors beyond ±$50.
  Check the [separate financial threshold](../src/national/difference.test.ts)
  before rounding. [Browser parity](worker/australia.mjs) covers replies and
  pins. Real estimates need evidence for their own terms and dates.

## Household inputs

For national comparisons, [ask](helpers/australian-journeys.ts)
supplies a fixed instant and ownership. Pass [in-memory files](fixtures/australia.ts)
through the worker’s [catalogue session](../src/national/snapshot.ts).
Keep expected answers independent of the builder.

- **Solar.** On every fictional route, check all four homes against the
  clock, assigned city, and [January and June generation](../design/solar-kwh-per-kw-day.csv).
  Missing yield differs from zero production without panels. Check
  [actual coverage](../audit/market/national-scope.md) separately.
- **Consumption.** Check [hourly demand](../src/national/demand.test.ts),
  [individual overrides](../src/national/request.test.ts), and [region and profile agreement](../src/national/regions.test.ts).
  The [built journey](site/regional-usage.spec.ts) needs the supply,
  controls, and offline price reversal and reset together. Compare the
  [regional preview](../audit/market/whole-day.md#check-a-new-selection)
  separately from fixed P13c price expectations.

## Representative household samples

Keep this matrix for future samples. Before comparison, record the dated inventory, eligible population, grouping, method, seed, exclusions, and missing evidence. Compare the mix to the inventory and explain deliberate oversampling. Count revisions once across postcode keys. Keep a stable regression set, rotate a portion on refresh, and reserve unseen families or networks. Include separate WA and NT sources. Test intersections that could change a choice.

| Dimension | Required cases |
| --- | --- |
| Location | ACT, NSW, NT, QLD, SA, TAS, VIC, and WA. Every network proposed for release. Metro, regional, and remote supply, shared postcodes, town confirmation, competing retailers, limited choice, and unsupported areas. |
| Household | [Four first visits](plan-comparison.md#four-household-acceptance-cases) per route using postcode and ownership alone. Test solar with battery, battery only, solar only, and neither. Start both systems at 10 kW solar and 32 kWh usable. Vary size, reserve, inverter, heating, evening use, solar yield, import and export limits, and willingness to automate. |
| Tariff | Flat and time-of-use prices, free or cheap windows, controlled loads, caps, excess, discounts, export tiers, rewards, and retailer control. Include unknown units, conflicts, closed offers, and structures we cannot price. |
| Time and change | Local and fixed clocks, half-hour offsets, daylight saving, midnight, weekends, winter and summer, expiry, changed versions, and withdrawal. |

Derive expected energy, costs, reversals, and holds independently. Compare Node and Chromium against those answers and demonstrate detection of an incorrect answer. Record expected and actual outcomes, gaps, and defects by region and tariff. Keep portable unbranded examples, synthetic boundaries, and private [source checks](../audit/national/draw.md#independent-source-checks) separate. Behaviour tests cannot measure population coverage.

For close results, match dates, rates, flows, starting and ending charge,
and eligibility. Test the [two $50 rules](../DECISIONS.md#what-does-50-a-year-mean)
separately. Cover exact differences of both signs, equality, ties, held
amounts, order, seasonal trade-offs, and crossovers.

## P11f discrepancies

The [annual command](#annual-prices-and-local-bands) checks all [twenty former discrepancies](helpers/australian-gaps.ts) without switches. Keep replacement last in the shared browser session. [Private validation](replays.md#p11f-private-draw) exercises a different population.

## Bundle isolation

[Bundle checks](integration/engine/boundary.test.ts) cover the worker and builder. To reproduce a clean build, copy locked package files, non-test `src/national/*.ts`, and only the shared modules allowed in [bundle.ts](helpers/bundle.ts) into an empty directory. Install with Node 26 and `npm ci`. Bundle `src/national/worker.ts` and `src/national/build.ts` with esbuild for browser ESM. Keep pilot fixtures, prototype, and archives out.

## National updates

```sh
mise exec -- node --test src/ingest/edition.test.ts src/ingest/update.test.ts src/ingest/store.test.ts src/ingest/publication.test.ts src/static.test.ts
```

[Edition tests](../src/ingest/edition.test.ts) compare independent stores and multibyte text at both 4 MiB limits. The [operator](../src/ingest/update.test.ts) runs with temporary keys. Check unchanged prices after a missed refresh, activation and rollback with older observations, and rejection of failed collections or lost withdrawals. Verify explicit permission limits separately. [Reset](worker/reset.mjs) repeats all four visits after recovery.

For operator isolation add only `src/ingest/{edition,release,store,update}.ts` to the clean build above. Supply the two JSON inputs from the [manual rehearsal](../review/editions.md#national-edition-pass). Rebuild both digests and the private diff twice without tests, examples, or approvals.

## Worker recovery

```sh
mise exec -- node --test src/national/worker.test.ts src/national/regions.test.ts \
  src/static.test.ts src/home/snapshot.test.ts test/integration/home/portability.test.ts
mise exec -- npm run test:browser
```

The [Node worker test](../src/national/worker.test.ts) exercises the actual message handler with a local fetch stub. It checks abort signals, request privacy, and exact replies. [Reset](worker/reset.mjs) sends the same [malformed messages](fixtures/worker.ts) in Chromium. It also holds the pointer request, supersedes it with a move or local edit, releases it, and checks both replies through a distinct follow-up edit. The [shared pointer tests](../src/home/snapshot.test.ts) cover order, conflicts, and broken links.

[Static visits](worker/static-refresh.mjs) run both clients independently against one response map. Compare the paths and full replies. Specify which Node operation should fail and the expected error. A missing file rejects refresh. In the classic fixture, an invalid decision time can reject comparison after installation. Check the actual snapshot offline after either failure. Use `nationalWorker` for the national ESM entry and the classic default for historical fixtures. Reset appends an empty export so a classic loader fails even when the bundle has no exports. Keep worker errors generic and close each page in a `finally` block.

To challenge parity in a disposable run, serve `{` as the pointer in both runtimes. Wrap only the Node session's `refresh` to turn its `SyntaxError` into a resolved route. Leave the expected `{ refresh: SyntaxError }` and the browser unchanged. Require a missing rejection at `Node refresh` even though Chromium replies `{ failed: true }`. Remove the wrapper and repeat the normal suite.

## Local benchmarks

Run `mise exec -- npm run bench` in a fresh process on an idle machine. The [national benchmark](benchmarks/national.ts) times an in-memory refresh and first comparison separately. It then pins Base and alternates the export limit for the [solar-only home in 5000](../ARCHITECTURE.md#trace-a-comparison). It checks both annual differences and verifies that edits read no more catalogue files. After five warm-ups, it reports p50 and p95 over 30 edits, then bundles the national worker to measure its size.

These are advisory Node timings. They exclude fixture generation, network latency, worker messaging, and rendering. Use `mise exec -- npm run bench:scenarios` for the [original two-day comparison](../src/comparison/scenarios.md#performance-baseline). Compare like workloads on the same machine.

## Historical regional checks

Use [`regional-5`](../src/home/regional.md#static-regional-sample) fixtures and temporary stores. Never supply a real decision.

1. Run `mise exec -- node audit/discovery/build-regions.mjs` twice. Compare manifest and object hashes. For [publication](../audit/regional/publication.md#build-and-validate) repeat all portable builds and validate each digest.
2. Include `test/integration/ingest/catalogue.test.ts`, `test/integration/ingest/managed.test.ts`, `"src/home/*.test.ts"`, `"test/integration/{home,offers}/*.test.ts"`, and `src/ingest/{regional-release,candidate,publication}.test.ts` in the [zone checks](../TESTING.md#time). Exercise [rehashed changes](../src/home/regions.test.ts), [midnight and successors](../src/home/rollover.test.ts), [exact areas](integration/home/national.test.ts), [authority](../src/home/strategy-region.test.ts), and [storage](../src/home/strategy-day.test.ts).
3. In `test:browser` the [regional worker](worker/region-worker.mjs) runs [eight dated](worker/regional-refresh.mjs) and [seven Adelaide](worker/adelaide-refresh.mjs) steps. Each of twelve strategy files covers four homes, an offline veto, and a missed review with the same tariff. [Static refresh](worker/static-refresh.mjs) checks paths, failures, withdrawal, and rollback. The [15-file exercise](worker/static-national.mjs) runs on desktop and emulated phone. The compatibility worker separately covers the frozen pilot and scenarios. Check [bundle boundaries](integration/engine/boundary.test.ts) for pilot dependencies, full IDs, dated reviews, and shared postcode data.
4. Compare `mise exec -- node test/integration/home/region-results.mjs` with the [whole-result baseline](../audit/regional/catalogues.md#before-migration). Add `--json` to inspect the canonical line. Run `mise exec -- node test/benchmarks/region.ts` separately for [advisory timings](../audit/regional/catalogues.md#local-measurements).

## Pilot fixtures

- [`createHome` and `createRequest`](fixtures/home.ts) start with postcode 5000, solar, and a battery. The request adds a fixed decision time. Sizes, strategy, willingness, and other optional fields stay absent unless supplied. Specify any value that drives the expected outcome, even when it matches a default. Omit it when testing the default itself.
- [`createCatalogue`](fixtures/catalogue.ts) projects reduced offers without corrections. Keep corrections explicit and the [supplementary quote](fixtures/offers/agl-rewards.ts) separate from [archived revisions](fixtures/archived.ts). Use `buildCatalogue` directly when testing projection or supplying a quote.
- Call `compareHome` in the test. [`onlyVersion` and `versionFor`](helpers/comparison.ts) select recurring comparisons and fail on missing or ambiguous matches. Use `onlyDatedVersion` for a single dated result and `seasonal` to check a recurring row selected by key. A selector should never choose a strategy, retailer, or consent setting.

The [Flow comparison](integration/offers/flow.test.ts) keeps the household choice visible. The [charging limits](../src/home/adjusted.test.ts) and [export tier](../src/home/sales.test.ts) have independent boundary tests.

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
