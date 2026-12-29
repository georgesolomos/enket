# Enket checkpoint · 29 December 2026

**[P11h rehearsed locally](audit/p11h.md#acceptance-review). [Pre-P12 remediation](audit/pre-p12-remediation.md) proposed.** The planning review found that a plan requiring battery use can win when the entire battery is reserved. Sorting tied costs can change the pick and chart pair. The [other findings](audit/pre-p12-remediation.md#what-i-checked) include timer errors and editions that fail to reopen. No fixes implemented yet.

## Current implementation

- `db2db3a`, `4042120` and `4c1b18f` added [regional-6 staging and active changes](src/ingest/edition.ts), isolated the [signed writer](src/ingest/release.ts) and exercised the [manual national commands](review/README.md#national-edition-pass). `30ae632` bounded [worker refresh and recovery](src/national/README.md#what-happens-if-an-update-stalls). `3872f2a` closed quiet rebuild and UTF-8 gaps. The [private replay](audit/national/editions.mjs) keeps the historical join separate.
- Use the [national contract](ARCHITECTURE.md#national-household-contract). Twelve [independently checked examples](audit/p11h.md#regional-measures) support conditional actions across nine files, zero complete seasonal or yearly costs. The historical join's annual examples are outside this population. Never migrate prices, reviews or access automatically. Preserve ignored `.enket/p11f/` and `.enket/p11g/targets.json` for P12a.
- Keep [distribution holds](audit/p11d.md#source-and-rights-review). Check real selections before 5 January 2027 UTC, sooner if evidence changes. Strategy reviews expire 1 February. [Coverage proposals](audit/p11h.md#proposed-minimum-for-owner-agreement) await owner agreement before beta. The owner estimates about a minute for an assisted arithmetic check. Human evidence verification time through a reset is still unknown. Measure it separately at the next operator pass. No real approval or deployment.

### Verification

At `15fb21b`, 96 focused Node 26.15.1 tests passed alongside separate [synthetic probes](audit/pre-p12-remediation.md#what-i-checked) that exposed missing cases. This was a documentation review. The supplied `audit/20261229-neon-codebase-review.md` remains untracked. The plan includes the findings needed to start without it.

At `3872f2a` plus the final audit changes, Node 26.15.1 check and coverage passed 1,574 tests, 98.96% lines and 96.49% branches. Readability clean. Eight seeded zones, Chromium, clean production-only builds and [private replays](TESTING.md#national-updates) passed. See [acceptance](audit/p11h.md#acceptance-review) for timing, test boundaries, source limits and skipped checks. No annual accuracy claim.

## Next steps

**Recommended next assignment · [Pre-P12 milestones 1–4](audit/pre-p12-remediation.md#before-p12a).** Can a household rely on its shortlist and charging time after an edit or interrupted update?

1. Start with [failed refresh parity](test/static-refresh.mjs). Prove rejection, recovery, cancellation and privacy in Node and Chromium.
2. Reproduce the [selection failures](src/national/compare.ts), then fix reserve handling, cost ordering, tie intervals and per-routine holds. Check all four first visits.
3. Verify [timers](src/national/timer.ts) against minute arithmetic. Keep seasonal listings separate from reviewed entitlements. Resolve compulsory VPP wording and make [edition staging](src/ingest/edition.ts) agree with reopening.
4. Run the [planned checks](audit/pre-p12-remediation.md#verification-and-handover) including [national replays](TESTING.md#national-comparison-and-validation) using `audit/raw/discovery/`, `.enket/p8a3/`, `.enket/p10-workload/`, `.enket/p11c/`, `.enket/p11f/` and `.enket/p11g/`. Preserve the [independent sample](audit/p11f.md#frozen-design). Identify which [later fixes](audit/pre-p12-remediation.md#before-relying-on-the-affected-path) are needed for the [two $50 checks](DECISIONS.md#approximate-yearly-costs).

Stop before [P12a](ROADMAP.md#p12a-visual-comparison-and-approximate-costs). No prototype changes, broad historical refactor, settlement expansion, real approvals, deployment, scheduling or push.

> Complete milestones 1–4 of audit/pre-p12-remediation.md. Read AGENTS.md, PROGRESS.md and ROADMAP.md. Verify and commit each milestone locally, update the handover with remaining dependencies and stop before P12a.
