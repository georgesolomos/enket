# Enket product and engineering roadmap

[Current position and next assignment](PROGRESS.md) · [Decisions](DECISIONS.md) · [Architecture](ARCHITECTURE.md) · [Checks](TESTING.md#running-the-checks)

**Which electricity plan makes my battery more useful, and what would I have to do differently?** Show the household when to buy, charge or sell, what changes in winter and which conditions could reverse the choice. Show indicative yearly costs where the evidence supports them.

## Phases and completion criteria

**Current focus · [Real plan comparisons](#private-catalogue-for-beta).** Start with a working private comparison for one postcode, then reuse the calculation and source checks across networks. Complete the [January checks](audit/national/20261231-sources.md#independent-baseline-and-deadlines) alongside that work. The [verified fictional preview](PROGRESS.md#combined-verification) remains available for separately authorised [household observation](#household-observation).

Use the [18-network review](audit/national/20261231-networks.md) to prioritise missing alternatives. The [proposed minimums](audit/national/editions.md#proposed-minimum-for-owner-agreement) guide development pending owner agreement for launch. Start private development now. Keep the [release checklist](review/release-readiness.md) and [P13 gates](#p13-harden-and-run-a-public-beta) in place.

### P12. Build the website

**Which plan would I choose for summer, winter, or the whole year?** Follow the [Eucalyptus design](design/eucalyptus.md#comparison-layout). Review the comparison with the owner in Storybook, using the existing controls and the [prototype](design/README.md#historical-prototype) for reference. Get feedback on changes before implementing them. Reuse the reviewed components in a single accessible static site powered by the [national worker](ARCHITECTURE.md#national-household-contract). Keep prototype code, synthetic catalogues, and development tools out of production.

**Integration baseline.** The website’s [Vite scripts](package.json) and [Storybook builder](showcase/config/main.ts) share [one Svelte registration](vite.config.ts). Preserve the development server’s file restrictions and verify both live and static stories when changing this setup. Bundle the national module worker with Vite and retain the independent [esbuild checks](test/bundle.ts). Verify the shipped site and worker exclude review data and Storybook.

**Private preview acceptance.** The [four household journeys](test/plan-comparison.md#four-household-acceptance-cases) must work end to end on desktop and phone. Verify the [comparison interactions](design/eucalyptus.md#comparison-review-checks), exact references, plan conditions, network selection, side-by-side comparisons, offline edits, recovery, accessibility, and [privacy](DECISIONS.md#privacy-and-transparency) in the built site. Use synthetic examples until real distribution is cleared.

#### P12c. Correct the frontend

**Can I trust that these plans match my supply, my settings, and the routine I can follow?** Complete all nine milestones in order as one assignment. Use the [triage](audit/20261231-frontend-triage.md) for worked examples and review IDs. Turn the temporary probes into regression tests. Keep the [approved interface](DECISIONS.md#frontend-and-identity), [worker contract](ARCHITECTURE.md#website-visits), and existing prices. No private archives are needed.

**First, protect decisions in the [current preview](audit/20261231-frontend-triage.md#current-preview).**

| Milestone | Acceptance evidence |
| --- | --- |
| 1. Confirm the network · C2 | In [supply tests](test/site/supply.spec.ts), delay Ausgrid at 2113 and attempt Endeavour. Show progress. Disable the choice and submit button together while waiting, or honour the newer answer. The header and offers must match the accepted choice. Verify town confirmation, **Change home**, and late replies. |
| 2. Recover after an edit · A3 | In [recovery tests](test/site/recovery.spec.ts), fail a local rate edit on the Reward and Export shortlist. Restoring the last valid settings clears the error and enables comparison. Identify unapplied edits, end pending announcements, and verify explicit retry online, offline, and after worker loss. Put failure and withdrawal notices in the main content of both layouts. Check focus and a 44 px retry target. |
| 3. Explain the timer · A11 | At 5000, change only winter solar generation from 100% to 0%. [Routine labels](site/routine-costs.ts) must explain why Balanced costs $420.92 on Base and Set and forget costs $539.68. Only Balanced uses paid top-ups. Neither sells stored solar. Check reversed comparisons, combined actions, Custom sale limits, and withheld costs. Keep advice off blocked plans. |
| 4. Navigate the shortlist · A9 | In [choices](test/site/choices.spec.ts), delay a two-plan comparison and verify pending feedback and stable focus. On a phone, advance through three plans, filter them out, and restore All rates. The visible columns, count, and arrows must agree after restoration and reselection. |

**Next, verify [catalogue changes](audit/20261231-frontend-triage.md#before-the-affected-catalogue-changes) before expanding coverage.** Build fictional editions with the [existing harness](test/site/server.ts). Keep fixtures out of the release.

| Milestone | Acceptance evidence |
| --- | --- |
| 5. Keep offers visible · A4 | After the last recurring offer disappears, both remaining examples appear without reloading. Test each hidden quick filter and the rate menu in [comparison tests](test/site/comparison.test.ts), then exercise a verified edition change in the browser. Preserve saved choices, exact references, stars, and vetoes. |
| 6. Compare feasible routines · A1, C4 | In [limited offers](site/LimitedOffer.svelte), explain why a 1 kW import limit rules out the usual routine while moving 3 kWh to midday allows a $4.80 example day. Test fully constrained days, missing units, and two unavailable dates. For a shift with missing units, explain only the conditional price direction. Withhold unsupported prices, savings, and timer instructions. Check limited pages and mixed lists, including closing details and restoring focus. |
| 7. Explain scheduled rates · A2 | Use the triage’s 11:00–15:00 example. With winter solar at 25%, only the uncapped offer supports a yearly estimate. Distinguish unknown, uncapped, and tiered terms across [bands](site/ui/household.ts), [offer details](site/offers.ts), accessible text, and the [shortlist](site/ui/shortlist-lines.ts). Show when 12¢ replaces 4¢ or flag variation. Check multiple windows, household-only use, and overlapping direct and stored credits. Never extend one example to the year. |

**Finish with bill entry and plan conditions.**

8. **Correct a bill · A13, A6.** On Done and submit, focus the invalid rate, allowance, cap, or time control and associate its error. Update the [existing focus expectation](test/showcase/household.spec.ts#L327). Verify that changing free hours to 15¢ removes a stale **No cap** choice after saving and reopening. Preserve deliberate paid tiers. Returning to free hours requires a valid allowance choice.
9. **Understand the exact offer · A5, A8, D3, A7, A10, C3.** Test [requirements and reasons](site/offers.ts#L190) in both clients. Distinguish equipment limits from refusals, preserve unknown checks, and use natural lists with Oxford commas. Hide empty home sections and zero discount clauses while retaining payment conditions. Distinguish duplicate [source names](site/ui/CatalogueNotice.svelte#L64) by version.

**P12c acceptance · E1–E3.** Reproduce each defect before fixing it. Test independent rules at the [smallest boundary](TESTING.md#choosing-the-test-boundary). Check cancellation, mismatched replies, and exact selections. Run the [required checks](TESTING.md#running-the-checks) for each milestone. At final review, verify the [four journeys](test/plan-comparison.md#four-household-acceptance-cases) offline in Storybook and the built website on desktop and phone. Check privacy, release isolation, keyboard and touch use, focus, and 320 px reflow with doubled text. Add axe checks for supply, coverage gaps, limited plans, shortlists, failures, and withdrawals. Review [site TypeScript coverage](audit/20261231-frontend-triage.md#verification-and-gaps) separately from the existing CI threshold.

Record evidence and remaining uncertainty in [PROGRESS.md](PROGRESS.md) with each local commit. Stop at verified local preview. Leave narrowed selection persistence (A13) for an owner decision. Keep extra battery examples, optional polish (B2, D1, D2, and D4), and speculative guards (A12) outside this assignment.

#### Household observation

**Before beta**, use separately authorised, owner-arranged sessions across regions, including limited-choice areas. Measure time to a useful shortlist against the 15-second goal. Can participants set a timer, recognise a restriction, revise an assumption, and explain a close seasonal trade-off unaided? Check announcements with a screen reader during routine, filter, and reference edits (C1). Record anonymised findings, resolve material misunderstandings with owner feedback, and retest.

#### Private catalogue for beta

**Which real plan could cost less, and what would I have to do?** The [twelve examples](audit/national/validation.md#reserved-answers) test partial answers. Keep that sample intact. Measure progress by the homes that can make a meaningful choice.

1. **Show the first real pair privately.** Start in Adelaide 5000 with two different retailers. Reuse the [earlier worked offers](audit/sapn/study.md) after checking their exact current terms. Compare the same 10 kW solar and 32 kWh usable battery home at [listed rates](DECISIONS.md#approximate-yearly-costs). Show the annual difference, the seasonal trade-off, required actions, and a change that could reverse the choice. Verify prices independently. If an offer lacks the necessary evidence, keep it visible and find another candidate. Use a distinct local catalogue with accurate labels. Keep the default fictional preview and public distribution unchanged.
2. **Repeat across networks.** Automate common schedules and reuse verified source interpretations. Prioritise accessible, comparable alternatives. Keep an explicit reason for each missing comparison. Test a complete positive example for each new structure and protect the conditions that change a decision. For limited supply compare two feasible routines or tariff options, including refusals and cases with no benefit.
3. **Prove the private handover.** Run all four homes at every supported location. Check neighbouring networks, version changes, unsupported areas, and offline edits. Report actual coverage separately from the frozen samples. Record owner decisions and missing evidence for public release.

### P13. Harden and run a public beta

Before activating any real offers, verify the catalogue description on entry, recovery, coverage, limited supply, results, and shortlist screens (B1). Keep fictional labels throughout private preview and eligibility caveats in every release.

Expand reviewed coverage against the P11h inventory. Prioritise locations without useful comparisons and common missing tariff structures. Verify access and prices against current sources. For competitive markets measure how often households have comparable alternatives. For limited markets check whether a different tariff or routine helps on the existing supply. Report unsupported locations separately. Repeat the independent tests on new and changed offers.

**Before making the site public**, meet the agreed coverage targets per network, make gaps visible, clear reuse and attribution, and obtain separate signed approval for each real activation. Verify hosting, cache order, old clients, supported browsers, and lower-powered phones. Set and test budgets for file size, first comparison, memory, age, and failures. Exercise alerts and rehearse both site and catalogue rollback without household tracking.

Check every jurisdiction and boundary again on the hosted build before launch. The [beta is public from day one](DECISIONS.md#regional-evidence-and-rollout). Share the link with friends and coworkers first, then widen outreach to geographically dispersed households. Collect voluntary feedback on whether they can choose a plan and explain the trade-offs. Track coverage losses separately from markets with few alternatives.

## Effort and open decisions

Choose hosting, coverage thresholds, performance budgets, and update cadence from measured results. No launch date or automatic publication. Keep [retailer-specific settlement paused](DECISIONS.md#modelling-scope). Collect proposed enhancements and exclusions in the [feature backlog](BACKLOG.md). Move an idea into a phase here only when its scope and acceptance criteria are agreed.

Keep [R-25](audit/findings.md#at-the-next-maintenance-pass-on-each-path) for the next seasonal calculation change. Measure human review separately at a price reset. Preserve [rights holds](audit/regional/publication.md#source-and-rights-review), [review deadlines](audit/national/editions.md#sources-and-dates), and [manual approval](DECISIONS.md#manual-static-publication).

## Completed work

Historical checks protect the reasoning behind a decision. Old products, quotes, prices and local counts have no privileged place in national acceptance. Keep [study populations](ARCHITECTURE.md#regional-evidence), independent billing, dispatch and private file replay available for investigation.

### Completed through P8d

[Research and simulation](ARCHITECTURE.md#trace-simulation-and-private-files), [design exploration](design/README.md), [evidence review](audit/p8b.md) and [journey inventory](test/plan-comparison.md).

### P9. Generalise comparison across real plans

[Classification](audit/sapn/revisions.md) linked exact offers to household actions. The [readability survey](audit/sapn/baselines.md#production-survey) informed [current guidance](AGENTS.md#readability).

#### P9 household engine refactor

[Preserved results](src/home/README.md#compatibility) through the behaviour-preserving refactor.

#### Evidence and exit criteria

[Local acceptance at `84b563a`](audit/sapn/study.md#regional-outcomes) covered regional outcomes, household decisions, verification, the consumer API and national gaps.

### P10. Make private review manageable

[Scoped corrections, refresh and workload](audit/regional/refresh.md) with [private review history](review/README.md). Human throughput remains unmeasured.

### P11. Publish the catalogue and comparison API

#### P11a. Data-driven regional catalogues

[Regional catalogues and worker validation](audit/regional/catalogues.md) demonstrated additions and withdrawals.

#### P11b. Reliable collection and refresh

[Recovery and expiry](audit/regional/refresh.md#collection-and-manual-review) tested separate evidence clocks.

#### P11c. Nationwide tariff coverage

[Regional examples](audit/regional/tariffs.md) included all eight jurisdictions with narrow coverage.

#### P11d. Static publication

[Local release rehearsal](audit/regional/publication.md) exercised manual approval and rollback with test keys.

#### P11e. Performance and national acceptance

[Desktop and physical phone checks](audit/regional/browser.md) covered the staged sample and monthly fallback. Real hosting, distribution and national readiness remain open.

### P11f. Representative Australian tests

The [pre-website review](audit/regional/comparison.md#household-gaps-at-the-regional-baseline) found an empty ranked list on 16 of 17 routes. The [frozen draw](audit/national/draw.md#frozen-design) separated portable cases, independent private answers and unseen validation. [Acceptance](audit/national/draw.md#acceptance-review) demonstrated a positive case and a rejection or hold in each jurisdiction and recorded [20 discrepancies](audit/national/draw.md#household-discrepancies-at-p11f).

Keep this matrix for future samples. Before comparison, record the dated inventory, eligible population, grouping, method, seed, exclusions and missing evidence. Compare the mix to the inventory and explain deliberate oversampling. Count revisions once across postcode keys. Keep a stable regression set, rotate a portion on refresh and reserve unseen families or networks. Include separate WA and NT sources. Test intersections that could change a choice.

| Dimension | Required cases |
| --- | --- |
| Location | ACT, NSW, NT, QLD, SA, TAS, VIC and WA. Every network proposed for release. Metro, regional and remote supply, shared postcodes, town confirmation, competing retailers, limited choice and unsupported areas. |
| Household | [Four first visits](test/plan-comparison.md#four-household-acceptance-cases) per route using postcode and ownership alone. Test solar with battery, battery only, solar only and neither. Start both systems at 10 kW solar and 32 kWh usable. Vary size, reserve, inverter, heating, evening use, solar yield, import and export limits and willingness to automate. |
| Tariff | Flat and time-of-use prices, free or cheap windows, controlled loads, caps, excess, discounts, export tiers, rewards and retailer control. Include unknown units, conflicts, closed offers and structures we cannot price. |
| Time and change | Local and fixed clocks, half-hour offsets, daylight saving, midnight, weekends, winter and summer, expiry, changed versions and withdrawal. |

Derive expected energy, costs, reversals and holds independently. Compare Node and Chromium against those answers and demonstrate detection of an incorrect answer. Record expected and actual outcomes, gaps and defects by region and tariff. Keep portable unbranded examples, synthetic boundaries and private [source checks](audit/national/draw.md#independent-source-checks) separate. Behaviour tests cannot measure population coverage.

### P11g. One national comparison engine

[Local acceptance](audit/national/validation.md#acceptance-review) resolved all twenty discrepancies and checked [reserved answers](audit/national/validation.md#reserved-answers) and [real alternatives](audit/national/validation.md#real-alternatives). One worker reads mixed terms, distinguishes inspection from switching and honours equipment limits, control refusals and saved choices. [Portability checks](test/helpers/portability.ts) move the same terms across networks and change membership without a worker change. Keep the [builder and worker isolated](TESTING.md#national-comparison-and-validation).

### P11h. Repeatable catalogue updates

The [local rehearsal](audit/national/editions.md#acceptance-review) reproduced two pairs of editions, compared exact changes and exercised interrupted refresh, withdrawal, expiry, monthly fallback and signed rollback. [Four homes](audit/national/editions.md#recovery-and-household-outcomes) retained the last compatible comparison and its age. Report [network measures](audit/national/editions.md#regional-measures) with separate denominators for mapping, collection, review, actions, seasonal and yearly prices.

### Pre-P12 review

[Six local milestones](audit/findings.md#review-reconciliation) checked reserve, timers, refusals, recovery, available charge and price uncertainty. The [remaining work](#effort-and-open-decisions) has separate triggers.

### P12a. Visual comparison and approximate costs

[Local acceptance](audit/national/annual.md#acceptance-review) covered seasonal bands, limits, excess prices, permissions and [demand and solar reversals](audit/national/annual.md#local-actions). The [independent ledger](audit/national/annual.md#independent-annual-answers) agreed on 81 synthetic estimates and 36 orders. The reviewed national selection still has no supported annual amounts.

Retain the [two $50 decisions](DECISIONS.md#approximate-yearly-costs). Match dates, rates, flows, initial and final charge and eligibility. Report errors by group and investigate every error outside ±$50 and every changed choice. Separately test configurable closeness on exact differences, both signs, equality, ties, held values, order, seasonal trade-offs and crossovers.
