# Enket checkpoint · P12a

**Annual baseline, worker timeline and financial decisions verified.** Can I rely on a cheap refill after allowing for losses, heating and the energy I could have sold?

## Current implementation

- [Local bands](src/national/README.md#when-can-i-act) now distinguish a selected routine, hypothetical actions and holds. [Winter heating and lower yield](audit/p12a.md#local-actions) reverse two picks. A missing excess price retains the known allocation.
- The [independent 2027 ledger](audit/p12a.md#independent-annual-answers) matches all 81 synthetic annual amounts and 36 orders after correcting $58.56 of missing inverter clipping in the ledger. This verifies matched assumptions only. The [reviewed selection](audit/p11h.md#regional-measures) still has no supported annual amounts. Preserve all distinct populations and the [original targets](audit/p11g.md#reserved-answers).
- [Annual gaps](src/national/README.md#is-it-worth-switching) keep the leaders, selected pair and pin comparisons distinct. The strict $50 label never orders the plans. A [leap-day reversal](audit/p12a.md#financial-comparisons) now follows the actual 365 local dates.
- The [remediation review](audit/pre-p12-remediation.md#remediation-review-follow-ups) is accepted. Keep all five follow-ups on schedule. No legacy refresh, newly interpreted offers or maintenance of those paths here. Keep [release holds](audit/p11d.md#source-and-rights-review), [review dates and coverage proposals](audit/p11h.md#sources-and-dates) and the separate human review measurement open.

## Verification

At clean `08b1e89` Node 26.15.1 passed 1,803 tests. With the annual tests, check and coverage passed 1,839, 99.53% lines and 96.87% branches. Readability clean. The ledger and projection meet at the [integration test](test/integration/home/annual.test.ts) to check the actual static replies, matched flows and unrounded costs. At `8bee478` plus timeline changes, 1,849 tests passed check and coverage, 99.54% lines and 96.87% branches. Readability clean. Chromium matched 96 Australian journeys, 20 prior gaps, reset and historical checks. Seed 47 passed 291 focused tests in eight zones before extracting timer alternatives. At `e2ba6d5` plus financial changes, check and coverage passed 1,865 tests, 99.54% lines and 96.83% branches. Readability clean. Chromium matched 97 journeys and 20 prior gaps, worker rejections and reset. The 120 eligible directed pin comparisons use the independent totals. Historical replays and both historical diffs matched. Final seeded, private validation, regional measures and isolated builds remain.

## Next steps

**[P12a only · Visual comparison and approximate costs](ROADMAP.md#p12a-visual-comparison-and-approximate-costs).** When should I buy, charge or sell, and which winter, equipment or price assumptions could reverse that choice?

1. Continue from [national results](src/national/compare.ts) and [seasonal calculations](src/national/recurring.ts). Preserve ignored `audit/raw/discovery/`, `.enket/p8a3/`, `.enket/p10-workload/`, `.enket/p11c/`, `.enket/p11f/` and `.enket/p11g/targets.json`. Keep study populations separate.
2. Repeat the [check matrix](TESTING.md#running-the-checks), four first visits and offline edits, seeded zones, browser parity, isolation, validation, reset and network measures. Maintain privacy and release holds. Commit each verified milestone locally with its handover. Stop before P12b.

> Complete Enket P12a through the ROADMAP.md exit criteria. Start from PROGRESS.md and the pre-P12 review reconciliation. Preserve the independent annual answers, finish worker comparisons and verify both $50 decisions. Preserve private evidence and separate study populations. Verify and commit each milestone locally with the handover. Stop before P12b. No frontend work, deployment or push.
