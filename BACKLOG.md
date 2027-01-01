# Enket feature backlog

Keep possible additions here until we need an issue tracker. These ideas have no delivery order. The [roadmap](ROADMAP.md) covers agreed work, and the [review findings](audit/findings.md#remediation-review-follow-ups) track defects separately.

**Adding an idea** — Describe the household choice, what could change it, and when to revisit it. Link to an example or decision where useful. Before adding a question or calculation, [vary one assumption](DECISIONS.md#modelling-scope). If only the dollar estimate changes, try explaining the uncertainty first.

## Returning to a comparison

- **Remember settings on this device.** Do households struggle to re-enter custom rates, limits, or a shortlist on a later visit? If so, test an explicit choice to remember or forget a home, including on a shared device.
- **Save and open a household file.** Would someone need to move a comparison between devices or keep several homes? Revisit portable settings if that need arises. Keep the exchange [private](DECISIONS.md#privacy-and-transparency) and recalculate against verified offers. An old estimate cannot confirm a current price.

## Reading and comparing plans

- **Group offers with identical prices.** Can a household see which conditions differ without reading repeated rows? Try grouping one retailer’s offers after matching the household’s circuit. Compare the complete tariff, including supply, allowances, discounts, and export terms. Keep each version, restriction, and shortlist action available. The two controlled-load versions of Origin Battery Earner in 5024 have different circuit rates even though the main price bars match.

- **Interactive time cursor.** Can someone check the exact Buy and Sell prices at 6 pm in the [bill preview](site/ui/RatePreview.svelte)? If narrow bands are hard to read, try selecting a time by touch, keyboard, or pointer. Keep the static overview.
- **Reward frequency by plan.** Would Reward still be worth choosing if the household earned its evening reward less often? Try Free charging and Evening boost together, then vary only [one plan’s frequency](src/national/results.md#local-edits-and-household-prices). Show the assumption beside the plan. Keep eligibility, qualifying days, and frequency distinct.
- **Export break-even guidance.** How much spare solar would make a higher supply charge worthwhile? If the seasonal comparison leaves this unclear, try a sentence about two shortlisted plans using the [existing calculation](src/national/calculation.md#how-much-would-change-the-leader). The owner [set aside a second chart](DECISIONS.md#comparison-layout-and-sorting).
- **Overnight charge guidance.** How much charge should remain after evening sales to cover the night? Explain how much energy stays available above the [protected minimum](site/ui/system.ts). Count overnight demand once.

## Testing different household routines

- **Overnight timing.** Would spreading the same consumption across 8 pm–6 am change a sale or refill compared with [midnight–4 am](src/national/calculation.md#dated-tariff-schedules)? Test hours separately from total kWh.
- **Flexible appliances.** Would moving a load to midday help more than filling the battery? Extend [example-day comparisons](audit/regional/comparison.md) to annual estimates only with the same needs and flexibility on every plan.
- **Meter history and household questions.** Could an optional meter history or more detail about usage change the shortlist? [Past grid readings](DECISIONS.md#modelling-scope) reflect the old controller and cannot establish gross household demand on their own.
- **Weather and solar variability.** Try cloudy sequences only if the existing seasonal adjustments miss a change in plan or timer. Keep the same weather across offers.
- **Network defaults and flexible limits.** The owner chose [fixed, editable limits](DECISIONS.md#tariff-schedules). Revisit varying import or export limits only if verified local constraints change a comparison.

## Pricing and eligibility

- **Identify restricted sign-ups.** Can a home keeping its existing panels switch to Origin Solar Partner Plus? The January 5024 records require a qualifying solar purchase through an approved installer. The [current check](src/ingest/conditions.ts) flags installer wording. During [P13e](ROADMAP.md#compare-every-applicable-plan), verify the exact terms and test whether an ordinary switch leads when the purchase cannot be confirmed. Keep restricted offers inspectable, explain the requirement before a household relies on a pick, and test an eligible household separately. Solar ownership alone cannot establish how the system was purchased.

- **Additional discounts and one-off credits.** Would an introductory credit change the first-year choice? Separate it from [recurring discounts](site/ui/HouseholdSettings.svelte) and check what happens after it ends.
- **Optional export premiums.** Would losing the [prototype’s ZEROHERO premium](design/prototype.md#suggested-days) reverse the choice? Verify access separately from the evening reward before offering a switch.
- **Wholesale and subscription plans.** When would either beat a fixed tariff? Establish a defensible price basis, allowances, and control terms before showing amounts.
- **Retailer-specific settlement is paused.** Resume only when a concrete decision depends on the [extra settlement detail](review/exports.md).

## After beta

- **Visual regression checks.** Once the layout settles, reconsider reference screenshots for the desktop and phone [household journeys](test/plan-comparison.md#four-household-acceptance-cases). Prioritise changes that could hide a plan restriction, saving, or control.

## Outside the first release

Accounts, automated battery control, personalised AI advice, external integrations, and exact bill reconciliation would expand the scope of the comparison. Revisit the household need and [privacy commitments](DECISIONS.md#privacy-and-transparency) before proposing any of them for the roadmap.
