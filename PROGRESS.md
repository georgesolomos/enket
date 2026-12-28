# Enket implementation checkpoint · 28 December 2026

**P9 is active.** [Origin Standing Solar Sharer](audit/sapn/study.md#origin-standing-excess-rate) now shows a reviewed excess price separately from its daily allowance. Next, test the fixed Amber standing offer. [Product decisions](ROADMAP.md) · [Working practices](AGENTS.md) · [Setup](README.md#setup-and-checks)

## Next steps

**Continue [step 3 of the classification sequence](audit/p9-classification.md#recommended-sequence) with Amber AMB1127898SRE1@EME.**

1. Compare the listing and detail in `.enket/p8a3` with the [fixed standing review](audit/sapn/study.md#amber-solar-sharer-and-winter-charging) and [independent audit](audit/sapn/amber.ts). Verify exact scope, dates, variation, meter conflict, billing, opt-in, scheduling, zero retailer credit and the limits of the evidence for no wholesale exposure or SmartShift.
2. Probe the [historical brand screen](src/interpret/rules.ts), [private projection](src/ingest/daily.ts), [exact revision checks](src/home/daily.ts) and [dated results](src/home/dated.ts). Preserve the historical exclusion. Test a scoped fixed-price exception without trusting other Amber records or remapping Type 0. Distinguish the published tier from the reviewed allowance and retain the access questions. Check changed evidence, review withdrawal and worker validation.
3. Keep the frozen studies and historical join separate from the [expanded replay](audit/sapn/study.mjs). Record evidence review and engineering separately. Follow the [P9 order](ROADMAP.md#p9-delivery-order). Keep behaviour-preserving refactors separate and leave wholesale simulation and retailer-specific settlement paused.

> Continue Enket P9. Follow AGENTS.md and PROGRESS.md#next-steps. Compare Amber’s reviewed fixed Solar Sharer revision with its historical wholesale screen.

## Completed and checked

The [household pilot](src/home/README.md) covers 19 recurring revisions, 24 dated examples, two unsupported subscriptions and a separate AGL Battery Rewards quote. The [prototype](design/README.md#p8a3d-worked-journeys) remains a separate design reference. Two recurring revisions lack a recognised window. Exclude the quote from all archive counts.

| Measure | What to preserve |
| --- | --- |
| [Discovery](audit/sapn/coverage.md) · frozen | 13 windows among 71 Adelaide matches. Four recurring and nine dated examples. |
| [SA study](audit/sapn/study.md) · frozen | 90 windows among 624 in date out of 681 captures. 17 recurring window examples, ten with both seasonal nets and four with annual estimates. The other 73 include the [nine exact discovery matches](audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study). |
| [Expanded SA selection](audit/sapn/study.md#additional-dated-coverage) | 43 of those 90 have explained outcomes. Count 17 recurring, 24 dated (twenty-two indicative Saturday splits, one physical charging limit only and one sale) and two unsupported subscriptions, leaving 47 audit-only. No confirmed permissions or priced bills. |

**Origin Standing** · Rebuild catalogue and worker together under [version 18](src/home/README.md#compatibility). The [six reviewed standing revisions](src/home/README.md#reviewed-daily-allowances) share one daily allowance path. Origin’s P1Y zero band still has no quantity or inline excess price. [Solar Soak](src/home/README.md#origin-standing-solar-sharer) is a reviewed reference. Withdrawing that reference preserves the refill. Changed OTHER eligibility requires another access review. Keep Origin Battery Earner and Battery Charge distinct.

**Verification** · Node 26.15.1 passed `mise exec -- npm run check` (726 tests and Free 4 probe), coverage (98.73% lines, 97.29% branches) and 380 household and catalogue tests in UTC, Australia/Adelaide and America/New_York with seed 47. Node and Chromium matched 124 household comparisons and the other worker checks. Chromium ran outside the command sandbox with browser sandboxing enabled. Across 108 portable comparisons all earlier 44 rows matched. Archived Origin and OVO checks covered Origin’s start, heating, veto, 5 and 10 kW solar, price withdrawal and a borrowed review. Frozen study, discovery and historical join retained their hashes. Expanded replay, national counts and SAPN matrix passed. No UI changes, prototype runs, live collection, new primary-source review, hosted CI or deployment.

**History** · Earlier milestone logs and original estimates remain available with `git show 85852c2:PROGRESS.md` and `git show 85852c2:ROADMAP.md`. Use the linked module examples for current calculations. The [historical classification](audit/p9-classification.md) records the starting population before the [daily additions](audit/sapn/study.md#review-effort-for-daily-additions).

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
