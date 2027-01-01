# Eucalyptus design system

A household should be able to scan several plans, spot a useful time
window, and tell whether the saving depends on a condition. Use the
[comparison screenshot](plan-comparison.png) to see the visual hierarchy
and the [shared styles](../site/ui/eucalyptus.css) for the exact colours,
type, spacing, and focus treatments.

## Day shift

Use the [approved mark](../site/ui/enket.svg) in the
[shared header](../site/ui/EnketHeader.svelte). The steps across the
sun echo the diagonal of the **k** and changes in electricity prices.
Keep the mark consistent across battery routines.

The gold sun and cream lettering sit on Eucalyptus ink. Scale the artwork
as a unit to preserve its proportions and spacing. The lettering is
drawn. Give the complete mark one accessible name, **Enket**. For a
small icon, use the sun alone on ink. For one colour on a light
background, use ink throughout and preserve the gaps through the sun.

## Type, colour, and spacing

Use locally bundled Nunito Sans with the system fallback. Keep the
[font licence](../test/site/release.mjs) with the font. Use tabular digits
and align comparable amounts by place value. Give a long plan name its
own wrapping space so a credit sign or extra digit cannot move the
price out of alignment.

Use dark ink on warm surfaces for primary information. Reserve strong
green for main actions and use the outlined treatment for secondary
actions. Use the shared check colour for uncertainty and the error
colour for input the household can correct. Always name the issue in
words. An unknown rate is a limitation of the evidence.

Use the shared gutter and field styles inside the Enket container.
Let related controls wrap or stack when their container narrows. Keep
the label, value, unit, and any error together. Leave space around a
group to show which controls affect which results.

## Controls and focus

Start with [ActionButton](../site/ui/ActionButton.svelte) for an action,
[SegmentedSelector](../site/ui/SegmentedSelector.svelte) for one choice,
and [FilterToggle](../site/ui/FilterToggle.svelte) for independent filters.
Make the selected state clear without relying on colour. Keep keyboard
focus visible against the surrounding surface, including in the header.

A large pointer target can share a single keyboard control. In a
[plan row](../site/ui/PlanRow.svelte), the name button announces whether
details are open. Tapping the summary activates the same button. Selecting
text or using the star must leave the details alone. Return focus to the
name button when closing the plan.

Allow 44 px touch targets. Preserve names, values, and actions at 320 px
and with doubled text. Check
[reflow and font fallback](../test/browser.md#layout-and-accessibility)
with the actual controls. Respect reduced motion.

## Amounts and differences

Keep the time basis next to the amount. A seasonal price is a typical
day. A seasonal difference covers the whole season. A yearly estimate
assumes one plan all year.

- Label a credit explicitly. Preserve the direction of a cost or credit
  below one cent. [CostDisplay](../site/ui/CostDisplay.svelte) shows
  how to fit both in a narrow column.
- Distinguish a known zero, an absent benefit, and an unavailable amount.
  Give the reason when a missing amount could change the decision.
- Use [exact differences](../src/national/results.md#is-it-worth-switching)
  before display rounding. Two prices can look identical and still have
  a cheaper option. Reserve **Same cost** for an exact tie.
- Keep editable bill rates at their original precision. Show cents per
  kWh for energy and dollars per day for supply. Include GST before choosing
  timeline colours or rounding charges so a household can compare the
  [rates](../site/ui/prices.ts) directly with its bill. Keep discounts
  separate and show export credits as listed.

## Price legend and time axis

Align Buy and Sell bands to one local clock across the table. Keep the
[legend](../site/ui/PriceLegend.svelte) consistent with the visible
[timelines](../site/ui/Timeline.svelte). A narrow band can omit its
label. Keep the hours, rates, and limits in the text alternative.
Describe an overnight window as one interval even when the drawing
splits it at midnight.

With **All rates**, fit **Single** or **TOU** beneath Buy in the
existing label column. Omit the repeated label in filtered results.
When the household changes the tariff filter, update the selector
immediately. Keep the [Buy labels with their rows](../test/site/conditions.spec.ts)
until the new results arrive, including when restoring **All rates**.
Keep plan names and expanded details stable.
Keep the full rail width for prices. Spell out the tariff for screen
readers and in Hours and rates. Use the listed general tariff even if
the displayed day has one price. A private quote with an explicit
part-day price different from its base rate can show **TOU** with
**Time of use (estimate)** in the details. For example, the Ausgrid
[Battery Rewards estimate](../audit/market/battery-rewards.md) has
seasonal peaks outside April. A flat April example cannot establish a
single rate. Leave other unclassified tariffs unlabelled. A missing
price still needs a gap.

Show the GST-inclusive daily supply charge with the
[plan name](../site/ui/PlanRow.svelte). Use the space below the name
within the existing 44 px target. Test a short plan on desktop and a
current plan on a small phone against the original row height.
Keep the name as the button label and supply as its accessible description.
Show **Supply varies** for dated charges unless a single price covers
the year. Keep missing supply distinct from zero. A known fixed charge
can remain visible even when no routine fits the import limit.

### Price bands

| Colour | Meaning |
| --- | --- |
| Green | Free purchases |
| Pale blue | Low purchase price |
| Grey | Ordinary purchase price or base export credit |
| Coral | Peak purchase price |
| Gold | Export boost |

Use colour to compare prices across plans. A retailer may define its
peak period differently.
Use the [price rules](../site/ui/prices.ts) for thresholds and rounding.
A small positive rate must never appear free.

Stripes mean the schedule leaves a gap. A dashed outline means the
hours are listed but the price is unconfirmed. Keep any allowance with
its window. A missing limit cannot justify **No cap**.

For tiered Sell rates, stack **10¢ → 1¢** over **8 kWh**
inside the existing band. The arrow shows what the next exported kWh
earns once the first 8 kWh have been used. The width still represents
hours. In [narrow windows](../test/site/scheduled.spec.ts), use whole
cents and the legend’s units. Keep unknowns as **?** and mark further
steps with an ellipsis. Check details for exact rates, shared limits,
and billing periods before timing a battery export.

Keep **one Sell row**. Show a matching export credit once. Where
different rates overlap, show the battery window within the existing
row. The [clock](../site/ui/clock.ts) clips only the drawing of the
direct rate. Preserve both complete schedules in the text alternative
and [plan details](../site/ui/PlanRates.svelte). Confirm the source,
hours, and shared limit before setting an export timer.

## Seasonal charts

Use one scale and a common zero across plans. Draw credits to the left
and costs to the right, with summer above winter. Provide the daily
amounts in text so readers can compare them without estimating bar
lengths. See [Cost by season](../site/ui/SeasonalCosts.svelte) and
[how to compare the seasons](comparison.md#cost-by-season).
