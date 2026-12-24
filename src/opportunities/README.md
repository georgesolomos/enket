# P4 · What can this household use?

Run `node examples/opportunities.ts` from the repository root. The [example](../../examples/opportunities.ts) uses fictional prices and explicit assumptions about a single day. No customer history or retailer archive is needed. The result shows what would have to be true for one plan to beat another.

## A winter comparison

Plan A offers free imports from 11 am to 2 pm, capped at **12 kWh per day shared with the house**, then charges 40¢/kWh for the later shortfall. Plan B charges 30¢/kWh. Assume equal daily supply, no other differences, a 6 kW import connection, a 5 kW charger and inverter, 13.5 kWh usable capacity, a 2 kWh reserve and 95% efficiency each way.

| Scenario | Midday grid use by house | Free energy into charger, max | Delivered to later load, max | A's advantage on later load alone | Including direct midday use |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sunny summer, full battery, no shortfall | 0 | 0 | 0 | $0 | $0 |
| Winter, 4 kWh shortfall | 3 kWh | 9 kWh | 4 kWh | $1.20 | $2.10 |
| Cloudy winter, same shortfall and midday heating | 11.1 kWh | 0.9 kWh | 0.812 kWh | −$0.0752 | $3.2548 |

On the winter days the battery starts at reserve. With no help from the battery, buying 4 kWh costs $1.60 on A and $1.20 on B. Each kWh delivered from free charging saves 40¢ on A. **Delivering 1 kWh closes the 40¢ gap.** The heating case misses that threshold. But the same 11.1 kWh of direct household use would cost $3.33 on B, changing the decision. This comparison assumes the same daytime household imports on both plans.

Each result is an upper bound for the selected uses. Only charge needed for later demand has value here. The calculation assigns no extra value to unused energy. It assumes the shortfall occurs after the free windows and can absorb the stated power. The weather labels describe inputs chosen by the caller. [P5](../dispatch/README.md) tests how operating decisions affect consecutive days using separate uncapped scenarios.

## A separate export decision

The same synthetic plan pays 28¢/kWh between 5 pm and 9 pm on up to 30 kWh. With a full battery, the 2 kWh reserve leaves 11.5 kWh. Discharging at 95% yields 10.925 kWh AC. Serving a 500 W household load for four hours leaves **8.925 kWh** to export, worth **$2.499 gross**.

This bound reserves enough for **all four hours** of household demand. A controller that sells earlier can export more and buy energy back for later load. [The same starting conditions in P5](../../audit/readiness.md#what-the-numbers-mean) illustrate the difference. For mandatory retailer control, treat the physical limit as hypothetical until dispatch rights are established.

Restoring the energy used for that export breaks even at 28¢ × 0.95 × 0.95 = **25.27¢/kWh**. Paying 30¢/kWh to refill would lose money even before cycling costs. This marginal test establishes a price threshold only. It assumes an available replacement source and ignores any opportunity to sell the same energy elsewhere. The feed-in rate is the full credit, with no base FiT added.

## API and invariants

- [screenOffer](screen.ts) combines [P2 eligibility](../../audit/eligibility.md) and separate owner vetoes. A required operating mode, mandatory control, assumed VPP membership or import market exposure can exclude a plan. A required action without consent stays unresolved. Optional participation can be skipped. VPP membership alone says nothing about dispatch rights. Only shortlisted offers advance to physical bounds.
- Required retailer control adds `screen.dispatchHold`. Owners who decline are excluded. If the owner agrees, the plan can stay shortlisted. Otherwise valid charge and export bounds carry `status: 'physical-only'` with limits under `physicalCeiling`, windows and reasons. Gross credit, marginal comparisons and simulated costs remain withheld while retailer dispatch is unknown. Optional control can be skipped.
- [assessDay](day.ts) takes a normalised offer, profile, one complete contract day, explicit OpportunityTerms and a ScenarioDay. It uses [P3](../billing/README.md) for elapsed minutes, exact zero prices, the selected export rate path and component holds. Each direction returns windows, a bound and its limiting factors, or reasons why it is unavailable or needs confirmation. The two starting states are independent alternatives. Never add the export credit to the charging advantage.
- The optional profile field `site.importLimitW` describes the site connection. Unknown limits remain unknown. Supply `inverterAvailableW` as the AC capacity left for battery operation after other inverter uses. The total site rating alone cannot establish this. The export calculation also caps output for existing PV exports. Invalid states such as more stored energy than usable capacity throw.
- [Bounds](bounds.ts) assume constant power over the selected segments, a single shared daily volume per direction and no replenishment between segments. The charge case deducts `houseImportW` from the connection and free volume. A battery below reserve must restore reserve first. For exports, positive `netLoadW` consumes battery power and energy across the entire window. Negative values mean existing PV exports consuming both paid volume and connection headroom. The model has no intra-window dispatch or forecasts.
- Supply action permission, operating mode and allowance explicitly. `dailyWh` accepts a nonnegative whole Wh amount, `'uncapped'` or null for unknown. A missing volume in a feed proves nothing. The synthetic caps constrain opportunities only. They cannot clear a real tier, fee, eligibility or other P2/P3 hold. Charging and export permissions apply to the specified scenario, including energy origin and enrolment. No production adapter is authorised.
- [compareShortfall and compareRefill](compare.ts) use signed decimal AUD strings and integer arithmetic. Later prices, direct-use comparator and supply difference are explicit scenario assumptions. Use `'exclude'` to isolate later demand. Including direct use requires a known free allowance that covers the household load. `requiredWh` is the least whole Wh delivered to match or beat the alternative. Null means even meeting the full shortfall falls short. Physical bounds round down to whole Wh. Threshold decisions use unrounded prices. Displayed amounts use up to 12 decimal places.
- [Tests](../../test/opportunities.test.ts) cover preference changes on identical hardware, missing assumptions, split windows, daylight saving, losses, shared capacity, conflicting uses and break-even cases.
