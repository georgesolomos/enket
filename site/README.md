# Website development

[Start Enket](../README.md#start-enket) and try the
[first comparison](../README.md#first-comparison). Edit the page or
worker, wait for the next build, and reload the same address.
The [frontend prototype](../design/prototype.md#try-the-historical-prototype)
is a separate reference.

## From the form to the worker

[main.js](main.js) loads the Eucalyptus styles and mounts
[App.svelte](App.svelte). App owns the entry form, supply answer,
editable draft, navigation, and last complete result. It keeps settings
for each supply in memory. [Device storage](remember.ts) separately
validates one [automatically saved home](../DECISIONS.md#frontend-and-identity).
A failed write stops saving. A different supply starts fresh.
[home-link.ts](home-link.ts) encodes the home in storage and reads
[old bookmarks](../DECISIONS.md#bookmark-a-home). App clears the fragment.
Submitting the form or opening a valid bookmark shows a
[progress indicator](ui/ProgressSpinner.svelte) and “Checking for plans…”.
Choose **Change home** to edit the saved sizes. A link still needs a
supply answer when the postcode alone cannot identify the network.

[session.ts](session.ts) connects App to the
[national worker](../src/national/worker.ts). Submit, confirm a supply,
or retry to refresh the catalogue. The worker resolves the postcode.
App shows the next question, a coverage gap, a recovery panel, or the
comparison. A failed download can still leave a usable local result
for the same supply.

Changing the export limit triggers [comparison.ts](comparison.ts).
It requests the new household result and any required pairs from
the loaded files. Only the latest complete edit can replace the figures.
When you adjust how much stored solar to sell, the percentage changes
immediately. The page waits 150 ms after the last movement before
requesting new estimates. Choosing a preset skips that wait.
Opening plan details can request a second battery routine offline.
Both tabs use the same results, filters, and [local search](ui/lookup.ts).

The [session](session.ts) accepts only the pending message ID. Keep one
decision instant, supply, and set of version keys across the annual,
seasonal, routine, and shortlist requests. A newer edit supersedes the
whole sequence. Reverting to the last successful settings clears a failed
edit offline. **Try again** refreshes and applies the draft. Opening a new
bookmark cancels pending work and leaves the saved home untouched. See
[website visits](../ARCHITECTURE.md#website-visits).

[How Enket works](how-enket-works.html) has its own static entry.
[main.js](main.js) mounts only the guide there. The same content opens
offline from the loaded entry or results. [Return to the comparison](../design/comparison.md#how-enket-works)
without reloading. The correction email link contains only the
[confirmed contact](../review/editions.md#when-collection-fails).

## From a result to a plan

[Plans.svelte](Plans.svelte) supplies the website’s prices, plan details,
and advice to [ComparisonView](ComparisonView.svelte). Keep the layout
and controls shared with Storybook here and in [ui/](ui/). Keep fictional
descriptions and scenarios in [showcase/](../showcase/).

- For a missing plan, check [circuit matching](comparison.ts) and
  [Controlled load](ui/ControlledLoad.svelte). The default is **No**.
  Where the worker models a separate circuit, the table and chart omit
  mismatches. Current-plan lookup retains every version. The [plan table](ui/PlanTable.svelte)
  starts with ten results in the selected order. Open **Restricted**
  for the remaining sign-up conditions. In details, [group the checks](ui/conditions.ts)
  separately from the assumptions behind each estimate.
- For similar names, check [short titles](ui/names.ts) against the exact
  ID and dates in [current-plan lookup](ui/CurrentPlan.svelte).
  [PlanLink](ui/PlanLink.svelte) lets the household open Energy Made Easy
  with its postcode and the public plan ID. Battery Rewards uses a fixed
  AGL link without household data. Never prefetch either link.
- For an unexpected headline, follow [offers.ts](offers.ts) and
  [routines.ts](routines.ts) from the exact version to its
  [main benefit and condition](../design/comparison.md#main-offer-and-key-condition).
- For an unexpected amount, check [model.ts](model.ts) against the worker
  reply before changing [format.ts](format.ts). A missing amount, zero,
  and a fraction of a cent need different labels.
- For a supply with only limited examples, start at
  [LimitedPlans](LimitedPlans.svelte). [LimitedOffer](LimitedOffer.svelte)
  can show a useful time window without promising a yearly saving.

Check the [design](../design/README.md) in Storybook, then repeat the
[household journeys](../test/browser.md) on the built site. Only the
latter exercises the production worker through App.

## Catalogue wording

[Static HTML](catalogue.ts) sets the label. The normal build, Storybook,
and unknown markers use fictional wording. The loopback server sets
`data-catalogue="private"` for **Real plans for local use**. Only
`data-catalogue="beta"` selects **Enket beta · Electricity offers**.
[Details](ui/CatalogueNotice.svelte) show the index size and limits on pricing and switching.
The [built test](../test/site/catalogue-copy.spec.ts) uses fictional files.
A label cannot select files or authorise publication.

Keep catalogue identity, inventory coverage, price support, and access
separate. [P13e.7](../ROADMAP.md#p13e7-comparison-clarity-and-usability)
uses [index](../src/static.ts) network and postcode counts. Local
[coverage](../src/national/compare.ts) counts active listings, reviewed
versions, and annual estimates before filters. A priced plan can be closed.
Distinguish unsupported areas from failed downloads. Check the exact
[release wording](../review/release-readiness.md#household-acceptance).
