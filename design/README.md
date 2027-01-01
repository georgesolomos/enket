# Designing the comparison

Start with the [Eucalyptus design system](eucalyptus.md). Use the
[comparison guide](comparison.md) for decisions that cross components,
such as how to keep a current plan visible when someone filters the list.

- Inspect [working examples](../showcase/Comparison.stories.ts) in
  [Storybook](../README.md#working-on-the-interface) and repeat the
  [review checks](../test/browser.md#comparison-review-checks) on the site.
- Check the [tariff examples](tariff-schedules.md) before changing the
  timeline or bill editor. Moving one peak can reverse the choice.

The [solar estimates](../audit/national/solar.md) explain the monthly
city data in this directory and how the worker assigns it to local hours.

## Automatic comparison details

[Controlled load](../site/ui/ControlledLoad.svelte) starts at **No**.
A household choosing **Yes** can know the main daily charge and the
hot-water energy rate while the additional circuit fee remains unknown.
[Plan details](../site/ui/PlanDetails.svelte)
can show annual purchases alone beside the missing terms. Only a
complete indicative year can enter the picks. Check the conditions
on the row, including EV rates and averaged credits. The
[price list](../site/ui/PlanRates.svelte) separates daily fees, demand,
rebates, and tier limits. The [private journeys](../audit/market/nation.md)
use the same comparison on desktop and phone.

When a household opens a plan, [Plans](../site/Plans.svelte) checks
the alternative battery routine in the background. Keep the rates and
controls in place while it runs. Show a warning if the comparison fails.

## Historical prototype

**Plan evidence for [household.html](household.html)** is in the
[Adelaide prototype guide](prototype.md). It records the December 2026
selection, strategy switches, payment assumptions, and credits at
`e4d50ff`. Use it to reproduce an older decision. Keep the prototype
and its scripts out of the website build.
