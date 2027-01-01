# P11e · Browser checks for the historical regional worker

## Which local comparisons work?

At `37fcb08` the static browser test stopped at Ausgrid. It exercised rollback but could not establish that all [reviewed routes](tariffs.md#regional-measures) worked together. The 119 historical results still hashed to `138071ba322423a97a7f20ff41415b37e79ec58a05dcbf36dcb039d070eb4f5a`. All four [private staging targets](publication.md#build-and-validate) repeated exactly and validated. No local activation.

The [national browser replay](../../test/worker/static-national.mjs) uses the pinned objects with an in-memory first pointer. Chromium fetches the pointer, index and at most one network file through an intercepted HTTPS origin. It checks exact paths against the intended network and compares complete results with Node. Only synthetic household inputs. No files served externally. Both desktop and phone emulation exercise every route with postcode and ownership alone, plus an explicit network or town answer where required. Edits run offline. The [regular browser check](../../test/worker/parity.mjs) uses 15 network files and shows the Adelaide gap. The private join adds SA. Its 16 files give **17 supported routes** across the 13 selected feed postcodes and three manual localities. Ausgrid serves two postcodes and 2250 has two networks.

- At 2250 choose Ausgrid for the two dated timers or Endeavour for a single-rate comparison. At 2537 only Essential Energy Standard has a file. Generic and Far West stay separate. A missing file gives no price. Remote and island checks include 0886, 0880, 0872 and 7256.
- At 6725 confirm Broome town supply. Before `4ee3c92` a changed condition between prompt and refresh could silently accept the old distributor answer. A gap also lacked a review date. The [static session](../../src/home/regional.md#static-updates-in-a-worker) now requires the exact condition and dates gaps too. The lower-level regional API still expects the caller to check the condition against the same manifest.
- Battery only on each dated network can compare 3.9 kWh from 11 am with 2.6 kWh from noon in January. The strategy files show 5.415 kWh delivered for 6 kWh in. A grid veto still works at the next monthly check. All twelve strategy files withhold the example day on 1 February 2027 UTC. See [assumptions and eligibility](tariffs.md#household-choices).

## Adelaide journeys

These checks use [90 archived revisions](../discovery/nationwide.mjs). Keep the [prototype and corrected pilot expectations](../../test/plan-comparison.md#four-household-acceptance-cases) separate. Only four revisions have yearly estimates with both systems. A known circuit, uncertain credit or missing permission can change the comparison.

| First visit at 5000 | Offline decision checked in the joined browser run |
| --- | --- |
| Both | With 10 kW and 32 kWh, pin ZEROHERO and star SolarMax. On Maximise earnings the illustrative annual difference favours SolarMax by $294.38. No supplementary Battery Rewards quote. Controlled load Yes holds whole-home savings. |
| Battery only | Balanced suggests Free 4 revision 704475 at $3.45 for the winter day. Set and forget switches to 704473 at $5.13. |
| Solar only | SolarMax exports 52.34 and 9.70 kWh directly on the summer and winter examples. Without the hypothetical credit Free 4 has no yearly pick. |
| Neither | Free 4 covers 4 and 18.8 kWh of house use during free hours. No storage strategy. |

## Local performance

The [benchmark](../../test/benchmarks/static.mjs) used the verified private join on an Apple M1 Pro with Node 26.15.1 and headless Chromium 161.0.8219.4. The [timing worker](../../test/benchmarks/static-timing-worker.mjs) bundles the same static session with timing and echo operations. No UI or hosting. Desktop is 1434 × 844. Phone emulation uses 390 × 844, touch, mobile layout and scale factor 3 **on the same CPU**. This run had no throttling, mobile radio or physical handset. See the separate [hardware run](#physical-phone).

### Bytes

The minified worker measured 557,124 bytes (125,315 gzip), the synthetic first pointer 128 (128) and the actual joined snapshot 4,547 (2,087). All 16 files together measured 139,480 (27,630 after compressing each separately). The household fetches only its local file. Gzip uses Node defaults. Worker messages use structured cloning. Result bytes below measure compact UTF-8 JSON for scale.

| Network | File | Gzip | First result if timed |
| --- | ---: | ---: | ---: |
| SA Power Networks | 119,392 | 17,925 | 381,088 |
| Ausgrid | 2,936 | 1,057 | 10,591 |
| AusNet | 2,686 | 1,099 | |
| Power and Water | 1,704 | 624 | |
| Western Power | 1,638 | 662 | 6,087 |
| Energex | 1,278 | 732 | |
| Essential Energy Standard | 1,025 | 567 | |
| Evoenergy | 1,024 | 576 | |
| TasNetworks | 1,007 | 568 | |
| Endeavour | 1,006 | 561 | |
| Ergon | 987 | 553 | |
| United Energy | 975 | 554 | |
| Citipower | 966 | 549 | |
| Powercor | 965 | 549 | |
| Jemena | 961 | 547 | |
| Horizon Power | 930 | 507 | |

### Latency and memory

Cold p50 spans worker construction through receipt of the first comparison, five fresh contexts per row in one browser process. The origin intercepts uncompressed responses. Load is the worker's refresh including three local fetches and validation. First is the initial comparison alone. These are independent medians. A shared postcode needs an additional prompt and refresh. No DNS, real transfer, human choice, rendering or time to shortlist measured.

After the fifth load go offline. Alternate 5 and 10 kW solar with 32 kWh usable, five warm-ups then 30 samples, nearest ranks 15 and 29. Compute measures inside the worker. Edit includes the request and full reply. Validate times a fresh static session from three already decoded strings, including hashes, parsing and checks. Echo measures a full result out and back without comparing. Request echoes alone averaged within batches of 20 had medians of 0.02–0.03 ms. All other times below in ms. Measurements overlap.

| Profile and network | Cold | Load | First | Validate | Compute | Edit p50 / p95 | Echo |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop · Ausgrid | 47.5 | 11.1 | 8.0 | 0.3 | 1.5 | 1.7 / 2.2 | 0.1 |
| Desktop · Western Power | 40.5 | 8.8 | 4.6 | 0.2 | 0.2 | 0.2 / 0.3 | 0.1 |
| Desktop · SA | 122.2 | 39.9 | 54.2 | 5.3 | 39.1 | 42.5 / 46.6 | 2.4 |
| Phone emulation · Ausgrid | 45.1 | 10.1 | 7.7 | 0.3 | 1.4 | 1.5 / 1.8 | 0.1 |
| Phone emulation · Western Power | 41.2 | 8.9 | 4.8 | 0.3 | 0.1 | 0.2 / 0.4 | 0.1 |
| Phone emulation · SA | 129.4 | 42.4 | 57.2 | 5.7 | 37.3 | 41.2 / 44.1 | 2.5 |

Chromium DevTools used JS heap in MiB after forced collection at first result and after 35 edits. The page retains the first result. Largest worker sample during another 35 edits is a lower bound. Probes wait 5 ms between replies and may miss allocations inside a call. Two samples on Western Power give especially little information. These figures exclude native allocations and cannot establish a process peak or a leak.

| Network | Desktop worker | Desktop page | Largest sampled | Emulated worker | Emulated page | Largest sampled |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Ausgrid | 2.63 → 3.00 | 0.62 → 0.65 | 3.97 | 2.63 → 3.00 | 0.71 → 0.74 | 3.88 |
| Western Power | 2.45 → 2.72 | 0.61 → 0.64 | 2.91 | 2.45 → 2.72 | 0.70 → 0.73 | 3.39 |
| SA | 5.34 → 5.91 | 1.04 → 1.07 | 24.37 | 5.34 → 5.91 | 1.13 → 1.16 | 24.38 |

### Comparison with earlier work

- The [P9 household sample](../sapn/baselines.md#nationwide-cost) had 29 inputs, 6.87 ms warm median and 68,663 output bytes in Node. Its illustrative 90-record projection of 67 KiB in and 208 KiB out understated the verified SA file and static result at about 117 and 372 KiB. Do not multiply per-record sizes across the listing inventory. The separate 27-scenario trace and process RSS include different work.
- The [regional Node test](../discovery/regional.md#local-performance) originally measured 43.148 ms for SA and 1.301 for Ausgrid. At `37fcb08` the same script measured 46.594 and 1.670 ms, opens 6.761 and 0.244 ms, echoes 3.511 and 0.127 ms. It uses 92 portable Adelaide revisions, a different manifest and no static envelope. The private join uses 90. Browser and Node agree on which operation dominates.
- Keep one verified regional comparison resident and send edits to it. The worker script dominates compressed first-load bytes. SA calculation dominates repeated edits. Compare [handset costs](#physical-phone) before changing the result format to save copying time. Revisit cache behaviour and compression on a trusted host. No performance budget set.

## Physical phone

On 29 December 2026 a Samsung Galaxy Z Fold8 (SM-F971B, Android 17, regular Chrome 159.0.8154.112) matched Node on **all 17 routes and all four household journeys**, including the [Adelaide choices](#adelaide-journeys), gaps, town prompt, next-month edits and expiry. The [USB replay](../../test/benchmarks/android.mjs) used the same verified 16 files, worker code and synthetic inputs. Both cover (554 × 701 CSS pixels) and inner (1088 × 663) screens passed at scale 2.25. Each run kept the same display open throughout. Folding during a comparison and the future UI remain untested.

The runner opened one tab and loaded a fresh document and worker for each cold sample. Chrome intercepted the page and dedicated worker requests on the page session. A preliminary attempt to enable interception separately on the worker timed out because the worker did not support that command. Page interception alone verified every expected fetch. The runner rejected requests during offline edits and observed none. Other tabs stayed outside the test. The [procedure](../../TESTING.md#physical-phone-replay) uses no external server. The test address can appear in history.

As in the [desktop measurements](#latency-and-memory), cold includes startup, local delivery, validation, the first comparison and its reply. On the handset the uncompressed objects travel over USB through the debugger. Use these figures for a local rehearsal only. All times in ms, median of five cold loads or 30 warmed samples. Request echo was 0.03–0.05 ms on the cover screen and 0.01–0.03 ms on the inner screen. The full result sizes matched the [desktop byte counts](#bytes).

| Screen and network | Cold | Load | First | Validate | Compute | Edit p50 / p95 | Result echo |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cover · Ausgrid | 101.3 | 18.4 | 6.5 | 0.8 | 1.1 | 1.5 / 2.1 | 0.3 |
| Cover · Western Power | 94.2 | 16.3 | 3.4 | 0.6 | 0.3 | 0.4 / 0.8 | 0.2 |
| Cover · SA | 196.8 | 70.4 | 40.9 | 8.9 | 29.0 | 32.8 / 39.0 | 5.2 |
| Inner · Ausgrid | 96.3 | 11.4 | 5.4 | 0.3 | 1.1 | 1.3 / 2.5 | 0.1 |
| Inner · Western Power | 95.5 | 11.7 | 1.9 | 0.5 | 0.1 | 0.2 / 0.4 | 0.1 |
| Inner · SA | 181.4 | 59.7 | 41.0 | 5.7 | 29.7 | 33.3 / 44.4 | 4.8 |

| Screen and network | Worker MiB, first → after edits | Page MiB, first → after edits | Largest sampled worker MiB | Samples |
| --- | ---: | ---: | ---: | ---: |
| Cover · Ausgrid | 2.60 → 2.92 | 0.38 → 0.38 | 3.83 | 8 |
| Cover · Western Power | 2.42 → 2.66 | 0.38 → 0.38 | 3.45 | 3 |
| Cover · SA | 5.30 → 5.86 | 0.80 → 0.80 | 27.05 | 134 |
| Inner · Ausgrid | 2.60 → 2.92 | 0.38 → 0.38 | 3.92 | 9 |
| Inner · Western Power | 2.42 → 2.66 | 0.38 → 0.38 | 3.15 | 3 |
| Inner · SA | 5.30 → 5.86 | 0.80 → 0.80 | 26.82 | 161 |

The first successful diagnostic pass gave 199.8 ms cold and 34.1 ms per warm Adelaide edit on the cover screen. The tables use the repeat and inner screen pass with diagnostic logging off. The M1 Pro desktop repeat gave 123.4 ms cold and 44.1 ms warm for Adelaide, close to the earlier 122.2 and 42.5 ms. On this phone a household could adjust solar size and see the worker return the revised comparison in about 33 ms on either screen. The higher cold time includes USB transfer. Screen size alone cannot explain the differences. One handset and the USB transport cannot predict performance across devices. The measured heap after collection is well below the largest sample during edits. Recheck memory on lower-end hardware as coverage grows. Keep the verified catalogue in the worker. No reason here to drop validation or reduce the information returned to explain a choice.

## Monthly fallback

A Perth household can keep comparing when the operator lacks a safe replacement. [The operator rehearsal](../../src/ingest/publication.test.ts) uses the real commands with temporary keys, evidence and storage. It activates the portable national selection after Ausgrid on 29 December, then moves the clock to 29 January. Rebuilding reproduces the same digest. A narrower selection validates structurally. Fresh test signatures still cannot activate it or restore the older Ausgrid selection after the 5 January deadline. Verification returns the unchanged national pointer. The consumer reports the original 29 December observation as stale. Midday Saver still shows conditional charging. At 1 February UTC its day disappears and a saved reference remains held.

This is a failed monthly replacement rehearsal. The successful change, withdrawal, recovery and rollback within the valid period use the [same commands](publication.md#manual-release-procedure). The [collection tests](refresh.md#collection-and-manual-review) exercise temporary archives and controlled failures separately. No live January observations or signed real release exist. Keep the [checklist](../../review/README.md#catalogue-checks) manual.

### Workload and cadence

**Use a monthly manual review for the selected cohort, with an earlier check before each deadline or known change.** During active use check age, failures and changes at least weekly. The current example needs its first review **before 5 January 2027 UTC**. A month without a successful refresh leaves about three weeks with source warnings. Keep warnings and independent expiry. Bring review forward on confirmed withdrawals, material changes or regulatory rollover. This is a maintenance recommendation. No schedule enabled.

| Evidence | Effort and limits |
| --- | --- |
| [29 December listing pass](../discovery/current.mjs) | 76 endpoints, 85 accepted pages plus three rejected Red Energy pages. About 37 s between first and last logged endpoint completions. All 11,674 residential records matched the earlier inventory. The separate log has 22 detail captures. Only five dated and nine strategy feed projections joined the SA set. Two Aurora brand mismatches stayed out. |
| [SA follow-up](refresh.md#real-refresh) | 21 endpoints, 28 accepted and three rejected pages, 90 targeted details, 86 s including recovery. All 90 reusable over three days. Both passes needed a full Red Energy retry at 950. These overlapping samples cannot establish monthly national churn. |
| [Private queue](../../review/collector.md#cache-and-replay) | A separate 24 December GloBird snapshot verified 358 details. On 29 December these grouped into 346 pending review jobs but only 62 wording groups. Initial backlog, separate from the refresh samples. One wording group can still hide different charges or access. |
| [Assisted review](refresh.md#review-effort) | Two first readings took 17 and 31 s. Two variants took 9 and 6 s. No human operator timed. Provisional human budget for a quiet pass is 5 min. Four weekly checks with one new structure and three variants each week cost 84 min versus 69 min in one batch under those assumptions. Neither includes licensing, external enquiries, signing or engineering. |
| Local machine work | In one offline run the workload replay took 1.22 s, listing replay 0.61 s, joined stage including source checks 2.01 s and independent validation 0.18 s. Separate commands repeat work. No coding or operator time inferred. |

Prioritise a private report of missing pages, failed endpoints, changed revisions, lost neighbours and upcoming expiries. Surface a complete smaller-page retry for duplicates. Retain both attempts. Next group familiar variants for reading while retaining separate evidence decisions. Leave ambiguous terms, manual sources, attribution and every release or rollback with the operator. Measure operator time and change volume across a price reset before scheduling collection. The targeted archive runs do not measure the thousands of detail calls a full directory refresh can make.

## Acceptance review

**[P11e](../../ROADMAP.md#p11e-performance-and-national-acceptance) complete locally from `37fcb08`.** The physical phone run closes the remaining criterion from `1315268`. The clean-context Playwright path remains separate from the USB run on regular Chrome.

| Criterion | Evidence and limits |
| --- | --- |
| Verified local comparisons and explicit gaps | `4ee3c92` fixes the changed town and missing age cases. `6cf0072` exercises [every selected route](#which-local-comparisons-work) through the static worker. P11c denominators and all reuse holds stand. The host can infer the regional file. |
| Boundaries and four journeys | Full worker parity including the [private SA set](#adelaide-journeys), portable SA gap, mismatched network, remote supply and offline edits. The separate prototype and hypothetical correction passed. No production frontend. |
| Monthly fallback and cadence | `8bcbc74` tests the [monthly pass](#monthly-fallback) including stale rollback refusal and offline expiry. [Refresh and review workloads](#workload-and-cadence) support the provisional manual plan. Actual operator effort and price-reset churn remain unknown. |
| Size, startup, validation, memory, copying and repeated edits | `5000793` provides [desktop and emulated measurements](#local-performance) across all three file shapes and [baseline comparisons](#comparison-with-earlier-work). The [Fold8 run](#physical-phone) adds real hardware for each case. |

Node 26.15.1 at `8bcbc74` passed check, coverage (1,405 tests, 98.91% lines and 97.02% branches), readability and seed 47 with 1,047 cases per host zone in UTC, Adelaide, Brisbane, Melbourne, Sydney, Perth, Darwin and Hobart. The default fetch path runs in Chromium. Operator transitions require temporary stores and the clock, signatures, publication commands and consumer together. The browser suites check transport, routing and whole journeys. The independent town and deadline rules have [colocated tests](../../src/home/snapshot.test.ts).

The [private replays](../../TESTING.md#private-replays) passed including the two historical diffs. Repeated dated builds matched all three objects and manifest `9738a296cd8131c5bd63c5c795b3a412ac93f65d767092d39819da33c8107e49`. All 119 historic comparisons retained the starting hash. The joined target was reopened against the reviewed pin. The real pointer remained null. No deployment, unattended job, settlement expansion or next phase.

With the USB harness added to `1315268`, check, coverage (1,405 tests, 98.91% lines, 97.02% branches), readability, both Chromium suites, desktop and emulated benchmark, prototype journeys, correction and all private replays passed again. The earlier host-zone checks still apply to the unchanged production rules. The new test exercises transport, access to the two heaps and request blocking together on the handset. The first diagnostic timeout is described above. Both final runs passed with no catalogue changes. The temporary debugging forward was removed and its port checked closed.
