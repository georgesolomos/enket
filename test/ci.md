# Hosted CI benchmark · 30 December 2026

The workflow benchmarked for `78aa6fa` checks the same offline household journeys, including cases where a change to the export limit reverses the choice of plan. The final workflow changes scheduling and setup only. The [current workflow](../.github/workflows/check.yml) now reports Storybook timing inside Playwright and uses [default launch settings on hosted runners](../TESTING.md#chromium-sandbox). See [Testing](../TESTING.md#github-actions) for reproduction and required checks.

## Baseline

GitHub Actions reports whole seconds. Job times include setup and cleanup. Wall time runs from workflow creation to the last update on completion, including queueing. Step times can differ from job totals due to rounding and runner overhead.

| Step (seconds) | [bc19ed0](https://github.com/georgesolomos/enket/actions/runs/52683626878) | [c5a35f9](https://github.com/georgesolomos/enket/actions/runs/52709718921) |
| --- | ---: | ---: |
| Set up job | 0 | 1 |
| Checkout | 2 | 1 |
| Set up Node | 4 | 5 |
| npm ci | 3 | 3 |
| check | 45 | 49 |
| test:coverage | 38 | 44 |
| Chromium and Linux dependencies | 16 | 16 |
| test:browser | 18 | 21 |
| Retired site build / site tests | 1 / 24 | — |
| Storybook and Playwright | 95 | 136 |
| Post actions and completion | 0 | 1 |
| **portable job** | **249** | **278** |
| **Wall time** | **251** | **282** |

Use `c5a35f9` as the comparison point. It was the only one of the six recent successes with the current suite. The preceding success had different showcase checks and still tested the retired site. Four earlier successes ran a different prototype suite.

## Runner and dependency choices

- [Image comparison](https://github.com/georgesolomos/enket/actions/runs/52710775221) on standard four-vCPU Linux runners with about 16 GB of RAM. [ubuntu-latest](https://github.com/actions/runner-images#available-images) resolved to Ubuntu 26.04. With four workers, Playwright took 114 s there and 115 s on 24.04. Coverage took 42 and 55 s, respectively. The serial browser harness took 29 and 19 s. Single samples cannot establish a faster OS. Pin 26.04 to control major upgrades affecting libraries and text layout. The image still receives updates.
- The [install comparison](https://github.com/georgesolomos/enket/actions/runs/52711108816) found Node 24 by default on 26.04 and Node 22 on 24.04. Only 26.04 had a compatible Node 26 already in its tool cache. Keep setup-node reading the package engine range. The repository had no Actions cache entries at baseline. `package.json` had no package manager declaration to enable [automatic npm caching](https://github.com/actions/setup-node#caching-global-packages-data). Explicit npm cache hits on both images took 3 s for `npm ci`, compared with 7 s uncached on 26.04 and 4 s on 24.04. These small differences vary. Cache downloads by lockfile and keep the clean install on every runner.
- The images supplied Chrome 159 and 158, respectively. Playwright 1.66.1 selects Chromium headless shell 161. Both images needed nine additional packages, including fallback fonts. Linux setup took 10–32 s in the browser profiles and the shell install took 3–4 s. Keep `--with-deps --only-shell` and avoid a [separate browser cache](https://playwright.dev/docs/ci#caching-browsers).

## Concurrency

[Profiling on 24.04](https://github.com/georgesolomos/enket/actions/runs/52710775221) used one full run per setting. The two static jobs caught formatting in the temporary profiling code. Both passed after removing that code in the [split comparison](https://github.com/georgesolomos/enket/actions/runs/52710946080). The browser measurements succeeded independently.

| Work | Concurrency | Seconds | Peak sampled RSS (MiB) |
| --- | ---: | ---: | ---: |
| Browser groups | 1 | 18.8 | 700 |
| Browser groups | 2 | 18.1 | 746 |
| Browser groups | 3 | 16.9 | 756 |
| Playwright workers | 2 | 130.9 | 1,341 |
| Playwright workers | 3 | 168.6 | 1,904 |
| Playwright workers | 4 | 115.1 | 2,496 |
| Playwright workers | 6 | 120.0 | 3,726 |

RSS sums sampled Node and headless shell processes every half second. It can count shared pages more than once and miss brief peaks. Runner variation matters, especially for the three-worker result. Keep four workers and zero retries. Running static, national, and Australian browser groups concurrently saved under two seconds and added orchestration around stateful sessions. Keep the harness sequential.

Storybook took 2–4 s to build. A separate build job would delay every browser start and require artifact transfer. Splitting Playwright by desktop and phone took 60 and 56 s, respectively. Four [native shards](https://playwright.dev/docs/test-sharding) took 28, 46, 24, and 56 s. The counts balance better than the durations. Each shard rebuilds locally. Comparing sorted Playwright listings confirmed the four shards contain 101, 101, 100, and 100 cases, matching the complete list exactly.

## Revised workflow

Three overlapping pushes with identical trees used the same workflow and npm scripts as this change. All 21 jobs passed. The temporary branch already had an npm cache from the install trials. A cold cache, runner contention, and package mirrors can change these times.

| Seconds | [5749935](https://github.com/georgesolomos/enket/actions/runs/52711305102) | [d288528](https://github.com/georgesolomos/enket/actions/runs/52711366400) | [5798b21](https://github.com/georgesolomos/enket/actions/runs/52711433298) | Median |
| --- | ---: | ---: | ---: | ---: |
| checks | 25 | 27 | 23 | 25 |
| coverage | 46 | 44 | 53 | 46 |
| browser | 50 | 55 | 53 | 53 |
| showcase (1) | 66 | 71 | 55 | 66 |
| showcase (2) | 85 | 78 | 87 | 85 |
| showcase (3) | 68 | 54 | 57 | 57 |
| showcase (4) | 52 | 60 | 83 | 60 |
| **Wall time** | **93** | **92** | **95** | **93** |
| Total job time | 392 | 389 | 411 | 392 |

The revised median wall time was 93 s against a 282 s baseline, saving **189 s (67%)**. The trade-off was 114 s more total runner time. Shard 2 had the longest job time in each run. Its Playwright step took 54–58 s, compared with 2–4 s per Storybook build across the matrix. Revisit the split if this imbalance grows. More shards would add browser installations and more checks to maintain.

Main had no required checks or applicable branch rules at review. The [seven job names](../TESTING.md#github-actions) can be required directly. Keep push and pull request triggers, read-only contents access, checkout without persisted credentials, and a 15-minute limit per job. At the benchmark revision, only the two offline Chromium test steps received the hosted-runner sandbox opt-out.

## Ubuntu package cache · 2 January 2027

The [slow desktop run](https://github.com/georgesolomos/enket/actions/runs/53230091232/job/164840898946)
spent 41 seconds refreshing APT indexes and 312 seconds fetching
21.9 MB of Ubuntu packages, including fallback fonts. The Chromium
shell took 2.3 seconds. Keep the original browser choice and font
coverage so layout checks still exercise the same household decisions,
including returning from a comparison to the shortlist.

[Cache the Ubuntu archives](../TESTING.md#ubuntu-packages-for-playwright)
across runs. This keeps all 13 jobs independent. The worker writes the
Chromium cache without holding up the other eight Chromium jobs.
The three compressed caches totalled about 215 MB on Ubuntu image
`20261220.41.1` with Playwright 1.66.1.

All 13 jobs passed on each push with the same tests and application as
`f4edad0`.
Wall time includes queueing. Setup includes the cache steps and Playwright
installation across 11 jobs, excluding checkout, Node setup, and npm ci.
GitHub reports whole seconds. Runs overlapped, so queueing, mirrors,
and runner variation make the wall times unsuitable for predicting a
fixed saving.

| Run | Hits | Wall time | Median setup | Slowest setup | Total setup |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Baseline](https://github.com/georgesolomos/enket/actions/runs/53239722549) | — | 356 s | 20 s | 276 s | 603 s |
| [Cold](https://github.com/georgesolomos/enket/actions/runs/53239838896) | 0 | 111 s | 15 s | 32 s | 207 s |
| [Partly warm](https://github.com/georgesolomos/enket/actions/runs/53239946673) | 9 | 167 s | 21 s | 92 s | 294 s |
| [Warm probe](https://github.com/georgesolomos/enket/actions/runs/53240020812) | 11 | 147 s | 14 s | 29 s | 171 s |

In the warm probe, all 11 jobs confirmed APT reported zero bytes to
fetch for package archives. The temporary check was removed because
updated packages must remain installable. Two showcase jobs missed in
the partly warm run and installed normally. A hit still took 92 seconds
on Chromium desktop. The timings do not isolate the remaining delay.
The index refresh and browser download still need the network.
