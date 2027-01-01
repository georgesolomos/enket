# Enket architecture

Enket separates **what a plan offers** from **what a household could do with it**. A private Node process prepares reviewed tariff files independently of visits. A browser worker combines those files with the household’s equipment, limits and choices. Changing the reserve or export limit reruns the comparison on the device.

```text
Private workspace (Node)                Household device (browser worker)

Retailer feeds and documents            Postcode and network choice
            │                                        │
     Capture and review                              │
            │                                        │
     Build and approve                               │
            │                                        │
            ▼                                        ▼
     Static catalogue ─── index ───────► Resolve the network locally
            │                                        │
            └──────────── chosen file ─► Verify and keep in memory
                                                     │
                         Equipment and choices ─────► Compare plans
                                                     │
                                                     ▼
                                          Actions, costs and gaps
```

**Start in [`src/national/`](src/national/README.md) for new work.** The national engine reads the `regional-8` catalogue format. Both the worker and publication process have been tested locally. The [website](site/README.md) shares Svelte components with Storybook and loads a dedicated national module worker. The [worker bundle checks](test/bundle.ts) run independently of any UI.

Both [local previews](README.md#what-works-today) serve the same build. The [HTML catalogue marker](site/README.md#catalogue-wording) selects explanatory text only. It cannot choose or approve catalogue files. The [preview server](test/site/server.ts) supplies fictional fixtures by default. The [private entry point](test/site/private.ts) verifies a separate selection and builds the catalogue in memory. The [44-revision comparison](audit/national/private.md#private-acceptance) includes yearly estimates. Keep it separate from the [original twelve](audit/national/editions.md#regional-measures), which support conditional actions only.

[Trace a comparison](#trace-a-comparison) · [Follow a release](#from-evidence-to-catalogue) · [Find older paths](#other-entry-points)

## Trace a comparison

**Would a higher solar credit still justify a higher daily charge if the home cannot export?** Run this synthetic case from the repository root after [setup](README.md#setup-and-checks). It uses in-memory files and needs no private archive.

```sh
mise exec -- node --test --test-name-pattern='Zero export' test/integration/home/australia.test.ts
```

A regional site can bind a specific `solarCity` to its monthly yields. The worker checks its clock and uses [local hourly shares](design/README.md#hourly-solar-guide) packaged with the static build. No postcode lookup leaves the device. Sampled terms may mark a confirmed uniform direct credit with `directAllDay`. Otherwise extra daylight outside the sampled times can leave exports unpriced. A full schedule continues to specify its own terms.

The [case](test/helpers/australian-gaps.ts) sets `BASE` as the current plan for a solar-only home at 5000. With direct exports, `EXPORT` saves $586.09 a year. At a zero export limit it costs $40.15 more. The credit disappears and the extra 11¢ daily supply charge remains. Declining sales from a battery would still allow direct solar exports.

Follow the same input through these functions. The [test harness](test/integration/home/australia.test.ts) substitutes a map of [example files](test/fixtures/australia.ts) for the static host.

1. **Load the local catalogue.** [`createStaticCatalogue`](src/national/snapshot.ts) connects national validation and comparison to the shared [`staticSession`](src/static.ts). Its `refresh` method loads the index, resolves the postcode locally and opens the selected network file.
2. **Apply the household edit.** [`openRegion`](src/national/compare.ts) verifies the file once and returns a comparison function. On each call, `local` selects revisions active at the supplied time for that postcode. [`assumptions`](src/national/request.ts) resolves defaults and preserves the explicit `exportLimitKW: 0`.
3. **Account for the energy.** [`balance`](src/national/day.ts) applies the connection limit to both direct exports and power available for a stored sale. [`sales`](src/national/sales.ts) prices the remaining exports. [`purchases`](src/national/purchases.ts) prices the energy the household still needs to buy.
4. **Compare the costs.** [`recurringCosts`](src/national/recurring.ts) combines purchases, supply, discounts, rewards and credits across 365 local dates. In [`compare.ts`](src/national/compare.ts), `selection` calls `reference` to compare the pinned plan with alternatives. [`annualGap`](src/national/difference.ts) subtracts exact totals before rounding. Read `result.comparison.reference.savingsAUD[alternativeKey]` for the signed saving.

## National household contract

### Website visits

[App](site/App.svelte) submits the entry draft to a single [session](site/session.ts). Each worker message has a new UUIDv4. Only the pending ID may resolve the view. The worker owns postcode resolution, file verification, and cancellation. A failed download permits one local comparison with the identical supply answer. A verified gap, a missing file, and a listed offer without a price unit have separate destinations. The session and [landing story](showcase/visits.ts) use the same routing decision.

[Home links](site/home-link.ts) belong to the website. Only a validated submission sets the fragment. The page replaces the current history entry and clears the fragment on **Change home**, leaving the draft in memory. A new fragment cancels the pending comparison, clears saved choices, and starts a fresh visit through the same worker. The worker receives a typed home, never the URL. A link cannot select a distributor, confirm a town, or provide consent. Storybook keeps its own navigation.

[The comparison](site/comparison.ts) sends one immutable set of choices through a sequence of worker visits. Use the same decision instant, confirmed supply, and exact version keys throughout one edit. First collect the household result, then the alternative routine, any extra seasonal pairs, and the selected shortlist. The selection alone narrows the stars. Use pair differences to confirm ties. A newer edit supersedes the whole sequence. The [page](site/App.svelte) installs a complete result only if it still owns that edit. Saved settings live in memory by postcode, distributor, and confirmed area. The first unadjusted response supplies the original monthly yield.

[The view](site/ComparisonView.svelte) shares the controls and layout across [website results](site/Plans.svelte) and [Storybook](showcase/Comparison.svelte). The website takes its offer explanations from [structured terms](site/README.md#main-offer-and-key-condition). The story injects fictional descriptions and synchronous examples.

### Component review

[HouseholdEntry](site/ui/HouseholdEntry.svelte) submits the postcode, two ownership answers, and any sizes for installed equipment. [LandingPage](showcase/LandingPage.svelte) limits the review to five postcodes and supplies the illustration. It keeps the entry draft, pending follow-up, and submitted results separate in memory. [Comparison](showcase/Comparison.svelte) passes the same home to both routines, uses the returned sizes, and omits inapplicable filters and settings. The original monthly profile remains the basis for solar sliders so a percentage edit applies only once.

For [network and town confirmation](design/eucalyptus.md#network-and-town-confirmation), the showcase also bundles the [fictional national edition](test/fixtures/australia.ts). It supplies 0872, 2113, 2648, and 6725. [SupplyChoice](site/ui/SupplyChoice.svelte) renders the returned candidates and area condition. Send the [exact answer](site/ui/supply.ts) to both refresh and compare. A new prompt starts blank.

The [entry follow-up](site/ui/supply.ts) follows the route before checking the result. Only `unsupported` and `no-reviewed-plans` open the [coverage panel](site/ui/CoveragePanel.svelte). A missing file or failed load cannot establish a gap. The [limited results](site/LimitedPlans.svelte) show the returned distributor and matching examples without annual picks. Keep the editable 5000 comparison mounted separately so its reference, filters, and stars cannot affect another supply. Production routing remains the [worker’s responsibility](src/national/README.md#make-a-first-visit).

The [Svelte components](design/eucalyptus.md#component-showcase) under `site/ui/` consume presentation values and typed rows. The [showcase preparation script](showcase/prepare.ts) computes fixed examples in Node and bundles four fictional editions for [editable savings examples](showcase/savings.ts). Those examples run the worker’s static catalogue comparison in memory with a fixed decision instant. The reader uses bundled strings only. [Battery preferences](site/ui/preferences.ts) map the free-only choice to `home.freeCharging: 'only'`. The grid veto takes precedence. Neither that limit nor the routine supplies consent. Custom uses the existing Balanced calculation with explicit charging and sale settings. Recalculate alternatives against the same household and reference. In Custom, compare selling with keeping stored solar while holding the grid choice fixed. Household edits stay inside the component. The [comparison](showcase/Comparison.svelte) sends the same filters and starred keys to both routine calculations. It renders visible rows only, keeps the exact current plan separately and uses the worker’s matching picks and differences. Starred and expanded states use the exact version key.

[Side-by-side comparison](design/eucalyptus.md#compare-shortlisted-plans) keeps a separate ordered selection of two to four matching stars. The [website](site/comparison.ts) narrows only the side-by-side request’s `starredKeys`. For two versions it also supplies `exportPair`. For larger sets, [leader labels](site/ui/shortlist.ts) use the returned picks and request exact pair differences only to identify all members of a tie. Never infer ties from rounded prices. The list, household reference, and alternative routine keep their full scope.

The [yearly breakdown](src/national/README.md#is-it-worth-switching) combines the existing exact seasonal charges and credits before serialisation. The [shortlist rows](site/ui/shortlist-lines.ts) format the worker’s amounts and distinguish listed features from the actions in each home’s seasonal results. No yearly amount is reconstructed from daily averages.

The [seasonal chart](site/ui/SeasonalCosts.svelte) takes `matchingKeys` in display order, restricted to `comparableKeys`. Daily nets set the scale and labels. The [switching note](site/ui/seasonal.ts) uses `leadingPair` for the year. If a seasonal pick falls outside that pair, the showcase requests `selectedPair` for the annual and seasonal picks with the same household, filters, and stars. This leaves the current reference and shortlist selection intact.

The [settings row](site/ui/ComparisonSettings.svelte) binds [usage, tariff type, circuit and payment](site/ui/HouseholdSettings.svelte) independently of system limits and battery preferences. Only a matching discount or a discounted reference shows the payment choices. The [request mapping](site/ui/preferences.ts) applies the same choices across both routines and the exact catalogue reference. Manual prices have no listed discounts. Eucalyptus leaves VPP and retailer control answers at `ask`. The [quick filters](site/ui/PlanFilters.svelte) affect the comparison without creating or clearing permissions.

The [live Storybook server](showcase/config/main.ts) uses Vite for hot updates on the loopback interface. Vite’s file access is limited to the showcase, site, shared source, and installed dependencies. [Static preview and Playwright](README.md#working-on-the-interface) use the built files in `.enket/storybook/`. These files contain synthetic data and must stay out of production. The original Adelaide files remain a [design reference](design/README.md#historical-prototype).

[Household use](src/national/README.md#recurring-purchases-and-sales) travels in the existing home query. An optional `usageRegion` on the reviewed site selects [midday defaults](audit/market/household-use.md) independently of equipment. The current mapping requires the matching solar city and clock. The worker resolves missing summer and winter inputs separately after supply selection. Without a region it retains 4 and 18.8 kWh. Overnight defaults to 4 kWh. The website seeds settings and Reset usage from the initial reply for that supply. Summer and winter production percentages default to 100. The worker resolves the monthly yield before comparing all offers and the household reference. Standalone timer and fixed residual examples retain their own demand assumptions.

[System settings](site/ui/system.ts) keeps the percentage in the component and converts it to the worker’s whole Wh precision in `reserveKWh` for each comparison. An incomplete Wh rounds up so the minimum stays protected. Keep blank limits distinct from zero. Both [routines](showcase/Comparison.svelte) and the reference use the same resolved home. With fewer than two comparable yearly estimates the [summary](site/partial.ts) identifies supported periods and reasons for missing prices without ranking the offers.

### Why the comparison runs in a worker

The worker keeps calculation off the page’s main thread. It calls the same local comparison as Node, so a test can exercise the pricing rules without a browser.

Apart from the [three bookmark fields](site/README.md#bookmark-a-home), the page keeps answers and exact selections in memory. The [ES module worker](src/national/worker.ts) receives a `staticVisit` with a query, a refresh flag, and an optional network choice. The client should supply an opaque UUIDv4 per edit and the decision instant. Only the latest matching reply may update the view. Household rates use the same recurring calculation in a separate reference, outside the catalogue and rankings. The household starts with a postcode and two ownership answers. The worker validates the message before fetching anything.

Only refresh contacts the static host. It reads `/v1/latest.json` and the snapshot it names. The snapshot’s manifest lists candidate distributors separately from available files. If two distributors share a postcode and only one has reviewed offers, [`routeFor`](src/static.ts) still asks which one supplies the home.

Once the route is clear, the worker requests the matching file by digest. The host can infer the region from that request. The request contains no household inputs. This [privacy trade-off](DECISIONS.md#privacy-and-transparency) keeps downloads smaller than a nationwide catalogue.

Edits use `refresh: false` and the verified files in memory. A newer visit cancels a pending download. A failed download leaves the previous compatible comparison usable. A verified withdrawal takes effect even if the household shortlisted the old plan. Closing the worker loses its in-memory state. See the [message and recovery contract](src/national/README.md#what-happens-if-an-update-stalls).

### Each offer answers the question its evidence supports

One network file can contain different kinds of [reviewed terms](src/national/terms.ts). The earlier design chose one file type per network. On [16 of 17 routes](audit/regional/comparison.md#2-make-every-result-discoverable), useful examples disappeared from the ranked list. The national engine keeps each active revision inspectable and limits ranking to comparable results.

| Household question | Branch in [`evaluation`](src/national/compare.ts) | What it can establish |
| --- | --- | --- |
| Could I spend less over a year? | `recurring` → [recurringCosts](src/national/recurring.ts) | Seasonal days and a fixed-price annual illustration when the terms cover it |
| When should I start charging? | `dated` → [timerDay](src/national/timer.ts) | Local hours and charging room after household use on specific dates |
| Move appliances or refill the battery? | `strategy` → [evaluateStrategy](src/national/strategy.ts) | Alternative routines for the same day’s demand |
| Is noon cheaper than the evening? | `shift` → [shiftDay](src/national/shift.ts) | Two individual energy charges, with amounts withheld if units are missing |

[`access`](src/national/access.ts) separates equipment constraints, unanswered questions and refusals from display filters. For example, a household may inspect its closed plan as a reference even though it cannot switch to it. A preset grants no permission. The [matching rules](src/national/README.md#can-i-inspect-this-option-or-switch) keep a filtered current plan for inspection and exact reference differences while omitting it from all three rankings. The VPP filter covers compulsory remote control as well as VPP membership.

Within `result.comparison`, use `comparison.matchingKeys` to order rows in `versions`. The inspection list `comparison.displayKeys` also retains a filtered current revision and puts it first. The table sends `sort` and `descending` to the comparison so it can order exact amounts before serialisation. The worker derives the [timeline](src/national/timeline.ts) from the same flows it prices. It computes picks, savings and [export crossovers](src/national/crossover.ts) independently of display order. This keeps the chart and costs consistent when the household edits a limit, and stops a change of sort from changing the winner.

## From evidence to catalogue

**Collection and release have separate inputs.** The private [collector](src/ingest/cli.ts) preserves listing and detail bytes in a [versioned archive](src/ingest/snapshot.ts). Verify retained removals under the rules of the retailer’s last complete listing. [Interpretation](src/interpret/README.md) flags terms for review, including [obligations that contradict optional membership](audit/findings.md#r-05-regression-inputs). A successful fetch cannot settle conflicting conditions or approve an offer.

For a national edition, a reviewer supplies an explicit selection of locations, sites, tariff rows and removal notices. This step also accommodates manually sourced tariffs. The [builder](src/national/build.ts) accepts those structured facts and a separately reviewed digest per network. Retailer prose, review notes and household data stay outside the release.

This split lets a reviewer add a familiar tariff without adding a retailer branch to the worker. A genuinely new action needs a change to the [terms](src/national/terms.ts), its calculation and the result the household sees. A changed name alone cannot select a different calculation.

The [private inventory](audit/market/website.md) adds inspection-only `listings` to the same projection. Group identical explicit postcode sets within each network. A listing carries identity, dates, circuit presence, and a source digest. It cannot carry a price, review, permission, or switching recommendation. A reviewed row replaces the listing only on its exact scope. The ordered projection commitment covers both and any site-specific notes about other tariffs. Reject repeated identities, unrouted sites, overlap, or a changed commitment. The worker returns only active local listings and copies only the local reviewed rows before calculation. [The operator](src/ingest/update.ts) refuses activation of these private inventories.

For the [priced private comparison](audit/market/prices.md#new-price-evidence), each additional review specifies one distributor and an explicit postcode list. Match it to the exact revision and local clock before projection. Keep prior reviews intact. A multi-network detail needs a separate decision per distributor. The [independent price check](audit/market/verify.mjs) reads only the private replay and separate expectations. It has no dependency on the national engine.

### National edition transitions

The [national operator](src/ingest/update.ts) calls [`stageEdition`](src/ingest/edition.ts). Before writing, it checks encoded sizes and rejects duplicate keys across all rows and notices in the edition. It then reopens the snapshot and every network file and verifies the stored bytes and keys independently. The browser repeats [network validation](src/national/regions.ts) for its selected file. The code uses hashes for three purposes.

| Identity | Why it exists |
| --- | --- |
| Revision key (`key`) | Binds source bytes to a specific offer revision, postcode, and distributor. A selection cannot silently move to a similarly named replacement. |
| Reviewed terms (`termsSha256`) | Covers the ordered network data, including site assumptions and notices. Rebuilding a file with an edited rate cannot satisfy the original review. |
| File and snapshot digests | Identify the exact bytes stored at `/v1/objects/<digest>`. A reader can finish loading one edition while a newer edition becomes available. |

Building valid files gives no authority to publish them. The [publisher](src/ingest/release.ts) checks the reviewed snapshot, signed owner decision, and rights evidence. Only the signed permission window limits the time of the transition. It installs the files before switching the local pointer atomically, so readers cannot see a half-written edition.

The browser trusts the static origin for the pointer. Signing authority stays private. The [session](src/static.ts) rejects older sequences, so a rollback to the previous snapshot advances the sequence. It requires fresh approval and cannot undo a confirmed withdrawal.

[Catalogue age](DECISIONS.md#catalogue-maintenance) describes the evidence. Optional `reviewAfter` and `expiresAt` values on national snapshots and rows preserve earlier commitments for reproducibility. Neither expires the comparison or prevents activation. Rebuilding cannot change source observation times. A household edit still applies the listed start and end, credit dates, and regulatory period to each exact offer. Offline edits cannot discover new withdrawals. See the [national operator procedure](review/README.md#national-edition-pass).

## Other entry points

### Remaining worker dependencies

The [bundle checks](test/bundle.ts) inspect imports before tree shaking. The national worker shares [local calendar conversion](src/calendar.ts), [exact money arithmetic](src/billing/money.ts) and the [Solar Sharer rule](src/home/solar-sharer.ts). The private collector, pilot catalogue, release builder and prototype stay outside the worker.

| If maintaining… | Follow this path |
| --- | --- |
| Adelaide pilot | [buildCatalogue](src/ingest/catalogue.ts) → [compareHome](src/home/compare.ts) → [household guide](src/home/README.md). The direct pilot embeds [frozen revision tables](src/home/pilot-daily.ts). |
| Historical `regional-5` | [publish.ts](src/ingest/publish.ts) → [historical session](src/home/snapshot.ts) → [regional loader](src/home/regions.ts). Reads [reviewed facts](src/home/README.md#adelaide-evidence) from files. It shares transport with `regional-8` but uses a separate release store and approvals. |
| UI | [App](site/App.svelte) connects to the [worker](src/national/worker.ts) through the [session](site/session.ts). The [site](site/Plans.svelte) and [Storybook](showcase/Comparison.svelte) share [ComparisonView](site/ComparisonView.svelte) and the [four journeys](test/plan-comparison.md#four-household-acceptance-cases). |

For historical credit corrections, follow the [private review history](src/ingest/history.ts) through [managed builds](src/ingest/managed.ts) to [credit resolution](src/ingest/credits.ts). Resolve an approved fact before deriving prices or explanations so both use the same value. A correction can change a catalogue while the underlying capture stays the same. Its [scope](DECISIONS.md#evidence-and-corrections) cannot authorise another revision.

### Trace simulation and private files

The national comparison uses representative days so a household can start without uploading readings. To ask whether a battery can follow a particular schedule across consecutive days, use the [scenario API](src/engine.ts).

Given a demand and generation trace, a control policy and trusted terms, [compareScenario](src/comparison/compare.ts) runs [dispatch](src/dispatch/run.ts) and [billing](src/billing/bill.ts). Dispatch carries charge forward between intervals. Billing prices the resulting meter flows. [Scenario comparison](src/comparison/README.md#matched-scenarios) accounts for the value of energy left at the end. Otherwise a policy that empties the battery can appear cheaper simply by leaving less for tomorrow.

[Private report replay](src/report/files.ts) requires independently supplied candidates. An imported file cannot approve terms.

### Regional evidence

Keep the [study populations](audit/README.md#choose-the-right-comparison) separate. Otherwise adding new examples could hide a regression on the original sample. In the [Adelaide fixtures](test/fixtures/archived.ts), `datedInputs` preserves discovery matches. The [historical join](audit/sapn/historical.ts) depends on the original recurring selection. Extend `studyDatedInputs` separately and keep `studySubscriptionInputs` outside worked example counts.

For national changes, [Node](test/integration/home/australia.test.ts) and [Chromium](test/australia.mjs) exercise the same household decisions. Comparing the replies catches differences between runtimes. The [independent annual ledger](test/helpers/year-ledger.ts) checks the arithmetic both runtimes share. See [required checks](TESTING.md#running-the-checks) and [architectural decisions](DECISIONS.md).

### Scheduled regional terms and household rates

The [builder](src/national/build.ts) uses a single regional-8 / household-2 format. Both headers must match. Compile fresh development examples when these identifiers change. [Validation](src/national/regions.ts) still checks canonical bytes, source identity, review digest and scope. A new projection needs its own commitment. Recurring terms can supply an explicit schedule or [selected observations](src/national/purchases.ts). Both feed the same dated calculation. A price at noon never implies a price at 10 am. The [private replay](audit/national/editions.mjs) checks that substituting only the former header reproduces the frozen study identifiers. Dated, strategy and shift evidence stay in separate groups.

[Worker validation](src/national/request.ts) accepts either the old daily evening field or separate arrays of local Buy and direct Sell periods. Supply, permissions, and exact plan identity remain separate. A [scheduled estimate](src/national/README.md#dated-tariff-schedules) participates in exact annual and seasonal differences. The original export curve assumes common volumes and fixed tiers, so pairs with scheduled terms withhold just that curve.
