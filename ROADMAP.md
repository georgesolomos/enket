# Enket product and engineering roadmap

[Current position and next assignment](PROGRESS.md) · [Decisions](DECISIONS.md) · [Architecture](ARCHITECTURE.md) · [Checks](TESTING.md#running-the-checks)

**Which electricity plan makes my battery more useful, and what would I have to do differently?** Show the household when to buy, charge or sell, what changes in winter and which conditions could reverse the choice. Show indicative yearly costs where the evidence supports them.

## Phases and completion criteria

The [pre-website review](audit/regional/comparison.md) found that the engine could load examples around Australia while the ranked list stayed empty on 16 of 17 routes. The [national tests](audit/national/draw.md#acceptance-review) measured this gap. The [national worker](audit/national/validation.md#acceptance-review) now shows useful examples without requiring a yearly price. [P0–P11e](#completed-work) remain local evidence.

| Order | What a household should be able to trust |
| --- | --- |
| [P11f · Measured locally](audit/national/draw.md#acceptance-review) | We tested situations like mine across Australia. |
| [P11g · Verified locally](audit/national/validation.md#acceptance-review) | My location, equipment and choices determine what I can do. |
| [P11h · Rehearsed locally](audit/national/editions.md#acceptance-review) | I can tell how current the information is and recover from a failed update. |
| [Pre-P12 review fixes](audit/findings.md#review-reconciliation) · Milestones 1–6 verified locally | My reserve, local timer and refusals matter. I can keep using the last verified comparison after a failed update. In detailed checks, I can see the whole charge available and which prices depend on uncertain evidence. |
| **[P12a · Verified locally](audit/national/annual.md#acceptance-review)** | I can compare local hours and see which assumptions reverse a close choice. Annual accuracy was tested on matched examples. Reviewed yearly prices remain held. |
| [P12b](#p12b-production-frontend) then [P12c](#p12c-private-preview-and-usability) | I can compare routines, understand estimates and use the site privately on my phone. |
| [P13](#p13-harden-and-run-a-public-beta) | Coverage is measurable, limitations are visible and the service can recover. |

**Production rule.** Use one [national comparison path](DECISIONS.md#regional-evidence-and-rollout) from reviewed evidence to the browser. No prototype code, pilot-only catalogue, Adelaide fallback or special treatment for a remembered plan. Keep genuine differences in local law, supply, clocks and tariff terms. Identify exact versions for evidence, updates and saved choices. A name or ID alone cannot select a calculation, grant access or establish a price.

### P11f. Representative Australian tests

**Can we detect a bad answer before a household relies on it?** Build the acceptance suite first. Select by the decisions a tariff requires, independently of earlier favourites or which results the engine can already price.

1. **Define the sample before running comparisons.** Record the dated source inventory, eligible population, grouping, selection method and seed, exclusions and missing evidence. Draw from each network and tariff type, including separately sourced WA and NT tariffs. Compare the sample mix with the inventory and explain any overrepresentation of rare cases. Count a revision once across repeated postcode keys. Keep a stable regression set, reserve unseen families or networks for validation and rotate a portion on refresh.
2. **Cover the following situations.** Record which cases exercise each row. Include ordinary tariffs as well as battery offers. Check intersections where the answer could change.

| Dimension | Required cases |
| --- | --- |
| Location | ACT, NSW, NT, QLD, SA, TAS, VIC and WA. Every network proposed for release. Metro, regional and remote supply, shared postcodes, town confirmation, competing retailers, limited choice and unsupported areas. |
| Household | [Four first visits](test/plan-comparison.md#four-household-acceptance-cases) per route using postcode and ownership alone. Test solar with battery, battery only, solar only and neither. Start both systems at 10 kW solar and 32 kWh usable. Vary size, reserve, inverter, heating, evening use, solar yield, import and export limits and willingness to automate. |
| Tariff | Flat and time-of-use prices, free or cheap windows, controlled loads, caps, excess, discounts, export tiers, rewards and retailer control. Include unknown units, conflicts, closed offers and structures we cannot price. |
| Time and change | Local and fixed clocks, half-hour offsets, daylight saving, midnight, weekends, winter and summer, expiry, changed versions and withdrawal. |

3. **Establish independent answers.** Check exact sources, dates and eligibility privately. Work out energy, costs, reversals and reasons to withhold amounts independently of the engine. Use portable, unbranded cases for public tests and synthetic edge cases for boundaries. Neither counts towards real coverage. Keep private replays separate.
4. **Measure today's failures.** Compare Node and the browser worker with those answers. Reproduce the [household gaps](audit/regional/comparison.md#household-gaps-at-the-regional-baseline) including zero exports, a saved unranked example, disputed enrolment and refusal of mandatory control. Record unsupported behaviour explicitly without blessing it as correct or leaving CI broken.

**Exit** · A clean checkout can replay the portable cases. A coverage table shows expected versus actual choices, missing cases and outstanding defects by region and tariff type. Each jurisdiction has a verified positive case alongside negative tests. Demonstrate that a wrong expected result is detected. Save the independent validation set for P11g and P12a. This sample tests behaviours and cannot estimate the share of Australians served.

### P11g. One national comparison engine

**What can I actually do at my address?** Work through the [failures from P11f](audit/national/draw.md#household-discrepancies-at-p11f) in separate milestones.

1. **Remove geographic and product shortcuts.** Replace [network-specific file types](src/home/regions.ts), [pilot assembly](src/ingest/regional-release.ts), [named request fields and default solar profile](src/home/day.ts) with reviewed, versioned location and tariff facts and shared calculation rules. Allow recurring offers, dated actions and strategy examples together on any network. Use explicit local assumptions or hold dependent amounts. Move [product exceptions](src/interpret/vpp.ts) to scoped evidence and flag contradictory changes. Keep independent validation, exact scope, dates, permissions and verified benefits above regulated minimums.
2. **Respect physical limits.** Apply import, export, inverter, reserve and charging choices to direct solar, stored energy, refills, costs, rankings and crossovers. Account for curtailed energy. Test zero export separately from declining stored sales, and free charging separately from all grid charging. Show a choice reversal with independent arithmetic.
3. **Separate inspection, switching and ranking.** Give every local result a label, action, conditions, saved status and reason for any missing amount. Preserve search, stars and exact pins through filters. Distinguish an unranked example, unavailable area, expired version and withdrawal. Only compare like costs. A refusal of required participation or control blocks a recommendation even when its filter is hidden. Withhold switching prompts on disputed enrolment. Label hypothetical actions separately from the selected routine.
4. **Prove portability.** Run the same terms under new identities and on different networks with equivalent conditions. Then vary one relevant fact and check the expected change. Add and withdraw a familiar tariff without changing worker code. Check mixed files, invalid replacements and the last compatible release. Isolate historical callers and research tools from production builds.

**Exit** · Pass the P11f journeys and unseen cases in Node and Chromium, including a real comparable pair outside the original pilot and a useful limited-choice example. Reconcile every difference against independent expectations. Enforce dependency checks on the production builder and worker. A build with the prototype, pilot tables and historical test selections absent must work. Record remaining evidence gaps as explicit partial results or unsupported areas.

### P11h. Repeatable catalogue updates

**Can I rely on this comparison after prices change?**

- Build a fresh, changed edition from independently reviewed inputs. Remove reliance on [pinned sample commands](src/ingest/publish.ts) and test fixtures. Compare with the last activated edition, or an explicit starting edition for rehearsal. Preserve withdrawal notices across partial retries. Check the operator commands in isolated directories, including invalid inputs and private diagnostics.
- Rehearse change, withdrawal, failed collection, expiry, monthly fallback and signed rollback locally with test authority. Check earlier deadlines and weekly changes during active use. Measure human review effort separately from engineering at a price reset. Keep [manual approval](DECISIONS.md#manual-static-publication).
- Bound downloads and body reads. Supersede stalled requests, ignore late replies and preserve the last compatible comparison with its age. Test rapid moves, future device dates, clocks behind the build, stale data, offline edits and independent evidence cutoffs.
- Report [regional measures](audit/regional/tariffs.md#regional-measures) for each network with denominators. Separate mapped locations, collected listings, reviewed terms, useful actions, seasonal costs and yearly costs. Record unresolved rights, attribution, missing sources and the next review dates.

**Exit** · Rebuild and verify identical files from identical inputs. Explain what changed for all four homes across two editions and recover from an interrupted refresh. Propose minimum useful coverage per network for owner agreement before beta. Keep release holds in place.

### P12. Build the website

#### P12a. Visual comparison and approximate costs

**When should I buy, charge or sell?** Return local time bands, changes by season, limits, excess rates, permissions and gaps from the worker. Show how editable demand and solar assumptions reverse a choice. Preserve useful actions without a yearly cost.

**Exit** · Verify the [two independent $50 decisions](DECISIONS.md#approximate-yearly-costs) across the national sample. Compare simplified yearly costs with matched detailed calculations covering the same dates, rates, flows, initial and final charge and eligibility. Report errors by group, investigate every error outside ±$50 and every changed choice. Withhold unsupported estimates. Separately test configurable closeness on unrounded absolute differences strictly below $50 by default, both signs, exact equality, ties, held values, ordering, seasonal trade-offs and crossovers.

#### P12b. Production frontend

Build a separate, accessible website around the verified worker. Begin with postcode and two ownership answers. Explain additional network questions only where needed. Support side-by-side comparison, exact references, search, shortlist, sorting, filters, discounts and local profile and result files. Show [what each preset changes](design/README.md#explaining-the-battery-assumptions), what the household edited and what requires retailer consent. Version the file format, check units and disclose unsupported settings. Recalculate against trusted offers.

- Use strict TypeScript and isolated `@playwright/test` desktop and phone projects from the first journey. Keep network policy and test data in fixtures, browser actions in page helpers and observable outcomes in independent specs. Cover keyboard and screen reader use, narrow layouts, legible units, visual changes, bad files and recovery. Avoid colour-only cues. Run alone, in parallel and in clean CI. Confirm a deliberate failure identifies the journey without blocking others.
- Verify [privacy](DECISIONS.md#privacy-and-transparency) on success, errors and redirects. Inspect requests from first load. Block the network after loading and repeat edits and file imports. Keep household inputs, results and traces local.
- Replace [historical journey checks](test/plan-comparison.md) with equivalent national engine or UI tests, recording intentional differences. Remove the prototype page, duplicate pricing, embedded data, curation and superseded checks as replacements land. Update entry points, CI and guides.

**Exit** · All four journeys work on desktop and mobile using the national engine. No runnable prototype remains. Test the production bundle for forbidden dependencies and household data leakage.

#### P12c. Private preview and usability

Observe households across different regions, including limited-choice areas. Use synthetic examples until real distribution is cleared. Measure time to a useful shortlist against the 15-second goal.

**Exit** · Participants can set a timer, recognise a restriction, revise an assumption and explain a close seasonal trade-off unaided. Resolve material misunderstandings and retest before beta.

### P13. Harden and run a public beta

Expand reviewed coverage against the P11h inventory. Prioritise locations without useful comparisons and common missing tariff structures. Verify access and prices against current sources. For competitive markets measure how often households have comparable alternatives. For limited markets check whether a different tariff or routine helps on the existing supply. Report unsupported locations separately. Repeat the independent tests on new and changed offers.

**Release only when** agreed coverage targets are met per network, gaps are visible, reuse and attribution are cleared and each real activation has separate signed approval. Verify hosting, cache order, old clients, supported browsers and lower-powered phones. Set and test budgets for file size, first comparison, memory, age and failures. Exercise alerts, site and catalogue rollback without household tracking.

Check every jurisdiction and boundary again on the hosted build. After private preview, invite geographically dispersed households and collect voluntary feedback on whether they can choose a plan and explain the trade-offs. Track coverage losses separately from markets with few alternatives.

## Effort and open decisions

Choose hosting, coverage thresholds, performance budgets and update cadence from measured results. No launch date or automatic publication. Keep [retailer-specific settlement paused](DECISIONS.md#modelling-scope). Defer wholesale and subscription pricing, detailed weather, broader questionnaires and additional discounts. Accounts, automated battery control, personalised AI advice, integrations and exact bill reconciliation remain outside the first release.

## Completed work

Historical checks protect the reasoning behind a decision. Old products, quotes, prices and local counts have no privileged place in national acceptance. Keep [study populations](ARCHITECTURE.md#regional-evidence), independent billing, dispatch and private file replay available for investigation.

### Completed through P8d

[Research and simulation](ARCHITECTURE.md#trace-simulation-and-private-files), [design exploration](design/README.md), [evidence review](audit/p8b.md) and [journey inventory](test/plan-comparison.md).

### P9. Generalise comparison across real plans

#### P9 delivery order

[Classification](audit/sapn/revisions.md) through household comparisons and a regional sample. Follow the [current sequence](#phases-and-completion-criteria) for new work.

#### P9 engineering quality

[Readability review](audit/sapn/baselines.md#production-survey) and [ongoing guidance](AGENTS.md#readability).

#### P9 household engine refactor

[Preserved results](src/home/README.md#compatibility) through the behaviour-preserving refactor.

#### Evidence and exit criteria

[Local acceptance at `84b563a`](audit/sapn/study.md#regional-outcomes) covered regional outcomes, household decisions, verification, the consumer API and national gaps.

### P10. Make private review manageable

#### P10 implementation sequence

[Scoped corrections, refresh and workload](audit/regional/refresh.md) with [private review history](review/README.md). Human throughput remains unmeasured.

### P11. Publish the catalogue and comparison API

#### P11a. Data-driven regional catalogues

[Local files and worker validation](audit/regional/catalogues.md) demonstrated additions and withdrawals.

#### P11b. Reliable collection and refresh

[Recovery and expiry](audit/regional/refresh.md#collection-and-manual-review) tested separate evidence clocks.

#### P11c. Nationwide tariff coverage

[Regional examples](audit/regional/tariffs.md) included all eight jurisdictions with narrow coverage.

#### P11d. Static publication

[Local release rehearsal](audit/regional/publication.md) exercised manual approval and rollback with test keys.

#### P11e. Performance and national acceptance

[Desktop and physical phone checks](audit/regional/browser.md) covered the staged sample and monthly fallback. Real hosting, distribution and national readiness remain open.
