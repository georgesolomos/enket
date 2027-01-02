# Designing the plan comparison

**Show the price, the routine behind it, and the condition most likely
to change the choice.** For a home with separate hot water, two plans
can look identical until the circuit charge is included. Keep the versions
distinct and put that difference where the household chooses.

[First visit](#first-visit) · [Settings](#household-settings) ·
[Results](#comparison-layout) · [Shortlist](#compare-shortlisted-plans) ·
[Planned changes](#planned-changes)

## First visit

Ask for a postcode and two ownership answers. On a phone, place the
questions and **Compare plans** before the illustration. Keep equipment
answers when the household corrects its supply.

| What happens? | What the household needs |
| --- | --- |
| Submit or open a bookmark | Show **Checking for plans…** immediately. Omit **Change home** during initial loading. Respect reduced motion. |
| Network or town needs confirmation | Start with no choice selected. Keep the choices and **Change home** available while submitting. |
| Confirmed coverage gap | Explain what to check on the bill. A missing file calls for retry. |
| Refresh fails | Show catalogue age. Offer offline edits only if the loaded supply still works. |
| An offer lacks a price | Keep supported hours and rates available. Show [other tariffs](../site/ui/OtherTariffs.svelte) beside annual and limited results, including after narrowing a shortlist. |

Check the [entry stories](../showcase/LandingPage.stories.ts) and
[offline listings](../test/site/listings.spec.ts) against the
[first comparison decisions](../DECISIONS.md#first-comparison).

### How Enket works

Share the [guide](../site/ui/HowItWorks.svelte) at
`/how-enket-works.html`. Opening that page directly needs no household
or catalogue. **Compare plans** opens the saved home or a blank form.
Reloading needs the server.

From entry or results, keep retry earlier in keyboard order after a
failure. [Open the same guide](../site/ui/GuideLink.svelte) offline over
the mounted comparison. Back, Escape, and both return buttons restore
the previous address, focus, draft, routine, and shortlist. Forward
reopens the guide. Both addresses omit household details.

The [fictional 2113 example](../test/site/guide.spec.ts) shows why a
timer matters. Winter use leaves 11.2 kWh of the midday allowance for
charging. After losses the home still buys about 1.9 kWh. Without grid
charging it buys all 12 kWh outside free hours and the flat plan wins.
Keep actual conditions, missing prices, and dates beside each offer.

## Household settings

Keep the active panel’s name on its button, the reset action on the right,
and related controls under headings such as **Power limits**.

- **Consumption and generation.** Start with [local examples](../audit/market/whole-day.md)
  for October–March and April–September. Ask for total household use and,
  where yield is known, total panel generation. Grid readings miss energy
  used at home. Each edit scales one season’s hours equally across plans.
  It cannot isolate a heater in a particular free window.
- **Editing.** Pair each [daily field](../site/ui/DailyEnergy.svelte) with
  a slider in kWh/day. Consumption starts at 0–60 and extends for typed
  values up to 100. [Solar limits](../src/national/usage.ts) depend on
  the array and location. Press Enter or leave the field
  to apply a valid draft. Escape cancels. Invalid input leaves the previous
  amount in use.
- **Reset usage.** Restore local values. Preserve discounts, eligibility
  choices, circuit answers, and battery preferences.

### Dense comparisons and separate circuits

Start controlled load at **No**. Choose **Yes** for a separate circuit.
Where modelled, match the table, search, and chart to that circuit while
keeping every version available for bill lookup. Hold [consumption](../src/national/calculation.md#automatic-household-examples)
fixed. Elsewhere, allow inspection without a whole-home estimate.
Neither answer establishes eligibility.

| Evidence | What to show |
| --- | --- |
| [Verified bundle](../audit/market/circuits.md) | Explain the included fee under **What to check**. |
| [One estimated charge](../audit/market/sheets.md) | Flag affected picks, offers, and references. Show the effect of another 10¢/day in details and the shortlist’s **Circuit fee** row. Omit that row when neither price relies on it. |
| Missing main, circuit, or installation charge | Name the gap. Follow the [charge decision](../DECISIONS.md#which-charges-count). Where a whole bill is withheld, show supported **Electricity bought only** and its exclusions. Keep partial costs out of savings. |

Use the same warning for [tariff-based estimates](../audit/market/remaining.md).
Mention a fact sheet only when individually matched.

### Restricted offers

Offer Seniors Card and EV comparisons beside payment discounts where
relevant. Start unchecked for a new home. Restore the
[saved answers](../DECISIONS.md#frontend-and-identity) for a returning home.
Check the card or vehicle against the actual terms. Only move a plan to
Matches when all sign-up conditions allow it. Preserve stars and exact
bill lookup. A restricted plan cannot win even on a one-plan shortlist.

### Battery preferences

Show the chosen [routine](../site/ui/preferences.ts) alongside what the
plan actually uses. Protect reserve and meet demand before selling.
A household can decline paid top-ups and still sell spare solar.
Stopping sales leaves the listed credit visible. A preset changes
neither payment choices nor permission. Returning to Custom restores
the last grid charging and stored solar choices, even after a reload
with a preset selected. Reset to defaults clears those custom choices.

## Comparison layout

Give annual, summer, and winter picks equal prominence beside the home
and routine. Put filters immediately above the list with counts visible.
A filter can remove several plans without changing any winner.

| Action | What can change | What stays put |
| --- | --- | --- |
| Edit the home or routine | Prices and picks for the same revised needs | Exact plan identities |
| Filter | Which offers compete, including seasonal picks | A filtered current plan remains the reference |
| Search, switch tabs, or page | Visible rows and counts | Rankings and savings |
| Sort | Row order | Membership and picks |
| Star a plan while browsing all offers | Star and count immediately | Calculation continues uninterrupted |
| Remove a star in shortlist mode | Matching set and recommendations | Household settings and bill reference |

Keep previous results and controls usable during an edit. Announce
**Updating comparison…** immediately. Delay the visible spinner and
message by 120 ms to avoid flashing. Clear them on completion or revert.
If an edit fails, identify which settings produced the figures. Check
[offline updates](../test/site/choices.spec.ts) and [recovery](../test/site/recovery.spec.ts).

### Browsing plans

The [current view](../site/ComparisonView.svelte) opens on **Matches**.
**Restricted** explains sign-up barriers below each name. A match can
lack an annual price. The seasonal chart covers comparable matches only.
Keep the chart out of Restricted.

Both tabs share the search, sort order, and filters. Search all rows
by retailer, title, or ID and update both counts. Start with ten.
**Show 10 more** reveals up to ten more results. **Back to 10** returns
to the first row. Use the same controls for seasonal costs. Select a
quick filter again to clear it. If filters leave no results, choose **Show all plans**.
Opening a pick reveals its row in Matches and clears search only if
needed. Check [offline browsing](../test/site/suggestions.spec.ts).

### Friendly names

Keep names stable across picks, filters, search, and shortlist headings.
Use brand spelling and lead with the retailer, as in **Flow Power · 4Free**.
Avoid duplicate prefixes such as OVO. The [naming rules](../site/ui/names.ts)
tidy spacing, remove a trailing edition date, then drop a separate suffix
only if it matches the full distributor.
Preserve tariff hours, conditions, and circuit terms. Keep the directory
key for selection and the listed name, ID, and dates in Plan info.

Use the full catalogue to [distinguish similar names](../site/ui/savings.ts)
by retailer, circuit, listed Buy tariff, public ID, then local start date.
Match bills by exact ID and date. Search both friendly and listed names.
A flat day can belong to a timed tariff. A volume tier alone cannot
establish one. For [Battery Rewards](../audit/market/battery-rewards.md),
a distinct part-day price outside April can justify **Time of use (estimate)**.
Leave unsupported labels blank. Check [name collisions](../test/showcase/names.test.ts).

### Main offer and key condition

At zero export, Reward’s evening purchase condition matters more than
its stored sale rate. Select the [headline](../site/offers.ts) for the
actual home and [test the reversal](../test/site/offers.test.ts).
Keep one availability note above results. Keep material fees and
restrictions beside affected picks, offers, and references. A close
price alone needs no confidence rating.

### Reading plan details

- **What to check** names specific unresolved terms, including unfamiliar
  requirements. Explain shared limits, paid top-ups, and daily GreenPower
  charges. Keep actual offer and export credit end dates visible.
- **Estimate assumptions** explains projecting today’s rates for a year,
  including in the shortlist. Show [Tango’s possible fee and Sumo’s assumed
  zero income](../audit/market/remaining.md) where relevant. An expired
  rate remains unknown.
- **Calculations** shows the daily breakdown and one selected annual total.
  [Change the routine](../test/site/offers.spec.ts) to see its effect.
  Keep rates and controls in place while [Plans](../site/Plans.svelte)
  checks the alternative. Warn if that comparison fails.

### Battery credits and control

Separate included sales from excluded rewards, premiums, and events.
Distinguish retailer control from VPP membership. Silence cannot guarantee
control. Use these two cases to check the distinction.

- [SA ZEROHERO](../audit/market/incentives.md) · For the two reviewed offers,
  show the $1 daily test and estimated annual reward. Each local hour
  from 6 pm to 9 pm requires imports below 0.03 kWh. Show consent beside
  optional inverter connection in the shortlist. Confirm self-scheduling
  and rewards with GloBird. Exclude event payments.
- [ENGIE Extra](../audit/market/subscriptions.md) · Keep it in Restricted.
  Compare weekly and daily fees without adding them. Explain charging,
  limits, carry, reminders, and circuit conflict. No required VPP and
  Free charging each remove it. Accepting control cannot supply a price.

### Cost by season

Compare each seasonal winner with the year-round pick. The [winter
winner](../test/showcase/seasonal.spec.ts) can rank third annually.
Check fees, eligibility, and the ability to return before switching twice.
If [evening demand](../audit/market/evening-use.md#follow-up-on-2-january)
could reverse a close choice, name the alternative and potential annual
difference under Plan picks. Preserve the main average and rankings.

### Compare shortlisted plans

Keep stars uncapped. Compare two to four matching versions, with the
current plan as a separate reference. For more, let the household choose
a subset without losing stars. Keep search beside Compare when space
allows. Give filters their own row on tablets. On phones, keep search
near the rate selector and Compare full width below. Hide the selector
during comparison. Restore its value, exact versions, open details, and
focus on [return](../test/showcase/shortlist.spec.ts).

**Plan features** lists offered windows and allowances. **What you’d do**
shows actual actions. Use [one Sell row](eucalyptus.md#price-bands) with
distinct windows on separate lines. Preserve shared limits and separate
charging steps. Show panel and battery volumes separately by season.

Use the [same links](../site/ui/PlanLink.svelte) in details and comparison.
Only following the Energy Made Easy link shares the submitted postcode
and public ID with that site. Never prefetch offer links. Open a new
tab and keep Enket usable offline. For owner quotes, hide internal IDs
behind **Unavailable**. Battery Rewards links to AGL without
household fields. Ask AGL for the applicable plan document. Show **No
link available** for unlinked offers and omit the row for fictional ones.

## Planned changes

The two Origin Battery Earner circuit offers in 5024 share the main price
bars but differ on hot water. Keep them separate. For matching ENGIE
versions, check the GreenPower charge before grouping and preserve exact
ID search, bill lookup, stars, and links.

[P13e.7](../ROADMAP.md#p13e7-comparison-clarity-and-usability) adds
**Unpriced** for missing annual prices without a known switching barrier.
Restricted takes precedence when both apply. Group equivalent offers
without losing the exact version. Keep **Forget this home** next to
**Change home** so a household can clear the
[automatically saved comparison](../DECISIONS.md#frontend-and-identity).
