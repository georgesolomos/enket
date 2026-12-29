# Enket decisions

The choices below are **accepted**. Some constrain future work. See the [checkpoint](PROGRESS.md) for implementation and the [roadmap](ROADMAP.md) for release criteria. Mark alternatives under consideration **proposed**. When a decision changes, mark the old choice **superseded** and link to the replacement and its rationale.

## Privacy and transparency

**Keep the core comparison open source, static and account-free.** Resolve postcodes and calculate in the browser. Once the app and relevant public catalogue load, households must be able to change assumptions or import readings and recalculate offline. Keep profiles, bills, traces, preferences, results and file exchange on the device.

Collect and publish independently of visits. A retailer outage should leave the last good catalogue usable with its age visible. Explain that the host still sees ordinary requests, including the regional file downloaded. Any proposed service must describe its household benefit, data exposure and running cost, and remain optional.

Publish the collection and calculation code. Make assumptions inspectable through explanations and portable examples. Keep credentials, raw retailer responses, household files and private review history out of Git and public releases.

## First comparison

**Make the plan visually understandable first.** Lead with a local-time view of buying, charging and selling across the day. Show seasonal changes, limits, control requirements and unresolved terms. Help the household see what to do differently and compare that choice across plans. Approximate yearly costs and optional detailed analysis come after that explanation. A useful timeline can stand on its own when a price is held.

**Ask only for postcode and whether the home has solar and a battery.** The owner wants a useful shortlist before a household has to find a bill, identify its meter or upload a file. Make sizes editable examples, the current plan optional and historical data a refinement. [First visit](design/README.md#first-visit) and [owner feedback](design/README.md#owner-feedback-and-design-decisions) explain why the earlier dense cards and fixed purchase examples fell short.

Start battery homes on **Balanced**. Let them try **Set and forget** and **Maximise earnings** without re-entry. Explain effort through actual timers, settings and control arrangements. Two identical systems can have different shortlists. Respect hard vetoes and show what changes with winter reserve, surplus income, stability and willingness to automate. Avoid a universal winner, score or annual prediction.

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

Prefer deterministic extraction. AI may suggest cited interpretations privately. A [wording review](review/README.md) can cover several IDs and prices, so even human approval of that note grants no pricing or dispatch authority. Keep household rate edits local and separate from catalogue corrections.

## Shared engine and production frontend

**Own calculations in the shared TypeScript engine.** Node can verify the same rules used in the browser. A narrow catalogue projection keeps raw terms private. The [regional contract](#regional-sample-compatibility) separates release authority from worker rules. The direct Adelaide pilot stays frozen for compatibility.

**Build a separate production frontend.** Promoting the prototype directly would carry its DOM, embedded catalogue, pricing and curation shortcuts into production. Preserve the household decisions and interactions instead. Accept overlapping checks until [each journey has a replacement or a documented change](test/plan-comparison.md#coverage-gaps-and-separate-checks).

## Modelling scope

**Start with editable monthly examples.** Historical NEM12 flows reflect the old controller. They cannot uniquely recover gross demand, solar production and battery behaviour under a different plan. Keep [trace simulation](src/comparison/README.md) optional. Compare ending charge as well as cash flows. In the [winter example](src/dispatch/blocks.md), selling 6 kWh earns 90¢ but saves only about 8¢ on net energy and leaves 3.6 kWh less stored.

The owner paused retailer-specific settlement after the [P7g exercise](review/exports.md). Resume only when a concrete household choice depends on it. Keep [supported recurring discounts](design/README.md#payment-discounts) separate from one-off credits. See [deferred scope](ROADMAP.md#effort-and-open-decisions).

## Regional evidence and rollout

**Develop and test for Australia as a whole.** The owner wants one production engine and a polished private preview before a nationwide beta. Select [representative cases](ROADMAP.md#p11f-representative-australian-tests) by household decision, tariff structure and supply conditions. Apply genuine geographic and offer restrictions from reviewed evidence. Keep prototype code, location shortcuts and named product exceptions out of the production path. Preserve exact identities for evidence and saved choices.

**Superseded for new work** · The SA Power Networks pilot let us study complex choices on one network. In the [national review](audit/regional/comparison.md#2-make-every-result-discoverable) every other sampled route had examples outside the ranked list. Replacing pilot-based acceptance adds regional review work before the website. Keep frozen comparisons for compatibility and move the [four journeys](test/plan-comparison.md#four-household-acceptance-cases) to independent national tests. An old winner or quote carries no authority into a new comparison.

Include WA and NT through [supplementary tariff sources](ROADMAP.md#p11c-nationwide-tariff-coverage). A region with limited switching can qualify through useful comparisons of available tariffs or battery strategies on the existing tariff. Identify unsupported service areas explicitly. Measure household usefulness separately from retailer counts and annual price coverage.

Keep original study populations fixed. Reclassifying an old sample after each addition would hide regressions and confuse new exact references with new household actions. Measure expanded outcomes beside the frozen results and record review effort separately from engineering.

## Catalogue maintenance

**Keep monthly manual updates viable.** Design collection, change detection, validation and publication as repeatable operations that can run through scheduled GitHub Actions. Automate individual steps as the measured workload warrants. Keep human review for ambiguous evidence and manual overrides. Start with manual release approval. Decide the routine cadence and any unattended publication after measuring reliability. Always show data age and honour known expiries between updates.

**Superseded** · P11 previously required a scheduled build to demonstrate repeatable delivery. The [regional review](audit/discovery/regional.md#local-performance) measured local comparisons but left national review effort unknown. The owner accepted a [tested manual release path](ROADMAP.md#p11d-static-publication) so automation can follow the workload. This may mean longer gaps between discoveries. Keep the same validation, expiry, failed refresh and rollback checks for both paths.

### Manual static publication

Use [two separate checks](audit/regional/publication.md#manual-release-procedure) for local releases. A code-reviewed snapshot fixes the exact public projection, including routes and attribution. A human signs the change from the observed pointer with references to private reuse evidence. This prevents a new digest, test decision or collection run alone from changing the catalogue. The cost is key custody, a fresh decision even on rollback and an explicit update of the reviewed pins when coverage changes.

Trust the controlled static origin for the pointer. The browser checks compatibility and integrity, with no signing key or private approval in the worker. Reuse clearance remains outstanding. Local tests do not establish a hosting provider, public key infrastructure, schedule or public launch.

## Static checks

We chose [Oxlint](.oxlintrc.json) for fast local feedback, built-in TypeScript rules and a small configuration. No ESLint-specific plugins are required. Its current parser and scope checks can miss a discarded refresh promise that strict TypeScript also accepts.

**Proposed.** Trial [type-aware linting](https://oxc.rs/docs/guide/usage/linter/type-aware) with `oxlint-tsgolint` alongside both compiler checks. Start with unhandled promises, missing cases and boolean tests that confuse zero with absent rates. Measure runtime, scope and false positives before changing CI.

## Regional sample compatibility

**Trust the locally reviewed release for dated membership and routing.** A household at 2250 must still see Endeavour when only Ausgrid has reviewed examples. Use explicit, code-reviewed candidate sets (including networks without files) and exact reviewed projections for each source revision and postcode. Check both against [discovery](audit/discovery/regional.mjs) before accepting the local sample. Keep original bytes, citations and journal decisions private. A capture, a journal preview or a test approval cannot add a plan.

Supply the resulting manifest through the trusted application boundary. Its distributor and SHA-256 bind the immutable file text. The worker must independently validate strict shapes, dates, unique scopes, source-bound keys, routing consistency and the supported class, clock, season, unit and entitlement combinations. It cannot verify that a well-formed projection matches the original source or that a candidate set is complete. Changing both inputs can produce another valid release. Never treat an arbitrary manifest or a recomputed digest as proof of review. Public distribution and approval remain [P11d](ROADMAP.md#p11d-static-publication).

**Previous dated exercise** · Use `regional-2` with `timers-1+adelaide-39`. Only the outer data contract changes. Incompatible manifests or files fail closed and callers retain the earlier comparison with its own age. Leave the pilot protections and the calculation rules intact.

**Superseded for dated regions** · P9 embedded the [five revisions](audit/discovery/regional.md) and postcode inventory to reject unknown keys and suppressed neighbours independently. At `77b5572` even a new synthetic standing revision at 2250 failed in `reviewedKeys` after rebinding the file digest. Retaining that lookup would require shipping worker code for each addition. Move completeness checks to release review and exercise the new boundary in the [loader tests](src/home/regions.test.ts) and [offline worker](test/worker.mjs). No change to privacy, settlement or rollout commitments.

### Adelaide compatibility

The synchronous two-argument `compareHome` API receives no independent membership input. Dropping its frozen guards would let a new revision borrow the pilot's review. Preserve those guards for direct callers. Separate the regional browser graph so refreshes do not depend on that snapshot or the unrelated scenario API.

P11a superseded `regional-2` for the local sample with `regional-3`. Its SA file must carry source bindings and daily evidence that the old envelope lacks. Use a separate trusted commitment to reviewed terms, including holds, alongside the transport digest. Retain independent semantic checks. Recomputing file and catalogue hashes cannot authorise an altered amount. Review the exact projection against source before changing both. No authenticity or completeness guarantee follows from self-supplied inputs. Reject mixed generations and incompatible pairs. Retain the previous working pair on failure. Preserve the inner result, `home-39` direct contract and scenario behaviour.


### Offline evidence

P11b uses [regional-4](src/home/README.md#adelaide-evidence) with timers-2 and unchanged adelaide-39. The previous file could bind reviewed prices but could neither distinguish differently aged details nor stop a correction at its own expiry offline. Require per-key observations and commit to bounded credits and their listed fallbacks. This costs extra file space and requires a compatible loader. The [expiry and withdrawal exercise](test/integration/ingest/managed.test.ts) keeps the exact pin until removal. A stale source is a warning. A known cutoff changes the comparison. No change to direct pilot authority or privacy.

### Comparing timing without a yearly bill

P11c uses `regional-5` for the [local exercise](src/home/README.md#national-strategy-examples). The previous format lacked an area confirmation within a postcode and could not express manual schedules. [Broome and Darwin](audit/regional/tariffs.md#household-choices) show why both matter. Bind a small comparison to its own original evidence, timing and review period. Keep missing-unit feed examples useful through energy differences alone. This costs a new compatible worker and leaves annual coverage unchanged. Preserve the previous compatible pair on failure. The frozen pilot, owner commitments and requirement for separate publication approval remain unchanged.

### One national household comparison

The [P11f failures](audit/national/draw.md#household-discrepancies-at-p11f) supersede regional-5 as the basis for new comparisons. Choosing a file type by network hid useful examples and tied recurring rules to one postcode. Use [regional-6](ARCHITECTURE.md#national-household-contract) for reviewed mixed terms. Keep old callers and signed publication rehearsals isolated to preserve their evidence. This requires fresh projections and review before moving any held catalogue. No automatic migration of prices, enrolment, quotes or approvals.

The standard optional VPP decision still stands. An ID or name cannot establish that a new capture is still the reviewed product. Scope private findings to the reviewed revision and flag compulsory language for another check. The national worker consumes scoped participation data. A refusal or disputed entry blocks a switch even when the household can inspect an action. Keep price comparisons for one example day separate from annual rankings. [Verification and trade-offs](audit/national/validation.md#acceptance-review) include unchanged historical discrepancies.
