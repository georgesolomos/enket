# Enket checkpoint · 29 December 2026

**[Pre-P12 milestone 1](audit/pre-p12-remediation.md#1-prove-recovery-in-both-runtimes) in progress.** The national worker now validates a whole message before a download and rejects bad edits even on unavailable routes and slow clocks. The [audit](audit/pre-p12-remediation.md#what-i-checked) findings on recommendations, timers and editions remain open.

## Current implementation

- `db2db3a`, `4042120` and `4c1b18f` added [regional-6 staging and active changes](src/ingest/edition.ts), isolated the [signed writer](src/ingest/release.ts) and exercised the [manual national commands](review/README.md#national-edition-pass). `30ae632` bounded [worker refresh and recovery](src/national/README.md#what-happens-if-an-update-stalls). `3872f2a` closed quiet rebuild and UTF-8 gaps. The [private replay](audit/national/editions.mjs) keeps the historical join separate.
- Use the [national contract](ARCHITECTURE.md#national-household-contract). Twelve [independently checked examples](audit/p11h.md#regional-measures) support conditional actions across nine files, zero complete seasonal or yearly costs. The historical join's annual examples are outside this population. Never migrate prices, reviews or access automatically. Preserve ignored `.enket/p11f/` and `.enket/p11g/targets.json` for P12a.
- Keep [distribution holds](audit/p11d.md#source-and-rights-review). Check real selections before 5 January 2027 UTC, sooner if evidence changes. Strategy reviews expire 1 February. [Coverage proposals](audit/p11h.md#proposed-minimum-for-owner-agreement) await owner agreement before beta. The owner estimates about a minute for an assisted arithmetic check. Human evidence verification time through a reset is still unknown. Measure it separately at the next operator pass. No real approval or deployment.

### Verification

On `10b293a` the original 96 focused tests and browser suite passed. Probes showed that the browser harness skipped a deliberately accepting Node refresh and could not load an ESM export. The string `"false"` triggered a download. Two invalid reserve edits returned null results instead of failing.

With the [worker input fixes](src/national/worker.test.ts), Node 26.15.1 check and coverage passed 1,596 tests, 99.03% lines and 96.55% branches. Readability and the existing Chromium suite passed. [Static tests](src/static.test.ts) protect invalid held edits. [Regional tests](src/national/regions.test.ts) check specific errors after digest replacement. The frozen draw matched. The original supplied review remains untracked.

## Next steps

Complete only [milestone 1](audit/pre-p12-remediation.md#1-prove-recovery-in-both-runtimes). Start with [static visits](test/static-refresh.mjs). Run Node independently and match the failed operation, load ESM correctly, close workers and demonstrate one-sided detection. Verify malformed inputs, cancellation, retention, all four homes, withdrawal and recovery in Chromium. Repeat [checks and national replays](TESTING.md#national-comparison-and-validation), clean production builds and seeded zones. Preserve private archives. Stop before milestone 2. No tariff, frontend, publication or deployment work.

> Finish pre-P12 milestone 1 from PROGRESS.md and audit/pre-p12-remediation.md. Verify and commit each completed change locally, update the handover and stop before milestone 2. Do not push.
