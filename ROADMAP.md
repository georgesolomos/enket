# Enket product and engineering roadmap

[Current checkpoint and next task](PROGRESS.md#next-steps) · [Engineering decisions](PROGRESS.md#code-map-and-invariants) · [Setup](README.md#developer-guide)

**Make it easy for Australian battery owners to discover which electricity plans make their battery more valuable.** A household should see which offers deserve a closer look, how the choice changes between summer and winter and what it would need to do differently. Once the household adds its current plan, answer whether switching looks worthwhile.

**P9 is in progress.** The [prototype journeys](test/plan-comparison.md) define the decisions to preserve. The [household engine](src/home/README.md) implements the shared comparison. See [P9 delivery order](#p9-delivery-order) for priorities and [the handover](PROGRESS.md#next-steps) for the first task.

**Launch nationwide.** SA Power Networks is the development pilot. The owner wants a polished hobby project to share with a few friends before inviting geographically dispersed Facebook and Whirlpool groups to an Australian beta. Iterate privately through the pilot and catalogue work. Plan for national coverage before those invitations, with clear limitations by location.

## Privacy and transparency

**Enket is an open-source, static website. All household calculations run in the browser.** A comparison must work without an account or application backend. Once the site and relevant public catalogue have loaded, a household can change its battery size, try a different strategy or import meter readings and recalculate offline.

- **Keep household data on the device.** Resolve postcodes locally. Keep inputs, bills, interval readings, battery history, preferences and results out of requests, URLs, analytics and error reports. Explain that the host can still see ordinary requests, including which regional catalogue was downloaded.
- **Make the reasoning inspectable.** Publish the code for collection, catalogue preparation and comparison. Show the assumptions, limitations and facts that drive a recommendation. Make worked examples reproducible with public or synthetic fixtures. Keep household files, credentials, raw retailer responses and private review records out of the repository and public site.
- **Keep publishing separate.** A scheduled process prepares versioned plan files independently of visits. This keeps the site simple to operate and lets households compare plans even when a retailer feed is unavailable. Show how old the catalogue is.

For any proposed service, document the household benefit, the data it would receive and the ongoing cost of running it. Keep optional services independent so the core comparison remains private and works on static hosting.

## Decisions to preserve

- Only postcode, solar ownership and battery ownership are mandatory. Show results before asking for precise system sizes, a current plan, meter details or historical data. Keep NEM12 optional. A household without a battery may benefit more from a simple usage preset.
- Start battery households on **Balanced**. Let them compare **Set and forget** and **Maximise earnings** without re-entering anything. Presets change the proposed behaviour and effort. VPP membership and retailer control remain separate choices.
- Show uncertain offers when they could inform the decision. Label indicative estimates, disclose the assumptions that matter and show what to check. If an amount cannot be supported, retain the features and leave that amount unpriced. Keep the current plan optional and the household’s own rates local.
- Two identical systems can have different shortlists. Respect hard vetoes and show what changes with priorities such as stability, surplus income, reserve and willingness to automate. Explain effort in concrete actions. Avoid a universal score, annual prediction or default winner.
- Make free charging and premium feed-in windows first-class comparison features. Distinguish imports, exports and rewards. Keep a useful export schedule visible if import pricing is algorithmic. Defer wholesale simulation and explain market exposure separately.
- **Manual catalogue overrides are authoritative.** Within their stated scope they take precedence over missing or contradictory retailer data. Use the corrected fact consistently in the catalogue, filters, calculations and explanations. A refresh must never silently undo it. Keep the original response and the correction history private for audit and replay.
- **Evidence precedence.** Apply verified regulatory requirements within their effective dates and network scope. Use independently verified retailer terms for retailer-specific facts and any additional benefits. Keep the source record and explain discrepancies. Give a household the resolved fact once established. Never extend a rule by product name or matching hours alone. P9 owns shared comparison rules. P10 manages individual catalogue corrections.
- Distinguish advertised terms, household eligibility, physical capability, willingness, contractual permission and priced results. Attach uncertainty to the affected feature. Preserve useful facts, the question to resolve and its impact. A missing allowance is unknown. A timed export rate is not automatically a premium.
- Follow the [confirmed ZEROHERO exception](audit/sapn/README.md#zerohero). Assume participation for a VPP-labelled offer unless clearly optional or specifically reviewed. Check retailer control, reward access and battery export rights independently.
- No accounts for the first release. Keep profiles, traces, results and file import/export local. Use deterministic extraction first. AI may propose cited interpretations in a private review process. Human approval of a note grants no pricing or dispatch authority.
- **Scope of modelling.** The [winter example](src/dispatch/blocks.md) earns 90¢ in credits from selling 6 kWh but saves only about 8¢ on net energy and leaves 3.6 kWh less in storage. Account for differences in ending charge when comparing policies. Historical NEM12 flows reflect the old controller and cannot uniquely recover gross demand, PV or battery behaviour. Use [editable monthly examples](design/README.md#monthly-solar-guide) first. Keep trace simulation optional.
- **Owner priorities.** Keep retailer-specific settlement paused after the [P7g export exercise](review/exports.md) until a household decision requires it. Defer wholesale simulation, detailed weather, broader eligibility questionnaires and additional discount classes. Surface known restrictions. The [payment assumptions](design/README.md#payment-discounts) apply only to supported recurring discounts. Keep one-off sign-up credits separate.

## Target architecture

**The prototype stays a design reference.** Keep [household.html](design/household.html), [guide.js](design/guide.js) and [curation.js](design/curation.js) out of the production build. Carry forward the household decisions, interaction design and acceptance cases. Build a separate production frontend against the shared comparison API in P12. This lets us replace the prototype's DOM and pricing shortcuts without losing the evidence for why a household would switch.

1. A scheduled Node collector stores exact responses and versioned manifests privately. Interpretation and review run here. Public requests never depend on a live regulator or AI call.
2. A publisher validates an explicit selection of fields and releases immutable, versioned catalogue files with a small current-version manifest. Start with one network. [Storage and endpoint sketches](README.md#architecture-and-storage) are proposals.
3. A browser worker uses the same pure TypeScript engine as Node. A small comparison API accepts the household, preferences, catalogue and seasonal assumptions. It returns comparable facts, explanations, conditions and optional calculations. The UI renders these without reconstructing tariff logic.
4. Serve enket.au and public data through static hosting and caching. Use measured download size, latency and freshness to guide regional file sizes and refresh frequency. The owner already holds the domain.

The catalogue API consists of static public files. The household comparison API is a local function in the [shared engine](src/engine.ts). Existing [private report files](src/report/README.md) serve a different purpose. Preserve v1 replay and introduce explicit versioning for incompatible changes.

## Phases and completion criteria

### Completed through P8d

| Milestone | Decision to carry forward |
| --- | --- |
| P0–P7 · [Research and engineering](PROGRESS.md#code-map-and-invariants) | The [regional pilot](audit/sapn/README.md) distinguishes evidence, hardware, conditional volumes and checked components. Keep chronological simulation, independent settlement and private v1 replay available. |
| P8a · [One-page design](design/README.md) | Preserve the [four worked journeys](design/README.md#p8a3d-worked-journeys), optional exact reference, three strategies, [Free 4 winter reversal](design/README.md#p8a3a-free-4-worked-case), [curation and filters](design/README.md#p8a3-shortlist-and-variants) and seasonal crossover. A shortlist in about 15 seconds is still an untested usability target. |
| P8b · [Backend review](audit/p8b.md) | Resolve scoped facts before publishing the catalogue. A test-only 1¢ retailer credit correction changes the Free 4 solar-only pick and exposes a $281 annual purchase difference. Preserve the [intentional differences](test/plan-comparison.md#coverage-gaps-and-separate-checks) from the prototype. |
| P8c–d · [Checks](README.md#setup-and-checks) and [prototype regression inventory](test/plan-comparison.md) | Keep the Node and worker checks, four desktop and phone journeys, 390 × 844 first action, narrow labels and separate correction experiment. [P8d passed on Ubuntu](https://github.com/georgesolomos/enket/actions/runs/51942137084/job/160594843996). Retain these checks through migration. |

### P9. Generalise comparison across real plans

**Give every regional revision an explained outcome.** Keep the [current coverage measures](PROGRESS.md#completed-and-checked) separate from the [original classification](audit/p9-classification.md#revision-ledger). Distinguish an exact plan reference from a new circuit option or a new action. Report each and measure evidence review separately from engineering.

#### P9 delivery order

The [architecture assessment](audit/p9-review.md) led to [19 priorities](audit/p9-classification.md#review-of-the-19-priorities). Classification and the daily lookup refactor are complete. The [five familiar additions](audit/sapn/study.md#review-effort-for-daily-additions), [timed Lumo revision](audit/sapn/study.md#timed-lumo-controlled-load) and [new 1st Energy endpoint](audit/sapn/study.md#1st-energy-standing-pair) reused the existing calculation. The [AGL and OVO examples](audit/sapn/study.md#reviewed-agl-and-ovo-allowances) share one dated allowance calculation. Check separate block types and dates by exact revision. Use the following order for the remaining work.

1. **Preserve access conditions before admitting more revisions.** The [Flow EV checks](audit/p9-classification.md#flow-access-review), [listing agreement checks](audit/p9-classification.md#listing-agreement) and [Lumo incentive review](audit/p9-classification.md#lumo-incentive-review) are in place. Bind decisions to reviewed evidence and recheck changed restrictions. Keep these fixes separate from adding offers.
2. **Explain partial outcomes.** The [FREELUNCH example](src/home/README.md#freelunch-hours) shows a physical limit and explains why the split is held. The [managed ENGIE subscriptions](audit/p9-classification.md#managed-subscription-review) remain visible with an unsupported calculation. Invalid catalogues still fail validation. Keep missing prices, absent allowances, unknown access, exclusions and genuine zeroes distinct. Allow several independent questions per revision.
3. **Expand by household decision.** Follow the [classification sequence](audit/p9-classification.md#recommended-sequence) for timed controlled loads, reviewed allowances, unfamiliar endpoints, seasonal timers, spare solar and linked refill and sale choices. The [Origin standing example](audit/sapn/study.md#origin-standing-excess-rate) resolves a named rate independently of the allowance. [Amber’s fixed revision](audit/sapn/study.md#amber-fixed-offer-in-the-household-comparison) separates price exposure from meter access. Next compare [seasonal ENGIE timers](audit/sapn/study.md#seasonal-aest-charging) across calendar and clock changes. Keep source discrepancies visible. Avoid double counting energy. Test example dates and clocks, then try a second network before settling the regional format. Preserve the two frozen studies and the historical join.
4. **Review duplication and the API.** Trace a rule through [comparison](src/home/compare.ts), [monthly days](src/home/day.ts) and [dated charging](src/home/midday.ts). Consolidate repeated interpretation where assumptions agree. When a new access or incentive condition recurs, test whether it belongs in the reviewed revision data. Check the cost of maintaining selections and counts while retaining independent coverage checks. Retain independent expectations for clocks, quantities, dispatch and settlement. Check that the eventual frontend can explain versions, filters, savings and crossovers without reconstructing pricing. Review the [retirement candidates](audit/p9-review.md#what-to-consolidate-and-retire) before closing P9.

#### Evidence and exit criteria

- [Regional studies](audit/sapn/study.md) cover seasonal and weekend timers, missing volumes, competing uses of solar, exclusions and disputed evidence. [Household examples](src/home/README.md) show which choices reach the shared API. Preserve [regulated minimums](audit/sapn/study.md#regulated-solar-sharer-evidence) and independently verified benefits. Record the justification for every exception.
- The [national inventory](audit/discovery/national.md) found 214 window records among 981 captures and 158 postcodes shared across network groups. WA and NT need other sources. Report gaps and limited choice separately by region. A reporting group alone cannot establish household eligibility.
- Follow [testing standards](TESTING.md). Protect decision changes with independent expectations, including thresholds, conflicts, vetoes, withdrawn corrections and partial results. Check the same comparison in Node and the worker. Map migrated cases to the [prototype inventory](test/plan-comparison.md). Review uncovered branches by risk and keep the aggregate 90% line and branch gates in CI.

**Done when** each regional case has an explained result through the shared interface, including unsupported cases. Report visibility, physical bounds, conditional quantities, permissions and priced outcomes with denominators and regressions. Validate different household priorities without requiring a simulation. Document national source and rule gaps before expansion.

### P10. Make private review manageable

Give the owner a way to set, inspect, replace and withdraw a structured catalogue override. Record the affected offers, fields, applicability, value, author, reason and evidence. A reusable wording review can span different prices and plan IDs, so its approval cannot serve as the key for a price correction. AI suggestions, review notes and household rate edits remain separate from catalogue overrides.

Use the [review workflow](review/README.md), [prompt](review/prompt.md) and [proposal schema](review/proposal.schema.json) as the starting point for an optional local AI bridge. Prioritise ambiguities that affect user decisions. Reuse wording for triage. Keep evidence for displaying a claim separate from the stronger requirements for calculating a price.

**Done when** a reviewer can inspect citations, correct or reject proposals, approve scoped findings, expire or revoke them and see what changed after refresh. Demonstrate that changed evidence cannot inherit unsupported authority. Measure review workload on a real batch.

### P11. Publish the catalogue and comparison API

**Before publication**, move variable regional facts into trusted releases while preserving independent worker validation. Revisit the boundary earlier if familiar variants require new worker branches. Measure regional bytes, cold loading, validation, message copying, memory and repeated comparisons on desktop and phone. The [Node measurements](audit/p9-review.md#nationwide-cost) are historical context.

Harden the [collector](src/ingest/snapshot.ts) and [store](src/ingest/store.ts). Address malformed details, interrupted runs and stale locks, retention, response metadata, retry limits and stale retailers even when no error was reported. Preserve the last known good data with visible age. Infer withdrawal only from complete listings.

**Done when** a scheduled build produces validated, versioned catalogues for nationwide use and a browser worker can compare the relevant local offers. Verify postcode and network coverage against the P9 inventory. Check reuse rights and provenance before publication. Exercise failed refresh, partial coverage, withdrawal, stale-data handling, atomic publication and rollback. Exclude private evidence, household inputs, test approvals and raw prose from public files.

### P12. Build the website

Build the production UI in its own source tree. Render the shared worker's results and explanations. Check the production dependency graph in CI to prevent imports from `design/`. Build the automated browser suite alongside the first user journey and extend it with every feature.

- Use `@playwright/test` with strict TypeScript, isolated contexts and desktop and phone projects. Fixtures own network policy, page errors and test data. Page objects and component helpers own locators and actions. Named specs assert observable outcomes with retrying assertions.
- Test the [privacy commitment](#privacy-and-transparency) from first visit. Inspect requests for household data, including on validation errors. Once the app and regional files load, block all network access and verify that changing strategy and importing a synthetic file still produce the expected results.
- Cover the four homes, versions, exact references, shortlist, filters, sorting, discounts, partial results and crossovers. Add keyboard and accessibility checks and targeted visual regressions for timelines, charts and narrow layouts. Keep numerical edge cases in the engine suite.
- Run the suite in CI from a clean checkout. Make individual tests easy to run locally. Capture failure screenshots, traces and reports using portable data. Verify tests pass alone, together and in parallel, and that a deliberate failure identifies the journey without preventing unrelated tests from running.

Implement the reviewed design with progressive input, side-by-side comparison, local profile import/export and result export. Make clock, energy and price units legible. Test long labels, keyboard navigation, small screens, screen readers, loading, empty results, missing data and recovery from bad files. Avoid reliance on colour alone.

Address the [owner’s feedback on the battery assumptions](design/README.md#explaining-the-battery-assumptions). A household should understand which choice changes battery behaviour, which depends on retailer terms and what happens when it switches each option off. Show which settings a preset changes and when the household has edited them. Consider saving named configurations locally. Keep both refinements out of the SA coverage exercise.

**Done when** every P8d acceptance case has equivalent engine or production UI coverage, or a documented reason for an intentional change. Only then retire the prototype check. Verify the core journey on desktop and mobile and confirm household data stays local. Use the private preview to see whether someone can shortlist offers, explain the trade-offs and revise assumptions without assistance.

### P13. Harden and run a public beta

Set measurable budgets for catalogue size, time to first comparison, worker memory, refresh age and failure handling. Test supported browsers and lower-powered devices. Review permissions, data handling and deployment configuration. Monitor catalogue freshness, coverage drops and publication failures without collecting household traces.

**Done when** alerts and recovery have been exercised, a previous catalogue and site version can be restored, and the nationwide beta has been checked across states, territories and network boundaries. Explain missing coverage separately from a lack of retail choice. Gather feedback from the small hobbyist groups about whether they can find suitable plans and understand the trade-offs.

## Effort and open decisions

No launch date is set. The pre-P8 estimate predates the nationwide scope and expanded household journeys. Use the [measured additions](audit/sapn/study.md#review-effort-for-daily-additions) to separate reusable engineering, per-revision work and evidence review. These familiar revisions cannot predict national review throughput. Re-estimate after representative networks, coverage targets and publishing costs are known.

Choose the hosting provider, release format and performance budgets before launch. Keep AGL Battery Rewards a [partial lead](audit/coverage/README.md#first-supplementary-lead). Accounts, Home Assistant integration, automated battery control, personalised AI advice and exact bill reconciliation are outside the first release.
