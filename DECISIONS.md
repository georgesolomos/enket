# Enket decisions

The choices below are **accepted**. Some constrain future work. See the [checkpoint](PROGRESS.md) for implementation and the [roadmap](ROADMAP.md) for release criteria. Mark alternatives under consideration **proposed**. When a decision changes, mark the old choice **superseded** and link to the replacement and its rationale.

[Household privacy](#privacy-and-transparency) · [Yearly estimates](#approximate-yearly-costs) · [Evidence](#evidence-and-corrections) · [Rollout](#regional-evidence-and-rollout) · [Publication](#manual-static-publication) · [Format history](#regional-sample-compatibility)

## Privacy and transparency

**Keep the core comparison open source, static and account-free.** Resolve postcodes and calculate in the browser. Once the app and relevant public catalogue load, households must be able to change assumptions or import readings and recalculate offline. Keep profiles, bills, traces, preferences, results and file exchange on the device.

Collect and publish independently of visits. A retailer outage should leave the last good catalogue usable with its age visible. Explain that the host still sees ordinary requests, including the regional file downloaded. Any proposed service must describe its household benefit, data exposure and running cost, and remain optional.

Publish the collection and calculation code. Make assumptions inspectable through explanations and portable examples. Keep credentials, raw retailer responses, household files and private review history out of Git and public releases.

## First comparison

**Show the action first.** Local buy, charge and sell times, seasonal differences, limits and conditions can guide a household even when a yearly price is held. Show estimates and optional analysis after the routine. [Owner feedback](design/README.md#owner-feedback-and-design-decisions) explains why dense cards and fixed purchases failed.

Require only [postcode and two ownership answers](design/README.md#first-visit). Keep example sizes editable and the reference, meter details, historical readings and file uploads optional. Start battery homes on Balanced. Offer Set and forget and Maximise earnings without re-entry. Show how timers, automation, winter reserve, stability and income affect effort and trade-offs. Respect vetoes. Households with identical equipment can prefer different routines. Avoid universal winners, scores and predictions of actual bills.

## Approximate yearly costs

Keep precise arithmetic in the shared engine and show rounded, indicative costs under stated assumptions. Two separate decisions use $50 a year.

- **Modelling target.** Aim for each simplified yearly estimate to be within ±$50 of an independent, more detailed calculation using the same tariff, household assumptions and period. Report discrepancies and whether they change the choice. A postcode and ownership answers cannot predict a real bill to that tolerance.
- **Close comparisons.** By default, describe two comparable estimates as financially close when the absolute difference before display rounding is **below $50 a year**. Make this threshold configurable in the engine. Preserve exact ties, order and crossover calculations. Explain seasonal trade-offs, effort and assumptions that could reverse the result. A larger gap alone establishes no confidence guarantee. Missing amounts stay held.

For the [Battery Rewards and SolarMax example](test/plan-comparison.md#p9-household-api-mapping), the $1.89 gap counts as close. The summer export crossover and winter advantage still help the owner choose a strategy.

## Uncertain offers and control

**Preserve each useful part of a comparison.** A free refill can matter without a bill. An export schedule can matter with algorithmic purchase prices. Separate imports, exports and rewards. A timed rate alone establishes no premium. Label conditional estimates, state what would change them and hold only amounts that depend on unsupported terms.

Keep advertised terms, eligibility, physical limits, owner willingness, contractual permissions and calculated results distinct. A grid veto may remove the battery refill while retaining the house share. A missing allowance leaves the split unknown. See [FREELUNCH](src/home/README.md#freelunch-hours).

Treat participation as required on VPP-labelled offers unless clearly optional or specifically reviewed. [Standard ZEROHERO](audit/sapn/README.md#zerohero) allows self-scheduling. Check retailer control, reward access and battery export rights separately. A strategy cannot enrol the owner.

## Evidence and corrections

**Resolve discrepancies one fact at a time.** A matching name, standing status or similar hours cannot establish regulatory coverage. Apply verified requirements within their exact scope and effective dates. Preserve independently verified retailer benefits above the minimum. A daily allowance establishes neither an excess price nor battery access. See [Solar Sharer](audit/sapn/solar-sharer.md#regulated-solar-sharer-evidence) and [Origin’s named rate](audit/sapn/daily.md#origin-standing-excess-rate).

**A valid manual catalogue override is authoritative within its scope.** Apply the resolved fact consistently in filters, prices and explanations. A refresh must never silently undo it or extend it to changed evidence. Retain original observations and correction history privately. The [Free 4 experiment](audit/p8b.md#reproduce-the-experiment) shows how correcting applicability can change a household's choice. It grants no live approval.

The [AER plan data guide](https://www.aer.gov.au/energy-product-reference-data) describes a changed version number within the plan ID or a new ID for a new iteration. Use the full opaque ID as the primary revision signal. Check endpoint, update, network and postcode as well. Reuse research for a new target and require fresh approval before applying an override.

| Refresh finding | Treatment of a manual correction |
| --- | --- |
| Same target and relevant evidence, including formatting, reordering or unrelated price changes | Retain automatically after identifying the same field and checking its dependencies. Record the new source digest. |
| The source contradicts the corrected value within unchanged scope | Keep the correction and flag the discrepancy for inspection. |
| Material eligibility, unit or structural change, or a missing or ambiguous target | Hold affected calculations for review. A correction may supply a missing value it explicitly covers only when the target entry remains uniquely identifiable. |
| Withdrawal or expiry of a correction | Recompute from current evidence. Retain the history. |
| Complete listing confirms the plan disappeared | Remove it from current offers. Preserve the historical reference and explain its unavailability. |

Prefer deterministic extraction. AI may suggest cited interpretations privately. A [wording review](review/README.md#what-survives-a-rate-change) can cover several IDs and prices, so even human approval of that note grants no pricing or dispatch authority. Keep household rate edits local and separate from catalogue corrections.

See [the changed credit procedure](review/README.md#when-a-credit-changes) for the journal and [the open interpretation defects](audit/findings.md#before-relying-on-newly-interpreted-offers) before relying on new evidence.

## Shared engine and production frontend

**Own calculations in the shared TypeScript engine.** Node can verify the same rules used in the browser. A narrow catalogue projection keeps raw terms private. The [regional contract](#regional-sample-compatibility) separates release authority from worker rules. The direct Adelaide pilot stays frozen for compatibility.

**Build a separate production frontend.** Promoting the prototype directly would carry its DOM, embedded catalogue, pricing and curation shortcuts into production. Preserve the household decisions and interactions instead. [National checks and documented changes](test/plan-comparison.md#other-scenario-groups) replace those interactions. Start with Any so a location with only unpriced timers or isolated hours has something to inspect. Preserve each exact revision separately. A local household price may supply a reference but never enter the catalogue.

**Keep the [Adelaide prototype](design/README.md#historical-prototype) as an interactive design reference.** P12b removed the original page to avoid shipping two pricing and selection paths. The owner found that the replacement differed substantially in appearance and behaviour. Restoring the original locally preserves decisions that written journeys alone cannot convey. This supersedes the removal requirement for the design directory only. Keep the page and its dependencies out of the national preview and production build.

### Frontend and identity

**Use Svelte with strict TypeScript for the next interface.** The [P12b page](site/app.ts) rebuilds the main view on each reply and restores focus and open details by hand. The owner chose Svelte for reusable, reactive components. Accept the additional compiler and component checks. Preserve static hosting, offline edits and the national worker as the calculation authority. The current site remains the working baseline.

**Use Eucalyptus for a friendly household tool.** Green and gold evoke Australia, trees and the sun. Make the useful action and any condition that could rule it out easy to see together. Offer detailed calculations on demand. Use a development-only component showcase to review how the same patterns handle different homes and incomplete evidence. See [Eucalyptus](design/eucalyptus.md) for the working palette. The [local Storybook](design/eucalyptus.md#component-showcase) builds separately so the development tools and synthetic examples stay out of production.

**Use the [prototype](design/README.md#historical-prototype) as a design reference.** The owner wants familiar interactions and simpler decisions. Compare the same tasks with the earlier design, then reconsider the controls, grouping and defaults in light of what households need. The owner liked the simpler [household settings panel](design/eucalyptus.md#household-settings). Review the next component before implementing it. Use Storybook for component states and revisit the combined layout in the site.

**Make [expanded plan details](design/README.md#expanded-plan-details) easy to scan.** The owner found both earlier versions short on useful information about the plan. Keep the inline interaction and explain what a household gets, what it would need to do and which terms might change the choice. The owner found the first Svelte panel too large and its paragraphs hard to scan. Use [consistent headings and short entries](design/eucalyptus.md#expanded-plan-details) beside the existing rates. Put version details and calculations one step deeper. Review the combined interface again when the components come together.

**Call out exceptions in Eucalyptus.** The owner wants households to assume prices include GST. Label only supply charges and purchase rates explicitly listed before GST. Keep the recorded tax basis and the worker’s calculations intact. The [expanded details](design/eucalyptus.md#expanded-plan-details) previously asked a question on every plan. Reserve “Ask the retailer” for an unresolved term the retailer can clarify that matters to the household’s decision. Explain ordinary limits and conditions directly.

**Show whole-home use in kWh for the periods that affect a choice.** The prototype mixed extra heating power with evening energy and left two loads fixed. [Worked examples](design/eucalyptus.md#household-settings) show why midday use and overnight needs can each change the plan choice. Make those loads adjustable and keep demand independent of the battery routine. Restore separate summer and winter generation adjustments so a household can explore shading in one season while retaining monthly and hourly variation. The comparison still represents three periods of use per day.

**Use one [grid charging choice](design/eucalyptus.md#battery-preferences).** The prototype’s overlapping charging switches made the routine hard to predict. The owner chose **Never**, **Free hours only** and **When worthwhile**. A household can now skip paid timers while still considering sales from stored solar. Direct solar exports remain independent. Retain the existing worker input for homes that specifically decline free charging. The simpler selector omits that combination.

**Show three [presets and a Custom routine](design/eucalyptus.md#battery-preferences).** The owner wants each preset to populate the settings. The earlier approach kept manual limits across presets, so the name could promise an action the settings prevented. Selecting a preset now fills grid charging and the share of spare solar offered for sale. A manual edit selects Custom. Preserve filters and household settings across all four choices.

**Use one set of matches.** The earlier shortlist kept overall picks in view to preserve context. The owner found it confusing to recommend plans outside the selected set. The rows, annual and seasonal picks, charging routine and savings now need to answer the same question. Keep an outside current plan as the reference. If staying costs less, say so. Preserve unavailable prices and show an empty result rather than broadening the selection. See the [ranking checks](src/national/compare.test.ts).

**Offer remote control exclusion once.** Plan preferences previously grouped two decisions that applied across the comparison. The owner wants to compare with and without required VPPs quickly. The separate Yes or No question would duplicate the [quick filter](design/eucalyptus.md#comparison-controls). Use **No required VPP** in the quick filters for both compulsory VPP membership and required remote battery control, including assumed requirements. All filters start off. Keep optional participation available and both evidence fields separate. Filtering sets no willingness or permission. Keep explicit refusals from existing files in force. See the [independent access checks](src/national/access.test.ts) and [NSW’s VPP guide](https://www.energy.nsw.gov.au/households/upgrades/virtual-power-plants-vpp).

**Keep [payment discounts](design/eucalyptus.md#payment-discounts) with household settings.** Two checkboxes alone did not justify a separate panel. Show them when they could affect a matching plan or the reference. Preserve edits when a filter hides the controls. Neither choice authorises payment or confirms eligibility. Keep the listed prices intact.

**Compare prices on the shared clock.** The first Svelte version coloured purchases and charging by activity. The owner found the prototype’s [price colours](design/eucalyptus.md#price-bands) easier to scan. Restore Buy and Sell with the price legend. Keep charging in the instructions.

**Reserve “Check first” for a specific issue.** The owner wants ordinary free-window examples to show battery charging and the shared allowance without a generic retailer warning. The [routine summary](design/eucalyptus.md#routine-guidance) previously asked every household to confirm charging because the worker records grid permission as unknown. That field alone gives no evidence of a restriction. Keep actual offer conditions visible and ask a concrete question when the answer could change the routine. This presentation choice leaves [evidence requirements](#evidence-and-corrections), consent and eligibility unchanged.

**Use [Nunito Sans](design/typography.md) for the redesign.** The owner preferred its warm, rounded shapes in the winter example. Its tested figures align across regular, semibold and bold weights. Use one locally served family with a system fallback. Preserve the font’s copyright and SIL Open Font License alongside the MIT application.

### Comparison layout and sorting

**Review the design before migrating the page.** The first production interface delivered the household journeys before the reusable controls and layout were settled. The owner wants to resolve those choices in the [component refinement sequence](ROADMAP.md#component-refinement). Use the real controls in connected examples. The simplified dropdowns, fixed amounts and missing settings in layout sketches were shortcuts. They do not supersede the reviewed sliders, validation, resets or plan lookup.

**Keep three equally visible choices.** The owner may switch plans seasonally. Summer export credits and winter grid purchases can favour different plans. Keep annual, summer and winter estimates together with savings for the same period. The annual comparison assumes one plan all year. Separate seasonal picks do not establish that switching twice is possible or what it would save.

**Put quick filters directly above the timelines.** Placing them above the recommendations made it clear the picks followed the filters. In the owner’s recording, Free charging reduced nine plans to six while all three picks stayed the same. The changed rows were out of view. Keep one set of matches, bring the rows into view and move detailed charging guidance and retailer questions to the relevant plan. Keep material restrictions visible when collapsed. See the [layout and review cases](design/eucalyptus.md#comparison-layout).

**Sort from the headings.** Retailer A–Z kept related offers together and the separate menu exposed sorting on small screens. The owner wants the cheapest annual total first and direct access to seasonal ordering. Replace the menu with reversible headings on both desktop and phone. Keep the current reference identifiable even when it falls outside the selected plans. Remove general comparison-list search from the Eucalyptus design. This supersedes that part of the original [P12b scope](ROADMAP.md#p12b-production-frontend). Keep [current-plan lookup](design/eucalyptus.md#current-plan) and manual rates so a household can still compare against its bill. Existing site and file behaviour remain the baseline until migration.

## Tariff schedules

**Help a household choose a shortlist.** The owner wants a guide using explainable example days. Give each plan the same underlying household needs, solar and flexibility. A plan can change when electricity is bought, stored or sold. Charging already responds to prices. Keep ordinary appliance timing fixed in annual estimates until we can explain how much a household can reasonably move and when. A flat bill needs no timer. A blank Sell default means unknown, while an explicit zero prices that use.

**Match the units on the clock.** The owner chose cents per kWh in the [Svelte bill editor](design/eucalyptus.md#household-rates) for ordinary, timed and excess rates. Daily supply stays in dollars. This replaces dollar entry in Storybook so a household can check a rate against the same number on the timeline. The earlier choice matched the worker directly. Keep that AUD contract and the existing national editor unchanged. The [conversion tests](test/showcase/bill-input.test.ts) protect six decimal places in cents, equivalent to eight in dollars.

**Use one development catalogue.** There are no live plans to migrate. Rebuild examples in [one format](ARCHITECTURE.md#scheduled-regional-terms-and-bill-files), preserving independent checks and the historical research. Changes to projected terms require their own review. Saved household files have a separate input migration.

**Give every plan the same charging rule.** Use the same hourly generation and household needs on all plans. Balanced and Maximise earnings use the cheapest supported refill opportunities with room before the evening, after household demand, solar, shared limits and losses. Set and forget skips paid charging. Keep the [worked comparison](design/tariff-schedules.md) separate from forecasts of any household’s bill.

**Use [city and month](design/README.md#hourly-solar-guide) to estimate when panels produce.** The earlier decision to move one summer hour to 08–09 avoided double counting in a coarse example. It also missed evening self-use. Use the original local hourly sunlight where a city is assigned, keeping the daily totals and the 16–20 load. Meet demand within the hour before costing the residual. The original 16:00 solar cut-off prevented earlier sales from using future sunshine but also discarded useful charging opportunities. Keep the 16:00 cut-off for grid top-ups only. Reserve surplus solar whenever it can meet later evening or overnight demand. Use any further surplus for eligible later sales within the chosen routine and available space. Export what remains within the connection limit. A repeating example gives no extra credit for filling a battery without a later use. Unmapped sites with a supplied yield and fixed synthetic examples retain the coarse bands.

**Keep grid limits simple.** Leave whole-home import blank unless known. The prototype's 6 kW assumption could force charging into dearer hours and overstate bills. Keep an optional, editable connection cap shared by appliances and battery. Explicit zero prevents imports. A blank field removes that constraint only. It cannot establish a free allowance, authorise charging or change equipment limits. Use 10 kW as an editable export example for solar homes. Zero stops exports. The owner chose fixed inputs for comparison. Leave network-specific defaults and varying grid limits out of scope.

**Protect the minimum battery charge at all times.** The comparison leaves this energy untouched even when the house needs power overnight. Protect 10% of usable capacity by default. A fixed 2 kWh treated small batteries very differently from large ones. Apply losses only to energy actually moved.

**Keep the chosen minimum percentage when resizing.** The owner chose a [percentage slider](design/eucalyptus.md#minimum-battery-charge). Keep that percentage, including 0%, and show the corresponding kWh for each battery size. A smaller battery will protect fewer kWh. Recalculate from the chosen percentage on each resize to avoid rounding drift.

**Superseded for percentage edits.** The [national form](site/form.ts) asks for kWh, so its [resize check](test/site/choices.spec.ts) prevents silently reducing an explicit energy floor. Applying that rule to a percentage slider would change the setting the household chose. Preserve the original kWh when loading [older files](site/files.ts).

## Modelling scope

**Test whether the choice holds up.** A household may adapt its use to a plan or battery size. Compare the same needs and flexibility across offers and let prices and equipment change the routine. Vary one plausible assumption at a time. Explain which plan or timer still suits the home, what could change the answer and which terms remain uncertain. Add detail only when it changes a meaningful decision, such as whether an evening sale is worth the effort. Keep [exact comparisons and evidence checks](#approximate-yearly-costs) even when the advice is approximate.

**Count overnight needs once.** Use one editable, year-round household total for a typical night. Allow for occasional heating or cooling in that estimate. Avoid appliance schedules, weather scenarios and questions about how many nights the air conditioner runs. Protect the minimum charge, then prioritise evening and overnight use before selling spare stored solar. Any suggestion for how much charge to leave after selling belongs in [routine guidance](design/eucalyptus.md#minimum-battery-charge). Asking for a second reserve could count the same overnight use twice.

**Start with editable monthly examples.** Historical NEM12 flows reflect the old controller. They cannot uniquely recover gross demand, solar production and battery behaviour under a different plan. Keep [trace simulation](src/comparison/README.md) optional. Compare ending charge as well as cash flows. In the [winter example](src/dispatch/blocks.md), selling 6 kWh earns 90¢ but saves only about 8¢ on net energy and leaves 3.6 kWh less stored.

The owner paused retailer-specific settlement after the [P7g exercise](review/exports.md). Resume only when a concrete household choice depends on it. Keep [supported recurring discounts](design/README.md#payment-discounts) separate from one-off credits. See [deferred scope](ROADMAP.md#effort-and-open-decisions).

## Regional evidence and rollout

**One production engine for Australia.** The owner wants a polished private preview before nationwide beta. Select [cases](ROADMAP.md#p11f-representative-australian-tests) by household decision, tariff structure and supply conditions. Apply geographic restrictions from evidence. Keep names and IDs for provenance and saved choices. A name alone cannot select a calculation.

**Superseded for new work.** The SA pilot let us examine complex choices on one network. On [16 other routes](audit/regional/comparison.md#2-make-every-result-discoverable), useful examples disappeared from rankings. Accept extra regional review work and move the [four journeys](test/plan-comparison.md#four-household-acceptance-cases) to independent national tests. Freeze earlier study populations to expose regressions. Report expanded outcomes alongside them and separate review time from engineering.

Include WA and NT through [supplementary tariff sources](ROADMAP.md#p11c-nationwide-tariff-coverage). A region with limited switching can qualify through useful comparisons of available tariffs or battery strategies on the existing tariff. Identify unsupported service areas explicitly. Measure household usefulness separately from retailer counts and annual price coverage.

## Catalogue maintenance

**Keep monthly manual updates viable.** Design collection, change detection, validation and publication as repeatable operations that can run through scheduled GitHub Actions. Automate individual steps as the measured workload warrants. Keep human review for ambiguous evidence and manual overrides. Start with manual release approval. Decide the routine cadence and any unattended publication after measuring reliability. Always show data age and honour known expiries between updates.

**Superseded** · P11 previously required a scheduled build to demonstrate repeatable delivery. The [regional review](audit/discovery/regional.md#local-performance) measured local comparisons but left national review effort unknown. The owner accepted a [tested manual release path](ROADMAP.md#p11d-static-publication) so automation can follow the workload. This may mean longer gaps between discoveries. Keep the same validation, expiry, failed refresh and rollback checks for both paths.

### Manual static publication

Use [two separate checks](review/README.md#monthly-catalogue-pass) for local releases. A code-reviewed snapshot fixes the exact public projection, including routes and attribution. A human signs the change from the observed pointer with references to private reuse evidence. This prevents a new digest, test decision or collection run alone from changing the catalogue. The cost is key custody, a fresh decision even on rollback and an explicit update of the reviewed pins when coverage changes.

Trust the controlled static origin for the pointer. The browser checks compatibility and integrity, with no signing key or private approval in the worker. Reuse clearance remains outstanding. Local tests do not establish a hosting provider, public key infrastructure, schedule or public launch.

## Static checks

We chose [Oxlint](.oxlintrc.json) for fast local feedback, built-in TypeScript rules and a small configuration. No ESLint-specific plugins are required. Its current parser and scope checks can miss a discarded refresh promise that strict TypeScript also accepts.

**Proposed.** Trial [type-aware linting](https://oxc.rs/docs/guide/usage/linter/type-aware) with `oxlint-tsgolint` alongside both compiler checks. Start with unhandled promises, missing cases and boolean tests that confuse zero with absent rates. Measure runtime, scope and false positives before changing CI.

## Regional sample compatibility

**Current path.** Use [`regional-7`](ARCHITECTURE.md#national-household-contract) for new comparisons. Trust reviewed membership and routing. In the [historical 2250 case](src/home/regions.test.ts) a household must see Endeavour even when only Ausgrid has examples. A worker can verify structure, scope, dates and file integrity. It cannot prove all neighbours were included or a rate was transcribed correctly. Check exact projections and candidate sets against original evidence. A supplied manifest and recomputed digest cannot authorise a tariff.

**Superseded regional formats.** Only matching loaders and files can work together. Reject mixed generations and incompatible replacements. Keep the last compatible pair and its own age on failure.

| Change | Why the previous approach fell short | Replacement and cost |
| --- | --- | --- |
| P9 embedded tables → `regional-2` | At `77b5572` even a synthetic new standing revision failed `reviewedKeys` after rebinding its digest. Each addition needed a new worker. | Move completeness checks to [release review](audit/discovery/regional.md) with `timers-1+adelaide-39`. Keep [loader checks](src/home/regions.test.ts) for the data boundary. |
| P11a → `regional-3` | Adelaide needed source bindings and daily reviews. | Bind reviewed terms including holds separately from transport bytes. [Review both inputs](src/home/README.md#adelaide-evidence) and preserve the inner result. |
| P11b → `regional-4` | A file date hid older details and could outlive a correction. | Store per-key observations, credit bounds and fallbacks with `timers-2` and unchanged `adelaide-39`. Extra bytes let [offline edits](test/integration/ingest/managed.test.ts) warn on age, enforce cutoff and retain a pin until removal. |
| P11c → `regional-5` | [Broome and Darwin](audit/regional/tariffs.md#household-choices) needed town confirmation and manual schedules. | A new loader supports [small timing comparisons](src/home/README.md#national-strategy-examples) under their own evidence and deadlines. Missing units permit energy differences only. Annual coverage stayed unchanged. |

### Adelaide compatibility

The two-argument `compareHome` has no independent membership input. Removing frozen `home-39` guards would let new revisions borrow the pilot review. Keep the [direct pilot](src/home/README.md#compatibility), scenario API and historical signed releases separate from the national worker.

### One national household comparison

The [P11f failures](audit/national/draw.md#household-discrepancies-at-p11f) superseded `regional-5` for new comparisons. One file type per network tied recurring offers to a postcode and hid other useful examples. Mixed terms require fresh projection and review. No prices, enrolment, quotes or approvals transfer automatically.

Keep [scoped VPP evidence](#uncertain-offers-and-control) and flag contradictory compulsory wording. Refusal or disputed enrolment blocks switching while preserving inspection. Rank examples for one day separately from years. [Validation](audit/national/validation.md#acceptance-review) retains historical differences.
