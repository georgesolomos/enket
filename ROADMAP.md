# Enket product and engineering roadmap

[Current position and next assignment](PROGRESS.md) · [Decisions](DECISIONS.md) · [Architecture](ARCHITECTURE.md) · [Checks](TESTING.md#running-the-checks)

**Which electricity plan makes my battery more useful, and what would I have to do differently?** Show the household when to buy, charge or sell, what changes in winter and which conditions could reverse the choice. Show indicative yearly costs where the evidence supports them.

## Phases and completion criteria

**Current focus · [Build the website](#p12-build-the-website).** The [national engine](src/national/README.md) and [Svelte components](site/README.md) work locally. The first production page has been retired. There is no deployable website yet. The [reviewed sample](audit/national/editions.md#regional-measures) has no supported annual prices and remains on distribution hold.

### P12. Build the website

**Which plan would I choose for summer, winter or the whole year?** Follow the [Eucalyptus design](design/eucalyptus.md#comparison-layout). Review the comparison with the owner in Storybook, using the existing controls and the [prototype](design/README.md#historical-prototype) for reference. Get feedback on changes before implementing them. Reuse the reviewed components in a single accessible static site powered by the [national worker](ARCHITECTURE.md#national-household-contract). Keep prototype code, synthetic catalogues and development tools out of production.

**After design approval**, add Vite’s `dev`, `build`, and `preview` scripts for the website. Register Svelte once in a root `vite.config.ts`. Point the [Storybook builder](showcase/config/main.ts) at it with `viteConfigPath` because automatic discovery starts in `showcase/`. Remove the duplicate plugin registration, keep the development server’s file restrictions, and check both live and static stories. Bundle the national module worker with Vite and retain the independent [esbuild checks](test/bundle.ts). Verify the shipped site and worker exclude review data and Storybook.

**Ready for private preview when** the [four household journeys](test/plan-comparison.md#four-household-acceptance-cases) work end to end on desktop and phone. Verify the [comparison interactions](design/eucalyptus.md#comparison-review-checks), exact references, plan conditions, network selection, side-by-side comparisons, offline edits, local files, recovery, accessibility and [privacy](DECISIONS.md#privacy-and-transparency) in the built site. Use synthetic examples until real distribution is cleared.

**Before beta**, observe households across regions, including limited-choice areas. Measure time to a useful shortlist against the 15-second goal. Can participants set a timer, recognise a restriction, revise an assumption and explain a close seasonal trade-off unaided? Resolve material misunderstandings and retest.

### P13. Harden and run a public beta

Expand reviewed coverage against the P11h inventory. Prioritise locations without useful comparisons and common missing tariff structures. Verify access and prices against current sources. For competitive markets measure how often households have comparable alternatives. For limited markets check whether a different tariff or routine helps on the existing supply. Report unsupported locations separately. Repeat the independent tests on new and changed offers.

**Release only when** agreed coverage targets are met per network, gaps are visible, reuse and attribution are cleared and each real activation has separate signed approval. Verify hosting, cache order, old clients, supported browsers and lower-powered phones. Set and test budgets for file size, first comparison, memory, age and failures. Exercise alerts, site and catalogue rollback without household tracking.

Check every jurisdiction and boundary again on the hosted build. After private preview, invite geographically dispersed households and collect voluntary feedback on whether they can choose a plan and explain the trade-offs. Track coverage losses separately from markets with few alternatives.

## Effort and open decisions

Choose hosting, coverage thresholds, performance budgets and update cadence from measured results. No launch date or automatic publication. Keep [retailer-specific settlement paused](DECISIONS.md#modelling-scope). Defer wholesale and subscription pricing, detailed weather, broader questionnaires and additional discounts. Accounts, automated battery control, personalised AI advice, integrations and exact bill reconciliation remain outside the first release.

Open items from earlier phases still apply. Follow the [five remediation triggers](audit/findings.md#remediation-review-follow-ups). Measure human review separately at a price reset. Agree [minimum coverage](audit/national/editions.md#proposed-minimum-for-owner-agreement) per network before beta. Preserve [rights holds](audit/regional/publication.md#source-and-rights-review), [review deadlines](audit/national/editions.md#sources-and-dates) and [manual approval](DECISIONS.md#manual-static-publication).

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

[Local files and worker validation](audit/regional/catalogues.md) demonstrated additions and withdrawals.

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
