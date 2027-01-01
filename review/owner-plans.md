# Adding an offer missing from the public feed

Use a retailer quote that applies to the named network and postcode.
The owner supplies reviewed facts. This is independent of a household
entering its own bill. No account, upload, or live retailer query is
involved.

1. Copy [the fictional example](../examples/owner-plans.json) into
   `.enket/owner-plans.json`. Replace the example with one object per
   offer and network. Use `postcode` for the first supply. Optional
   `additionalPostcodes` is an explicit array of four-digit strings
   with identical terms on that network. Omission covers only the first
   postcode. Keep evidence and previous versions privately.
   Use a short private reference in `evidence`. Never include personal
   details. Names, conditions, postcodes, and rates reach the comparison.
2. Set `ownerPlans` to `".enket/owner-plans.json"` in the private
   baseline JSON used by [refresh](../audit/market/refresh.mjs).
   Run the usual private comparison and inspect the result before
   publication. Collection uses `.enket/market-baseline.json` when
   configured. Use the current compatible baseline for a replay.
3. Keep the same lowercase `id` when correcting an offer. Change
   `reviewedAt` and the facts or scope. A configured file is the complete
   owner list. Removing an entry withdraws it on the next build.
   Omitting the configuration retains owner offers in the input edition.
   The [builder](../src/ingest/owner-plans.ts) records a replacement
   or withdrawal for a previous version in that edition. It preserves
   feed and regional examples.

Use decimal strings in dollars per day for supply and dollars per kWh
for energy. Set `purchaseGST` to `included` or `add-10-percent`.
Use ISO instants for collection, review, and effective dates.
`effectiveTo` is exclusive. Schedule times are inclusive at the start
and exclusive at the end. For a flat price use an empty periods array.
A null price is unknown. Omit `stored` unless verified. Only use
`creditDates: "revision"` if the credit follows the offer. Check the
[available schedule terms](../src/national/schedule.ts) and
[eligibility options](../src/national/terms.ts). The example supports
one general circuit, without separate discounts or rewards. Keep
`signUp` conditions separate from `checks`, which explain terms
without blocking a plan.

When estimating beyond a quote, identify the source, scope, and
assumptions in the details and mark the offer as an estimate.
See [Battery Rewards](../audit/market/battery-rewards.md).
The historical quote remains unchanged. Never manufacture an Energy
Made Easy ID.
