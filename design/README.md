# Designing the comparison

Start with [Eucalyptus](eucalyptus.md) for the current interface.
A household should be able to see which plan costs less, when to charge
or sell, and which conditions could change that advice.

- Follow a [first visit](eucalyptus.md#first-visit) through the supply
  question and into the [comparison layout](eucalyptus.md#comparison-layout).
- Check [tariff examples](tariff-schedules.md) before changing the
  timeline or bill editor. Moving one peak can reverse the choice.
- Try the [shared components](eucalyptus.md#component-showcase) in
  Storybook. Repeat the [four journeys](../test/plan-comparison.md#four-household-acceptance-cases)
  on the [website](../site/README.md).

The [solar estimates](../audit/national/solar.md) explain the monthly
city data in this directory and how the worker assigns it to local hours.

## Historical prototype

**Plan evidence for [household.html](household.html)** is in the
[Adelaide prototype guide](prototype.md). It records the December 2026
selection, strategy switches, payment assumptions, and credits at
`e4d50ff`. Use it to reproduce an older decision. Keep the prototype
and its scripts out of the website build.
