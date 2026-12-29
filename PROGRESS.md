# Enket checkpoint · 29 December 2026

**[P11h rehearsed locally](audit/p11h.md#acceptance-review). Next is [P12a](ROADMAP.md#p12a-visual-comparison-and-approximate-costs).** After an interrupted refresh a household can still edit the last compatible comparison and see its age. In the invented reset the shifted day on Timed rises from $4.00 to $6.40 while Flat stays $5.20. The prior pin is marked replaced. A withdrawn star cannot return on a partial retry.

## Current implementation

- `db2db3a`, `4042120` and `4c1b18f` added [regional-6 staging and active changes](src/ingest/edition.ts), isolated the [signed writer](src/ingest/release.ts) and exercised the [manual national commands](review/README.md#national-edition-pass). `30ae632` bounded [worker refresh and recovery](src/national/README.md#what-happens-if-an-update-stalls). `3872f2a` closed quiet rebuild and UTF-8 gaps. The [private replay](audit/national/editions.mjs) keeps the historical join separate.
- Use the [national contract](ARCHITECTURE.md#national-household-contract). Twelve [independently checked examples](audit/p11h.md#regional-measures) support conditional actions across nine files, zero complete seasonal or yearly costs. The historical join's annual examples are outside this population. Never migrate prices, reviews or access automatically. Preserve ignored `.enket/p11f/` and `.enket/p11g/targets.json` for P12a.
- Keep [distribution holds](audit/p11d.md#source-and-rights-review). Check real selections before 5 January 2027 UTC, sooner if evidence changes. Strategy reviews expire 1 February. [Coverage proposals](audit/p11h.md#proposed-minimum-for-owner-agreement) await owner agreement before beta. The owner estimates about a minute for an assisted arithmetic check. Human evidence verification time through a reset is still unknown. Measure it separately at the next operator pass. No real approval or deployment.

### Verification

At `3872f2a` plus the final audit changes, Node 26.15.1 check and coverage passed 1,574 tests, 98.96% lines and 96.49% branches. Readability clean. Eight seeded zones, Chromium, clean production-only builds and [private replays](TESTING.md#national-updates) passed. See [acceptance](audit/p11h.md#acceptance-review) for timing, test boundaries, source limits and skipped checks. No annual accuracy claim.

## Next steps

**Complete P12a only.** When should a household buy, charge or sell, and how much confidence can it place in a small yearly difference?

1. Read the [exit criteria](ROADMAP.md#p12a-visual-comparison-and-approximate-costs) and [two separate $50 decisions](DECISIONS.md#approximate-yearly-costs). Baseline [national results](src/national/compare.ts), [recurring costs](src/national/recurring.ts), the four visits and independent [sample](audit/p11f.md#frozen-design). Identify gaps by group. Preserve exact access and evidence holds.
2. Return local time bands, seasonal changes, limits, excess, conditions and evidence gaps from the worker. Show how editing demand and solar assumptions reverses a choice. Keep useful actions visible when a yearly amount is held.
3. Compare simplified yearly costs with independently calculated detailed costs on matched dates, rates, flows, initial and final charge and eligibility. Report errors by group, investigate every choice reversal or error outside ±$50 and withhold unsupported estimates. Separately check configurable financial closeness on unrounded absolute differences strictly below $50 by default. Test both signs, equality, ties, held amounts, ordering, seasonal trade-offs and crossovers.
4. Recheck Node and Chromium, [required checks](TESTING.md#running-the-checks) and private evidence using `audit/raw/discovery/`, `.enket/p8a3/`, `.enket/p10-workload/`, `.enket/p11c/`, `.enket/p11f/` and `.enket/p11g/`. Record limits and hand over at P12a acceptance.

Stop before P12b. No frontend, prototype changes, retailer settlement expansion, real approvals, deployment, scheduling or push.

> Complete Enket P12a. Read AGENTS.md, PROGRESS.md and ROADMAP.md. Verify household actions, approximate annual costs and close comparisons against independent evidence. Verify and commit each milestone locally, update the handover and stop before P12b.
