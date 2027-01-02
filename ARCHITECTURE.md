# Enket architecture

Enket separates **what a plan offers** from **what a household could do with
it**. A private Node process prepares reviewed tariff files independently of
visits. A browser worker combines those files with the household’s equipment,
limits, and choices. Changing the reserve or export limit reruns the comparison
on the device.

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
                                          Actions, costs, and gaps
```

**Start in [`src/national/`](src/national/README.md) for new work.** The
national engine reads the `regional-8` catalogue format. Both the worker and
publication process have been tested locally. The [website](site/README.md)
shares Svelte components with Storybook and loads a dedicated national module
worker. The [worker bundle checks](test/helpers/bundle.ts) run independently of any UI.

[Start Enket](README.md#start-enket) to run the [website](audit/market/preview.mjs)
on loopback. The server keeps the page, worker, and verified plan files
in memory. A successful rebuild replaces the page and worker together.
Reload to use the changes. An open comparison can still work offline.

The [local selection](audit/market/local.ts) checks the completion
record and generation time, then verifies the chosen files. A fresh
checkout uses labelled fictional examples. A broken configuration
stops startup. A failed update leaves the running site intact.
The [HTML marker](#catalogue-wording) changes wording only.
It cannot select files or authorise publication.

The [original twelve](audit/national/editions.md#regional-measures) support
conditional actions only. Keep these populations separate when reporting
how many households can compare annual costs.

[Trace a comparison](#trace-a-comparison) ·
[Follow a release](#from-evidence-to-catalogue) ·
[Find older paths](#other-entry-points)

## Trace a comparison

**Would a higher solar credit still justify a higher daily charge if the home
cannot export?** Run this synthetic case from the repository root after
[setup](README.md#setup-and-checks). It uses in-memory files and needs no
private archive.

```sh
mise exec -- node --test --test-name-pattern='Zero export' test/integration/home/australia.test.ts
```

The [test](test/helpers/australian-gaps.ts) fixes a solar-only home at 5000.
With direct exports, switching from `BASE` to `EXPORT` saves $586.09 a year.
At a zero export limit, the credit disappears. The higher daily charge
costs 11¢ × 365 = $40.15 more. Declining stored sales alone would still
allow direct exports.

Follow that change through the
[in-memory catalogue](test/fixtures/australia.ts).

1. [Load the supply](src/national/snapshot.ts). The
   [static session](src/static.ts)
   downloads the index, resolves the postcode locally, and opens the
   matching network file.
2. [Apply the edit](src/national/compare.ts). `openRegion` verifies the
   file once. Each comparison selects active local revisions and resolves
   [household defaults](src/national/request.ts). An explicit
   `exportLimitKW: 0` overrides the example limit.
3. [Price the flows](src/national/dispatch.ts).
   [Household demand and solar](src/national/activity.ts)
   determine the energy available for export.
   [pricesFor](src/national/purchases.ts)
   supplies the tariff schedule. Dispatch applies the limits and prices
   purchases and exports. A sampled credit outside the observed hours
   needs explicit all-day evidence (`directAllDay`).
4. [Compare the year](src/national/recurring.ts). Combine purchases, supply,
   discounts, rewards, and credits across 365 local dates.
   [annualGap](src/national/difference.ts)
   subtracts exact amounts before rounding. A positive value in
   `result.comparison.reference.savingsAUD[alternativeKey]` favours the
   alternative.

A reviewed `solarCity` ties monthly yields to a clock and
[local hourly shares](audit/national/solar.md#hourly-solar-guide).
The worker checks the clock and uses the profile packaged with the build.

## National household contract

### Website visits

The [app](site/App.svelte) owns the draft and the last complete result.
The [worker](src/national/worker.ts) owns postcode resolution, verification,
and cancellation. A coverage gap, a failed download, and an offer with a
missing price unit need different responses.

- **Submit a home.** The [session](site/session.ts) accepts only the latest
  pending message ID. The [landing story](showcase/visits.ts) shares the
  [routing decision](site/ui/supply.ts). Ask for the exact network and
  any required town confirmation. A new prompt starts blank. The
  [opening query](site/comparison.ts) requests the annual order and
  Balanced settings with local usage defaults. Reuse the reply for
  a new home unless the starting circuit answer changes eligibility.
  Restore saved edits separately.
- **Edit a comparison.** The [website](site/comparison.ts) uses one decision
  instant, supply, and set of version keys for the household result,
  alternative routine, seasonal pairs, and shortlist. A newer edit
  supersedes the entire sequence. Only a complete result can replace
  the last one. [Plan details](site/Plans.svelte) request the optional
  second battery routine when opened. A late reply cannot replace the
  active comparison. Settings stay in memory by postcode, distributor,
  and confirmed area.
- **Open a bookmark.** A valid submission replaces the
  [fragment](site/home-link.ts).
  Changing home clears it and keeps the draft. A new link cancels pending
  work and clears saved choices. The worker receives the typed home only.
  A link cannot confirm a network, town, or permission.
- **Check a public offer.** Expanding a plan creates a local
  [link](site/ui/PlanLink.svelte) for real Energy Made Easy offers.
  Following it opens a separate tab with only the public plan ID
  and submitted postcode. Suppress the referrer and opener. Keep
  [this exception](DECISIONS.md#check-an-offer-on-energy-made-easy)
  separate from catalogue requests and offline calculations.

A submission, supply confirmation, or retry requests the latest pointer,
snapshot, and relevant regional file as needed. The host can infer the
region. Keep the page open to edit offline. Reloading needs a fresh
download. If an edit fails, the figures describe the last successful
settings. Restoring them clears the warning without a download.
**Try again** refreshes and applies the draft. Losing the worker loses
its offline files. A verified withdrawal leaves the exact reference
unavailable until the household chooses another.

### Catalogue wording

[Static HTML](site/catalogue.js) controls the label. The normal build,
Storybook, and unknown markers use fictional wording. The loopback
server sets `data-catalogue="private"` for **Real plans for local use**.
Only `data-catalogue="beta"` identifies the public beta. A bookmark
cannot change it. The [built test](test/site/catalogue-copy.spec.ts)
uses fictional files. No live beta is enabled.

At `49238ee` the beta label still says **Enket beta · Selected plans only**
and [details](site/ui/CatalogueNotice.svelte) say **Partial coverage**.
[P13e.7](ROADMAP.md#p13e7-comparison-clarity-and-usability) replaces these
labels and the fixed `partial` value. Keep catalogue identity separate
from inventory coverage, price support, and access. Trace the change
from the [candidate](src/ingest/candidate.ts), [edition](src/ingest/edition.ts),
[snapshot](src/national/snapshot.ts), [shared loader](src/static.ts), and
[comparison](src/national/compare.ts). Preserve historical readers and
the distinction between an unsupported area and a failed download.
Check the exact output at
[release review](review/release-readiness.md#household-acceptance).

### Component review

The [website](site/Plans.svelte) and [Storybook](showcase/Comparison.svelte)
share the [comparison view](site/ComparisonView.svelte). The website explains
[structured offer terms](design/comparison.md#main-offer-and-key-condition).
The showcase supplies fictional descriptions and fixed-time examples.

**Keep the examples isolated.** [Preparation](showcase/prepare.ts) builds
fixtures in Node. [Editable stories](showcase/savings.ts) compare bundled
strings in memory. The [landing story](showcase/LandingPage.svelte) keeps
the editable 5000 result separate from
[supply follow-ups](site/ui/SupplyChoice.svelte)
at 0872, 2113, 2648, and 6725. Only `unsupported` and `no-reviewed-plans`
open the [coverage panel](site/ui/CoveragePanel.svelte).
[Limited results](site/LimitedPlans.svelte)
retain useful examples without annual picks.

The [live server](showcase/config/main.ts) restricts Vite to the showcase,
site, shared source, and dependencies.
[Static previews and Playwright](README.md#working-on-the-interface)
use `.enket/storybook/`. Keep those files and the
[historical prototype](design/prototype.md#try-the-historical-prototype)
out of production.

**Keep the comparison fair.** Both routines and the exact reference use
the same household. A percentage edit applies to the original monthly
yield once. [Payment choices](site/ui/HouseholdSettings.svelte) appear for
matching discounts or a discounted reference. Manual rates carry no
listed discounts. Filters cannot grant consent. VPP and retailer control
stay at `ask`.

- [Battery choices](site/ui/preferences.ts) give a grid veto precedence
  over free-only charging. Custom uses Balanced with explicit settings.
  Hold the grid choice fixed when comparing selling with keeping solar.
- [Shortlists](design/comparison.md#compare-shortlisted-plans) use two to
  four matching stars in selection order. Narrow only that request.
  Send `exportPair` for two versions. For larger sets, use the returned
  picks and [exact pair differences](site/ui/shortlist.ts) to identify ties.
  [Annual components](site/ui/shortlist-lines.ts) come from exact seasonal
  amounts. Rounded daily averages cannot reconstruct a year.
- [Seasonal charts](site/ui/SeasonalCosts.svelte) use matching rows with
  comparable years. Daily net costs set the scale. If a seasonal pick
  falls outside the annual leading pair,
  [compare it with the annual pick](site/ui/seasonal.ts)
  using `selectedPair`. Keep the reference and stars unchanged.

[Household use](src/national/calculation.md#recurring-purchases-and-sales)
travels in the existing home query. A reviewed `usageRegion` selects
[hourly demand](audit/market/whole-day.md) independently of equipment.
Require the matching solar city and clock. Both the website totals and
the worker use the same [regional calculation](src/national/demand.ts).
The initial worker reply seeds the daily averages and Reset usage.
The two consumption targets scale all the hours in their respective
half-years. Without a region, retain the three-window example and scale
its three loads together. The worker scales monthly solar yields to
the requested kWh/day before pricing any offer or bill reference.
Changing panel capacity clears generation edits for the previous size.
Consumption stays with the confirmed supply.

Standalone timers and fixed residual examples retain their own scope.

[System settings](site/ui/system.ts) keeps the percentage in the component and
converts it to the worker’s whole Wh precision in `reserveKWh` for each
comparison. An incomplete Wh rounds up so the minimum stays protected. Keep
blank limits distinct from zero. Both [routines](showcase/Comparison.svelte)
and the reference use the same resolved home. With fewer than two comparable
yearly estimates the [summary](site/partial.ts) identifies supported periods
and reasons for missing prices without ranking the offers.

### Why the comparison runs in a worker

The worker runs the same comparison as Node off the page’s main thread.
It validates [each message](src/national/README.md#make-a-first-visit)
before downloading. Only a refresh contacts the host.

1. Read `/v1/latest.json` and the snapshot it names. Its manifest lists
   candidate distributors separately from available files.
   [Resolve the route](src/static.ts)
   locally. If two distributors share a postcode, ask which supplies
   the home even if only one has reviewed offers.
2. Request the matching file by digest. The host can infer the region
   from that request.
   [Household inputs stay on the device](DECISIONS.md#privacy-and-transparency).
3. Recalculate with `refresh: false` while the verified files remain in
   memory. A failed refresh can leave a compatible comparison available.
   A verified withdrawal takes effect even for a starred plan. Closing
   the worker clears its files. See
   [recovery](src/national/README.md#what-happens-if-an-update-stalls).

### Each offer answers the question its evidence supports

One network file can contain different kinds of
[reviewed terms](src/national/terms.ts). The
[`evaluation`](src/national/compare.ts) selects the calculation for each
revision. The earlier design chose one file type per network. On
[16 of 17 routes](audit/regional/comparison.md#2-make-every-result-discoverable),
useful examples disappeared from the ranked list. The national engine keeps
each active revision inspectable and limits ranking to comparable results.

- **Could I spend less over a year?** — `recurring` →
  [recurringCosts](src/national/recurring.ts) · Seasonal days and a fixed-price
  annual illustration when the terms cover it.

- **When should I start charging?** — `dated` →
  [timerDay](src/national/timer.ts) · Local hours and charging room after
  household use on specific dates.

- **Move appliances or refill the battery?** — `strategy` →
  [evaluateStrategy](src/national/strategy.ts) · Alternative routines for the
  same day’s demand.

- **Is noon cheaper than the evening?** — `shift` →
  [shiftDay](src/national/shift.ts) · Two individual energy charges, with
  amounts withheld if units are missing.

[`access`](src/national/access.ts) separates equipment constraints, unanswered
questions, and refusals from display filters. For example, a household may
inspect its closed plan as a reference even though it cannot switch to it. A
preset grants no permission. The
[matching rules](src/national/results.md#can-i-inspect-this-option-or-switch)
keep a filtered current plan for inspection and exact reference differences
while omitting it from all three rankings. The VPP filter covers compulsory
remote control as well as VPP membership.

The worker derives the [timeline](src/national/timeline.ts) from the same flows
it prices. It applies `sort` and `descending` to exact costs before
serialisation. It computes picks,
savings, and [export crossovers](src/national/crossover.ts) independently of
display order. Use the
[result fields](src/national/results.md#find-a-saved-plan) to keep a filtered
reference visible without making it a candidate.

## From evidence to catalogue

**Collection and release have separate inputs.** The private
[collector](src/ingest/cli.ts) preserves listing and detail bytes in a
[versioned archive](src/ingest/snapshot.ts). Verify retained removals under the
rules of the retailer’s last complete listing.
[Interpretation](src/interpret/README.md) flags terms for review, including
[obligations that contradict optional membership](audit/findings.md#r-05-regression-inputs).
A successful fetch cannot settle conflicting conditions or approve an offer.

The [offline processor](audit/market/processing.md) reads the entire feed
independently of household visits. It reports unsupported calculations
and evidence checks separately. The [private household build](review/editions.md#build-the-private-automatic-comparison)
uses a verified listing inventory. Each listing group can acquire
automatic terms within the exact capture. Prior manual decisions take
precedence on their reviewed postcodes. Every network must reconcile
independently. Keep private integrity digests outside publication pins.

For a national edition, a reviewer supplies an explicit selection of locations,
sites, tariff rows, and removal notices. This step also accommodates manually
sourced tariffs. The [builder](src/national/build.ts) accepts those structured
facts and a separately reviewed digest per network. Retailer prose, review
notes, and household data stay outside the release.

This split lets a reviewer add a familiar tariff without adding a retailer
branch to the worker. A genuinely new action needs a change to the
[terms](src/national/terms.ts), its calculation, and the result the household
sees. A changed name alone cannot select a different calculation.

The [private inventory](audit/market/website.md) adds inspection-only
`listings` to the same projection. Group identical explicit postcode sets
within each network. A listing carries identity, dates, circuit presence, and a
source digest. It cannot carry a price, review, permission, or switching
recommendation. A reviewed row replaces the listing only on its exact scope.

[Shared prices](src/ingest/share.ts) store identical decisions once.
A row has its original postcode. The optional `shared` groups bind its
key to an explicit array of additional postcodes on that network.
[Validation](src/national/regions.ts) checks each intersection with
listings, regulated clocks, and notices. The worker derives each exact
local key before comparison. Private history checks every scope even
when a different postcode becomes the stored row. The edition report
records shared membership alongside row order.

The ordered projection commitment covers both and any site-specific notes about
other tariffs. Reject repeated identities, unrouted sites, overlap, or a
changed commitment. The worker returns only active local listings and copies
only the local reviewed rows before calculation.
The [operator](src/ingest/update.ts) applies the same independent review,
distribution evidence, and signed decision to the entire edition.
The [edition checks](src/ingest/edition.ts) reconstruct listing keys
only at postcodes with removal notices. The exact removed revision
cannot reappear there as an unpriced option. Other supplies and new
revisions retain their own scope.

For the [priced private comparison](audit/market/prices.md#new-price-evidence),
each additional review specifies one distributor and an explicit postcode list.
Match it to the exact revision and local clock before projection. Keep prior
reviews intact. A multi-network detail needs a separate decision per
distributor. The [independent price check](audit/market/verify.mjs) reads only
the private replay and separate expectations. It has no dependency on the
national engine.

### National edition transitions

The [national operator](src/ingest/update.ts) calls
[`stageEdition`](src/ingest/edition.ts). Before writing, it checks encoded
sizes and rejects duplicate keys across all rows and notices in the edition. It
then reopens the snapshot and every network file and verifies the stored bytes
and keys independently. The browser repeats
[network validation](src/national/regions.ts) for its selected file. The code
uses hashes for three purposes.

**Revision key (`key`)** — Binds source bytes to a specific offer revision,
postcode, and distributor. A selection cannot silently move to a similarly
named replacement.

**Reviewed terms (`termsSha256`)** — Covers the ordered network data, including
site assumptions and notices. Rebuilding a file with an edited rate cannot
satisfy the original review.

**File and snapshot digests** — Identify the exact bytes stored at
`/v1/objects/<digest>`. A reader can finish loading one edition while a newer
edition becomes available.

Building valid files gives no authority to publish them. The
[publisher](src/ingest/release.ts) checks the reviewed snapshot, signed owner
decision, and rights evidence. Only the signed permission window limits the
time of the transition. It installs the files before switching the local
pointer atomically, so readers cannot see a half-written edition.

The browser trusts the static origin for the pointer. Signing authority stays
private. The [session](src/static.ts) rejects older sequences, so a rollback to
the previous snapshot advances the sequence. It requires fresh approval and
cannot undo a confirmed withdrawal.

[Catalogue age](DECISIONS.md#catalogue-maintenance) describes the evidence.
Optional `reviewAfter` and `expiresAt` values on national snapshots and rows
preserve earlier commitments for reproducibility. Neither expires the
comparison or prevents activation. Rebuilding cannot change source observation
times.

A household edit still applies the listed start and end to availability.
For active recurring offers the [website request](site/comparison.ts)
sets `estimateAtListedRates`. The [worker](src/national/compare.ts)
projects the current schedule for 365 days and reports which dates
it passed. Keep the original evidence on the row. Cache separately
from date-bounded historical requests. The optional request field
leaves the regional format and previous requests unchanged.
Regulatory examples keep their own periods. Offline edits cannot
discover new withdrawals. See the
[national operator procedure](review/editions.md#national-edition-pass).

## Other entry points

### Remaining worker dependencies

The [bundle checks](test/helpers/bundle.ts) inspect imports before tree shaking. The
national worker shares [local calendar conversion](src/calendar.ts),
[exact money arithmetic](src/billing/money.ts), and the
[Solar Sharer rule](src/home/solar-sharer.ts). The private collector, pilot
catalogue, release builder, and prototype stay outside the worker.

**Adelaide pilot** — [buildCatalogue](src/ingest/catalogue.ts) →
[compareHome](src/home/compare.ts) → [household guide](src/home/README.md). The
direct pilot embeds [frozen revision tables](src/home/pilot-daily.ts).

**Historical `regional-5`** — [publish.ts](src/ingest/publish.ts) →
[historical session](src/home/snapshot.ts) →
[regional loader](src/home/regions.ts). Reads
[reviewed facts](src/home/regional.md#adelaide-evidence) from files. It shares
transport with `regional-8` but uses a separate release store and approvals.

**UI** — [App](site/App.svelte) connects to the
[worker](src/national/worker.ts) through the [session](site/session.ts). The
[site](site/Plans.svelte) and [Storybook](showcase/Comparison.svelte) share
[ComparisonView](site/ComparisonView.svelte) and the
[four journeys](test/plan-comparison.md#four-household-acceptance-cases).

For historical credit corrections, follow the
[private review history](src/ingest/history.ts) through
[managed builds](src/ingest/managed.ts) to
[credit resolution](src/ingest/credits.ts). Resolve an approved fact before
deriving prices or explanations so both use the same value. A correction can
change a catalogue while the underlying capture stays the same. Its
[scope](DECISIONS.md#evidence-and-corrections) cannot authorise another
revision.

### Trace simulation and private files

The national comparison starts without uploaded readings. To check a
specific schedule across consecutive days, use the
[scenario API](src/engine.ts).
These synthetic examples run offline after [setup](README.md#setup-and-checks).
Run `mise exec -- node examples/<file>.ts` from the root.

- **What would these meter readings cost?** — [billing](src/billing/README.md)
  · Apply the schedule to known flows. Round the bill once.

- **How much free charging could help?** —
  [opportunities](src/opportunities/README.md) · Take household use out of the
  allowance first.

- **Can the battery follow the routine?** — [dispatch](src/dispatch/README.md)
  · Carry charge across midnight.

- **When does a tier run out?** — [blocks](src/billing/blocks.md) and
  [block-dispatch](src/dispatch/blocks.md) · Separate the cost of recorded
  flows from the effect of changing them.

- **Is a smaller bill worth leaving less energy for tomorrow?** —
  [comparison](src/comparison/README.md#evidence-and-one-scenario) and
  [scenarios](src/comparison/README.md#matched-scenarios) · Compare the same
  weather and value remaining charge consistently.

- **Can I repeat a result?** — [report](src/report/README.md) · Replay with
  independent inputs. Imported files cannot approve terms.

[compareScenario](src/comparison/compare.ts) connects
[dispatch](src/dispatch/run.ts)
to [billing](src/billing/bill.ts) for the same trace, policy, and trusted
terms. [Report replay](src/report/files.ts) requires the caller to supply
the candidates independently.

### Regional evidence

Keep the [study populations](audit/README.md#choose-the-right-comparison)
separate. Otherwise adding new examples could hide a regression on the original
sample. In the [Adelaide fixtures](test/fixtures/archived.ts), `datedInputs`
preserves discovery matches. The [historical join](audit/sapn/historical.ts)
depends on the original recurring selection. Extend `studyDatedInputs`
separately and keep `studySubscriptionInputs` outside worked example counts.

For national changes, [Node](test/integration/home/australia.test.ts) and
[Chromium](test/worker/australia.mjs) exercise the same household decisions. Comparing
the replies catches differences between runtimes. The
[independent annual ledger](test/helpers/year-ledger.ts) checks the arithmetic
both runtimes share. See [required checks](TESTING.md#running-the-checks) and
[architectural decisions](DECISIONS.md).

### Scheduled regional terms and household rates

The [builder](src/national/build.ts) uses a single regional-8 / household-4
format. Both headers must match. Compile fresh development examples when these
identifiers change. [Validation](src/national/regions.ts) still checks
canonical bytes, source identity, review digest, and scope. A new projection
needs its own commitment.

Household-4 uses charge in time order and checks three hourly imports
separately on the reviewed schedules. Household-3 spread the same charge
over several hours and could change a purchase price or lose a reward.
Recompile the original source, reconcile all four homes, and check both
headers. Never relabel an old store. A worker may flag a reversal under
[evening demand variation](src/national/calculation.md#close-battery-choices)
without changing the annual prices, selected keys, or inputs.

The previous household-2 reader could rank a members-only plan. A
catalogue built before the eligibility audit lacks the sign-up terms
needed to prevent that. Reject the old pair, including an otherwise
valid manifest. Recompile each source and retain reviewed prices on
matching bytes. A header change alone cannot supply missing restrictions.
The scoped identity remains stable for [bill lookup](src/national/results.md).
See [January access evidence](audit/market/eligibility.md).

For each change, check whether a previous reader or catalogue could
silently give a different household answer. Change the relevant format
or rules identifier when versions would be incompatible. Keep one
current development format. Rebuild examples, test rejection and
recovery with the last compatible pair, and replay frozen studies with
their independent expectations intact.

Recurring terms can supply an explicit schedule or
[selected observations](src/national/purchases.ts). Both feed the same dated
calculation. A price at noon never implies a price at 10 am. The
[private replay](audit/national/editions.mjs) checks that substituting only the
former header reproduces the frozen study identifiers. Dated, strategy, and
shift evidence stay in separate groups.

[Worker validation](src/national/request.ts) accepts either the old daily
evening field or separate arrays of local Buy and direct Sell periods. Supply,
permissions, and exact plan identity remain separate. A
[scheduled estimate](src/national/calculation.md#dated-tariff-schedules)
participates in exact annual and seasonal differences. The original export
curve assumes common volumes and fixed tiers, so pairs with scheduled terms
withhold just that curve.

### Private refresh boundary

The [comparison replay](audit/market/processing.md#repeat-a-private-comparison)
joins current exact source observations to [explicit supply scopes](src/ingest/refresh-scopes.ts).
It rebuilds automatic interpretations, carries the independent reviewed
decisions only within scope, and compares the resulting household ledger
on each network. An unchanged rate does not establish unchanged access.
A new, missing, or changed detail is observable independently of the
calculation type and the household result. Keep this state and the gap
register out of the static application. A completed private assessment
confers no authority to change a publication pointer.
