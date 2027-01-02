# Designing the comparison

**Which plan would I choose, what would I have to do, and what could
change my mind?** A household should be able to answer all three from
the comparison, even if it can only compare routines on its existing tariff.

In this fictional 5000 home, **Export** wins the year and **Reward** wins
winter. Lower the grid export limit to 1 kW and Reward wins the year by
$75.04. Export still wins summer by $23.32. Keep the same household,
the same two plans, and the same units in view as the choice changes.

![Fictional 5000 comparison with 10 kW solar and 32 kWh usable storage. Export leads the year and summer. Reward leads winter.](plan-comparison.png)

[Phone view](plan-comparison-phone.png) · [Repeat the comparison](../test/plan-comparison.md#does-the-shortlist-still-make-sense)

## Where to start

| Design question | Guide |
| --- | --- |
| Which choices, conditions, and prices should stay visible? | [Household journey](comparison.md) |
| How should a credit, gap, or time window look? | [Eucalyptus](eucalyptus.md) |
| Could moving a peak or changing GST reverse the choice? | [Tariff and bill examples](tariff-schedules.md) |
| Where do the generation estimates come from? | [Monthly city data and hourly sunlight](../audit/national/solar.md) |
| What interface changes are planned? | [P13e.7 acceptance criteria](../ROADMAP.md#p13e7-comparison-clarity-and-usability) |

Review [shared examples](../showcase/Comparison.stories.ts) in Storybook.
Repeat the [interaction checks](../test/browser.md#comparison-review-checks)
on the built site. The images above show its [fictional fixture](../test/site/fixture.ts)
at 1180 and 390 px wide, through the first two plans. Refresh them when
the example or layout changes. Keep private offers out of screenshots.

## Historical prototype

The [Adelaide guide](prototype.md) records the December 2026 selection,
strategy changes, payments, and credits behind [household.html](household.html)
at `e4d50ff`. Keep the prototype and its scripts outside the website build.
