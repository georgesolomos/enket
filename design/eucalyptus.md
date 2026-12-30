# Eucalyptus · Enket comparison design

**Which plan suits my home in summer, in winter or across the year?** Give all three choices equal weight. Let people change a routine, see the matching plans together and check what might reverse the choice.

[Working examples](#component-showcase) · [Household journeys](../test/plan-comparison.md#four-household-acceptance-cases) · [Decisions](../DECISIONS.md#comparison-layout-and-sorting) · [Adelaide reference](README.md#historical-prototype)

## Comparison layout

The approved comparison runs in [Storybook](#component-showcase). The [settings row](../site/ui/ComparisonSettings.svelte) opens one panel at a time. Each panel keeps its inputs, validation and independent reset when another opens. On a phone the routines occupy two rows, the current plan spans the next row and all three picks remain side by side at ordinary text size.

| From top to bottom | Reuse | What the household sees |
| --- | --- | --- |
| Home and settings | [HouseholdSettings](../site/ui/HouseholdSettings.svelte), [SystemSettings](../site/ui/SystemSettings.svelte), [BatteryPreferences](../site/ui/BatteryPreferences.svelte) | Keep the home summary. Put the three expandable settings together in a compact row. Preserve the edited state and the full contents of each panel. |
| Routine and reference | [RoutineChoice](../site/ui/RoutineChoice.svelte), [CurrentPlan](../site/ui/CurrentPlan.svelte) | Keep Set and forget, Balanced, Maximise earnings and Custom readily accessible. Put a compact current-plan control alongside them. Open the existing lookup or bill editor from there. |
| Three picks | [RoutineSummary](../site/ui/RoutineSummary.svelte), [SavingsSummary](../site/ui/SavingsSummary.svelte), [saving calculations](../site/ui/savings.ts) | Give Annual, Summer and Winter equal space in one compact green strip. Name each plan, cost and period. Show its own difference from the reference when supported. Open Calculations to see all three differences for one alternative. |
| Quick filters | [PlanFilters](../site/ui/PlanFilters.svelte) | Put No required VPP, Free charging, Evening boost and Shortlist immediately above the table. Keep Clear and the count compact. No help text, settings, recommendations or warnings between the controls and the table. |
| Comparable rows | [PlanTable](../site/ui/PlanTable.svelte), [PlanRow](../site/ui/PlanRow.svelte), [PlanCosts](../site/ui/PlanCosts.svelte), [Timeline](../site/ui/Timeline.svelte) | Use sortable headings, one shared time axis, aligned Buy and Sell bands and the price key. Keep daily seasonal costs, annual total and the annual difference underneath that total. |
| Expanded plan | [PlanDetails](../site/ui/PlanDetails.svelte), [ChargingInstructions](../site/ui/ChargingInstructions.svelte), [RetailerCheck](../site/ui/RetailerCheck.svelte) | Let each pick open its matching plan. Put the timer, shared allowance, paid top-ups and specific retailer questions there. Keep disqualifying conditions visible on the row. Preserve Plan info and Calculations. |
| Below the table | [Cost by season](#cost-by-season) | Compare daily costs on one scale, then weigh a whole season’s price difference against switching twice. |

**Sorting.** Open on **Total cost**, cheapest annual estimate first. Select **Summer** or **Winter** for the lowest daily cost that season, or **Plan name** for A–Z. Select the same heading again to reverse direction. Use unrounded amounts, consistent ties and missing estimates last in either direction. Keep the chosen order across filters and household edits. Sorting leaves the picks, savings and selected pair unchanged. Keep previously saved files usable and prevent an old search from silently filtering results. Provide keyboard and touch targets and announce the active order.

**Current plan position.** The table follows the [worker’s matching order](../src/national/README.md#can-i-inspect-this-option-or-switch). Highlight the exact current revision in its sorted position. When filters exclude it, the compact selector shows Outside filters and keeps the reference available.

**Compare like periods.** In the table, Summer and Winter are typical daily costs. The [worker’s reference differences](../src/national/difference.ts) cover a season or the full year. Label those periods explicitly in the picks. Never subtract rounded daily figures or present a seasonal saving as a daily amount. Keep the annual choice independent of the two seasonal choices. Preserve close results, exact ties, reasons for missing prices and the advice to stay when the reference is cheaper.

## Component showcase

After [setup](../README.md#setup-and-checks), run `mise exec -- npm run storybook` and open [Quick filters](http://127.0.0.1:6006/?path=/story/plan-comparison--quick-filters). The [comparison story](../showcase/Comparison.svelte) uses fictional catalogues and the national calculation at a fixed instant. Start [without a current plan](http://127.0.0.1:6006/?path=/story/plan-comparison--without-current-plan) to compare costs alone. Select **Add my current plan**, choose **example**, then **Use Base**. The table keeps annual costs visible and adds the difference underneath. The production website remains separate.

### First visit

Open [Landing page → First visit](http://127.0.0.1:6006/?path=/story/examples-landing-page--first-visit). **Which electricity plan suits your home?** The introduction and rooftop illustration sit beside the [household form](../site/ui/HouseholdEntry.svelte) on desktop. On a phone, put the illustration after the form. Keep the privacy message in the same header as the comparison. Give households one action, **Compare plans**. No demo shortcut, bill, or account is needed.

Enter **5000** and answer both ownership questions. Start with both unselected. Preserve leading zeroes and focus the first invalid input. **Yes** reveals an optional size. Leave it blank for 10 kW solar or 32 kWh usable storage. **No** keeps the draft out of the comparison. **Change home** returns focus to the postcode and restores the draft. Resizing keeps the chosen [minimum percentage](#minimum-battery-charge). Hidden equipment filters do not narrow the results.

Try the [four household journeys](../test/plan-comparison.md#four-household-acceptance-cases). With solar alone, choose Base as the current plan. Export saves $586.09 a year. Set grid export to zero and Export costs $40.15 more. Without solar, inspect what the home uses in Free’s midday window. A battery can use the remaining allowance if the plan permits it.

The [landing story](../showcase/LandingPage.svelte) covers three fictional examples. Other postcodes get a preview coverage message. See the [control checks](../test/showcase/entry.spec.ts) and [combined flow](../test/showcase/landing.spec.ts).

### Network and town confirmation

**Which plans apply to my supply?** Keep the first visit short. **5000** goes straight to the comparison. Where the [catalogue asks for confirmation](../src/national/README.md#make-a-first-visit), replace the form with [one follow-up](../site/ui/SupplyChoice.svelte) and focus its heading. Keep the introduction beside it on desktop. On a phone, lead with the question and keep the illustration below the action.

- [Choose network](http://127.0.0.1:6006/?path=/story/examples-landing-page--choose-network) · **2113** has two distributors. Start with neither selected. The bill can help identify the distributor. Choose Ausgrid for TIMER, then use **Change home** and choose Endeavour for the same household. The first example distinguishes the January listing of 12:00–15:00 local from the conditional 11:00–14:00 window. The second shows Ordinary supply with no price because the listing lacks a unit.
- [Confirm town](http://127.0.0.1:6006/?path=/story/examples-landing-page--confirm-town) · **6725** lists only Horizon Power. Show the exact condition, **Town supply only**. Require the household to confirm it. Anyone unsure can check with the distributor or return to the form. In the confirmed example, moving 6 kWh to midday leaves the cost of the example day at $4.98 including supply and GST.

Both [limited examples](../showcase/SupplyExample.svelte) withhold yearly costs. Show the postcode and distributor in the comparison header. **Change home** restores the equipment draft and clears the supply answer. Returning to **5000** restores its own reference and shortlist. Check the [supply journeys](../test/showcase/supply.spec.ts) offline.

### Proposed coverage panel

**Should I correct my details or ask my retailer?** This proposal awaits owner review. Keep the [entry panel](../site/ui/HouseholdEntry.svelte) and privacy header. Show the postcode and **Fictional example** above a focused heading, one explanation, a gold-edged **What to check** box, and one **Change home** button. Keep the introduction and rooftop on the left at desktop width. On a phone, lead with the panel and put the rooftop below the button.

| Fictional supply | Heading and explanation | What to check |
| --- | --- | --- |
| 0872 · `unsupported` | **Enket doesn’t cover this postcode**. Retailers may still offer plans at your address. | Check the postcode for the supply address on your bill. If it’s 0872, ask your retailer about plans and rates for your home. |
| 2648 · `no-reviewed-plans` | **No reviewed plans for this network**. Enket lists **Essential Energy Standard** for 2648. Your retailer may have plans that aren’t in our catalogue. | Check the distributor on your bill. If the network is right, ask your retailer which plans and rates apply to your home. |

**Keep the home fixed.** Try 2648 with 10 kW solar and 32 kWh usable storage. The [fictional catalogue](../test/fixtures/australia.ts) asks for a network. Essential Energy Standard and Essential Energy each give the second message with their own exact name. Essential Energy Far West gives **Ordinary supply**, just like Endeavour in 2113. Keep that offer visible and explain the missing price unit. A household can check the rate with its retailer. Never suggest choosing a different network to see a price.

**After approval**

1. Extend the [landing story](../showcase/LandingPage.svelte) to admit 0872 and 2648. Keep malformed input, examples outside the preview such as 0800, and load failures separate. Follow the [route](../src/national/README.md#make-a-first-visit) before testing for a missing result. Only the two statuses above open the proposed panel. Use the returned distributor. Keep all three network choices unselected initially.
2. Reuse the entry follow-up for both messages. Hide previous offers, picks, and savings. **Change home** focuses the postcode, keeps the equipment draft including blank sizes, and clears the network. Correcting a network takes one extra **Compare plans** step but follows the existing supply flow.
3. Add a [story](../showcase/LandingPage.stories.ts) for each message. Check the [offline journey](../test/showcase/supply.spec.ts) across networks and back to Adelaide’s own shortlist, reference, and seasonal comparison. Keep the [preview boundary](../test/showcase/landing.spec.ts) and the [independent route expectations](../test/helpers/australian-journeys.ts). Verify keyboard and touch, focus, doubled text, fallback fonts, an unchanged URL, and no further requests.

### Household settings

Keep the four daily energy sliders in kWh and both seasonal solar adjustments. Only midday consumption varies by season. Count one overnight total, currently 4 kWh from midnight to 4 am. Review any change to the hours separately from changing the amount. Reset usage affects only usage and generation.

[Usage rates and Controlled load](../site/ui/TariffSelectors.svelte) sit below the sliders. **Any** preserves incomplete offers. Time of use and Single rate refer to purchases. **Unsure** keeps both circuit types visible. **Yes** withholds whole-home comparisons. Never use a separate hot water circuit for battery charging.

**How much of the free window is left for my battery?** In [Winter](http://127.0.0.1:6006/?path=/story/plan-comparison--winter), choose Set and forget and add Steady as the current plan. Open **Household settings**. At 18.8 kWh from 11 am to 3 pm, the 24 kWh allowance leaves 5.2 kWh for charging. Steady leads by $18.08 a year. Lower midday use to 14.8 kWh. The 9.2 kWh refill covers the evening and Timed’s lower overnight price puts it $63.33 ahead. Above 24 kWh the fictional plans lack an excess price. Keep the affected quantity and supported daily costs visible and withhold the yearly comparison.

### Payment discounts

Keep Pay on time and Use direct debit inside Household settings when a matching plan or the reference lists a discount. Both start selected. Preserve edits when temporarily hidden. Neither authorises payment or establishes eligibility. Keep listed rates unchanged.

In [Payment discounts](http://127.0.0.1:6006/?path=/story/plan-comparison--payment-discounts), clear Use direct debit. Discount moves from $10.81 less than Base to $9.89 more per year. Both are close and conditional on eligible stored solar. This example alone uses 9 kWh overnight.

### Minimum battery charge

Keep the 0–100% slider in 1% steps, the kWh readout and editable inverter, import and export limits in System settings. Protect 10% by default. Blank import means no specified connection limit. Zero means no imports. See [conversion and resize behaviour](../site/ui/system.ts).

**[Resize the battery](http://127.0.0.1:6006/?path=/story/components-system-settings--resize).** Choose 20% on 32 kWh, then try 13.5 kWh and return to 32 kWh. The minimum stays at 20% while the protected energy changes from 6.4 to 2.7 and back to 6.4 kWh. A deliberate 0% stays zero. Reset settings restores 10% and the example power limits without changing household use or the routine. See the [resize decision](../DECISIONS.md#tariff-schedules).

**Change just the minimum.** In [Against current](http://127.0.0.1:6006/?path=/story/plan-comparison--against-current), select Maximise earnings. Raise the minimum from 10% to 30%. This leaves less stored solar to sell after meeting household needs. Evening Boost’s summer sale falls from 15 to 9.28 kWh per day and its $209.64 yearly advantage over Sun Saver becomes a $14.89 disadvantage. The revised costs are close. Both estimates assume the stored solar qualifies.

**Can I fit the refill?** In [Winter](http://127.0.0.1:6006/?path=/story/plan-comparison--winter) on Balanced, enter 5 kW for grid import. Over 11 am–3 pm the connection can supply 20 kWh. The home uses 18.8 kWh, leaving 1.2 kWh for the battery despite a 24 kWh free allowance. Timed’s early paid top-up grows from 3.66 to 7.66 kWh. At 4 kW the winter demand alone exceeds the limit. Summer daily estimates remain visible. Clear the field to recover the yearly comparison. Try 4.7 kW with evening use of 20 kWh. Only Timed has a yearly estimate, so there is no supported yearly winner.

### Battery preferences

| Routine | Grid charging | Share of spare stored solar offered |
| --- | --- | --- |
| Set and forget | Free hours only | 0% |
| Balanced · default | When worthwhile | 50% |
| Maximise earnings | When worthwhile | 100% |
| [Custom](http://127.0.0.1:6006/?path=/story/components-battery-preferences--custom) | Household choice | 0–100% after household needs and reserve |

Choosing Custom opens the editor. Start with the current settings or return to the last custom draft after trying a preset. Reset to defaults restores Balanced and clears the draft. Both actions leave [Household settings](#household-settings) and [quick filters](#comparison-controls) alone. Without solar omit the sale share.

**Can I skip paid charging and still sell spare solar?** In [Against current](http://127.0.0.1:6006/?path=/story/plan-comparison--against-current), select **Maximise earnings**, then **Battery preferences → Free hours only**. The selection changes to **Custom**. The sale share stays at 100%. Evening Boost still models a conditional 15 kWh sale per summer day. Set the share to 25% for 3.84 kWh, or 0% to stop scheduled sales while retaining direct exports.

Choose **Never** to disable grid top-ups while retaining household use of free power. **Free hours only** rules out paid charging. **When worthwhile** considers both. These choices cannot establish permission. Preserve explicit refusals in older files, including paid-only charging.

### Comparison controls

Start all four quick filters off. Intersect active choices on exact plan versions. **No required VPP** excludes compulsory or assumed compulsory VPP membership and retailer control. Optional participation stays visible. **Free charging** finds listed windows independently of the routine. **Evening boost** finds listed export opportunities independently of whether the household sells. Offer **Shortlist** for starred versions. Omit inapplicable controls.

Clear restores the list without clearing stars, open rows, settings or the reference. If no plans match, remove picks and savings and offer a way back. Preserve missing prices and show why. A single priced offer among multiple matches cannot establish which is cheapest. A disputed timer alone cannot support a price or charging instruction.

### Cost by season

**Would I change plans for winter?** Open [Cost by season](http://127.0.0.1:6006/?path=/story/plan-comparison--cost-by-season) or scroll below the plan list after [First visit](#first-visit). Summer (October–March) sits above winter (April–September). Credits extend left of zero. Read the daily amounts beside the bars or by season with a screen reader.

The [chart](../site/ui/SeasonalCosts.svelte) follows the filters and table order. It needs at least two matching plans with comparable yearly estimates. The table keeps the remaining plans, any supported daily amounts, and the reasons for missing prices. A current plan outside the filters remains a reference in the comparison above.

In the fictional Adelaide home with 10 kW solar, 32 kWh usable storage, and Balanced, Export pays 10¢/kWh for direct solar. Its summer credits put it $343.13 ahead of Reward over the year. Reward costs $101.15 less than Export for April–September. That assumes the full winter at those rates. Can you qualify for Reward, avoid evening imports, and return to Export at the same rates in October? Weigh the fees and effort of both changes against the winter difference.

- **Change only grid export** in System settings from 10 kW to 1 kW. Reward now costs $75.04 less for the year. Export’s advantage for October–March is $23.32. At a zero limit, Reward leads both seasons.
- **Change only the sale share.** Start again on Balanced with Free charging and Evening boost selected. Reward and Discount are close at $27.99 apart for the year. Discount costs $31.06 less over summer. In Battery preferences, lower the share from 50% to 25%. Reward now leads both seasons. Check the stored sale and discount conditions separately.
- **Try a tie.** In [Winter](#review-the-winter-choice), Steady and Timed cost the same in summer. Switching away from Timed for that season adds no benefit. Skipping the paid top-up changes the winter and yearly choice.

The [note](../site/ui/seasonal.ts) compares the lowest yearly estimate with the next lowest, then each cheaper seasonal choice with the year-round plan. Those can be different pairs. Use the [exact differences](../src/national/README.md#is-it-worth-switching) even when daily amounts look identical. Keep savings against the current plan separate.

### Compare shortlisted plans

**Would I set an evening sale timer for Reward or sell directly on Export?** In [First visit](#first-visit), star Export and Reward. Turn on **Shortlist**, then choose **Compare shortlisted plans**. Only stars that match the other filters count. With fewer than two matches the action stays hidden.

- **Two plans** open head to head. The cheaper plan shows the difference for each whole period beside its estimate. Seasonal costs are daily. Look for a close result, a tie, or a change of leader.
- **Three or four plans** open together. Compare the lowest supported estimates in each period, including joint leaders. **Choose plans** lets you narrow the comparison without removing any stars.
- **Five or more matches** open the [picker](../site/ui/ShortlistChoice.svelte) first. Select two to four exact versions. Cancel leaves the previous selection intact. Selecting four disables the remaining choices until you deselect one.

The [comparison](../site/ui/ShortlistComparison.svelte) keeps the home, settings, and routine available. On a phone, swipe across two columns or use the arrows. The names stay visible while you scroll. Enlarged text can reduce the view to one column. If an edit filters out a version, restore the setting or change the selection. **Back to shortlist** restores the list, sort order, expanded details, and keyboard focus. A details link opens that exact plan. The [current plan](#current-plan) remains independent.

**Review the breakdown.** Open [Head to head](http://127.0.0.1:6006/?path=/story/plan-comparison--head-to-head) or [Four plans](http://127.0.0.1:6006/?path=/story/plan-comparison--four-plans). The [stories](../showcase/Comparison.stories.ts) use the same star and filter controls as the household. In the fictional example, Reward costs $430.01 before credits and Export costs $441.65. Export’s $754.53 in credits outweighs Reward’s $151.55 in credits and $248.20 in assumed rewards.

- **Yearly breakdown** separates supply and purchases from discounts, export credits, and rewards. Compare net costs after all deductions. A dash means no listed benefit. A known zero stays $0.00. A held year has no yearly breakdown.
- **Plan features** compares listed hours, limits, rates, and participation. **What you’d do** compares the routine that produced each estimate. Try Set and forget. Reward’s stored solar rate stays visible even when scheduled sales stop.
- Expand **Summer** or **Winter** to compare the same quantities on a typical day, including any charging timers. Keep permission checks separate from the modelled routine.

**Try one change.** Start at 5000 with solar and a battery, the example sizes, and Balanced. Compare EXPORT1@EME and REWARD1@EME from 1 December 2026. Use the [worker’s selected pair](../src/national/README.md#is-it-worth-switching) for every difference. The displayed credit of $312.88 and cost of $30.26 would give a gap one cent too large if added after rounding.

| Grid export | One plan all year | October–March | April–September |
| --- | --- | --- | --- |
| Default 10 kW | Export costs $343.13 less | Export costs $444.28 less | Reward costs $101.15 less |
| 0 kW | Reward costs $259.84 less | Reward costs $143.78 less | Reward costs $116.06 less |

With exports enabled, Export credits 39.72 kWh per summer day directly from the panels. Reward models a 10.81 kWh stored sale at 18:00–21:00 if eligible. At zero export both sales disappear. Reward still assumes an 80¢ reward on 85% of qualifying days without evening grid purchases. In both cases the winter refill is 2.19 kWh after household use, if permitted. Export’s window starts at 11:00 and Reward’s at noon. Both end at 15:00.

**Reset grid export and return to the shortlist.** Show all plans, star Managed, and reopen the comparison. Choose Export and Managed. Keep Export’s supported costs visible. Managed requires a virtual power plant and remote control. Its monthly allowance is unknown. Show the listed 4¢/kWh direct solar credit and ask what usage the allowance covers. Withhold Managed’s costs, a timer, and all pair differences. Conversely, choosing Managed as the current plan should withhold switch savings while leaving Export and Reward comparable to each other.

### Current plan

The selector opens [lookup by retailer, plan name or exact ID](../site/ui/PlanLookup.svelte), including suffixes, dates and versions outside filters. There is no general search box in the comparison list. Keep the current reference, retained versions and shortlist independent. Only explicit selection or removal changes the reference. Cancel returns focus to the opener.

### Household rates

The [bill editor](../site/ui/HouseholdRateEditor.svelte) accepts cents/kWh and dollars/day. Keep a missing export credit distinct from zero, preview local Buy and Sell periods and reject overlaps. Preserve the last valid reference. Manual rates supply no stored-sale rights. See [worked schedules](tariff-schedules.md) and [file compatibility](../site/README.md#what-stays-local).

### Savings against the current plan

**Would switching save enough to justify a second timer?** In [Winter](http://127.0.0.1:6006/?path=/story/plan-comparison--winter), choose **Add my current plan**, retailer **example**, then **Use Steady**. With **Balanced**, Timed saves $103.89 for the year. Summer costs are identical. All the saving comes from winter. Choose **Set and forget** to skip the paid top-up. Timed now costs $18.08 more for the year.

In [Quick filters](http://127.0.0.1:6006/?path=/story/plan-comparison--quick-filters), Export saves $412.57 for the year and $413.69 over October–March against Base. Its winter costs are $1.13 higher. Reward saves $100.02 over April–September. Open the winter pick to see Reward’s timer and conditions. These differences do not establish the cost or availability of switching twice.

Use [exact differences](../site/ui/savings.ts) for the same household and revision. Only an exact tie means Same cost. Show the direction of a close result. Explicitly say when staying costs less. Without a supported reference difference show available costs and withhold the saving.

### Expanded plan details

Keep Plan features and For this home beside the rates. Put version dates and exact identity in Plan info and numerical assumptions, discounts, losses and credits in Calculations. Keep the plan open through changes to the routine. Use a specific retailer question only when the answer can change the choice. In particular, distinguish a shared free allowance from permission to store or sell.

### Price legend and time axis

Use the [Eucalyptus styles](../site/ui/eucalyptus.css), locally bundled Nunito Sans, tabular digits and aligned prices. Keep units beside values. The [showcase preparation](../showcase/prepare.ts) copies the font’s copyright and OFL licence. Keep both with the locally bundled font. Check system fallback, focus, reduced motion, 320 px widths, doubled text and 44 px touch targets.

### Price bands

Read the [clock](../site/ui/Timeline.svelte) as prices at local times. **Buy** and **Sell** share an axis down the table. Colour helps people find cheap purchases and valuable exports across different plans. A change to how the battery runs can change costs while these rates stay fixed. Show charging times and quantities on the relevant plan.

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

## Comparison review checks

- **See the effect of a filter.** In [Quick filters](http://127.0.0.1:6006/?path=/story/plan-comparison--quick-filters), start with Base and Balanced. Free charging takes nine rows to six while all three picks stay the same. With annual cost ordering, the five priced rows can all stay put. Check that the changed match count is apparent without adding a line of copy. Clear, try Evening boost alone, then add Free charging. Four rows become two, Discount leads in summer and Reward in winter. Verify that the controls and the first timelines remain in view together as the rows change. Check all [16 combinations](../test/showcase/quick.spec.ts), the empty selection and clearing.
- **Compare seasons.** Check the [three picks](http://127.0.0.1:6006/?path=/story/plan-comparison--solar-and-battery), the [winter reversal and disputed timer](#review-the-winter-choice), a cheaper current plan outside the filters and an unavailable estimate. Open a pick and verify the timer belongs to that exact revision. A disputed free window still supplies no charging recommendation.
- **Preserve the home.** Change a [limit](../test/showcase/limits.spec.ts), [usage](../test/showcase/usage.spec.ts), [payment choice](../test/showcase/payments.spec.ts) and [routine](../test/showcase/preferences.spec.ts) independently. Collapse the panels, filter and sort. Verify the inputs, stars, expanded revisions and reference survive. Check the [lookup](../test/showcase/lookup.spec.ts) and [manual rates](../test/showcase/household.spec.ts) paths.
- **Review the complete layout.** Compare desktop and phone with settings open and closed. Check keyboard, touch, focus, accessible announcements, narrow screens, enlarged text and offline edits. Resolve layout regressions in the reusable components before building the site.

### Review the winter choice

1. Open [Winter](http://127.0.0.1:6006/iframe.html?viewMode=story&id=plan-comparison--winter) beside the [Adelaide prototype](household.html). The example home has a 32 kWh battery and no solar. With **Balanced**, Timed costs $4.57 per winter day. It uses the 5.2 kWh available at midday and buys another 3.66 kWh before dawn. The home takes its share of the free allowance first.
2. Open the **Winter** pick to expand **Timed**, star it and select **Set and forget**. The early charge disappears from the instructions and its listed rate stays visible. Timed rises to $5.23 and Steady leads at $5.13. The details stay open. **Maximise earnings** matches Balanced because there is no solar to sell. Turn on Shortlist and the summary shows only Timed. Clear filters to compare both again.
3. Open [Disputed timer](http://127.0.0.1:6006/iframe.html?viewMode=story&id=plan-comparison--disputed-timer). On 12 June the battery has room for 13.3 kWh between 11:00 and 14:00. The listing lacks a unit and conflicts with the free claim. Keep the hours and question visible. Withhold a price, saving and pick.
4. Repeat at phone width. Verify that a restriction is visible before opening the row, then check the timer and its conditions together. Switch routines with the arrow keys. Try the [routine switch](http://127.0.0.1:6006/?path=/story/components-routine-choice--balanced) and [overnight timeline](http://127.0.0.1:6006/?path=/story/components-timeline--across-midnight) separately.

**Further design question.** Would I still choose the plan if I earn its evening reward less often? Vary only the frequency for the exact revision with Free charging and Evening boost selected. Keep frequency, qualifying days and eligibility distinct. Review the control alongside [the affected plan](http://127.0.0.1:6006/?path=/story/components-plan-details--evening-reward).
