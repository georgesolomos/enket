# Replaying private evidence

[Required checks](../TESTING.md#running-the-checks) use portable inputs.
Run these additional checks from the repository root on the machine with
the matching captures. A live refresh cannot recreate them. Keep detailed
JSON, traces, and screenshots private. Record missing inputs and skipped
checks. Replaying a selection cannot renew a review or approve a price.

| What are you checking? | Start here |
| --- | --- |
| A real shortlist, prices, or a limited supply | [Private website](#private-website) |
| How many supplies have enough evidence? | [Market diagnostic](#market-diagnostic) |
| An older regional result or the reserved national draw | [Historical inputs](#historical-inputs), then [P11f](#p11f-private-draw) |
| Performance of the staged historical selection | [Browser measurements](#browser-measurements-on-the-historical-join) or [Android](#physical-phone-replay) |

## Older local drivers

Keep archived drivers with their original revision. For a current replay,
use a working copy at the same directory depth. Drivers written against
`766d8c5` may import directly from the old test root. Update the copy’s
imports and worker entry strings using these paths relative to `test/`.

| Earlier path | Current path |
| --- | --- |
| `chromium.ts`, `bundle.ts` | [helpers/chromium.ts](helpers/chromium.ts), [helpers/bundle.ts](helpers/bundle.ts) |
| `static-refresh.mjs`, `static-national.mjs` | [worker/static-refresh.mjs](worker/static-refresh.mjs), [worker/static-national.mjs](worker/static-national.mjs) |
| `worker.mjs`, `region-worker.mjs` | [worker/engine-worker.mjs](worker/engine-worker.mjs), [worker/region-worker.mjs](worker/region-worker.mjs) |
| `static-benchmark.mjs`, `static-timing-worker.mjs` | [benchmarks/static.mjs](benchmarks/static.mjs), [benchmarks/static-timing-worker.mjs](benchmarks/static-timing-worker.mjs) |

## Private website

For interface changes, repeat the [realistic shortlist and limited-supply walkthrough](../audit/market/experience.md#local-review) with the ignored P13d driver where available. It checks the exact bill reference, the full 64 pages at 2321, and one slider step at 3105. It requires the dated inputs below. Keep user feedback separate from automated results.

For the priced preview run the [worker, page, and independent price checks](../audit/market/prices.md#reproduction). Keep the [P13b inventory replay](../audit/market/website.md#replay) at its own decision instant. The [ledger verifier](../audit/market/verify.mjs) requires the independently committed prices, IDs, and complete worker output. Check that a false annual amount, a wrong lead, and a zero replacing a hold fail. Repeat the [short and late timer offers](site/limited.spec.ts) on the built site. Compare all four default website queries on every confirmed supply with the independent revision sets and annual keys. Inspect zero-review, single-retailer, and shared supplies separately.

### Original selection

After `mise exec -- npm run build`, run `mise exec -- node audit/national/private.mjs` on the Mac with the [reviewed private inputs](../audit/national/private.md#reproduction). The [replay](../audit/national/private.mjs) compares the exact built worker with Node at the selection's generation time. It checks every mapped supply, four first visits, offline charging and sale refusals, unpriced offers, and replacement of a saved version. Compare its coverage table with the [independent handover](../audit/national/private.md#private-acceptance).

### 31 December beta

For the 31 December selection, run `mise exec -- node .enket/beta/confirm.mjs` to check the second listing pass and fact sheets. Run the separate pricing script and compare `.enket/beta/candidate.json` with `.enket/beta/selection.json` using `cmp`. Run `WIDTH=1434 mise exec -- node .enket/beta/site.mjs` and repeat with `WIDTH=390` for the actual page, neighbour answers, offline stars, and stored sales slider. The extra device-clock and manual routine checks are in `.enket/beta/extra.mjs`. These local exercises require ignored evidence and are outside CI. Keep the [fictional site checks](../TESTING.md#built-website) independent.

## Market diagnostic

Repeat [automatic plan processing](../audit/market/processing.md) on the
full archive. Check new engine gaps separately from source exceptions.
Run the [annual coverage check](../audit/market/breadth.md#repeat-the-check)
on each new private edition with its matching inventory. Compare counts
by offer class, home, and network. Investigate lost revisions, changing
exclusions, and gaps even when the number of covered postcodes rises.

Use the [independent inventory and replay](../audit/market/inventory.md#private-replay), then [verify all four homes](../audit/market/results.md#reproduction). The diagnostic requires ignored captures and both original review commitments. Check annual rows, restricted access, limited answers, missing terms, and route denominators separately. Keep the [private website regression](#private-website) and fictional release isolated. Run the [dense worker experiment](../audit/market/results.md#dense-comparisons) on its own after building the site.

For the [private inventory](../audit/market/website.md#replay), check independent route digests, exact reviewed keys, and the built worker before inspecting the page. The [listing test](site/listings.spec.ts) uses an invented supply with no reviewed plans to check pagination and search offline.

## Historical inputs

- `audit/raw/` holds the [seven originals](../audit/sample.md#reproduce). With discovery captures run `mise exec -- node audit/interpret.mjs` and `mise exec -- node audit/eligibility.mjs`. See [readiness](../audit/readiness.md) and the [coverage register](../audit/coverage/README.md#method-and-replay) for their separate procedures.
- The following checks build up from [discovery](../audit/discovery/sample.md#replay-with-node-26) to the joined historical selection. Keep the two expected diffs empty.

```sh
# audit/raw/discovery/
mise exec -- node audit/discovery/regional.mjs
mise exec -- node audit/discovery/managed.mjs
mise exec -- node audit/sapn/coverage.mjs --json
mise exec -- node audit/discovery/national.mjs | diff - audit/discovery/national-counts.md
mise exec -- node audit/sapn/report.mjs | diff - audit/sapn/matrix.json

# .enket/p8a3/
mise exec -- node audit/sapn/study.mjs --json
mise exec -- node audit/sapn/study.mjs --dated

# Both archives
mise exec -- node audit/sapn/study.mjs --historical

# Both archives plus the 29 December .enket/p10-workload/ sample
mise exec -- node audit/sapn/workload.mjs

# Discovery and the private 29 December .enket/p11c/ listing, detail, and document captures
mise exec -- node audit/discovery/current.mjs
mise exec -- node audit/discovery/strategies.mjs

# Also requires .enket/p8a3/ and .enket/p10-workload/
mise exec -- node audit/sapn/study.mjs --dated --national
```

The [strategy replay](../audit/discovery/strategies.mjs) includes the current listing check. It verifies document fingerprints. PDF interpretation requires review. Inspect the [manual sources](../audit/regional/tariffs.md#wa-review) independently. The [joined replay](../audit/discovery/nationwide.mjs) checks one example per network, counts each selected revision once, and pins the Adelaide terms separately. Keep the original discovery, study, and workload checks intact.

For publication repeat `mise exec -- node audit/sapn/study.mjs --dated --national --stage` and validate the printed digest with [publish.ts](../audit/regional/publication.md#build-and-validate). Run `mise exec -- node test/worker/static-national.mjs` separately for all 16 files with intercepted requests and offline edits. Check [journey differences](../audit/regional/browser.md#adelaide-journeys) before comparing counts.

The original private P8a.3 report and expanded checks read both the [reference page](../design/household.html) and historical guide text. Replay them only with the matching historical tree at `e4d50ff`. Keep the private captures intact. The portable checks and current private national replays require no page extraction.

## P11f private draw

Run `mise exec -- node audit/national/draw.mjs` with the 29 December `.enket/p11c/` listing pages. Check the [selection commitments](../audit/national/draw.md#frozen-design) before opening any details. Preserve reserved families for P11g and P12a.

1. After staging the historical join, run `mise exec -- node audit/national/replay.mjs` with additional `.enket/p11f/` captures. Verify source agreement, [independent components](../audit/national/draw.md#independent-source-checks), five manual schedules, and the enrolment conflict. Repeat with `--browser` for billing parity.
2. After the draw and strategy replay run `mise exec -- node audit/national/validation.mjs --browser`. Preserve [.enket/p11g/targets.json](../audit/national/validation.md#reserved-answers) and the reserved captures. Only reduced data enters intercepted Chromium. Verify hours, units, residual days, and conditional sales with no annual pairs. A pass renews no dates.
3. Run `mise exec -- node audit/national/editions.mjs`. It rebuilds both selections in independent temporary stores. Check all 18 [regional measures](../audit/national/editions.md#regional-measures) against [reviewed inputs](../audit/national/reviewed.mjs). Keep mapped, postcode mentions, collected, collection frame, reviewed, actionable, both seasons, and annual separate.

## Browser measurements on the historical join

For [browser measurements](../audit/regional/browser.md#local-performance) use `mise exec -- node test/benchmarks/static.mjs` separately on an idle machine with the private join staged. The benchmark checks the worker graph and exact paths. Keep memory probes separate from edits and distinguish phone emulation from hardware. Timing is advisory.

## Physical phone replay

For regular Chrome on an authorised Android handset use the [USB replay](benchmarks/android.mjs). Stage and validate the joined edition first. Keep the phone awake with Chrome in front. Use a data cable and [authorise USB debugging](https://developer.chrome.com/docs/devtools/remote-debugging/) for this Mac. Run this from the repository root in a subshell with Android platform tools on PATH.

```sh
(
  set -eu
  port=$(adb -d forward tcp:0 localabstract:chrome_devtools_remote)
  trap 'adb -d forward --remove "tcp:$port"' EXIT
  mise exec -- node test/benchmarks/android.mjs "$port"
)
```

Use only the new local forward to the trusted device. The command opens a test tab, attaches to that tab and its workers, and closes the tab on exit. It serves the synthetic origin from memory with no-store responses. Chrome may retain the test URL in history. For offline edits the tab rejects requests and the runner checks that none were attempted. No browser restart, tab inventory, or profile-wide offline switch. Do not navigate the test tab. Repeat separately after changing screens. Remove the forward on interruption and switch off USB debugging when finished. Keep output private.

For a separate Playwright run use a trusted local test handset and a clean disposable Chromium profile with a dedicated Playwright context. Keep private files off remote device farms and public servers. After staging the join, supply the connected context without viewport overrides. The caller owns the context and its cleanup.

```js
import { checkDevice } from './test/benchmarks/static.mjs'

try {
  await checkDevice(context)
} finally {
  await context.close()
}
```

The check requires an empty context without service workers. It intercepts the static origin, runs all joined journeys, and takes fresh pages through the three [performance cases](../audit/regional/browser.md#local-performance). A connected device reuses its browser context. Record the physical model, OS, Chromium version, connection, and any unsupported heap probes. Compare results with the same staged bytes. A local desktop context can exercise the adapter without qualifying as a phone.

## Recover older local inputs

For the 2 January 2027 cleanup, look up individual recovery paths in
`.enket/archive/cleanup-20270102.json` and P8–P12 paths in
`.enket/archive/milestones-20270102.json`. The same-disk backup
`.enket-backups/20270102T003957Z/` predates the replacement selectors
and catalogue directory. Both previous selectors were kept in
`.enket/archive/`. Some historical scripts need restored inputs.
Regenerate the P11a sample with [build-regions.mjs](../audit/discovery/build-regions.mjs).
