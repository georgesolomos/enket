# P8a · Should I switch plans?

[Open the plan comparison](household.html) · [Next task](../PROGRESS.md#next-steps) · [Roadmap](../ROADMAP.md#p8a-define-the-household-comparison)

The local comparison now starts with a blank postcode and two unanswered questions. Try **5000** for four archived Adelaide plans. All four equipment combinations have editable examples. Adding a current plan is optional. [The worked comparison](#first-comparison) is still available. Choose a battery strategy without re-entering anything. Broader SA coverage is next.

## Agreed product direction

A battery owner should be able to answer **“Which plans are worth looking at here?”** before doing any homework. Then help them see whether to stay with their current plan, how the answer changes in winter and how much energy they would have to sell to justify switching.

The household can change how it uses the battery when it changes plans. Keep household needs comparable and let charging and selling behaviour respond to each tariff. Historical grid readings reflect the old tariff and controller. Never make an upload or an hourly usage editor the way into the comparison.

### First visit

1. Ask for **postcode**, **Do you have solar?** and **Do you have a battery?** Keep the ownership answers independent and require an explicit answer to each. Preserve leading zeroes in postcodes. An unanswered question is different from “No”.
   Each Yes reveals an optional field for solar capacity (kW) or usable battery capacity (kWh). A blank uses the labelled example size. Show which sizes are examples alongside the results. Ignore hidden capacity fields when No is selected.
2. Show the comparison on the same page. Lead with local options, aligned buy and sell times, summer and winter indicative costs, filters and a shortlist. Show the seasonal bars and an export crossover when they help. Without a current plan, show comparative costs and the circumstances favouring each option. Avoid “Save $…” until a comparable reference exists.
3. Make **Add my current plan** easy to find. Keep precise sizes, VPP preferences, reserve, inverter limits, detailed seasonal assumptions and any later telemetry optional. Offer them where they could change the result. Keep the scan free of a time slider. The owner prefers **Comparison assumptions** directly below the plan rows, before the charts. The whole summary row toggles the panel and keeps key assumptions visible when closed. The shortcut above the table also opens it. Respect reduced motion. Edits flow back to **Change home**. Changing sizes resets suggested daily amounts.
4. Label the defaults as examples. Use 10 kW solar and 32 kWh usable storage where present. The owner supplied these sizes for examples. The 10 kW inverter, reserve, household demand and other assumptions in [Suggested days](#suggested-days) remain illustrative. A preview before entry can show the example home if clearly identified.

| Equipment | First useful comparison |
| --- | --- |
| Solar and battery | Compare midday refills, spare evening energy, premium export periods, winter resilience and control. |
| Battery only | Compare grid refills, time-of-use savings and reserve. Omit solar production and direct solar sales. Resale of stored grid energy needs separate evidence. |
| Solar only | Compare daytime feed-in, direct self-use and import exposure. Skip storage, battery earnings and battery controls. |
| Neither | Offer a simple usage example and show supply and import rates. Usage timing may matter more here. Keep refinement optional. |

Battery households are the priority. Start the other two paths with useful facts and a simple example where supported. The current battery assumptions would understate ordinary household purchases if reused unchanged without storage.

**Location** · Start P8a.1 with [the four portable records](../audit/sapn/matrix.json) for Adelaide 5000. Where multiple networks could apply, distinguish the candidates and offer optional clarification. If the sample lacks a postcode, say so and offer a clearly labelled example. Keep unavailable coverage distinct from a postcode with no matching offers. Do not relabel Adelaide prices for an unsupported area.

### Current plan lookup

Keep this lightweight. Start with the local offer list and the existing custom editor.

1. Choose a retailer from a dropdown. Search that retailer’s plans by name. On selection, fill the known rates, windows, tiers and conditions automatically. Use the selected offer directly so a timed plan keeps its shape.
2. If the plan is missing, offer **Find by plan ID**. Match the retailer and exact ID, preserving source suffixes and revision identity. If several versions could match, show distinguishing details such as network, start date and rate summary. Never silently substitute a similarly named plan.
3. If the ID is unknown, unavailable or unmatched, offer **Enter or edit rates**. Reuse reliable fields and leave missing values unknown. Label household overrides. Keep the option to skip or clear the reference at every step.

Pin the chosen plan when filtering. Clearly mark an old or closed plan used for comparison and keep it out of offers to join. Do not let catalogue refreshes or switching presets silently change the reference. If a reference amount is unsupported, preserve comparisons that still work and explain the missing saving. Building a comprehensive archive of discontinued plans can wait.

### Battery presets

**Balanced** is the starting point for battery households. Describe the action and trade-off first. Let the household change the strategy and then adjust the suggested values. The percentages are editable examples. Changing strategy resets the proposed shares and preserves the remaining settings.

| Preset | What the household does | Why choose it |
| --- | --- | --- |
| Set and forget | Set a recurring free charging timer where available. Use the battery for the home and never force a discharge to the grid. Surplus solar can still flow out. | Lower effort and more energy kept for later. |
| Balanced | Schedule useful refills and sell a moderate surplus after allowing for evening and overnight needs. | Manage the bill without relying on every earning opportunity. |
| Maximise earnings | Use more active scheduling or automation and sell more spare energy within the household’s limits. | Seek income while exposing the household to more refill risk and effort. |

Hold the equipment, weather and useful household demand fixed across offers. A preset may propose a larger buffer above a user's reserve floor but must respect the floor. Keep VPP membership, retailer control, grid charging, stored-energy sales and reward access separate. Changing a preset grants no rights or consent. Update the table, seasonal chart, current-plan difference and break-even together. Explain why a choice changed. If no crossover is reachable, say which plan leads over the tested range.

### P8a.2 design discussion

Use **Enket** and **plan comparison** throughout the product. Keep the existing first visit and one-page layout. Describe the action first, for example “Charge at midday and keep enough for tonight.” Show quantities and conditions when the household expands a plan. Leave detailed settings under Comparison assumptions.

**First trial.** Use the same weather, demand, hardware and starting charge for each offer, including the pinned reference. Account for any difference in finishing charge. Meet expected household needs and protect the owner's reserve before considering a sale. Balanced offers half of each month’s spare solar for sale. This leaves more room for unexpected use than selling all of it. On repeated days the unused share can instead flow out as direct solar. Maximise earnings can sell all the worthwhile surplus. Test this simple rule before adding a second percentage buffer. Neither strategy should sell when the lost daytime credit, later purchases or lost rewards outweigh the proceeds.

- Use the 10 kW solar and 32 kWh usable example. Use a 10 kW inverter and up to 10 kW of exports as separate editable assumptions. [SA Power Networks](https://www.sapowernetworks.com.au/industry/flexible-exports/) can vary the available export limit. The example assumes the battery can use the full shared inverter and a 6 kW grid import limit. Real limits need checking.
- Compare SolarMax's evening sales with what the same solar would earn during the day. On Free 4, include heating in the shared free window before charging. On Anytime, keep energy for home use when shifting it adds losses without a price advantage. Allow paid top-ups for home use when they reduce later costs. Skip paid charging for resale on these four examples. Even SolarMax's 16.5¢ overnight purchase costs about 18.28¢ per kWh delivered after losses and earns at most 15¢. Free charging does not establish resale rights.
- Keep ZEROHERO's possible $1 low-import reward and inclusive 10¢ export incentive separate under Comparison assumptions. Show whether excluding a benefit changes the choice. A day that demonstrably fails the import condition cannot earn the reward. Leave access and ambiguous boundaries conditional.
- Use the [monthly city guide](#monthly-solar-guide) for generation. The owner wants to see whether a plan generally suits the household. Skip detailed weather modelling, roof questions and personal data collection for this comparison.

### Monthly solar guide

The [eight capital city estimates](solar-kwh-per-kw-day.csv) give average daily generation in kWh per kW of panels for each month. Multiply by panel capacity once. For Adelaide with 10 kW, that gives roughly 63 kWh/day in January and 20 in June. Use the same generation for every plan and strategy. These are illustrative city estimates. They cannot tell us how much solar arrives during a particular free hour or what a roof will produce on a cloudy day.

Use [Energy.gov.au's typical daily output by city](https://www.energy.gov.au/solar/get-know-solar-technology/solar-panels) as the annual baseline. Scale it by each month's average daily horizontal solar exposure divided by the full period's daily average. This assumes generation varies in proportion to available sunlight. Roof direction, shading, inverter clipping and local weather can change the result. Only Adelaide is in the comparison. The browser check compares its offline values in [guide.js](guide.js) against the CSV.

Solar exposure comes from the [NASA POWER Project](https://power.larc.nasa.gov/docs/acknowledgements/) at NASA Langley Research Center. The [hourly point API](https://power.larc.nasa.gov/docs/services/api/temporal/hourly/) supplied all-sky horizontal radiation (`ALLSKY_SFC_SW_DWN`, Wh/m², UTC). Group hour midpoints by local standard month, 2016–2025 inclusive. Average over all calendar days, including leap days, and round the final factors to two decimals. The eight points (latitude, longitude) are Adelaide (-34.93, 138.60), Brisbane (-27.47, 153.03), Canberra (-35.28, 149.13), Darwin (-12.46, 130.84), Hobart (-42.88, 147.33), Melbourne (-37.81, 144.96), Perth (-31.95, 115.86), Sydney (-33.87, 151.21).

### Comparing uncertain offers

| Evidence | What the household sees |
| --- | --- |
| A published feature with an unresolved condition | Show the feature with the short caveat beside it. Put evidence and detail in the row. |
| A useful estimate depends on an assumption | Label it indicative, state the assumption and explain how to test its impact. For example, switch off conditional rewards. |
| A required price or permission has no defensible basis | Keep the offer and unaffected facts. Withhold the dependent amount, saving or winner claim. State what would resolve it. |
| A confirmed exclusion or owner veto | Explain the conflict. If it affects only a bonus, retain the plan without that bonus. |

For example, keep OVO’s listed 1¢ visible with the conflicting dates. A labelled test of the credit does not establish battery resale rights. A missing export rate is different from ZEROHERO’s published daytime 0¢. Do not present supply alone as a complete cost or a missing allowance as unlimited.

## Existing prototype

### First comparison

Choose **5000**, **Yes** and **Yes** or try the Adelaide example. Leave 10 kW solar and 32 kWh usable storage. Choose **Add my current plan → GloBird → Use ZEROHERO**. With Balanced, the [four archived offers](../audit/sapn/README.md) give these indicative results at the suggested settings.

| Plan | Summer day | Winter day | Annual example vs ZEROHERO |
| --- | ---: | ---: | ---: |
| GloBird ZEROHERO | $0.36 | $2.13 | Current |
| CovaU SolarMax | $1.01 credit | $1.96 | Save $281 |
| OVO Free 4 | $1.68 | $2.44 | Pay $296 more |
| Future X Anytime | $0.63 | $4.00 | Pay $390 more |

SolarMax leads for this home under all three strategies. Each summer example day can deliver 28.5 kWh above reserve from a full battery. After 12 kWh of evening and overnight demand, Balanced proposes selling 8.25 kWh. SolarMax earns 15¢ for each kWh but gives up a 5¢ daytime credit on about 1.11 kWh to deliver it. ZEROHERO gives up no daytime credit and earns 10¢ if eligible.

**Try 4 kW solar** with the same battery. Set and forget favours Free 4 ($749/year) over ZEROHERO ($762). Balanced sells about 2.36 kWh on an average summer evening on ZEROHERO, bringing its annual example to $719 against $748 for Free 4. Switch off the $1 reward to test that dependence. Free 4 still leads in winter.

**Try 5 kW solar** for a close summer decision. SolarMax leads below 1.60 kWh offered per evening and ZEROHERO above it. Tap the chart or use the arrow keys. At 10 kW the extra daytime credit keeps SolarMax ahead throughout. The graph varies each month's proposed share together and shows the weighted average kWh offered. Actual sales differ by plan. Recalculate at each monthly bend where daytime exports are displaced or ZEROHERO's 15 kWh incentive runs out. The 10 kW ceiling keeps solar sales in the three-hour window within SolarMax's first 30 kWh.

The original fixed-flow comparison remains in commit `5d40d1a`. To replay it without touching the working tree, extract that commit's design directory with `git archive 5d40d1a design | tar -x -C "$temporary_directory"` into an empty temporary directory. Its 4.86 kWh crossover assumed no change to daytime sales. The current guide accounts for that trade-off.

### Suggested days

- **Demand** · Every plan serves 4 kWh from midnight to 4 am, 4 kWh from 11 am to 3 pm and 8 kWh from 4 to 8 pm. Winter adds 3.7 kW of heating from 11 am to 3 pm. The heating and evening load are editable. The import limit is 6 kW.
- **Solar** · Use a repeated day for each month, weighted by calendar days. Summer covers October through March (182 days) and winter April through September (183 days). Spread 60% of summer generation and 80% of winter generation evenly over 11 am to 3 pm. Split the rest equally over 8–11 am and 3–4 pm in summer, or 9–11 am in winter. This rough timing shapes the free charging opportunity. The city data only provides daily totals.
- **Storage** · Solar serves the house first. Cover later evening demand and then overnight demand from surplus solar, eligible free imports, then cheaper paid top-ups if enabled. The illustrative controller leaves midday shortfalls to the grid. It assumes repeating conditions and the same stored energy at the start and end, with no net draw from yesterday. It can plan ahead for each monthly example. It does not forecast changing weather. Protect up to 2 kWh by default and allow 95% efficiency each way.
- **Charging** · Use free hours after the house, subject to connection and inverter headroom. Stop at 24 kWh combined for Free 4. Set and forget uses no paid battery charging. Otherwise allow Free 4's 10–11 am and 3–4 pm shoulder periods and a 4–6 am top-up where worthwhile. No paid or free grid energy is resold.
- **Exports** · Only shift spare solar for a higher evening price that covers foregone direct credits. Use otherwise constrained surplus first. Never force battery sales under Set and forget. Direct solar exports still apply. Both the export and inverter examples default to 10 kW. Change them independently.
- **Pricing** · Use local hours, an illustrative 10% GST uplift on listed purchases and supply, and no uplift on export prices. If selected, the inclusive ZEROHERO 10¢ credit applies to the first 15 kWh at 6–9 pm, then 2¢. Separately assume the $1 reward on 85% of days with no modelled imports during that interval. Rates, eligibility, benefit interactions and equipment permissions are conditional. Annual examples exclude fees beyond supply, switching costs, wear and special events.

### Other household examples

The same household demand applies throughout. A battery-only home compares timers against cheaper paid top-ups without exports. With no solar, winter heating leaves 1.3 kW for the charger, giving 3.9 or 5.2 kWh in three or four free hours. Balanced and Maximise earnings can coincide because there is no spare solar. Solar-only homes use generation directly and export surplus. Homes with neither buy all demand. Skip battery controls for both. These examples compare tariffs within each setup.

### Current plan and filters

Search by retailer and name, or match the exact ID including @EME. A match uses the embedded revision, including its time bands, tiers and caveats. The four-offer sample has one revision per retailer. All four are historical examples with unconfirmed availability. There is no closed-plan archive. A network selector appears only for multiple candidate networks, currently exercised by a temporary test fixture.

**Enter or edit rates** creates a household override. The editor reuses compatible fields from an already selected plan. A failed search supplies no rates. Manual prices are flat or representative daytime and evening rates without special windows, caps, fees or rewards. Blank evening fields explicitly inherit daytime rates. Leave an unknown export rate blank or enter zero for a confirmed zero. A missing price with positive exports withholds the affected day and annual comparison. **Change plan → Clear current plan** restores annual costs alone. All changes stay in the tab.

The current plan stays pinned as a reference even when a filter removes alternatives. Filters intersect. A star marks a shortlist candidate. **No VPP** excludes compulsory membership. The [customer report](../src/interpret/vpp.ts) supports optional membership on this one ZEROHERO revision. When comparing it as an alternative under No VPP, place it in review until access is confirmed. When it is current, leave the reference intact. Membership, control, reward access and export rights are separate questions. An explicit No to either ownership question rules out ZEROHERO. Blank sizes use the example. An invalid size retains the timeline and withholds estimates until corrected.

### What still needs checking

SolarMax assumes local time and successive tiers. The fixed AEST alternative shifts both windows by half an hour and appears in the row details. Free 4 can reach its 24 kWh fair-use threshold under heating with no solar. The public [1¢ listing](../audit/sapn/README.md#free-4) conflicts with the archived dates. ZEROHERO has conflicting daily and 28-day terms, possible pauses and unconfirmed benefit access. The Anytime example assumes the standard kWh unit. Keep each uncertainty attached to the affected term.

## Owner feedback and next decision

The owner found the first text-heavy cards impenetrable. The next version split decisions across tabs and showed fixed purchase examples that excluded the reason for choosing a battery plan. The owner wants the speed of the earlier SA prototype, an opinionated starting point and a comparison against the existing plan. The new page supersedes both earlier designs. Keep the first view free of a time slider. Place editable seasonal assumptions below the results.

The owner has agreed to [P8a.1 through P8a.3](../ROADMAP.md#p8a1-first-visit). The first visit and strategies have automated and visual checks. Next widen the local SA comparison, preserving useful uncertain offers. Help households find distinct options quickly. In the owner's CheaperLiving screenshots, both the table and cards repeat similar names and figures across IDs. Some rows show supply alone beside complete-looking annual estimates. Treat these as design warnings. The screenshots cannot establish whether the underlying terms match.

For P8a.3, group equivalent variants only when supported by evidence. Keep each ID accessible and explain differences that matter to the household. A tariff, meter requirement, export right or membership condition can change the choice even if the example totals match. Keep unpriced usage out of annual rankings. Preserve the import window labels and their conditions, including the conflicting ZEROHERO reset and Free 4 fair-use threshold.

Later, show which parameters each strategy changes, distinguish edited settings and consider locally saved configurations. The owner prefers to polish the experience before asking friends to try it. The 15-second shortlist target remains unmeasured. The planned nationwide beta will reach hobbyist groups across Australia.

Keep this design exercise separate from production billing and v1 reports. The backend assessment follows the product work.

Run `mise exec -- node test/scanner.mjs` with the project's Chromium shell to check the page offline.
