# Enket checkpoint · P12b in progress

**[Visual comparison and approximate costs](audit/national/annual.md#acceptance-review) verified locally. P12b started.** When is it worth charging or selling, and could winter or less sunshine change my choice?

## Current implementation

- `8bee478` established [independent 2027 answers](audit/national/annual.md#independent-annual-answers). After accounting for $58.56 of missing inverter clipping in the ledger, 81 synthetic annual estimates and 36 orders agree exactly. The result applies to matched example flows. The real selection has no supported yearly bills.
- `e2ba6d5` added [local worker bands](src/national/README.md#when-can-i-act). Higher heating exhausts the cheaper tier. Lower yield can remove the higher export rate’s advantage. Timers and sales remain conditional. Read the limits, participation requirements and gaps with each row.
- `9590849` compares [leaders, selected plans and exact pins](src/national/README.md#is-it-worth-switching) before rounding. The default close label excludes exactly $50. Keep seasonal trade-offs, effort, order and tie intervals. A rolling 365 days now counts leap day when present, reversing a 20¢ illustrative choice.
- The [accepted remediation review](audit/findings.md#remediation-review-follow-ups) keeps all five follow-ups on schedule. Address R-19 before carrying legacy records forward, R-05 and R-20 before relying on newly interpreted offers, R-17 and R-25 at maintenance of those paths. Keep [distribution holds](audit/regional/publication.md#source-and-rights-review), [review dates](audit/national/editions.md#sources-and-dates) and [coverage proposals](audit/national/editions.md#proposed-minimum-for-owner-agreement). Recheck before 5 January 2027 UTC or earlier on change and renew or remove strategy reviews before 1 February. Measure human review separately at a reset.

## Verification

Clean `08b1e89` passed 1,803 tests. On `9590849` plus acceptance checks, Node 26.15.1 check and coverage passed 1,865, 99.54% lines and 96.88% branches. Readability clean. [Acceptance evidence](audit/national/annual.md#acceptance-review) records the eight seeded zones, all 120 directed comparisons, browser parity, offline pins, reset, isolation and private replays. Ledger-to-worker totals, eligibility and exact pin mapping meet at the [static catalogue](test/integration/home/annual.test.ts). The [browser harness](test/australia.mjs) checks message and request boundaries. Pricing, allocation, calendar, timeline and financial decisions have focused tests.

Both private national builds and [all 18 network measures](audit/national/editions.md#regional-measures) matched. Twelve actions in nine files, zero complete seasonal pairs and zero annual amounts. Historical evidence stays separate. No live renewal, physical phone or hosted performance test, frontend work, deployment or push.

The [audit guide](audit/README.md) separates historical evidence. [Architecture](ARCHITECTURE.md) traces the national worker.

**Editor fix `8d2b2ce` from `caa90ac`** · The [root TypeScript project](tsconfig.json) includes tests so Node assertions narrow held and indicative results correctly. Both compiler projects retain the same options and file lists. TypeScript 7.1.2 reproduced the crossover diagnostics before the fix and reported no errors or warnings across all 365 tracked TypeScript files afterwards. Node 26 check and coverage passed all 1,865 tests. No calculation changes.

**Documentation consolidation from `c2f88cb`** · [README](README.md#first-comparison) now leads to the export reversal, unpriced timer, saved plan recovery and changed credit review. The [journey inventory](test/plan-comparison.md) separates page, corrected pilot and national expectations. All four traces and local links checked. The historical and national [release stores](review/README.md#monthly-catalogue-pass) remain separate.

- Clean `3661320` passed offline install and `npm run check`. With the same source at `fef0373`, 327 focused tests and all 1,865 coverage tests passed on Node 26.15.1 (99.54% lines, 96.86% branches). The earlier P12a figures above belong to their own run.
- During this pass Chromium matched the worker and both prototype scripts passed. Both pilot snippets, eight portable examples, the benchmark, the historical 119-result checksum and repeated synthetic builds passed. No private replay, physical phone, live review or release in this pass.
- The separate esbuild approval landed in `079a366`.

## P12b worker milestone

From `079a366`, the [worker](src/national/README.md#what-happens-if-an-update-stalls) identifies replies and reports safe stages. It now supplies the leader without a crossing and supports [local edits and household prices](src/national/README.md#local-edits-and-household-prices). A simple local pin cannot join the catalogue or follow a move. No release or change to review authority.

The baseline passed 1,865 tests, private P8a.3 verify (681, no requests), report diff and expanded checks, prototype journeys, correction and Chromium parity. New focused tests first reproduced the absent ID and leader. Node 26.15.1 check and coverage passed 1,872 (99.55% lines, 96.82% branches), readability clean, national, annual and recovery tests passed eight zones at seed 47. Full Chromium parity passed. The [separate site](site/README.md) on `5fe2f99` runs the national worker. All four visits, exact lookup, file recovery, winter reversal and tie interval pass both Chromium projects (52 checks). Local build, strict checks and readability passed. Node check and coverage passed 1,877 (99.55% lines, 96.78% branches) before the last winter browser case and timer copy. Reviewed desktop and phone renders. No physical device, human screen reader or household session.

Private historical report and national-count diffs empty. The historical join validated and replayed in Chromium. All 41 details and 82 component outcomes replayed, retaining the historical disputed suggestion. National validation matched all twelve revisions offline. Both editions and all 18 network measures matched. No new review, real selection or rights decision.

## Next steps

**[P12b only · Production frontend](ROADMAP.md#p12b-production-frontend), continue here.** Can I privately choose a routine on my phone, see what would change it and recognise a price or action I still need to confirm?

Start with the [journey inventory](test/plan-comparison.md) and [new specs](test/site/journeys.spec.ts). Record replacements and differences before retirement.

1. Replace historical checks with independent national expectations. Remove the runnable prototype, duplicate calculations, curation and superseded checks. Update CI, entry points and guides. Demonstrate an isolated deliberate failure and clean independent, parallel and CI runs. Verify all four journeys, accessibility, privacy, bundle boundaries and [required replays](TESTING.md#running-the-checks).
2. Keep raw evidence private. Preserve ignored `audit/raw/discovery/`, `.enket/p8a3/`, `.enket/p10-workload/`, `.enket/p11c/`, `.enket/p11f/` and `.enket/p11g/targets.json` for [private checks](TESTING.md#private-replays). Keep [retailer settlement paused](DECISIONS.md#modelling-scope) and exclude new real selections, P12c, deployment and push.

> Complete Enket P12b through the ROADMAP.md exit criteria. Start from PROGRESS.md and the national worker. Build and verify the four accessible private journeys, replace the prototype and update CI and guides. Preserve evidence, release holds and the remediation schedule. Verify and commit each milestone locally with its handover. Stop before P12c. No deployment or push.
