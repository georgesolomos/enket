# Enket architecture

[Decisions and rationale](DECISIONS.md) · [Current coverage and next task](PROGRESS.md) · [Verification](TESTING.md#running-the-checks)

## What runs today

Use the [national household contract](#national-household-contract) for new comparisons. From independently reviewed inputs, [buildRegionalRelease](src/national/build.ts) prepares a manifest and mixed regional files. [createStaticCatalogue](src/national/snapshot.ts) loads them through the [shared transport](src/static.ts). The [worker](src/national/worker.ts) calls [the same local evaluation as Node](src/national/compare.ts). Keep the regional-5 publisher separate until [P11h](ROADMAP.md#p11h-repeatable-catalogue-updates).

### Historical comparisons

The Adelaide pilot has two independent ways to explore a household choice. The [one-page prototype](design/README.md) uses its own embedded data, [pricing](design/guide.js) and [curation](design/curation.js). The [shared engine](src/engine.ts) runs locally in Node and in a Chromium test worker. The prototype does **not** call the engine.

```text
Private Node environment
  Listing + detail captures ──→ interpretation and private review
             │
             └── + explicit selections and scoped decisions
                            ↓
                      buildCatalogue
                            ↓
                 validated pilot catalogue
                            ↓
Shared TypeScript       compareHome ←── local household request
                            ↓
                 facts, checks and results
```

The [parity harness](test/browser.mjs) builds reduced catalogues in Node and sends portable inputs to the [regional worker](test/region-worker.mjs) and the separate [compatibility and research worker](test/worker.mjs). [Bundle checks](test/bundle.ts) inspect the dependency graph before tree shaking. Keep the private adapters, fixtures, archive and prototype out of every browser entry point. The [regional sample](#p9-regional-review) adds a local manifest and file loader around the pilot and dated comparisons. Extra research functions exercised by the worker are outside the [supported exports](test/integration/engine/boundary.test.ts).

## From evidence to catalogue

| Boundary | What matters |
| --- | --- |
| [Collection](src/ingest/snapshot.ts) and [storage](src/ingest/store.ts) | The local CLI stores bounded response bytes and versioned manifests privately. [Current deltas and retained changes](review/README.md#collection-and-retained-changes) have separate lifetimes. Refresh, verification and advisory review are separate operations. See [cache and replay](review/README.md#cache-and-replay). |
| [Interpretation](src/interpret/README.md), [normalisation](src/offer.ts) and [eligibility](audit/eligibility.md) | A private candidate can contain raw terms. Preserve source precision, units and missing fields. Zero, a tiny positive price and an absent price can lead to three different decisions. |
| [Observation](src/ingest/credits.ts) | Reconcile listing and detail identity, offer class, geography and effective dates before projection. A digest binds bytes. The review must establish which fact those bytes support. |
| [Private builder](src/ingest/catalogue.ts) | Select exact revisions and project only approved fields. Family adapters interpret the evidence. Review pins come from trusted inputs independently of the newly observed bytes. See [private build](src/home/README.md#private-build). |
| [Catalogue contract](src/home/catalogue.ts) | Validate at build and comparison time. Invalid or incompatible data fails validation. A valid offer with an unsupported calculation can still be shown. |

**Trust and versioning.** A revision key binds endpoint, plan ID, update, network, postcode and detail digest. A correction can change the catalogue ID while leaving that key intact. The consumer checks the ID format without recomputing the content hash. Supply a trusted application catalogue only. A household file cannot authorise a rate or replace the catalogue.

Dodo and the dated noon offers share [four-band schedule validation](src/ingest/windows.ts). [Recurring Dodo](src/ingest/dodo.ts) needs ordered purchase prices. The [dated projection](src/ingest/daily.ts) checks the reviewed period, eligibility, incentives and separate circuits. A missing named excess price can leave a reviewed quantity intact. [Market noon examples](audit/sapn/daily.md#market-noon-offers) require their own review of the full detail before allocating a listed tier. A disputed incentive review can explain conflicting hours only. Neither review establishes regulated standing terms.

The [daily lookup](src/home/daily.ts) admits multiple reviewed revisions per endpoint. The earlier singleton could lose a circuit variant. The regional loader supplies the reviewed profiles. The direct pilot keeps its fixed snapshot. See [compatibility](src/home/README.md#compatibility) and the [original migration risk](audit/sapn/baselines.md#daily-revision-migration).

## Household comparison

This section describes the frozen pilot. See the [national guide](src/national/README.md) for current calculations.

[compareHome](src/home/compare.ts) takes a catalogue and [local request](src/home/day.ts). The decision instant filters offers using an inclusive start and exclusive end. A postcode outside the pilot returns unsupported coverage. The [pilot calendar](src/home/calendar.ts) uses the local decision date for recurring credits. A dated action needs a complete day inside the revision on the applicable clock. An [exact standing review](audit/sapn/daily.md#covau-standing-clock) can resolve a regulated window to local time while retaining the listed clock. Keep fixed AEST, Adelaide civil time and seasonal tariff changes distinct.

[Exact lookup and savings](src/home/README.md#exact-current-plan-and-savings) stay local. Search active archive IDs independently of filters. Only a caller-selected revision key or the separate quote key can establish a [reference](src/home/reference.ts). Preserve a missing or incompatible key with its reason. Reprice both sides on each call. Subtract comparable annual totals before rounding, excluding the reference itself. Neither a priced general-use day nor a sale credit can fill a missing annual amount.

[Import and circuit filters](src/home/README.md#import-and-circuit-filters) screen individual recurring versions and the supplementary quote. The [builder](src/ingest/catalogue.ts) and [engine](src/home/filters.ts) share the single-rate classification for fixed tariffs. Flow and the quote carry explicit import types. Keep export timing and separate-circuit schedules independent. Distinguish filter mismatches, equipment exclusions and editorial omissions from missing prices. The alternative list excludes the pin. All active rows remain inspectable.

[Free hours](src/home/README.md#listed-free-hours) use each recurring version’s general import schedule before grouping. Distinguish a listed window, verified absence and uncertain evidence. Only a listed window passes the optional filter. Keep allowances, access, charging preferences and simulated use independent of that classification.

[Evening boost](src/home/README.md#evening-boost) compares the listed 7 pm credit with the [decision-date daytime rate](src/home/season.ts) at full precision. Every timed pilot schedule puts 1 pm outside the evening band. Recheck both hours when admitting new schedules. Apply the filter only with both systems. Keep the rate comparison independent of [stored sale decisions](src/home/sales.ts), permission and tier reset assumptions.

[No VPP](src/home/README.md#no-vpp) uses the [membership classification](src/interpret/vpp.ts) for each revision. Free 4, Future X and recurring Flow carry the classification without source wording. Other recurring families either reject VPP mentions at admission or carry specific reviewed terms. Preserve that distinction when admitting new products. Keep required [managed subscriptions](src/home/subscription.ts) outside recurring matches. Filtering cannot answer the owner's participation or control questions.

[Plan groups](src/home/README.md#which-version-to-inspect-first) use reviewed recurring membership, including the separate Flow EV access reviews. Only matches can lead a group. Automatic inspection favours general supply on Unsure, then uses catalogue order except for the Free 4 cost comparison. The inspection key can coincide with the exact reference and never replaces it. Grouping transfers no price, permission or eligibility.

[Kept versions and stars](src/home/README.md#keeping-a-version-and-shortlisting) are caller-owned lists of exact keys. Apply the optional shortlist filter before grouping, then prefer a matching kept choice over automatic inspection. Keep conflicts and unavailable keys visible. Neither the flat nor grouped alternatives include the pin. The reference and its full savings map are independent of both lists.

[Recommendations](src/home/README.md#suggested-actions) use seasonal results on inspected alternatives. Apply diversity limits before display ordering. Keep actions independent of annual comparability and separate automatic suggestions from the owner's visible choices.

[Whole-home picks](src/home/README.md#picks-and-display-order) use exact annual and seasonal totals for the same visible annual estimates and indicative pin. Sort the display independently. A held reference can lead the table without entering the comparison.

[Export comparisons](src/home/README.md#export-break-even) use the exact comparable pair and its original seasonal days. Change only offered spare solar. Reprice the displaced exports and every monthly tier before solving for changes of lead. A missing rate can shorten the range. Differing sale limits hold the shared axis.

[Explanations](src/home/README.md#explaining-the-comparison) identify the applicable tracks and a seasonal quantity on each recurring row independently of visibility. Use the row’s own status, eligibility checks and permissions even when an action or amount can be shown.

Read each version by its result kind before using amounts.

- **Recurring** comparisons separate [access checks and exclusions](src/home/access.ts), [exact seasonal and annual costs](src/home/season.ts) and [result construction](src/home/recurring.ts). Free 4 picks use unrounded totals. Seasonal means and supported annual examples describe a repeating energy balance. They cannot establish chronological dispatch.
- **[Dated examples](src/home/dated.ts)** compare charging or surplus sales on specific dates. Never annualise them. [Surplus sales](src/home/README.md#globird-easyev) need prices for the sampled slots only. Keep a partial outside band separate from a rate covering all other hours. A [linked sale](src/home/linked.ts) separates a refill, a sale of already spare solar and mutually exclusive uses of the same morning energy. Keep the grid refill for the home and preserve a separate export balance. [Flow sale comparisons](src/home/flow-sale.ts) carry the historical pilot screen separately from household exclusions. No comparison-only row enters suggestions. The [monthly day](src/home/day.ts) supplies half-hour demand and charging room to both [SolarMax](src/home/solarmax.ts) and dated timers. In [midday charging](src/home/midday.ts), a narrower battery timer leaves the house's full window share intact. An explicit [retailer statement about battery charging](src/home/README.md#red-energy-standing-solar-sharer) attaches to the reviewed window. It cannot establish eligibility, site permission or consent. A [billing-period average](src/home/README.md#energyaustralia-standing-solar-sharer) can cover extra use on some days. Keep it separate from the daily guarantee and leave the remaining bill balance unknown. The [seasonal timer comparison](src/home/README.md#engie-seasonal-timers) keeps the regional reference separate from any reviewed entitlement. Conflicting hours can support a hardware comparison while the free split stays held.
- **[Managed subscriptions](src/home/subscription.ts)** explain why a usage calculation is unsupported. They remain inspectable.
- **[Supplementary quote](src/home/README.md#agl-battery-rewards)** has its own result outside archived revisions. The Free 4 suggestion compares versions within that family. It cannot establish eligibility.

Use the [household guide](src/home/README.md) for worked decisions, held amounts and unresolved terms. [Free 4](src/home/README.md#shared-rules) intentionally differs from the prototype. The isolated correction is test evidence only.

## Regional evidence

Use [portable selections](test/fixtures/archived.ts) and [archive replays](TESTING.md#private-replays) for different questions.

| Population | Boundary to preserve |
| --- | --- |
| [Discovery](audit/sapn/coverage.md) | Freeze `datedInputs` for the original Adelaide matches. |
| [SA study](audit/sapn/study.md#reproduce-the-study) | Freeze the later in-date population and its recurring selection. The [historical join](audit/sapn/historical.ts) depends on absence of a recurring result retaining its original meaning. |
| [Expanded replay](audit/sapn/study.md#additional-dated-coverage) | Extend `studyDatedInputs` separately. Keep `studySubscriptionInputs` outside example counts. Count an exact match once per population. |

For a new revision, trace the [builder](src/ingest/catalogue.ts), validation, result and [integration expectations](test/integration/home). A successful audit calculation alone does not admit a revision to the household API. Record [review effort separately from engineering](audit/sapn/revisions.md#measuring-upkeep).

### P9 regional review

The [five additional revisions](audit/discovery/regional.md) support a narrower comparison than Adelaide. They need a local timer and physical refill, sometimes a conditional household split. They do not need new retailer settlement or recurring rankings. [Selection](src/home/selection.ts) shares exact lookup, effective instants, reference placement, filters, suggestions, ordering and crossover holds. Only recurring evaluations enter recommendations. A caller can supply an empty recurring pool alongside dated references.

Keep listing agreement and byte verification in private ingestion. Pin distributor labels, review scope, class, units, boundary convention, clock, season and restrictions as [reviewed facts](src/ingest/regional-reviews.ts). A changed capture requires new evidence. Share [calendar conversion](src/home/calendar.ts) and [house-first allocation](src/home/midday.ts). Change the illustrative city yield independently of physical assumptions. The [Victorian entitlement](src/home/regional-day.ts) has different authority and dates. It cannot be selected by a missing unit or a retailer name.

The SA family adapters, controlled circuits, reviewed filters, action labels, recurring credit dates and SolarMax windows remain pilot-specific. An identical-looking plan in a different region cannot inherit those reviews. Avoid routing new schedules through the Adelaide four-band parser. Review one-off exceptional terms separately. The two regional standing products with the same local window share the calculation even when their source end minutes differ. Presentation consumes these decisions without resolving tariff clocks.

[Regional sample contract](src/home/README.md#static-regional-sample) · The application calls [resolveRegion and openRegion](src/home/regions.ts) locally. The [local builder](src/ingest/regional-release.ts) packages the explicit reviewed postcode candidates, dated revisions and optional [Adelaide evidence](src/home/README.md#adelaide-evidence). The selections live outside the browser graph. The application trusts the reviewed manifest for membership and geography, including neighbours without files. A missing neighbour can change a household decision even when every file is valid. Recheck all candidates and source projections in the [archive replay](audit/discovery/regional.mjs). See the [trust decision](DECISIONS.md#regional-sample-compatibility).

The loader hashes file text before parsing. It checks [supported evidence shapes](src/home/regional-review.ts) and recomputes each exact postcode key using the same [canonical JSON](src/canonical.ts) as ingestion. It checks the SA envelope against the inner observation, postcode and canonical catalogue ID. Direct `compareHome` still accepts the trusted pilot under its own schema. The [dated comparison](src/home/dated-region.ts) combines exact scoped facts with the same selection functions and no recurring candidates. The browser test supplies a synthetic secure origin entirely from memory for Web Crypto and switches offline before sending cases. No public release, service or cache has been deployed.

### National strategy comparisons

The [national selection](src/ingest/national-sample.ts) adds a third file shape to the regional contract. A network file carries one of Adelaide, dated reviews or [strategy examples](src/home/README.md#national-strategy-examples). A postcode can lead to several choices. A condition on a town within one postcode also needs explicit confirmation. Never collapse the Essential labels for routing. The [counts](audit/regional/tariffs.md) use broader groups for reporting only.

Each strategy key binds one postcode, network, endpoint, ID, source hash and, for feed records, the exact update. Manual IDs are local and revision-specific. A separate manifest digest commits to ordered strategy terms and expiration. The [worker](src/home/strategy-region.ts) rejects mismatched keys, scope, dates, schedules and price substitutions against that commitment. It shares reference placement, lookup, source age and the empty recurring pool with existing comparisons. The [day](src/home/strategy-day.ts) isolates load timing and storage losses. No change to Adelaide settlement or the trace API. Keep [reuse restrictions](audit/regional/tariffs.md#provenance-and-reuse) with the review before any distribution decision.

### Remaining worker dependencies

Use [regions.ts](src/home/regions.ts) only for regional-5 compatibility. Its [bundle boundary](test/integration/engine/boundary.test.ts) excludes every full plan ID in the [baseline inventory](audit/regional/catalogues.md#before-migration). The combined [engine](src/engine.ts) still serves synchronous pilot and trace callers. It includes [frozen membership](src/home/catalogue.ts), [daily profiles](src/home/pilot-daily.ts), [Flow reviews](src/home/pilot-access.ts) and [Solar Savers scenario eligibility](src/eligibility.ts). Trace checks depend on exact wording and site evidence outside the household projection. Never pass household release authority into a trace.

The Adelaide release supplies prices, revision and circuit membership, equipment, daily and dated restrictions, conflict flags and exact source keys. [Supported terms](src/home/terms.ts) validate combinations without a list of IDs. [Release validation](src/home/adelaide.ts) checks source keys and joins the independent noon evidence before [comparison](src/home/household.ts). Recompute only the household comparison on edits. Clone the validated projection for each call so a returned result cannot edit the cached tariff.

The [reviewed commitment](src/home/README.md#adelaide-evidence) covers the complete ordered projection because even catalogue order can change a suggestion. A digest alone cannot establish a source fact such as EV access or a business restriction. Check the exact candidate against original evidence and expected household outcomes separately. [Rehashed edits](test/integration/home/regions.test.ts) cannot alter those facts under a retained commitment.

Keep calculation preconditions in code. Supported family names drive grouping, labels, access questions, timer slots, entitlement dates, reward logic and exclusions. A new family, new consent interpretation, unsupported circuit or different settlement model needs engineering. Keep the Adelaide scope at 5000 on SAPN. The [quote](test/integration/home/adelaide.test.ts) has one legacy key alias. Its frozen fingerprint preserves existing pins without embedding the quoted prices. A different quote uses a new content key.

## Trace simulation and private files

[compareScenario](src/comparison/README.md#evidence-and-one-scenario) follows one policy. [compareScenarios](src/comparison/README.md#matched-scenarios) compares matched studies. Use the [exact whole-Wh checkpoint and complete civil days](src/comparison/README.md#detailed-benchmark-limits). Keep [decision time, scenario calendar and weather provenance](src/comparison/README.md#three-times) separate. [Opportunity bounds](src/opportunities/README.md) describe potential, [dispatch](src/dispatch/README.md) produces physical flows and [billing](src/billing/README.md) settles the meter trace independently.

[Private v1 profiles and reports](src/report/README.md) have their own versions and [strict file limits](src/report/files.ts). Replay with independently supplied trusted candidates. A saved result cannot approve a tariff. Preserve v1 replay and version incompatible changes explicitly.

Research entry points cover [window bounds](src/comparison/windows.md), [chronological settlement](src/billing/blocks.md) and [block dispatch](src/dispatch/blocks.md). The [flat](review/components.md), [timed](review/timed.md) and [export](review/exports.md) exercises document historical evidence and [component decisions](src/components/decisions.ts). They confer no general pricing authority.

## Planned delivery

### Private review and refresh

[P10](ROADMAP.md#p10-implementation-sequence) resolves the [flat retailer credit](src/ingest/credits.ts) before projection. Its fingerprint covers product and contract conditions and the semantic slot except its owned price and dates. Import periods, the import clock and other payers remain independent. [Authority](src/ingest/authority.ts) is exclusive per exact scope and field, with half-open validity and permanent supersession. Preserve each source digest for replay. A byte change produces a new capture identity. Separately check the [override scope and dependencies](DECISIONS.md#evidence-and-corrections) to decide whether the correction still applies. Recheck the full target, offer class, field identity, units and relevant eligibility. Record contradictions privately. Reusing a finding cannot migrate a household's exact pin or stars to a different key. Existing digest-bound component approvals keep their own checks.

### Static releases

[P11](ROADMAP.md#p11-publish-the-catalogue-and-comparison-api) feeds both automated captures and manually reviewed regional tariffs into the same validated projection. Retain the original source, service area, revision and evidence privately. Give supplementary records stable identities without inventing AER IDs. Move variable facts and membership into trusted files while keeping calculation rules and independent validation in the worker.

Keep collection, change detection, review, build, validation and publication independently runnable. Scheduled GitHub Actions can invoke the same operations as a manual update. Keep private inputs and review material out of public logs and artefacts. Start with manual publication approval and retain the [monthly fallback](DECISIONS.md#catalogue-maintenance).

The household comparison API stays a local function. Resolve postcode locally and download the relevant catalogue. Keep the postcode and household inputs out of requests. The host can see which public files were requested.

**Local publication contract.** The [private builder](src/ingest/candidate.ts) stages a canonical `static-1` snapshot with attribution, partial coverage and the unchanged `regional-5` manifest. Its SHA-256 binds the routes, credits, deadlines and immutable UTF-8 files. The [manual publisher](src/ingest/publication.ts) requires both a reviewed snapshot and a [separately signed human decision](audit/regional/publication.md#manual-release-procedure). The operator controls the verification key, code, writer and site. A new signature binds each change to the complete prior pointer and rights evidence for each output. Only named objects cross the boundary. Signatures, evidence and locks stay private.

Under the dedicated local site root, revalidate `/v1/latest.json` and address both snapshot and catalogues as `/v1/objects/<sha256>`. Reopen all files before atomically replacing the pointer. Readers may finish on retained objects. An approved rollback targets the immediate predecessor, advances the sequence and preserves every evidence clock. This tests local rename semantics. Future hosting must restrict writes, serve exact bytes over a trusted origin and preserve that ordering across caches. See [measured local file sizes](audit/regional/browser.md#bytes) and the [manual fallback](audit/regional/browser.md#monthly-fallback). Hosting, persistent storage and scheduling remain open. Keep household state in memory by default.

The [worker session](src/home/README.md#static-updates-in-a-worker) resolves the route locally and downloads only the selected regional file after verifying the canonical snapshot. Reject an older sequence, two different pointers at the same sequence or a broken immediate predecessor link. A household can miss several editions. As on first load, it trusts the origin for the latest pointer. The browser does not authenticate the operator. Keep a compatible pair through failure, including an intermediate area prompt. Bind town confirmation to the exact condition shown, including when the release changes between prompt and download. A confirmed coverage gap has no active comparison. The envelope still supplies partial coverage, generation and review deadline so the household can tell when to check again.

### Freshness and expiry

Keep five dates independent during review, publication and offline use.

| Evidence | Decision |
| --- | --- |
| Last successful source observation | Show age per source even if another retailer refreshed successfully. |
| Offer effective interval | At the decision instant exclude expired offers from current choices, including between updates. |
| Review validity | On expiry or revocation stop applying the decision and reassess dependent facts from valid evidence. |
| Regulatory period | Apply the reviewed entitlement only on covered dates. Keep dated examples identifiable as historical after rollover. |
| Catalogue generation | Identify the build and its review deadline. Regeneration alone cannot renew source evidence, an approval or a regulatory period. |

The [regional projection](src/home/README.md#adelaide-evidence) carries per-key source times and bounded Free 4 credit reviews. Apply known cutoffs before comparing even without connectivity. A private preview is assessed at its build instant. The offline worker takes a fresh decision instant on each edit. Resolve [current standing windows](src/home/README.md#regulatory-rollover) separately from named examples. Require a scope-bound successor after the local June cutoff. If no supported replacement fact is available, hold its dependent amount and preserve independent comparisons. A client offline since publication cannot discover intervening withdrawals until it refreshes.

### Visual comparison

The [national timeline](src/national/README.md#when-can-i-act) projects local hours and quantities from the same seasonal balances, timers, residual days and inspected components that support costs. Read the period gaps alongside site limits, permissions and annual holds. Distinguish the selected routine from physical room and mutually exclusive alternatives. The engine uses exact totals for the same 365 local dates to compare the [leading, selected and pinned pairs](src/national/README.md#is-it-worth-switching). The [close comparison rule](DECISIONS.md#approximate-yearly-costs) labels a difference independently of order, ties and crossovers. Rendering remains frontend work. The modelling accuracy target belongs in independent validation. It supplies no household confidence interval.

## National household contract

P11g introduces [regional-6](src/national/regions.ts) alongside the frozen regional-5 replay. A [private builder](src/national/build.ts) consumes an independent commitment per network covering site clocks, monthly yields, ordered mixed rows and exact removal notices. It reopens every file. The trusted manifest still supplies candidate sets and exact area prompts. Site assumptions may be missing. A postcode, retailer, product title or revision key cannot supply missing terms. A source-bound key identifies a specific revision at one local scope. A refreshed source never inherits the old star or pin. [Participation evidence](src/interpret/participation-reviews.ts) used in historical interpretation now requires a reviewed market revision. New mandatory language blocks the optional finding. No historical membership, archive or release authorisation enters this builder.

The [national terms](src/national/terms.ts) distinguish repeating local costs, dated windows, fixed residual days and a pair of inspected hourly components. Contract hours use an [explicit site zone](src/calendar.ts). Converted times use the contract date unless an endpoint carries its own local `fromDate` or `untilDate`. Regulated access needs reviewed class, network, clock and period. A dated row’s `from` is a single listed time except for the [reviewed Victorian calendar](src/national/README.md#which-clock-should-i-use), which requires all three ordered seasons. A single start cannot stand in for a seasonal listing. The worker applies the local entitlement independently and reserves the entire window’s household use before comparing timer starts. A listed credit needs verified applicability for the revision or a bounded local interval. A held import need not suppress an independent sale. Apply [physical limits](src/national/README.md#can-i-refill-or-export) before pricing and use unrounded values for both daily and annual order. [Inspection, participation and switching](src/national/README.md#can-i-inspect-this-option-or-switch) have different scopes.

[Comparison](src/national/compare.ts) keeps display order separate from ranking. Equipment exclusions remove exact and displayed nets at the [seasonal calculation](src/national/recurring.ts). A closed or disputed current revision can be an explicit reference for inspection only when its costs and the other access checks support it. Use the [saved and filtered lists](src/national/README.md#can-i-inspect-this-option-or-switch) independently.

The manifest and file must agree about any town condition. The release commitment binds this condition alongside each postcode's zone and profile. The [runtime dependency checks](test/bundle.ts) restrict both national entries before tree shaking. Historical adapters have no place in these bundles. Only explicitly re-reviewed terms can cross from the old sample. [P11g evidence](audit/national/validation.md) is a private local rehearsal.

Load the [national worker](src/national/worker.ts) as an ES module. Validate the [whole visit](src/national/README.md#what-happens-if-an-update-stalls) before fetching. The national session validates edits even when routing or the device clock prevents evaluation. A newer message supersedes an unfinished refresh. Only the latest visit can reply. Keep failure details inside the worker. A failed download preserves the previous verified pair, while a successful installation stands even if the subsequent comparison fails.

### National edition transitions

The [national operator](src/ingest/update.ts) takes complete reviewed projections outside the browser. It has separate authority, object and site directories from regional-5. The [shared writer](src/ingest/release.ts) retains signature, rights, locking, receipt and atomic pointer semantics. An independently controlled list of code-reviewed snapshot hashes replaces hard-coded historical pins for national activations. The build has no authority to add pins. A comparison against a staged baseline can only produce a private report. Under the writer lock, forward activation checks the active edition again. Keep explicit notice history and reject regressing evidence. Rollback can undo a replacement but cannot restore a confirmed withdrawal. The retained private copy of the current snapshot supplies its history when site files are damaged. Verify the rollback target from the site itself.

[Staging](src/ingest/edition.ts) reopens the stored snapshot and every network before returning an ID. Rows and removal notices share one key space across networks. Use the [worker limits](src/static.ts) on each static object and pointer, including existing copies, and [decode UTF-8 strictly](src/ingest/store.ts). A private selection can describe multiple files. Its total size does not determine whether any individual file fits.

The [manual pass](review/README.md#national-edition-pass) holds a new activation on failed collection or the earliest of weekly observation and generation checks, catalogue deadline, known offer end and review expiry. A previously loaded comparison continues to enforce its independent cutoffs. Human verification of provenance, rights and the complete selection remains essential.
