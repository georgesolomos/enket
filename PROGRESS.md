# Enket checkpoint · 29 December 2026

**[P11g verified locally](audit/p11g.md#acceptance-review). Next is [P11h · Repeatable catalogue updates](ROADMAP.md#p11h-repeatable-catalogue-updates).** A household can inspect an unpriced action, keep its exact current version and see whether a limit or refusal changes a comparison. In the portable solar example, zero export changes a $637.82 annual advantage into a $40.15 disadvantage. In Perth and Darwin, shifting a 6 kWh load reverses a conditional day comparison. No national coverage or annual accuracy claim.

## Current implementation

- `09e2e4a` introduced [reviewed mixed files](src/national/build.ts) and [scoped participation](src/interpret/participation-reviews.ts). `4ff6da1` added [physical limits, purchases and sales](src/national/README.md). `d1ff67f` connected the [national worker](src/national/worker.ts), [inspection and ranking](src/national/compare.ts) and [static transport](src/static.ts). The final P11g changes cover portability, exact daily order, current timers, isolated hourly components and [reserved validation](audit/p11g.md#reserved-answers).
- Use [regional-6](ARCHITECTURE.md#national-household-contract) for new work. The previous regional-5 publisher, historical samples and direct pilot remain separate. Their signed rehearsal pins cannot admit the new format. No full historical catalogue migration. The frozen comparison still reproduces its disputed suggestion. The new worker withholds switching on both reviewed revisions. Missing units, conflicting demand terms and unresolved access remain held.
- Keep [release holds](audit/p11d.md#source-and-rights-review) in place. The historical joined edition goes stale 5 January 2027 UTC and strategy reviews end 1 February. Recheck deadlines independently. No production site, distribution permission, deployment, scheduling or household data service.

### Verification

At `d1ff67f` plus the final P11g changes, Node 26.15.1 check and coverage passed 1,558 tests, 98.90% lines and 96.64% branches. Readability clean. Eight seeded zones, full Chromium checks and [private replays](TESTING.md#private-replays) passed. All 20 former failures resolved in Node and Chromium. A clean production-only build repeated the portable journeys. [Acceptance evidence](audit/p11g.md#acceptance-review) records the independent targets, unchanged historical checksum, integration boundaries, review limits and skipped checks. Preserve ignored `.enket/p11f/` and `.enket/p11g/targets.json` for P12a.

## Next steps

**Complete P11h only.** Can a household trust the age of a comparison after a price change or failed refresh?

1. Start with [exit criteria](ROADMAP.md#p11h-repeatable-catalogue-updates), the [national contract](ARCHITECTURE.md#national-household-contract), [builder](src/national/build.ts), [static session](src/static.ts) and [historical commands](src/ingest/publish.ts). Baseline all four homes and release holds. Build two independently reviewed regional-6 editions without pinned sample or test dependencies. Require deterministic outputs, precise changes and durable withdrawal notices through partial retries.
2. Exercise operator commands and private diagnostics in isolated directories. Rehearse failed collection, expiry, monthly fallback and signed rollback with test authority. Measure review separately from engineering. Preserve manual approval and independent evidence deadlines.
3. Bound downloads, supersede stalls and test late replies, clock anomalies, rapid moves, active updates and stale offline edits. Recover the last compatible pair with its age. Show what changed across editions for all four households.
4. Report per-network denominators, unresolved sources, rights, attribution and next review dates. Propose minimum useful coverage for owner agreement. Run [required checks](TESTING.md#running-the-checks) and private replays with `audit/raw/discovery/`, `.enket/p8a3/`, `.enket/p10-workload/`, `.enket/p11c/`, `.enket/p11f/` and `.enket/p11g/`. Update the handover and commit verified milestones locally.

Stop before P12a. No website, prototype development, settlement expansion, real approvals, publication, scheduling or push.

> Complete Enket P11h. Read AGENTS.md, PROGRESS.md and ROADMAP.md. Build and verify repeatable national catalogue updates, recovery and per-network evidence. Verify and commit each milestone locally, update the handover, follow the exclusions in Next steps and stop before P12a.
