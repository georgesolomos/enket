# Enket checkpoint · 29 December 2026

**[Pre-P12 milestone 5](audit/pre-p12-remediation.md#5-verify-the-detailed-comparison-before-using-it-as-a-benchmark) verified locally.** Can I count on the battery at 8 pm? [Whole Wh](src/comparison/README.md#detailed-benchmark-limits) now agree with the terminal test. An incomplete schedule leaves no usable window on that side. Unsupported metering, evidence or energy stays held. Matched studies still need independent annual answers.

## Verification

- Clean `3516c09` passed 1,721 tests and the 119-result historical checksum. New focused cases failed 23 times, including 14,385 Wh in place of 14,384, a partial free window, skipped and repeated midnight, invalid file inputs and corrupt evidence. See the [worked benchmark](src/comparison/README.md#detailed-benchmark-limits) and [file limits](src/report/README.md#scope-and-limits).
- On this milestone Node 26.15.1 check and coverage passed 1,744 tests, 99.06% lines and 97.03% branches. Readability clean. Seed 47 passed across the eight documented host zones. Chromium matched Node through all four homes, offline edits, 93 Australian journeys, reset, block billing, comparison and report replay. The private SAPN matrix matched and 41 details gave 82 expected components or holds. The separate historical join still suggests a disputed revision. National picks exclude it.
- Integration covers the actual mapping of dispatch into the evening checkpoint, benefit paths into eligibility and archived flat decisions into held components. Storage, terminal valuation, schedule, complete days, decision instants and report bounds have focused tests. The [release holds](audit/p11d.md#source-and-rights-review) and [evidence deadlines](audit/p11h.md#sources-and-dates) remain. No live approval, physical handset, hosted test, frontend work, deployment or push.

## Next steps

**[Milestone 6](audit/pre-p12-remediation.md#6-protect-the-next-collection-and-historical-replay) only.** Did a price change or just its presentation? Start with measured collection bounds and partial retries. Complete independent pricing screens, payer validity, exact regional scope, packaging and operator checks, then historical tiers, rollover and curves. Repeat [checks and private replays](TESTING.md#running-the-checks), preserving the ignored discovery archive and .enket study, workload, regional and reserved inputs. Reconcile the [original review](audit/20261229-neon-codebase-review.md) including remaining P12b work. Leave yearly estimation and both $50 decisions for P12a.

> Complete Enket pre-P12 remediation milestone 6 from PROGRESS.md and audit/pre-p12-remediation.md. Reproduce gaps, verify and commit locally with the review reconciliation and handover. Stop before P12a. No frontend work, deployment or push.
