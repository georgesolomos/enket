# Enket implementation checkpoint · 27 December 2026

**P9 is active.** The general-only GloBird revision was committed in `85852c2`. The next household question is whether someone without an EV can tell which Flow Power offers require one. [Product decisions and phase order](ROADMAP.md) · [Working practices](AGENTS.md) · [Setup](README.md#setup-and-checks)

## Next steps

**Reproduce the [missing EV condition](audit/p9-classification.md#sale-timing-and-competing-uses-of-solar--15) before adding offers.** The three unselected Flow revisions FP11199061MRE2@EME, FP11199062MRE2@EME and FP11199377MRE1@EME can pass projection with a generic conditions check. A household could miss the EV requirement even on unchanged evidence.

1. Inspect the OTHER condition on each pinned [SA study](audit/sapn/study.md) record in `.enket/p8a3/`. Follow the [reproduction notes](audit/p9-classification.md#reproduction-and-checks). On a fresh checkout, use reduced examples and identify any private checks still needed.
2. Trace [requiresSystems](src/ingest/windows.ts) → [adjustedTerms](src/ingest/adjusted.ts) → [catalogue](src/home/catalogue.ts) → [compareHome](src/home/compare.ts). Start with the [Flow fixtures](test/fixtures/offers/flow.ts) and [household tests](test/integration/home/flow.test.ts). Protect the restriction without assuming eligibility. Preserve closures, equipment checks, import holds and useful export evidence. Leave these offers outside the selection.
3. Follow the [P9 delivery order](ROADMAP.md#p9-delivery-order) for subsequent milestones. Listing-only expiry, changed Lumo wording, disputed FREELUNCH hours and managed ENGIE subscriptions remain open. Retailer-specific settlement stays paused.

> Continue Enket P9. Follow AGENTS.md and PROGRESS.md#next-steps. Reproduce the three missing Flow EV restrictions with portable tests and address the evidence gap without adding offers.

## Completed and checked

The [household pilot](src/home/README.md) supports 19 recurring revisions, 11 dated examples and a separate AGL Battery Rewards quote. The [prototype](design/README.md#p8a3d-worked-journeys) remains a separate design reference. Two recurring revisions lack a recognised window. Exclude the quote from all archive counts.

| Measure | What to preserve |
| --- | --- |
| [Discovery](audit/sapn/coverage.md) · frozen | 13 windows among 71 Adelaide matches. Four recurring and nine dated examples. |
| [SA study](audit/sapn/study.md) · frozen | 90 windows among 624 in date out of 681 captures. 17 recurring window examples, ten with both seasonal nets and four with annual estimates. The other 73 include the [nine exact discovery matches](audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study). |
| [Expanded SA selection](audit/sapn/study.md#additional-dated-coverage) | 28 of those 90 have household examples. Count 17 recurring plus 11 dated (ten charging and one sale), leaving 62 audit-only. No confirmed permissions or priced bills. |

**Recent engineering** · [Daily lookup](src/home/daily.ts) changed in `c6c784e` to match endpoint, full ID and update before checking terms. [Lumo and GloBird](audit/sapn/study.md#review-effort-for-daily-additions) followed in separate commits. Lumo adds an exact reference. GloBird adds a circuit choice. Of the two GloBird daily revisions, only GLO1128317SRE2@EME carries the controlled-load check. Both GloBird versions retain the conditional 3.9 kWh winter refill and expire at 00:00 UTC on 30 June 2027.

**Last code verification · `85852c2`** · Node 26.15.1 passed `npm run check` (597 tests and Free 4 probe), coverage (98.64% lines, 97.13% branches) and 191 household tests in UTC, Australia/Adelaide and America/New_York with seed 47. Worker parity matched 118 household comparisons and the other checks. Chromium required a run outside the command sandbox after SIGTRAP, with Chromium sandboxing enabled. Both frozen JSON reports and the nine historical matches retained their previous hashes. All ten prior dated results were stable across four homes with grid charging allowed and declined. No UI changes or prototype rerun in that commit.

**Documentation review** · Checked local links, Markdown examples and script references. Reran `npm run check` (597 tests and probe), eight portable examples, the two household guide snippets, both frozen reports, historical match and expanded replay. The generated tables and proposal schema reproduced. No code changes, browser or coverage reruns, live collection, external link checks, hosted CI or deployment.

**History** · Earlier milestone logs and original estimates remain available with `git show 85852c2:PROGRESS.md` and `git show 85852c2:ROADMAP.md`. Use the linked module examples for current calculations. The [historical classification](audit/p9-classification.md) records the starting population before both additions.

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
