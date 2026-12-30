# Enket checkpoint · Eucalyptus design

**[System settings](design/eucalyptus.md#minimum-battery-charge) works in isolated stories. Next, [connect the two comparisons](#next-steps).** [P12b](ROADMAP.md#p12b-production-frontend) passed locally with synthetic offers. [Eucalyptus](ROADMAP.md#eucalyptus-before-private-preview) is in component review. The whole-page Svelte migration and [P12c](ROADMAP.md#p12c-private-preview-and-usability) remain open.

## Start here

The owner liked the simpler Household usage panel. [Test whether a choice holds up](DECISIONS.md#modelling-scope) before adding detail. Keep one editable overnight total. The proposed 5 kWh from 8 pm to 6 am needs a separate comparison against today's 4 kWh from midnight to 4 am. Review one component at a time and revisit the layout when the pieces come together. Preserve the [four household journeys](test/plan-comparison.md#four-household-acceptance-cases).

| Surface | How to inspect it | What works today |
| --- | --- | --- |
| [Storybook](design/eucalyptus.md#component-showcase) | After [setup](README.md#setup-and-checks), run `mise exec -- npm run storybook` and open [Household usage](http://127.0.0.1:6006/?path=/story/components-household-usage--solar-and-battery). Rebuild after edits. | Svelte components, isolated states and [comparison examples](showcase/Comparison.stories.ts). The two fictional catalogues recalculate locally at a fixed instant. |
| [National preview](site/README.md) | Run `mise exec -- npm run preview` and open [the site](http://127.0.0.1:4173). | The existing [client](site/app.ts) uses the [national worker](ARCHITECTURE.md#national-household-contract). It has the four first visits, offline edits and local files. The interface still uses the earlier form. |
| [Historical prototype](design/README.md#historical-prototype) | Open [design/household.html](design/household.html) directly and choose **Try the Adelaide example**. | Keep it runnable for interaction comparisons. Exclude its scripts, prices and archived examples from production. |

## What to preserve

- **First visit.** Start with postcode and the two ownership answers alone. Where installed, the examples use 10 kW solar and 32 kWh usable storage. Keep edits local and apply the same household needs and flexibility across plans. Preserve stars, open rows and the exact current plan independently.
- **[Household usage](design/eucalyptus.md#household-usage)** · `62c9626` added calculator and national form support. `d5b69c6` added the [panel](site/ui/HouseholdUsage.svelte) and connected estimates. The three daily periods use four editable totals in kWh. Only midday varies by season. The [mapping](site/ui/usage.ts) converts winter midday kWh to average kW. Seasonal solar percentages preserve monthly variation. The panel shows generation before inverter limits. Its reset leaves the battery routine alone.
- **[Battery preferences](design/eucalyptus.md#battery-preferences)** · `6a381df` separated free-only charging from sales. `8ac71b7` added three presets and Custom. Manual charging or sale edits select Custom. Presets preserve the single answer about remote control, including VPPs. A refusal blocks recommendations requiring either. Willing grants no permission. Keep the two plan facts separate. During migration preserve explicit refusals in older files, including differing control answers and paid-only charging.
- **[Comparison](showcase/Comparison.svelte).** The [editable examples](showcase/savings.ts) recalculate the picks, charging guidance, reference differences and [plan details](showcase/plan-guide.ts). Keep both routine estimates on the same edited home. Use exact worker differences. Keep GST-inclusive prices implicit, mark pre-tax exceptions and ask the retailer only about a specific material uncertainty. The shortlist narrows the rows and savings summary. Overall picks still cover both plans.
- **Integration still ahead.** [Entry](design/eucalyptus.md#household-entry-controls), filters, search and sorting have isolated stories. The national site still owns the full journey. The [Svelte bill editor](design/eucalyptus.md#household-rates) accepts cents/kWh and dollars/day. The national form and worker use AUD. Manual prices cannot establish stored-sale terms. Keep [one catalogue format](ARCHITECTURE.md#scheduled-regional-terms-and-bill-files) and offline recalculation. The [plan guide](showcase/plan-guide.ts) is written for specific fictional revisions. Review real plan guidance against exact evidence before using it.
- **Later controls.** System limits, payment choices and per-plan reward frequency already have national inputs. The [Storybook rate display](site/ui/PlanRates.svelte) describes discounts and rewards. Their editors are still open. The prototype’s separate ZEROHERO premium switch has no direct equivalent. Review plan-specific benefits alongside the plan.

## Reproduce the latest decisions

1. In [Winter](http://127.0.0.1:6006/?path=/story/plan-comparison--winter), choose **Set and forget** and add Steady as current. Change winter midday usage from 18.8 to 14.8 kWh. The free refill grows from 5.2 to 9.2 kWh. Timed moves from $18.08 more to $63.33 less per year. At 24.2 kWh the shared allowance is exceeded and the unknown excess price prevents a yearly pick.
2. In [Against current](http://127.0.0.1:6006/?path=/story/plan-comparison--against-current), select **Maximise earnings**. Raise overnight demand from 4 to 12 kWh. Evening Boost changes from $209.64 cheaper to $41.86 dearer per year than Sun Saver, conditional on the stored sale qualifying.
3. [Disputed timer](http://127.0.0.1:6006/?path=/story/plan-comparison--disputed-timer) is a fixed illustration. Its 13.3 kWh of physical room establishes no price or free entitlement. The [national site test](test/site/routes.spec.ts) separately covers changing and clearing an import limit offline.

## Verification and limits

**System settings on `9497715`.** The isolated [panel](site/ui/SystemSettings.svelte) and [mapping](site/ui/system.ts) keep the minimum percentage on resize and round up to whole Wh. Reviewed desktop and phone renders against the prototype. Check and coverage passed 1,959 tests (99.57% lines, 96.66% branches under `src/`). Readability, the four-asset build, seven bundle and boundary checks and 350 showcase checks passed. The [component tests](test/showcase/system.spec.ts) exercise native inputs, resizing and visibility in Chromium.

**Resize review at `2cb3888` · documentation only.** The existing national form and local files use explicit kWh. All 20 request and dispatch tests passed. Four save and restore examples preserved 6.4, 2.7, 0 and 10 kWh respectively. These checks cover existing behaviour. Percentage resizing still needs component tests.

**Design review at `f263558` · documentation only.** All 29 focused day, dispatch, request, sales and usage tests passed on Node 26.15.1. Replayed [ten overnight comparisons](design/eucalyptus.md#minimum-battery-charge) through the [showcase calculator](showcase/savings.ts) at the current hours. No component, new discharge advice or overnight timing change shipped. The broader checks below belong to earlier code milestones.

| Revision | Local evidence on Node 26.15.1 |
| --- | --- |
| `d5b69c6` · Storybook | Check and coverage passed 1,955 Node tests with 99.57% lines and 96.60% branches under `src/`. Readability, four-asset build, seven bundle and boundary checks and 338 showcase checks passed. Reviewed desktop and phone renders against the prototype. [Usage tests](test/showcase/usage.spec.ts) cover offline changes, reversals, held prices, keyboard, touch, axe, 320 px and enlarged and fallback text. |
| `62c9626` · latest calculator and national site | Check and coverage passed 1,952 Node tests. All 353 targeted tests passed in each of eight host time zones with seed 47. Worker parity included 81 annual cases and 97 Australian journeys. All 62 site checks passed, including [offline usage restoration](test/site/choices.spec.ts). |

No physical device, human screen reader, participant testing, hosted CI, private archive replay, push or deployment for these milestones. The [reviewed private sample](audit/national/editions.md#regional-measures) has no supported annual estimates. Preserve [distribution holds](audit/regional/publication.md#source-and-rights-review), [review dates](audit/national/editions.md#sources-and-dates), [proposed coverage targets](audit/national/editions.md#proposed-minimum-for-owner-agreement) and [remediation triggers](audit/findings.md#remediation-review-follow-ups). The recorded checks are due before 5 January 2027 UTC or earlier on change. Renew or remove the reviewed examples before 1 February 2027 UTC. Keep ignored archives private. No private inputs are needed for design review.

## Next steps

**System settings in Eucalyptus.** How much charge will my battery keep even overnight, and could my equipment or connection change my timer or plan? The [isolated stories](showcase/SystemSettings.stories.ts) cover the four homes. Keep the percentage and manual limits independent of the battery routine. Keep the [noon–3 pm example](src/national/dispatch.test.ts) separate from the [disputed timer](test/site/routes.spec.ts).

Connect both editable [comparisons](showcase/savings.ts) to the same settings across plans and routines. Handle infeasible imports and unavailable picks in [summaries](showcase/routines.ts). Preserve supported amounts, exact references and shortlists. Verify offline edits, a changed choice, zeroes and recovery, keyboard, touch, accessibility and narrow screens. Run [required checks](TESTING.md#running-the-checks) and commit each milestone locally.

Keep network-specific and variable limits, overnight timing changes, suggested discharge cutoffs, discounts, rewards, flexible appliances, the interactive cursor, whole-page migration, P12c and publication separate.

> Read AGENTS.md and PROGRESS.md. Connect the Eucalyptus System settings panel to the editable Storybook comparisons. Preserve the chosen percentage on resize and keep grid limits simple. Verify and commit each milestone locally. Stop after the component and comparison checks. No national migration, overnight changes, push or deployment.
