# P8a · Should I switch plans?

[Open the current scanner](household.html) · [Next task](../PROGRESS.md#next-steps) · [Roadmap](../ROADMAP.md#p8a-define-the-household-comparison)

The scanner is a working, local design example. It opens with Adelaide 5000, four archived plans, numeric sizes and ZEROHERO selected. The proposed first visit, retailer search, strategy presets and broader coverage below are **agreed work still to build**. The [worked comparison](#first-comparison) records what the existing prototype does.

## Agreed product direction

A battery owner should be able to answer **“Which plans are worth looking at here?”** before doing any homework. Then help them see whether to stay with their current plan, how the answer changes in winter and how much energy they would have to sell to justify switching.

The household can change how it uses the battery when it changes plans. Keep household needs comparable and let charging and selling behaviour respond to each tariff. Historical grid readings reflect the old tariff and controller. Never make an upload or an hourly usage editor the way into the comparison.

### First visit

1. Ask for **postcode**, **Do you have solar?** and **Do you have a battery?** Keep the ownership answers independent and require an explicit answer to each. Preserve leading zeroes in postcodes. An unanswered question is different from “No”.
2. Show the comparison on the same page. Lead with local options, aligned buy and sell times, summer and winter indicative costs, filters and a shortlist. Show the seasonal bars and an export crossover when they help. Without a current plan, show comparative costs and the circumstances favouring each option. Avoid “Save $…” until a comparable reference exists.
3. Make **Add my current plan** easy to find. Keep precise sizes, VPP preferences, reserve, inverter limits, detailed seasonal assumptions and any later telemetry optional. Offer them where they could change the result. Keep the scan free of a time slider and the adjustable assumptions below the results.
4. Label the defaults as examples. Use 10 kW solar and 32 kWh usable storage where present. The owner supplied these sizes for examples. The 5 kW inverter, reserve, household demand and other assumptions in [Suggested days](#suggested-days) remain illustrative. A preview before entry can show the example home if clearly identified.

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

**Balanced** is the starting point for battery households. Describe the action and trade-off first. Let the household change the strategy and then adjust the suggested values. The table captures direction. Actual reserve percentages, charging targets, export quantities and automation rules need testing in P8a.2.

| Preset | What the household does | Why choose it |
| --- | --- | --- |
| Set and forget | Use simple charging timers, prioritise home use, retain more reserve and make few deliberate sales. | Lower effort and more energy kept for later. |
| Balanced | Schedule useful refills and sell a moderate surplus after allowing for evening and overnight needs. | Manage the bill without relying on every earning opportunity. |
| Maximise earnings | Use more active scheduling or automation and sell more spare energy within the household’s limits. | Seek income while exposing the household to more refill risk and effort. |

Hold the equipment, weather and useful household demand fixed across offers. A preset may propose a larger buffer above a user's reserve floor but must respect the floor. Keep VPP membership, retailer control, grid charging, stored-energy sales and reward access separate. Changing a preset grants no rights or consent. Update the table, seasonal chart, current-plan difference and break-even together. Explain why a choice changed. If no crossover is reachable, say which plan leads over the tested range.

### Comparing uncertain offers

| Evidence | What the household sees |
| --- | --- |
| A published feature with an unresolved condition | Show the feature with the short caveat beside it. Put evidence and detail in the row. |
| A useful estimate depends on an assumption | Label it indicative, state the assumption and explain how to test its impact. For example, switch off conditional rewards. |
| A required price or permission has no defensible basis | Keep the offer and unaffected facts. Withhold the dependent amount, saving or winner claim. State what would resolve it. |
| A confirmed exclusion or owner veto | Explain the conflict. If it affects only a bonus, retain the plan without that bonus. |

For example, keep OVO’s listed 1¢ visible with the conflicting dates. A labelled test of the credit does not establish battery resale rights. A missing export rate is different from ZEROHERO’s published daytime 0¢. Do not present supply alone as a complete cost or a missing allowance as unlimited.

## Existing prototype

The following sections describe the scanner as it stands before P8a.1. Keep these examples available for replay as the first visit changes.

### First comparison

The earlier scanner marked ZEROHERO as current. The existing demo uses that as the editable starting point with 10 kW solar and a 32 kWh usable battery. These are illustrative outcomes using the [four archived offers](../audit/sapn/README.md) and the assumptions below. They are a regression example. The agreed Balanced preset has yet to be calibrated.

| Plan | Summer day | Winter day | Annualised difference from ZEROHERO |
| --- | ---: | ---: | ---: |
| GloBird ZEROHERO | $0.27 | $4.84 | Current |
| CovaU SolarMax | $0.09 credit | $3.83 | Save $249 |
| OVO Free 4 | $2.17 | $2.49 | Save $80 |
| Future X Anytime | $1.47 | $12.40 | Pay $1,597 more |

**If you keep one plan**, SolarMax costs least in this example. **If you could switch for winter**, Free 4's extra hour covers heating and another 2.3 kWh into the charger. Combining the seasonal picks would save a further $244 before fees. The comparison assumes 183 summer days and 182 winter days at unchanged rates. There is no guarantee either offer remains available or that a switch is worthwhile.

**Try 4 kWh on the export chart.** ZEROHERO now has the lower summer cost. At the starting 12 kWh, SolarMax is 36¢/day ahead. Change either plan or the season to compare a different pair. Tap the chart or use the arrow keys. The marker and the matching seasonal control move together.

### Suggested days

| Assumption | Summer | Winter |
| --- | ---: | ---: |
| Evening sales from spare stored energy, 6–9 pm | 12 kWh | 0 kWh |
| Daytime solar exports | 6 kWh | 0 kWh |
| Heating supplied by the grid, 11 am–3 pm | 0 | 3.7 kW for four hours |
| Grid energy needed for the battery | 0 | 10 kWh |
| Other peak imports at 5 pm | 0.5 kWh | 0.5 kWh |
| Days receiving the possible $1 ZEROHERO reward | 85% | 85% |

These are proposed settings for testing a decision. The original scanner inspired the seasonal approach and the reward frequency. Neither the daily amounts nor the household's actual permissions are known. The example assumes a Type 4 smart meter, no controlled load, 5 kW shared inverter, 6 kW import limit, 5 kW export limit, up to 2 kWh reserve and 95% efficiency each way. There is no forecast, probability model or linked daily dispatch.

- **Changing sizes** suggests new amounts. Summer evening and daytime sales start at 1.2 and 0.6 times solar kW respectively. Winter refill starts at 20 minus solar kW. Round down to half kWh and constrain by the illustrated limits. The evening maximum is the smaller of three hours at 4.5 kW and deliverable storage after reserve and 1.5 kWh house use. This gives 13.5 kWh for the default system. Only sell an amount you could spare. The model assumes these sales need no extra refill.
- **Buying** uses a common heating load across all four hours. The home has priority, leaving 2.3 kW for charging. Three free hours could take 6.9 kWh in, four could take 9.2 kWh. Show that input first in the expanded row, then the energy available later. Extra refill uses the assumed overnight rate on SolarMax, the two shoulder hours then overnight on OVO, the ordinary paid rate on ZEROHERO and the flat rate on Anytime. Disabling free grid charging leaves direct household use intact.
- **Selling** assumes battery exports qualify and treats the advertised rates as available for this scenario. Turn the assumption off to retain direct daytime solar sales only. The optional ZEROHERO rewards switch controls both the inclusive 10¢ evening rate and the low-import reward. The ordinary evening rate is 2¢. Never add 10¢ to 2¢ or count the $1/day opportunity twice.
- **Cost** adds supply and purchases and subtracts sales and rewards. For this illustration use a 10% GST uplift on the archived purchase and supply figures and no uplift on export rates. Round only for display. Omit switching fees, other fees, wear, special events and future price changes. These numbers confer no authority to bill or dispatch.
- **Crossover** holds all other flows fixed. With x kWh of summer evening exports, the default costs in cents are 147.1 − 10x for ZEROHERO and 171.388 − 15x for SolarMax. They meet at 4.8576 kWh. The entire example range is below the first 15 and 30 kWh limits. If assumptions or hardware allow larger volumes, the comparison will need separate calculations above each threshold. Never extrapolate a first tier indefinitely.

### Current plan and filters

Today the scanner offers a fixed dropdown of four plans, a no-reference option and manual rates. The custom option supports a flat price or representative prices for daytime and evening imports and exports. It assumes no special windows, caps, fees or rewards. Enter zero explicitly where applicable. Blank evening fields use the displayed daytime fallback. Use **No current plan** for annual cost without a saving claim. All changes are local to the tab. [The new lookup](#current-plan-lookup) will move manual entry to the end of the process.

The current plan stays pinned as a reference even when a filter removes alternatives. Filters intersect. A star marks a shortlist candidate. **No VPP** excludes compulsory membership. The [customer report](../src/interpret/vpp.ts) supports optional membership on this one ZEROHERO revision. When comparing it as an alternative under No VPP, place it in review until access is confirmed. When it is current, leave the reference intact. Membership, control, reward access and export rights are separate questions. Zero solar or battery capacity rules out ZEROHERO. Missing sizes retain the published timeline and withhold estimates.

### What still needs checking

SolarMax assumes local time and successive tiers. The fixed AEST alternative shifts both windows by half an hour and appears in the row details. Free 4 reaches the 24 kWh fair-use threshold in the default winter example. The public [1¢ listing](../audit/sapn/README.md#free-4) conflicts with the archived dates. ZEROHERO has conflicting daily and 28-day terms, possible pauses and unconfirmed benefit access. The Anytime example assumes the standard kWh unit. Keep each uncertainty attached to the affected term.

## Owner feedback and next decision

The owner found the first text-heavy cards impenetrable. The next version split decisions across tabs and showed fixed purchase examples that excluded the reason for choosing a battery plan. The owner wants the speed of the earlier SA Battery Plan Scanner, an opinionated starting point and a comparison against the existing plan. The new page supersedes both earlier designs. Keep the first view free of a time slider. Place editable seasonal assumptions below the results.

The owner has agreed to [P8a.1 through P8a.3](../ROADMAP.md#p8a1-first-visit). First test the page with only the three mandatory answers. Then test whether the three strategies explain a different choice for the same home. Finally widen the local SA comparison, preserving useful uncertain offers. Ask someone unfamiliar with Enket to identify a shortlist, a seasonal difference and a reason to change their choice. Aim for roughly 15 seconds to spot promising offers. This target still needs testing.

Keep this design exercise separate from production billing and v1 reports. The backend assessment follows the product work.

Run `mise exec -- node test/scanner.mjs` with the project's Chromium shell to check the page offline.
