# Enket checkpoint · 29 December 2026

**[P11h in progress](audit/p11h.md).** From `31e724b`, [private staging and changes](src/ingest/edition.ts) now rebuild two independently committed example projections and reject missing withdrawals. Node 26 check and coverage passed (98.91% lines, 96.54% branches), readability clean. No activation. Owner estimates about a minute for an LLM-assisted arithmetic check. Source review time remains unmeasured.

After `db2db3a`, the [shared signed writer](src/ingest/release.ts) is isolated from historical pins. The historical wrapper retains the same commitments. Verified the extraction with the existing [publication workflow](src/ingest/publication.test.ts) covering signature, clock, rights, interrupted copying and rollback together. Full check, coverage (1,561 tests), readability and Chromium passed. Connect national review in the next milestone.

## Current implementation

- `09e2e4a` introduced [reviewed mixed files](src/national/build.ts) and [scoped participation](src/interpret/participation-reviews.ts). `4ff6da1` added [physical limits, purchases and sales](src/national/README.md). `d1ff67f` connected the [national worker](src/national/worker.ts), [inspection and ranking](src/national/compare.ts) and [static transport](src/static.ts). The final P11g changes cover portability, exact daily order, current timers, isolated hourly components and [reserved validation](audit/p11g.md#reserved-answers).
- Use [regional-6](ARCHITECTURE.md#national-household-contract) for new work. The previous regional-5 publisher, historical samples and direct pilot remain separate. Their signed rehearsal pins cannot admit the new format. No full historical catalogue migration. The frozen comparison still reproduces its disputed suggestion. The new worker withholds switching on both reviewed revisions. Missing units, conflicting demand terms and unresolved access remain held.
- Keep [release holds](audit/p11d.md#source-and-rights-review) in place. The historical joined edition goes stale 5 January 2027 UTC and strategy reviews end 1 February. Recheck deadlines independently. No production site, distribution permission, deployment, scheduling or household data service.

### Verification

At `d1ff67f` plus the final P11g changes, Node 26.15.1 check and coverage passed 1,558 tests, 98.90% lines and 96.64% branches. Readability clean. Eight seeded zones, full Chromium checks and [private replays](TESTING.md#private-replays) passed. All 20 former failures resolved in Node and Chromium. A clean production-only build repeated the portable journeys. [Acceptance evidence](audit/p11g.md#acceptance-review) records the independent targets, unchanged historical checksum, integration boundaries, review limits and skipped checks. Preserve ignored `.enket/p11f/` and `.enket/p11g/targets.json` for P12a.

## Next steps

**Complete P11h only.** Can a household trust the age of a comparison after a price change or failed refresh?

1. Staging and diff verified. Recheck [exit criteria](ROADMAP.md#p11h-repeatable-catalogue-updates), the [national contract](ARCHITECTURE.md#national-household-contract), [builder](src/national/build.ts), [static session](src/static.ts) and [historical commands](src/ingest/publish.ts). Connect the new stages to an independent snapshot review and signed transitions. Preserve notices at activation too.
2. Exercise operator commands and private diagnostics in isolated directories. Rehearse failed collection, expiry, monthly fallback and signed rollback with test authority. Measure review separately from engineering. Preserve manual approval and independent evidence deadlines.
3. Bound downloads, supersede stalls and test late replies, clock anomalies, rapid moves, active updates and stale offline edits. Recover the last compatible pair with its age. Show what changed across editions for all four households.
4. Report per-network denominators, unresolved sources, rights, attribution and next review dates. Propose minimum useful coverage for owner agreement. Run [required checks](TESTING.md#running-the-checks) and private replays with `audit/raw/discovery/`, `.enket/p8a3/`, `.enket/p10-workload/`, `.enket/p11c/`, `.enket/p11f/` and `.enket/p11g/`. Update the handover and commit verified milestones locally.

Stop before P12a. No website, prototype development, settlement expansion, real approvals, publication, scheduling or push.

> Complete Enket P11h. Read AGENTS.md, PROGRESS.md and ROADMAP.md. Build and verify repeatable national catalogue updates, recovery and per-network evidence. Verify and commit each milestone locally, update the handover, follow the exclusions in Next steps and stop before P12a.
