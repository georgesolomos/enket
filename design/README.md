# P8a · Should I switch plans?

[Open the plan comparison](household.html) · [Next task](../PROGRESS.md#next-steps) · [Roadmap](../ROADMAP.md#p8a-define-the-household-comparison)

The local comparison now starts with a blank postcode and two unanswered questions. Try **5000** for the [eleven-plan Adelaide selection](#expanded-adelaide-selection). All four equipment combinations have editable examples. Adding a current plan is optional. [The worked comparison](#first-comparison) is still available. Choose a battery strategy without re-entering anything. Open [Compare versions on Free 4](#p8a3a-free-4-worked-case) to see what changes outside free hours.

**Prototype scope** · Use this page to explore decisions and preserve worked examples. The [production frontend](../ROADMAP.md#p12-build-the-website) will be a separate implementation backed by the shared comparison engine. Keep these files out of the production build.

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

### Explaining the battery assumptions

The owner found the five checkboxes under the sliders hard to interpret. For the final product, separate what the household wants the battery to do from what the retailer allows or pays. Explain why a control is inactive and show the effect of a change on the affected plan. Keep the two ZEROHERO benefits with the plan, including the frequency setting. These examples describe the current behaviour.

| Household question | Effect in the example |
| --- | --- |
| Can the battery charge from the grid? | Switching this off removes both paid and free grid top-ups. Solar can still charge the battery. |
| Can I use free power to charge the battery? | Switching this off leaves free household use intact. Cheaper paid top-ups remain possible under Balanced and Maximise earnings. |
| Can I sell spare solar from the battery in the evening? | Switching this off leaves direct solar exports intact. Set and forget already skips scheduled sales. No strategy resells grid energy. |
| Does ZEROHERO pay me the higher evening rate? | Test 10¢ total per kWh for the first 15 kWh at 6–9 pm, then 2¢. Switching this off leaves the 2¢ base rate. |
| How often could I earn ZEROHERO’s $1 for avoiding evening imports? | The guide tests days with no 6–9 pm imports. At 85%, the example averages 85¢ per qualifying day. Switching this off leaves the export rate unchanged. |

A person should be able to explain what changes without knowing the contract terms. Keep uncertain retailer conditions explicit and testable without asking the household to certify them.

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

Choose **5000**, **Yes** and **Yes** or try the Adelaide example. Leave 10 kW solar and 32 kWh usable storage. Choose **Any** under Usage rates for Future X. In **Compare versions** keep Free 4’s cheaper top-ups without controlled load (OVO704475MRE26@EME). Choose **Add my current plan → GloBird → Use ZEROHERO** without controlled load (GLO1127666MRE2@EME). With Balanced, the [pilot offers](../audit/sapn/README.md), [AGL and Origin](#agl-and-origin-evening-exports) and [additional Adelaide cases](#expanded-adelaide-selection) give these indicative results at the suggested settings.

| Plan | Summer day | Winter day | Annual example vs ZEROHERO |
| --- | ---: | ---: | ---: |
| GloBird ZEROHERO | $0.36 | $2.13 | Current |
| CovaU SolarMax | $1.01 credit | $1.96 | Save $281 |
| OVO Free 4 | $1.68 | $2.44 | Pay $296 more |
| Future X Anytime | $0.63 | $4.00 | Pay $390 more |
| Origin Battery Earner | $0.99 credit | $3.45 | Save $4 |
| AGL Battery Rewards | $0.70 credit | $3.00 | Save $33 |
| Dodo Solar Sharer | $1.41 | $2.26 | Pay $214 more |
| AGL Standing Offer | $1.80 | $4.04 | Pay $612 more |
| GloBird FOUR4FREE | $1.10 | $2.51 | Pay $202 more |
| Flow Power 4Free | Unknown | Unknown | Wholesale adjustment |
| Flow Power Happy Hour | Unknown | Unknown | Wholesale adjustment |

SolarMax leads under Set and forget and Balanced. With Maximise earnings the AGL quote edges ahead by about $2/year, small enough that a change in rates or export access could reverse the order. Each summer example day can deliver 28.5 kWh above reserve from a full battery. After 12 kWh of evening and overnight demand, Balanced proposes selling 8.25 kWh. SolarMax earns 15¢ for each kWh but gives up a 5¢ daytime credit on about 1.11 kWh to deliver it. ZEROHERO gives up no daytime credit and earns 10¢ if eligible.

**Try 4 kW solar** with the same battery. With FOUR4FREE now included, its annual example leads at $704 under Set and forget and $661 under Balanced. The original pair still switches. Keep ZEROHERO as current, star OVO Free 4 and choose Shortlist. Set and forget favours Free 4 ($749/year) over ZEROHERO ($762). Balanced sells about 2.36 kWh on an average summer evening on ZEROHERO, bringing its annual example to $719 against $748 for Free 4. Switch off the $1 reward to test that dependence. Clear the shortlist filter to compare FOUR4FREE’s $1.94 winter day with Free 4’s $2.08.

**Try 5 kW solar** for a close summer decision. SolarMax leads below 1.60 kWh offered per evening and ZEROHERO above it. Tap the chart or use the arrow keys. At 10 kW the extra daytime credit keeps SolarMax ahead throughout. The graph varies each month's proposed share together and shows the weighted average kWh offered. Actual sales differ by plan. Recalculate at each monthly bend where daytime exports are displaced or ZEROHERO's 15 kWh incentive runs out. The 10 kW ceiling keeps solar sales in the three-hour window within SolarMax's first 30 kWh.

The original fixed-flow comparison remains in commit `5d40d1a`. To replay it without touching the working tree, extract that commit's design directory with `git archive 5d40d1a design | tar -x -C "$temporary_directory"` into an empty temporary directory. Its 4.86 kWh crossover assumed no change to daytime sales. The current guide accounts for that trade-off.

### P8a.3d worked journeys

Start with a blank visit to 5000, leave sizes empty and skip the current plan. [The plan comparison check](../test/plan-comparison.mjs) exercises both 390 and 1434 px layouts. These are illustrated choices for the backend review. No household has been confirmed eligible.

| Household | What to check |
| --- | --- |
| Solar and battery | Balanced shows nine suggestions with seven annual estimates. Star Battery Rewards and SolarMax, choose Shortlist, pin ZEROHERO and switch to Maximise earnings. The reference stays first even without a star. |
| Battery only | Six suggestions, four annual estimates. Compare the [Free 4 versions](#p8a3a-free-4-worked-case). Set and forget changes the suggested version and leaves four plans with free timers. Check access for the two paid charging examples. |
| Solar only | Five suggestions with annual estimates. SolarMax values direct exports, with 52.34 kWh/day in summer versus 9.7 in winter. No battery schedules or forced sales. |
| Neither | Four suggestions with annual estimates. On Free 4 the example house uses 4 kWh in free hours in summer and 18.8 in winter. The same paid demand remains outside the window. |

**Close annual choice** · With the two starred plans and ZEROHERO, Battery Rewards saves an indicative $296/year against ZEROHERO and SolarMax saves $294. Battery Rewards pays 26¢ on eligible evening sales and SolarMax offers a free winter refill. In Export break-even select Battery Rewards and SolarMax. The summer lead changes at 10.29 kWh offered per evening. The active example offers 16.5 kWh. Battery Rewards leads in summer and SolarMax in winter. Check export access before relying on a $2 annual difference. The comparison with evening sales switched off on the same plan measures a different decision.

**Unpriced current plan** · Clear the shortlist filter and pin Happy Hour. Its variable imports prevent an annual saving. The first 15 kWh at 35¢ and 1.5 kWh at 10¢ give a possible summer export credit of $5.40/day before supply and imports. 4Free gives $3.08 on the same volumes. Both stay visible. Selecting controlled load Yes leaves no whole-home annual comparison or crossover in this sample.

Also replay the [4 and 5 kW cases](#first-comparison), the [4.4 kW discount reversal](#payment-discounts) and the [curation decisions and gaps](#p8a3c-household-action-review). Keep distinct reasons for missing amounts, version mismatches and blocked actions. Use the pinned plan, the exact selected versions and the same assumptions across the table and charts.

### AGL and Origin evening exports

Both offers pay more for eligible exports from 5–9 pm. Keep the common 6–9 pm sale example within those hours. With Balanced the example household earns more on Origin in summer but pays less on AGL in winter. AGL allows a cheaper daytime refill. The estimated annual costs are $423 for AGL and $452 for Origin. Check battery scheduling, network limits, tariff access and the absence of a government feed-in scheme. Without solar, the page shows conditional usage examples and withholds the annual result pending confirmation.

- **[AGL Battery Rewards](https://www.agl.com.au/residential/energy/compare-plans/battery-rewards-plan)** · The owner provided a postcode 5000 SA Power Networks time-of-use quote. The SA-selected retailer page confirms 26¢/kWh total at 5–9 pm and 1¢ otherwise. The household controls exports. VPP enrolment is separate. Confirm the solar battery, digital meter and 10 kVA per phase inverter or export limit. The 174.603¢ daily supply and import rates already include GST. Pay 48.004¢ at 6–10 am and 3 pm–1 am, 22.055¢ at 10 am–3 pm and 31.207¢ at 1–6 am. Of the 4 kWh midnight load, 1 kWh falls at peak. AGL offers the Basic Plan Information Document on request. Keep this illustrative quote separate from the archive and confirm the address-specific rates. No street address, gas product, AER benchmark or controlled-load terms are used.
- **[Origin Battery Earner](https://www.originenergy.com.au/solar/battery-plans/origin-battery-earner/)** · The three SA Power Networks records in the 26 December collection began 27 October 2026. The guide applies its illustrative uplift once to $1.673/day, 53.6¢/kWh at 5–9 pm and 30¢ otherwise. With uniform 4–8 pm demand, 6 of 8 kWh fall at peak. [Origin’s SA export window](https://www.originenergy.com.au/solar/battery-plans/) pays 27¢/kWh and the records list 2¢ otherwise. Check smart metering, net metering and the 50 kW inverter or export condition. Rates and export limits can change.
- **Origin versions** · ORI1214874MRE1@EME covers general use. ORI1206310MRE1@EME adds a separate single-rate circuit at 20.172¢/kWh before uplift. ORI1214875MRE1@EME lists 12.679¢ from 9:30 am to 4:30 pm, 26.125¢ from 11:30 pm to 6:30 am and 38.324¢ otherwise before uplift. All three general schedules match. Compare the circuit terms on the bill. The guide excludes separate circuit consumption and never uses it to charge the battery.

### Expanded Adelaide selection

**Coverage** · The local comparison contains 19 archived revisions and one AGL quote across eight retailers. The 26 December 2026 SA Power Networks study found 624 in-date records at 5000. These eleven plans are worked cases from that larger set and the supplementary quote. None has confirmed household eligibility or an approved bill.

With both systems, example sizes, Balanced and no current plan, **Time of use** and **Unsure** show nine rows. Six list free hours and seven have timed exports, with overlap. Seven have indicative annual costs. Select **Any** for eleven rows and nine annual costs. The counts below the rows describe matching alternatives only. The counts exclude the pinned reference and any retained choices outside the filters. Only annual examples enter the charts, picks and savings comparisons.

#### Why these plans appear by default

The [comparison](household.html) uses a hand-picked sample to show different ways a household could use its battery. It never searches the 624 regional records in the browser. With postcode 5000, both systems and blank sizes, the first visit works as follows.

1. **Which plans appear?** Time of use reflects the tariffs the owner saw in address-level quotes. It filters general **import** rates. Controlled load starts on Unsure, which keeps both circuit types available. The VPP, free window, evening boost and shortlist filters start off. The page checks each exact version before grouping the matches by plan.
2. **Which version appears?** Unsure favours general supply without controlled load. Free 4 compares priced versions for the selected strategy, with a [winter fallback](#p8a3a-free-4-worked-case). Other families take the first matching version for that circuit type. A matching manual choice takes precedence. A pinned reference stays independent.
3. **Why suggest it?** [Curation](curation.js) reads the selected version’s summer and winter examples. Look below the timeline for an action and what could change it. Keep up to two suggestions per retailer and twelve overall in the sample. The preset can change membership and the suggested version. It no longer sets the display order.
4. **Which plans enter the picks?** Among the displayed matching alternatives and the independent reference, the page compares only rows with annual estimates. It shows the lowest combined example and the lowest summer and winter days. A strategy change can change both the actions and the prices. A star or explicit choice can add a matching row labelled **Kept** beyond the automatic suggestions. Outside-filter choices remain for inspection only.

| Default row | Decision the example helps a household explore |
| --- | --- |
| GloBird ZEROHERO | Can the battery avoid evening imports and earn a daily reward while the owner manages it independently? |
| CovaU SolarMax | Is it worth giving up a daytime solar credit to sell later, with cheap overnight power as a fallback? |
| OVO Free 4 | How much of the four-hour refill remains after winter heating, and is a paid top-up worthwhile? |
| Origin Battery Earner | Should the battery cover expensive 5–9 pm home use before selling surplus at 27¢/kWh? |
| Dodo Solar Sharer | How does starting free charging at noon change the cost of heating from 11 am? |
| GloBird FOUR4FREE | How much do four free hours and evening sales help with or without payment discounts? |
| Flow Power 4Free | Is a capped four-hour refill worth a lower evening credit than Happy Hour offers? |
| Flow Power Happy Hour | How much could the first 15 kWh of evening sales earn if the household accepts variable import costs? |
| AGL Battery Rewards | How does a cheaper 10 am–3 pm refill affect the trade-off against Origin’s slightly higher evening credit? |

**Sort by** starts on Retailer A–Z, then plan name within each retailer. The owner found the automatic action grouping hard to follow across presets. Keep this order stable across strategies and views. Plan name A–Z is also available. Annual, summer and winter cost sorts use the corresponding unrounded example, lowest first, with missing amounts last. Equal amounts use retailer order. Keep the current plan first and out-of-filter choices at the end for inspection. Seasonal bars follow the table. Sorting alone cannot change the picks, versions or chart pair.

**All matches** respects equipment and active filters. **Any** adds Future X Anytime and AGL Standing Offer. Happy Hour’s single-rate imports give it a second version in the same row. **Single rate** shows those three plans for the example home on Balanced. **Shortlist** shows matching starred versions independently of curation. The current plan lookup still searches every local version.

With blank sizes, no reference, Unsure and no other filters, each cell shows suggestions out of matching plans. The last column uses both import tariff types.

| Home | Strategy | Time of use | Any |
| --- | --- | --- | --- |
| Solar and battery | Balanced or Maximise earnings | 9 of 9 | 11 of 11 |
| Solar and battery | Set and forget | 8 of 9 | 10 of 11 |
| Battery only | Balanced or Maximise earnings | 6 of 6 | 7 of 8 |
| Battery only | Set and forget | 4 of 6 | 5 of 8 |
| Solar only | Direct use and export | 5 of 5 | 7 of 7 |
| Neither | Household use | 4 of 4 | 5 of 6 |

ZEROHERO and both Flow Power examples require solar and storage. Without solar, AGL Battery Rewards and Origin Battery Earner withhold annual costs until access is confirmed. A dash does not rule out a useful action.

#### P8a.3c household action review

Before changing selection, replayed the three strategies in Chromium at `ca793ea` with 5000, blank sizes, no reference, Unsure, then both Time of use and Any. These are average example days. Use the questions above to decide which actions merit a place.

- **Solar and battery** · Balanced shifts 8.25 kWh on a summer evening and Maximise earnings shifts 16.5. Keep the two 5–9 pm offers separate. Origin pays 1¢ more for exports and concentrates peak purchases in those four hours. AGL offers cheaper daytime charging but its afternoon peak lasts until 1 am. Both still illustrate different ways of timing home use when sales stop. Flow’s Happy Hour has no free import window and no daytime credit. Suggest it only with an actual evening sale. Keep 4Free for a sale or useful free hours even though purchases are unpriced. On Set and forget the winter house still draws 0.8 kWh there and charges 3.06 kWh. Keep the different GloBird rewards and four-hour refill, OVO’s shared threshold, Dodo’s later start and SolarMax’s daytime credit and overnight fallback.
- **Battery only** · Of six time-of-use matches, four offer free timers. Heating leaves 3.9 kWh of charging at SolarMax and Dodo versus 5.2 at OVO and FOUR4FREE. Their start times, paid hours and excess terms differ. Balanced and Maximise earnings coincide. AGL takes 11.2 kWh of paid winter charging at 10 am–3 pm. Origin takes 6.65 kWh at 4–6 am for the evening peak. Keep each only when the example actually uses its paid refill. Neither grants access without solar or permission to resell grid energy. Set and forget uses neither.
- **Any** · The flat plans illustrate the same anytime purchase routine. With daytime exports, contrast 3¢ with 0¢. Otherwise use Future X as the familiar single-rate example when both match. Keep AGL Standing Offer separately accessible. Similar rounded costs establish neither identical contracts nor interchangeable access. Happy Hour’s second import type remains a version.
- **Gaps** · No weekend-specific routine, separately modelled VPP events or genuinely low fixed-charge alternative in this selection. SolarMax has the lowest listed example supply here, but address and clock checks still matter. Do not pad a smaller household list to eight or use an unconfirmed bonus to fill a gap.

#### Evidence and assumptions

The new cases use the same illustrative local clock and purchase uplift as the pilot. Supply and purchase rates below precede that uplift. All credits are in cents per kWh.

- **Dodo Solar Sharer** · Compare the noon–3 pm refill with OVO’s earlier start. On a battery-only winter day, the house buys 4.7 kWh at 11 am and uses 14.1 kWh in free hours, leaving 3.9 kWh of charging headroom. Balanced can buy another 9.40 kWh at 17.8756¢ from 10 am to noon and 3–4 pm. The general version lists 24 kWh/day free then 17.8756¢. The controlled-load version omits both limit and excess price. Withhold days depending on free use, including heating alone. Keep the sunny summer result when the window is unused. The 1¢ credit through June 2027 requires eligible solar with panels and inverter each at most 10 kW. Larger panels leave days with direct exports unpriced. Check Type 4 or 4a access.
- **GloBird FOUR4FREE** · Both versions share 30 kWh of free general use at 11 am–3 pm, then 20¢. At 4–11 pm the first 30 kWh of exports earn 10¢ then 6¢ without controlled load, or 8¢ then 5¢ with it. On 8.25 kWh, that first rate changes the credit by 16.5¢. Daily examples assume the daily reset and 0¢ at other times from the wording. The structured export periods say yearly and the 0¢ entry covers only 11 pm–midnight. Confirm those terms and stored solar rights. Check smart metering. Both exact revisions list the [same payment conditions](#payment-discounts). Include the general version in indicative annual comparisons. The separate circuit remains unpriced.
- **GloBird ZEROHERO** · The two records independently list the same general prices and benefits. Both require eligible solar, battery and smart metering. [GloBird confirms VPP participation is optional](../audit/sapn/README.md#zerohero) on standard ZEROHERO. Both versions remain available under **No VPP**. Sign-up requires a consent checkbox. Without the inverter details the household stays disconnected and can schedule the battery itself. The $1/kWh VPP event credit is excluded from the guide. Keep the separate $1/day low-import reward and 10¢ evening incentive conditional.
- **Flow Power** · The selected Battery + Solar versions require both systems and a smart meter. Check direct debit and metering fees. Both Happy Hour tariffs offer 35¢ for the first 15 kWh daily from 5:30–9:30 pm then 10¢. On 4Free the rates are 20¢ then 5¢, plus an 11 am–3 pm refill capped at both 8 kWh per hour and 32 kWh total. Other exports earn 0¢. Maximise earnings sells 16.5 kWh at 6–9 pm in the summer example, giving conditional credits of $5.40 and $3.075 respectively. The 35.581818¢ purchase estimate reflects 5 kW solar and 12.5 kWh storage. Actual imports depend on a monthly adjustment against five-minute wholesale prices. Keep the import tariff type, supply, free opportunity and conditional sales. Withhold net costs and never prefill an estimated purchase rate in the editor.
- **AGL Standing Offer** · The two annual blocks either side of 4,000 kWh both cost 38.1002¢. Assume the standard kWh unit and omit optional GreenPower. Check the applicable network tariff. Compare the listed 0¢ credit with Future X’s 3¢ when the house has daytime surplus. This archived record is separate from the Battery Rewards quote.

The [page](household.html) embeds the exact IDs, updates and start dates. The nine additions are listed below. For each pair, the second ID has controlled load except Happy Hour, where it has single-rate imports. General supply never includes separately billed usage or battery access to that circuit.

| Plan | Archive ID including source suffix | Supply AUD/day |
| --- | --- | ---: |
| Solar Sharer | DOD1110329SRE1@EME, DOD1212809SRE1@EME | 1.636829 |
| FOUR4FREE | GLO1221670MRE1@EME, GLO1221671MRE1@EME | 1.80 |
| ZEROHERO with controlled load | GLO1127667MRE2@EME | 1.85 |
| Happy Hour | FP11199048MRE2@EME, FP11199047MRE2@EME | 2.275208 |
| 4Free | FP11199378MRE1@EME | 2.27520775 |
| Standing Offer | AGL15385SRE34@EME | 1.636828 |

### Payment discounts

Choose **Discounts** above the table or open **Comparison assumptions**. Direct debit and Pay on time start on for every home. These are editable examples. They do not authorise payment or establish eligibility. Changing strategy or sizes preserves them. Reset example values restores both.

- Both FOUR4FREE revisions list 2% for paying on time. The extra 1% explicitly requires paying on time by direct debit. Assume the two percentages add on the same usage and supply charges, including paid refills. Assume 2% with on-time payment alone and 0% whenever on-time payment is off. Check that both discounts can apply together.
- Supply and timeline prices stay as listed in the example. The breakdown deducts the discount before export credits, with no intermediate rounding. On the 10 kW Maximise earnings summer day, $1.98 supply × 0.97 − $1.65 evening credit gives $0.2706. Against ZEROHERO the annual difference falls from $206 more to $180 more. ZEROHERO’s separate $1 reward is counted only once.
- **Try 4.4 kW solar** with the 32 kWh example and Balanced. FOUR4FREE at about $639 edges ahead of ZEROHERO at $648. Turn off Pay on time and FOUR4FREE rises to $661, reversing the choice. Confirm the discount and export conditions before relying on a small difference.
- One-off sign-up credits belong on the exact plan as a note only. They do not enter the controls, prices, savings, charts or picks. None is documented in this selection. The plan comparison check injects a temporary note on one version to test its scope.

### Suggested days

- **Demand** · Every plan serves 4 kWh from midnight to 4 am, 4 kWh from 11 am to 3 pm and 8 kWh from 4 to 8 pm. Winter adds 3.7 kW of heating from 11 am to 3 pm. The heating and evening load are editable. The import limit is 6 kW.
- **Solar** · Use a repeated day for each month, weighted by calendar days. Summer covers October through March (182 days) and winter April through September (183 days). Spread 60% of summer generation and 80% of winter generation evenly over 11 am to 3 pm. Split the rest equally over 8–11 am and 3–4 pm in summer, or 9–11 am in winter. This rough timing shapes the free charging opportunity. The city data only provides daily totals.
- **Storage** · Solar serves the house first. Cover later evening demand and then overnight demand from surplus solar, eligible free imports, then cheaper paid top-ups if enabled. The illustrative controller leaves midday shortfalls to the grid. It assumes repeating conditions and the same stored energy at the start and end, with no net draw from yesterday. It can plan ahead for each monthly example. It does not forecast changing weather. Protect up to 2 kWh by default and allow 95% efficiency each way.
- **Charging** · Use free hours after the house, subject to connection and inverter headroom. Stop at 24 kWh combined for Free 4. Set and forget uses no paid battery charging. Otherwise allow a 4–6 am top-up where worthwhile. On the two Free 4 versions with cheaper shoulder prices, test a 10–11 am and 3–4 pm refill. On Dodo test 10 am–noon and 3–4 pm. On AGL Battery Rewards test 10 am–3 pm. Each refill uses available headroom after home use. No paid or free grid energy is resold.
- **Exports** · Only shift spare solar for a higher evening price that covers foregone direct credits. Use otherwise constrained surplus first. Never force battery sales under Set and forget. Direct solar exports still apply. Both the export and inverter examples default to 10 kW. Change them independently.
- **Pricing** · Use local hours, an illustrative 10% GST uplift on archived purchases and supply (only the separate AGL Battery Rewards quote already includes GST), and no uplift on export prices. If selected, the inclusive ZEROHERO 10¢ credit applies to the first 15 kWh at 6–9 pm, then 2¢. Separately assume the $1 reward on 85% of days with no modelled imports during that interval. Rates, eligibility, benefit interactions and equipment permissions are conditional. Annual examples exclude fees beyond supply, switching costs, wear and special events.

### Other household examples

The same household demand applies throughout. A battery-only home compares timers against cheaper paid top-ups without exports. With no solar, winter heating leaves 1.3 kW for the charger, giving 3.9 or 5.2 kWh in three or four free hours. Balanced and Maximise earnings can coincide because there is no spare solar. Solar-only homes use generation directly and export surplus. Homes with neither buy all demand. Skip battery controls for both. These examples compare tariffs within each setup.

### Current plan and filters

Search by retailer and name, or match the exact ID including @EME. A match uses the embedded revision, including its time bands, tiers and caveats. The sample includes four Free 4 revisions, three Battery Earner revisions and the [expanded selection](#expanded-adelaide-selection). AGL Battery Rewards uses a separate retailer quote with no archived ID. Search by name. Availability is unconfirmed throughout. Lookup includes versions outside the discovery filters. There is no closed-plan archive. A network selector appears only for multiple candidate networks, currently exercised by a temporary test fixture.

**Enter or edit rates** creates a household override. The editor reuses compatible fields from an already selected plan. A failed search supplies no rates. Manual prices are flat or representative daytime and evening rates without special windows, caps, fees or rewards. Blank evening fields explicitly inherit daytime rates. Leave an unknown export rate blank or enter zero for a confirmed zero. A missing price with positive exports withholds the affected day and annual comparison. **Change plan → Clear current plan** restores annual costs alone. All changes stay in the tab.

The current plan stays pinned as a reference even when a filter removes alternatives. Filters intersect. A star marks a shortlist candidate. **No VPP** excludes compulsory membership. Both ZEROHERO versions support self-scheduling. Show the required sign-up checkbox separately and keep the current plan pinned. Membership, control, reward access and export rights are separate questions. An explicit No to either ownership question rules out ZEROHERO. Blank sizes use the example. An invalid size retains the timeline and withholds estimates until corrected.

### What still needs checking

SolarMax assumes local time and successive tiers. The fixed AEST alternative shifts both windows by half an hour and appears in the row details. Free 4 can reach its 24 kWh fair-use threshold under heating with no solar. The public [1¢ listing](../audit/sapn/README.md#free-4) conflicts with the archived dates. ZEROHERO has conflicting daily and 28-day terms, possible pauses and unconfirmed benefit access. The Anytime example assumes the standard kWh unit. Keep each uncertainty attached to the affected term.

## Owner feedback and next decision

The owner found the first text-heavy cards impenetrable. The next version split decisions across tabs and showed fixed purchase examples that excluded the reason for choosing a battery plan. The owner wants the speed of the earlier SA prototype, an opinionated starting point and a comparison against the existing plan. The new page supersedes both earlier designs. Keep the first view free of a time slider. Place editable seasonal assumptions below the results.

The owner has agreed to [P8a.1 through P8a.3](../ROADMAP.md#p8a1-first-visit). The first visit, strategies and Free 4 interaction have automated and visual checks. The expanded SA selection now has household-specific suggestions. The [P8b review](../audit/p8b.md) maps the [worked journeys](#p8a3d-worked-journeys) to the proposed shared comparison. Check speed and comprehension with people later. In the owner's CheaperLiving screenshots, both the table and cards repeat similar names and figures across IDs. Some rows show supply alone beside complete-looking annual estimates. Treat these as design warnings. The screenshots cannot establish whether the underlying terms match.

### P8a.3 shortlist and variants

**Agreed direction** · Curate the first view around what the household could do. Show at most two suggested plans per retailer. Cover different reasons to switch, including a free refill, evening earnings, cheaper paid charging, weekend use, VPP events and low fixed costs. A household should be able to discover these without working through a long list of filters. Keep the single page and three required answers.

**One suggested version per plan** · Check each version against the home, filters and preferences first. Show one row for each plan in the curated list. Lead with the version that best suits the household's strategy and give a short reason. Flag unresolved access beside the estimate. A retailer's second suggestion should offer a different reason to switch. The current plan stays pinned independently.

When several versions match, use the compact **Compare versions** control in the row. When only one matches, open the plan name to find the same control. Keep a conflict with a previous choice visible even in the collapsed row. Lead with what changes for the household, such as cheaper charging hours, a different export credit or a meter requirement. Distinguish versions matching the filters from the total available to inspect. Never recommend a known exclusion. If a household selects or stars a specific version, keep that exact revision when the strategy changes. Keep every ID searchable. Grouping for display does not transfer rates, conditions or permissions between versions.

- The owner reports that address-level quotes across several retailers only offered time-of-use pricing. The regional feed often lists both pricing models for Type 4 meters. Meter compatibility alone cannot establish what a retailer will offer at an address.
- **Usage rates** · The owner wants **Time of use** selected on first visit, with **Single rate** and **Any** equally easy to find above the results. Use the general import tariff for this filter. A timed feed-in credit alone does not make imports time of use. Keep the exact reference pinned regardless of the filter. The default says nothing about the household's meter or eligibility.
- **Controlled load** · Start on “Unsure” alongside Yes and No. Explain with an example such as separately billed hot water. Never assume the battery can use that circuit. Apply both filters to individual versions before curating suggestions. Show demand charges and market exposure separately.
- **Discounts** · Use the [payment assumptions](#payment-discounts) for supported recurring discounts. Show sign-up credits as notes only. Defer other discount types. Keep known omissions visible alongside indicative base prices. Avoid a winner or savings claim when an unresolved adjustment could change it. Preserve the existing ZEROHERO benefit switches and optional VPP participation. Count the low-import reward only once even when the source also lists it as a discount.
- **Eligibility** · Defer the broader questionnaire. Keep solar and battery checks, separate VPP preferences and any known access conditions. Flag restricted offers where they appear. Revisit rewards membership and seniors cards first. Some retailers put membership in free text under OTHER. Distinguish a requirement to join from a condition for earning a bonus.
- Filter and shortlist by the actual version. Preserve the import window labels and conditions, including the conflicting ZEROHERO reset and Free 4 fair-use threshold. Keep unpriced usage out of annual rankings.

### P8a.3a Free 4 worked case

**Try it** · Enter 5000, No solar, Yes battery and leave capacity blank for the 32 kWh example. Keep Time of use selected and change Controlled load from Unsure to No. Two of the four versions remain. Both are time-of-use offers, including the version with one paid rate outside the free window. Distinguish them by what happens outside the free hours.

For the battery-only [suggested winter day](#suggested-days), the house uses 18.8 kWh during the window. At the example 6 kW connection limit, 5.2 kWh can enter the charger, delivering 4.693 kWh later.

| Version without controlled load | Set and forget | Balanced |
| --- | ---: | ---: |
| OVO704473MRE26@EME · one rate outside free hours | $5.13 | $5.13 |
| OVO704475MRE26@EME · cheaper shoulder and overnight rates | $5.23 | $3.45 |

Switch between Balanced and Set and forget with **Compare versions** open. The two matches appear first. Balanced makes the cheaper top-ups worth $1.68 per winter day compared with buying as needed on the one-rate version. With Set and forget, the lower evening price on the one-rate version makes that day about 10¢ cheaper overall. Check which network tariff OVO offers at the address.

**How the suggestion works** · For this family, **Unsure** includes all four versions for inspection and favours those without controlled load. Within the chosen circuit type, the page prefers a priced annual example and compares costs before rounding. Summer costs coincide for the battery-only case, so winter changes the choice. If neither annual example is available, compare supported winter days for general use only. With neither winter price, show a version for review. Controlled-load examples never enter annual rankings. A missing export credit only blocks days with exports and totals that depend on them.

**Keep a version** · Use **Keep this version** or **Select version** to hold a revision across strategy edits. Starring the main row also holds and shortlists that exact version. **Use automatic suggestion** resumes automatic selection without clearing stars. A filter mismatch is explained and the choice returns when it matches again. An exact current plan stays pinned independently. If it is also the version being shown, compare the others in that row.

The first version costs less when the home buys the remaining energy as needed. On the second, buying about 8.10 kWh across 10–11 am and 3–4 pm replaces 7.307 kWh of later purchases after losses. The guide's original version is the second. These are illustrative supply and usage costs only. Assume the existing 32 kWh battery, 95% efficiency each way, local hours, a 10% uplift, access to the free window and permitted grid charging. The test stops at 24 kWh combined. Access to either network tariff, fees and fair-use terms still need checking. No right to switch between these versions is established.

**Portable evidence for the exercise** · All four records in the 26 December 2026 regional collection use endpoint `ovo-energy`, SA Power Networks, postcode 5000, Type 4, local hours and a start date of 1 October 2026. Supply below is in source AUD per day before the guide's illustrative uplift. All update times are on 30 September 2026 UTC.

| Exact ID | Updated UTC | General usage outside 11 am–3 pm | Controlled load | Supply |
| --- | --- | --- | --- | ---: |
| OVO704473MRE26@EME | 14:07:51.065 | One paid rate | No | 1.8823 |
| OVO704474MRE26@EME | 14:07:45.942 | One paid rate | Yes | 1.882 |
| OVO704475MRE26@EME | 14:07:42.209 | Shoulder, overnight and peak | No | 1.8823 |
| OVO704476MRE26@EME | 14:07:42.394 | Shoulder, overnight and peak | Yes | 1.8817 |

- Daily general usage in source AUD/kWh is zero from 11 am to 3 pm. The one-rate versions charge 0.381 outside. The others charge 0.2959 from midnight to 6 am, 0.1549 from 10–11 am and 3–4 pm, and 0.5111 from 6–10 am and 4 pm to midnight. Keep the [24 kWh fair-use assumption](../audit/sapn/README.md#free-4) explicit. The structured zero tiers omit the volume.
- The archived controlled-load and retailer feed-in entries end on 30 June 2024, before the offers began. Do not price the separate circuit from these entries or assume free access for it. Label any general-use-only comparison.
- **Manual override example** · All four archived records contain a retailer credit of 1¢/kWh excluding GST. Energy Made Easy also displays that rate for each exact postcode 5000 listing, [704473](https://www.energymadeeasy.gov.au/plan?id=OVO704473MRE26&postcode=5000), [704474](https://www.energymadeeasy.gov.au/plan?id=OVO704474MRE26&postcode=5000), [704475](https://www.energymadeeasy.gov.au/plan?id=OVO704475MRE26&postcode=5000) and [704476](https://www.energymadeeasy.gov.au/plan?id=OVO704476MRE26&postcode=5000). The conflict concerns whether the credit applies to these revisions. Re-entering the same number alone leaves the stale end date in place.
- Under the [backend decision](../ROADMAP.md#decisions-to-preserve), a manual correction establishing that the credit applies would make 1¢/kWh authoritative for the specified revisions. The date conflict would remain in the private history. Government feed-in eligibility, controlled load, fair use and permission to resell stored energy remain independent. The current prototype still models the credit conditionally for 704475 alone.
- With Controlled load set to Unsure, show the assumption behind any suggestion. Do not infer circuit access or silently select the lowest supply charge. With Yes, keep relevant versions and visible terms even when the whole-home estimate is unavailable. With No, exercise the reversal above. Retain an explicit selection when it falls outside a filter and explain the mismatch.
- Check the same version drives the timeline, costs, seasonal bars, comparison with the current plan and crossover where supported. Preserve the [4 kW and 5 kW examples](#first-comparison) by selecting the original versions for regression checks. Use Any to include Future X Anytime.

Later, show which parameters each strategy changes, distinguish edited settings and consider locally saved configurations. The owner prefers to polish the experience before asking friends to try it. The 15-second shortlist target remains unmeasured. The planned nationwide beta will reach hobbyist groups across Australia.

Keep this design exercise separate from production billing and v1 reports. The [offline correction experiment](../audit/p8b.md#reproduce-the-experiment) checks how the solar-only suggestion would change without editing the page.

Run `mise exec -- npm run test:plan-comparison` with the project's Chromium shell to check the page offline.
