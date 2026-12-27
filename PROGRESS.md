# Enket implementation checkpoint · 27 December 2026

**P9 is active.** The [Flow access review](audit/p9-classification.md#flow-access-review) is complete. Next check whether a household can still see an annual estimate after a listing expires. [Product decisions and phase order](ROADMAP.md) · [Working practices](AGENTS.md) · [Setup](README.md#setup-and-checks)

## Next steps

**Reproduce the [listing-only Free 4 expiry](audit/p9-review.md#where-refresh-can-go-wrong) with portable inputs.** This is a synthetic refresh case under [priority 5](audit/p9-classification.md#review-of-the-19-priorities).

1. Start in [catalogue tests](test/integration/ingest/catalogue.test.ts). Change only `input(versions()[0]).capture.listing.effectiveTo` to `2026-11-30T00:00:00Z`. Use the test correction and December fixture instant. Check the battery-only annual outcome before changing code.
2. Trace [parseDetail](src/ingest/source.ts) → [observe and availability](src/ingest/credits.ts) → [buildCatalogue](src/ingest/catalogue.ts). Compare the [daily](src/ingest/daily.ts), [EVMax](src/ingest/evmax.ts), [Dodo](src/ingest/dodo.ts) and [study](audit/sapn/study.ts) guards. Reconcile class, geography and effective bounds at private selection. Distinguish missing evidence, disagreement and expiry. Preserve scoped corrections and independent historical checks.
3. Then address changed Lumo incentive wording under priority 6. Keep supported hours and hardware visible when the split is held. Follow the [P9 order](ROADMAP.md#p9-delivery-order) for FREELUNCH conflicts and managed ENGIE subscriptions. No further offers yet. Retailer-specific settlement stays paused.

> Continue Enket P9. Follow AGENTS.md and PROGRESS.md#next-steps. Reproduce the listing-only Free 4 expiry and reconcile listing and detail evidence without adding offers.

## Completed and checked

The [household pilot](src/home/README.md) supports 19 recurring revisions, 11 dated examples and a separate AGL Battery Rewards quote. The [prototype](design/README.md#p8a3d-worked-journeys) remains a separate design reference. Two recurring revisions lack a recognised window. Exclude the quote from all archive counts.

| Measure | What to preserve |
| --- | --- |
| [Discovery](audit/sapn/coverage.md) · frozen | 13 windows among 71 Adelaide matches. Four recurring and nine dated examples. |
| [SA study](audit/sapn/study.md) · frozen | 90 windows among 624 in date out of 681 captures. 17 recurring window examples, ten with both seasonal nets and four with annual estimates. The other 73 include the [nine exact discovery matches](audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study). |
| [Expanded SA selection](audit/sapn/study.md#additional-dated-coverage) | 28 of those 90 have household examples. Count 17 recurring plus 11 dated (ten charging and one sale), leaving 62 audit-only. No confirmed permissions or priced bills. |

**Flow access** · Reproduced all three omissions before changing code. The [private builder](src/ingest/adjusted.ts) requires a review of the complete eligibility array. The [worker](src/home/access.ts) validates each adjusted revision’s requirements. [Version 14](src/home/README.md#compatibility) carries EV access and the two historical Happy Hour closures without adding first-visit questions. Rebuild both ends together. The [private study](audit/sapn/study.mjs) probes these three outside the selections. Preserve separate synthetic and archive pins. No other wording review is implied.

**Verification** · Node 26.15.1 passed `mise exec -- npm run check` (604 tests and Free 4 probe), coverage (98.65% lines, 97.15% branches) and 258 household and catalogue tests in UTC, Australia/Adelaide and America/New_York with seed 47. Node and Chromium matched 119 household comparisons and the other worker checks. Chromium ran outside the command sandbox after SIGTRAP with Chromium sandboxing enabled. The two frozen reports, nine historical matches and expanded dated summary retained their hashes. National counts matched. Across four homes, three strategies and grid charging allowed or declined, the existing 30 rows, quote, assumptions and suggestions matched the pre-change results. Release metadata changed. No UI changes, prototype runs, live collection, current retailer verification, hosted CI or deployment.

**History** · Earlier milestone logs and original estimates remain available with `git show 85852c2:PROGRESS.md` and `git show 85852c2:ROADMAP.md`. Use the linked module examples for current calculations. The [historical classification](audit/p9-classification.md) records the starting population before the [Lumo and GloBird additions](audit/sapn/study.md#review-effort-for-daily-additions).

## Code map and invariants

| Task | Start here | Boundary |
| --- | --- | --- |
| Household comparison | [Public exports](src/engine.ts), [request and days](src/home/day.ts), [recurring results](src/home/compare.ts), [dated results](src/home/dated.ts) | Use trusted catalogues. Keep unknown permissions, held amounts and vetoes distinct. Never annualise a dated example. |
| Add a reviewed revision | [Private builder](src/ingest/catalogue.ts), [catalogue validation](src/home/catalogue.ts), [selection](test/fixtures/archived.ts), [daily tests](test/integration/home/daily.test.ts) | `datedInputs` freezes discovery. Extend `studyDatedInputs` separately. Rebuild the worker when its reviewed list changes. [Compatibility](src/home/README.md#compatibility) applies to both ends. |
| Interpret evidence | [Collector and review](review/README.md), [interpretation](src/interpret/README.md), [normalisation](src/offer.ts), [eligibility](audit/eligibility.md) | Preserve raw precision and provenance privately. Missing, zero and tiny positive rates differ. A digest verifies bytes. Review scope and eligibility still need evidence. |
| Verify decisions | [Free 4](design/README.md#p8a3a-free-4-worked-case), [ZEROHERO](audit/sapn/README.md#zerohero), [Solar Sharer](audit/sapn/study.md#regulated-solar-sharer-evidence) | All four Free 4 listings show 1¢. The prototype uses it conditionally only for 704475. P9 tests a scoped correction on all four. No live override. Standard ZEROHERO participation is optional. |
| Compare traces | [Opportunities](src/opportunities/README.md), [dispatch](src/dispatch/README.md), [billing](src/billing/README.md), [matched scenarios](src/comparison/README.md), [v1 files](src/report/README.md) | Keep decision time, trace calendar and weather provenance separate. Recompute private reports with independently supplied candidates. |
| Check research assumptions | [Window bounds](src/comparison/windows.md), [chronological settlement](src/billing/blocks.md), [block dispatch](src/dispatch/blocks.md), [flat](review/components.md), [timed](review/timed.md) and [export](review/exports.md) reviews | Hardware estimates and historical rehearsals grant no pricing authority. Future X sign-off, SolarMax clock and tier order, OVO fair use and ZEROHERO resets remain open. |
| Preserve the UI | [Four journeys](test/plan-comparison.md), [design choices](design/README.md), [P12](ROADMAP.md#p12-build-the-website) | Keep prototype code out of the worker and production frontend. |

## Offline commands

[Setup and checks](README.md#setup-and-checks) covers Node 26, CI and Chromium. [Testing](TESTING.md) covers independent expectations, seeded tests and coverage. These work without either archive after installation.

```sh
mise exec -- node --test test/integration/home/flow.test.ts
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
