# Enket checkpoint · Eucalyptus design

**[P12b](ROADMAP.md#p12b-production-frontend) passed locally. [Eucalyptus](ROADMAP.md#eucalyptus-before-private-preview) is the current focus.** Can I spot a useful timer and understand the conditions before I act?

## Design direction

The [prototype is the UX baseline](DECISIONS.md#frontend-and-identity). Keep its layout and interactions familiar as Eucalyptus is applied. Use Storybook for components and their states. Review whole-page changes in the site alongside the prototype. The owner wants [consistent, useful expanded plan details](design/README.md#expanded-plan-details). Content and order are deferred.

The owner is open to rewriting files under `site/` as needed. Continue the component library first. The [national client](site/app.ts) still powers `npm run preview`. The Svelte components reuse the worker types and formatters in [html.ts](site/html.ts) and reason text in [words.ts](site/words.ts). When migrating, separate those helpers from the HTML renderer and retain the [worker contract](ARCHITECTURE.md#national-household-contract). No production rewrite has started.

## Costs and plan status

Can a household recognise a winter cost, a summer credit and an unavailable annual estimate on the same plan? Run `mise exec -- npm run storybook` and try [partial year](http://127.0.0.1:6006/?path=/story/components-plan-costs--partial-year), [small credit](http://127.0.0.1:6006/?path=/story/components-cost-display--small-credit) and [current outside filters](http://127.0.0.1:6006/?path=/story/components-plan-status--current-outside-filters). The [component guide](design/eucalyptus.md#costs-and-plan-status) covers 18 new states.

[PlanRow](site/ui/PlanRow.svelte) uses the new displays and read-only labels. Credits have text as well as colour. For values smaller than one cent, the Svelte components use “Under 1¢” with cost or credit to avoid the ambiguous “−< $0.01”. The national formatter is unchanged. A held estimate keeps its reasons. Saved states remain independent and a filtered reference stays identifiable. The original prototype, production site and expanded panel are unchanged.

**Verified on the changes from `b44a8d8`** · Node 26.15.1, `check`, readability, coverage (1,881 passed, 99.55% lines and 96.83% branches in `src/`), production build, bundle checks, 114 showcase and 52 national site checks passed locally. [Cost tests](test/showcase/costs.test.ts) protect sub-cent direction, zero and withheld amounts. The 36 new [browser cases](test/showcase/costs.spec.ts) exercise the rendered labels, reasons, combinations, axe, 320 px and doubled and fallback type. [Comparison checks](test/showcase/comparison.spec.ts) cover worker estimates and local stars in the same rows. Inspected desktop and phone examples and a starred row. No physical phone, participant testing, private replays, hosted CI or deployment.

## Search and sorting

Can a household find a familiar plan and put the cheapest winter options first? Run `mise exec -- npm run storybook` and try [plan search](http://127.0.0.1:6006/?path=/story/components-plan-search--no-matches) and [plan sort](http://127.0.0.1:6006/?path=/story/components-plan-sort--winter-cost). The [component guide](design/eucalyptus.md#search-and-sorting) covers ten new states. Start with empty search and Retailer A–Z. Escape and Clear search return focus to the field. Editing hides feedback that belongs to another query.

The isolated controls take synthetic values. The worker owns matching and ordering. Current-plan lookup, saved versions, production and the original prototype are unchanged.

**Verified on the changes from `014a7ec`** · Node 26.15.1, `check`, readability, coverage (1,879 passed, 99.55% lines and 96.83% branches in `src/`), production build, bundle checks, 78 showcase and 52 national site checks passed locally. The 14 new [browser checks](test/showcase/search.spec.ts) exercise native focus, field values, feedback and layout. Reproduced a clipped Plan name A–Z option at 320 px with doubled text and verified the fix with both fonts. Reviewed desktop and phone renders against the prototype and tried both controls in Storybook. No physical device, participant testing, private replays, hosted CI or deployment.

## Comparison controls

Can a household narrow the list without losing saved plans? Open [segmented selectors](http://127.0.0.1:6006/?path=/story/components-segmented-selectors--defaults) or [combined filters](http://127.0.0.1:6006/?path=/story/components-plan-filters--combined) after running `mise exec -- npm run storybook`. The [component guide](design/eucalyptus.md#comparison-controls) covers 17 new isolated stories. Keep the prototype order and use Any, Unsure and optional filters off for [the national first visit](design/README.md#why-these-plans-appear-by-default). The original prototype started on Time of use.

- Segmented radio groups accept one choice each. The pills combine. No required VPP keeps optional membership visible. Clear leaves the stars in place. A phone can show the pills in two columns with 44 px targets.
- The existing comparison examples now use the shared star and shortlist filter. Each star belongs to one version. The count and the filter's pressed state are independent. Removing a filtered row returns focus to the shortlist. The other filters are isolated controls. The [national site](site/README.md), worker and original prototype are unchanged.

**Verified on the changes from `afa7c96`** · Node 26.15.1, `check`, readability, coverage (1,879 passed, 99.55% lines and 96.82% branches in `src/`), four-asset production build, bundle checks, 64 showcase and 52 national site checks passed locally. The [filter tests](test/showcase/filters.spec.ts) cover radio values, four equipment combinations, keyboard, touch, feedback, focus, axe and doubled and fallback type. The [comparison tests](test/showcase/comparison.spec.ts) cover shortlist changes across rows, including removing the last star. These are rendered browser interactions. The worker still owns matching and eligibility. Compared phone and desktop controls with the prototype and inspected the existing examples. No physical phone, participant testing, private replays, hosted CI or deployment.

## Household entry components

Can a household start with just a postcode and two ownership answers? After setup run `mise exec -- npm run storybook` and open the [equipment question](http://127.0.0.1:6006/?path=/story/components-equipment-question--battery). The [component guide](design/eucalyptus.md#household-entry-controls) covers five controls and 18 isolated stories. Components come first in the sidebar. The previous comparisons are under Examples with their original links.

Yes reveals an optional capacity. No excludes it from native validation and form data while retaining the draft for a change of mind. The [national limits](src/national/request.ts) allow 0.01–100 with two decimal places. The historical prototype allowed three. The postcode stays a string. Neither the site nor the original page has changed.

**Verified on the component changes from `207c7a8`** · On Node 26.15.1, `check`, readability, coverage (1,879 tests, 99.55% lines and 96.83% branches in `src/`), production build, bundle checks, 40 showcase checks and 52 national site checks passed locally. The 24 new [entry checks](test/showcase/entry.spec.ts) cover the isolated controls across desktop and phone. Native validity, focus, form values and error recovery are browser behaviours, so the component tests exercise the rendered inputs. The four combinations use independent control stories. The existing national site still tests complete visits. Checked offline edits, axe, 320 px, doubled and fallback type. Compared the existing three examples at 1366, 390 and 320 px with prior captures. All nine matched. No physical phone, participant testing, private replays, hosted CI or deployment.

## Existing Svelte examples

**[Open Solar and battery](http://127.0.0.1:6006/?path=/story/plan-comparison--solar-and-battery)** · Storybook builds once. Restart after edits. The owner is trying [annual, summer and winter picks with charging instructions underneath](design/eucalyptus.md#review-the-three-picks). The [shared Buy and Sell clock](design/eucalyptus.md#price-bands) restores the prototype’s price colours. Review one design decision at a time.

- For the synthetic 10 kW solar and 32 kWh battery home, Balanced favours Sun Saver annually and in winter. Evening Boost leads in summer if stored solar sales are permitted. Maximise earnings changes the annual pick. Set and forget skips the sale. The price clock stays fixed. The [full fictional schedules](showcase/rates.ts) belong to the solar example alone.
- In [Winter and Disputed Timer](design/eucalyptus.md#review-the-winter-choice) there is no solar to sell. The battery-only example ties in summer and switches winter leader when the early refill stops. Disputed prices still prevent a pick. Use only supported hours. Keep the retailer check beside the action.
- The [story page](showcase/Comparison.svelte) switches among [prepared national results](showcase/prepare.ts). The shortlist filters the rows and leaves the overall picks visible. The [national site](site/README.md) uses the live worker and remains unchanged.

**Verified at `e6919b9`** · Node 26.15.1, `check`, readability, coverage (1,879 tests, 99.55% lines and 96.82% branches under `src/`), production build, bundle checks, 52 site checks and 16 [showcase browser checks](test/showcase/comparison.spec.ts) passed locally. Inspected the running Storybook and all three full-width examples at 1366, 390 and 320 px. Checked offline interaction, doubled and fallback type, price bands, seasonal changes, keyboard and axe. [Price rules](test/showcase/prices.test.ts) have independent tests. The new solar fixture and display schedule are covered together at the rendered price and pick boundary. No private replays, hosted CI, physical device, participant observation, deployment or push.

## Original design reference

**Keep [design/household.html](design/household.html) runnable.** Open it directly and choose **Try the Adelaide example**. The owner found substantial differences between the prototype and the national preview. Use the [original layout and interactions](design/README.md#historical-prototype) during Svelte reviews. Keep its historical calculations, examples and scripts out of the national build. The [owner decision](DECISIONS.md#shared-engine-and-production-frontend) supersedes P12b’s repository removal requirement.

Restoration from `6e3e425` matched the page, two scripts, illustration and existing solar CSV at `e4d50ff` byte for byte. Replayed the historical browser script from Git with temporary paths, inspected desktop and phone views with HTTP blocked and verified the four-asset national build. Node 26.15.1 check and coverage passed 1,877 tests and both national site projects passed all 52 checks. No change to the preview server, worker or catalogue. No private archive replay or deployment for this restoration.

## Current implementation

- `5fe2f99` added [correlated worker replies](src/national/README.md#what-happens-if-an-update-stalls), safe error stages, the leader without a crossing, editable shares, exact reward frequency and [simple household rates](src/national/README.md#local-edits-and-household-prices). A local reference cannot become a catalogue offer.
- `e4d50ff` built the [site](site/README.md) and isolated desktop and phone checks. The four first visits use only postcode and ownership. Start on Any to retain uncertain imports and local timers. Stars, kept keys and the pin are independent. Missing credits, disputed hours and withdrawals stay visible. File imports validate version and units and recalculate against the worker’s catalogue.
- `680a6b8` retired the old page and ordered script from the production workflow. [CI](.github/workflows/check.yml) builds the site and runs the new projects. The [journey inventory](test/plan-comparison.md) explains the winter price difference and other intentional changes. Preserve frozen pilot tests, private provenance and the separate historical release store.

Run `mise exec -- npm run preview` and open [the loopback site](http://127.0.0.1:4173). The synthetic 5000 solar-only example saves $637.82 on EXPORT compared with BASE. A zero export limit changes that to $40.15 more. At 3062 on AusNet a battery-only winter example has 3.9 kWh of room with a disputed price. These examples establish neither a bill nor eligibility.

## Verification and limits

- Baseline `5ae082b` passed 1,865 tests with the esbuild approval subsequently committed separately as `079a366`. Before retirement, the local P8a.3 verify (681 details, zero requests), report diff and expanded checks, old journeys, correction and browser parity passed. Worker milestone passed eight host zones with seed 47, including recovery and annual answers.
- The final code and CI changes on `e4d50ff` passed a clean tracked-file copy, offline locked install and Node 26.15.1 check and coverage. **1,877 passed**, 99.55% lines and 96.83% branches for `src/`. Readability clean. Chromium worker parity includes 97 national journeys and 81 annual cases. The [four-asset build](site/build.ts) passed dependency and leakage checks. The actual loopback server reproduced the $637.82 saving.
- **52 Playwright checks passed** in four workers with CI mode, including the [four households](test/site/journeys.spec.ts), offline imports, redirected and interrupted refresh, keyboard focus, accessibility tree, axe, 320–1280 px layout and full tied interval. Inspected desktop and phone renders. Battery only passed alone on phone. In a disposable copy only that journey failed with 99.2 substituted for 5.2 kWh, three others passed. See [reproduction](TESTING.md#how-the-plan-comparison-check-works). No hosted CI run, physical phone, human screen reader session, participant timing, deployment or push.
- Private [historical checks](TESTING.md#private-replays) passed, including empty report and count diffs, pinned join validation, static replay, 41 details and 82 component outcomes. The historical disputed suggestion remains historical. National validation matched all twelve revisions offline. Both private builds and [18 network measures](audit/national/editions.md#regional-measures) matched. Twelve actions in nine files, no complete seasonal pairs or yearly estimates. No new live evidence or human review.
- Keep [distribution holds](audit/regional/publication.md#source-and-rights-review), [review deadlines](audit/national/editions.md#sources-and-dates), [proposed coverage targets](audit/national/editions.md#proposed-minimum-for-owner-agreement) and [remediation triggers](audit/findings.md#remediation-review-follow-ups). Recheck before 5 January 2027 UTC or earlier on change. Renew or remove strategy reviews before 1 February. Measure human review separately. Preserve ignored discovery and `.enket/` archives. They are unnecessary for synthetic preview.

## Next steps

**[Eucalyptus component library](ROADMAP.md#eucalyptus-before-private-preview)** · The next proposed group is the price legend and shared time axis. Can a household read when buying is cheap and selling pays more, without mistaking an unpriced period for a free one?

1. Check owner feedback first. Compare the [prototype](design/household.html) with the existing legend in [Comparison](showcase/Comparison.svelte), axis in [PlanTable](site/ui/PlanTable.svelte) and [Timeline](site/ui/Timeline.svelte). Reuse the [price bands](design/eucalyptus.md#price-bands) and their labels.
2. Extract reusable Svelte components and show isolated states for Buy, Buy and Sell, gaps and disputed hours in Storybook. Verify alignment from midnight to midnight, exact text alternatives, narrow and enlarged layouts, fallback fonts, existing comparison examples and production isolation per [Testing](TESTING.md#running-the-checks). No private files needed.
3. Preserve the original prototype, production site, tariff rules and worker. Keep whole-page design and [expanded plan details](design/README.md#expanded-plan-details) separate. Stop before P12c, deployment or push.

> Continue the Eucalyptus component library with a reusable price legend and shared time axis based on the prototype and existing Svelte timeline. Show individual states in Storybook, verify accessibility, alignment and production isolation, and commit locally with the handover. Stop before whole-page work, expanded plan details or P12c. No deployment or push.
