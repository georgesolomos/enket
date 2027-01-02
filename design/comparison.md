# Designing the plan comparison

A household needs to know which plan fits, what it would have to do,
and what could change the choice. The
[shared view](../site/ComparisonView.svelte)
defines the screen order. Use [Eucalyptus](eucalyptus.md) for visual
rules and the
[household journeys](../test/plan-comparison.md#four-household-acceptance-cases)
to check a change.

## First visit

Ask for the postcode and both ownership answers. Leave room for the
household to correct its supply without starting over. On a phone,
put the question and action before the illustration.

The [landing stories](../showcase/LandingPage.stories.ts) illustrate
the [reasons a comparison might stop](../DECISIONS.md#first-comparison).
Ask for confirmation when the network or town matters. A missing file
calls for retry. A confirmed coverage gap calls for a bill check.
A plan with an unknown price may still have useful hours to inspect.

Show **Checking for plans…** immediately on submission and on a
bookmark. Omit **Change home** from this loading screen. On a network
or town question, keep the choices visible and **Change home** available
while the submit button is busy. The
[spinner](../site/ui/ProgressSpinner.svelte) stays still when
the device requests reduced motion.

When a household changes a tariff filter or battery routine, keep
the previous results in place. Announce **Updating comparison…**
immediately. Show the same message and spinner after 120 ms so quick
edits don’t flash. Keep the controls usable and clear the message when
the latest edit finishes or the household restores the previous settings.
See the [offline edit checks](../test/site/choices.spec.ts).

On a failed refresh, keep the comparison usable only if the worker
can still calculate for this supply. Show its age. If an edit fails,
make clear which settings produced the figures still on screen.
See [website visits](../ARCHITECTURE.md#website-visits).

Show [other tariffs](../site/ui/OtherTariffs.svelte) beside both
annual comparisons and limited routines, including when the household
narrows its shortlist. Keep unpriced offers searchable separately.
The [offline tests](../test/site/listings.spec.ts) check both layouts.

### How Enket works

The [guide](../site/ui/HowItWorks.svelte) opens as a full-page native
dialog below the entry form or beside the catalogue details. On a failed
update, keep retry ahead of it in the keyboard order. Keep the comparison
mounted underneath, including the current routine and shortlist. Escape
and both return buttons restore focus. No navigation, link change, or
additional download is needed.

Use the [invented 2113 comparison](../src/national/compare.test.ts)
to explain a timer. Summer demand leaves enough free energy to cover
later use. Winter demand leaves 11.2 kWh to charge, so the home still
buys 1.892 kWh after both losses. The [browser test](../test/site/guide.spec.ts)
checks the cost of all 365 days independently. The worked rates belong
to the example. Keep conditions, age, and missing prices beside each
live choice.

Lead with the estimated price. Keep material fees and restrictions
beside the result, with other conditions under **What to check** in
[plan details](../site/ui/PlanDetails.svelte). A small price difference
alone needs no extra warning or confidence rating.

## Household settings

Start with [local examples](../audit/market/whole-day.md). Show daily
household consumption for summer (October–March) and winter (April–September).
Homes with panels and a known yield also get solar generation for both
periods. Give each value a slider and a field in kWh/day. Use total home
consumption and panel generation from the energy app. Grid imports can
miss self-consumption, and exports can miss energy kept at home.

Enter or leave the field to apply a valid number. Escape cancels a draft.
An invalid entry leaves the last accepted amount in the comparison.
The consumption sliders cover 0 to 60 kWh/day and extend for typed
values up to 100. The [solar range](../src/national/usage.ts) depends
on the array and local generation. Reset usage restores the local
values without changing discounts, circuit answers, or battery choices.

Changing one total preserves the hourly pattern in that half-year and
leaves the other half alone. The comparison cannot capture a heater
that runs only in a particular free window. Let plans differ in charging
and exports while using the same household demand.

### Restricted offers

Beside payment discounts, [Household settings](../site/ui/HouseholdSettings.svelte)
offers separate Seniors Card and EV comparisons where relevant.
Start with both off. Keep the answers in memory, outside the bookmark.
Reset usage leaves these choices alone. Check that the vehicle and
card match the retailer's terms. The comparison assumes the same
household use on every plan.

Open **Restricted** to inspect offers outside the current sign-up
choices. Show the reason beneath each name. An EV or Seniors Card
answer moves an offer into **Matches** only when all joining conditions
allow it. The tabs share a search box, sort order, and quick filters.
The number of yearly estimates can be smaller than the number of
matches. Preserve exact bill lookup and existing stars across edits.
A restricted plan cannot win even on a one-plan shortlist.

### Close yearly estimates

When evening heating and cooling could reverse a close battery choice,
name the alternative and the possible annual difference under Plan picks.
The same average demand still drives the main figures. The alternative
can sit behind two tied versions of one tariff. See the
[evening check](../audit/market/evening-use.md#follow-up-on-2-january).

### Battery credits and control

Use **Battery credits** to compare stored solar included in a priced
routine with excluded daily rewards, premiums, and events. Keep
**Retailer control** separate from **Virtual power plant** when
control terms are indicated. An unstated condition cannot guarantee
exclusive control. [What to check](../audit/market/incentives.md)
distinguishes sign-up consent from connecting an inverter.

For the two reviewed SA ZEROHERO offers, show the $1 daily test and
the estimated annual reward in plan details. Each local hour from
6 pm to 9 pm must have less than 0.03 kWh of imports in the example.
Show the consent requirement alongside optional connection in the
shortlist. Confirm self-scheduled sales and rewards with GloBird.
Leave event payments out.

For [ENGIE Extra](../audit/market/subscriptions.md), open **Restricted**
and check the advertised weekly fee against the listed daily amount.
Do not add them together. **What to check** explains retailer charging,
monthly limits, carry, reminders, and the separate circuit conflict.
Both **No required VPP** and **Free charging** remove the plan.
Keep the price unavailable even when a household accepts control.

### When the offer ends

Open [plan details](../site/ui/PlanDetails.svelte) or the shortlist
to see the offer end or the last day of a current export credit.
An estimate at today's rates can cover a longer period. Check what
the retailer will charge after that date. See the
[decision](../DECISIONS.md#approximate-yearly-costs).

## Friendly names

When matching a bill, use the [retailer name](../site/ui/names.ts) in
the selector and keep its directory key for selection. Use brand spelling
where known. Otherwise, capitalise words and replace hyphens with spaces.

For plan titles, tidy spacing and remove a final network name only when
it matches the full distributor for the supply and follows a space or
dash. Remove a final edition date such as “- August 2026” before
checking the network. Keep tariff hours, dates in conditions, and
controlled-load terms. Plan info retains the listed name, ID, and dates.

Show the retailer even for unique real plan names. For example, show
**Flow Power · 4Free** and **Nectr · Battery Evening Export TOU**.
Put the retailer first unless the title starts with its full brand or
a recognised short form such as OVO. Match whole words regardless of
case. Keep later mentions intact so the name still matches the bill.
Use the same titles for picks, results, and shortlist column headings.
The results search also accepts the displayed title.

[Search](../site/ui/lookup.ts) accepts both versions. When friendly names
coincide, [distinguish the offers](../site/ui/savings.ts) by retailer
and controlled load. Where tariffs differ, use **Single rate** or
**Time of use**. Two offers can charge the same price all day and still
have different tariff types. Keep both available to match a bill.
For remaining collisions, use the public plan ID, then the local start
date for revisions of the same ID. Keep private quote keys hidden.
Use the full catalogue so filtering and shortlisting preserve names.
The [usage filter](../src/national/access.ts) follows the same listed
Buy tariff. A daily volume threshold can change the price without a
change of tariff by hour. Equal peak and off-peak prices can still
belong to a time-of-use tariff. Neither filter confirms eligibility.

Match a bill using the exact ID and date. Check the
[naming rules](../test/showcase/names.test.ts) and
[shortlist journey](../test/site/conditions.spec.ts).

Expand a real Energy Made Easy offer to see
[View on Energy Made Easy](../site/ui/PlanLink.svelte) above the rates.
Opening the link sends the submitted postcode and public plan ID to
Energy Made Easy. It requires a connection. The comparison remains available offline.
Other sources and fictional examples have no Energy Made Easy link.
For owner quotes, display **Unavailable** in place of the internal ID.
[Battery Rewards](../audit/market/battery-rewards.md) links directly
to AGL without household fields. Request the applicable plan document
from AGL to confirm the rates.

**Calculations** shows the daily breakdown and one yearly total for the
selected settings. The previous two-row comparison helped explain timer
costs, but omitted other settings and made the selected price harder to
find. [Change the routine](../test/site/offers.spec.ts) to compare its
effect on the same plan. Winter advice can still flag a different pick
for a battery-only home.

## Comparison layout

Let the active [settings button](../site/ui/ComparisonSettings.svelte)
name the open panel. Keep the reset action on the right and use headings
inside the panel for the controls, such as **Power limits**.

Give the annual, summer, and winter choices equal prominence. Keep the
home and routine close to those choices. Put filters immediately above
the table with the match count in view. A filter can remove several
plans without changing a single pick.

An edit changes the same household for every plan. A filter changes
which plans compete. Sorting changes only their order. Preserve these
distinctions when keeping a current plan outside the filters or
returning to an earlier selection.

### Battery preferences

Show the chosen routine alongside what each plan actually uses.
Protect the reserve and meet household demand before selling spare solar.
The [presets](../site/ui/preferences.ts) change charging and sales
independently of payment choices and permissions. For example,
a household can skip paid top-ups and still sell spare solar. Keep the
listed credit visible even when the sale stops.

### Main offer and key condition

Lead with the action that matters for this home. Pair it with the
condition that could change the choice. At zero export, Reward’s
evening purchase condition becomes more useful than its stored sale
rate. Follow [mainOffer](../site/offers.ts) and the
[worked cases](../test/site/offers.test.ts) for the priority rules.

Keep restrictions visible on the row. Explain the timer, shared limits,
and any paid top-up when the plan opens. A question for the retailer
should identify a specific gap the household can resolve. Keep the
[general availability note](../site/ui/CatalogueNotice.svelte) above
the comparison.

### Cost by season

Compare each cheaper seasonal option with the year-round pick. The
winter winner can be third for the year. The
[seasonal examples](../test/showcase/seasonal.spec.ts)
show why comparing only the first two rows can miss that choice.
Remind households to check fees, eligibility, and the ability to return
before switching twice.

### Compare shortlisted plans

Stars record interest. While browsing all plans, update the star and
count immediately without starting or restarting a calculation. With
the shortlist filter on, removing a star can change the recommended
plan, so refresh the comparison.

The comparison uses only matching stars and
keeps the current plan as a separate reference. On first opening, show
two to four matching versions together. For more, let the household choose a
subset without losing stars.

Keep search beside **Compare shortlisted plans** when space allows.
On tablets, give the filters their own row. On phones, keep search
near the rate selector and give Compare the full width below the filters.

Keep the rate selector on the list. Hide it while comparing plans side by
side and restore the selected rate when the household returns to the list.

Use **Plan link** to check an offer in a new tab while keeping the
comparison open. Each column uses the [same link](../site/ui/PlanLink.svelte)
as plan details. Show **No link available** for an unlinked offer and
omit the row for fictional examples. To review local hours and rates,
choose **Back to shortlist** and expand the plan.

Under **Plan features**, use one **Sell** row. Show each rate window
on a new line. Show matching solar and battery rates once, retain shared
limits, and mark distinct battery rates. Put separate free windows,
allowances, and charging steps on new lines too. The seasonal breakdown
still distinguishes how much came from panels and storage.

Keep **Plan features** separate from **What you’d do**. Someone who
stops selling can still compare the offered rates. Retain the exact
versions, open details, and focus when returning to the list. See the
[shortlist journeys](../test/showcase/shortlist.spec.ts).

## Dense comparisons and separate circuits

Start with [**No**](../DECISIONS.md#first-comparison). Choose **Yes**
if the bill shows a controlled load, such as separately metered hot water.
Where separate circuit examples are available, show only the selected
circuit type in the table, search, and seasonal chart. Keep the full
current-plan lookup. Switching offline uses the
[same consumption](../src/national/calculation.md#automatic-household-examples).
Where those examples are unavailable, **Yes** still allows inspection
without a whole-home comparison. Neither choice confirms eligibility.

Name the unresolved main supply, extra circuit, or installation fee
in [plan details](../site/ui/PlanDetails.svelte). Where supported,
show **Electricity bought only** with its exclusions. Keep that amount
out of savings. Explain a [verified bundled fee](../audit/market/circuits.md)
under **What to check**.

For a [single-charge estimate](../audit/market/sheets.md), flag the
fee beside each affected pick and in the plan description. Keep the
check visible for an estimated current bill. Show how 10¢ per day
affects the year in details and in the shortlist's **Circuit fee**
row. Leave this row out when neither price uses the assumption.

The [tariff-based estimate](../audit/market/remaining.md) uses the
same warnings. Mention a fact sheet only for an individually matched
sheet. Explain the daily GreenPower charge under **What to check**.

Keep the [Tango communications fee and Sumo export assumption](../audit/market/remaining.md)
beside the affected pick, offer, and reference. Show the applicable
line in the shortlist. An unknown current feed-in rate stays unknown
even when the comparison assumes no export income.

### Browsing plans

**Planned for [P13e.7](../ROADMAP.md#separate-unpriced-plans).**
Add **Unpriced** when the annual price is missing and no known
barrier prevents switching. Keep access barriers in **Restricted** and explain
both reasons when a price is also missing. The current two-tab
behaviour follows.

Start on **Matches**. Keep one [table](../site/ui/PlanTable.svelte)
for both tabs. The active tab shows ten plans in the selected order.
**Show 10 more** adds another ten or the remaining number. **Back to 10**
returns to the first row. The [seasonal chart](../site/ui/SeasonalCosts.svelte)
uses the same controls for comparable matches. Keep it out of Restricted.
Select a quick filter again to turn it off. **Show all plans** can
restore an empty filtered comparison.

Search the full list by retailer, plan name, or ID. Keep the search
when switching tabs and update both counts. Filters can change the
picks. Searching, switching tabs, and paging only affect browsing.
Opening a pick returns to Matches and reveals the selected row, clearing
the search if needed. The shortlist keeps saved plans available across
eligibility changes. See [offline checks](../test/site/suggestions.spec.ts)
and [restricted offers](#restricted-offers).

### Reading plan details

Keep sign-up reasons concise. Use **What to check** for individual
requirements and unresolved terms. Preserve unfamiliar checks.
Keep actual offer and credit end dates visible. Put the modelling
choices, including use of current rates for a full year, behind
**Estimate assumptions** in plan details and shortlist comparisons.

Under **Sell**, lead with the export rate and hours. Identify separate
battery rates and any shared allowance. The detailed bill breakdown can
still distinguish direct exports from battery sales.
