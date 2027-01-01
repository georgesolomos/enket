# Eucalyptus · Enket comparison design

**Which plan suits my home in summer, in winter, or across the year?** Give all
three choices equal weight. Let people change a routine, see the matching plans
together, and check what might reverse the choice.

[Working examples](#component-showcase) ·
[Household journeys](../test/plan-comparison.md#four-household-acceptance-cases)
· [Decisions](../DECISIONS.md#comparison-layout-and-sorting) ·
[Adelaide reference](prototype.md#try-the-historical-prototype)

## Day shift

Enket takes **en** from *energy* and **ket** from *market*, inspired by
Japanese shortenings. The diagonal of the **k** echoes the two steps across the
sun.

Use the [approved artwork](../site/ui/enket.svg) in the
[shared header](../site/ui/EnketHeader.svelte). The gold sun and cream
lettering sit on Eucalyptus ink. Keep the 404 × 100 proportions and the gap of
19 units between the sun and the lettering. The letterforms are drawn paths.
Nunito Sans remains the interface typeface.

For a small icon, use the sun alone on ink. For one colour on a light
background, use ink for both the sun and the lettering. Preserve the gaps
through the sun. Give the complete logo one accessible name, **Enket**.

## Comparison layout

The website and [Storybook](#component-showcase) share the
[comparison controls](../site/ui/ComparisonSettings.svelte). Open one settings
panel at a time. Each keeps its inputs, validation, and independent reset when
another opens. On a phone the routines occupy two rows, their settings stay
visible underneath, and all three picks remain side by side at ordinary text
size.

**Home and reference** — Keep household use, system limits, and the optional
current plan together by the home summary. Open the lookup or bill editor from
the current plan. See [HouseholdSettings](../site/ui/HouseholdSettings.svelte),
[SystemSettings](../site/ui/SystemSettings.svelte),
and [CurrentPlan](../site/ui/CurrentPlan.svelte).

**Battery routine** — Ask how the household wants to use its battery. Keep the
four choices above the live charging and sale settings. Open the editor
directly below them. Omit this group without storage. See
[RoutineChoice](../site/ui/RoutineChoice.svelte)
and [BatteryPreferences](../site/ui/BatteryPreferences.svelte).

**Three picks** — Give Annual, Summer, and Winter equal space in one compact
green strip. Align each price with its period heading on desktop and directly
below it on narrow screens. Keep the amount and unit together above the full
plan name. Show its own difference from the reference when supported. Open
Calculations to see all three differences for one alternative. See
[RoutineSummary](../site/ui/RoutineSummary.svelte),
[SavingsSummary](../site/ui/SavingsSummary.svelte),
and [saving calculations](../site/ui/savings.ts).

**Quick filters** — Put No required VPP, Free charging, Evening boost, and
Shortlist immediately above the table. Keep Clear and the count compact. No
help text, settings, recommendations, or warnings between the controls and the
table. See [PlanFilters](../site/ui/PlanFilters.svelte).

**Comparable rows** — Use sortable headings, one shared time axis, aligned Buy
and Sell bands, and the price key. Keep daily seasonal costs, annual total, and
the annual difference underneath that total. See
[PlanTable](../site/ui/PlanTable.svelte), [PlanRow](../site/ui/PlanRow.svelte),
[PlanCosts](../site/ui/PlanCosts.svelte),
and [Timeline](../site/ui/Timeline.svelte).

**Expanded plan** — Let each pick open its matching plan. Put the timer, shared
allowance, paid top-ups, and specific retailer questions there. Keep
disqualifying conditions visible on the row. Preserve Plan info and
Calculations. See [PlanDetails](../site/ui/PlanDetails.svelte),
[ChargingInstructions](../site/ui/ChargingInstructions.svelte),
and [RetailerCheck](../site/ui/RetailerCheck.svelte).

**Below the table** — Compare daily costs on one scale, then weigh a whole
season’s price difference against switching twice. See
[Cost by season](#cost-by-season).

### How does the household read the prices?

- The table shows typical daily costs for Summer and Winter. Each pick
  labels its [reference difference](../src/national/difference.ts) for
  the full season or year. Never subtract rounded daily figures.
  The annual choice is independent of both seasonal choices.
- Put the gap between the leading pair beside the picks. Keep it separate
  from savings against the current plan. Show exact ties, close results,
  reasons for missing amounts, and advice to stay when staying costs less.
- For a close pair, invite a change to winter midday use. In the
  [historical example](../audit/market/experience.md#choosing-between-two-close-estimates),
  one slider step changes the order. A credit on first visit needs a
  refund check. With a reference, keep that check in Calculations.
- Switching routines can turn a bill into a credit. Put the wrapping
  plan name on its own line so a sign or extra digit cannot move the
  price. Keep notes with the relevant pick. The
  [layout check](../test/site/conditions.spec.ts)
  switches routines offline at four widths.

### What changes when I sort or open a plan?

Open on **Total cost**, cheapest annual estimate first. **Summer** and
**Winter** sort by daily cost. **Plan name** sorts A–Z. A second selection
reverses the column. Support keyboard and touch, and announce the order.

Follow the
[worker’s order](../src/national/results.md#can-i-inspect-this-option-or-switch).
Use exact amounts, stable ties, and missing prices last in both directions.
Keep the sort after edits and filtering. Sorting cannot change the picks,
savings, or selected pair. Highlight the current revision in its sorted
position. When excluded, keep the reference and show **Outside filters**.

Click or tap the [summary row](../site/ui/PlanRow.svelte), including its
timeline, prices, and empty space, to toggle details. Keep the arrow by
the final word of the name. The name button reports the expanded state
and supports keyboard use. **Close** returns focus to that button.

The star only changes the shortlist. Text selection and controls inside
the panel leave the row open. Other open plans stay open. Distinguish
namesakes by retailer, ID, and version across picks, stars, and the
return from the shortlist.

## Component showcase

After [setup](../README.md#setup-and-checks), run
`mise exec -- npm run storybook` and open
[Quick filters](http://127.0.0.1:6006/?path=/story/plan-comparison--quick-filters).
The [comparison story](../showcase/Comparison.svelte) uses fictional catalogues
and the national calculation at a fixed instant. Start
[without a current plan](http://127.0.0.1:6006/?path=/story/plan-comparison--without-current-plan)
to compare costs alone. Select **Add my current plan**, choose **example**,
then **Use Base**. The table keeps annual costs visible and adds the difference
underneath. The production website remains separate.

### First visit

Open
[Landing page → First visit](http://127.0.0.1:6006/?path=/story/examples-landing-page--first-visit).
**Which electricity plan suits your home?** The introduction and rooftop
illustration sit beside the [household form](../site/ui/HouseholdEntry.svelte)
on desktop. On a phone, put the illustration after the form. The entry header
says “Your details are never sent to us”. Below the form, explain that Enket
compares plans on the device and keeps the postcode, equipment details, and
electricity usage off the server. Give households one action, **Compare
plans**. No demo shortcut, bill, or account is needed.

Enter **5000** and answer both ownership questions. Start with both unselected.
Preserve leading zeroes and focus the first invalid input. **Yes** reveals an
optional size. Leave it blank for 10 kW solar or 32 kWh usable storage. **No**
keeps the draft out of the comparison. **Change home** returns focus to the
postcode and restores the draft. Resizing keeps the chosen
[minimum percentage](#minimum-battery-charge). Hidden equipment filters do not
narrow the results.

On the [website](../DECISIONS.md#bookmark-a-home), tell households beside
**Compare plans** which three values the link contains and that their browser
may save or sync it. Explain separately that the server sees which regional
plan file they download. While a valid bookmark loads, show **Checking for
plans…**
in place of the entry form. Open the comparison or its supply question.
**Change home** restores those sizes for editing and clears the link
until the next submission. Storybook keeps its story address.

Try the
[four household journeys](../test/plan-comparison.md#four-household-acceptance-cases).
With solar alone, choose Base as the current plan. Export saves $586.09 a year.
Set grid export to zero and Export costs $40.15 more. Without solar, inspect
what the home uses in Free’s midday window. A battery can use the remaining
allowance if the plan permits it.

The [landing story](../showcase/LandingPage.svelte) covers five fictional
postcodes. Other postcodes, such as 0800, get a message about the limits of
this preview. See the [control checks](../test/showcase/entry.spec.ts) and
[combined flow](../test/showcase/landing.spec.ts).

### Network and town confirmation

**Which plans apply to my supply?** Keep the first visit short. **5000** goes
straight to the comparison. Where the
[catalogue asks for confirmation](../src/national/README.md#make-a-first-visit),
replace the form with [one follow-up](../site/ui/SupplyChoice.svelte) and focus
its heading. Keep the introduction beside it on desktop. On a phone, lead with
the question and keep the illustration below the action.

- [Choose network](http://127.0.0.1:6006/?path=/story/examples-landing-page--choose-network)
  · **2113** has two distributors. Start with neither selected. The bill can
  help identify the distributor. Choose Ausgrid for TIMER, then use **Change
  home** and choose Endeavour for the same household. The first example
  distinguishes the January listing of 12:00–15:00 local from the conditional
  11:00–14:00 window. The second shows Ordinary supply with no price because
  the listing lacks a unit.
- [Confirm town](http://127.0.0.1:6006/?path=/story/examples-landing-page--confirm-town)
  · **6725** lists only Horizon Power. Show the exact condition, **Town supply
  only**. Require the household to confirm it. Anyone unsure can check with the
  distributor or return to the form. In the confirmed example, moving 6 kWh to
  midday leaves the cost of the example day at $4.98 including supply and GST.

While checking plans, keep the submitted answer visible and disable it along
with **Compare plans**. **Change home** cancels the lookup so a late reply
cannot replace a new comparison.

Both [limited examples](../site/LimitedPlans.svelte) withhold yearly costs.
Show the postcode and distributor in the comparison header. **Change home**
restores the equipment draft and clears the supply answer. Returning to
**5000** restores its own reference and shortlist. Check the
[supply journeys](../test/showcase/supply.spec.ts) offline.

### Coverage panel

**Should I correct my details or ask my retailer?** The
[coverage panel](../site/ui/CoveragePanel.svelte) focuses the heading and gives
one bill check. A gap in Enket’s catalogue says nothing about how many plans a
retailer sells.

- [Unsupported postcode](http://127.0.0.1:6006/?path=/story/examples-landing-page--unsupported-postcode)
  · **0872** is a valid four-digit entry. Check the postcode for the supply
  address on the bill. If it’s right, ask the retailer about plans and rates
  for the home.
- [No reviewed plans](http://127.0.0.1:6006/?path=/story/examples-landing-page--no-reviewed-plans)
  · **2648** lists Essential Energy Standard. Enket has no reviewed plans for
  this network here. Check the distributor on the bill before asking the
  retailer which plans apply.

**Keep the home fixed.** Try 2648 with 10 kW solar and 32 kWh usable storage.
The [fictional catalogue](../test/fixtures/australia.ts) lists three choices.
Essential Energy Standard and Essential Energy each give the second message
with their own exact name. Essential Energy Far West gives **Ordinary supply**,
just like Endeavour in 2113. Keep the offer visible and explain the missing
price unit. Never suggest choosing a different network to see a price.

**Change home** focuses the postcode, keeps the equipment draft including blank
sizes, and clears the network. Use **Compare plans** again to correct a
network. On a phone the action comes before the rooftop. On desktop the
introduction stays beside the panel. The
[offline journey](../test/showcase/supply.spec.ts) returns to Adelaide’s own
shortlist, reference, and seasonal comparison.

### Update recovery

**Can I still compare plans, and how old are the rates?** The owner approved
two states for the same **5000** home with 10 kW solar and 32 kWh usable
storage. In the second story, a verified catalogue for that supply is already
in memory.

Open
[First load failure](http://127.0.0.1:6006/?path=/story/examples-landing-page--first-load-failure).
Retry shows six time-of-use offers from the nine Adelaide examples. In
[Missing supply file](http://127.0.0.1:6006/?path=/story/examples-landing-page--missing-supply-file),
the same household moves to 2113 and confirms Ausgrid. Retry goes straight to
TIMER.
[Check clock](http://127.0.0.1:6006/?path=/story/examples-landing-page--check-clock)
holds the comparison at a fixed instant before the catalogue was generated.

**Try again before comparing.** No compatible plans have loaded. Replace the
entry form with a panel headed **We couldn’t load the plans**. Show the
postcode and any confirmed supply. “We’ve kept your answers on this page. Check
your connection and try again.” Put **Try again** above **Change home**. Keep
both before the rooftop on a phone. Show no picks or invented age.

**Keep comparing offline.** A fresh local calculation succeeds for this supply.
Above the home settings, show **We couldn’t update the plans** and **Catalogue
is 1 day and 4 hours old**. “You can still compare offline. Check rates and
availability with the retailer before switching.” Include **Catalogue
details**. Put **Try again** on the right on desktop and below the message on a
phone. Keep the controls and picks usable.

**What could change the choice?** In
[Failed refresh](http://127.0.0.1:6006/?path=/story/examples-landing-page--failed-refresh),
Export still leads for the year and summer, and Reward for winter. Shortlist
both and choose Base as the current plan. Retry keeps both stars and the
reference. In
[Offline solar](http://127.0.0.1:6006/?path=/story/examples-landing-page--offline-solar),
choose Base and set grid export to zero. Export goes from $586.09 cheaper to
$40.15 dearer per year. The first retry fails and the second succeeds. Both
keep the zero limit. The household can test that limit offline, but it cannot
check for a later withdrawal until an update succeeds.

**How old is the evidence?** The fictional catalogue was generated at 00:00 UTC
on 28 December 2026. At 04:00 UTC the next day it is 28 hours old. Keep the
[age](../src/national/README.md#what-happens-if-an-update-stalls) visible after
retry. In **Catalogue details**, identify the edition, generation time, and
each plan’s source age and failed checks. The
[older catalogue](http://127.0.0.1:6006/?path=/story/examples-landing-page--older-catalogue)
still compares after seven days. A
[failed download](../site/ui/CatalogueNotice.svelte) gets its own warning. If
the device clock predates the catalogue, ask the household to check the clock
and withhold age and picks.

**What should retry keep?** Retry with the latest edits and exact supply
answer. Announce progress and the outcome. Focus the panel heading on first
failure and the comparison heading on success. When offline results remain
usable, focus the notice so Tab reaches **Catalogue details**, then **Try
again**. Keep focus in place during offline edits. On success, clear the
failure message, keep the catalogue age, and apply verified withdrawals
immediately. Preserve the draft, reference, and shortlist for the same supply.
**Change home** restores the draft and clears the supply answer. Ignore late
replies after a move or edit.

**Check the supply before showing a result.** After a download or verification
failure, ask the [same session](../src/static.ts) to compare the current
request without refreshing. Use only its matching result. Moving from 5000 to
2113 can require a network choice, then a file for Ausgrid. If that file is
unavailable, show retry for that supply. Never reuse Adelaide’s picks or infer
a [coverage gap](#coverage-panel) from a missing file. Keep confirmed gaps,
missing rates, invalid input, and calculation failures distinct. Closing the
session loses its catalogue.

### Household settings

Keep the four daily energy sliders in kWh and both seasonal solar adjustments.
On [mapped supplies](../audit/market/whole-day.md), name the region and
include all 24 hours in the daily averages. Midday has separate summer and
winter controls. Evening and overnight each have one year-round control.
Explain that the other hours keep the regional estimates. Reset usage
restores local demand and generation. Keep edits for the same confirmed
supply during this visit. Fictional journeys retain their fixed example.

The home summary shows **No controlled load** by default. Select it to open
Household settings and focus the current
[Controlled load](../site/ui/ControlledLoad.svelte) answer below the sliders.
Prompt households to look for a controlled load charge on their bill, such as
off-peak hot water.

**Yes** withholds whole-home comparisons. **No** keeps a separate-circuit offer
visible when it matches the usage filter, but excludes it from picks. Never use
a separate hot water circuit for battery charging.

**How much of the free window is left for my battery?** In
[Winter](http://127.0.0.1:6006/?path=/story/plan-comparison--winter), choose
Set and forget and add Steady as the current plan. Open **Household settings**.
At 18.8 kWh from 11 am to 3 pm, the 24 kWh allowance leaves 5.2 kWh for
charging. Steady leads by $18.08 a year. Lower midday use to 14.8 kWh. The 9.2
kWh refill covers the evening and Timed’s lower overnight price puts it $63.33
ahead. Above 24 kWh the fictional plans lack an excess price. Keep the affected
quantity and supported daily costs visible and withhold the yearly comparison.

### Usage rates

The [rate menu](../site/ui/RateFilter.svelte) sits beside the plan count,
leaving the four quick filters in two rows on phones with both systems. Start
with **All rates**, including plans with incomplete purchase terms. **Time of
use** and **Single rate** narrow the list to the selected purchase rate type.
Changing this filter leaves the household’s Edited badge alone. **Clear** and
**Show all plans** reset the rate menu and quick filters together, preserving
stars and household edits.

The [shortlist comparison](#compare-shortlisted-plans) keeps the same rate menu
beside its heading. Restore **All rates** to see a filtered pair again. Limited
supply pages without these controls keep every rate type visible.

### Payment discounts

Keep Pay on time and Use direct debit inside Household settings when a matching
plan or the reference lists a discount. Both start selected. Preserve edits
when temporarily hidden. Neither authorises payment or establishes eligibility.
Keep listed rates unchanged.

In
[Payment discounts](http://127.0.0.1:6006/?path=/story/plan-comparison--payment-discounts),
clear Use direct debit. Discount moves from $10.81 less than Base to $9.89 more
per year. Both are close and conditional on eligible stored solar. This example
alone uses 9 kWh overnight.

### Minimum battery charge

Keep the 0–100% slider in 1% steps, the kWh readout, and editable inverter,
import and export limits in System settings. Protect 10% by default. Blank
import means no specified connection limit. Zero means no imports. See
[conversion and resize behaviour](../site/ui/system.ts).

**[Resize the battery](http://127.0.0.1:6006/?path=/story/components-system-settings--resize).**
Choose 20% on 32 kWh, then try 13.5 kWh and return to 32 kWh. The minimum stays
at 20% while the protected energy changes from 6.4 to 2.7 and back to 6.4 kWh.
A deliberate 0% stays zero. Reset settings restores 10% and the example power
limits without changing household use or the routine. See the
[resize decision](../DECISIONS.md#tariff-schedules).

**Change just the minimum.** In
[Against current](http://127.0.0.1:6006/?path=/story/plan-comparison--against-current),
select Maximise earnings. Raise the minimum from 10% to 30%. This leaves less
stored solar to sell after meeting household needs. Evening Boost’s summer sale
falls from 15 to 9.28 kWh per day and its $209.64 yearly advantage over Sun
Saver becomes a $14.89 disadvantage. The revised costs are close. Both
estimates assume the stored solar qualifies.

**Can I fit the refill?** In
[Winter](http://127.0.0.1:6006/?path=/story/plan-comparison--winter) on
Balanced, enter 5 kW for grid import. Over 11 am–3 pm the connection can supply
20 kWh. The home uses 18.8 kWh, leaving 1.2 kWh for the battery despite a 24
kWh free allowance. Timed’s early paid top-up grows from 3.66 to 7.66 kWh. At 4
kW the winter demand alone exceeds the limit. Summer daily estimates remain
visible. Clear the field to recover the yearly comparison. Try 4.7 kW with
evening use of 20 kWh. Only Timed has a yearly estimate, so there is no
supported yearly winner.

### Battery preferences

| Routine | Grid charging | Share of spare stored solar offered |
| --- | --- | --- |
| Set and forget | Free hours only | 0% |
| Balanced · default | When worthwhile | 50% |
| Maximise earnings | When worthwhile | 100% |
| [Custom](http://127.0.0.1:6006/?path=/story/components-battery-preferences--custom) | Household choice | 0–100% after household needs and reserve |

**Can the same battery favour a different plan?** Try
[Battery routines](http://127.0.0.1:6006/?path=/story/plan-comparison--battery-routines).
This fictional shortlist holds the Adelaide home, 10 kW of solar, and 32 kWh of
storage fixed. Set and forget favours Base ($99.69 a year). Balanced favours
Reward ($30.26 a year), a close estimate. Allowing up to 100% instead of 50%
with Maximise earnings puts Discount first ($157.62 in annual credit). Check
the evening sale terms and payment conditions. Export still leads the full list
under all three presets.

**Adjust preferences** opens the settings under the presets. The summary shows
what the comparison may try. System limits, household needs, and plan terms can
reduce the actual sale. Without solar omit the sale share. Keep warnings about
idle batteries and blocked exports separate from the selected preferences.

Editing either setting selects Custom. Choosing Custom opens the editor with
the current settings or restores the last custom draft after trying a preset.
Reset to defaults restores Balanced and clears the draft. Both actions leave
[Household settings](#household-settings) and
[quick filters](#comparison-controls) alone.

**Can I skip paid charging and still sell spare solar?** In
[Against current](http://127.0.0.1:6006/?path=/story/plan-comparison--against-current),
select **Maximise earnings**, then **Adjust preferences → Free hours only**.
The selection changes to **Custom**. The sale share stays at 100%. Evening
Boost still models a conditional 15 kWh sale per summer day. Set the share to
25% for 3.84 kWh, or 0% to stop scheduled sales while retaining direct exports.

Choose **Never** to disable grid top-ups while retaining household use of free
power. **Free hours only** rules out paid charging. **When worthwhile**
considers both. These choices cannot establish permission.

### Comparison controls

If only limited examples remain, hide the rate menu and all four quick
filters. Ignore their values while preserving the saved settings, exact
reference, stars, and charging choices for that supply.

Start all four quick filters off. Intersect active choices on exact plan
versions. **No required VPP** excludes compulsory or assumed compulsory VPP
membership and retailer control. Optional participation stays visible. **Free
charging** finds listed windows independently of the routine. **Evening boost**
finds listed export opportunities independently of whether the household sells.
Offer **Shortlist** for starred versions. Omit inapplicable controls.

Clear restores the list without clearing stars, open rows, settings, or the
reference. If no plans match, remove picks and savings and offer a way back.
Preserve missing prices and show why. A single priced offer among multiple
matches cannot establish which is cheapest. A disputed timer alone cannot
support a price or charging instruction.

### Cost by season

**Would I change plans for winter?** Open
[Cost by season](http://127.0.0.1:6006/?path=/story/plan-comparison--cost-by-season)
or scroll below the plan list after [First visit](#first-visit). Summer
(October–March) sits above winter (April–September). Credits extend left of
zero. Read the daily amounts beside the bars or by season with a screen reader.

The [chart](../site/ui/SeasonalCosts.svelte) follows the filters and table
order. It needs at least two matching plans with comparable yearly estimates.
The table keeps the remaining plans, any supported daily amounts, and the
reasons for missing prices. A current plan outside the filters remains a
reference in the comparison above.

In the fictional Adelaide home with 10 kW solar, 32 kWh usable storage, and
Balanced, Export pays 10¢/kWh for direct solar. Its summer credits put it
$343.13 ahead of Reward over the year. Reward costs $101.15 less than Export
for April–September. That assumes the full winter at those rates. Can you
qualify for Reward, avoid evening imports, and return to Export at the same
rates in October? Weigh the fees and effort of both changes against the winter
difference.

- **Change only grid export** in System settings from 10 kW to 1 kW. Reward now
  costs $75.04 less for the year. Export’s advantage for October–March is
  $23.32. At a zero limit, Reward leads both seasons.
- **Change only the sale share.** Start again on Balanced with Free charging
  and Evening boost selected. Reward and Discount are close at $27.99 apart for
  the year. Discount costs $31.06 less over summer. Under **Adjust
  preferences**, lower the share from 50% to 25%. Reward now leads both
  seasons. Check the stored sale and discount conditions separately.
- **Try a tie.** In [Winter](#review-the-winter-choice), Steady and Timed cost
  the same in summer. Switching away from Timed for that season adds no
  benefit. Skipping the paid top-up changes the winter and yearly choice.

The [note](../site/ui/seasonal.ts) compares the lowest yearly estimate with the
next lowest, then each cheaper seasonal choice with the year-round plan. Those
can be different pairs. Use the
[exact differences](../src/national/results.md#is-it-worth-switching) even when
daily amounts look identical. Keep savings against the current plan separate.

### Compare shortlisted plans

**Would I set an evening sale timer for Reward or sell directly on Export?** In
[First visit](#first-visit), star Export and Reward. Turn on **Shortlist**,
then choose **Compare shortlisted plans**. Only stars that match the other
filters count. With fewer than two matches the action stays hidden.

- **Two plans** open head to head. The cheaper plan shows the difference for
  each whole period beside its estimate. Seasonal costs are daily. Look for a
  close result, a tie, or a change of leader.
- **Three or four plans** open together. Compare the lowest supported estimates
  in each period, including joint leaders. **Choose plans** lets you narrow the
  comparison without removing any stars.
- **Five or more matches** open the [picker](../site/ui/ShortlistChoice.svelte)
  first. Select two to four exact versions. Cancel leaves the previous
  selection intact. Selecting four disables the remaining choices until you
  deselect one.

The [comparison](../site/ui/ShortlistComparison.svelte) keeps the home,
settings, and routine available. Keep focus on the selected comparison heading
while the worker checks the exact versions. Show progress until the matching
result arrives. On a phone, swipe across two columns or use the arrows. The
names stay visible while you scroll. Enlarged text can reduce the view to one
column. If an edit filters out a version, restore the setting or change the
selection. Reopening the table starts with the first columns in view. **Back to
shortlist** restores the list, sort order, expanded details, and keyboard
focus. A details link opens that exact plan. The [current plan](#current-plan)
remains independent.

**Review the breakdown.** Open
[Head to head](http://127.0.0.1:6006/?path=/story/plan-comparison--head-to-head)
or
[Four plans](http://127.0.0.1:6006/?path=/story/plan-comparison--four-plans).
The [stories](../showcase/Comparison.stories.ts) use the same star and filter
controls as the household. In the fictional example, Reward costs $430.01
before credits and Export costs $441.65. Export’s $754.53 in credits outweighs
Reward’s $151.55 in credits and $248.20 in assumed rewards.

- **Yearly breakdown** separates supply and purchases from discounts, export
  credits, and rewards. Compare net costs after all deductions. A dash means no
  listed benefit. A known zero stays $0.00. A held year has no yearly
  breakdown.
- **Plan features** compares listed hours, limits, rates, and participation.
  **What you’d do** compares the routine that produced each estimate. Try Set
  and forget. Reward’s stored solar rate stays visible even when scheduled
  sales stop.
- Expand **Summer** or **Winter** to compare the same quantities on a typical
  day, including any charging timers. Keep permission checks separate from the
  modelled routine.

**Try one change.** Start at 5000 with solar and a battery, the example sizes,
and Balanced. Compare EXPORT1@EME and REWARD1@EME from 1 December 2026. Use the
[worker’s selected pair](../src/national/results.md#is-it-worth-switching) for
every difference. The displayed credit of $312.88 and cost of $30.26 would give
a gap one cent too large if added after rounding.

| Grid export | One plan all year | October–March | April–September |
| --- | --- | --- | --- |
| Default 10 kW | Export costs $343.13 less | Export costs $444.28 less | Reward costs $101.15 less |
| 0 kW | Reward costs $259.84 less | Reward costs $143.78 less | Reward costs $116.06 less |

With exports enabled, Export credits 39.72 kWh per summer day directly from the
panels. Reward models an eligible stored sale at 18:00–21:00 averaging **10.81
kWh per summer day and 0.78 kWh per winter day**. At zero export both plans
stop selling. Reward still assumes an 80¢ reward on 85% of qualifying days
without evening grid purchases. In both cases the winter refill is 2.19 kWh
after household use, if permitted. Export’s window starts at 11:00 and Reward’s
at noon. Both end at 15:00.

**Reset grid export and return to the shortlist.** Clear the shortlist filter,
keep **All rates**, star Managed, and reopen the shortlist comparison. Choose
Export and Managed. Keep Export’s supported costs visible. Managed requires a
virtual power plant and remote control. Its monthly allowance is unknown. Show
the listed 4¢/kWh direct solar credit and ask what usage the allowance covers.
Withhold Managed’s costs, a timer, and all pair differences. Conversely,
choosing Managed as the current plan should withhold switch savings while
leaving Export and Reward comparable to each other.

### Current plan

The selector opens
[lookup by retailer, plan name, or exact ID](../site/ui/PlanLookup.svelte),
including suffixes, dates, and versions outside filters. There is no general
search box in the comparison list. Keep the current reference, retained
versions and shortlist independent. Only explicit selection or removal changes
the reference. Cancel returns focus to the opener.

### Household rates

The [bill editor](../site/ui/HouseholdRateEditor.svelte) accepts cents/kWh and
dollars/day. Include GST in supply and buy rates. The
[worker](../src/national/manual.ts) uses these prices as entered. Keep a
missing export credit distinct from zero, preview local Buy and Sell periods,
and reject overlaps. On **Done** or submit, focus the invalid time, rate,
allowance choice, or cap field and associate the explanation with it. Changing
a free window to a paid rate clears **No cap**. Keep a deliberate paid tier.
Returning to free hours requires an allowance. Preserve the last valid
reference. Manual rates supply no stored-sale rights. See
[worked schedules](tariff-schedules.md).

**Would I stay on my bill rates?** Try 5000 with neither solar nor a battery.
Entering $1/day and 17¢/kWh from the before-GST column makes staying look
$89.98 cheaper than Discount for the year. Use the same fictional bill’s
inclusive rates of $1.10/day and 18.7¢/kWh and Discount leads by $91.85. The
entry reminder leaves the [catalogue labels](#price-bands) unchanged.

### Savings against the current plan

**Would switching save enough to justify a second timer?** In
[Winter](http://127.0.0.1:6006/?path=/story/plan-comparison--winter), choose
**Add my current plan**, retailer **example**, then **Use Steady**. With
**Balanced**, Timed saves $103.89 for the year. Summer costs are identical. All
the saving comes from winter. Choose **Set and forget** to skip the paid
top-up. Timed now costs $18.08 more for the year.

In
[Quick filters](http://127.0.0.1:6006/?path=/story/plan-comparison--quick-filters),
Export saves $412.57 for the year and $413.69 over October–March against Base.
Its winter costs are $1.13 higher. Reward saves $100.02 over April–September.
Open the winter pick to see Reward’s timer and conditions. These differences do
not establish the cost or availability of switching twice.

Use [exact differences](../site/ui/savings.ts) for the same household and
revision. Only an exact tie means Same cost. Show the direction of a close
result. Explicitly say when staying costs less. Without a supported reference
difference show available costs and withhold the saving.

### Expanded plan details

Storybook uses [example descriptions](../showcase/plan-guide.ts). The website
follows the [plan summary decision](../DECISIONS.md#expanded-plan-summaries).
For example, if the main offer is a free midday window, the key condition might
be that the home and battery share a 24 kWh daily allowance. If the same plan
also offers an evening export boost, check which benefit matters for a home
that cannot export.

Keep the [catalogue notice](../site/ui/CatalogueNotice.svelte) above the
shortlist and limited comparisons. Show the address, meter, and network tariff
caveat once there. Keep genuine restrictions such as a closed offer, a required
VPP, or a declined action visible beside the plan. Leave the status area empty
when there is no status to show. The
[2040 example](../audit/market/preview.md#evening-exports-in-2040) shows how a
published credit becomes practical advice. Display the sale window and price in
ordinary text. Use **Check first** for a specific unknown that affects the
estimate, such as the price above a shared allowance. A modelled sale alone
never triggers a retailer question.

Keep Plan features and For this home beside the rates. Show offer-specific
conditions directly in Plan features and in the shortlist. Put the review date,
version dates, identity, and relevant permissions in Plan info. Put numerical
assumptions, discounts, losses, and credits in Calculations. Keep the plan open
through changes to the routine. Use a specific retailer question only when the
answer can change the choice. In particular, distinguish a shared free
allowance from permission to store or sell.

Open Reward from **Winter** in the
[shortlist example](#compare-shortlisted-plans). The charging instruction
covers winter. The [sale note](../site/ui/details.ts) names the season for each
supported stored sale. Check both daily averages against **Calculations**.
Choose **Set and forget** to remove the sale instructions while keeping the
listed rate visible.

#### Main offer and Key condition

In **Catalogue details**, duplicate plan names include the retailer, exact plan
ID, and version date. Equipment requirements are separate from choices you
declined. A stored sale requirement alone does not specify the source of the
energy. Check any payment conditions even if only the direct debit discount
applies.

[The offer guide](../site/offers.ts) describes the exact row. It ignores names,
retailer identities, and neighbouring versions. Its priority is the action the
household may need to arrange. It does not estimate which feature is worth the
most.

1. Start with a stored sale used on a priced day, with its daily tier, local
   hours, and subsequent rate. Otherwise show a positive direct credit used by
   this home and the hours it covers. Both need solar, export capacity, and
   reviewed credit dates.
2. Next show a reward reflected in the day’s estimate, with the evening
   purchase condition, then a payment discount reflected in that estimate, with
   the payment terms.
3. Otherwise show reviewed free hours with their shared allowance and excess
   rate. State which limit or rate is unknown. Leave unsupported summaries out.
   A blocked or inactive version gets no promoted benefit. Keep restrictions,
   eligibility checks, and unresolved prices separate.

In the [fictional examples](../test/site/offers.test.ts), the Reward tier pays
15¢ for the first 2 kWh daily and Discount pays 30¢. Limiting export to 1 kW
leaves Reward’s stored sale useful. At zero, its daily reward for avoiding
evening purchases becomes the relevant condition. Export falls back to its free
window. A single repeating local tier can support the same explanation.
Variable schedules need dated examples.

[Clock bands](../site/ui/household.ts) retain both sources for the shortlist.
The [timeline](../site/ui/clock.ts) shows matching export rates once. In the
[shared limit example](../test/site/scheduled.spec.ts), direct and stored solar
together earn 27¢/kWh for the first 5 kWh from 17:00 to 21:00, then 6¢/kWh. The
battery has no second allowance. Check the window beside each allowance. A
household-only window cannot establish a battery refill.

In the [scheduled example](../test/site/scheduled.test.ts), both offers pay 12¢
for direct solar at 09:00–15:00 and 4¢ otherwise. At 25% winter generation,
only the uncapped 11:00–15:00 window supports a yearly estimate. The second
plan’s allowance is unknown. No household preference establishes permission.
[Dated examples](../site/LimitedOffer.svelte) distinguish listed hours from
conditional ones on the comparison date and the January and June examples. Each
date outside the revision stays unavailable. The disputed 3062 opening has 13.3
kWh of room in June with storage alone, without a usable tariff or instruction
to charge.

### Price legend and time axis

Use the [Eucalyptus styles](../site/ui/eucalyptus.css), locally bundled Nunito
Sans, tabular digits, and aligned prices. Keep units beside values. The
[showcase preparation](../showcase/prepare.ts) copies the font’s copyright and
OFL licence. Keep both with the locally bundled font. Check system fallback,
focus, reduced motion, 320 px widths, doubled text, and 44 px touch targets.

### Price bands

Read the [clock](../site/ui/Timeline.svelte) as prices at local times. **Buy**
and **Sell** share an axis down the table. Show one **Sell** row when direct
solar and eligible battery exports earn the same credit. Keep the battery hours
and any shared daily limit in **Hours and rates**. If the overlapping terms
differ or remain uncertain, show **Stored** separately. The
[clock checks](../test/showcase/clock.test.ts) compare full prices before
display rounding. Dated bands flag variable prices. Match each allowance to its
own window and distinguish household-only use, unknown limits, and uncapped
rates. Colour helps people find cheap purchases and valuable exports across
different plans. A change to how the battery runs can change costs while these
rates stay fixed. Show charging times and quantities on the relevant plan.

| Indicator | Meaning |
| --- | --- |
| Green · Free | Published zero purchase rate. Show the shared limit alongside it where space permits. |
| Pale blue · Low | Positive purchase price below 25¢/kWh. |
| Grey · Ordinary | Other purchase rates and base export credits, including a known 0¢ credit. |
| Coral · Peak | Purchase price of 50¢/kWh or more. |
| Gold · Export boost | Higher export price for a specified window. Name limits, subsequent price, and permission to check. |
| Stripes · No rate shown | The schedule leaves these hours blank. |
| Dashed outline · Price unconfirmed | The listing specifies a window but its price is unconfirmed. Show a question mark when it fits. |

These [visual thresholds](../site/ui/prices.ts) follow the original guide
before rounding. They make no claim about a tariff’s contractual peak
designation. Assume displayed prices include GST. Label only those listed
before GST. Keep the same local hours, tier limits, and rounded rates in the
text alternative and expanded details. A narrow band may show whole cents, use
`<1¢` for a positive rate below one cent, or omit its label. Omit Sell without
solar.

**Is an export worth anything?** Show up to two decimal places in cents per
kWh. A feed price of $0.001/kWh earns $1 per 1,000 kWh and displays as
0.1¢/kWh. A rate of 0.001¢/kWh earns just one cent over the same exports. Show
`<0.01¢/kWh` for any positive rate below 0.01¢. Reserve 0¢ for a known zero and
keep missing prices unconfirmed. [Rate tests](../test/showcase/prices.test.ts)
cover the boundary and excess rates.
[Bill entry](../test/showcase/household.spec.ts) keeps the original decimals
when reopened.

## Comparison review checks

- **See the effect of a filter.** In
  [Quick filters](http://127.0.0.1:6006/?path=/story/plan-comparison--quick-filters),
  start with Base, Balanced, and **All rates**. Free charging takes nine rows
  to six while all three picks stay the same. With annual cost ordering, the
  five priced rows can all stay put. Check that the changed match count is
  apparent without adding a line of copy. Clear, try Evening boost alone, then
  add Free charging. Four rows become two, Discount leads in summer, and Reward
  leads in winter. Verify that the controls and the first timelines remain in
  view together as the rows change. Check all
  [16 combinations](../test/showcase/quick.spec.ts), the empty selection, and
  clearing.
- **Compare seasons.** Check the
  [three picks](http://127.0.0.1:6006/?path=/story/plan-comparison--solar-and-battery),
  the [winter reversal and disputed timer](#review-the-winter-choice), a
  cheaper current plan outside the filters, and an unavailable estimate. Open a
  pick and verify the timer belongs to that exact revision. A disputed free
  window still supplies no charging recommendation.
- **Preserve the home.** Change a [limit](../test/showcase/limits.spec.ts),
  [usage](../test/showcase/usage.spec.ts),
  [payment choice](../test/showcase/payments.spec.ts), and
  [routine](../test/showcase/preferences.spec.ts) independently. Collapse the
  panels, filter, and sort. Verify the inputs, stars, expanded revisions, and
  reference survive. Check the [lookup](../test/showcase/lookup.spec.ts) and
  [manual rates](../test/showcase/household.spec.ts) paths.
- **Review the complete layout.** Compare desktop and phone with settings open
  and closed. Check keyboard, touch, focus, accessible announcements, narrow
  screens, enlarged text, and offline edits. Resolve layout regressions in the
  reusable components before building the site.

### Review the winter choice

1. Open
   [Winter](http://127.0.0.1:6006/iframe.html?viewMode=story&id=plan-comparison--winter)
   beside the [Adelaide prototype](household.html). The example home has a 32
   kWh battery and no solar. With **Balanced**, Timed costs $4.57 per winter
   day. It uses the 5.2 kWh available at midday and buys another 3.66 kWh
   before dawn. The home takes its share of the free allowance first.
2. Open the **Winter** pick to expand **Timed**, star it, and select **Set and
   forget**. The early charge disappears from the instructions and its listed
   rate stays visible. Timed rises to $5.23 and Steady leads at $5.13. The
   details stay open. **Maximise earnings** matches Balanced because there is
   no solar to sell. Turn on Shortlist and the summary shows only Timed. Clear
   filters to compare both again.
3. Open
   [Disputed timer](http://127.0.0.1:6006/iframe.html?viewMode=story&id=plan-comparison--disputed-timer).
   On 12 June the battery has room for 13.3 kWh between 11:00 and 14:00. The
   listing lacks a unit and conflicts with the free claim. Keep the hours and
   question visible. Withhold a price, saving, and pick.
4. Repeat at phone width. Verify that a restriction is visible before opening
   the row, then check the timer and its conditions together. Switch routines
   with the arrow keys. Try the
   [routine switch](http://127.0.0.1:6006/?path=/story/components-routine-choice--balanced)
   and
   [overnight timeline](http://127.0.0.1:6006/?path=/story/components-timeline--across-midnight)
   separately.
