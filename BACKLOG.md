# Enket feature backlog

These ideas are **deferred beyond the public beta launch**. The
[roadmap](ROADMAP.md#phases-and-completion-criteria) owns the agreed
pre-launch work. Track [defects](audit/findings.md) separately.

When adding an idea, describe the household choice, what could change it,
and when to revisit it. [Vary one assumption](DECISIONS.md#modelling-scope)
before adding questions or calculations.

## Returning to a comparison

- **Remember settings on this device.** Do households struggle to re-enter custom rates, limits, or a shortlist on a later visit? If so, test an explicit choice to remember or forget a home, including on a shared device.
- **Save and open a household file.** Would someone need to move a comparison between devices or keep several homes? Revisit portable settings if that need arises. Keep the exchange [private](DECISIONS.md#privacy-and-transparency) and recalculate against verified offers. An old estimate cannot confirm a current price.

## Reading and comparing plans

- **Interactive time cursor.** Can someone check the exact Buy and Sell prices at 6 pm in the [bill preview](site/ui/RatePreview.svelte)? If narrow bands are hard to read, try selecting a time by touch, keyboard, or pointer. Keep the static overview.

## Testing different household routines

- **Flexible appliances.** Would moving a load to midday help more than filling the battery? Extend [example-day comparisons](audit/regional/comparison.md) to annual estimates only with the same needs and flexibility on every plan.
- **Meter history and household questions.** Could an optional meter history or more detail about usage change the shortlist? [Past grid readings](DECISIONS.md#modelling-scope) reflect the old controller and cannot establish gross household demand on their own.
- **Weather and solar variability.** Try cloudy sequences only if the existing seasonal adjustments miss a change in plan or timer. Keep the same weather across offers.
- **Network defaults and flexible limits.** The owner chose [fixed, editable limits](DECISIONS.md#tariff-schedules). Revisit varying import or export limits only if verified local constraints change a comparison.

## Pricing

- **Export break-even on scheduled plans.** Revisit if changing the
  share of stored solar sold leaves a household unable to choose between
  two plans. Check whole-day demand, shared caps, and all ties before
  reporting a threshold. Preserve the [calculation](src/national/crossover.ts)
  and the [decision to omit curves](DECISIONS.md#comparison-layout-and-sorting).
- **Wholesale pricing.** Revisit when a household could reasonably prefer
  wholesale exposure to a predictable tariff. Agree on a price period,
  interval data, pass-through costs, and risk assumptions before estimating
  a year. [Subscriptions](ROADMAP.md#p13e4-subscription-plans) remain in scope.
- **Retailer-specific settlement is paused.** Resume only when a concrete decision depends on the [extra settlement detail](review/exports.md).

## Testing the interface

- **Visual regression checks.** Once the layout settles, reconsider reference screenshots for the desktop and phone [household journeys](test/plan-comparison.md#four-household-acceptance-cases). Prioritise changes that could hide a plan restriction, saving, or control.

## Outside the first release

Accounts, automated battery control, personalised AI advice, external integrations, and exact bill reconciliation would expand the scope of the comparison. Revisit the household need and [privacy commitments](DECISIONS.md#privacy-and-transparency) before proposing any of them for the roadmap.
