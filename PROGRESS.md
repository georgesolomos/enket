# Enket checkpoint · P12a

**Annual baseline verified.** Can I rely on a cheap refill after allowing for losses, heating and the energy I could have sold?

## Current implementation

- The [independent 2027 ledger](audit/p12a.md#independent-annual-answers) matches all 81 synthetic annual amounts and 36 orders after correcting $58.56 of missing inverter clipping in the ledger. This verifies matched assumptions only. The [reviewed selection](audit/p11h.md#regional-measures) still has no supported annual amounts. Preserve all distinct populations and the [original targets](audit/p11g.md#reserved-answers).
- The [remediation review](audit/pre-p12-remediation.md#remediation-review-follow-ups) is accepted. Keep all five follow-ups on schedule. No legacy refresh, newly interpreted offers or maintenance of those paths here. Keep [release holds](audit/p11d.md#source-and-rights-review), [review dates and coverage proposals](audit/p11h.md#sources-and-dates) and the separate human review measurement open.

## Verification

At clean `08b1e89` Node 26.15.1 passed 1,803 tests. With the annual tests, check and coverage passed 1,839, 99.53% lines and 96.87% branches. Readability clean. The ledger and projection meet at the [integration test](test/integration/home/annual.test.ts) to check the actual static replies, matched flows and unrounded costs. No production changes yet. Browser, private and isolation replays remain for final acceptance.

## Next steps

**[P12a only · Visual comparison and approximate costs](ROADMAP.md#p12a-visual-comparison-and-approximate-costs).** When should I buy, charge or sell, and which winter, equipment or price assumptions could reverse that choice?

1. Continue from [national results](src/national/compare.ts) and [seasonal calculations](src/national/recurring.ts). Preserve ignored `audit/raw/discovery/`, `.enket/p8a3/`, `.enket/p10-workload/`, `.enket/p11c/`, `.enket/p11f/` and `.enket/p11g/targets.json`. Keep study populations separate.
2. Return local time bands, seasonal changes, limits, excess prices, permissions and gaps from the worker. Demonstrate demand and solar reversals. Keep conditional actions and withhold unsupported costs. Preserve inspection, exact references, stable picks, tie intervals and the offline recovery contract.
3. Verify [both $50 decisions](DECISIONS.md#approximate-yearly-costs). Match dates, rates, flows, eligibility, initial and final charge. Use independent detailed calculations and unrounded totals. Report errors by group and investigate every miss beyond ±$50 and every changed choice. Separately test configurable closeness strictly below the threshold, both signs, equality, ties, holds, order, seasonal trade-offs and crossovers.
4. Repeat the [check matrix](TESTING.md#running-the-checks), four first visits and offline edits, seeded zones, browser parity, isolation, validation, reset and network measures. Maintain privacy and release holds. Commit each verified milestone locally with its handover. Stop before P12b.

> Complete Enket P12a through the ROADMAP.md exit criteria. Start from PROGRESS.md and the pre-P12 review reconciliation. Preserve the independent annual answers, finish worker comparisons and verify both $50 decisions. Preserve private evidence and separate study populations. Verify and commit each milestone locally with the handover. Stop before P12b. No frontend work, deployment or push.
