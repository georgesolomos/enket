# Enket implementation checkpoint · 28 December 2026

**P9 is active.** Both [managed ENGIE subscriptions](audit/p9-classification.md#managed-subscription-review) now explain why the owner cannot schedule an independent refill. Next review the remaining familiar circuit variants. [Product decisions and phase order](ROADMAP.md) · [Working practices](AGENTS.md) · [Setup](README.md#setup-and-checks)

## Next steps

**Start [step 2 of the classification sequence](audit/p9-classification.md#recommended-sequence) with general-only Alinta ALI1138360SRE2@EME.**

1. Compare the listing and detail in `.enket/p8a3` with ALI1138361SRE2@EME. Verify dates, access, smart meter, tariff, contract, qualifications and general-use bands. Only the existing version lists three separate controlled-load blocks. Keep the [discovery selection](test/fixtures/archived.ts) frozen.
2. Use the [daily lookup](src/home/daily.ts), [private projection](src/ingest/daily.ts) and [portable cases](test/integration/home/daily.test.ts). Check the household decision and independent quantities, then review general-only Powershop PSH1221614SRE1@EME and single-block Lumo LUM1116703SRE3@EME separately. Preserve the full Lumo incentive review. Record review effort separately from engineering. Investigate any change to routing, calculation or response before a batch.
3. Follow the [P9 order](ROADMAP.md#p9-delivery-order). Leave subscription arithmetic and retailer-specific settlement paused.

> Continue Enket P9. Follow AGENTS.md and PROGRESS.md#next-steps. Compare the general-only Alinta revision with its controlled-load neighbour.

## Completed and checked

The [household pilot](src/home/README.md) covers 19 recurring revisions, 12 dated examples, two unsupported subscriptions and a separate AGL Battery Rewards quote. The [prototype](design/README.md#p8a3d-worked-journeys) remains a separate design reference. Two recurring revisions lack a recognised window. Exclude the quote from all archive counts.

| Measure | What to preserve |
| --- | --- |
| [Discovery](audit/sapn/coverage.md) · frozen | 13 windows among 71 Adelaide matches. Four recurring and nine dated examples. |
| [SA study](audit/sapn/study.md) · frozen | 90 windows among 624 in date out of 681 captures. 17 recurring window examples, ten with both seasonal nets and four with annual estimates. The other 73 include the [nine exact discovery matches](audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study). |
| [Expanded SA selection](audit/sapn/study.md#additional-dated-coverage) | 31 of those 90 have explained outcomes. Count 17 recurring, 12 dated (ten indicative Saturday splits, one physical charging limit only and one sale) and two unsupported subscriptions, leaving 59 audit-only. No confirmed permissions or priced bills. |

**ENGIE** · [Version 16](src/home/README.md#compatibility) adds a strict managed subscription family. Rebuild the catalogue and worker together. The [private builder](src/ingest/subscription.ts) requires a reviewed detail digest. The [result](src/home/subscription.ts) retains owner conflicts, equipment and monthly balance checks and holds costs. No self-directed timer, daily split or estimate. Keep [FREELUNCH](src/home/README.md#freelunch-hours), [Lumo](audit/p9-classification.md#lumo-incentive-review), listing, Flow, Dodo and correction safeguards. The other three daily conflicts remain audit-only.

**Verification** · Node 26.15.1 passed `mise exec -- npm run check` (650 tests and Free 4 probe), coverage (98.68% lines, 97.22% branches) and 304 household and catalogue tests in UTC, Australia/Adelaide and America/New_York with seed 47. Node and Chromium matched 122 household comparisons and the other worker checks. Both rejected injected self-scheduling. Chromium ran outside the command sandbox after SIGTRAP with Chromium sandboxing enabled. Against `59c838c`, 72 scenarios preserved all 31 previous rows, quote, suggestions and assumptions apart from release metadata. The frozen study, discovery and historical join kept their hashes. The expanded replay, national counts and SAPN matrix passed. Rechecked ENGIE’s public pages. No UI changes, prototype runs, live collection, hosted CI or deployment.

**History** · Earlier milestone logs and original estimates remain available with `git show 85852c2:PROGRESS.md` and `git show 85852c2:ROADMAP.md`. Use the linked module examples for current calculations. The [historical classification](audit/p9-classification.md) records the starting population before the [Lumo and GloBird additions](audit/sapn/study.md#review-effort-for-daily-additions).

## Code map and invariants

| Task | Start here | Boundary |
| --- | --- | --- |
| Household comparison | [Public exports](src/engine.ts), [request and days](src/home/day.ts), [recurring results](src/home/compare.ts), [dated results](src/home/dated.ts) and [unsupported subscriptions](src/home/subscription.ts) | Use trusted catalogues. Keep unknown permissions, held amounts and vetoes distinct. Never annualise a dated example. |
| Add a reviewed revision | [Private builder](src/ingest/catalogue.ts), [catalogue validation](src/home/catalogue.ts), [selection](test/fixtures/archived.ts), [daily tests](test/integration/home/daily.test.ts) | `datedInputs` freezes discovery. Extend `studyDatedInputs` separately. Keep `studySubscriptionInputs` outside both example counts. Rebuild the worker when its reviewed list changes. [Compatibility](src/home/README.md#compatibility) applies to both ends. |
| Interpret evidence | [Collector and review](review/README.md), [interpretation](src/interpret/README.md), [normalisation](src/offer.ts), [eligibility](audit/eligibility.md) | Preserve raw precision and provenance privately. Missing, zero and tiny positive rates differ. A digest verifies bytes. Review scope and eligibility still need evidence. |
| Verify decisions | [Free 4](design/README.md#p8a3a-free-4-worked-case), [ZEROHERO](audit/sapn/README.md#zerohero), [Solar Sharer](audit/sapn/study.md#regulated-solar-sharer-evidence) | All four Free 4 listings show 1¢. The prototype uses it conditionally only for 704475. P9 tests a scoped correction on all four. No live override. Standard ZEROHERO participation is optional. |
| Compare traces | [Opportunities](src/opportunities/README.md), [dispatch](src/dispatch/README.md), [billing](src/billing/README.md), [matched scenarios](src/comparison/README.md), [v1 files](src/report/README.md) | Keep decision time, trace calendar and weather provenance separate. Recompute private reports with independently supplied candidates. |
| Check research assumptions | [Window bounds](src/comparison/windows.md), [chronological settlement](src/billing/blocks.md), [block dispatch](src/dispatch/blocks.md), [flat](review/components.md), [timed](review/timed.md) and [export](review/exports.md) reviews | Hardware estimates and historical rehearsals grant no pricing authority. Future X sign-off, SolarMax clock and tier order, OVO fair use and ZEROHERO resets remain open. |
| Preserve the UI | [Four journeys](test/plan-comparison.md), [design choices](design/README.md), [P12](ROADMAP.md#p12-build-the-website) | Keep prototype code out of the worker and production frontend. |

## Offline commands

[Setup and checks](README.md#setup-and-checks) covers Node 26, CI and Chromium. [Testing](TESTING.md) covers independent expectations, seeded tests and coverage. These work without either archive after installation.

```sh
mise exec -- node --test test/integration/ingest/catalogue.test.ts test/integration/home/daily.test.ts
mise exec -- npm run check
mise exec -- npm run test:coverage
mise exec -- npm run test:browser
```

For page changes run `mise exec -- npm run test:plan-comparison` and inspect desktop and phone. Run `mise exec -- npm run test:prototype` separately for the hypothetical correction. See [portable examples](README.md#worked-examples).

**Private replays** · Run from the repository root. Keep detailed JSON local. A fresh checkout lacks both archives. A live refresh cannot recreate them.

```sh
# audit/raw/discovery/
mise exec -- node audit/sapn/coverage.mjs --json
mise exec -- node audit/discovery/national.mjs | diff - audit/discovery/national-counts.md
mise exec -- node audit/sapn/report.mjs | diff - audit/sapn/matrix.json

# .enket/p8a3/
mise exec -- node audit/sapn/study.mjs --json
mise exec -- node audit/sapn/study.mjs --dated

# Both archives
mise exec -- node audit/sapn/study.mjs --historical
```

The original local P8a.3 scripts are also private. Before changing the prototype’s structure, run `mise exec -- node .enket/p8a3/collect.mjs --verify`, `mise exec -- node .enket/p8a3/report.mjs | diff - .enket/p8a3/report.json` and `mise exec -- node .enket/p8a3/check-expanded.mjs` where available. The report reads the page and guide directly. [Other historical replays](README.md#catalogue-discovery) have separate inputs.
