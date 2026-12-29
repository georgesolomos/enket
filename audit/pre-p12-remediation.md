# Pre-P12 remediation plan

**29 December 2026 · Original plan for `15fb21b` · [Milestones 1–6 verified locally](#review-reconciliation)**

Can a household trust the first plan it sees, the hours it can use and the result it gets after a failed update? **Repair those decisions before P12a builds on them.** Start with the worker tests, then address recommendations, timers and the inputs to a national edition. Keep historical fixes separate and require them before relying on the affected comparison or evidence. Carry prototype lessons into the replacement site.

R-01 through R-27 and Low 1 through 10 refer to the supplied `audit/20261229-neon-codebase-review.md`, in its original order. This plan revises the suggested sequence using the [national contract](../ARCHITECTURE.md#national-household-contract) and [delivery criteria](../ROADMAP.md#phases-and-completion-criteria). It changes no offer, approval, calculation or owner commitment.

## What I checked

I ran 96 existing tests on Node 26.15.1. All passed. I also ran disposable probes with the [national fixtures](../test/fixtures/national.ts), [pilot fixtures](../test/fixtures/pilot.ts) and temporary edition stores. These results describe synthetic cases. They establish neither the prevalence of a defect nor a new fact about a retailer.

| Finding | Observed at the baseline | Why it matters |
| --- | --- | --- |
| R-02 | A 1.5 kWh battery with no reserve entry resolved to 1.5 kWh reserved. An offer requiring grid charging and stored sales won the annual pick. Entering that same reserve explicitly excluded it. | The household can be invited to check a plan it cannot use. |
| R-01, R-14 | A cheap plan requiring solar sorted first for a home without panels on all three cost views. The actual pick remained valid. With three equal plans supplied as Z, A, B, changing annual sort to name changed the pick from Z to A and the automatic pair from Z/A to A/B. | A held price influences display. Separately, a display preference changes the decision on ties. |
| R-03 | The review's two tiers returned no crossing up to 16.5 kWh. With supply of $1.00 and $1.10, the first 1 kWh pays 10¢ and 20¢ respectively. Both pay 10¢ for the next kWh, then 5¢ and 10¢. | A leads below 1 kWh, both tie through 2 kWh, then B leads. One crossing point would hide part of that answer. |
| R-04, R-15 | For Eucla on 12 January 2027, 10:45–13:45 local returned 7.5 kWh of house load and 4.5 kWh of noon charging room. A separate 1 kW import example labelled the day held while a shift cost $4.80 and spare solar $3.234. | Both the house and noon calculations miss 15 minutes. In the second, shifting can make an infeasible routine feasible. |
| R-05–R-07 | Both compulsory add-on sentences were classified optional. Free 4 and Anytime retained purchases and listed credits after both directions were classified wholesale. A malformed retailer price and partial government dates became null fields. | Interpretation can lose an obligation or a reason to withhold a price. These adapters do not directly supply the national worker. |
| R-09, R-10 | Charging 1 Wh at 0.999999999999 from 16,384 Wh displayed 16,385 Wh but failed that minimum. A negative discharge increased storage. The smallest positive charge efficiency gave infinite room. | Exact terminal logic survived. The displayed balance and downstream whole-Wh checkpoint can disagree with it. |
| R-17 | Staging returned an ID both for an oversized snapshot and for a row repeated as a notice in another network. Reopening rejected each. | The build command can claim success prematurely. The later validation guard worked. |

Repeat the existing tests with the following command. The probes describe the original defects. See the [reconciliation](#review-reconciliation) for regression coverage.

```sh
mise exec -- node --test "src/national/*.test.ts" \
  src/ingest/credits.test.ts src/ingest/edition.test.ts src/ingest/regional-release.test.ts \
  src/dispatch/storage.test.ts src/interpret/vpp.test.ts src/static.test.ts \
  src/home/snapshot.test.ts test/integration/ingest/catalogue.test.ts
```

The other items below are code-review findings, contract questions or test proposals. Reproduce the reachable failure first. The review's full-suite and coverage figures are historical. This pass did not run Chromium, private replays or a live tariff review.

## Before P12a

Complete these four milestones in order. Keep each independently verifiable change in its own local commit. Start each with a failing example where practical and record the household outcome before and after.

### 1. Prove recovery in both runtimes

**R-11, R-12, R-26, R-27 · Can I still edit my last comparison?**

- [Static visits](../test/static-refresh.mjs) currently skip Node when Chromium reports failure. Exercise Node independently on the same response sequence, including missing or invalid replacements. Assert the expected failure at the right operation. A failed worker reply can also mean comparison failed after a successful fetch. Follow rejection with an offline edit and compare the retained snapshot, age, choices and amounts. Demonstrate the harness detects a one-sided acceptance.
- The harness currently loads the [national ESM bundle](../test/bundle.ts) as a classic worker. The current output happens to run. Use module workers for national ESM and preserve classic fixture workers. Clear timers on success and error, terminate workers and revoke blob URLs at teardown. Keep diagnostics synthetic and out of household replies.
- Exercise [worker](../src/national/worker.ts) requests before load, malformed envelopes and invalid inputs, including unavailable routes and clocks behind generation. Check only the agreed failure shape leaves the worker. Cancel a stalled refresh with both a move and an offline edit. In [reset](../test/reset.mjs), release the old request and complete another identifiable round trip before counting replies.
- Cover malformed JSON, malformed bytes, non-200 responses, noncanonical content, unexpected keys and wrong scope with specific rejection assertions. Reuse the [existing pointer checks](../src/home/snapshot.test.ts) for downgrade, conflicting sequence and broken links. Add national integration cases where the wiring differs.

**Exit** · The old comparison survives interruption, the next valid update takes effect, and a verified withdrawal stays gone. No late reply, household data in requests or errors, or network call on offline edits.

### 2. Keep eligibility and prices consistent

**R-01, R-02, R-03, R-14, R-15, R-26 · Which plans fit my equipment and when does the lead change?**

- Give [access](../src/national/access.ts) the same resolved settings as [energy balance](../src/national/day.ts). Compare omitted and explicit reserves at 1.5, 2 and 2.01 kWh. Test zero inverter, zero imports, zero exports and each veto separately. A stored-solar illustration cannot establish a contractual solar requirement. Preserve the distinction between absent equipment, no modelled surplus and unknown permission.
- In [comparison](../src/national/compare.ts), hold equipment-dependent annual and seasonal nets and exclude their hidden values from price sorts, savings, picks and curves. Preserve other hold reasons, useful actions and independent seasonal examples under annual-only holds. Keep the exact pin first. Test all five sorts, equal prices, missing prices and reordered input. Resolve equal costs by retailer, name and exact key. Compute picks and default pairs independently of display order, following the [sort guidance](../design/README.md#why-these-plans-appear-by-default).
- Keep filtered stars and kept keys inspectable through retention metadata. Neither overrides a filter or veto. Document which list the UI renders. For an explicit reference pair, allow an otherwise comparable closed or disputed current plan for inspection only if the same cost and permission checks support the comparison. Test it separately from an alternative, a refusal, an expired pin and controlled load. Never relax switching rules to enable a chart.
- In [crossovers](../src/national/crossover.ts), compare the leaders on either side of a run of ties. Preserve both bounds of a tie interval for P12a, distinguish a touch from a reversal and retain isolated crossings. Test the worked pair above, swapped order, endpoint and all-range ties, multiple changes, zero exports and missing credit. Optimise denominator growth separately only if measured and exact results stay identical.
- In [strategy examples](../src/national/strategy.ts), label each feasible routine and its own hold. Keep a valid shifted price in its own daily order. Correct the shoulder comment to match [overnight refilling](../src/national/purchases.ts). Test strict equality and either side of both efficiency thresholds, absent supply, payment conditions, controlled load and offer expiry.

**Exit** · An impossible plan cannot win by default. Changing only the sort cannot change a pick or pair. Editing a physical limit can change a choice, with independent arithmetic explaining why.

### 3. Account for every minute of the timer

**R-04, R-13, R-23 clock portion, R-26 · What should I set on my charger?**

- Replace the half-hour walk in [timer](../src/national/timer.ts) with exact overlap of the contract window, local load and solar bands and timer start. Count the house over the full window first. In the Eucla example, 3 kW × 2.75 h gives 8.25 kWh for the house and 3 kW × 1.75 h gives 5.25 kWh of noon room.
- Adding 0.1 kW of panels cut useful input from about 13.30 to 9.045 kWh in the 10:00–14:00 probe with 3 kW heating and 1 kWh/kW daily yield. The [historical day](../src/home/day.ts) deliberately avoids grid refill during surplus. Retain that assumption pending evidence and model which hours actually have surplus. Test zero and small PV, summer and winter shoulders and an hour after generation ends. Check which local windows are reachable through validated terms. Do not assume simultaneous grid and solar charging.
- Do **not** hardcode an 11:00 AEST Victorian start. The [archived AusNet example](discovery/regional.md#ausnet-services-electricity) lists 10:00 and 11:00 by season. The reviewed local benefit is separate. Validate supported listing shapes against exact evidence in [terms](../src/national/terms.ts) and [regions](../src/national/regions.ts). Hold unsupported seasonal mappings. Test a mismatched start, network, class and clock. Bind Solar Sharer checks to the reviewed period explicitly and require new evidence for successors.
- Check Adelaide, Eucla, local daylight saving transitions, first and last eligible days, partial revisions, disputed prices, superior verified allowances, unknown clocks, unsupported hours and import limits. Preserve the local date or day offset at midnight in [calendar conversion](../src/calendar.ts) before adding overnight bands. A next-day end must be distinguishable from a zero-length window.

**Exit** · Both timer options conserve minutes and household priority. Unknown quantities stay unknown. A clock conversion grants no additional free hour.

### 4. Reject misleading evidence and unusable editions

**R-05, R-17, R-20 overlapping claims, R-26, Low 3 · Can I trust a changed offer?**

- Test [VPP wording](../src/interpret/vpp.ts) with “VPP add-on participation is mandatory”, “Customers must join a VPP add-on”, explicit optional language, negation, unrelated obligations and mixed clauses. Require clear optional evidence. Flag contradiction of a scoped review. Preserve separate event, export, control and consent checks. Verify a refusal blocks a compulsory offer in the national comparison using reviewed terms, without importing the interpreter into the worker.
- In [edition staging](../src/ingest/edition.ts), check byte bounds and cross-network row and notice uniqueness before reporting success. Use fatal UTF-8 for [operator inputs](../src/ingest/update.ts) and bounded reads for static objects. Apply the limit to each emitted object, independently of the private input size. Test exactly 4 MiB and one byte over, multibyte text, duplicate notices and malformed bytes with matching digests.
- Rebuild and reopen every accepted edition, compare deterministic bytes and exercise the operator in temporary stores. A rejected build must leave the active pointer and review authority unchanged. Retain [fresh approval and evidence checks on rollback](../review/README.md#national-edition-pass). Test stale predecessors and confirmed withdrawals.

**Exit** · Compulsory wording cannot become optional through an add-on label. Every successful build validates against the same reader limits. Verify the [national reset and coverage counts](p11h.md#acceptance-review) and explain any differences.

## Before relying on the affected path

At the P12a baseline, list the inputs and calculations used for each independent answer. Bring forward any item below on that path. Otherwise track it for the named work, without delaying unrelated national cases. Keep all study populations separate.

### 5. Verify the detailed comparison before using it as a benchmark

**R-09, R-10, R-21–R-23, Low 6–7 · Does the battery actually cover the evening?**

- Carry an exact whole-Wh floor from [storage](../src/dispatch/storage.ts) through dispatch to the [evening checkpoint](../src/comparison/compare.ts). The probe must leave 14,384 whole Wh above a 2,000 Wh reserve and miss the 16,385 Wh minimum. Preserve exact state for subsequent intervals. Reject negative, fractional, unsafe and simultaneous flows before mutation. Bound room safely for tiny efficiencies. Guard site limits and conflicting modes at the plant boundary. The normal controller already separates charge and sale modes.
- In [billing](../src/billing/schedule.ts) and [opportunities](../src/opportunities/day.ts), ensure a late gap or overlap cannot yield a usable partial window. Preserve independent sides. Test zero confirmed minutes versus an unknown schedule, exact and descendant benefit paths, inclusive full-day wraps and empty metering charges. Require evidence before interpreting an empty list as free.
- Exercise [flat components](../src/components/flat.ts) with sub-minute timestamps, corrupt registers and invalid decision instants. Expect specific holds without a price. Check terminal price precision before comparing scenarios. Bound [report](../src/report/files.ts) object widths and text using valid file examples. Test malformed and oversized imports. For accepted zones with midnight transitions, demonstrate complete civil days or explicitly hold unsupported dates. Never silently shorten a trace.

**Exit** · Hand-check energy conservation, terminal state, dated quantities and held components independently. Use matched periods, rates, flows, eligibility and starting and ending charge for [P12a](../ROADMAP.md#p12a-visual-comparison-and-approximate-costs). Do not use rounded scenario differences for the [two $50 decisions](../DECISIONS.md#approximate-yearly-costs).

### 6. Protect the next collection and historical replay

**R-06–R-08, R-16, R-18–R-20, R-25, Low 4–5 and 8 · Did the source change the price or just its presentation?**

| Separate work item | Acceptance before reuse |
| --- | --- |
| [Collection](../src/ingest/snapshot.ts) and [transport](../src/ingest/source.ts) | Use deterministic code-unit ordering. Bound decoded bytes and page counts against measured captures. Reject non-object JSON and invalid retry instructions. Test page failure, retries, withdrawal, reclassification, then a partial retry on another retailer. Preserve traceable last-known changes without replaying an old event as a new withdrawal. Collection deltas and signed edition notices have different lifetimes. |
| [Interpretation](../src/interpret/rules.ts) and [projection](../src/ingest/catalogue.ts) | Gate Free 4 and Anytime independently by import and export basis and extraction issues. Test wholesale, adjusted and estimated wording in one direction at a time. Preserve exact authorised corrections. Distinguish null lists, malformed or repeated weekdays, 24:00 starts, missing offer class and unknown clocks. Check overlapping claims and adapter handling of invalid decimals, zero tails and inverted dates against their actual contracts. |
| [Credits](../src/ingest/credits.ts) and [regional evidence](../src/ingest/regional.ts) | Separate missing, malformed and zero prices for each payer. Reject partial or inverted dates and duplicate correction scopes. Preserve original fields and explain affected holds. Key prices to normalised bands while preserving tier order. Reordering equivalent periods must pass and moving a price between periods must fail. Verify capture alignment with exact scope in managed reports. |
| [Regional-5 packaging](../src/ingest/regional-release.ts) and [candidate validation](../src/ingest/candidate.ts) | Reject distributor collisions before writing. The [dated schema](../src/home/regional-review.ts) currently excludes the SA pilot network, so R-08 is a defensive guard. Check snapshot and file byte limits and fatal decoding. Keep valid historical digests stable. Exercise isolated CLI success and failure, managed regional receipts, lock cleanup and retention inventory. Never delete evidence or expand cleanup implicitly. |
| [Historical days](../src/home/day.ts) and [rollover](../src/home/rollover.ts) | Distinguish missing tiers from confirmed tiers with unknown excess. Use verified excess prices only. Check SolarMax, Four4Free, Dodo and ZEROHERO separately. The [Dodo adapter](../src/ingest/dodo.ts) emits 24 or null. Prove reachability before changing annual expiry or successor scope. Check name validation, own source keys, zero allowances and incomplete curves. |

**Exit** · Rebuild unchanged fixtures, compare exact historical results and explain each intended difference. For any real decision change, check current primary evidence for that revision, class, location and period under [evidence precedence](../DECISIONS.md#evidence-and-corrections). Keep raw evidence private. Preserve unsupported cases and record human review time separately.

### 7. Replace prototype behaviour in P12b

**R-24, R-27 prototype portion, Low 1–2 and 10 · Can I use the shortlist without losing my place?**

- Carry independent examples into [P12b journeys](../ROADMAP.md#p12b-production-frontend). Cover first and tail rates, limits on both panels and inverter, nonnegative room, valid custom inputs, supply and rewards when another amount is held, rounding near zero and tied export ranges. Use worker results and safe text rendering. Avoid product-name branches and raw catalogue HTML.
- Test visible keyboard focus after removing a kept row, concise live announcements, graph controls with text equivalents, headings, phone labels and external-link privacy. Scope assertions to the relevant row, calculate expectations independently and await layout stability. Repair the frozen harness only if it obstructs verification.
- Correlate requests and responses with opaque IDs and safe failure categories before concurrent UI use. Cover invalid profiles even when a route or clock prevents evaluation. Consider reusing verified bytes only after measuring repeated refreshes. Test network changes, stale state and withdrawal before any cache optimisation.

**Exit** · All four journeys pass offline on desktop and phone, including rapid edits and failure recovery. Retire superseded prototype code and checks as the [production frontend](../DECISIONS.md#shared-engine-and-production-frontend) replaces them.

## Verification and handover

- Follow [test boundaries](../TESTING.md#choosing-the-test-boundary) and the [check matrix](../TESTING.md#running-the-checks). Add colocated tests for independent rules and integration tests for mappings and interactions. For implementation run `mise exec -- npm run check`, `test:coverage` and `review:readability` via the same runner. Add `test:browser` for shared paths, seed 47 across all eight documented zones for clock-sensitive work and the relevant [private replays](../TESTING.md#private-replays).
- For milestones 1–4 repeat the [national isolation and validation](../TESTING.md#national-comparison-and-validation) and [edition checks](../TESTING.md#national-updates). Exercise [all four homes](../test/plan-comparison.md#four-household-acceptance-cases) with postcode and ownership alone, then edit one assumption. Start both systems at 10 kW and 32 kWh. Preserve the independent draw and reserved targets. Record skipped checks, changed results and remaining uncertainty by revision. No approval, deployment or public accuracy claim.
- Keep refactors separate. Reusing each [bundle test](../test/integration/engine/boundary.test.ts) build once (Low 9) and moving [Solar Sharer](../src/home/solar-sharer.ts) out of the pilot directory are optional maintenance. Verify identical bundle boundaries and results before adopting them. Review assertions, naming, complexity and exported contracts where touched. Prioritise the decisions inside interpretation, projection, billing and dispatch. Test the [operator CLI](../src/ingest/cli.ts) and [managed regional reports](../src/ingest/managed.ts) in isolated directories with synthetic evidence. Keep the [lint trial](../DECISIONS.md#static-checks) separate. Prioritise missing decisions over coverage percentages.
- **The original handover stopped after milestone 4.** The follow-up assignment completed 5 and 6 before P12a. The [P11h sample](p11h.md#regional-measures) contains no complete annual costs. Passing these regressions does not establish annual accuracy or complete P12a.

## Review reconciliation

The [original review](20261229-neon-codebase-review.md) describes `15fb21b`. The table records implemented behaviour, including decisions where a suggested remedy would have changed the evidence standard. Milestones 1–4 were in place at `3516c09`. Milestone 5 is `c6edfd1` and milestone 6 is `ebfe20a`. See the [open follow-ups](#remediation-review-follow-ups) for the limits of these fixes. No historical example establishes national annual accuracy.

| Review | Disposition and evidence |
| --- | --- |
| R-01, R-02, R-14 | [Access](../src/national/access.test.ts) and [selection](../src/national/compare.test.ts) use resolved reserve and physical limits. Excluded prices cannot sort, win or enter a pair. Ties are stable. Retained keys stay inspectable. Exact comparable pins can be references without becoming switching choices. A stored-solar model alone cannot require ownership of panels. |
| R-03 | [National curves](../src/national/crossover.test.ts) distinguish touches, isolated crossings and tie intervals. Use those bounds in P12b. The frozen page still loses the interval. Denominator optimisation remains optional pending measurement. |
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

### Remediation review follow-ups

The [independent review](20261229-neon-codebase-remediation-review.md) of `ebfe20a` (sections 3 and 7) found no [P12a](../ROADMAP.md#p12a-visual-comparison-and-approximate-costs) blocker. I reproduced all five cases on that revision using synthetic inputs and temporary stores. These actions remain **open**. Schedule them when the affected path is next used or changed. Keep the existing P12b scope below.

**Before the next collection that carries forward legacy records**

1. **R-19 · Defect 1 · Can I still verify what the retailer removed?** A legacy retailer without `collection` can list a business ID in `withdrawn`. One residential detail verified before refreshing another retailer. Afterwards [verification](../src/ingest/snapshot.ts) rejected the retained change. Apply the original retailer’s removal rules to both current and retained changes. The snapshot envelope stays at version 1 even for v2 collections. In the [archive tests](../test/integration/ingest/snapshot.test.ts), verify the original, an unrelated refresh and a failed retry. Preserve the original confirmation time and empty new deltas. Reject mismatched confirmation times for both formats and invalid v2 withdrawals and reclassifications. Check that the next successful listing replaces the retained state. Never rewrite the old evidence.

**Before relying on newly interpreted offers**

2. **R-05 · Defect 2 · Can I decline VPP membership?** A scoped optional review survived four new obligations to remain enrolled, connect a battery to the VPP, stay a member or refrain from opting out. Add all four to the [VPP tests](../src/interpret/vpp.test.ts). Require `assumed-required` with and without a review and `review-contradicted` for the reviewed conflict. Keep genuine opt-outs, unrelated equipment requirements and the exact review scope intact. Verify the [control conflict](../test/integration/ingest/interpret.test.ts) for a household that refuses participation.
3. **R-20 · Defect 3 · Is my purchase rate fixed?** “Electricity rates follow wholesale spot prices” and “Electricity rates are estimates” left both prices published in either `terms` or `variation`. Test both fields in [interpretation](../src/interpret/rules.test.ts) and the [catalogue](../test/integration/ingest/catalogue.test.ts). Withhold affected imports as `wholesale` or `unresolved` with the source path. Retain independently supported feed-in rates. Check export-only language, both directions together and unrelated estimates such as annual consumption. Review any real changes against [primary evidence](../DECISIONS.md#evidence-and-corrections).

**At the next maintenance pass on each path**

4. **R-17 · Defect 4 · Rejected editions.** A duplicate notice left three unreferenced objects. Check cross-network row and notice keys before the first write in [staging](../src/ingest/edition.ts). Keep independent validation on reopen. Extend the [collision tests](../src/ingest/edition.test.ts) to compare the object inventory, pointer and review state before and after rejection in empty and populated stores. Preserve valid digests and existing evidence. No automatic cleanup.
5. **R-25 · Defect 5 · Does the free window last all year?** A direct [seasonal calculation](../src/home/season.ts) with no annual holds returned a 2027 total for controlled-load Dodo with no listed tier. The [household path](../src/home/recurring.ts) already withholds it. Add [boundary tests](../src/home/season.test.ts) for years ending on 30 June and 1 July 2027. Require `solar-sharer-end` when post-expiry free use depends on the missing tier. Preserve unused-window and sufficient-tier cases, seasonal examples and the existing household `controlled-load` hold.

For each change, turn the probe into a failing test first. Follow [verification and handover](#verification-and-handover), including the relevant private replay and independent expected results. Compare the historical outputs for 1–3 and 5 and both national edition digests for 4. Expand process-level [CLI checks](../src/ingest/cli.test.ts) when changing the affected commands.

### Remaining work for P12b

- **R-24, R-03 page portion, Low 10.** Replace prototype pricing with worker results. Check tail rates and limits, valid nonnegative inputs, clamped room, panels and inverter, known supply and rewards during holds, tied ranges and rounding near zero. Use safe text, no product-name pricing branches, visible phone labels, keyboard focus after removal, concise announcements, graph alternatives, correct headings and private external links.
- **R-27 prototype portion.** Replace self-referential calculations and broad container matches with independent values and row-level checks. Wait for stable layout in the [replacement journeys](../ROADMAP.md#p12b-production-frontend). Retire the prototype and its superseded tests as each replacement lands.
- **Low 1 and remaining Low 2.** Add opaque request correlation and safe error categories before concurrent UI use. National requests already validate before fetch and on unavailable routes or a clock hold. The historical session lacks that optional validator. Unchanged editions still download again. Measure first and retest scope, stale state, withdrawals and offline recovery before any reuse.
- **Maintenance only.** Low 9 (duplicate bundle builds), shared Solar Sharer file placement, broader readability work and the type-aware lint trial stay separate. No acceptance claim for frontend accessibility, public readiness, live tariffs or the [two yearly decisions](../DECISIONS.md#approximate-yearly-costs).
