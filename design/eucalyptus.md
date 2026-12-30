# Eucalyptus

**Help someone decide what to do with their electricity today.** Green and gold recall Australia, gum leaves and sunlight. The interface should feel like a helpful conversation at home. A household can get a useful answer without learning how a tariff is modelled.

[Direction](../DECISIONS.md#frontend-and-identity) · [Type specimens](typography.md) · [Household interactions](README.md#first-visit) · [Examples to exercise](#component-showcase)

**Agreed** · Svelte, the Eucalyptus identity, [Nunito Sans](typography.md), a friendly household voice and a component showcase. **Working examples** · The colour values and component patterns below are a starting point for the redesign. The [current site](../site/README.md) still uses native TypeScript rendering and system fonts.

**Design reference** · Use the [original interactive comparison](README.md#historical-prototype) to review the first visit, compact rows, shared time axis, strategy changes and expanded details. Check the same tasks at phone width. The national preview is the calculation baseline. Call out intentional interaction changes during design review.

## Comparison layout

**Design target for [component refinement](../ROADMAP.md#component-refinement).** At `e230b25` the [connected example](../showcase/Comparison.svelte) still stacks the settings, puts filters above the picks and shows a separate savings box. The [component showcase](#component-showcase) below describes that baseline. Use the following order for the redesign. The [decision record](../DECISIONS.md#comparison-layout-and-sorting) explains the changes.

| From top to bottom | Reuse | What the household sees |
| --- | --- | --- |
| Home and settings | [HouseholdSettings](../site/ui/HouseholdSettings.svelte), [SystemSettings](../site/ui/SystemSettings.svelte), [BatteryPreferences](../site/ui/BatteryPreferences.svelte) | Keep the home summary. Put the three expandable settings together in a compact row. Preserve the edited state and the full contents of each panel. |
| Routine and reference | [RoutineChoice](../site/ui/RoutineChoice.svelte), [CurrentPlan](../site/ui/CurrentPlan.svelte) | Keep Set and forget, Balanced, Maximise earnings and Custom readily accessible. Put a compact current-plan control alongside them. Open the existing lookup or bill editor from there. |
| Three picks | [RoutineSummary](../site/ui/RoutineSummary.svelte), [SavingsSummary](../site/ui/SavingsSummary.svelte), [saving calculations](../site/ui/savings.ts) | Give Annual, Summer and Winter equal space in one compact green strip. Name each plan, cost and period. Show its own difference from the reference when supported. Remove the separate savings box. |
| Quick filters | [PlanFilters](../site/ui/PlanFilters.svelte) | Put No required VPP, Free charging, Evening boost and Shortlist immediately above the table. Keep Clear and the count compact. No help text, settings, recommendations or warnings between the controls and the table. |
| Comparable rows | [PlanTable](../site/ui/PlanTable.svelte), [PlanRow](../site/ui/PlanRow.svelte), [PlanCosts](../site/ui/PlanCosts.svelte), [Timeline](../site/ui/Timeline.svelte) | Use [sortable headings](#search-and-sorting), one shared time axis, aligned Buy and Sell bands and the price key. Keep daily seasonal costs, annual total and the annual difference underneath that total. |
| Expanded plan | [PlanDetails](../site/ui/PlanDetails.svelte), [ChargingInstructions](../site/ui/ChargingInstructions.svelte), [RetailerCheck](../site/ui/RetailerCheck.svelte) | Let each pick open its matching plan. Put the timer, shared allowance, paid top-ups and specific retailer questions there. Keep disqualifying conditions visible on the row. Preserve Plan info and Calculations. |

**Reuse the controls as reviewed.** Add [TariffSelectors](../site/ui/TariffSelectors.svelte) to Household settings with Usage rates set to Any and Controlled load set to Unsure. Preserve the four usage sliders, two seasonal solar adjustments and conditional payment checkboxes. Reset usage affects only usage and generation. System settings keeps its 0–100% minimum battery charge slider, 1% steps, kWh readout and editable limits. Battery preferences keeps the grid choices, spare solar slider and saved Custom draft. Show only controls relevant to the installed equipment. Layout sketches used limited example values and cannot define the available inputs.

**Compare like periods.** In the table, Summer and Winter are typical daily costs. The [worker’s reference differences](../src/national/difference.ts) cover a season or the full year. Label those periods explicitly in the picks. Never subtract rounded daily figures or present a seasonal saving as a daily amount. Keep the annual choice independent of the two seasonal choices. Preserve close results, exact ties, reasons for missing prices and the advice to stay when the reference is cheaper.

### Comparison review checks

Review one change at a time in the existing component and a connected comparison before moving on. Use the [prototype](household.html) for familiar tasks and the [national comparison](../src/national/compare.ts) for costs and eligibility. Check these outcomes alongside the [required checks](../TESTING.md#running-the-checks).

- **See the effect of a filter.** In [Quick filters](http://127.0.0.1:6006/?path=/story/plan-comparison--quick-filters), start with Base and Balanced. Free charging takes nine rows to six while all three picks stay the same. With annual cost ordering, the five priced rows can all stay put. Check that the changed match count is apparent without adding a line of copy. Clear, try Evening boost alone, then add Free charging. Four rows become two, Discount leads in summer and Reward in winter. Verify that the controls and the first timelines remain in view together as the rows change. Check all [16 combinations](../test/showcase/quick.spec.ts), the empty selection and clearing.
- **Compare seasons.** Check the [three picks](#review-the-three-picks), the [winter reversal and disputed timer](#review-the-winter-choice), a cheaper current plan outside the filters and an unavailable estimate. Open a pick and verify the timer belongs to that exact revision. A disputed free window still supplies no charging recommendation.
- **Preserve the home.** Change a [limit](../test/showcase/limits.spec.ts), [usage](../test/showcase/usage.spec.ts), [payment choice](../test/showcase/payments.spec.ts) and [routine](../test/showcase/preferences.spec.ts) independently. Collapse the panels, filter and sort. Verify the inputs, stars, expanded revisions and reference survive. Check the [lookup](../test/showcase/lookup.spec.ts) and [manual rates](../test/showcase/household.spec.ts) paths.
- **Review the complete layout.** Compare desktop and phone with settings open and closed. Check keyboard, touch, focus, accessible announcements, narrow screens, enlarged text and offline edits. Resolve layout regressions in the reusable components before carrying them into the site.

### Evening reward review

After refinement, ask whether the household would still choose the plan if it earned the reward less often. Use Evening boost and Free charging in Quick filters, the [reward example](http://127.0.0.1:6006/?path=/story/components-plan-details--evening-reward) and the [national interaction](../test/site/choices.spec.ts). Trace [the per-plan input](../site/rows.ts), [request](../src/national/request.ts) and [calculation](../src/national/dispatch.ts). Vary only the frequency on the exact fictional revision. Check the estimate, matching pick and switching decision. Show the control beside that plan, keeping eligibility, qualifying days and frequency distinct. Stop for owner review before implementation.

## What to show first

For a battery-only household with a 32 kWh example battery, the [winter example](../test/site/catalogue.ts) could read like this.

> **Charge at midday · 11:00–15:00 local time**
>
> Your home uses 18.8 kWh of the 24 kWh allowance. That leaves 5.2 kWh for the battery.
>
> **Paid top-up** · An extra 3.66 kWh at 04:00–06:00 makes Timed cheaper in winter. With midday charging alone, Steady costs less.

Keep the action, time and condition together. Reserve [Check first](../DECISIONS.md#frontend-and-identity) for a specific issue that could change the decision. Let the household change the routine where it can see both results. Keep tiers beside the rates. Open **Plan info** for the exact version and dates or **Calculations** for the assumptions and losses.

- Use everyday verbs such as **buy**, **charge**, **sell** and **keep**. Spell out specialist terms when someone first needs them. Ask one question at a time when location or access needs confirmation.
- Keep comparisons aligned. On a phone, pair each amount with its unit and period. Keep the condition that could invalidate an action in view even when details are closed.
- Preserve [all four homes](../test/plan-comparison.md#four-household-acceptance-cases). Omit battery controls without a battery and sales without solar. In limited-choice areas a useful time on the existing supply can be the whole answer.
- Distinguish a household preference from retailer permission. Keep the action conditional until its requirements are confirmed. Never make an offer look approved because a household selected it.

## Colour roles

Use named roles from [eucalyptus.css](../site/ui/eucalyptus.css) inside an `.enket` container. That file owns the exact palette, typography, focus ring and shared spacing. Keep layout in the components. The following pairs explain the choices.

| Role | Working value | Use |
| --- | --- | --- |
| Page / surface | `#F8F7EF` / `#FFFEFA` | Warm ivory behind the page, near-white for reading and comparison |
| Text / secondary text | `#123D38` / `#425C52` | Main copy, then supporting context and labels |
| Eucalyptus | `#0A5147` | Main action, selected controls and the leading routine. Use near-white text. |
| Sunlight | `#FFCC62` | Highlight time on eucalyptus or use dark text on a small gold surface. Keep it scarce. |
| Check text / background | `#80420A` / `#FFF0D5` | State a specific question the household can resolve. Include the word “Check”. |
| Error | `#982F26` | Invalid input or failed operation. Name the field and the recovery action. |

### Price bands

Read the [clock](../site/ui/Timeline.svelte) as prices at local times. **Buy** and **Sell** share an axis down the table. Colour helps people find cheap purchases and valuable exports across different plans. A change to how the battery runs can change costs while these rates stay fixed. Show charging times under the picks and quantities in the expanded row.

| Indicator | Meaning |
| --- | --- |
| Green · Free | Published zero purchase rate. Show the shared limit alongside it where space permits. |
| Pale blue · Low | Positive purchase price below 25¢/kWh. |
| Grey · Ordinary | Other purchase rates and base export credits, including a known 0¢ credit. |
| Coral · Peak | Purchase price of 50¢/kWh or more. |
| Gold · Export boost | Higher export price for a specified window. Name limits, subsequent price and permission to check. |
| Stripes · No rate shown | The schedule leaves these hours blank. |
| Dashed outline · Price unconfirmed | The listing specifies a window but its price is unconfirmed. Show a question mark when it fits. |

These [visual thresholds](../site/ui/prices.ts) follow the original guide before rounding. They make no claim about a tariff’s contractual peak designation. Assume displayed prices include GST. Label only those listed before GST. Show exact rates, hours and tier limits in the text alternative and expanded details. A narrow band may show rounded cents or omit its label. Never turn a small positive rate into zero. Omit Sell without solar.

Reserve blue, violet, ochre and teal **flow** colours for explanations of where energy went. Keep this separate from the price legend. Gold on green gives 6.17:1, gold on ivory just 1.39:1. Use gold on ivory only as decoration. Check the actual adjacent colours, focus and selected states in rendered components. Target at least [4.5:1 for normal text](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [3:1 for essential visual cues](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). Passing these pairs alone cannot establish accessibility.

## Reusable decisions

| Pattern | Always visible | Optional detail |
| --- | --- | --- |
| Routine | Action, local hours, season or date, any specific condition to check | Alternative timer, competing household load, reserve |
| Amount | Indicative amount, sign, unit and period, or a reason it is unavailable | Purchases, supply, discounts, rewards and export credits |
| Comparison | Which costs less, an exact tie or a held comparison, effort and what could reverse it | Both seasonal totals and the full break-even range |
| Assumption | Example or edited value, unit and what it changes | Limits, source and how to restore the example |
| Plan choice | Distinguishable version, current or shortlisted state and conflicts | Full ID, network, dates and review age |

Use comfortable space between decisions and tighter alignment within each one. Prefer a simple divider over another box. A selected control needs a checkmark or text plus its programmatic state. Keep focus visible and stable as results change. Honour reduced motion. Final spacing, corners, icons and motion can wait for the first component review.

**Example language**

- **Known zero** · “0¢/kWh for the first 24 kWh, shared with household use.”
- **Missing price** · “We can show the hours. Check the price before setting a timer.”
- **Held comparison** · “We can’t estimate a yearly saving until we know your export rate.”
- **Close** · “These estimates are close. Would a second timer suit you?” Follow the [worker’s exact comparison](../src/national/README.md#is-it-worth-switching), including ties and seasonal differences.

## Component showcase

Use Storybook to show reusable components and their states. Start with the [household entry controls](#household-entry-controls), [household settings](#household-settings), [comparison controls](#comparison-controls), [sortable headings](#search-and-sorting), [current plan](#current-plan), [household rates](#household-rates), [savings](#savings-against-the-current-plan), [expanded plan details](#expanded-plan-details), [costs and plan status](#costs-and-plan-status), [battery preferences](#battery-preferences), [payment discounts](#payment-discounts), [routine guidance](#routine-guidance) or [price legend and time axis](#price-legend-and-time-axis). The existing comparison stories show how components work together with synthetic data. Keep page design in the site and compare its behaviour with the [original prototype](README.md#historical-prototype).

After [setup](../README.md#setup-and-checks), run `mise exec -- npm run storybook`. Open [Storybook](http://127.0.0.1:6006/) or the full-width examples below. It builds once and serves only generated files on loopback. Stop with Ctrl+C and rerun after edits. The [national preview](../site/README.md) remains at port 4173.

### Household entry controls

Open **Components** in Storybook. Use the controls in the canvas with synthetic values. The [first visit](README.md#first-visit) still needs just a postcode and two answers. A household can compare plans without knowing its system size.

| Component | Try in Storybook | Behaviour |
| --- | --- | --- |
| [EquipmentQuestion](../site/ui/EquipmentQuestion.svelte) | [Solar](http://127.0.0.1:6006/?path=/story/components-equipment-question--solar) or [battery](http://127.0.0.1:6006/?path=/story/components-equipment-question--battery) | Start with neither answer selected. Yes reveals the size in place. No removes it from form submission and validation. Returning to Yes restores the draft. |
| [PostcodeField](../site/ui/PostcodeField.svelte) | [Leading zero](http://127.0.0.1:6006/?path=/story/components-postcode--leading-zero) or [incomplete](http://127.0.0.1:6006/?path=/story/components-postcode--incomplete) | Keep the postcode as a four-digit string. Format validation leaves location and network checks to the worker. |
| [YesNo](../site/ui/YesNo.svelte) | [Unanswered](http://127.0.0.1:6006/?path=/story/components-yes-or-no--unanswered) or [required](http://127.0.0.1:6006/?path=/story/components-yes-or-no--required) | Give each required radio group a unique name and a visible question. A tick marks the selected answer. Arrow keys switch answers. |
| [CapacityField](../site/ui/CapacityField.svelte) | [Solar](http://127.0.0.1:6006/?path=/story/components-capacity--solar), [battery](http://127.0.0.1:6006/?path=/story/components-capacity--battery) or [invalid size](http://127.0.0.1:6006/?path=/story/components-capacity--invalid) | Label the unit and explain the blank example. Use 10 kW for solar and 32 kWh for usable storage. Edits accept 0.01–100 in steps of 0.01, matching the [national request](../src/national/request.ts). The historical prototype allowed a third decimal place. |
| [ActionButton](../site/ui/ActionButton.svelte) | [Primary](http://127.0.0.1:6006/?path=/story/components-action-button--primary), [secondary](http://127.0.0.1:6006/?path=/story/components-action-button--secondary) or [disabled](http://127.0.0.1:6006/?path=/story/components-action-button--disabled) | Set `type="submit"` explicitly for a form action. Other actions default to `button`. The arrow is decorative. |

Use `bind:owned` and `bind:size` on an equipment question. Treat the size as a draft. Omit it from the request when ownership is No or the input is blank. Leave an unanswered question unresolved. Keep the [shared field styles](../site/ui/eucalyptus.css) inside an `.enket` container. The controls stack when space is tight. The isolated stories have no submit destination.

### Household settings

**How much of the free window is left for my battery?** In [Winter](http://127.0.0.1:6006/?path=/story/plan-comparison--winter), choose Set and forget and add Steady as the current plan. Open **Household settings**. At 18.8 kWh from 11 am to 3 pm, the 24 kWh allowance leaves 5.2 kWh for charging. Steady leads by $18.08 a year. Lower midday use to 14.8 kWh. The 9.2 kWh refill covers the evening and Timed’s lower overnight price puts it $63.33 ahead. Above 24 kWh the fictional plans lack an excess price. Keep the affected quantity and supported daily costs visible and withhold the yearly comparison.

[HouseholdSettings](../site/ui/HouseholdSettings.svelte) shows both daily totals even when [collapsed](http://127.0.0.1:6006/?path=/story/components-household-settings--collapsed). Each total combines three periods before solar and battery flows. Adjusting a period leaves the battery routine and the reference intact. Reset usage restores the usage and generation examples. It leaves [payment discounts](#payment-discounts) and filters alone.

| Input | What to try |
| --- | --- |
| [Midday](http://127.0.0.1:6006/?path=/story/components-household-settings--battery-only) | Enter the whole household’s 11 am–3 pm consumption, including heating. October–March starts at 4 kWh and April–September at 18.8 kWh. The prototype showed only the additional 3.7 kW of heating above a 1 kW base. |
| [Evening and overnight](http://127.0.0.1:6006/?path=/story/components-household-settings--higher-overnight-use) | Both seasons use the same 4–8 pm and midnight–4 am amounts. Try 12 kWh overnight in [Against current](http://127.0.0.1:6006/?path=/story/plan-comparison--against-current) on Maximise earnings. Evening Boost can offer 7.36 kWh per summer day instead of selling 15 kWh. Sun Saver becomes cheaper by $41.86 a year if the stored sale qualifies. |
| [Solar generation](http://127.0.0.1:6006/?path=/story/components-household-settings--solar-and-battery) | Each percentage scales its season’s monthly output. The daily preview uses the days in a standard year before inverter limits. The fictional 10 kW system starts at 60 kWh/day in summer and 17 in winter. The [solar-only example](http://127.0.0.1:6006/?path=/story/components-household-settings--solar-only) reduces winter output to 60%, or 10.2 kWh/day. |

The sliders explore 0–32 kWh per period in 0.2 kWh steps and 0–150% solar in 5-point steps. These are range choices for the component. [The calculator](../src/national/README.md#recurring-purchases-and-sales) also accepts finer changes. [No solar](http://127.0.0.1:6006/?path=/story/components-household-settings--neither) omits generation. [Unknown output](http://127.0.0.1:6006/?path=/story/components-household-settings--unknown-generation) leaves the source visibly missing. The four editable catalogues reprice plans in Storybook. The disputed timer remains a separate fixed example.

### Minimum battery charge

**What can I sell and still run the air conditioner tonight?** Keep three decisions distinct when [planning a sale](README.md#strategy-assumptions).

| Where | What the household needs to know |
| --- | --- |
| System settings | **Minimum battery charge** is the floor the comparison always protects, even overnight. Adjust the percentage and show the corresponding kWh. On a 32 kWh battery the default is 10% or 3.2 kWh. Keep this independent of the routine. |
| Household settings | **Overnight use** is the whole home's typical consumption before battery supply. Include occasional heating or cooling in one year-round estimate. A high-use night is useful to try, but the comparison repeats that setting every night. |
| Routine guidance | **How much to leave after selling** depends on the minimum and the remaining household need. Give a rounded estimate only when the plan and available charge support it. Explain any shortfall. Keep this out of the settings. |

For example, delivering 8 kWh overnight at [95% discharge efficiency](../src/national/README.md#can-i-refill-or-export) needs about 8.42 kWh in storage above the 3.2 kWh floor. That comes to just over 36% of a 32 kWh battery. With sufficient charge and inverter power, a rounded suggestion could read “Leave about 40% after evening use and sales.” Setting the minimum to 40% would keep that energy out of reach all night.

**[Resize the battery](http://127.0.0.1:6006/?path=/story/components-system-settings--resize).** Choose 20% on 32 kWh, then try 13.5 kWh and return to 32 kWh. The minimum stays at 20% while the protected energy changes from 6.4 to 2.7 and back to 6.4 kWh. A deliberate 0% stays zero. Reset settings restores 10% and the example power limits without changing household use or the routine. See the [resize decision](../DECISIONS.md#tariff-schedules).

[System settings](../site/ui/SystemSettings.svelte) starts [collapsed](http://127.0.0.1:6006/?path=/story/components-system-settings--collapsed) with the minimum and any edited limits in view. The slider adjusts whole percentages. The [conversion](../site/ui/system.ts) rounds fractional watt-hours up to protect the minimum. The national form and older files still use kWh.

- [Solar and battery](http://127.0.0.1:6006/?path=/story/components-system-settings--solar-and-battery) shares the inverter. [Battery only](http://127.0.0.1:6006/?path=/story/components-system-settings--battery-only) omits exports. [Solar only](http://127.0.0.1:6006/?path=/story/components-system-settings--solar-only) omits storage. [Neither](http://127.0.0.1:6006/?path=/story/components-system-settings--neither) keeps only grid import.
- Leave import blank unless known. Clearing inverter and export restores the 10 kW examples. [Zero export](http://127.0.0.1:6006/?path=/story/components-system-settings--zero-export) stops both direct and stored sales. Invalid edits identify the last applied value. The original prototype mixed equipment sliders with consumption, sales and rewards and assumed a 6 kW import limit.

**Change just the minimum.** In [Against current](http://127.0.0.1:6006/?path=/story/plan-comparison--against-current), select Maximise earnings. Raise the minimum from 10% to 30%. This leaves less stored solar to sell after meeting household needs. Evening Boost’s summer sale falls from 15 to 9.28 kWh per day and its $209.64 yearly advantage over Sun Saver becomes a $14.89 disadvantage. The revised costs are close. Both estimates assume the stored solar qualifies.

**Can I fit the refill?** In [Winter](http://127.0.0.1:6006/?path=/story/plan-comparison--winter) on Balanced, enter 5 kW for grid import. Over 11 am–3 pm the connection can supply 20 kWh. The home uses 18.8 kWh, leaving 1.2 kWh for the battery despite a 24 kWh free allowance. Timed’s early paid top-up grows from 3.66 to 7.66 kWh. At 4 kW the winter demand alone exceeds the limit. Summer daily estimates remain visible. Clear the field to recover the yearly comparison. Try 4.7 kW with evening use of 20 kWh. Only Timed has a yearly estimate, so there is no supported yearly winner.

The [separate noon–3 pm check](../src/national/dispatch.test.ts) uses a shorter confirmed window. At 6 kW, 14.1 kWh of home use leaves 3.9 kWh of charging capacity instead of the 9.9 kWh remaining in the allowance. The [disputed timer](http://127.0.0.1:6006/?path=/story/plan-comparison--disputed-timer) remains a fixed illustration of physical room alone.

**Check the plan choice.** In [Against current](http://127.0.0.1:6006/?path=/story/plan-comparison--against-current), keep 10 kW solar, 32 kWh usable and the 10% minimum. Try 2, 4, 6 and 8 kWh overnight. At each tested value Sun Saver leads for the year on Balanced and Evening Boost leads on Maximise earnings, conditional on the stored sale qualifying. At 12 kWh Sun Saver leads on both routines. The $41.86 gap on Maximise earnings is [financially close](../DECISIONS.md#approximate-yearly-costs). These fictional plans illustrate [how to test an assumption](../DECISIONS.md#modelling-scope).

**Overnight hours under review.** The [current comparison](../src/national/README.md#recurring-purchases-and-sales) uses 4 kWh from midnight to 4 am and counts no demand from 8 pm to midnight. The proposed example keeps 8 kWh from 4–8 pm and spreads 5 kWh from 8 pm to 6 am. [Endeavour Energy's residential profiles, figure 7-7](https://www.aer.gov.au/system/files/Endeavour%20Energy%20-%200_01%20Regulatory%20Proposal%20-%20January%202023%20-%20Public.pdf#page=101) show substantial use after 8 pm and lower demand after midnight. One network's profile cannot establish a national default. Test the hours and quantity separately before changing either. The wider period can overlap evening sales and early charging, so changing the label alone would misstate the comparison.

### Comparison controls

A household can choose one rate type, combine filters and save individual plans. Keep the [national tariff defaults](README.md#why-these-plans-appear-by-default) when integrating the selectors into Household settings. **Any** keeps plans with incomplete usage rates in view. **Unsure** leaves the controlled load question open. All four optional filters start off.

| Component | Try in Storybook | Behaviour |
| --- | --- | --- |
| [SegmentedSelector](../site/ui/SegmentedSelector.svelte) and [TariffSelectors](../site/ui/TariffSelectors.svelte) | [Defaults](http://127.0.0.1:6006/?path=/story/components-segmented-selectors--defaults) or [controlled load](http://127.0.0.1:6006/?path=/story/components-segmented-selectors--controlled-load) | Tab between named radio groups. Arrow keys move the tick within one group. Yes explains why we can’t compare whole-home costs. |
| [FilterToggle](../site/ui/FilterToggle.svelte) | [Off](http://127.0.0.1:6006/?path=/story/components-filter-toggle--off) or [on](http://127.0.0.1:6006/?path=/story/components-filter-toggle--on) | Each pill has an independent pressed state. Its tick leaves neighbouring buttons in place. |
| [PlanFilters](../site/ui/PlanFilters.svelte) | [Both](http://127.0.0.1:6006/?path=/story/components-plan-filters--solar-and-battery), [battery](http://127.0.0.1:6006/?path=/story/components-plan-filters--battery-only), [solar](http://127.0.0.1:6006/?path=/story/components-plan-filters--solar-only), [neither](http://127.0.0.1:6006/?path=/story/components-plan-filters--neither) or [combined](http://127.0.0.1:6006/?path=/story/components-plan-filters--combined) | Show Free charging (Free window without a battery) and Shortlist for everyone. A battery adds [No required VPP](http://127.0.0.1:6006/?path=/story/components-plan-filters--no-required-vpp). Optional membership can still appear. Both systems add Evening boost. Clear turns off the pills, preserves stars and returns focus to the free hours filter. |
| [ShortlistStar](../site/ui/ShortlistStar.svelte) | [Unstarred](http://127.0.0.1:6006/?path=/story/components-shortlist-star--unstarred) or [starred](http://127.0.0.1:6006/?path=/story/components-shortlist-star--starred) | An outline becomes a filled gold star. Name the exact version. Keep the star separate from expanding, keeping or pinning a plan. |
| [ShortlistFilter](../site/ui/ShortlistFilter.svelte) | [Empty shortlist](http://127.0.0.1:6006/?path=/story/components-plan-filters--empty-shortlist), [with stars](http://127.0.0.1:6006/?path=/story/components-shortlist-filter--with-stars) or [shortlist only](http://127.0.0.1:6006/?path=/story/components-shortlist-filter--shortlist-only) | The count covers all starred versions. A tick means the filter is on. If removing a star hides its row, return focus to this button. |

Bind `usage` and `circuit` on the selector pair. Bind `noVppOnly`, `freeHoursOnly`, `eveningBoostOnly` and `shortlistOnly` on the filter group. Pass the star count separately. The caller owns the exact keys and [resets inapplicable filters when equipment changes](../site/form.ts). Leave [matching and permission checks](../src/national/access.ts) to the worker. The isolated stories show the controls without querying a catalogue. Try starring and filtering together in [Winter](http://127.0.0.1:6006/?path=/story/plan-comparison--winter).

Keep the space below the quick filters free of help text so the timeline stays in reach. Show the match count beside the buttons on wide screens. On narrower screens keep the count available to screen readers without adding a line. If nothing matches, the empty result replaces the picks and offers **Show all plans**.

On phones, keep legends beside the choices where they fit. Let the pills wrap into two columns to keep the full labels and 44 px touch targets. With enlarged text, stack the controls.

**Which plans should I compare?** In the current [Quick filters](http://127.0.0.1:6006/?path=/story/plan-comparison--quick-filters) story, the four toggles still sit above the recommendation. The [new layout](#comparison-layout) moves them directly above the timelines. Start with the fictional Adelaide home on Balanced and Base as current. The [national comparison](../src/national/README.md#can-i-inspect-this-option-or-switch) uses one set of matches for the yearly, summer and winter picks, the timer, savings and the rows.

| Selection | Matching offers | Household decision |
| --- | --- | --- |
| All filters off | 9 | Export leads by $412.57 a year against Base. Only five offers have comparable yearly prices. |
| No required VPP | 7 | Free may require membership and Managed requires it. Reward stays because membership is optional. Required remote control outside a VPP is excluded too. |
| Free charging | 6 | Find listed free windows. Usage, permission and shared limits still matter. **Free hours only** in [Battery preferences](#battery-preferences) separately rules out paid top-ups. |
| Evening boost | 4 | Reward leads by $69.43 against Base. Discount leads in summer and Reward in winter. Closed and Disputed have no supported yearly comparison. |
| Evening boost and Free charging | 2 | Only Reward and Discount match. Add Shortlist with Discount and Free starred and only Discount remains, $41.44 less than Base. |

The count includes a current plan only if it matches. A filtered reference stays visible above the table with **Outside filters**. In [Against current](http://127.0.0.1:6006/?path=/story/plan-comparison--against-current), turn on Evening boost. Evening Boost is the only match but staying on Sun Saver costs $77.69 less per year. The example depends on the stored sale qualifying.

Clear restores all offers and preserves stars, open rows, the reference, edits and routine. If no plans match, remove the picks and saving until the household changes the selection. If prices are missing, show the affected plans and reasons. A sole match with a price gets its own seasonal costs and timer. A single priced offer among several matches cannot establish which costs least.

### Search and sorting

**Planned first review.** Omit comparison-list search. Keep the [current-plan lookup](#current-plan) independent so the household can choose its exact version even outside the filters. Replace the separate sorting menu with buttons in the headings of [PlanTable](../site/ui/PlanTable.svelte).

| Component | Try in Storybook | Behaviour |
| --- | --- | --- |
| [PlanSearch](../site/ui/PlanSearch.svelte) | [Empty](http://127.0.0.1:6006/?path=/story/components-plan-search--empty), [name](http://127.0.0.1:6006/?path=/story/components-plan-search--plan-name), [retailer](http://127.0.0.1:6006/?path=/story/components-plan-search--retailer), [ID](http://127.0.0.1:6006/?path=/story/components-plan-search--plan-id) or [no matches](http://127.0.0.1:6006/?path=/story/components-plan-search--no-matches) | Existing isolated search for the results list. Excluded from the new comparison layout. |
| [PlanSort](../site/ui/PlanSort.svelte) | [Retailer](http://127.0.0.1:6006/?path=/story/components-plan-sort--retailer), [plan name](http://127.0.0.1:6006/?path=/story/components-plan-sort--plan-name), [annual](http://127.0.0.1:6006/?path=/story/components-plan-sort--annual-cost), [summer](http://127.0.0.1:6006/?path=/story/components-plan-sort--summer-cost) or [winter](http://127.0.0.1:6006/?path=/story/components-plan-sort--winter-cost) | The isolated menu starts at Retailer A–Z. The national comparison places the reference first and missing estimates last among alternatives. |

These are existing isolated stories. Retire the comparison search and standalone sort controls from the new layout. Keep the earlier site, its saved choices and the [worker contract](../src/national/request.ts) working during the transition. Review how to handle previously saved search and ordering choices before file migration so a hidden search cannot silently filter results.

**Sorting behaviour.** Start a fresh comparison on **Total cost**, cheapest annual estimate first. Select **Summer** or **Winter** for the lowest daily cost in that season, or **Plan name** for A–Z. Select the active heading again to reverse it. Use unrounded amounts, consistent ordering for ties and missing estimates last in either direction. Sorting changes only display order. Keep the chosen order across edits and filters. Show the annual amount even when the household has a reference. Label the difference separately beneath it.

**First review case.** The [worker](../src/national/compare.ts) currently puts the reference first and orders remaining rows ascending. Show the proposed alternative with Base identified as current in its sorted position and the reference still accessible above the table. Confirm this treatment with the owner. With the unfiltered Adelaide example, Export should lead on annual cost, Reward on winter cost. Reversing Winter should still leave unavailable winter costs last. Check direction, keyboard focus, touch and announcements at desktop and phone widths, including 320 px and enlarged text. The current heading row is hidden from assistive technology and its text disappears at narrow widths. Provide accessible controls at both sizes. Review the effect on the [sorting](../test/showcase/search.spec.ts), [row order](../test/showcase/quick.spec.ts), [cost](../test/showcase/costs.spec.ts), [clock](../test/showcase/clock.spec.ts) and [worker](../src/national/compare.test.ts) checks.

### Current plan

Use the [prototype lookup flow](README.md#current-plan-lookup). A bill is optional. Keep every local version searchable, even when the comparison hides it. Selecting a plan supplies its exact key for comparison. It never signs the household up.

| Component | Try in Storybook | Behaviour |
| --- | --- | --- |
| [CurrentPlan](../site/ui/CurrentPlan.svelte) | [Add](http://127.0.0.1:6006/?path=/story/components-current-plan--add), [change](http://127.0.0.1:6006/?path=/story/components-current-plan--change), [outside filters](http://127.0.0.1:6006/?path=/story/components-current-plan--outside-filters) or [unavailable version](http://127.0.0.1:6006/?path=/story/components-current-plan--unavailable) | Open a native dialog. Cancel or Escape discards the search and returns focus to the opener. Only an explicit choice replaces or clears the reference. A missing version keeps its place without a saving. |
| [PlanLookup](../site/ui/PlanLookup.svelte) | [Choose retailer](http://127.0.0.1:6006/?path=/story/components-current-plan--choose-retailer), [by name](http://127.0.0.1:6006/?path=/story/components-current-plan--by-name), [same ID](http://127.0.0.1:6006/?path=/story/components-current-plan--same-plan-id), [no match](http://127.0.0.1:6006/?path=/story/components-current-plan--no-match) or [no local plans](http://127.0.0.1:6006/?path=/story/components-current-plan--no-local-plans) | Start with a retailer. Keep separate drafts for a partial name and an exact, case-sensitive ID with its suffix. Switching retailer resets both. Announce the number of matches and let the household pick. |
| [PlanIdentity](../site/ui/PlanIdentity.svelte) | [Current](http://127.0.0.1:6006/?path=/story/components-plan-identity--current), [closed](http://127.0.0.1:6006/?path=/story/components-plan-identity--closed) or [missing charge](http://127.0.0.1:6006/?path=/story/components-plan-identity--missing-charge) | Repeat the ID, start date, network, supply type and listed daily charge. Add “plus GST” only when excluded. Label closed plans and keep unknown charges explicit. The [date labels](../site/ui/lookup.ts) use the supply zone and distinguish same-day versions by source update. |

Try Wattle and `00124@EME` in the [synthetic catalogue](../showcase/lookup.ts). Both versions are Sun Saver. The July version costs $1.25/day for supply and is closed to new customers. Its December counterpart charges $1.10/day. The free-hours filter hides July from the comparison. Choose July and reopen the dialog to check which version is marked current.

With enlarged text, narrow the dialog’s side padding so the example ID still shows its suffix. In the [rate preview](../site/ui/RatePreview.svelte), let the day menu move below its label when **Wednesday** needs the full row.

The [story](../showcase/CurrentPlanExample.svelte) keeps the choice in memory. **Enter or edit rates** opens the [household editor](#household-rates) in the same dialog. The national site still owns live recalculation.

### Household rates

If the plan is missing, let the household use a simple bill as its reference. Keep the [prototype](household.html) name field and way back to plan search. The desktop dialog puts inputs on the left and the [static price clock](../site/ui/RatePreview.svelte) on the right. Below 48 rem of available width, the preview moves above the form and stays visible as the inputs scroll. It scrolls with the form when the breakdown opens, space is very narrow or height is limited. An interactive time cursor is a possible future enhancement.

| Component | Try in Storybook | Behaviour |
| --- | --- | --- |
| [RateField](../site/ui/RateField.svelte) | [Daily supply](http://127.0.0.1:6006/?path=/story/components-rate-field--daily-supply), [ordinary](http://127.0.0.1:6006/?path=/story/components-rate-field--ordinary), [solar credit](http://127.0.0.1:6006/?path=/story/components-rate-field--solar-credit) or [invalid purchase](http://127.0.0.1:6006/?path=/story/components-rate-field--invalid-purchase) | Show $/day or ¢/kWh with each label. Keep the exact decimal text. An ordinary rate is required. A timed Buy price may be zero with an explicit allowance or confirmed absence of a cap. |
| [HouseholdRateEditor](../site/ui/HouseholdRateEditor.svelte) | [From a bill](http://127.0.0.1:6006/?path=/story/components-household-rates--from-bill), [without solar](http://127.0.0.1:6006/?path=/story/components-household-rates--without-solar), [compatible plan](http://127.0.0.1:6006/?path=/story/components-household-rates--compatible-plan), [free hours](http://127.0.0.1:6006/?path=/story/components-household-rates--free-hours), [invalid](http://127.0.0.1:6006/?path=/story/components-household-rates--invalid) or [edit](http://127.0.0.1:6006/?path=/story/components-household-rates--edit) | Focus the name on entry and the first error on submission. **Back to plan search** discards the rate draft and restores the lookup. Cancel and Escape keep the saved choice. A separate clear action removes it. |
| [HouseholdRateSummary](../site/ui/HouseholdRateSummary.svelte) | [Unknown credit](http://127.0.0.1:6006/?path=/story/components-household-rates--unknown-credit), [confirmed zero](http://127.0.0.1:6006/?path=/story/components-household-rates--zero-credit) or [other supply](http://127.0.0.1:6006/?path=/story/components-household-rates--other-supply) | Identify household rates and show the prices that apply. A missing solar credit leaves exporting days unpriced. Hide export fields without solar. Keep any credit already entered for that home. |

Try `1.25` for daily supply and `30` for 30¢/kWh, including GST. Leave the credit blank and choose **Use household rates**. Reopen the editor and enter `0` for a confirmed zero feed-in credit. The summary now shows 0¢/kWh. The [editor](../site/ui/bill-input.ts) converts cents to decimal dollars for the [national contract](../src/national/README.md#local-edits-and-household-prices). The story keeps the choice in memory. The national preview still takes dollars per kWh.

[Prefill and validation](../site/ui/household.ts) use the [worker’s manual rate schema](../src/national/request.ts). Searches and retailer changes start a fresh estimate. Only copy a complete, reproducible schedule from the exact selection. Leave the draft blank for partial evidence, unsupported precision, separate credit dates and incentives. Keep complex schedules intact by choosing the catalogue version directly. A household reference belongs to its postcode and distributor and stays out of the catalogue.

In [Timed bill](http://127.0.0.1:6006/?path=/story/components-household-rates--timed-bill), compare 7 pm on a weekday and a weekend. Buy changes from 55¢ to 30¢. Sell stays at 25¢. The clock updates as prices change. Each [summary](../site/ui/PeriodRows.svelte) uses the matching swatch and a written price. Expand **Exact hours and rates** for narrow bands. Daily schedules need no selector. [Overnight](http://127.0.0.1:6006/?path=/story/components-household-rates--overnight) offers individual days so Friday’s price can carry into Saturday.

Choose **Add time period** under Buy or Sell. The default now reads **All other times**. One period opens at a time, initially for every day. The end time belongs to the next rate. **Done** sorts by start time and returns focus to the summary. Finish or remove an invalid row before opening another. The preview identifies when it excludes that row. Only **Use household rates** applies the whole bill.

Try [Free allowance](http://127.0.0.1:6006/?path=/story/components-household-rates--free-allowance). A zero Buy rate reveals a required choice between **No cap** and **Set a limit**. Enter both the first kWh and the excess rate when limited. The household uses the allowance first. Other rates offer **Add a cap**. A zero Sell credit needs no free electricity confirmation.

### Savings against the current plan

**Would switching save enough to justify a second timer?** In [Winter](http://127.0.0.1:6006/?path=/story/plan-comparison--winter), choose **Add my current plan**, retailer **example**, then **Use Steady**. With **Balanced**, Timed saves $103.89 for the year. Summer costs are identical. All the saving comes from winter. Choose **Set and forget** to skip the paid top-up. Timed now costs $18.08 more for the year.

| Component | Try in Storybook | Behaviour |
| --- | --- | --- |
| [AnnualSaving](../site/ui/AnnualSaving.svelte) | [Saving](http://127.0.0.1:6006/?path=/story/components-annual-saving--save), [higher cost](http://127.0.0.1:6006/?path=/story/components-annual-saving--pay-more), [current](http://127.0.0.1:6006/?path=/story/components-annual-saving--current-plan), [close](http://127.0.0.1:6006/?path=/story/components-annual-saving--close), [tie](http://127.0.0.1:6006/?path=/story/components-annual-saving--exact-tie), [under 1¢](http://127.0.0.1:6006/?path=/story/components-annual-saving--under-one-cent) or [missing credit](http://127.0.0.1:6006/?path=/story/components-annual-saving--missing-credit) | The current table replaces annual cost with the change from a priced reference. In the [planned table](#comparison-layout) keep the annual cost and show less, more or same beneath it. Explain a missing comparison without hiding supported prices. |
| [SavingsSummary](../site/ui/SavingsSummary.svelte) | [Second timer](http://127.0.0.1:6006/?path=/story/components-savings-summary--second-timer), [midday only](http://127.0.0.1:6006/?path=/story/components-savings-summary--midday-only), [two credits](http://127.0.0.1:6006/?path=/story/components-savings-summary--two-credits), [seasonal reversal](http://127.0.0.1:6006/?path=/story/components-savings-summary--seasonal-reversal), [household rates](http://127.0.0.1:6006/?path=/story/components-savings-summary--household-rates), [exact tie](http://127.0.0.1:6006/?path=/story/components-savings-summary--exact-tie) or [unknown credit](http://127.0.0.1:6006/?path=/story/components-savings-summary--missing-credit) | Name both sides. Show the yearly change and **seasonal totals** for the same home, the routine assumed and any stored sale to confirm. Use the same matches as the picks and keep the reference even outside the filters. |

The prototype calls differences under $50 “Even”. Keep the direction of a close result. Use [the worker’s reference differences](../src/national/README.md#is-it-worth-switching) for the exact key. Only an exact tie gets “Same cost”. The worker checks closeness before rounding. A close label says nothing about confidence or eligibility. Compare Wattle’s [July reference](http://127.0.0.1:6006/?path=/story/components-savings-summary--earlier-version) with December. July is outside the free-hours filter but can supply a cost. Reverse them and [July is closed](http://127.0.0.1:6006/?path=/story/components-savings-summary--closed-alternative). Withhold the saving even though both versions are priced.

In [Against current](http://127.0.0.1:6006/?path=/story/plan-comparison--against-current), Evening Boost costs $77.69 more than Sun Saver on Balanced. Both annual prices are credits. Switch to **Maximise earnings**. A larger stored solar sale puts Evening Boost $282.84 ahead in summer and $73.20 behind in winter. That leaves $209.64 less for the year if the sale qualifies. The comparison assumes one plan all year.

Choose **Change current plan** and enter example household rates. Try $1.25 per day and 30¢/kWh. A blank solar feed-in rate holds the comparison when this home exports. A confirmed 0¢ enables it. Set 7¢ to see how the difference changes. In the existing story, clearing the reference restores annual costs. In the new layout it removes only the reference differences. These fictional examples run locally and establish neither a quote nor eligibility.

### Expanded plan details

**Would this plan suit the way I want to use my battery?** Open Evening Boost and Sun Saver together in [Against current](http://127.0.0.1:6006/?path=/story/plan-comparison--against-current). Compare the export terms in both panels. Neither needs a routine retailer question. Change the routine and check what actually changes. Close either panel at the bottom to return focus to its name.

Keep the [prototype’s](household.html) inline interaction. The first Svelte guide used a different headline and several paragraphs for each plan. The owner found that too much to scan. [PlanDetails](../site/ui/PlanDetails.svelte) now aligns short entries under two consistent headings. The [rate list](../site/ui/PlanRates.svelte) stays beside them on desktop and below them on phones.

| Always visible when expanded | What to look for |
| --- | --- |
| **Plan features** | Main offer, key condition, virtual power plant membership and retailer control in the same order. Keep equipment requirements, exclusions and conflicts visible. An unmentioned term stays unknown. |
| **For this home** | The useful quantities and timing for this household. Keep winter charging separate from evening imports and direct exports separate from stored sales. Show why a yearly estimate is unavailable. |
| **Hours and rates** | Supply, exceptions to GST-inclusive pricing, exact local hours, shared caps, excess prices and any reward or discount conditions. Keep gaps explicit. |

**Ask the retailer** appears only when the answer could change this household’s decision. The examples ask about a missing feed-in rate, a missing monthly allowance or a disputed free-hours price. An unused excess price stays marked unknown beside the allowance. It needs no separate question while the home stays within the cap.

Choose **Plan info** to match the ID, network, supply type, start and review dates to the bill. Choose **Calculations** to compare routines on the same plan and inspect the [daily breakdown](../site/ui/DailyBreakdown.svelte). The two controls share one space per plan. Select the open one again to hide it. The change against the current plan stays in the row.

Use the worker’s annual total, daily nets and quantities. Display supply including any listed GST uplift alongside GST-inclusive purchases. Rounded rows can differ by a cent from the net. A disputed window alone cannot supply a bill, so it has no Calculations button.

| Decision | Try in Storybook |
| --- | --- |
| Is a scheduled sale worthwhile? | [Evening Boost](http://127.0.0.1:6006/?path=/story/components-plan-details--evening-boost) pays 26¢/kWh on the first 15 kWh of eligible stored solar in the window, then 4¢. Direct exports earn 4¢ even in the window. Compare [sales off](http://127.0.0.1:6006/?path=/story/components-plan-details--no-evening-sales) with [direct exports](http://127.0.0.1:6006/?path=/story/components-plan-details--direct-exports). |
| Is a second timer practical? | On Timed, the [early top-up](http://127.0.0.1:6006/?path=/story/components-plan-details--second-timer) gives $1,212.26 a year. [Midday alone](http://127.0.0.1:6006/?path=/story/components-plan-details--midday-only) gives $1,334.24. On [Steady](http://127.0.0.1:6006/?path=/story/components-plan-details--steady) the early price equals the evening price. |
| What would I need to agree to? | Compare [retailer control](http://127.0.0.1:6006/?path=/story/components-plan-details--retailer-control) with optional membership and an [evening reward](http://127.0.0.1:6006/?path=/story/components-plan-details--evening-reward). Check how a late payment affects the [two discounts](http://127.0.0.1:6006/?path=/story/components-plan-details--payment-discount). |
| What is missing? | Keep the known purchases beside a [missing credit](http://127.0.0.1:6006/?path=/story/components-plan-details--missing-credit). For [disputed hours](http://127.0.0.1:6006/?path=/story/components-plan-details--disputed-hours), explain what the house could fit without promising free charging. |

The [plan explanations](../showcase/plan-guide.ts) are written for these synthetic versions. The isolated stories use fixed homes. The editable comparisons recalculate the named presets for the same home. In Custom, compare sales on and off with the chosen grid setting. Omit the extra comparison when both routines take the same actions in these examples. For real offers, review the claims and questions against the exact revision and its evidence. Never copy this sample language onto a similarly named plan.

### Costs and plan status

A summer credit can sit beside a winter cost. A household can still compare those days when an offer ends too soon to estimate a full year. Keep each period visible and explain any missing amount where the number would go.

| Component | Try in Storybook | Behaviour |
| --- | --- | --- |
| [CostDisplay](../site/ui/CostDisplay.svelte) | [Annual cost](http://127.0.0.1:6006/?path=/story/components-cost-display--annual-cost), [summer credit](http://127.0.0.1:6006/?path=/story/components-cost-display--summer-credit), [zero](http://127.0.0.1:6006/?path=/story/components-cost-display--known-zero) or [unconfirmed credit](http://127.0.0.1:6006/?path=/story/components-cost-display--missing-credit) | Show dollars per day or per year. Mark a net credit in green with a minus sign and a text label. Reserve $0.00 for zero. Use “Under 1¢” with an explicit [cost](http://127.0.0.1:6006/?path=/story/components-cost-display--small-charge) or [credit](http://127.0.0.1:6006/?path=/story/components-cost-display--small-credit) label for smaller nonzero amounts. |
| [PlanCosts](../site/ui/PlanCosts.svelte) | [Seasonal credit](http://127.0.0.1:6006/?path=/story/components-plan-costs--seasonal-credit), [partial year](http://127.0.0.1:6006/?path=/story/components-plan-costs--partial-year) or [missing supply charge](http://127.0.0.1:6006/?path=/story/components-plan-costs--missing-supply) | Use the worker’s summer and winter daily estimates and its separate annual estimate. Preserve each available amount. Use `inTable` only in [PlanTable](../site/ui/PlanTable.svelte), where the headings supply the visible desktop periods. |
| [PlanStatus](../site/ui/PlanStatus.svelte) | [Current outside filters](http://127.0.0.1:6006/?path=/story/components-plan-status--current-outside-filters), [kept and shortlisted](http://127.0.0.1:6006/?path=/story/components-plan-status--kept-and-shortlisted), [for review only](http://127.0.0.1:6006/?path=/story/components-plan-status--for-review-only) or [expired review](http://127.0.0.1:6006/?path=/story/components-plan-status--review-expired) | Show the independent states of one exact version. Current plan identifies the reference. Kept version preserves it for inspection. Shortlisted reflects the star. Keep filter conflicts and review warnings visible. None of these choices establishes eligibility. |

Pass `netAUD` for a seasonal day and `annualAUD` for the year. The [display helper](../site/ui/costs.ts) uses the existing [AUD formatting](../site/html.ts) and [reason text](../site/words.ts). A held amount shows its reasons. A [missing estimate](http://127.0.0.1:6006/?path=/story/components-cost-display--no-estimate) without a reason simply says “Unavailable”. Leave all comparisons and rounding for decisions to the [worker](../src/national/compare.ts).

[PlanRow](../site/ui/PlanRow.svelte) takes `saved`, `visible`, `switching` and `status` from the same version. The showcase substitutes its local star state so the label follows the button. The status labels are read-only.

### Price legend and time axis

Open [Buy and Sell](http://127.0.0.1:6006/?path=/story/components-timeline--buy-and-sell) to compare the green midday purchase window with the gold evening export boost. The clock uses local time. A price alone cannot confirm permission to charge or sell.

| Component | Try in Storybook | Behaviour |
| --- | --- | --- |
| [PriceLegend](../site/ui/PriceLegend.svelte) | [Buy](http://127.0.0.1:6006/?path=/story/components-price-legend--buy), [Buy and Sell](http://127.0.0.1:6006/?path=/story/components-price-legend--buy-and-sell) or [multiple plans](http://127.0.0.1:6006/?path=/story/components-price-legend--multiple-plans) | Pass one array of bands per visible plan in `schedules`. Show only the [indicators](#price-bands) in use. Omit ¢/kWh when no rate is confirmed. An empty shortlist has no key. |
| [TimeAxis](../site/ui/TimeAxis.svelte) | [Full day](http://127.0.0.1:6006/?path=/story/components-time-axis--full-day) or [compact](http://127.0.0.1:6006/?path=/story/components-time-axis--compact) | Align one axis above all rows. Give the axis and tracks the same available width and `--track-label` inset. Omit intermediate ticks as space tightens. Keep the local day on the same scale. |
| [Timeline](../site/ui/Timeline.svelte) | [Buy only](http://127.0.0.1:6006/?path=/story/components-timeline--buy), [gaps](http://127.0.0.1:6006/?path=/story/components-timeline--gaps), [disputed hours](http://127.0.0.1:6006/?path=/story/components-timeline--disputed-hours) or [overnight](http://127.0.0.1:6006/?path=/story/components-timeline--across-midnight) | Give each track its own prices and gaps. The text alternative preserves the hours, rates and tier limits. An overnight price appears at both ends of the clock and reads as one period. |

The [clock helper](../site/ui/clock.ts) checks coverage separately for each plan and direction. A listed window with an unknown price still occupies its stated hours. An export credit cannot fill a gap in purchases. In [Solar and battery](http://127.0.0.1:6006/?path=/story/plan-comparison--solar-and-battery), star only Sun Saver and select Shortlist. Peak and Export boost disappear from the key until Evening Boost is visible again.

### Battery preferences

**Can I skip paid charging and still sell spare solar?** In [Against current](http://127.0.0.1:6006/?path=/story/plan-comparison--against-current), select **Maximise earnings**, then **Battery preferences → Free hours only**. The selection changes to **Custom**. The sale share stays at 100%. Evening Boost still models a conditional 15 kWh sale per summer day. Set the share to 25% for 3.84 kWh, or 0% to stop scheduled sales while retaining direct exports.

| Routine | Grid charging | Share of spare stored solar offered |
| --- | --- | --- |
| Set and forget | Free hours only | 0% |
| Balanced · default | When worthwhile | 50% |
| Maximise earnings | When worthwhile | 100% |
| [Custom](http://127.0.0.1:6006/?path=/story/components-battery-preferences--custom) | Household choice | 0–100% after household needs and reserve |

Choosing Custom opens the editor. Start with the current settings or return to the last custom draft after trying a preset. Reset to defaults restores Balanced and clears the draft. Both actions leave [Household settings](#household-settings) and [quick filters](#comparison-controls) alone. Without solar omit the sale share.

| Grid charging | Effect in [Winter](http://127.0.0.1:6006/?path=/story/plan-comparison--winter) starting on Balanced with Steady as current |
| --- | --- |
| When worthwhile · default | Timed saves $103.89 a year. It adds a paid 3.66 kWh before dawn when the free refill falls short. |
| Free hours only | The home uses 18.8 kWh of the shared 24 kWh first. Both plans charge 5.2 kWh at midday. Steady’s lower evening price puts it $18.08 ahead for the year. |
| Never | The battery has no solar to charge it in this example. Household use still gets the free window. Both plans buy 8 kWh each evening. |

[BatteryPreferences](../site/ui/BatteryPreferences.svelte) starts [collapsed](http://127.0.0.1:6006/?path=/story/components-battery-preferences--collapsed) beneath the routine. Hide it without a battery. Try [solar and battery](http://127.0.0.1:6006/?path=/story/components-battery-preferences--solar-and-battery), [battery only](http://127.0.0.1:6006/?path=/story/components-battery-preferences--battery-only), [no charging source](http://127.0.0.1:6006/?path=/story/components-battery-preferences--no-charging-source), [free hours only](http://127.0.0.1:6006/?path=/story/components-battery-preferences--free-hours-only) or [direct exports only](http://127.0.0.1:6006/?path=/story/components-battery-preferences--direct-exports-only). [Set and forget](http://127.0.0.1:6006/?path=/story/components-battery-preferences--set-and-forget) skips paid top-ups and scheduled sales even if the household would consider them.

### Payment discounts

**Would I still switch if I paid on time without direct debit?** Open [Payment discounts](http://127.0.0.1:6006/?path=/story/plan-comparison--payment-discounts). This example compares two [fictional Adelaide plans](../test/fixtures/australia.ts) with Base as current. Both see the same 10 kW of solar, 32 kWh usable battery, Balanced routine and 9 kWh overnight. Open **Household settings**. Payment discounts appear below the usage and generation controls. Change one answer and watch the annual pick, saving and open calculations update together.

| Pay on time | Use direct debit | Discount on purchases and supply | Discount plan per year | Compared with Base at $149.87 |
| --- | --- | --- | --- | --- |
| Yes | Yes | 10% if both 5% discounts apply | $139.06 | $10.81 less |
| Yes | No | 5% | $159.76 | $9.89 more |
| No | Either | None | $180.47 | $30.60 more |

All three are [close](../DECISIONS.md#approximate-yearly-costs). Check whether the discounts combine and whether stored solar earns the evening rate. With only the on-time discount, reduce overnight use to 4 kWh and Discount costs $21.37 less than Base. Reset usage restores 9 kWh in this example alone.

[Both payment choices](http://127.0.0.1:6006/?path=/story/components-household-settings--payment-discounts) start checked, as in the [national request](../src/national/request.ts). Show them only while a matching offer or the reference lists a discount. A filter can temporarily hide the controls without erasing edits. The calculation uses the same answers for both routines. It deducts listed discounts before export credits and shows the deduction separately in Calculations. [Direct debit alone](http://127.0.0.1:6006/?path=/story/components-household-settings--direct-debit-alone) earns neither discount here. The examples authorise no payments and establish no eligibility.

### Routine guidance

Name the plan beside the charging times. A household might choose the lowest yearly cost and overlook that the winter timer belongs to a different plan. Give the shared allowance in the charging instructions. Use an amber **Check first** note only when there is a concrete question for the retailer.

| Component | Try in Storybook | Behaviour |
| --- | --- | --- |
| [RoutineChoice](../site/ui/RoutineChoice.svelte) | [Balanced](http://127.0.0.1:6006/?path=/story/components-routine-choice--balanced), [Set and forget](http://127.0.0.1:6006/?path=/story/components-routine-choice--set-and-forget), [Maximise earnings](http://127.0.0.1:6006/?path=/story/components-routine-choice--maximise-earnings) or [Custom](http://127.0.0.1:6006/?path=/story/components-routine-choice--custom) | The native radio group keeps focus while the guidance changes. |
| [RoutineSummary](../site/ui/RoutineSummary.svelte) | [Different winter pick](http://127.0.0.1:6006/?path=/story/components-routine-summary--different-winter-pick), [summer tie](http://127.0.0.1:6006/?path=/story/components-routine-summary--winter-timers), [filtered comparison](http://127.0.0.1:6006/?path=/story/plan-comparison--quick-filters) or [disputed timer](http://127.0.0.1:6006/?path=/story/components-routine-summary--disputed-timer) | Present three facts and optional guidance in one polite live region. Use the worker’s picks and exact ties. For disputed hours, show the date, listed hours and physical room only. |
| [ChargingInstructions](../site/ui/ChargingInstructions.svelte) | [Paid top-up](http://127.0.0.1:6006/?path=/story/components-charging-instructions--paid-top-up), [midday only](http://127.0.0.1:6006/?path=/story/components-charging-instructions--midday-only) or [solar first](http://127.0.0.1:6006/?path=/story/components-charging-instructions--solar-first) | Use the [chosen grid refills](../site/ui/charging.ts) from the winter plan’s timeline. Show the free window first and identify paid charging explicitly. Leave out unused windows and physical openings. |
| [RetailerCheck](../site/ui/RetailerCheck.svelte) | [Stored solar](http://127.0.0.1:6006/?path=/story/components-retailer-check--stored-solar) or [disputed price](http://127.0.0.1:6006/?path=/story/components-retailer-check--disputed-price) | Name the rate or limit in doubt. Omit the note when there is no specific issue, as in [no scheduled sale](http://127.0.0.1:6006/?path=/story/components-routine-summary--no-scheduled-sale). |

The [isolated routine stories](../showcase/routines.ts) use prepared picks. In editable examples the picks come from the recalculated comparison. Ordinary examples model charging in the free window. The worker’s unknown permission field alone does not trigger a warning. Keep explicit restrictions and refusals in force. A preset never establishes permission.

### Review the three picks

Open [Solar and battery](http://127.0.0.1:6006/iframe.html?viewMode=story&id=plan-comparison--solar-and-battery) alongside the [Adelaide prototype](household.html). The existing story puts charging advice underneath the three picks. Compare it with the [planned strip and inline plan guidance](#comparison-layout). In the example, 10 kW of solar and 32 kWh of usable storage make the evening export price worth exploring.

- **Balanced** gives Sun Saver the lowest annual, summer and winter costs. Evening Boost comes close in summer with a conditional sale of 7.68 kWh of stored solar in the gold band.
- **Set and forget** leaves the boost visible. Skipping scheduled evening sales widens Sun Saver’s summer lead.
- **Maximise earnings** makes Evening Boost cheaper for the year. Sun Saver still leads in winter. Negative amounts are example credits. A preset never grants access.

The [two fictional plans](../showcase/solar.ts) have [complete illustrative price schedules](../showcase/rates.ts). The national engine and clock now read the same explicit schedules. Never fill gaps in real tariff evidence with these examples.

### Review the winter choice

1. Open [Winter](http://127.0.0.1:6006/iframe.html?viewMode=story&id=plan-comparison--winter) beside the [Adelaide prototype](household.html). The example home has a 32 kWh battery and no solar. With **Balanced**, Timed costs $4.57 per winter day. It uses the 5.2 kWh available at midday and buys another 3.66 kWh before dawn. The home takes its share of the free allowance first.
2. Expand **Timed**, star it and select **Set and forget**. The early charge disappears from the instructions and its listed rate stays visible. Timed rises to $5.23 and Steady leads at $5.13. The details stay open. **Maximise earnings** matches Balanced because there is no solar to sell. Turn on Shortlist and the summary shows only Timed. Clear filters to compare both again.
3. Open [Disputed timer](http://127.0.0.1:6006/iframe.html?viewMode=story&id=plan-comparison--disputed-timer). On 12 June the battery has room for 13.3 kWh between 11:00 and 14:00. The listing lacks a unit and conflicts with the free claim. Keep the hours and question visible. Withhold a price, saving and pick.
4. Repeat at phone width. Read the hours and retailer check before opening a row. Switch routines with the arrow keys. Try the [routine switch](http://127.0.0.1:6006/?path=/story/components-routine-choice--balanced) and [overnight timeline](http://127.0.0.1:6006/?path=/story/components-timeline--across-midnight) separately.

Show the summer tie explicitly using the exact comparison. With disputed hours alone, use the strip to explain the evidence gap and physical opportunity. Omit the picks.

### From prototype to components

| Prototype interaction | Svelte component | What to preserve |
| --- | --- | --- |
| Switch strategy in place | [RoutineChoice](../site/ui/RoutineChoice.svelte) | One native radio group, selected mark and visible focus. A preset never grants permission. |
| Scan the dark summary | [RoutineSummary](../site/ui/RoutineSummary.svelte) | Show three equal picks. Keep the action, alternative and any specific retailer question together on the relevant plan. Announce changes without moving focus. |
| Compare plans against one clock | [PlanTable](../site/ui/PlanTable.svelte) and [Timeline](../site/ui/Timeline.svelte) | Use the same scale for each row. Align Buy and Sell, using the [price legend](#price-bands). A gap says nothing about the price. Short bands can omit labels when space runs out. Keep exact hours and rates in text. |
| Star or expand a plan | [PlanRow](../site/ui/PlanRow.svelte) | Key by exact revision. Keep prices beside the plan on phones. Open the [plan guide](#expanded-plan-details) inline. Keep the calculations available on demand. |

The [story page](../showcase/Comparison.svelte) owns example copy, the home header and temporary selection state. [Preparation](../showcase/prepare.ts) uses synthetic cases for [solar](../showcase/solar.ts), [winter](../test/site/catalogue.ts), [quick filters, payment discounts and disputed hours](../test/fixtures/australia.ts). It prepares the fixed results before the stories load. [Editable examples](../showcase/savings.ts) also run the national comparison locally for changes to household usage, the current plan, routine, payment choices or filters. Keep the [production worker contract](../ARCHITECTURE.md#national-household-contract) during migration. No prototype scripts or archived offers enter either build.

**Component coverage** · Useful states include a long name, exact tie, small credit, filtered pin, withdrawal and invalid input. Check the [four homes](../test/plan-comparison.md#four-household-acceptance-cases) in the site. Review [expanded plan details](README.md#expanded-plan-details) there in context.

Record owner choices in [Decisions](../DECISIONS.md#frontend-and-identity), reusable guidance here and household flows in the [interaction guide](README.md). Link to live stories for component states. The [type comparison](typography.md) remains a dated decision aid.
