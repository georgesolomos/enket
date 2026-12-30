# Enket checkpoint · Eucalyptus design

**Household usage is complete locally. Next, [review System settings](#next-steps) with the owner before implementing.** The latest code is `d5b69c6`. [P12b](ROADMAP.md#p12b-production-frontend) passed locally with synthetic offers. [Eucalyptus](ROADMAP.md#eucalyptus-before-private-preview) is in component review. The whole-page Svelte migration and [P12c](ROADMAP.md#p12c-private-preview-and-usability) remain open.

## Start here

The owner liked the simpler Household usage panel. Review one component at a time. Learn from the prototype and rethink controls when that makes a household choice clearer. Review the pieces together before settling the page layout. Keep the [design decisions](DECISIONS.md#frontend-and-identity) and [four household journeys](test/plan-comparison.md#four-household-acceptance-cases) in view.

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

These results belong to the code milestones. The subsequent handover changed documentation only.

| Revision | Local evidence on Node 26.15.1 |
| --- | --- |
| `d5b69c6` · Storybook | Check and coverage passed 1,955 Node tests with 99.57% lines and 96.60% branches under `src/`. Readability, four-asset build, seven bundle and boundary checks and 338 showcase checks passed. Reviewed desktop and phone renders against the prototype. [Usage tests](test/showcase/usage.spec.ts) cover offline changes, reversals, held prices, keyboard, touch, axe, 320 px and enlarged and fallback text. |
| `62c9626` · latest calculator and national site | Check and coverage passed 1,952 Node tests. All 353 targeted tests passed in each of eight host time zones with seed 47. Worker parity included 81 annual cases and 97 Australian journeys. All 62 site checks passed, including [offline usage restoration](test/site/choices.spec.ts). |

No physical device, human screen reader, participant testing, hosted CI, private archive replay, push or deployment for these milestones. The [reviewed private sample](audit/national/editions.md#regional-measures) has no supported annual estimates. Preserve [distribution holds](audit/regional/publication.md#source-and-rights-review), [review dates](audit/national/editions.md#sources-and-dates), [proposed coverage targets](audit/national/editions.md#proposed-minimum-for-owner-agreement) and [remediation triggers](audit/findings.md#remediation-review-follow-ups). The recorded checks are due before 5 January 2027 UTC or earlier on change. Renew or remove the reviewed examples before 1 February 2027 UTC. Keep ignored archives private. No private inputs are needed for design review.

## Next steps

**System settings review only.** How much energy should I keep in reserve, and could my equipment or connection change the timer or the plan I choose?

1. Read [AGENTS.md](AGENTS.md), [Eucalyptus scope](ROADMAP.md#eucalyptus-before-private-preview), [strategy assumptions](design/README.md#strategy-assumptions) and [current inputs](site/form.ts). Compare the prototype with the latest usage and battery components. Check [defaults](src/national/request.ts), [physical limits](src/national/day.ts) and [eligibility exclusions](src/national/access.ts).
2. Propose a compact interaction for the four homes. Explain reserve in kWh, inverter and connection limits in kW and when to omit a field. The reserve defaults to 10% of usable storage. Respect explicit zero and [protect an explicit floor on resize](test/site/choices.spec.ts). Inverter and export limits default to 10 kW each. A blank whole-home import limit leaves other constraints in force. Zero prevents imports.
3. Verify one worked comparison with a single changed limit. For example, the [dispatch test](src/national/dispatch.test.ts) for a confirmed noon–3 pm window shows a 9.9 kWh refill falling to 3.9 kWh with a 6 kW connection. Keep this separate from the [disputed timer](test/site/routes.spec.ts), where the amount is physical room only. Show the owner the proposed layout, what changed and what remains uncertain. **Stop for feedback before any implementation.**

After approval, use [the required checks](TESTING.md#running-the-checks) for the agreed scope. Before wiring in limits, account for [summary logic](showcase/routines.ts) that currently handles an unknown excess rate but expects two comparable plans otherwise. An infeasible import limit can also withhold a pick. Keep discounts, plan-specific rewards, flexible appliances, the interactive cursor, whole-page migration, P12c and publication separate.

> Read AGENTS.md and PROGRESS.md. Review System settings for Enket’s Eucalyptus Storybook components. Propose a compact design for reserve, inverter and connection limits across the four homes. Verify one household decision with the current calculator. Stop for my review without code changes. After approval, verify and commit each agreed milestone locally. No push or deployment.
