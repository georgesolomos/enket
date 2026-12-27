# Enket product and engineering roadmap

[Current checkpoint and next task](PROGRESS.md#next-steps) · [Engineering decisions](PROGRESS.md#code-map-and-invariants) · [Setup](README.md#developer-guide)

**Make it easy for Australian battery owners to discover which electricity plans make their battery more valuable.** A household should see which offers deserve a closer look, how the choice changes between summer and winter and what it would need to do differently. Once the household adds its current plan, answer whether switching looks worthwhile.

**[P8d](#p8d-consolidate-prototype-regression-coverage) passed on macOS and [Ubuntu 24.04](https://github.com/georgesolomos/enket/actions/runs/51942137084/job/160594843996). P9 has begun.** Preserve the [household acceptance cases](test/plan-comparison.md), test each rule as it moves into the [P9 engine](#p9-generalise-comparison-across-real-plans), then build the [P12 production UI and Playwright suite](#p12-build-the-website) together. The 15-second shortlist target still needs a usability check. [PROGRESS.md](PROGRESS.md#next-steps) records verification and the first task.

**Launch nationwide.** SA Power Networks is the development pilot. The owner wants a polished hobby project to share with a few friends before inviting geographically dispersed Facebook and Whirlpool groups to an Australian beta. Iterate privately through the pilot and catalogue work. Plan for national coverage before those invitations, with clear limitations by location.

## Privacy and transparency

**Enket is an open-source, static website. All household calculations run in the browser.** A comparison must work without an account or application backend. Once the site and relevant public catalogue have loaded, a household can change its battery size, try a different strategy or import meter readings and recalculate offline.

- **Keep household data on the device.** Resolve postcodes locally. Keep inputs, bills, interval readings, battery history, preferences and results out of requests, URLs, analytics and error reports. Explain that the host can still see ordinary requests, including which regional catalogue was downloaded.
- **Make the reasoning inspectable.** Publish the code for collection, catalogue preparation and comparison. Show the assumptions, limitations and facts that drive a recommendation. Make worked examples reproducible with public or synthetic fixtures. Keep household files, credentials, raw retailer responses and private review records out of the repository and public site.
- **Keep publishing separate.** A scheduled process prepares versioned plan files independently of visits. This keeps the site simple to operate and lets households compare plans even when a retailer feed is unavailable. Show how old the catalogue is.

For any proposed service, document the household benefit, the data it would receive and the ongoing cost of running it. Keep optional services independent so the core comparison remains private and works on static hosting.

## Why the priorities changed after P7f

The early work established that accurate battery modelling is feasible under explicit assumptions. The [winter example](src/dispatch/blocks.md) shows why that matters. Selling 6 kWh at a premium earns 90¢ in credits, yet saves only about 8¢ on net energy and leaves 3.6 kWh less in storage. The value the owner places on tomorrow morning's reserve changes the choice.

The bigger gap is giving people useful comparisons across real offers. We've been spending increasing effort reconciling individual dollar amounts. **Retailer-specific pricing work is paused after the [P7g export exercise](review/exports.md).** Resume it when a concrete household decision needs it. Reliable simulation remains valuable as an optional deeper view.

The [one-page plan comparison](design/household.html) demonstrated the value of an aligned timeline, seasonal comparison and export crossover. The owner wants its speed with less setup. The next milestone is a useful local SA comparison someone can try without help. The household may reschedule charging, shift demand or export at a different time on each plan. A comparison that holds yesterday’s grid flows fixed can miss the very reason to switch.

## Decisions to preserve

- Only postcode, solar ownership and battery ownership are mandatory. Show results before asking for precise system sizes, a current plan, meter details or historical data. Keep NEM12 optional. A household without a battery may benefit more from a simple usage preset.
- Start battery households on **Balanced**. Let them compare **Set and forget** and **Maximise earnings** without re-entering anything. Presets change the proposed behaviour and effort. VPP membership and retailer control remain separate choices.
- Show uncertain offers when they could inform the decision. Label indicative estimates, disclose the assumptions that matter and show what to check. If an amount cannot be supported, retain the features and leave that amount unpriced. Keep the current plan optional and the household’s own rates local.
- Two identical systems can have different shortlists. Respect hard vetoes and show what changes with priorities such as stability, surplus income, reserve and willingness to automate. Explain effort in concrete actions. Avoid a universal score, annual prediction or default winner.
- Make free charging and premium feed-in windows first-class comparison features. Distinguish imports, exports and rewards. Keep a useful export schedule visible if import pricing is algorithmic. Defer wholesale simulation and explain market exposure separately.
- **Manual catalogue overrides are authoritative.** Within their stated scope they take precedence over missing or contradictory retailer data. Use the corrected fact consistently in the catalogue, filters, calculations and explanations. A refresh must never silently undo it. Keep the original response and the correction history private for audit and replay.
- **Evidence precedence.** Apply verified regulatory requirements within their effective dates and network scope. Use independently verified retailer terms for retailer-specific facts and any additional benefits. Keep the source record and explain discrepancies. Give a household the resolved fact once established. Never extend a rule by product name or matching hours alone. P9 owns shared comparison rules. P10 manages individual catalogue corrections.
- Distinguish advertised terms, household eligibility, physical capability, willingness, contractual permission and priced results. Attach uncertainty to the affected feature. Preserve useful facts, the question to resolve and its impact. A missing allowance is unknown. A timed export rate is not automatically a premium.
- Follow the [VPP policy and confirmed ZEROHERO fact](PROGRESS.md#code-map-and-invariants). Assume participation for a VPP-labelled offer unless clearly optional or specifically reviewed. Check retailer control, reward access and battery export rights independently.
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

The [P9 regional replay](audit/sapn/coverage.md) now reproduces 13/71 from the [readiness population](audit/readiness.mjs) using actual source digests. Four of the thirteen have recurring household examples, three have indicative seasonal nets and two have indicative annual amounts. Eight more have dated charging examples across [six daily windows](src/home/README.md#daily-24-kwh-windows) and [two weekend versions](src/home/README.md#radian-weekends). The last window has a [dated EVMax sale comparison](src/home/README.md#covau-evmax). All thirteen still need confirmation. The wider export overlap breakdown remains exploratory. Keep the discovery archive and the collector snapshot separate.

## Target architecture

**The prototype stays a design reference.** Keep [household.html](design/household.html), [guide.js](design/guide.js) and [curation.js](design/curation.js) out of the production build. Carry forward the household decisions, interaction design and acceptance cases. Build a separate production frontend against the shared comparison API in P12. This lets us replace the prototype's DOM and pricing shortcuts without losing the evidence for why a household would switch.

1. A scheduled Node collector stores exact responses and versioned manifests privately. Interpretation and review run here. Public requests never depend on a live regulator or AI call.
2. A publisher validates an explicit selection of fields and releases immutable, versioned catalogue files with a small current-version manifest. Start with one network. [Storage and endpoint sketches](README.md#architecture-and-storage) are proposals.
3. A browser worker uses the same pure TypeScript engine as Node. A small comparison API accepts the household, preferences, catalogue and seasonal assumptions. It returns comparable facts, explanations, conditions and optional calculations. The UI renders these without reconstructing tariff logic.
4. Serve enket.au and public data through static hosting and caching. Use measured download size, latency and freshness to guide regional file sizes and refresh frequency. The owner already holds the domain.

The catalogue API consists of static public files. The household comparison API is a local function in the [shared engine](src/engine.ts). Existing [private report files](src/report/README.md) serve a different purpose. Preserve v1 replay and introduce explicit versioning for incompatible changes.

## Phases and completion criteria

### P7g. Finish the export rehearsal (complete)

The [worked example](review/exports.md) checks successive rates under two clocks. The same direct solar sales earned 35¢ or 25¢ under the test assumptions. Overlap alone cannot establish a combined rate. Unknown origins and unconfirmed battery rights still withhold the credit. See the [checkpoint](PROGRESS.md#next-steps) for the transition to P8a.

### P8a. Define the household comparison

**The local prototype now supports a first visit, three battery strategies and inline plan versions.** Keep the shared buy and sell timeline, seasonal bars, export crossover, filters and shortlist on one page. Put adjustments below the results. The [design brief](design/README.md#agreed-product-direction) covers the four household types, current-plan lookup, preset behaviours and uncertainty examples.

### P8a.1 First visit

Ask for a four-digit postcode and independent solar and battery answers. Show local candidate offers immediately using visible example assumptions. Start with the existing four archived Adelaide plans. Explain gaps in geographic coverage. Offer capacity edits and a current-plan comparison without interrupting discovery.

For the optional reference, use a retailer dropdown and searchable plans with automatic rate fill. Offer plan ID lookup if the list misses the plan. Fall back to manual editing if the ID is missing or unmatched. Prove the interaction with local data and reuse the existing editor. Defer exhaustive historical lookup.

**Done when** someone can identify plausible choices on desktop and mobile from those three answers alone, see one reason to prefer a plan and add a reference without retyping known rates. Aim for a useful shortlist in about 15 seconds as a usability target. Test ambiguous and unsupported postcodes, no reference and each equipment combination.

### P8a.2 Battery strategy presets

The [worked example](design/README.md#first-comparison) now shows a different annual choice at 4 kW solar and a summer crossover at 5 kW. Use monthly city averages to keep the comparison simple.

Apply [three editable strategies](design/README.md#battery-presets) to the same equipment, weather and household needs. Let the proposed schedule respond to each tariff. Start with a useful summer and winter comparison. Make the reserve, opportunity cost of sales, winter top-up, level of automation and required actions understandable. Retain the ability to refine the suggested days. Keep preset parameters open for testing.

**Done when** changing strategy can change the shortlist or crossover for an understandable reason. Costs, charts and the pinned current plan must reflect the same scenario. A preset cannot waive a veto, invent an entitlement or make backup energy available for sale.

### P8a.3 Useful South Australian comparison

The [regional sample](#readiness-baseline-at-p7f) reproduced 13 records with recognised windows among 71 Adelaide matches. The separate 26 December collection covers 681 SA Power Networks records across 27 brands. Of 624 within the listed dates, 90 have a recognised timed zero tier or timed export. These counts describe evidence in the feed. Whether a household can join or benefit still needs checking. Keep the private archive separate from the portable comparison.

#### P8a.3a Plan variants

The [four Free 4 versions](design/README.md#p8a3a-free-4-worked-case) are implemented and checked locally. The prominent usage-rate and controlled-load filters default to Time of use and Unsure. Filter individual versions first. Show one suggested version per plan with a reason and an inline way to compare the others. Keep the three entry questions, strategies and one-page layout. Matching names or example totals alone cannot establish equivalence.

**Done when** the battery-only winter example changes the suggested Free 4 version for an understandable reason when switching strategies. The user can inspect all four, identify the two matching a home without controlled load and pin an exact revision. Strategy changes never silently replace a choice, a star or the current plan. Verify the interaction on desktop and mobile before widening the list.

#### P8a.3b Expanded catalogue

The [worked selection](design/README.md#expanded-adelaide-selection) covers eleven plans across eight retailers. With both systems, nine alternatives appear at first use and seven now have annual estimates. **Single rate** includes a version with timed exports. Keep eligibility unconfirmed and wholesale imports unpriced. Keep standard ZEROHERO available without VPP participation. Preserve version-specific free limits and export rates.

#### P8a.3c Intelligent curation

The [worked household cases](design/README.md#p8a3c-household-action-review) now drive suggestions. Aim for 8–12 distinct options where the sample supports them, with at most two per retailer. Set and forget changes nine suggestions to eight with both systems and six to four without solar. **All matches** keeps the full filtered selection accessible. A current plan stays pinned independently. Revisit the hand-written rules and explanations before scaling beyond Adelaide.

#### P8a.3d Polish and validation

The [four household journeys](design/README.md#p8a3d-worked-journeys) now have desktop and mobile checks for preferences, seasonal reversals, eligibility assumptions and current-plan comparisons. Keep [Direct debit and Pay on time](design/README.md#payment-discounts) on by default for supported offers. One-off sign-up credits are plan notes only. Defer other discount modelling and a comprehensive eligibility questionnaire. Keep known restrictions and omitted benefits visible.

**P8a.3 completed with worked cases.** The local prototype supports shortlisting, comparison against a current plan, seasonal differences, reachable export thresholds, missing terms and actions that reverse the choice. [Grouping decisions and coverage gaps](design/README.md#p8a3c-household-action-review) are recorded. Actual speed and comprehension still need external feedback before beta.

### P8b. Reassess the backend against that design

**Review complete.** The [architecture review](audit/p8b.md) proposes a private correction step before deriving features and one [local comparison interface](audit/p8b.md#one-local-comparison) alongside the existing trace engine. The [Free 4 experiment](audit/p8b.mjs) changes the solar-only choice between two versions by exposing a $281/year difference in purchases. No live fact has been applied. Carry the [field map](audit/p8b.md#field-ownership-and-acceptance-cases) and [migration order](audit/p8b.md#delivery-order) into P8c and P9.

Design how to apply manual overrides before deriving features and pricing decisions. Use the [Free 4 export dates](design/README.md#p8a3a-free-4-worked-case) as the first test. Correcting the applicable retailer credit must resolve the stale date conflict for that credit only. Verify that a refresh within scope preserves the correction, a different offer stays untouched and removing the override restores the underlying evidence. Define how to handle changed revisions and overlapping corrections explicitly.

Use findings from P8a.1–P8a.3 to map each required field to its source, transformations, confidence, missing-data behaviour and tests. Include current-plan lookup, strategy-dependent actions, conditional estimates, partial evidence and exclusions. Compare [evidence](src/comparison/evidence.ts), [screening](src/opportunities/screen.ts), [window estimates](src/comparison/windows.md), [scenarios](src/comparison/README.md) and [reports](src/report/README.md). Identify what to keep, consolidate, isolate as research or defer. Preserve working edge cases.

**Done when** one proposed comparison interface and example responses cover P8a, including partial data and exclusions. Compare the [prototype guide](design/guide.js) with the existing engine. Document gaps, ownership of logic and a migration path. Separate source interpretation, comparison rules and presentation. Decide where independent verification is worth retaining. No frontend should need to choose trusted assumptions or interpret raw retailer terms.

### P8c. Establish engineering standards

**Implemented and checked locally.** The [portable checks](README.md#setup-and-checks) clear all 73 earlier test diagnostics and protect the [shared engine boundary](README.md#module-boundaries). The [CI workflow](.github/workflows/check.yml) runs a clean install, formatting, lint, both strict projects, tests, worker parity, the four journeys and a separate Free 4 experiment. Private replays remain optional. The [baseline](README.md#performance-baseline) covers synthetic comparisons, memory and bundle size. The P8d Ubuntu run verified the mobile layout fix.

**Done when** a clean checkout can run the documented checks without private data, regressions fail CI and the supported public module boundaries are clear. Carry the P8b cleanup plan into P9. Before production, review the resulting code for readability, clear responsibilities and duplicate decision logic across the browser and backend.

### P8d. Consolidate prototype regression coverage

The [regression inventory](test/plan-comparison.md) starts with the battery-only winter reversal and maps the four journeys and remaining checks to P9 rules and P12 interactions. The [existing script](README.md#how-the-plan-comparison-check-works) retains shared setup and reports the failing scenario, viewport, measurements and screenshot. Keep the current command, portable data, offline checks and assertions running through P9.

**Done when** the coverage inventory accounts for all four homes and existing regression cases, a deliberate failure demonstrates useful diagnostics, and the restored checks pass on macOS and Ubuntu CI. Preserve the 390 × 844 first action requirement and narrow-screen label checks. Keep [worker parity](test/browser.mjs) and the [hypothetical correction](audit/p8b.mjs) separate. Defer the Playwright Test migration and page objects to P12.

### P9. Generalise comparison across real plans

**[Classification of all 90 SA window records](audit/p9-classification.md) complete.** Keep the household engine. Seventeen recurring and nine dated examples already answer a question. Of the remaining 64, five look like reviewed data additions after a small refactor, 40 need variations, 12 need new comparisons of existing calculations, five have conflicting hours and two require retailer control and monthly accounting. These are historical engineering estimates. Count each revision once and measure how many different actions a household can actually compare.

#### P9 delivery order

1. **Refactor daily revision lookup first.** Follow the [migration](audit/p9-review.md#next-milestone) and [handover](PROGRESS.md#next-steps). Preserve the six supported daily revisions and every current rejection. Add no offers here.
2. **Test two kinds of addition separately.** Review Lumo LUM1116704SRE3 alongside its general-use neighbour. Then try GloBird GLO1128316SRE2 alongside the controlled version. Measure exact reference coverage, circuit choice, data, tests, engine changes and review effort separately.
3. **Before widening admission**, check listing agreement, changed wording and restrictions omitted even on unchanged inputs. Give specific reasons for partial and unsupported results. Start with the Flow EV condition, a FREELUNCH hours conflict and the managed ENGIE subscriptions.
4. **Expand by household decision.** Follow the [recommended sequence](audit/p9-classification.md#recommended-sequence) for familiar circuits, reviewed daily allowances, timer changes, spare solar and linked refill and sale choices. Preserve exclusions and the two frozen studies alongside any new coverage measure.
5. **Before closing P9**, review recurring calculations and duplication across ingestion, audits, experiments and the household engine. Identify what to keep, merge or retire, citing the independent check that would catch a regression. Keep chronological dispatch, settlement, private v1 replay and the four prototype journeys intact.

#### Refactoring priorities

The [assessment of all 19 priorities](audit/p9-classification.md#review-of-the-19-priorities) keeps the numbering from the earlier plan. Start with 1–3 and limit 4 to repeated compatibility assertions. Bring 14 and 18 into P9 alongside 7. Test calendar assumptions with the seasonal offers and revisit regional data if ordinary versions still require changes to the worker.

| Stage | Work | What should improve |
| --- | --- | --- |
| P9 daily refactor | 1. Allow multiple daily revisions per endpoint. 2. Share exact lookup between validation and dated results. | A second circuit or revision keeps its own dates, meter requirements, clock and checks in either input order. |
| Same refactor | 3. Make fixtures support distinct revisions at one endpoint. 4. Centralise release compatibility assertions. | Test the pair without shipping test approvals. Preserve independent expected terms, incompatible-release rejection, existing choices and worker parity. |
| P9 evidence | 5. Reconcile listing and detail consistently. 6. Recheck changed wording and preserve known restrictions. | Three unselected Flow EV revisions can lose their EV condition in projection. Cover these and the [synthetic Free 4 expiry and Lumo restriction](audit/p9-review.md#where-refresh-can-go-wrong) before automatic reselection. Keep these correctness changes separate from the daily refactor. |
| P9 partial results | 7. Explain which evidence is missing. 8. Allow several questions per revision. | Distinguish missing volume, missing price and conflicting hours. Compare mutually exclusive uses of the same solar kWh without counting it twice. |
| P9 maintenance | 9. Consolidate duplicated tariff interpretation. 10. Separate recurring purchases, sales, rewards and aggregation where changes interact. 11. Share time-window arithmetic where the assumptions agree. | Trace a new rule through [comparison](src/home/compare.ts), [monthly days](src/home/day.ts) and [dated charging](src/home/midday.ts). Simplify where the same decision can drift. Preserve independent clock and quantity checks. |
| P10 | 12. Extend scoped corrections from the Free 4 case. | Refresh, withdrawal and changed evidence must produce consistent facts, filters, calculations and explanations. |
| P9 to P11 | 13. Move variable facts into trusted regional releases. 14. Separate unsupported offers from invalid releases in P9. 15. Test clocks and example dates in P9 and generalise geography before a second network. | A familiar revision can ship independently of worker code. Retain exact scope, explain partial coverage and reject incompatible releases. |
| Before P11 | 16. Measure catalogue loading and worker performance. | Compare regional bytes, first and repeated comparisons, validation, message copying and memory on desktop and phone. Use the [Node measurements](audit/p9-review.md#nationwide-cost) as context. Optimise only where measured. |
| P9 to P12 | 17. Review the API against the production journeys. 18. Make partial results consistent in P9. 19. Retire duplicate prototype pricing and DOM checks once replacements are verified. | The page can explain filters, exact pins, references, savings and crossovers without rebuilding tariff rules. Distinguish zero, held, conditional, inapplicable and excluded results. |

#### Current P9 evidence

The [household pilot](src/home/README.md) now covers all nineteen archived Adelaide versions from the worked selection in Node and a Chromium worker. The separate [AGL Battery Rewards quote](src/home/README.md#agl-battery-rewards) brings the worked selection to eleven plans. Its peak lasts until 1 am, covering 9 kWh of example demand. With both systems, Maximise earnings puts the quote $1.89 ahead of SolarMax over the year. Address-specific terms and export access could reverse that result. On [Origin Battery Earner](src/home/README.md#origin-battery-earner), only 6 of 8 kWh of evening demand justify a paid refill. All three circuits preserve that choice and keep access without solar unresolved.

The earlier sixteen include four Free 4 revisions, [AGL Standing Offer and Future X Anytime](src/home/README.md#agl-standing-offer), [three Flow Power revisions](src/home/README.md#flow-power), [SolarMax](src/home/README.md#solarmax) and both circuits of [standard ZEROHERO](src/home/README.md#standard-zerohero), [FOUR4FREE](src/home/README.md#four4free) and [Dodo Solar Sharer](src/home/README.md#dodo-solar-sharer). The two flat plans both cost $14.71 on the battery-only winter day. With both systems, Future X’s 3¢ credit cuts about $1.17 from the summer day compared with AGL’s 0¢. Dodo’s noon start leaves 4.7 kWh of winter heating at the shoulder price in the battery-only example. The [verified Solar Sharer minimum](audit/sapn/study.md#worked-dodo-solar-sharer-revisions) supports a $2.26 winter day for general use on both Dodo versions with 10 kW solar and a 32 kWh battery. Separate controlled-load consumption remains unpriced. At 6 kW, the assumed SolarMax clock changes which plan costs less against ZEROHERO. At 4.4 kW, paying on time changes the cheaper general-use example from ZEROHERO to FOUR4FREE. ZEROHERO requires both systems and remains available for comparison when a household declines VPP participation. The Flow examples keep conditional sales and winter charging visible while adjusted imports hold net costs. Follow the [updated P9 sequence](#p9-delivery-order) within the [P8b migration](audit/p8b.md#delivery-order). Turn the regional cases explored in P8a.3 into reusable comparison rules and repeatable coverage reports through the reviewed interface. Exercise them against the 13 regional cases and the wider archive. Preserve raw source precision and dates. Include shared allowances, weekend restrictions, price tails, conflicting clocks and missing evidence. Keep exceptions narrowly scoped. Carry the editable seasonal assumptions and presets into the shared engine.

The [26 December SA Power Networks replay](audit/sapn/study.md) covers 681 records separately from the [13/71 discovery baseline](audit/sapn/coverage.md). Of 624 in date, 90 have recognised windows. Seventeen of the 90 have recurring household examples, ten have both seasonal nets and four have annual estimates. The [nine dated discovery examples](audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study) match records among the other 73. No confirmed permissions or priced bills. The [national inventory](audit/discovery/national.md) found 214 window records among 981 discovery captures and 158 postcodes shared across network groups. WA and NT require other sources. Keep state reporting groups separate from household eligibility. The [winter check](audit/sapn/study.md#winter-charging-after-heating) gives 38 independent noon examples and 34 conditional splits. Four have conflicting hours. A battery-only home can charge 3.9 kWh after heating while the longer weekend tier can be exhausted by heating alone. The [eight seasonal AEST records](audit/sapn/study.md#seasonal-aest-charging) allow 7.55 kWh of input when following the window or 3.9 kWh with one fixed local timer under heating. With solar the fixed timer suffices in June and July but misses the refill in May and August. The overnight change between seasons remains unresolved.

The [six AGL noon records](audit/sapn/study.md#consecutive-winter-days-on-agl) include three verified regulated Solar Sharer standing offers. The [2026–27 rule](src/home/solar-sharer.ts) protects at least 24 kWh each day during the local three-hour period. AGL confirms 24 kWh daily. Its P1Y import field remains in the source evidence only. A battery-only home can take 3.9 kWh on each June heating day and use 7.0395 kWh later across both days. Keep the separate Three for Free hours conflict on one market revision.

The [seven records without a listed volume](audit/sapn/study.md#zero-tiers-without-a-listed-volume) include three more verified Solar Sharer revisions. Two Origin Battery Charge market offers give 28 kWh daily from 11 am. With 5 kW solar the earlier hour covers a 1.44 kWh shortfall in later use. With 10 kW either window covers the refill. Two ENGIE subscriptions require a monthly balance and retailer control. Both worked Dodo revisions sit outside those 64.

The [nine timed-export-only records](audit/sapn/study.md#when-to-sell-spare-solar) show why the time of actual surplus matters. At 4 pm in Adelaide, EVMax's AEST clock puts a January sale outside the paying window and a June sale inside it. Both EASYEV versions already pay at 4 pm. On the six Flow versions a shared 15 kWh tier changes the value of waiting. Keep the separate one-kWh comparisons visible alongside the six historical exclusions, sign-up restrictions and uncertain export rights.

The [seven unmatched records with both features](audit/sapn/study.md#free-charging-or-keeping-solar-for-evening-exports) test three uses of the same morning solar kWh. With 10 kW solar and 32 kWh usable, four revisions can conditionally replace that kWh with free charging for the home. With 5 kW solar only the two Origin versions can. With 15 kWh usable the reserve leaves room for a direct sale only. The disputed Origin daytime price changes the choice once the billing-period peak allowance is exhausted. Preserve the AGL hours hold and both Flow exclusions.

[Amber Solar Sharer](audit/sapn/study.md#amber-solar-sharer-and-winter-charging) is fixed despite the pilot's brand-based market veto. Check meter access separately. On a sunless day, 4.7 kW of heating leaves 8.48 kWh of later demand uncovered even with 6 kWh of free allowance unused. Across the 73 records outside the recurring selection, 60 of 64 imports have physical examples, 55 have conditional splits and all 16 timed exports have independent comparisons. Seven records have both features. Track which study outcomes reach the household interface separately from the independent audit results.

**[Testing standards](TESTING.md) apply to each rule change.** Follow the [fixture](TESTING.md#fixtures-factories-and-helpers) and [isolation](TESTING.md#mocking-isolation-and-determinism) conventions. Prioritise observable household decisions and independently derived expectations. Keep the aggregate 90% line and branch minimums as a safety net. A browser-free test should explain why changing strategy reverses the winter choice. Cover boundaries on either side of thresholds, zero versus missing values, conflicts, vetoes, withdrawn corrections and partial results. Verify the same comparison through Node and the worker. Link each migrated case to its tests and document intentional differences from the prototype.

**Done when** every regional case has an explained outcome through the P8 interface, including unsupported cases. Report line and branch coverage for the shared engine in CI, review uncovered paths and require regression tests for every decision-changing branch. Track market coverage separately by feature visibility, conditional hardware estimates, confirmed permissions and priced results. Record denominators and regressions. Validate comparisons with different household priorities without requiring a simulation. Map coverage and source gaps across all states and territories, including networks where a household has limited choice. Identify where additional sources or rules are needed for national launch.

### P10. Make private review manageable

Give the owner a way to set, inspect, replace and withdraw a structured catalogue override. Record the affected offers, fields, applicability, value, author, reason and evidence. A reusable wording review can span different prices and plan IDs, so its approval cannot serve as the key for a price correction. AI suggestions, review notes and household rate edits remain separate from catalogue overrides.

Use the [review workflow](review/README.md), [prompt](review/prompt.md) and [proposal schema](review/proposal.schema.json) as the starting point for an optional local AI bridge. Prioritise ambiguities that affect user decisions. Reuse wording for triage. Keep evidence for displaying a claim separate from the stronger requirements for calculating a price.

**Done when** a reviewer can inspect citations, correct or reject proposals, approve scoped findings, expire or revoke them and see what changed after refresh. Demonstrate that changed evidence cannot inherit unsupported authority. Measure review workload on a real batch.

### P11. Publish the catalogue and comparison API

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

The original **23–45 engineering days** below are a historical estimate made before the expanded P8a product work. The old P8a–b allowance does not cover the newly agreed milestones. It excluded frontend implementation, ongoing research, external evidence acquisition and legal review. No launch date has been set.

**P9 planning update** · The table below records earlier estimates. P8c and P8d are complete. The old 5–10 days for P9 covered an initial regional milestone. Use the [90-record classification and first familiar addition](#p9-delivery-order) to separate review effort, data changes and new calculation work before estimating further expansion. The national inventory measures sampled features and gaps. It cannot establish the number of rules needed nationwide.

| Work | Engineering days |
| --- | ---: |
| P7g export exercise | 1–2 |
| P8a–b product and architecture review | 2–4 |
| P8c cleanup and CI | 2–4 |
| P8d prototype regression coverage | Complete on macOS and Ubuntu |
| P9 feature coverage and comparison | 5–10 |
| P10 review workflow | 3–7 |
| P11 collection hardening | 3–5 |
| P11 catalogue and API | 4–8 |
| P13 deployment, monitoring and verification | 3–5 |

Define coverage targets, review workload, performance budgets, hosting provider and exact API shape during the relevant phases. Include national coverage in the revised estimate. AGL Battery Rewards remains a partial [coverage lead](audit/coverage/README.md). Keep mandatory imports, detailed weather simulation, Home Assistant integration, automated battery control, wholesale optimisation, accounts, personalised AI advice and exact bill reconciliation outside the first release.
