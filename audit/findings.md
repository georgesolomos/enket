# Code review findings

31 December 2026 · The [frontend triage](20261231-frontend-triage.md) describes the Svelte site at `34b2185`. The [nine corrections and local checks](#frontend) are integrated. The [earlier frontend review](#p12b-frontend-review) covers the retired page.

**Follow-up after P13d**

- **C1.** Screen-reader announcements still need a listening check.
  The [feedback decision](../ROADMAP.md#household-observation) supersedes
  the proposed household sessions.
- **A13.** Bill focus is fixed. Keep selection persistence unchanged
  unless feedback warrants revisiting it.
- **B1.** [Check labels against the actual catalogue](../review/release-readiness.md#household-acceptance)
  before activation.

Keep [optional work](../ROADMAP.md#p12c-correct-the-frontend) separate.
See [combined results](#combined-verification) for coverage
and release isolation (E1–E3).

## Combined verification

At `ece7eb2`, all three streams passed together. The 2,076 Node tests,
116 built site cases, 482 Storybook cases plus setup, and 24 private
Node output comparisons passed. Release isolation excluded fixtures,
Storybook, and private inputs. Engine coverage was 99.57% of lines and
96.74% of branches.
[Separate site TypeScript coverage](20261231-frontend-triage.md#verification-and-gaps)
was 90.31% and 88.66%, excluding Svelte and browser execution.

### Frontend

[All nine P12c corrections](../ROADMAP.md#p12c-correct-the-frontend) passed
locally. Verified the four homes offline on desktop and emulated phone,
including keyboard, touch, focus, and 320 px reflow. Keep the
remaining findings separate from completed fixes.

### Catalogue

The [31 December source check](national/20261231-sources.md)
covered 76 endpoints. The catalogue stream fixed retained withdrawals,
contradictory VPP requirements, and unsupported import estimates.
The historical replays preserved the independent expectations.

### Release readiness

At `f4fee91`, key collisions and oversized editions were rejected before
storage. [Release review](../review/release-readiness.md) remains separate.

## P12b frontend review

Historical findings for the retired page. The referenced files and page tests are available in Git at `6d7708f`. See [current checks](../TESTING.md#how-the-plan-comparison-check-works) for coverage after retirement.

- **R-24, R-03 page portion, Low 10.** The reviewed page uses the national worker for every price. Bands (`test/site/layout.spec.ts`) preserve tail rates, limits, held prices and visible units. Choice tests (`test/site/choices.spec.ts`) protect equipment, reward settings and vetoes. Break-even (`test/site/curve.spec.ts`) preserves the entire 1–2 kWh tie. Rendering (`test/site/bundle.test.ts`) distinguishes zero from sub-cent differences and escapes untrusted text. Keyboard and axe checks cover entry, results and lookup. No outbound links.
- **R-27 page portion.** [Independent projects](../TESTING.md#how-the-plan-comparison-check-works) replace the ordered page. The [inventory](../test/plan-comparison.md#other-scenario-groups) records changed expectations. A deliberate error in one phone expectation failed only that journey in a disposable clean copy.
- **Low 1 and remaining Low 2.** [Worker messages](../src/national/README.md#what-happens-if-an-update-stalls) support opaque correlation and safe stages. A failed refresh includes both transport and verification failures. Local edits (`test/site/offline.spec.ts`) can supersede a pending download. No new cache reuse. An explicit refresh still downloads unchanged files.
- **Separate work.** Low 9 (duplicate builds), Solar Sharer file placement and the type-aware lint trial remain maintenance items. The [next phase](../ROADMAP.md#p12-build-the-website) needs observation with people. No real distribution or live review.

## Remediation review follow-ups

All five cases reproduced at `ebfe20a` with synthetic inputs and temporary stores. Four fixes reached `main` in the [integration](#combined-verification). **Only R-25 remains open**, at the next seasonal maintenance pass.

### Before carrying legacy records into another collection

1. **R-19 fixed in `393f6cd`.** [Verification](../src/ingest/snapshot.ts) applies the original retailer’s removal rules to current and retained changes. A legacy withdrawal can include a move to business. A v2 collection distinguishes reclassification from absence. The [archive cases](../test/integration/ingest/snapshot.test.ts) cover omission, failed retry, the original confirmation time, invalid v2 removals, and replacement on success. Old evidence stays intact.

### Before relying on newly interpreted offers

2. **R-05 fixed in `6c153a1`.** The [four obligations](#r-05-regression-inputs) now yield `assumed-required` and contradict a scoped optional review. [VPP tests](../src/interpret/vpp.test.ts) distinguish opt-outs and unrelated duties. [Refusing control](../test/integration/ingest/interpret.test.ts) exposes the conflict. Wording checks still need human review.
3. **R-20 fixed in `a17acf4`.** “Electricity rates follow wholesale spot prices” and “Electricity rates are estimates” now withhold imports in either `terms` or `variation`. [Interpretation](../src/interpret/rules.test.ts) retains the source path. [Both catalogue families](../test/integration/ingest/catalogue.test.ts) keep independent feed-in rates. Check changed wording against [primary evidence](../DECISIONS.md#evidence-and-corrections).

### At the next maintenance pass on each path

4. **R-17 fixed in `f4fee91`.** [Staging](../src/ingest/edition.ts) checks cross-network history keys and encoded sizes before writing. [Collision tests](../src/ingest/edition.test.ts) preserve objects, pointers, and review state in empty and populated stores. Reopening rejects independently stored conflicts. Retain evidence after interrupted writes.
5. **R-25 open · Does the free window last all year?** A direct `recurringCosts(dodoControlledLoad, year(false), [], [])` [seasonal calculation](../src/home/season.ts) with no annual holds returned a 2027 total for controlled-load Dodo with no listed tier. The [household path](../src/home/recurring.ts) already withholds it. Add [boundary tests](../src/home/season.test.ts) for years ending on 30 June and 1 July 2027. Require `solar-sharer-end` when post-expiry free use depends on the missing tier. Preserve unused-window and sufficient-tier cases, seasonal examples and the existing household `controlled-load` hold.

### Verification

For each change, turn the probe into a failing test first. Follow [the check matrix](../TESTING.md#running-the-checks), including the relevant private replay and independent expected results. Compare the historical outputs for 1–3 and 5 and both national edition digests for 4. Expand process-level [CLI checks](../src/ingest/cli.test.ts) when changing the affected commands.

### R-05 regression inputs

In [classifyVpp](../src/interpret/vpp.ts), pass each statement at `/terms` with `{ reason: 'opt' }` and again with a null review. The reviewed cases returned manual optional participation without a contradiction. Unreviewed cases already defaulted to required.

- “VPP add-on is available. Customers must remain enrolled in the VPP.”
- “VPP add-on is available. You must connect your battery to our VPP.”
- “VPP add-on is optional. You must not opt out of the VPP.”
- “VPP add-on is available; you are required to remain a VPP member.”

## Review reconciliation

R-01–R-27 and Low 1–10 retain the original IDs. The first review covered `15fb21b`. Milestones 1–4 landed by `3516c09`, milestone 5 in `c6edfd1` and milestone 6 in `ebfe20a`. The table covers the implemented portions. The five exceptions above remain open. The original reports and proposed sequence are available in Git.

```sh
git show 3a0f590:audit/20261229-neon-codebase-review.md
git show f78fb82:audit/20261229-neon-codebase-remediation-review.md
git show 08b1e89:audit/pre-p12-remediation.md
```

| Review | Disposition and evidence |
| --- | --- |
| R-01, R-02, R-14 | [Access](../src/national/access.test.ts) and [selection](../src/national/compare.test.ts) use resolved reserve and physical limits. Excluded prices cannot sort, win or enter a pair. Ties are stable. Retained keys stay inspectable. Exact comparable pins can be references without becoming switching choices. A stored-solar model alone cannot require ownership of panels. |
| R-03 | [National curves](../src/national/crossover.test.ts) distinguish touches, isolated crossings and tie intervals. The retired page displayed both bounds in `site/charts.ts` at `6d7708f`. Denominator optimisation remains optional pending measurement. |
| R-04, R-13, R-23 local window | [Timers](../src/national/timer.test.ts) use actual overlaps and preserve endpoint dates. Keep the documented no-grid-refill assumption during real surplus. [Validated terms](../src/national/terms.ts) constrain the seasonal Victorian listing separately from the local entitlement. A constant 11 am AEST start would lose a verified season. |
| R-05, R-20 overlapping leads | [VPP tests](../src/interpret/vpp.test.ts) distinguish optional and compulsory participation, including follow-up obligations. [Claims](../src/interpret/rules.test.ts) preserve simultaneous event and export evidence. Wording remains a review aid. |
| R-06, R-20 extraction, Low 5 | [Projection](../test/integration/ingest/catalogue.test.ts) screens both sides independently. [Windows](../src/interpret/bands.test.ts) reject repeated weekdays, invalid starts and null lists. Unknown clocks keep a lead and the [clock hold](../test/integration/audit/midday.test.ts). Missing Flow class cannot bypass its screen. [GloBird](../src/ingest/windows.test.ts) holds malformed decimals. [Radian](../src/ingest/radian.test.ts) rejects unsupported tails. [EVMax](../src/ingest/evmax.test.ts) retains hours with no valid date pair. The historical assumed Anytime unit and [exact fixed standing review](../test/integration/offers/amber.test.ts) remain separate exceptions. |
| R-07, rest of R-20 | [Payer tests](../src/ingest/credits.test.ts) separate absent, invalid and zero prices, date pairs and duplicate scopes. A correction cannot transfer to a new scope. [Regional evidence](../src/ingest/regional.test.ts) follows the priced tier through normalisation. [Managed reports](../test/integration/ingest/managed.test.ts) join by scope and digest even after omissions. |
| R-08, R-17, R-18, Low 3 | [Regional packaging](../src/ingest/regional-release.test.ts) guards pilot collisions even though the current dated schema excludes SA. [Historical candidates](../src/ingest/candidate.test.ts) and [national editions](../src/ingest/edition.test.ts) reopen bounded canonical objects with fatal decoding. National uniqueness includes cross-network notices. [Rollback](../src/ingest/update.test.ts) intentionally requires fresh evidence, approval and preserved withdrawals. |
| R-09, R-10, R-22 plant | [Storage](../src/dispatch/storage.test.ts) preserves fractions internally and caps safe AC room. [Plant](../src/dispatch/flows.test.ts) rejects missing limits and conflicting modes. The [20:00 checkpoint](../test/integration/comparison/scenario.test.ts) now returns 14,384 whole Wh instead of 14,385 with the terminal test still failing at 16,385. |
| R-11, R-12, R-26, R-27 worker portion | [Recovery](../TESTING.md#worker-recovery) checks both runtimes on failed replacement, cancellation, offline edits and withdrawal. National workers use ESM. See [request handling](../src/national/worker.test.ts) and the national rule suites for rejection, clock, sort, discount and efficiency boundaries. Prototype checks remain below. |
| R-15 | [Daily strategies](../src/national/strategy.test.ts) label each routine individually. A feasible shift can rank despite a held unchanged routine. Paid top-ups use the night price. |
| R-16, R-25, Low 8 | [Historical boundaries](../src/home/regional.md#historical-allowance-boundaries) distinguish missing tiers and unknown excess. [Regional ingestion](../test/integration/home/regions.test.ts) proves the smaller Dodo tier can reach annual comparison despite frozen adapter limits. [Circuit-specific successors](../src/home/rollover.test.ts) affect dated regulation only. Strategy names reject whitespace changes and line breaks. Observations require own keys. Direct calls respect zero caps and [truncated curves](../src/home/crossover.test.ts). |
| R-19, Low 4 | [Collection](../review/collector.md#collection-and-retained-changes) bounds bytes, pages and retries, sorts by code unit and preserves last changes separately from new removals. [Writer tests](../src/ingest/store.test.ts) cover lock loss and read-only inventory additions. [CLI tests](../src/ingest/cli.test.ts) use isolated synthetic stores, including withdrawal, receipt replay and held publication. |
| R-21, rest of R-22, R-23, Low 6–7 | [Flat component checks](../test/integration/components/flat.test.ts) hold invalid traces, instants and registers. [Schedules](../src/billing/schedule.test.ts) clear blocked sides and split inclusive full-day wraps. [Opportunity comparison](../src/opportunities/compare.test.ts) distinguishes zero from unknown. Benefit exclusions include exact and descendant paths. Empty metering stays held without evidence of free service. [Havana](../src/billing/clock.test.ts) covers 23 and 25 hours and rejects a partial day. [Terminal prices](../src/comparison/scenarios.test.ts) and [private files](../src/report/files.test.ts) reject unsupported precision, width and text. |

## Synthetic failures at `15fb21b`

Use these inputs to explain why the regression checks exist. They measure neither prevalence nor retailer terms.

| Finding | Observed at the baseline | Why it matters |
| --- | --- | --- |
| R-02 | A 1.5 kWh battery with no reserve entry resolved to 1.5 kWh reserved. An offer requiring grid charging and stored sales won the annual pick. Entering that same reserve explicitly excluded it. | The household can be invited to check a plan it cannot use. |
| R-01, R-14 | A cheap plan requiring solar sorted first for a home without panels on all three cost views. The actual pick remained valid. With three equal plans supplied as Z, A, B, changing annual sort to name changed the pick from Z to A and the automatic pair from Z/A to A/B. | A held price influences display. Separately, a display preference changes the decision on ties. |
| R-03 | The review's two tiers returned no crossing up to 16.5 kWh. With supply of $1.00 and $1.10, the first 1 kWh pays 10¢ and 20¢ respectively. Both pay 10¢ for the next kWh, then 5¢ and 10¢. | A leads below 1 kWh, both tie through 2 kWh, then B leads. One crossing point would hide part of that answer. |
| R-04, R-15 | For Eucla on 12 January 2027, 10:45–13:45 local returned 7.5 kWh of house load and 4.5 kWh of noon charging room. A separate 1 kW import example labelled the day held while a shift cost $4.80 and spare solar $3.234. | Both the house and noon calculations miss 15 minutes. In the second, shifting can make an infeasible routine feasible. |
| R-05–R-07 | “VPP add-on participation is mandatory” and “Customers must join a VPP add-on” were classified optional. Free 4 and Anytime retained purchases and listed credits after both directions were classified wholesale. A malformed retailer price and partial government dates became null fields. | Interpretation can lose an obligation or a reason to withhold a price. These adapters do not directly supply the national worker. |
| R-09, R-10 | Charging 1 Wh at 0.999999999999 from 16,384 Wh displayed 16,385 Wh but failed that minimum. A negative discharge increased storage. The smallest positive charge efficiency gave infinite room. | Exact terminal logic survived. The displayed balance and downstream whole-Wh checkpoint can disagree with it. |
| R-17 | Staging returned an ID both for an oversized snapshot and for a row repeated as a notice in another network. Reopening rejected each. | The build command can claim success prematurely. The later validation guard worked. |
