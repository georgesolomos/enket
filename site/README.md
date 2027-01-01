# Website development

Start with the [fictional comparison](../README.md#first-comparison).
To trace why Reward replaces Export when a home stops exporting, follow
the edit from the settings panel to the worker and back. The same build
also serves a [private catalogue](../audit/market/preview.md) for local
review. A plain `preview` serves the build alone and opens recovery if
there are no catalogue files.

## From the form to the worker

[main.js](main.js) loads the Eucalyptus styles and mounts
[App.svelte](App.svelte). App owns the entry form, supply answer,
editable draft, navigation, and last complete result. It keeps settings
for each supply in memory. [home-link.ts](home-link.ts) reads and writes
only the [three bookmark fields](../DECISIONS.md#bookmark-a-home).
A valid bookmark shows “Checking for plans…” while the comparison loads.
Choose **Change home** to edit the saved sizes. A link still needs a
supply answer when the postcode alone cannot identify the network.

[session.ts](session.ts) connects App to the
[national worker](../src/national/worker.ts). Submit, confirm a supply,
or retry to refresh the catalogue. The worker resolves the postcode.
App shows the next question, a coverage gap, a recovery panel, or the
comparison. A failed download can still leave a usable local result
for the same supply.

Changing the export limit triggers [comparison.ts](comparison.ts).
It requests the new household result, alternative routine, and any
required pairs from the loaded files. Only the latest complete edit
can replace the figures. Expanding a plan needs no calculation. See
[visit and cancellation rules](../ARCHITECTURE.md#website-visits).

Read [How Enket works](ui/HowItWorks.svelte) offline from the first
visit or results. [Return to the comparison](../design/comparison.md#how-enket-works)
without reloading. The correction email link contains only the
[confirmed contact](../review/editions.md#when-collection-fails).

## From a result to a plan

[Plans.svelte](Plans.svelte) supplies the website’s prices, plan details,
and advice to [ComparisonView](ComparisonView.svelte). Keep the layout
and controls shared with Storybook here and in [ui/](ui/). Keep fictional
descriptions and scenarios in [showcase/](../showcase/).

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
