# Enket checkpoint · 29 December 2026

**Next is [P11g · One national comparison engine](ROADMAP.md#p11g-one-national-comparison-engine).** [P11f acceptance](audit/p11f.md#acceptance-review) complete locally. No production changes. A household can sometimes tell when to shift demand even when the price is unknown. The engine still cannot reliably say whether to switch.

## Current implementation

- [Independent sample](audit/p11f.md#frozen-design) drawn at `c410188`, frozen in `54748fc`. From 10,845 in-date directory listings, 41 regression revisions and five reserved families. Eight separately selected WA and NT decisions. Behavioural coverage only.
- [Private evidence](audit/p11f.md#independent-source-checks) started in `204e55b`, extended to 82 component checks in the final P11f commit. Zero of 41 exact feed revisions in the held household edition. Five manual schedules supported a conditional daily comparison. No EV overnight, capacity or prepayment comparison. A successful billing probe cannot admit a revision.
- [Portable journeys](audit/p11f.md#portable-comparisons) started in `ba6214d`. All four first visits across 16 networks. [Twenty open cases](audit/p11f.md#open-household-discrepancies) include physical limits, hidden examples, refusal, disputed and closed access and an excess price. Repeated thresholds count separately. A lower supply charge can beat a better export rate at zero export. A paid refill can be useful without being the selected routine.
- [Release holds](audit/p11d.md#source-and-rights-review) unchanged. No public reuse approval, activation, deployment or scheduling. The held edition becomes stale on 5 January 2027 UTC and its strategy examples expire on 1 February. Recheck [current evidence and deadlines](audit/pre-p12.md#coverage-and-release-readiness). No server processing household data. Preserve local routing and offline edits. Keep the prototype frozen.

### Verification

At `ba6214d` plus the final P11f test and audit changes, Node 26.15.1 `check`, coverage (1,519 tests, 98.91% lines and 97.04% branches), readability, eight host zones and the available private replays passed. An archive-free locked install passed the focused suite and full Chromium checks. [Strict acceptance](TESTING.md#p11f-discrepancies) intentionally exposed 20 failures alongside 94 passes. A deliberate one-cent error failed both affected journeys. [Details and scope](audit/p11f.md#acceptance-review) include the independent answers, unchanged baseline, manual source caveats and skipped checks. These are integration tests of existing rules. No evidence of national reach, annual accuracy, production hosting or usability.

## Next steps

**Complete P11g only.** Can a household see every useful local option, rule out an unsuitable switch and change the comparison when its equipment, permissions or limits change?

1. Read the [exit criteria](ROADMAP.md#p11g-one-national-comparison-engine) and [current architecture](ARCHITECTURE.md#household-comparison). Reproduce the [strict cases](test/helpers/australian-gaps.ts) and baseline first. Start with [regional file selection](src/home/regions.ts), [assembly](src/ingest/regional-release.ts), [household inputs](src/home/day.ts) and [participation](src/interpret/vpp.ts). Remove pilot, identity and geographic shortcuts. Preserve exact scope and clocks. Keep historical callers isolated.
2. Apply physical limits and consent consistently to flows, curtailment, prices, picks and crossovers. Prove an independent choice reversal. Separate inspection, switching and comparable ranking. Preserve saved status, exact pins, local conditions and useful unpriced actions. Keep dispute and refusal vetoes independent of filters.
3. Prove portability with changed identities, networks, mixed files, additions, withdrawals, invalid updates and a build without historical inputs. Protect each new rule with focused tests. Reconcile every [P11f discrepancy](audit/p11f.md#open-household-discrepancies) in Node and Chromium. Include a real comparable pair outside the pilot and a useful limited-choice example. Then run the [reserved validation procedure](audit/p11f.md#acceptance-review) on the five unseen families and retain the evidence for P12a.
4. Run [required checks](TESTING.md#running-the-checks) and [private replays](TESTING.md#private-replays). Private inputs are in `audit/raw/discovery/`, `.enket/p8a3/`, `.enket/p10-workload/`, `.enket/p11c/` and `.enket/p11f/`. Keep raw bytes and reviews private. Report unsupported areas and missing evidence explicitly. Verify and commit each milestone with handover updates.

Stop before P11h. No production website, prototype development, settlement expansion, real approvals, release, scheduling or push.

> Complete Enket P11g. Read AGENTS.md, PROGRESS.md and ROADMAP.md. Build one national comparison engine, reconcile the P11f household and reserved validation cases, verify and commit each milestone locally, and update the handover. Follow the exclusions in Next steps and stop before P11h.
