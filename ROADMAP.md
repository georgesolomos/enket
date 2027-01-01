# Enket product and engineering roadmap

[Current position and next assignment](PROGRESS.md) · [Decisions](DECISIONS.md) · [Architecture](ARCHITECTURE.md) · [Checks](TESTING.md#running-the-checks)

**Which electricity plan makes my battery more useful, and what would I have to do differently?** Show the household when to buy, charge, or sell, what changes in winter, and which conditions could reverse the choice. Show indicative yearly costs where the evidence supports them.

## Phases and completion criteria

**Goal.** A public Australian beta where a household can start with a
postcode and two ownership answers, find options for its supply, and
understand the cost, the routine, and what could reverse the choice.
Compare every applicable residential electricity plan, including
ordinary market, standing, regulated, and battery offers. On
limited supplies, explain which tariffs or routines could help.

**[P13d](audit/market/experience.md) verified locally.**
[P13e](#p13e-keep-plans-current-and-confirm-distribution-rights) is open.
[Plan coverage](#compare-every-applicable-plan) comes first.
Public release remains held. The owner will gather [informal feedback](#household-observation)
when sharing the beta.

The [P13c study](audit/market/prices.md#household-results) checked four
homes on 2,981 feed supplies and three additional WA and NT supplies.
On 2,559 feed supplies, households could compare annual estimates from
different retailers. On 71, only unverified listings were available.
Ordinary offers changed 11 prior Victorian solar-only shortlists.
Keep those dated results separate from the [current regional examples](audit/market/whole-day.md),
[original private selection](audit/national/private.md#private-acceptance),
and [older twelve](audit/national/validation.md#reserved-answers).

### P13. Harden and run a public beta

| Phase | What the household gains | Evidence needed to finish |
| --- | --- | --- |
| [P13a](#p13a-measure-the-whole-market) | An explanation for missing offers | Full inventory, comparison gaps, and size measurements |
| [P13b](#p13b-expand-the-private-website) | Useful options for the confirmed supply | Supported offers and gaps checked against the inventory |
| [P13c](#p13c-verify-prices-and-household-choices) | Trustworthy prices and clear limits | Independent checks of costs, decisions, and withheld amounts |
| [P13d](#p13d-prove-the-experience-with-real-choices) | A shortlist and routine people can explain | Realistic local journeys, accessibility checks, and retesting |
| [P13e](#p13e-keep-plans-current-and-confirm-distribution-rights) | Compare all applicable plans at current rates | Full inventory reconciliation, comparable prices, specific exclusions, repeatable updates, and reuse checks |
| [P13f](#p13f-verify-the-release-candidate) | Reliable comparisons on supported devices | Hosted trials, recovery drills, and release review |
| [P13g](#p13g-deploy-the-public-beta) | Public access | Authorised deployment and live verification |

**What counts as useful?** Apply the [coverage decision](DECISIONS.md#regional-evidence-and-rollout). A household can compare credible alternatives for its supply, understand what to do differently, and see what could reverse the result. Where switching is limited, comparing feasible tariffs or routines can help, including showing when a change brings no benefit. Report these outcomes separately from missing answers. Counts of listings or postcodes alone cannot measure people helped.

**What counts as covered?** Follow the [owner decision](DECISIONS.md#regional-evidence-and-rollout).
Account for each revision, supply, and home. Only count an annual switch
option when it enters the comparison. Preserve exact IDs and conditions
when grouping variants. Show what remains uncertain beside the decision
and avoid claims about the cheapest plan across an incomplete market.

**Delivery order.** P13a–d established the inventory, private website,
price checks, and local journeys on dated selections. Start the remaining
P13e work with [all plans](#compare-every-applicable-plan), then repeat
the refresh and release checks on the expanded candidate. Keep hosting
work light until P13f. Require all previous exit evidence before P13g.
Each subphase is a separate assignment. Use [source checks](#source-checks-throughout-p13)
when refreshing the catalogue.

| Work that can proceed together | Outcome to share |
| --- | --- |
| Catalogue and comparison | The inventory, price gaps, and complete private editions drive [P13a](#p13a-measure-the-whole-market) through [P13c](#p13c-verify-prices-and-household-choices). |
| Product and validation | Check realistic choices against independent expectations, including large lists and [limited supply](#household-observation). |
| Maintenance and clearance | Track exceptions, update effort, and reuse evidence during development. Defer provider configuration and incident drills to [P13f](#p13f-verify-the-release-candidate). |

#### P13a. Measure the whole market

**Which plans are we missing for my supply, and why?** Run a private diagnostic before choosing new calculations. Keep reusable collection and classification code in the repository with portable tests. Keep raw responses, review notes, and selections private. Start with the [31 December inventory](audit/national/20261231-sources.md), [network queue](audit/national/20261231-networks.md), and [scale finding](audit/20261231-repository-review.md#catalogue-scale). Keep one writer per fresh private store and the original captures read-only.

1. Record the comparison time and verify the current retailer directory, complete listings, exact details, and independent WA and NT source inventories. Track missing retailers, unavailable endpoints, pagination failures, withdrawals, successor IDs, and known future starts or ends. A failed fetch cannot establish absence.
2. Reconcile unique source revisions by endpoint, opaque ID, and update. Separately count postcode and distributor scopes after exclusions. Include shared postcodes, town confirmation, remote and embedded supply, and unmapped neighbours. Record which addresses need additional checks. A postcode mention establishes a candidate only.
3. Attempt each in-scope revision through existing interpretation, projection, and comparison paths. Count explicit failures at each stage, including unsupported structures and missing evidence. Test the [four homes](test/plan-comparison.md#four-household-acceptance-cases) using postcode and ownership answers alone. Shared calculations may be reused only for demonstrably equivalent scopes. Measure actual data duplication, file limits, build time, and comparison cost on dense networks. Keep failed cases in the denominator.

**Exit evidence.** A repeatable private run, an independently reconciled inventory, and a per-network report. Show collected, in date, excluded with reason, uncertain, accessible subject to checks, and unreviewed totals with clear denominators. Cross-tabulate annual pairs, distinct retailers, seasonal estimates, limited actions, and missing answers by home and supply. Explain overlaps. Verify representative successes and rejections against source fields. Record the time spent on evidence review separately from engineering. Rank the remaining work by affected homes, potential changes of leader, and review effort. Flag incomplete sources explicitly. Stop before changing price rules, building another curated sample, or provisioning hosting.

#### P13b. Expand the private website

**What can I compare for my supply, and what might be missing?** Turn the diagnostic into a repeatable private build. Start with the [dense network measurements](audit/market/results.md#dense-comparisons). Separate packaging from pricing changes. Reuse reviewed facts within their exact scope and retain original evidence privately.

- Address duplication in one current format. Prove a dense comparison through the builder, worker, and built site. Preserve independent commitments, local postcode resolution, exact references, and offline edits. Keep household inputs out of requests. Exercise incompatible editions and bounded downloads.
- Expand where an additional ordinary or battery offer gives a household a choice, adds a competing retailer, or could reverse the result. Include limited-supply options such as the WA and NT routines. Show the difference between missing evidence and limited choice. Check neighbours, exclusions, revised offers, and failed refreshes.

**Exit evidence.** Show which households gained alternatives against [P13a](audit/market/results.md#household-answers). At a stated comparison instant, reconcile the intended selection with the private site for all four homes on each supported route. Verify independent builds, sizes, rejection, recovery, and clear gaps at unsupported boundaries. Investigate silent losses from truncation, filters, or failed sources. Record deferred coverage and its likely effect on decisions. Keep the [fictional default](README.md#setup-and-checks) and public distribution unchanged.

#### P13c. Verify prices and household choices

**Would an ordinary offer beat the battery plan once I follow its rules?** Implement missing price and access rules in order of household impact from P13a. For each new structure, require a complete positive example and a case where the result must be withheld. For the supported scope, test flat, timed, and seasonal rates, controlled loads, demand charges, discounts, free allowances, excess rates, export tiers, rewards, subscriptions, wholesale exposure, and retailer control where present. For deferred structures, test that unsupported amounts stay withheld. Use evidence for the exact class, version, network, and period. Preserve verified benefits and separate equipment, consent, eligibility, and permission.

1. Give every offer the same needs and flexibility. [Vary one assumption](DECISIONS.md#modelling-scope) before adding household questions or refining dispatch. Test battery sale and grid charging refusals, winter demand, export limits, and cases where a change offers no benefit. Check very low costs, credits, and reversals individually.
2. Verify new and changed terms independently. Derive expected energy, prices, and holds outside the implementation. Reprice observed flows separately from validating dispatch. Use the [test matrix](#p11f-representative-australian-tests), reserve unseen cases, and demonstrate a deliberately wrong answer is detected. Investigate every changed choice and error outside the [±$50 modelling target](DECISIONS.md#approximate-yearly-costs). Keep the separate financial closeness threshold and exact ties.
3. Reconcile all four first visits on every supported route, starting with 10 kW solar and 32 kWh usable storage when installed. Verify annual and seasonal comparisons and exact current references. On limited supply, compare two feasible routines or tariff options with the same needs. Test losses, refusals, and cases with no benefit. Compare Node and Chromium, including calendar boundaries, daylight saving, expiry, withdrawals, and offline edits. Test offers starting after the [fixed timer examples](audit/20261231-repository-review.md#dated-timer-examples).

**Exit evidence.** Report results privately by network, tariff structure, and household. Show how many have multiple comparable offers from different retailers, how many can only compare tariffs or routines, and which estimates remain held. Explain all discrepancies and their effect on a shortlist. Carry forward a dated list of unresolved evidence and owner decisions. No unsupported amounts, silent assumptions of access, or unqualified winners.

#### P13d. Prove the experience with real choices

**Can I make a useful shortlist quickly, even with hundreds of offers?** Test the largest real lists, similarly named variants, empty filters, and single-supplier areas. Check search, sorting, current-plan entry, bookmarks, shortlists, seasonal differences, timers, and recovery. Preserve exact versions and explain what could change a close result. Test keyboard, touch, focus, reflow, doubled text, and offline use on desktop and phone. Follow the [design review process](DECISIONS.md#frontend-and-identity) for changes.

##### Household observation

The [owner will share the beta informally](DECISIONS.md#regional-evidence-and-rollout) in private groups and with friends and coworkers. No separate household or user testing is planned. A useful shortlist in 15 seconds remains a design goal. Automated timings cannot establish it. Revisit selection persistence if feedback warrants it.

**Exit evidence.** Record local results across regions, including limited-choice areas. Show how to check a timer, recognise a restriction, revise one assumption, and explain a close seasonal trade-off. Verify focus and accessible names during routine, filter, and reference edits. Record limitations, fix material issues, and retest. Check the beta wording locally on entry, recovery, coverage, limited supply, results, and shortlist screens. Identify the catalogue, eligibility conditions, and limits of the estimates. Preserve accurate fictional and private labels. Repeat the [release checks](review/release-readiness.md#household-acceptance) on the exact candidate, including device and screen-reader checks under P13f.

#### P13e. Keep plans current and confirm distribution rights

**Can I still rely on the shortlist after a price reset?** Run the
[review procedure](review/editions.md#national-edition-pass) for a quiet
refresh and a substantial price change. Follow the [source checks](#source-checks-throughout-p13)
for both. Keep refresh timing flexible and activation manual.

##### Compare every applicable plan

**Could a plan outside my shortlist cost less?** The [January baseline](audit/market/breadth.md)
shows the scale of the gap. Treat every active residential offer as a
candidate. A small priced sample cannot establish readiness.

The [January reconciliation](audit/market/nation.md#final-reconciliation)
covers the entire private feed. A home with both systems has 5,319
potential annual revisions nationally. Missing charges, end dates,
demand rules, and other [open terms](audit/market/counts.md#outstanding-terms)
still prevent complete comparison. Keep this acceptance criterion open.

Follow the [national register](audit/market/nation.md) from the expanded
baseline through shared terms, automatic interpretation, private website
comparisons, collection alerts, and final verification. Prove unchanged
comparisons before adding prices. Reconcile actual annual and partial
results separately after each step.

1. **Account for the inventory.** Reconcile [feed revisions](audit/market/breadth.mjs),
   supplementary sources, and known source gaps separately. For each home
   and supply distinguish comparable annual prices, specific exclusions,
   and unresolved cases, including unreviewed listings. Record shorter
   comparisons separately. Check exact versions, dates, networks, and
   exclusions. Show gaps on shared, remote, and embedded supplies.
2. **Price common structures across retailers.** Start with timed
   purchases and single rates, including the documented unit default.
   Apply deterministic rules to every matching revision. Check daily
   charges, tax, clocks, credits, fees, benefits, eligibility, and access.
   Isolate conflicts for review. Keep independent evidence for each
   decision. Prove an additional household choice through the private
   site, then repeat for the whole family. Test dense files and offline
   comparisons before extending the same approach to other families.
3. **Close the remaining gaps.** Cover the [P13c structures](#p13c-verify-prices-and-household-choices),
   including controlled loads, demand, and battery offers. Check the
   [new January IDs](audit/market/refresh.md#what-changed-overnight)
   against their own terms. A circuit flag alone cannot exclude a plan.
   Record scope, evidence, reason, and date for each exclusion. Retain
   conditional comparisons when the price is supported. Keep uncertain
   terms, unavailable sources, and unsupported calculations open.
4. **Prove the result.** Repeat independent price checks and all four
   journeys. Report distinct revisions and supply matches by class,
   network, and home, plus changed leaders and the effect of changing
   one assumption. Investigate lost options at each refresh. Reconcile
   every gap before claiming complete coverage. Retain the narrower
   tariff and routine checks in WA and the NT.

##### Verify the expanded catalogue

The [January pass](audit/market/refresh.md) found changes outside the
priced shortlist. The [operator](src/ingest/update.test.ts) can retain
unpriced listings and coverage warnings. Apply [reuse checks](review/release-readiness.md#independence-and-reuse)
to common API fields together and review exceptions separately.
Measure human effort on changed families and a real price reset.
The invented reset established recovery behaviour only.

**Exit evidence**

- **Which plans can I compare?** Reconcile the expanded catalogue against
  the full inventory above. Demonstrate comparable choices across offer
  classes. List specific exclusions separately from remaining gaps and
  explain their effect on the proposed beta. A sample or an unexplained
  omission fails this check.
- **What changed?** Verify new, changed, expired, withdrawn, and returning
  revisions. Reproduce the change report, actual offer ends, and effects
  on the four homes. Reuse familiar terms only where supported.
- **What happens if the refresh fails?** Keep unchanged offers usable
  across missed refreshes. Demonstrate rejection, retry, and rollback
  without reviving a withdrawal. Identify who handles collection failures
  and what they do.
- **How much human review is needed?** Isolate exceptions. Record minutes
  and item counts separately from waiting, engineering, and collection.
- **What can be distributed?** Complete the [rights review](review/release-readiness.md#distribution-holds)
  for every route, offer, adapted source, and asset to be published.
  Cover downloads, caching, offline copies, and retention. Check credits
  and publishable explanations of methodology, privacy, freshness,
  uncertainty, and corrections. Withhold uncleared material and recheck
  comparisons and coverage notices for the remaining selection.
- **Can a household understand the recommendation?** Build and verify the
  [How Enket works page](#how-enket-works) against the candidate catalogue.

##### How Enket works

The [local guide](site/ui/HowItWorks.svelte) opens from the first visit
and results. Preserve [offline return](test/site/guide.spec.ts) and
check sources, dates, and the worked example against the final selection.

1. **Why Enket exists.** Show how a new tariff can change when a battery
   charges or sells. Explain why replaying old grid readings can hide
   opportunities and why Enket does not require a NEM12 file.
2. **How a comparison works.** Follow one household from postcode and
   network through local demand, solar, and battery assumptions to two
   competing plans. Show what stays equal and what each routine changes.
   Walk through one price reversal, including the effort it requires.
   Help readers find total home use and generation in their energy app.
3. **Where the estimate can be wrong.** Explain average days, missing
   offers, limited areas including WA and the NT, tariff changes, and
   costs Enket cannot price. Explain reserve, losses, export limits,
   eligibility, and retailer control. List what to check before switching.
   Include sources, update dates, privacy, and how to report a correction.

Verify the worked amounts independently. Check keyboard navigation,
phone layout, offline reading, and return to the same shortlist. Keep
decision-changing warnings beside the relevant results as well.

#### P13f. Verify the release candidate

**Will the same comparison work on a slower phone after a failed update?**
Prefer simple, low-cost static hosting. Choose a host, spending limit,
supported devices, and performance budgets from measured needs. Use the
[hosted checklist](review/release-readiness.md#hosted-verification) in an
authorised non-production environment. Start with synthetic data where
needed. Require clearance before sharing real files.

**Exit evidence**

- Repeat all four homes on every advertised route and boundary. Cover
  each advertised jurisdiction, supported browsers, lower-powered phones,
  and what households outside coverage see.
- Add repeatable browser performance checks for typical and large catalogues.
  Time cold load, submission to first usable comparison, and an offline export
  edit to updated picks. Check responsiveness while filtering and shortlisting
  on a lower-powered phone. Record device, browser, catalogue size, repeated
  timings, and variation before setting regression limits.
- Measure transfer size, memory, and failures.
  Check cache order, old tabs and clients, privacy, logs, alerts, and expiry.
- Rehearse interrupted releases and safe recovery with disposable authority.
  Restore site and catalogue separately. Record outcomes and responsible
  operators. Resolve all launch blockers and obtain the owner’s decision
  on the exact reviewed candidate. Stop before production.

#### P13g. Deploy the public beta

**Can a household open the public link and reproduce the verified choice?** Require explicit production authorisation, current distribution clearance, and a separate [signed decision](DECISIONS.md#manual-static-publication) for the exact transition. Deploy the verified assets and catalogue. Verify the live version, critical journeys, and recovery checks. Stop or recover safely on a mismatch. The [beta is public from day one](DECISIONS.md#regional-evidence-and-rollout). The owner will share the link in private groups and with friends and coworkers. Keep voluntary feedback separate from visits. Track coverage losses separately from genuine lack of choice.

#### Source checks throughout P13

Review the [automatic processing report](audit/market/processing.md#when-to-update-the-engine)
at each collection. Record where the engine needs extending, which
household choices could change, and which cases need source evidence.
Check losses on unchanged bytes separately from genuine tariff changes.

The owner expects regular refreshes, possibly monthly, with
[no enforced review interval](DECISIONS.md#catalogue-maintenance).
The [December review](audit/national/20261231-sources.md#independent-baseline-and-deadlines)
is historical. The [January check](audit/market/refresh.md) found new GloBird and
Origin IDs. Review those separately from the retired examples. Check
the 11 January EnergyAustralia ends, the [other recorded ends](audit/market/inventory.md#feed-reconciliation),
Rimfire access, and any same-ID changes or successors against fresh
evidence. Never extend regulated terms beyond their actual period.
The earlier January and February maintenance dates impose no renewal
requirement.

## Effort and open decisions

Use the diagnostic to estimate remaining work. No launch date, provider, paid plan, or automatic publication is agreed. Keep [feature ideas](BACKLOG.md), additional modelling detail, and [retailer-specific settlement](DECISIONS.md#modelling-scope) outside the launch sequence unless a demonstrated household decision requires them. Keep [R-25](audit/findings.md#at-the-next-maintenance-pass-on-each-path) for historical seasonal maintenance. Track the [remaining launch issues](audit/20261231-repository-review.md#launch-issues) in their respective phases.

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

[Local acceptance](audit/national/annual.md#acceptance-review) covered seasonal bands, limits, excess prices, permissions and [demand and solar reversals](audit/national/annual.md#local-actions). The [independent ledger](audit/national/annual.md#independent-annual-answers) agreed on 81 synthetic estimates and 36 orders. The original twelve in that study have no supported annual amounts. See the [later private comparison](audit/national/private.md) for real yearly estimates.

Retain the [two $50 decisions](DECISIONS.md#approximate-yearly-costs). Match dates, rates, flows, initial and final charge and eligibility. Report errors by group and investigate every error outside ±$50 and every changed choice. Separately test configurable closeness on exact differences, both signs, equality, ties, held values, order, seasonal trade-offs and crossovers.

### P12. Build the website

**Completed locally.** The [integrated streams](PROGRESS.md#combined-verification) and [private acceptance](audit/national/private.md#private-acceptance) establish the starting point for P13. The briefs below preserve the original acceptance cases and stopping points. See [P13d](#p13d-prove-the-experience-with-real-choices) for local journey acceptance.

**Which plan would I choose for summer, winter, or the whole year?** Follow the [Eucalyptus design](design/README.md). Review the comparison with the owner in Storybook, using the existing controls and the [prototype](design/prototype.md#try-the-historical-prototype) for reference. Get feedback on changes before implementing them. Reuse the reviewed components in a single accessible static site powered by the [national worker](ARCHITECTURE.md#national-household-contract). Keep prototype code, synthetic catalogues, and development tools out of production.

**Integration baseline.** The website’s [Vite scripts](package.json) and [Storybook builder](showcase/config/main.ts) share [one Svelte registration](vite.config.ts). Preserve the development server’s file restrictions and verify both live and static stories when changing this setup. Bundle the national module worker with Vite and retain the independent [esbuild checks](test/helpers/bundle.ts). Verify the shipped site and worker exclude review data and Storybook.

**Private preview acceptance.** The [four household journeys](test/plan-comparison.md#four-household-acceptance-cases) must work end to end on desktop and phone. Verify the [comparison interactions](test/browser.md#comparison-review-checks), exact references, plan conditions, network selection, side-by-side comparisons, offline edits, recovery, accessibility, and [privacy](DECISIONS.md#privacy-and-transparency) in the built site. Keep the default preview fictional. Use the [separate local server](audit/market/preview.md#real-plans-on-this-mac) for private evidence checks.

#### P12c. Correct the frontend

[All nine fixes passed locally](PROGRESS.md#frontend). The original acceptance
criteria below refer to the [reviewed source at `34b2185`](audit/README.md#trace-an-older-decision).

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

#### Private catalogue for beta

[All three milestones passed locally](PROGRESS.md#private-comparisons) through `99563b4`.

**Which real plan could cost less, and what would I have to do?** The [twelve examples](audit/national/validation.md#reserved-answers) test partial answers. Keep that sample intact. Measure progress by the homes that can make a meaningful choice.

1. **Show the first real pair privately.** Start in Adelaide 5000 with two different retailers. Reuse the [earlier worked offers](audit/sapn/study.md) after checking their exact current terms. Compare the same 10 kW solar and 32 kWh usable battery home at [listed rates](DECISIONS.md#approximate-yearly-costs). Show the annual difference, the seasonal trade-off, required actions, and a change that could reverse the choice. Verify prices independently. If an offer lacks the necessary evidence, keep it visible and find another candidate. Use a distinct local catalogue with accurate labels. Keep the default fictional preview and public distribution unchanged.
2. **Repeat across networks.** Automate common schedules and reuse verified source interpretations. Prioritise accessible, comparable alternatives. Keep an explicit reason for each missing comparison. Test a complete positive example for each new structure and protect the conditions that change a decision. For limited supply compare two feasible routines or tariff options, including refusals and cases with no benefit.
3. **Prove the private handover.** Run all four homes at every supported location. Check neighbouring networks, version changes, unsupported areas, and offline edits. Report actual coverage separately from the frozen samples. Record owner decisions and missing evidence for public release.
