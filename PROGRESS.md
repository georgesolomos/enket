# Enket checkpoint · 29 December 2026

**[Pre-P12 milestone 2](audit/pre-p12-remediation.md#2-keep-eligibility-and-prices-consistent) in progress.** A fully reserved battery cannot use a plan that requires grid charging or stored sales. [Access](src/national/access.ts) now uses the same reserve as the day calculation. In the synthetic comparison the alternative wins at 1.5 and 2 kWh whether the reserve is omitted or entered. At 2.01 kWh, 0.01 kWh above reserve leaves the cheaper plan conditional. This establishes neither permission nor a sale.

## Current implementation

- [Milestone 1](audit/pre-p12-remediation.md#1-prove-recovery-in-both-runtimes) accepted locally at `4cc0856`. [Worker recovery](TESTING.md#worker-recovery) preserves the last verified comparison on interruption. Only a running worker retains it. Offline edits cannot discover withdrawals.
- Use the [national contract](ARCHITECTURE.md#national-household-contract). Twelve [independently checked examples](audit/p11h.md#regional-measures) support conditional actions across nine files, zero complete seasonal or yearly costs. The historical join's annual examples are outside this population. Never migrate prices, reviews or access automatically. Preserve ignored `.enket/p11f/` and `.enket/p11g/targets.json` for P12a.
- Keep [distribution holds](audit/p11d.md#source-and-rights-review). Check real selections before 5 January 2027 UTC, sooner if evidence changes. Strategy reviews expire 1 February. [Coverage proposals](audit/p11h.md#proposed-minimum-for-owner-agreement) await owner agreement before beta. The owner estimates about a minute for an assisted arithmetic check. Human evidence verification time through a reset is still unknown. Measure it separately at the next operator pass. No real approval or deployment.

### Verification

- Clean baseline `3a0f590` includes the [original review](audit/20261229-neon-codebase-review.md). All 118 tests in the [focused command](audit/pre-p12-remediation.md#what-i-checked) passed. Independent probes reproduced the omitted reserve wins, hidden seasonal and annual ordering, Z/A versus A/B pair, missing 1–2 kWh reversal, rejected disputed reference and mixed 1 kW routine labels. Captured the frozen draw, Node validation and both edition measures for comparison.
- Access at `4a14ca5` passed Node 26.15.1 `check`, coverage (1,608 tests), readability and Chromium parity. [Access tests](src/national/access.test.ts) isolate equipment, limits, each veto and unknown permissions. [Comparison](src/national/compare.test.ts) failed the reserve regression before the fix and now agrees on both entries.
- At `25fcad0`, [selection](src/national/README.md#can-i-inspect-this-option-or-switch) now holds exact and displayed nets for incompatible equipment and keeps supported seasonal actions. Closed or disputed current plans permit explicit inspection only. New failures on hidden prices, unstable ties, rejected pins and refusal savings now pass. All five sorts preserve picks and pairs on reversed inputs. In the solar-only test, a 1 kW limit favours the better credit by $113.09 a year. Zero exports favour cheaper supply by $40.15. This change passed `check`, coverage (1,623 tests), readability and Chromium parity.
- [Crossover](src/national/crossover.ts) now records both bounds and neighbouring leaders. The 1–2 kWh tie changes the lead from A to B in either input order. Touches and endpoint ties make no such claim. The new [regressions](src/national/crossover.test.ts) failed at `25fcad0` and now pass alongside `check`, coverage (1,628 tests), readability and Chromium parity. No denominator optimisation. Final replays pending.

## Next steps

**[Milestone 2 only · Keep eligibility and prices consistent](audit/pre-p12-remediation.md#2-keep-eligibility-and-prices-consistent).** Which plans fit the household's equipment, and when does the lead change? Start with the 1 kW import example.

1. Check [routine-specific holds](src/national/strategy.ts) with independent arithmetic. Check both efficiency thresholds, absent supply, payment, controlled load and expiry. Correct the shoulder comment.
2. Repeat the [verification plan](audit/pre-p12-remediation.md#verification-and-handover) for all four homes, including Node and Chromium, seed 47, clean builds, [private validation](TESTING.md#national-comparison-and-validation) and editions. Keep `audit/raw/discovery/`, `.enket/p8a3/`, `.enket/p10-workload/`, `.enket/p11c/`, `.enket/p11f/` and `.enket/p11g/` private. Preserve independent answers.

> Complete only Enket pre-P12 milestone 2 in audit/pre-p12-remediation.md. Read AGENTS.md, PROGRESS.md and ROADMAP.md. Continue from the reproduced failures, finish routine prices and boundary tests, verify all exit criteria and commit each completed change locally with the handover. Stop before milestone 3. Preserve the review and private archives. No frontend work, deployment or push.
