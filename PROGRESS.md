# Enket checkpoint · 29 December 2026

**[P11h in progress](audit/p11h.md).** `db2db3a` introduced repeatable national staging, `4042120` isolated the signed writer. The [national commands](review/README.md#national-edition-pass) now verify active changes, retain withdrawals through retries, reject failed or expired updates and exercise signed recovery with temporary authority. No real activation. The owner estimates about a minute for an LLM-assisted arithmetic check. Human evidence review duration remains unmeasured.

At `4042120` plus operator changes Node check and coverage passed (1,568 tests, 98.91% lines, 96.54% branches), readability clean. Seed 47 passed in eight zones. Chromium passed on the writer extraction. The [operator tests](src/ingest/update.test.ts) cover signed transitions at the command boundary where writer, clocks, review pins and stored bytes interact.

## Current implementation

- `09e2e4a` introduced [reviewed mixed files](src/national/build.ts) and [scoped participation](src/interpret/participation-reviews.ts). `4ff6da1` added [physical limits, purchases and sales](src/national/README.md). `d1ff67f` connected the [national worker](src/national/worker.ts), [inspection and ranking](src/national/compare.ts) and [static transport](src/static.ts). The final P11g changes cover portability, exact daily order, current timers, isolated hourly components and [reserved validation](audit/p11g.md#reserved-answers).
- Use [regional-6](ARCHITECTURE.md#national-household-contract) for new work. The previous regional-5 publisher, historical samples and direct pilot remain separate. Their signed rehearsal pins cannot admit the new format. No full historical catalogue migration. The frozen comparison still reproduces its disputed suggestion. The new worker withholds switching on both reviewed revisions. Missing units, conflicting demand terms and unresolved access remain held.
- Keep [release holds](audit/p11d.md#source-and-rights-review) in place. The historical joined edition goes stale 5 January 2027 UTC and strategy reviews end 1 February. Recheck deadlines independently. No production site, distribution permission, deployment, scheduling or household data service.

### Verification

At `d1ff67f` plus the final P11g changes, Node 26.15.1 check and coverage passed 1,558 tests, 98.90% lines and 96.64% branches. Readability clean. Eight seeded zones, full Chromium checks and [private replays](TESTING.md#private-replays) passed. All 20 former failures resolved in Node and Chromium. A clean production-only build repeated the portable journeys. [Acceptance evidence](audit/p11g.md#acceptance-review) records the independent targets, unchanged historical checksum, integration boundaries, review limits and skipped checks. Preserve ignored `.enket/p11f/` and `.enket/p11g/targets.json` for P12a.

## Next steps

**Complete P11h only.** Can a household trust the age of a comparison after a price change or failed refresh?

1. Bound downloads, supersede stalls and test late replies, clock anomalies, rapid moves, active updates and stale offline edits. Recover the last compatible pair with its age. Show what changed across editions for all four households.
2. Report per-network denominators, unresolved sources, rights, attribution and next review dates. Propose minimum useful coverage for owner agreement. Run [required checks](TESTING.md#running-the-checks) and private replays with `audit/raw/discovery/`, `.enket/p8a3/`, `.enket/p10-workload/`, `.enket/p11c/`, `.enket/p11f/` and `.enket/p11g/`. Update the handover and commit verified milestones locally.

Stop before P12a. No website, prototype development, settlement expansion, real approvals, publication, scheduling or push.

> Complete Enket P11h. Read AGENTS.md, PROGRESS.md and ROADMAP.md. Build and verify repeatable national catalogue updates, recovery and per-network evidence. Verify and commit each milestone locally, update the handover, follow the exclusions in Next steps and stop before P12a.
