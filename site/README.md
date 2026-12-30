# Enket interface

[Open the comparison in Storybook](../design/eucalyptus.md#component-showcase) · [UI plan](../design/eucalyptus.md#comparison-layout) · [Household journeys](../test/plan-comparison.md#four-household-acceptance-cases)

The reusable [Svelte components](ui/) are the active interface. [Comparison.svelte](../showcase/Comparison.svelte) combines them for review with fictional plans. The [website](main.js) mounts the same entry form. The [shared configuration](../vite.config.ts) bundles local artwork, Nunito Sans, and the national module worker. See [local commands](../README.md#working-on-the-interface).

[Start with a blank home](http://127.0.0.1:6006/?path=/story/examples-landing-page--first-visit). Use **5000** and either answer for each ownership question. [Change home](../design/eucalyptus.md#first-visit) lets you revise the same comparison. Try **2113** or **6725** for [network and town confirmation](../design/eucalyptus.md#network-and-town-confirmation). Compare **0872** and **2648** for [coverage gaps](../design/eucalyptus.md#coverage-panel).

[Compare without a current plan](http://127.0.0.1:6006/?path=/story/plan-comparison--without-current-plan) or [start with Base](http://127.0.0.1:6006/?path=/story/plan-comparison--quick-filters). Change a heading to reorder matching rows. Open a pick to inspect the exact plan and check the timer before changing a routine.

## What stays local

- [Model types](model.ts) follow the national worker response. [Formatting](format.ts) preserves the difference between a missing price, zero and a sub-cent amount.
- [Editable examples](../showcase/savings.ts) compare the same household against an in-memory catalogue. [The worker](../src/national/worker.ts) remains the production calculation boundary. Keep examples, prototype data and Storybook out of the future build.
- [Recovery](../design/eucalyptus.md#update-recovery) uses one [in-memory session](../showcase/visits.ts) per landing story. The [notice](ui/CatalogueNotice.svelte) and the editable comparison use the same verified edition at a fixed example time. Only a matching result allows offline comparison.
- The page keeps the home, rates, and shortlist in memory for this visit. [Current plan lookup](../design/eucalyptus.md#current-plan) keeps the exact reference independent of table filters.

## Local private preview

After [setup](../README.md#setup-and-checks), run `mise exec -- npm run preview:site`. Open [the local site](http://127.0.0.1:4174/) and stop with Ctrl+C. The [loopback harness](../test/site/server.ts) rebuilds the site and serves a [fictional national catalogue](../test/fixtures/australia.ts) separately. Normal `preview` serves only the site, so without catalogue files a comparison reaches recovery. No real data or approval is involved.

The site uses the device clock. Examples generated on 28 December 2026 age and expire. The [browser tests](../test/site/fixture.ts) fix 29 December 2026 at 04:00 UTC for reproducible prices. Try **2113** for two different networks, **6725** for town confirmation, **0872** for unsupported supply, and **2648** for two coverage gaps and an offer with a missing unit. **0800** works beyond the landing story’s list.
