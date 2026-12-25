# Enket product and engineering roadmap

[Current checkpoint and next task](PROGRESS.md#next-steps) · [Engineering decisions](PROGRESS.md#code-map-and-invariants) · [Setup](README.md#developer-guide)

**Help a household explain why it would choose one plan over another, and when that choice would change.** A user should be able to compare real offers side by side using their location, hardware and preferences, even if no reliable bill estimate exists.

The owner wants a polished product and expects AI-assisted development throughout. Use that speed for iteration, testing and design review. The sequence below is the working plan. [PROGRESS.md](PROGRESS.md) records what has been implemented and verified.

## Why the priorities changed after P7f

The early work established that accurate battery modelling is feasible under explicit assumptions. The [winter example](src/dispatch/blocks.md) shows why that matters. Selling 6 kWh at a premium earns 90¢ in credits, yet saves only about 6.3¢ on net energy and leaves 3.3 kWh less in storage. The value the owner places on tomorrow morning's reserve changes the choice.

The bigger gap is giving people useful comparisons across real offers. We've been spending increasing effort reconciling individual dollar amounts. **Retailer-specific pricing work is paused after the [P7g export exercise](review/exports.md).** Resume it when a concrete household decision needs it. Reliable simulation remains valuable as an optional deeper view.

A useful comparison can start with [a simpler question](audit/sapn/README.md#independent-hardware-checks). Does a fourth free hour help? For the pilot household at 1 kW house demand, three hours already fill the available battery space. At 3.7 kW heating demand, the fourth hour allows another 2.3 kWh into the charger. Both are physical estimates. The retailer's cap, circuit rules and permissions still matter.

## Decisions to preserve

- Start with hardware and preferences. Historical grid readings reflect the old controller and tariff. Keep NEM12 optional. Provide editable summer, winter and cloudy-day assumptions without requiring telemetry.
- Two identical systems can have different shortlists. Respect hard vetoes and show what changes with priorities such as stability, surplus income, reserve and willingness to automate. Explain effort in concrete actions. Avoid a universal score, annual prediction or default winner.
- Make free charging and premium feed-in windows first-class comparison features. Distinguish imports, exports and rewards. Keep a useful export schedule visible if import pricing is algorithmic. Defer wholesale simulation and explain market exposure separately.
- Distinguish advertised terms, household eligibility, physical capability, willingness, contractual permission and priced results. Attach uncertainty to the affected feature. Preserve useful facts, the question to resolve and its impact. A missing allowance is unknown. A timed export rate is not automatically a premium.
- Follow the [VPP policy and revision-specific ZEROHERO exception](PROGRESS.md#code-map-and-invariants). Assume participation for a VPP-labelled offer unless clearly optional or specifically reviewed. Check retailer control, reward access and battery export rights independently.
- No accounts for the first release. Keep profiles, traces, results and file import/export local. Use deterministic extraction first. AI may propose cited interpretations in a private review process. Human approval of a note grants no pricing or dispatch authority.

## Readiness baseline at P7f

This is an engineering assessment of the local prototype. The December 2026 archive is a selected historical sample. Its counts measure behaviour on those records and do not establish current market coverage.

| Area | Evidence and implication |
| --- | --- |
| Core engine | Strict application TypeScript, runtime validation, exact arithmetic, conservation tests and browser worker parity are strong foundations. Retain the implementation and test cases. P7f passed 228 tests across three time zones. |
| Comparison | [Archive replay](audit/readiness.mjs) preserved 214 of 981 offers with a timed zero import tier or timed export band. The example household had 922 exclusions and 59 pending comparisons. No approved real bills. [Captured offers](src/comparison/compare.ts) deliberately supply evidence only. |
| Regional coverage | Of 71 captures matching Adelaide 5000 and SA Power Networks, 13 had either feature. Only three matched the [explicit window studies](audit/sapn/windows.ts). Of the other ten, seven listed a three-hour 24 kWh window, two a six-hour 15 kWh weekend window and one had timed exports. These are candidates for shared rules, subject to individual conditions. |
| Export ambiguity | Of 105 captures with timed exports, 31 contained at least two bands with identical windows and date bounds. Five had a pair of single-rate daily bands, one with a 30 kWh volume and one with no volume. All five were CovaU. Matching structure alone proves no tier order. |
| Review workload | The separate GloBird snapshot verified 358 details with 346 pending review contexts across 62 wording groups. Group for triage, retain scope and evidence for each decision. |
| Engineering hygiene | The [configured check](tsconfig.json) covers source only. A broader strict TypeScript check found 73 diagnostics in older tests, 11 in audit, 3 in discovery and 59 in ingest. These are test typing issues. CI and performance baselines remain outstanding. |
| Public operation | The collector and internal APIs work locally. Public catalogue generation, freshness policy, scheduled publishing, monitoring, website and deployment are outstanding. Raw captures and test decisions remain private. |

The regional and overlap breakdowns came from an exploratory replay. Reproduce the population from [readiness](audit/readiness.mjs), match the [pilot household](audit/sapn/pilot.ts) and pass actual digests to [compareWindows](src/comparison/windows.ts). Count each offer once. Turn those checks into repeatable coverage reports in P9. Keep the discovery archive and the collector snapshot separate.

## Target architecture

1. A scheduled Node collector stores exact responses and versioned manifests privately. Interpretation and review run here. Public requests never depend on a live regulator or AI call.
2. A publisher validates an explicit selection of fields and releases immutable, versioned catalogue files with a small current-version manifest. Start with one network. [Storage and endpoint sketches](README.md#architecture-and-storage) are proposals.
3. A browser worker uses the same pure TypeScript engine as Node. A small comparison API accepts the household, preferences, catalogue and seasonal assumptions. It returns comparable facts, explanations, conditions and optional calculations. The UI renders these without reconstructing tariff logic.
4. Serve enket.au and public data through static hosting and caching. Revisit a query service only if measured size, latency or freshness needs justify it. The owner already holds the domain.

The catalogue API distributes public data. The household comparison API can be a local function. Existing [private report files](src/report/README.md) serve a different purpose. Preserve v1 replay and introduce explicit versioning for incompatible changes.

## Phases and completion criteria

### P7g. Finish the export rehearsal (complete)

The [worked example](review/exports.md) checks successive rates under two clocks. The same direct solar sales earned 35¢ or 25¢ under the test assumptions. Overlap alone cannot establish a combined rate. Unknown origins and unconfirmed battery rights still withhold the credit. See the [checkpoint](PROGRESS.md#next-steps) for the transition to P8a.

### P8a. Define the household comparison

Start by sketching one side-by-side comparison using the [four pilot offers](audit/sapn/README.md). Show the same home twice, once prioritising predictable costs and backup, once seeking more export income. Compare summer and winter, then a cloudy spell. Use the existing pilot numbers where supported. Label unknowns and illustrative assumptions.

- Decide which inputs are essential up front, which are optional and which questions appear only when they change the comparison.
- Specify the first view and drill-down. Include local time windows, days, rates, caps and excess terms, usable energy, effort, restrictions, evidence age and unanswered questions. Keep assumptions and units visible.
- Demonstrate a hard veto, a conditional feature, an unresolved clock and a useful comparison with no bill. Check what users see when a benefit is absent, unknown, physically unreachable or requires enrolment.

**Done when** the owner can review a concrete mockup or worked comparison, identify why each plan might suit a household and see which fields the backend must supply. Capture feedback and open decisions before finalising the interface. Production UI work follows later.

### P8b. Reassess the backend against that design

Map each required field to its source, transformations, confidence, missing-data behaviour and tests. Compare [evidence](src/comparison/evidence.ts), [screening](src/opportunities/screen.ts), [window estimates](src/comparison/windows.md), [scenarios](src/comparison/README.md) and [reports](src/report/README.md). Identify what to keep, consolidate, isolate as research or defer. Preserve working edge cases.

**Done when** one proposed comparison interface and example responses cover P8a, including partial data and exclusions. Document gaps, ownership of logic and a migration path. No frontend should need to choose trusted assumptions or interpret raw retailer terms.

### P8c. Establish engineering standards

Fix the older test diagnostics and add explicit type checks for tests and examples. Standardise formatting and linting. Automate clean installs, strict checks, portable tests and worker parity in CI. Keep private replays optional. Consolidate duplicated schemas or tariff logic only where semantics agree. Establish representative performance measurements.

**Done when** a clean checkout can run the documented checks without private data, regressions fail CI and the supported public module boundaries are clear.

### P9. Generalise comparison across real plans

Build reusable rules for the observed window shapes. Exercise them against the 13 regional cases and the wider archive. Preserve raw source precision and dates. Include shared allowances, weekend restrictions, price tails, conflicting clocks and missing evidence. Keep exceptions narrowly scoped. Provide editable seasonal assumptions and show the effect of changing them.

**Done when** every regional case has an explained outcome through the P8 interface, including unsupported cases. Measure feature visibility, conditional hardware estimates, confirmed permissions and priced results separately. Record denominators and regressions. Validate comparisons with different household priorities without requiring a simulation.

### P10. Make private review manageable

Use the [review workflow](review/README.md), [prompt](review/prompt.md) and [proposal schema](review/proposal.schema.json) as the starting point for an optional local AI bridge. Prioritise ambiguities that affect user decisions. Reuse wording for triage. Keep evidence for displaying a claim separate from the stronger requirements for calculating a price.

**Done when** a reviewer can inspect citations, correct or reject proposals, approve scoped findings, expire or revoke them and see what changed after refresh. Demonstrate that changed evidence cannot inherit unsupported authority. Measure review workload on a real batch.

### P11. Publish the catalogue and comparison API

Harden the [collector](src/ingest/snapshot.ts) and [store](src/ingest/store.ts). Address malformed details, interrupted runs and stale locks, retention, response metadata, retry limits and stale retailers even when no error was reported. Preserve the last known good data with visible age. Infer withdrawal only from complete listings.

**Done when** a scheduled build produces a validated, versioned regional catalogue and a browser worker can compare it locally. Check reuse rights and provenance before publication. Exercise failed refresh, partial coverage, withdrawal, stale-data handling, atomic publication and rollback. Exclude private evidence, household inputs, test approvals and raw prose from public files.

### P12. Build the website

Implement the reviewed design with progressive input, side-by-side comparison, local profile import/export and result export. Make clock, energy and price units legible. Test long labels, keyboard navigation, small screens, screen readers, loading, empty results, missing data and recovery from bad files. Avoid reliance on colour alone.

**Done when** representative users can compare offers, explain what matters for their own battery and revise assumptions without assistance. Verify the core journey on desktop and mobile and confirm household data stays local.

### P13. Harden and run a public beta

Set measurable budgets for catalogue size, time to first comparison, worker memory, refresh age and failure handling. Test supported browsers and lower-powered devices. Review permissions, data handling and deployment configuration. Monitor catalogue freshness, coverage drops and publication failures without collecting household traces.

**Done when** alerts and recovery have been exercised, a previous catalogue and site version can be restored, limitations are visible, and beta feedback confirms users understand the trade-offs. Expand networks only after reviewing coverage and support capacity.

## Effort and open decisions

The original rough estimate was **23–45 engineering days**, excluding frontend implementation, ongoing retailer research, external evidence acquisition and legal review. It assumed one experienced engineer and a focused first release. AI assistance may shorten implementation. Re-estimate after P8b using the actual scope and measured progress. No launch date has been set.

| Work | Engineering days |
| --- | ---: |
| P7g export exercise | 1–2 |
| P8a–b product and architecture review | 2–4 |
| P8c cleanup and CI | 2–4 |
| P9 feature coverage and comparison | 5–10 |
| P10 review workflow | 3–7 |
| P11 collection hardening | 3–5 |
| P11 catalogue and API | 4–8 |
| P13 deployment, monitoring and verification | 3–5 |

Keep the launch network, minimum coverage, review workload, performance budgets, hosting provider and exact API shape open until the relevant phase. SA Power Networks is the pilot. AGL Battery Rewards remains a partial [coverage lead](audit/coverage/README.md). Optional telemetry, flexible demand, wider wholesale modelling and accounts can be reconsidered after the core comparison proves useful.
