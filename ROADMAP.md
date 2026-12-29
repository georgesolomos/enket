# Enket product and engineering roadmap

[Checkpoint and next task](PROGRESS.md) · [Product and engineering decisions](DECISIONS.md) · [System boundaries](ARCHITECTURE.md)

**Help Australian battery owners understand plans visually first.** Show when to charge, use stored energy or sell, what changes between summer and winter and which restrictions matter. Compare those choices side by side, then offer [approximate yearly costs](DECISIONS.md#approximate-yearly-costs) and optional deeper analysis.

**Release sequence.** Iterate privately on SA Power Networks. Extend coverage nationwide, explaining gaps by location. Share a polished private preview with a few friends before inviting geographically dispersed Facebook and Whirlpool groups to the Australian beta.

## Phases and completion criteria

### Completed through P8d

| Milestone | Decision to carry forward |
| --- | --- |
| P0–P7 · [Research and engineering](ARCHITECTURE.md#trace-simulation-and-private-files) | The [regional pilot](audit/sapn/README.md) distinguishes evidence, hardware, conditional volumes and checked components. Keep chronological simulation, independent settlement and private v1 replay available. |
| P8a · [One-page design](design/README.md) | Preserve the [four worked journeys](design/README.md#p8a3d-worked-journeys), optional exact reference, three strategies, [Free 4 winter reversal](design/README.md#p8a3a-free-4-worked-case), [curation and filters](design/README.md#p8a3-shortlist-and-variants) and seasonal crossover. A shortlist in about 15 seconds is still an untested usability target. |
| P8b · [Backend review](audit/p8b.md) | Resolve scoped facts before publishing the catalogue. A test-only 1¢ retailer credit correction changes the Free 4 solar-only pick and exposes a $281 annual purchase difference. Preserve the [intentional differences](test/plan-comparison.md#coverage-gaps-and-separate-checks) from the prototype. |
| P8c–d · [Checks](TESTING.md#running-the-checks) and [prototype regression inventory](test/plan-comparison.md) | Keep the Node and worker checks, four desktop and phone journeys, 390 × 844 first action, narrow labels and separate correction experiment. [P8d passed on Ubuntu](https://github.com/georgesolomos/enket/actions/runs/51942137084/job/160594843996). Retain these checks through migration. |

### P9. Generalise comparison across real plans

**Complete.** The [acceptance review](audit/p9-acceptance.md) accounts for all 90 [SA study](audit/sapn/study.md) revisions and tests four networks through a [static sample contract](src/home/README.md#static-regional-sample). Preserve the [original classification](audit/p9-classification.md#revision-ledger), frozen populations and [journey mappings](test/plan-comparison.md#regional-household-mapping).

#### P9 delivery order

1. **Protect access conditions before expanding admission.** Recheck changed restrictions against the exact revision. Keep safety fixes separate from new offers. See [Flow EV requirements](audit/p9-classification.md#flow-access-review), [listing agreement](audit/p9-classification.md#listing-agreement) and [Lumo incentives](audit/p9-classification.md#lumo-incentive-review).
2. **Explain partial outcomes.** Allow several independent questions per revision. Distinguish missing prices or allowances, unknown access, exclusions, genuine zeroes and unsupported calculations. Preserve [physical limits when hours conflict](src/home/README.md#freelunch-hours) and [managed subscription explanations](audit/p9-classification.md#managed-subscription-review).
3. **Check the first seasonal pair.** Complete the [ENGIE SRE2 timer decision](audit/sapn/study.md#seasonal-aest-charging) or document the evidence holding it back. Preserve the [reviewed allowances](src/home/README.md#reviewed-daily-allowances) and check separate block types and dates by exact revision.
4. **[Refactor the household engine in one block](#p9-household-engine-refactor).** Pause offer additions here. Use the seasonal case to test which clock and tariff assumptions really are shared.
5. **Resume expansion by household decision.**
   - Apply the daily pattern to remaining standing and separately reviewed market variants where the same assumptions hold.
   - Compare EASYEV's covered sale slots, then [AGL's linked refill and sale](audit/sapn/study.md#free-charging-or-keeping-solar-for-evening-exports) with both conflicting and usable evidence, then Origin's longer refill and disputed export terms. Avoid double counting energy.
   - Complete seasonal and home-business variants. Use the eight [Flow sensitivities](audit/p9-classification.md#sale-timing-and-competing-uses-of-solar--15) for existing-plan and access explanations, preserving closures, vetoes and missing terms.
6. **Validate the API and regional assumptions.** Resume selection with reviewed plan grouping after the [engineering quality milestone](#p9-engineering-quality). Test the expanded results against the four journeys. Try a second network with a different clock or boundary convention before settling the regional format.

#### P9 engineering quality

**Complete.** This pass followed the exact reference and per-version filters. It preserved the version 30 household results. The earlier [engine refactor](#p9-household-engine-refactor) separated responsibilities across files. This review focused on tracing decisions inside functions. Keep the [readability guidance](AGENTS.md#readability) for subsequent work.

1. **Audit production code.** Record the [baseline and review priorities](audit/p9-readability.md) for branching, repeated decisions and missing documentation.
2. **Set review guidance.** Use [readability conventions](AGENTS.md#readability) and an [advisory report](TESTING.md#readability-review). Prefer clear domain rules to numerical targets.
3. **Household comparisons.** Separate seasonal purchases, sales and totals, then review daily refill choices, access, dated holds and result construction. Document the caller's contract and the limits of the estimates.
4. **Catalogue and evidence.** Separate shared admission checks from product terms and interpretation. Preserve rejection of unreviewed changes and the worker's independent checks.
5. **Other calculations and reports.** Review scheduling, dispatch, comparison, eligibility and replay. Preserve independent checks on energy and money.
6. **Review the whole change.** Check JSDoc at public boundaries, explain any complex decisions retained and rerun the [comparison baseline](audit/p9-readability.md#comparison-baseline). A reader should be able to trace a changed choice and a withheld amount without reconstructing the tariff from tests.
7. **Resume step 6** with reviewed plan grouping and the [four household journeys](test/plan-comparison.md#p9-household-api-mapping).

**What remains together.** Keep the [catalogue checks](src/ingest/catalogue.ts) for revision identity, circuit and applicable review close to the product routing. A wrong route could apply a benefit to the wrong version. Keep [daily schedule checks](src/ingest/daily.ts) in evidence order so a partial listing cannot inherit an allowance. The [dispatch loop](src/dispatch/flows.ts) keeps competing flows in one place to show how they share inverter limits and stored energy. [Settlement](src/billing/bill.ts) and [report validation](src/report/files.ts) still check the resulting readings and references independently. Review these decisions when adding a branch, even when the advisory report is clean.

#### P9 household engine refactor

One behaviour-preserving milestone. Use the commit that closes step 3 as the baseline, even if the pair remains audit-only. Capture before-and-after comparisons on identical portable inputs. Keep new offers, pricing changes and public result changes in separate milestones.

The [19 priorities](audit/p9-classification.md#review-of-the-19-priorities) span several phases. Use the [original review](audit/p9-review.md#what-to-consolidate-and-retire) to distinguish duplication from independent checks.

| Priorities | Work in this block |
| --- | --- |
| 1–6, 14 | Protect the existing revision lookup, listing agreement, access checks and unsupported subscription results. Keep invalid catalogues failing independently in the worker. |
| 9, 13 | Separate common schedule checks in [daily projection](src/ingest/daily.ts) from exact product restrictions. Move repeated conditions into [reviewed revision data](src/home/daily.ts) where they agree. Simplify selection and fixture upkeep, [measure the effort](audit/p9-classification.md#measuring-upkeep) and keep expected values independent. |
| 11, 15 | Trace dates, tariff clocks and house-first allocation through [dated examples](src/home/dated.ts), [monthly days](src/home/day.ts) and [charging limits](src/home/midday.ts). Consolidate equivalent calculations. Keep distinct allocation models and independent clock checks. |
| 7, 8, 10, 17, 18 | Separate access checks and result construction from [recurring calculations](src/home/compare.ts). Isolate how dated actions report holds, vetoes and missing terms. Check that the four journeys can distinguish those outcomes. Leave new linked actions for the first linked sale and changes to seasonal arithmetic for a concrete recurring rule. |

**Finish before step 5.** Compare complete results by revision, including checks, amounts, holds, quote and Free 4 picks for all four homes. Preserve rejection cases, compatibility and independent numerical expectations. Run [code, coverage and worker checks](TESTING.md#running-the-checks) and [available archive replays](TESTING.md#private-replays). Explain any retained duplication or verification gaps in the handover.

**Later dependencies.** Managed corrections (12) belong to P10. Moving review authority and measuring regional delivery (13, 16) precede P11 publication. Finish the consumer API review (17) before P12 and retire prototype checks (19) only as replacements land.

#### Evidence and exit criteria

All five criteria passed at `84b563a`. See the [evidence and limitations](audit/p9-acceptance.md).

- **Regional outcomes.** Account for each of the 90 revisions once, including explicit holds and unsupported cases. Report visibility, physical bounds, conditional quantities, permissions and priced outcomes with denominators and regressions. Distinguish exact references, circuit options and new actions. Preserve [frozen populations and historical matches](ARCHITECTURE.md#regional-evidence).
- **Household decisions.** Validate the four homes, exact references, competing priorities and strategy reversals without requiring simulation. Preserve [regulated minimums](audit/sapn/study.md#regulated-solar-sharer-evidence) and verified additional benefits. Justify exceptions.
- **Verification.** Protect thresholds, clocks, conflicts, vetoes, withdrawal and partial results with independent expectations. Check Node and worker parity, preserve independent dispatch and settlement checks and follow [coverage requirements](TESTING.md#running-the-checks).
- **Consumer API.** Map migrated cases to the [prototype inventory](test/plan-comparison.md). Verify the frontend can explain versions, filters, savings and crossovers without reconstructing tariff logic.
- **National gaps.** Document source and rule gaps before expansion. The [national inventory](audit/discovery/national.md) identifies shared postcodes and missing sources for WA and NT. Separate missing coverage from limited choice. A reporting group alone cannot establish eligibility.

### P10. Make private review manageable

Give the owner a way to set, inspect, replace and withdraw a structured catalogue override. Record the affected offers, fields, applicability, value, author, reason and evidence. A reusable wording review can span different prices and plan IDs, so its approval cannot serve as the key for a price correction. AI suggestions, review notes and household rate edits remain separate from catalogue overrides.

Use the [review workflow](review/README.md), [prompt](review/prompt.md) and [proposal schema](review/proposal.schema.json) as the starting point for an optional local AI bridge. Prioritise ambiguities that affect user decisions. Reuse wording for triage. Keep evidence for displaying a claim separate from the stronger requirements for calculating a price.

**Done when** a reviewer can inspect citations, correct or reject proposals, approve scoped findings, expire or revoke them and see what changed after refresh. Demonstrate the [refresh decisions](DECISIONS.md#evidence-and-corrections) across four kinds of evidence and measure the work on a real batch.

#### P10 implementation sequence

1. **Prove exact authority before storage.** Trace the [Free 4 experiment](audit/p8b.md#proposed-correction-boundary) through [credit resolution](src/ingest/credits.ts) and [projection](src/ingest/catalogue.ts). Extend the [existing refresh tests](test/integration/ingest/catalogue.test.ts). First distinguish harmless changes, a contradictory price that retains the correction with an alert, and a material eligibility change that holds the affected calculation. Then test a new revision, expiry, wrong payer, ambiguity, overlap and replacement. Preserve the solar-only change and battery-only reversal. Keep test approvals hypothetical.
2. **Record decisions privately.** Add a validated local history for typed overrides. Bind exact targets, source digests, field and slot, evidence citations, units, GST, applicability, actor, timestamps, rationale and supersession. Test persistence, atomic updates, concurrent writers, rejection, replacement, expiration, revocation and replay at a fixed instant. Keep private notes and author data out of catalogue fields.
3. **Connect refresh and inspection.** Show original, proposed and effective values and their sources in the local review workflow. Resolve an active set before projection, retain immutable earlier results, flag drift and keep the last good capture on failed refresh. Test a complete withdrawal separately from a failed collection. Verify that an effective change changes catalogue identity while preserving the exact underlying reference.
4. **Prove the workflow beyond prices.** Alongside Free 4 credit applicability, exercise [CovaU Ausgrid's clock](audit/discovery/regional.md#ausgrid), [ENGIE Victoria's regulated allowance and GloBird's disputed market claim](audit/discovery/regional.md#ausnet-services-electricity). Retain a supported timer or physical limit when a dependent quantity stays unknown. Show why accepting a citation cannot itself grant a price, eligibility or battery rights.
5. **Review a real batch.** Measure time for a new tariff structure and a familiar variant, the share of reviews safely reusable after refresh and the number requiring human intervention. Estimate ongoing weekly review time and the work in a monthly batch, separately from engineering. Record how many unresolved offers still give a useful decision. Use this evidence to prioritise automation before scaling collection. Keep private evidence local and publish only reduced expectations. Repeat worker, source, household and withdrawal checks.

### P11. Publish the catalogue and comparison API

Start with one network and target static hosting at enket.au, which the owner holds. Keep [manual maintenance and future automation](DECISIONS.md#catalogue-maintenance) available through the same commands.

#### P11a. Data-driven regional catalogues

Move variable facts, network mappings and reviewed membership out of [P9 worker code](ARCHITECTURE.md#p9-regional-review) into trusted releases. Demonstrate adding and withdrawing a familiar tariff without rebuilding the worker. Preserve independent validation, exact references, shared postcode choices, offline edits and rejection of invalid or incompatible files.

##### P11a implementation sequence

**Next chat · Complete the dated regional release workflow.** Can a battery owner in postcode 2250 choose the right network, see a newly reviewed Ausgrid timer and understand why a saved offer disappeared? Use the five [existing regional revisions](audit/discovery/regional.md) and a clearly synthetic addition of a familiar kind. Keep the seven existing postcode decisions and the SA pilot working. Keep the exercise local. No live offer admission, new pricing rules, collection changes, scheduling or deployment.

1. **Prove the gap and preserve the baseline.** Start in [regions.test.ts](src/home/regions.test.ts). Extend the withdrawal case with an exact Ausgrid revision absent from the initial worker and release. Show that the current [reviewedKeys](src/home/regions.ts) lookup blocks it. Capture the existing [first visits and exact references](test/integration/home/regions.test.ts) and [local measurements](test/region-benchmark.ts) before migration. Keep the new test with its passing implementation.
2. **Define what the application trusts.** Revisit the [P9 rationale](DECISIONS.md#regional-sample-compatibility) before replacing the lookup. Document which reviewed inputs authorise membership and postcode coverage, how a trusted manifest binds the files and which invariants the worker checks independently. A matching digest alone cannot establish review or geographic completeness. Keep the independent [source and location checks](audit/discovery/regional.mjs). Version the incompatible regional format and explain how mismatched workers and files fail safely.
3. **Build and consume reviewed data.** Provide a repeatable local build from explicit reviewed inputs to a manifest and immutable network files. Use [sampleRelease](test/fixtures/regions.ts) for portable exercises. Keep source verification, private citations, the [P10 journal](review/README.md#managed-decisions) and test approvals outside consumer files. Move the dated facts and postcode inventory out of the browser dependency graph. Keep calendar, entitlement and charging rules in the engine. Preserve the [local API](src/home/README.md#static-regional-sample), partial coverage, age and offline edits. Check exact scope, source identity, chronology, units, class, seasons and clock conventions. Exercise invalid content with a recomputed file hash as well as damaged bytes.
4. **Prove refresh in one running worker.** In the [offline harness](test/worker.mjs) open the baseline, add the synthetic revision, reject a bad refresh, then withdraw the revision. Compare with Node and independent household expectations. The last good comparison keeps its own age. A withdrawn pin reports `missing-revision` without migrating stars or silently selecting a replacement. Exercise a changed location mapping independently of tariff membership. At 2250 still ask about Ausgrid or Endeavour even if only Ausgrid has a file. Preserve the difference between unsupported postcodes and known networks without reviewed plans.

**Close the work package.** Verify the [browser dependency boundary](test/bundle.ts), all four first visits and [regional decisions](test/plan-comparison.md#regional-household-mapping). Preserve the 11 am versus noon battery-only result of 3.9 versus 2.6 kWh, ENGIE's three verified hours and GloBird's physical-only result. Run the [required checks](TESTING.md#running-the-checks), seeded zones and relevant [private replays](TESTING.md#private-replays). Compare file sizes, engine bundle size and local timings before and after with the same inputs. Explain any release metadata changes separately from household results. Update the affected guides and checkpoint. Verify and commit each self-contained milestone locally.

Keep the Adelaide pilot's existing inner contract and protections throughout. Identify any remaining worker-bound offer data, including [SA daily revisions](src/home/daily.ts), and assess it against the P11a criteria before claiming phase completion. Hand over before starting P11b. The broader national measurements belong to P11e.

#### P11b. Reliable collection and refresh

Harden the [collector](src/ingest/snapshot.ts) and [store](src/ingest/store.ts). Address malformed details, interrupted runs, stale locks, retention, response metadata, retry limits and stale retailers even when no error was reported. Exercise repeatable manual collection, change detection and review queues before scheduling individual steps in GitHub Actions. Keep the last good data with visible age. Infer withdrawal only from complete listings.

Test [independent expiry checks](ARCHITECTURE.md#freshness-and-expiry) during failed refreshes and between monthly updates. Rehearse the June–July 2027 regulatory rollover with and without a reviewed successor. Preserve the historical examples and withhold unsupported current entitlements.

#### P11c. Nationwide tariff coverage

Use the [AER and Victorian plan feeds](https://www.aer.gov.au/energy-product-reference-data) where available. Start WA and NT with small, structured, manually reviewed datasets. Check the current primary documents, reuse rights, service area, dates, local clock, smart-meter requirements, import and export conditions before admitting each tariff.

| Area | First household comparison to investigate |
| --- | --- |
| WA | Compare [Synergy A1 and Midday Saver](https://stateofenergy.wa.gov.au/news/synergy-pilot-to-help-wa-households-unlock-bill-savings) for an eligible household. Check [Horizon Power A2](https://www.horizonpower.com.au/for-home/home-electricity-solutions/a2-residential-tariff/) separately for battery choices in its service areas. |
| NT | Compare [Jacana Energy standard and time-of-use tariffs](https://jacanaenergy.com.au/residential/pricing) against the applicable [territory pricing order](https://utilicom.nt.gov.au/electricity/price-regulation/electricity-retail-pricing). Check remote supply schemes separately. |

Report five measures per region with explicit denominators and gaps. Track postcodes with verified network choices, current listings collected, offers with reviewed terms, offers supporting a household decision and offers with comparable seasonal or yearly costs. Use the [national inventory](audit/discovery/national.md) as a historical cross-check. Wherever switching is limited, demonstrate a useful tariff or battery strategy comparison. Mark unverified areas unsupported.

#### P11d. Static publication

Build and validate versioned files independently of visits. Check provenance and reuse rights. Exclude private evidence, household inputs, test approvals and raw prose. Exercise partial coverage, withdrawal, stale files, atomic publication and rollback through the manual release path. Start with human approval and enable scheduled publication only once reliable. See [proposed storage and endpoints](ARCHITECTURE.md#planned-delivery).

#### P11e. Performance and national acceptance

**Done when** the browser worker can compare local offers from verified static releases across the intended national coverage, with explicit gaps and a tested monthly manual fallback. Verify network boundaries and all four journeys. Measure real file sizes, cold loading, validation, memory, message copying and repeated comparisons on desktop and phone. Compare with the [regional Node measurements](audit/discovery/regional.md#local-performance) and [earlier baseline](audit/p9-review.md#nationwide-cost). Use actual refresh and review workloads to choose a sustainable cadence and prioritise further automation.

### P12. Build the website

#### P12a. Visual comparison and approximate costs

Make the local-time tariff timeline the first explanation. Compare buying, charging and exporting side by side. Show free and cheap periods, expensive hours, seasonal shifts, caps, excess rates, missing evidence, required control and unconfirmed permissions. Keep a supported action visible even without a yearly cost. Let households adjust consumption and solar assumptions and see which changes reverse a choice.

Validate the [two $50 decisions](DECISIONS.md#approximate-yearly-costs) independently. Benchmark simplified estimates against detailed worked examples with matched inputs across representative homes and tariffs. Report errors outside ±$50 per year and investigate changed choices. Test the default close comparison just below, at and above $50 in either direction, before rounding. Include ties, held amounts and the [close summer and winter choice](test/plan-comparison.md#p9-household-api-mapping). Lead with the seasonal trade-off when annual costs are close.

#### P12b. Production frontend

Build the production UI in its own source tree. Render the shared worker's results and explanations. Check the production dependency graph in CI to prevent imports from `design/`. Build the automated browser suite alongside the first user journey and extend it with every feature.

- Use `@playwright/test` with strict TypeScript, isolated contexts and desktop and phone projects. Fixtures own network policy, page errors and test data. Page objects and component helpers own locators and actions. Named specs assert observable outcomes with retrying assertions.
- Test the [privacy commitment](DECISIONS.md#privacy-and-transparency) from first visit. Inspect requests for household data, including on validation errors. Once the app and regional files load, block all network access and verify that changing strategy and importing a synthetic file still produce the expected results.
- Cover the four homes, versions, exact references, shortlist, filters, sorting, discounts, partial results and crossovers. Add keyboard and accessibility checks and targeted visual regressions for timelines, charts and narrow layouts. Keep numerical edge cases in the engine suite.
- Run the suite in CI from a clean checkout. Make individual tests easy to run locally. Capture failure screenshots, traces and reports using portable data. Verify tests pass alone, together and in parallel, and that a deliberate failure identifies the journey without preventing unrelated tests from running.

Implement the reviewed design with progressive input, side-by-side comparison, local profile import/export and result export. Make clock, energy and price units legible. Test long labels, keyboard navigation, small screens, screen readers, loading, empty results, missing data and recovery from bad files. Avoid reliance on colour alone.

Address the [owner’s feedback on the battery assumptions](design/README.md#explaining-the-battery-assumptions). A household should understand which choice changes battery behaviour, which depends on retailer terms and what happens when it switches each option off. Show which settings a preset changes and when the household has edited them. Consider saving named configurations locally. Keep both refinements out of the SA coverage exercise.

**Done when** every P8d acceptance case has equivalent engine or production UI coverage, or a documented reason for an intentional change. Only then retire the prototype check. Verify the core journey on desktop and mobile and confirm household data stays local.

#### P12c. Private preview and usability

Observe whether households can read the timeline, choose a timer, identify a restriction and explain a seasonal trade-off without assistance. Check that they can shortlist plans, revise assumptions and distinguish a close estimate from a guaranteed saving. Include a household with limited retailer choice. Resolve material misunderstandings before the public beta.

### P13. Harden and run a public beta

Set measurable budgets for catalogue size, time to first comparison, worker memory, refresh age and failure handling. Test supported browsers and lower-powered devices. Review permissions, data handling and deployment configuration. Monitor catalogue freshness, coverage drops and publication failures without collecting household traces.

**Done when** alerts and recovery have been exercised, a previous catalogue and site version can be restored, and the nationwide beta has been checked across states, territories and network boundaries. Explain missing coverage separately from a lack of retail choice. Gather feedback from the small hobbyist groups about whether they can find suitable plans and understand the trade-offs.

## Effort and open decisions

Defer wholesale simulation, subscription arithmetic, detailed weather, sophisticated confidence modelling, broader eligibility questionnaires and additional discount classes. Surface known restrictions. Follow the [settlement decision](DECISIONS.md#modelling-scope). Optimise where measurements show a household or maintenance problem.

No launch date is set. The pre-P8 estimate (`git show 85852c2:ROADMAP.md`) predates the nationwide scope and expanded household journeys. Use the [measured additions](audit/sapn/study.md#review-effort-for-daily-additions) to separate reusable engineering, per-revision work and evidence review. These familiar revisions cannot predict national review throughput. Re-estimate after representative networks, coverage targets and publishing costs are known.

Choose the hosting provider, release format and performance budgets before launch. Keep AGL Battery Rewards a [partial lead](audit/coverage/README.md#first-supplementary-lead). Accounts, Home Assistant integration, automated battery control, personalised AI advice and exact bill reconciliation are outside the first release.
