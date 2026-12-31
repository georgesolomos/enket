# Code review findings

31 December 2026 · Start with the [current frontend triage](20261231-frontend-triage.md) for the Svelte website. The [earlier frontend review](#p12b-frontend-review) covers the retired page. The [five earlier defects](#remediation-review-follow-ups) have separate triggers. See [implemented fixes](#review-reconciliation) before acting on a historical report.

## P12b frontend review

Historical findings for the retired page. The referenced files and page tests are available in Git at `6d7708f`. See [current checks](../TESTING.md#how-the-plan-comparison-check-works) for coverage after retirement.

- **R-24, R-03 page portion, Low 10.** The reviewed page uses the national worker for every price. Bands (`test/site/layout.spec.ts`) preserve tail rates, limits, held prices and visible units. Choice tests (`test/site/choices.spec.ts`) protect equipment, reward settings and vetoes. Break-even (`test/site/curve.spec.ts`) preserves the entire 1–2 kWh tie. Rendering (`test/site/bundle.test.ts`) distinguishes zero from sub-cent differences and escapes untrusted text. Keyboard and axe checks cover entry, results and lookup. No outbound links.
- **R-27 page portion.** [Independent projects](../TESTING.md#how-the-plan-comparison-check-works) replace the ordered page. The [inventory](../test/plan-comparison.md#other-scenario-groups) records changed expectations. A deliberate error in one phone expectation failed only that journey in a disposable clean copy.
- **Low 1 and remaining Low 2.** [Worker messages](../src/national/README.md#what-happens-if-an-update-stalls) support opaque correlation and safe stages. A failed refresh includes both transport and verification failures. Local edits (`test/site/offline.spec.ts`) can supersede a pending download. No new cache reuse. An explicit refresh still downloads unchanged files.
- **Separate work.** Low 9 (duplicate builds), Solar Sharer file placement and the type-aware lint trial remain maintenance items. The [next phase](../ROADMAP.md#p12-build-the-website) needs observation with people. No real distribution or live review.

## Remediation review follow-ups

All five cases reproduced at `ebfe20a` with synthetic inputs and temporary stores. The sequence accepted at `08b1e89` keeps these separate from P12b. Reproduce each failure before changing the affected path.

### Before carrying legacy records into another collection

1. **R-19 · Defect 1 · Can I still verify what the retailer removed?** A legacy retailer without `collection` can list a business ID in `withdrawn`. With one residential detail and `BIZ1@EME` present as `BUSINESS` and withdrawn, verification passed before refreshing another retailer. Afterwards [verification](../src/ingest/snapshot.ts) failed with `Invalid retained changes`. Apply the original retailer’s removal rules to both current and retained changes. The snapshot envelope stays at version 1 even for v2 collections. In the [archive tests](../test/integration/ingest/snapshot.test.ts), verify the original, an unrelated refresh and a failed retry. Preserve the original confirmation time and empty new deltas. Reject mismatched confirmation times for both formats and invalid v2 withdrawals and reclassifications. Check that the next successful listing replaces the retained state. Never rewrite the old evidence.

### Before relying on newly interpreted offers

2. **R-05 · Defect 2 · Can I decline VPP membership?** A scoped optional review survived four new obligations to remain enrolled, connect a battery to the VPP, stay a member or refrain from opting out. Add [all four examples](#r-05-regression-inputs) to the [VPP tests](../src/interpret/vpp.test.ts). Require `assumed-required` with and without a review and `review-contradicted` for the reviewed conflict. Keep genuine opt-outs, unrelated equipment requirements and the exact review scope intact. Verify the [control conflict](../test/integration/ingest/interpret.test.ts) for a household that refuses participation.
3. **R-20 · Defect 3 · Is my purchase rate fixed?** “Electricity rates follow wholesale spot prices” and “Electricity rates are estimates” left both prices published in either `terms` or `variation`. Test both fields in [interpretation](../src/interpret/rules.test.ts) and the [catalogue](../test/integration/ingest/catalogue.test.ts). Withhold affected imports as `wholesale` or `unresolved` with the source path. Retain independently supported feed-in rates. Check export-only language, both directions together and unrelated estimates such as annual consumption. Review any real changes against [primary evidence](../DECISIONS.md#evidence-and-corrections).

### At the next maintenance pass on each path

4. **R-17 · Defect 4 · Rejected editions.** A duplicate notice raised `Ambiguous regional history` but left three unreferenced objects. Check cross-network row and notice keys before the first write in [staging](../src/ingest/edition.ts). Keep independent validation on reopen. Extend the [collision tests](../src/ingest/edition.test.ts) to compare the object inventory, pointer and review state before and after rejection in empty and populated stores. Preserve valid digests and existing evidence. No automatic cleanup.
5. **R-25 · Defect 5 · Does the free window last all year?** A direct `recurringCosts(dodoControlledLoad, year(false), [], [])` [seasonal calculation](../src/home/season.ts) with no annual holds returned a 2027 total for controlled-load Dodo with no listed tier. The [household path](../src/home/recurring.ts) already withholds it. Add [boundary tests](../src/home/season.test.ts) for years ending on 30 June and 1 July 2027. Require `solar-sharer-end` when post-expiry free use depends on the missing tier. Preserve unused-window and sufficient-tier cases, seasonal examples and the existing household `controlled-load` hold.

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
| R-06, R-20 extraction, Low 5 | [Projection](../test/integration/ingest/catalogue.test.ts) screens both sides independently. [Windows](../src/interpret/bands.test.ts) reject repeated weekdays, invalid starts and null lists. Unknown clocks keep a lead and the [clock hold](../test/integration/audit/midday.test.ts). Missing Flow class cannot bypass its screen. [GloBird](../src/ingest/windows.test.ts) holds malformed decimals. [Radian](../src/ingest/radian.test.ts) rejects unsupported tails. [EVMax](../src/ingest/evmax.test.ts) retains hours with no valid date pair. The historical assumed Anytime unit and [exact fixed standing review](../test/integration/home/amber.test.ts) remain separate exceptions. |
| R-07, rest of R-20 | [Payer tests](../src/ingest/credits.test.ts) separate absent, invalid and zero prices, date pairs and duplicate scopes. A correction cannot transfer to a new scope. [Regional evidence](../src/ingest/regional.test.ts) follows the priced tier through normalisation. [Managed reports](../test/integration/ingest/managed.test.ts) join by scope and digest even after omissions. |
| R-08, R-17, R-18, Low 3 | [Regional packaging](../src/ingest/regional-release.test.ts) guards pilot collisions even though the current dated schema excludes SA. [Historical candidates](../src/ingest/candidate.test.ts) and [national editions](../src/ingest/edition.test.ts) reopen bounded canonical objects with fatal decoding. National uniqueness includes cross-network notices. [Rollback](../src/ingest/update.test.ts) intentionally requires fresh evidence, approval and preserved withdrawals. |
| R-09, R-10, R-22 plant | [Storage](../src/dispatch/storage.test.ts) preserves fractions internally and caps safe AC room. [Plant](../src/dispatch/flows.test.ts) rejects missing limits and conflicting modes. The [20:00 checkpoint](../test/integration/comparison/scenario.test.ts) now returns 14,384 whole Wh instead of 14,385 with the terminal test still failing at 16,385. |
| R-11, R-12, R-26, R-27 worker portion | [Recovery](../TESTING.md#worker-recovery) checks both runtimes on failed replacement, cancellation, offline edits and withdrawal. National workers use ESM. See [request handling](../src/national/worker.test.ts) and the national rule suites for rejection, clock, sort, discount and efficiency boundaries. Prototype checks remain below. |
| R-15 | [Daily strategies](../src/national/strategy.test.ts) label each routine individually. A feasible shift can rank despite a held unchanged routine. Paid top-ups use the night price. |
| R-16, R-25, Low 8 | [Historical boundaries](../src/home/README.md#historical-allowance-boundaries) distinguish missing tiers and unknown excess. [Regional ingestion](../test/integration/home/regions.test.ts) proves the smaller Dodo tier can reach annual comparison despite frozen adapter limits. [Circuit-specific successors](../src/home/rollover.test.ts) affect dated regulation only. Strategy names reject whitespace changes and line breaks. Observations require own keys. Direct calls respect zero caps and [truncated curves](../src/home/crossover.test.ts). |
| R-19, Low 4 | [Collection](../review/README.md#collection-and-retained-changes) bounds bytes, pages and retries, sorts by code unit and preserves last changes separately from new removals. [Writer tests](../src/ingest/store.test.ts) cover lock loss and read-only inventory additions. [CLI tests](../src/ingest/cli.test.ts) use isolated synthetic stores, including withdrawal, receipt replay and held publication. |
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
