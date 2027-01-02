# Eucalyptus design system

A household scanning the [desktop](plan-comparison.png) or
[phone comparison](plan-comparison-phone.png) should be able to follow
one price across plans, read its hours, and find its conditions.
Use the [shared styles](../site/ui/eucalyptus.css) for exact values and
the [comparison guide](comparison.md) for what changes after an edit.

## Day shift

Use the [approved mark](../site/ui/enket.svg) in the [header](../site/ui/EnketHeader.svelte)
for every battery routine. The steps across the sun echo the diagonal
of the **k** and changes in electricity prices. Scale the gold sun and
cream lettering together on ink. Give the whole mark one accessible
name, **Enket**. Use the sun alone on ink for a small icon. For one
colour on a light background, use ink and preserve the gaps in the sun.

## Type, colour, and spacing

- Use local Nunito Sans with the system fallback and [font licence](../test/site/release.mjs).
  Align tabular digits by place value. Let long names wrap without
  displacing a price, sign, or unit.
- Use dark ink on warm surfaces, strong green for primary actions, and
  outlines for secondary actions. Name every issue in words. Use the
  check colour for uncertain evidence and the error colour for inputs
  the household can correct.
- Use the shared gutter and field styles. Group each label, value, unit,
  and error together. Wrap or stack groups as their container narrows.

## Controls and focus

| Intent | Shared control | Check |
| --- | --- | --- |
| Perform an action | [ActionButton](../site/ui/ActionButton.svelte) | Focus stays visible, including on the dark header. |
| Choose one option | [SegmentedSelector](../site/ui/SegmentedSelector.svelte) | The selected option is clear without colour. |
| Combine filters | [FilterToggle](../site/ui/FilterToggle.svelte) | Each filter exposes its own state. |
| Inspect a plan | [PlanRow](../site/ui/PlanRow.svelte) | The name button announces expansion. Closing returns focus to it. |

Tapping the summary activates the name button without another tab stop.
Selecting text or using the star leaves details alone. Keep 44 px touch
targets, respect reduced motion, and [check reflow](../test/browser.md#layout-and-accessibility)
at 320 px with doubled text and fallback fonts.

## Amounts and differences

Keep the period beside the amount. A seasonal price describes a typical
day. A seasonal saving covers the whole season. A year assumes one plan.

| What the household sees | Rule |
| --- | --- |
| Cost or credit | Label credits. Preserve direction [below one cent](../site/ui/CostDisplay.svelte). |
| Zero, absent benefit, or unavailable price | Distinguish all three. Explain gaps that could change the choice. |
| Two equal-looking prices | [Compare before rounding](../src/national/results.md#is-it-worth-switching). Reserve **Same cost** for exact ties. |
| Rates on a bill | Use ¢/kWh and $/day. Preserve editable precision. Include GST on purchases before rounding or colouring. Keep discounts separate and export credits as listed. |

Put daily supply below the name inside the existing target. Use the name
as the accessible label and supply as its description. Show **Supply varies**
unless one price covers the year for dated charges. A fixed fee can remain
known even when no routine fits. Check row height with short names and
a current plan on a small phone.

## Price legend and time axis

Align Buy and Sell to one local clock. Width means duration. Match the
[legend](../site/ui/PriceLegend.svelte) to the visible [timelines](../site/ui/Timeline.svelte).
If a label cannot fit, preserve the hours, rates, and limits in text.
Describe overnight windows once even when the drawing splits at midnight.

Under **All rates**, put **Single** or **TOU** beneath Buy where known.
Keep the full rail width. Spell out the tariff for screen readers and in
Hours and rates. Hide repeated labels after filtering. While results
update, keep [labels with their rows](../test/site/conditions.spec.ts)
even when the selector already shows the new choice. See [tariff identity](comparison.md#friendly-names).

### Price bands

Apply the [price rules](../site/ui/prices.ts) to unrounded rates. These
bands compare plans. A retailer may define its own peak hours differently.

| Treatment | Buy | Sell |
| --- | --- | --- |
| Green | Exactly zero | |
| Pale blue | Above zero and below 25¢/kWh | |
| Grey | From 25¢ to below 50¢/kWh | Base credit |
| Coral | 50¢/kWh or more | |
| Gold | | Export boost |
| Stripes | No rate shown | No rate shown |
| Dashed outline and ? | Listed hours, price unconfirmed | Listed hours, price unconfirmed |

A [tiny positive rate](../test/showcase/prices.test.ts) must never look free.
Keep allowances with their windows. Unknown limits cannot justify **No cap**.

For a tier, stack **10¢ → 1¢** above **8 kWh**. The rate changes after
8 kWh, even if the clock stays inside the same window. In [narrow bands](../test/site/scheduled.spec.ts),
use whole cents and the legend’s units. Keep **?** for unknowns and an
ellipsis for further tiers. Check exact rates and billing periods in details.

Use one Sell row. Show matching credits once. During an overlap, display
the battery rate for battery homes. The [clock](../site/ui/clock.ts) clips
only the drawing. Preserve both schedules and shared limits in text and
[plan details](../site/ui/PlanRates.svelte).

## Seasonal charts

Use one scale and zero across plans. Draw credits left and costs right,
summer above winter. Give [daily amounts](../site/ui/SeasonalCosts.svelte)
in text. Compare each [seasonal winner](comparison.md#cost-by-season)
with the plan the household would keep all year.
