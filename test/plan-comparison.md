# P8d · Prototype regression inventory

Run `mise exec -- npm run test:plan-comparison` after [Chromium setup](../README.md#setup-and-checks). Search [the script](plan-comparison.mjs) for the scenario name printed on failure. These are checkpoints in one ordered run. [Reset and failure diagnostics](../README.md#how-the-plan-comparison-check-works) explain what survives between them.

## Why the winter choice changes

**Free 4 grid charging choice → Free 4 winter arithmetic → Free 4 winter reversal**. Enter 5000, no solar, battery, blank capacity (32 kWh), Time of use. Unsure shows all four [exact revisions](../design/README.md#p8a3a-free-4-worked-case) and assumes no separate circuit. Turning off grid charging favours one paid rate. Restore charging. Yes shows general use only with expired circuit terms and no overall pick or charts. No leaves two selectable versions and two visible outside filters.

| Winter day, no controlled load | Balanced | Set and forget |
| --- | ---: | ---: |
| 704473 · one paid rate | $5.13 | **$5.13** |
| 704475 · cheaper top-ups | **$3.45** | $5.23 |

The script checks the guide against independent arithmetic for all four supplies, including the general part of 704474 and 704476. Under the assumed 24 kWh shared limit and 6 kW connection, heating and other use take 18.8 kWh in four hours. Charging takes 5.2 kWh, leaving `12 − 5.2 × 0.95² = 7.307` kWh to supply later. Add 188.23¢ supply on either general version and uplift purchases and supply by 10%.

- One paid rate buys 7.307 kWh at 38.1¢ either way.
- Balanced on 704475 buys `7.307 / 0.95²` kWh at 15.49¢. The panel explains the 8.1 kWh top-up and $1.68/day advantage.
- Set and forget buys 4 kWh overnight at 29.59¢ and 3.307 kWh at 51.11¢. The suggestion and seasonal bars switch for a 10¢/day advantage on 704473.

**P9** reproduces this in [browser-free household tests](home.test.ts), including the unrounded costs, unknown permission, vetoes and circuit holds. [Worker parity](browser.mjs) checks the same household results in Chromium. **P12** should show the change in version, reason, price and chart when a household changes strategy. The example grants no access to a tariff.

## Four household acceptance cases

[Worked journeys](../design/README.md#p8a3d-worked-journeys) run with reduced motion at **390 × 844 and 1434 × 844**. Reset to blank, answer only postcode 5000 and ownership, skip sizes and current plan. Use [suggested days](../design/README.md#suggested-days), Time of use, Unsure, and Balanced with a battery. No savings before a comparable reference. Counts below are suggestions and annual estimates in this sample.

| Journey | Expected household outcome |
| --- | --- |
| Solar and battery · 9 / 7 | 10 kW and 32 kWh. First action ends within the viewport. Star Battery Rewards and SolarMax, scroll, reach Shortlist and pin ZEROHERO first. Maximise earnings saves $296 vs $294 per year. Battery Rewards leads in summer above 10.29 kWh offered, SolarMax in winter. Set and forget explains the unavailable crossover. With Happy Hour current, show variable imports and no savings. Controlled load Yes hides charts. |
| Battery only · 6 / 4 | No resale or crossover. Check AGL access. Free 4 at $3.45 in winter changes to $5.13 on Set and forget, with four suggestions from six matches. |
| Solar only · 5 / 5 | Buy and sell tracks, no battery strategy or crossover. SolarMax exports 52.34 kWh directly in summer and 9.7 in winter. The unchanged prototype suggests Free 4 revision 704475. |
| Neither · 4 / 4 | Buy tracks only, no battery strategy or crossover. Free 4 covers 4 kWh of household use in summer and 18.8 in winter during free hours. |

## Other scenario groups

The middle column records current evidence and the rules to test independently in P9. The last column carries observable behaviour into P12. Keep the prototype checks until replacements or intentional differences are documented.

| Scenario in the script | Setup and expected result | P12 interaction to preserve |
| --- | --- | --- |
| Load the offline comparison · First visit and coverage | Adelaide monthly values match the CSV. Missing or malformed postcode, unsupported 0800 and unanswered equipment questions stop entry. HTTP(S) attempts and page errors fail the run. | Example works without a reference. Change restores 0800. Reset clears answers. |
| Default shortlist and energy limits | Both systems. SolarMax −$1.01 summer, 3.06 kWh winter refill. October energy balances. Dark days share free limits. Smaller inverter and export limit cap sales at 11 and 4.5 kWh. A weak premium cannot cover losses. | Show allowance labels and accessible terms for caps, fair use and rewards. |
| Sizes, lookup and strategy savings | Any, keep 704475, pin ZEROHERO. Balanced sells 8.25 kWh and saves $281 on SolarMax. Maximise sells 16.5. Set and forget avoids paid top-ups and forced sales. | Invalid capacity hides the verdict. Blank restores defaults. Partial name search, details, reference and chart recost together. |
| Annual reversal and summer crossover | Same pair at 4 kW. ZEROHERO vs Free 4 changes from $762 vs $749 to $719 vs $748 on Balanced. Full list favours FOUR4FREE by $58 vs current. At 5 kW SolarMax leads below 1.6 kWh, ZEROHERO above. At 10 kW SolarMax leads throughout. | Shortlist isolates the pair. Arrow and pointer change sides. Winter explains no spare solar. |
| Operating choices and reserve · Filters and shortlist | Disabling sales, grid charging or incentives survives strategy changes. Toggle the daily reward separately. A 32 kWh reserve leaves no spare energy. | Show why the chart disappears. Free and No VPP filters keep current pinned. Remove it, clear filters and recover from an empty shortlist. |
| Exact lookup and manual rates | Reject wrong brand, incomplete ID or wrong suffix. Blank export price holds exporting days only. Dark winter still costs $10.24. Explicit zero permits comparison. | Cancel preserves current. Prefill compatible values only. Render a custom title literally and recost after rate edits. |
| Optional sizes and assumption edits · Equipment changes and incompatible references | 6.6 kW and 9.5 kWh, then 24 kWh and 40% summer share gives 3.56 kWh offered. Solar alone cannot use ZEROHERO. Neither pays $5.80 on the manual example, then $4.60 after editing usage. | Retain edits through example, back, collapse and change. Hide irrelevant controls, ignore disabled values and explain incompatible references. |
| Free 4 choice and stars · Free 4 current plan · Free 4 pinned comparator | No controlled load. Lookup finds all four exact IDs despite filters. Against 704473, Balanced saves $308/year on 704475. Circuit references lack whole-home savings. | Keyboard choice, star, automatic suggestion and reference remain independent through strategy and filter conflicts. Restore the chosen revision when filters allow. |
| Free 4 missing exports and circuit holds | Both systems, keep 704473 at 4 kW. Unknown export leaves a $2.09 winter day but no annual cost. Only 704475 has a conditional credit here. | Exclude incomplete plans from crossover. Explain review and empty filter results. |
| AGL quote and charging hours · Origin versions and peak hours · Evening filters and pinned revisions | Both systems. AGL quote already includes GST. Dark day allows 11.2 kWh of cheap charging. Origin has 6 kWh of peak demand. At 8.25 kWh sales earn 26¢ vs 27¢ per kWh. | Inspect aligned prices, one-match folding and keyboard focus. Filter, star, find quote by name and exact circuit by ID. Keep circuit usage unresolved. |
| Adelaide selection and exact IDs · Dodo limits and standing offer | Eight retailers, 19 archived versions plus quote. Nine additional IDs. Dodo noon start leaves 3.9 kWh charging. Missing allowance holds dark days even without charging. Sunny day survives. Standing Offer charges all 30.8 kWh. | Show scope, dates and eligibility caveat. Dodo drops out of crossover at 11 kW and returns at 10. |
| FOUR4FREE export versions · Payment discount reversal · One-off credit scope | First 30 kWh at 10¢ then 6¢ or 8¢ then 5¢. Discount supply and usage by 3%, 2% or 0% before exports. At 4.4 kW paying on time flips ZEROHERO to FOUR4FREE by $9. | Focus discounts by keyboard. Keep edits until reset. A temporary $200 note stays on one version and leaves cost and verdict unchanged. |
| ZEROHERO without VPP membership | Both standard versions survive No VPP. Sign-up checkbox, inverter connection, excluded event credit, daily reward and evening incentive are distinct. | Explain conditions on either circuit and remove the incentive from the timeline when disabled. |
| Flow export tiers and unpriced imports | Maximise sells 15 + 1.5 kWh for possible $5.40 Happy Hour or $3.08 4Free credit. Wholesale imports keep net cost unknown. | Show hourly and daily limits, single-rate imports with timed exports and no invented rates in the editor. Preserve stars and unpriced current. |
| Sort without changing the comparison | Name, retailer, annual and seasonal orders preserve the comparison. Current stays first even if unpriced. Missing alternatives come last. | Re-sort on strategy change, align bars and retain order through shortlist and circuit filters. |
| Useful actions with both systems · Useful actions without solar | Set and forget removes Happy Hour from suggestions. No export, sales, charging or heating changes useful actions. Synthetic retailer cap keeps 2 of 11. Without solar, paid refills distinguish AGL and Origin. | All matches recovers hidden options even at zero suggestions. Honour kept versions, stars and outside-filter explanations. |
| Expanded comparison layout | ZEROHERO pinned, 15 options open. Widths 1280, 1024, 791, 768, 390 and 320 px. | Entry, editor, actions and bands fit. Timeline aligns, ticks clear, labels stay legible within the 1 px tolerance. Assumptions open between rows and charts. |
| Split and empty networks | Last, split 5000 in memory. Switching networks invalidates savings against the old reference. Empty network has no pick. | Explain the mismatch and let the household remove current and switch networks. |

## Coverage gaps and separate checks

- **P9 first five** · [Catalogue tests](catalogue.test.ts) exercise the [portable revisions](home-fixture.ts), ambiguity, scope, overlaps, changed bytes, withdrawal and unaffected Future X. [Household tests](home.test.ts) verify the $281.2106 solar-only purchase difference, both circuit holds, the winter reversal, a grid veto, missing inputs and exact thresholds. [Worker parity](browser.mjs) sends only the projected household catalogues and requests for these cases.
- **P9 Flow Power** · [Independent tests](flow.test.ts) exercise [4Free and both Happy Hour revisions](flow-fixture.ts). Check the $3.075 and $5.40 summer credits before display rounding, daily tier boundaries, direct solar displaced, reserve, inverter, vetoes, equipment exclusions, partial prices and adjusted import holds. Separate synthetic cases isolate the hourly and total caps. The [worker](browser.mjs) retains the ten original comparisons and adds eight including missing terms. The [shared example](../src/home/README.md#flow-power) needs an explicit daily tier interpretation and keeps excluded versions inspectable. Prototype filters, editor and pinning remain page checks.
- **Intentional differences** · The page alone gives 704475 the conditional credit by default. The new [shared rules](../src/home/README.md#shared-rules) hold all four stale credits until the test correction makes 704473 the solar-only choice. Future X keeps daily estimates and holds its annual amount at the example instant due to its listed end. Keep the [isolated probe](../audit/p8b.mjs) and page checks unchanged.
- **As rules migrate** · Browser examples sample values and sometimes call the guide directly. Add independent tests at, below and above limits, including the 30 kWh export tail currently checked by label, other shared caps, efficiency, reserve and crossover boundaries. Test missing vs zero, conflicting clocks, permissions, eligibility and incomplete seasons. Link tests here and review line and branch gaps separately from market coverage.
- **P12** · The single page stops at first failure. Reset cannot prove a clean browser context. Cover independent and parallel runs, keyboard and screen reader use, visual regressions, file recovery and local data handling with the [production frontend](../ROADMAP.md#p12-build-the-website). Geometry cannot establish comprehension or a 15-second shortlist. Real multi-network coverage, weekend offers and VPP events remain outside this sample.
