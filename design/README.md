# Designing the plan comparison

A household should be able to choose a routine, see what might reverse that choice and know which terms still need checking.

- [Open the original Adelaide prototype](household.html) in a browser to review the [layout and interactions](#historical-prototype).
- [Eucalyptus](eucalyptus.md) defines the voice, colour roles and reusable patterns for the Svelte redesign. Try the [Svelte components](eucalyptus.md#component-showcase) or review the [Nunito Sans specimens](typography.md).
- This guide covers [the first visit](#first-visit), [the shortlist](#why-these-plans-appear-by-default) and [the controls](#explaining-the-battery-assumptions).

The current [site](../site/README.md) implements the P12b journeys with the [national worker](../src/national/README.md). The [journey inventory](../test/plan-comparison.md) records changes from the original Adelaide page at `e4d50ff`. Its archived calculations below explain design choices only.

## Owner feedback and design decisions

The owner struggled to scan dense cards. Tabs separated choices that needed comparing, and fixed purchases hid the benefit of changing battery behaviour. The owner’s screenshots also showed nearly identical names across IDs and supply alone beside full annual prices. Similar labels cannot establish equivalent terms.

Keep **Enket** and **plan comparison** as the product language. Use one page. Use the [comparison layout](eucalyptus.md#comparison-layout) for the next Svelte review. Keep the action and its conditions together on the relevant plan. Keep comparable demand across plans, let the routine respond to prices, and expand a row for quantities and conditions. Historical readings reflect the previous controller. Keep uploads separate. The optional [household settings editor](eucalyptus.md#household-settings) uses daily totals in kWh for a few time periods. Show consumption before solar and battery flows and keep it unchanged when switching routines.

### Expanded plan details

Keep the prototype’s inline expansion so a household can inspect a plan without losing its place in the comparison. Use a consistent structure across plans. Someone who opens a second plan should know where to find the same information and what could change their choice. Keep important restrictions visible even with the row closed.

The owner wants more useful information about the plan than either earlier panel provided. The [Storybook design](eucalyptus.md#expanded-plan-details) uses aligned entries under **Plan features** and **For this home**. Keep the rates visible. Offer version information and calculations on demand. Ask the retailer only about specific unresolved terms that matter to the decision. Review this order again in the full comparison. The [current national site](../site/rows.ts) remains unchanged in appearance.

### First visit

1. Ask for **postcode**, **Do you have solar?** and **Do you have a battery?** Preserve leading zeroes. Start both answers blank. Each Yes reveals an optional size. Label the owner’s examples of **10 kW solar and 32 kWh usable battery** wherever defaults apply. Ignore hidden values on No. A preview must identify the example home.
2. Resolve location locally. Ask for the distributor or exact town confirmation only where needed. Distinguish an unsupported area, no reviewed offers and no filter matches. Offer Adelaide only as a labelled example.
3. Show local options, aligned purchase and export periods, indicative seasonal costs, filters and a shortlist. Offer **Add my current plan** without requiring a bill. Reserve savings claims for a comparable reference. Include seasonal bars and break-even where informative.
4. Keep the first view free of a time slider. The prototype grouped **Comparison assumptions** between rows and charts. The [editable Storybook examples](eucalyptus.md#household-settings) show daily totals and separate usage from battery preferences above the picks. Review placement and how to retain edits on resize when the page comes together.

| Equipment | First useful comparison |
| --- | --- |
| Solar and battery | Compare midday refills, spare evening energy, premium export periods, winter resilience and control. |
| Battery only | Compare grid refills, time-of-use savings and reserve. Omit solar production and direct solar sales. Resale of stored grid energy needs separate evidence. |
| Solar only | Compare daytime feed-in, direct self-use and import exposure. Skip storage, battery earnings and battery controls. |
| Neither | Offer a simple usage example and show supply and import rates. Usage timing may matter more here. Keep refinement optional. |

Battery households are the priority. Reusing storage assumptions for the other two homes would understate purchases. See the [four acceptance cases](../test/plan-comparison.md#four-household-acceptance-cases).

### Accessible interaction

Keep units and labels visible on narrow screens. Make each choice reachable by keyboard, return focus after removal and respect reduced motion. Explain changed results concisely for screen readers. Give a text equivalent for each graph, including when a lead changes and when the range is unpriced. A colour or a pointer position alone cannot carry the answer. The [desktop and phone checks](../test/site/layout.spec.ts) exercise keyboard focus, accessibility and width. Household observation remains open. The owner wants a polished private preview before inviting households. The [15-second shortlist goal](../ROADMAP.md#p12c-private-preview-and-usability) remains unmeasured.

### Current plan lookup

Use local data. Let the household skip, cancel or clear its reference.

1. Choose a retailer from a dropdown. Search that retailer’s plans by name. On selection, fill the known rates, windows, tiers and conditions automatically. Use the selected offer directly so a timed plan keeps its shape.
2. If the plan is missing, offer **Find by plan ID**. Match the retailer and exact ID, preserving source suffixes and revision identity. If several versions could match, show distinguishing details such as network, start date and rate summary. Never silently substitute a similarly named plan.
3. If the ID is unknown, unavailable or unmatched, offer **Enter or edit rates**. Reuse reliable fields and leave missing values unknown. Label household overrides. Keep the option to skip or clear the reference at every step.

Pin the chosen plan when filtering. Clearly mark an old or closed plan used for comparison and keep it out of offers to join. Do not let catalogue refreshes or switching presets silently change the reference. If a reference amount is unsupported, preserve comparisons that still work and explain the missing saving. Building a comprehensive archive of discontinued plans can wait.

Both editors accept a daily supply charge, default rates and local Buy and Sell periods with optional caps. The [Svelte editor](eucalyptus.md#household-rates) takes cents per kWh and the [national site](../site/bill.ts) takes dollars per kWh. Both use dollars per day. Keep extra fees, rewards and stored battery sales out of manual entry. A failed search supplies no rates. Keep unknown exports blank and enter zero only for a confirmed zero. The [national query](../src/national/request.ts) accepts exact keys. The [file contract](../site/README.md#what-stays-local) restores exact choices and recalculates.

### Battery presets

**Balanced** is the starting point for battery households. Describe the action and trade-off first. Let the household change the strategy and then adjust the suggested values. The percentages are editable examples. The [Eucalyptus presets](eucalyptus.md#battery-preferences) populate grid charging and the sale share together. Editing either selects Custom. Choosing Custom again after trying a preset restores the draft. Keep the remote control answer when switching routines.

| Preset | What the household does | Why choose it |
| --- | --- | --- |
| Set and forget | Set a recurring free charging timer where available. Use the battery for the home and never force a discharge to the grid. Surplus solar can still flow out. | Lower effort and more energy kept for later. |
| Balanced | Schedule useful refills and sell a moderate surplus after allowing for evening and overnight needs. | Manage the bill without relying on every earning opportunity. |
| Maximise earnings | Use more active scheduling or automation and sell more spare energy within the household’s limits. | Seek income while exposing the household to more refill risk and effort. |

Hold the equipment, weather and useful household demand fixed across offers. Presets change charging and sales while keeping [minimum battery charge and overnight use](eucalyptus.md#minimum-battery-charge) fixed. Ask once about remote control, including VPPs. Keep evidence for membership, control, charging, sales and rewards separate on each plan. Changing a preset grants no rights or consent. Update the table, seasonal chart, current-plan difference and break-even together. Explain why a choice changed. If no crossover is reachable, say which plan leads over the tested range.

### Explaining the battery assumptions

The owner found the five checkboxes under the sliders hard to interpret. [Battery preferences](eucalyptus.md#battery-preferences) combine the first two into one grid charging choice. Let the household rule out paid timers independently of selling solar. Keep retailer permissions and benefits with the plan. Explain why a control is inactive and show the effect on the affected plan.

The earlier controls below describe the **prototype**. Its second switch let a household decline free charging while keeping paid refills. The new selector instead offers free charging without paid refills. Keep the two ZEROHERO benefits with the plan, including the frequency setting.

| Household question | Effect in the example |
| --- | --- |
| Can the battery charge from the grid? | Switching this off removes both paid and free grid top-ups. Solar can still charge the battery. |
| Can I use free power to charge the battery? | Switching this off leaves free household use intact. Cheaper paid top-ups remain possible under Balanced and Maximise earnings. |
| Can I sell spare solar from the battery in the evening? | Switching this off leaves direct solar exports intact. Set and forget already skips scheduled sales. No strategy resells grid energy. |
| Does ZEROHERO pay me the higher evening rate? | Test 10¢ total per kWh for the first 15 kWh at 6–9 pm, then 2¢. Switching this off leaves the 2¢ base rate. |
| How often could I earn ZEROHERO’s $1 for avoiding evening imports? | The guide tests days with no 6–9 pm imports. At 85%, the example averages 85¢ per qualifying day. Switching this off leaves the export rate unchanged. |

### Strategy assumptions

Compare equivalent starting and finishing charge. Protect the owner’s minimum charge, evening and overnight needs first. Balanced offers half of the spare stored solar. Maximise earnings can offer all worthwhile surplus. Unused energy may still export directly. Reducing the share offered for sale does not guarantee a particular charge at bedtime. Distinguish edits from preset values and disclose unsupported settings.

Keep inverter and export limits independently editable. [Both default to 10 kW](../src/national/README.md#can-i-refill-or-export). Leave the whole-home import limit blank unless known. Zero prevents imports. The [Eucalyptus design](eucalyptus.md#minimum-battery-charge) keeps the chosen minimum percentage on resize and defaults to 10%. The [national form](../site/form.ts) still accepts explicit kWh. The [historical prototype](#historical-prototype) assumed a 6 kW import limit and protected up to 2 kWh by default.

[SA Power Networks](https://www.sapowernetworks.com.au/industry/flexible-exports/) can vary export limits. A sale has to cover displaced direct credits, losses, later purchases and forgone rewards. Even SolarMax’s illustrative 16.5¢ overnight purchase costs about 18.28¢ delivered against at most 15¢ earned. No example resells grid energy. Explain the household’s action without asking them to certify the contract.

### Comparing uncertain offers

| Evidence | What the household sees |
| --- | --- |
| A published feature with an unresolved condition | Show the feature with the short caveat beside it. Put evidence and detail in the row. |
| A useful estimate depends on an assumption | Label it indicative, state the assumption and explain how to test its impact. For example, switch off conditional rewards. |
| A required price or permission has no defensible basis | Keep the offer and unaffected facts. Withhold the dependent amount, saving or winner claim. State what would resolve it. |
| A confirmed exclusion or owner veto | Explain the conflict. If it affects only a bonus, retain the plan without that bonus. |

For example, keep OVO’s listed 1¢ visible with the conflicting dates. A labelled test of the credit does not establish battery resale rights. A missing export rate is different from ZEROHERO’s published daytime 0¢. Do not present supply alone as a complete cost or a missing allowance as unlimited.

### Why these plans appear by default

The original shortlist aimed to cover distinct actions and capped the number per retailer. The [national selection](../src/national/compare.ts) keeps individual revisions and incomplete examples inspectable. A limited-choice area may have only a daily example. No version inherits a sibling’s rates.

The table records the current national defaults. The [planned Eucalyptus comparison](eucalyptus.md#comparison-layout) replaces the retailer-first menu with sortable headings and starts with the cheapest annual cost. It omits general list search and retains [current-plan lookup](#current-plan-lookup).

| Control | Default and rationale |
| --- | --- |
| Usage rates | **Any** preserves daily examples and uncertain imports on first visit. Time of use and Single rate require supported general purchase terms. Timed exports alone cannot qualify. |
| Controlled load | **Unsure** keeps both circuit types inspectable. A conflict blocks comparison. Yes holds whole-home prices. Never assign a separate hot water circuit to battery charging. |
| Other filters | Shortlist, free hours, evening boost and No required VPP start off. Intersect them on exact versions. Lookup still searches all local revisions. Explain restrictions beside each result. |
| Order | Default to retailer A–Z then name. Automatic action grouping made presets hard to compare. Offer name and unrounded annual or seasonal sorts, missing prices last and retailer order for ties. Keep the pin first, outside-filter choices last and bars aligned. Sorting leaves versions, picks and chart pair unchanged. |

Defer a broader eligibility questionnaire. Revisit rewards membership and seniors cards first. Check free text under OTHER. Distinguish required membership from a bonus condition.

### P8a.3 shortlist and variants

The original **Compare versions** grouping is specific to the prototype. Inspect exact revisions separately. Current lookup covers all active local versions, including filtered rows.

A pin is the independent reference. A star adds one version to the shortlist. Keep version retains it separately outside filters. Releasing that choice preserves the star. Only comparable priced rows enter yearly picks. **Use automatic pair** releases a selected comparison.

### Payment discounts

Choose **Discounts** above the table or open **Comparison assumptions**. Direct debit and Pay on time start on for every home. These are editable examples. They do not authorise payment or establish eligibility. Changing strategy or sizes preserves them. Reset example values restores both.

- Both FOUR4FREE revisions list 2% for paying on time. The extra 1% explicitly requires paying on time by direct debit. Assume the two percentages add on the same usage and supply charges, including paid refills. Assume 2% with on-time payment alone and 0% whenever on-time payment is off. Check that both discounts can apply together.
- Supply and timeline prices stay as listed in the example. The breakdown deducts the discount before export credits, with no intermediate rounding. On the 10 kW Maximise earnings summer day, $1.98 supply × 0.97 − $1.65 evening credit gives $0.2706. Against ZEROHERO the annual difference falls from $206 more to $180 more. ZEROHERO’s separate $1 reward is counted only once.

One-off credits are excluded. The historical browser check tested a temporary note on one version. The current catalogue carries no such field. See the [historical 4.4 kW reversal](../src/home/README.md#four4free).

## Historical prototype

Open [household.html](household.html) directly from the checkout. On macOS run `open design/household.html` from the project root. No install or server is needed. Choose **Try the Adelaide example** for 10 kW solar and 32 kWh usable storage, or enter **5000** and both ownership answers.

Keep this working reference intact. When reviewing the Svelte design, compare the same tasks on desktop and phone.

1. Switch between the three strategies. Watch the annual, summer and winter choices update above the comparison.
2. Scan the aligned buy and sell bands across plans. Expand a row, compare versions, star an alternative and add a current plan.
3. Open **Comparison assumptions** and change a limit. Follow the effect through the rows, seasonal bars and break-even chart.

The page, scripts and [rooftop illustration](rooftop.svg) reproduce `e4d50ff`. Its December 2026 offers, prices and suggestions are historical examples. The [national worker](../src/national/README.md) remains the authority for calculations and eligibility in the site.

### First comparison

The [worked Adelaide comparison](../test/plan-comparison.md#first-comparison) records the annual and summer reversals at `e4d50ff`. The older fixed-flow comparison at `5d40d1a` assumed unchanged daytime exports and crossed at 4.86 kWh.

### P8a.3d worked journeys

The [four household cases](../test/plan-comparison.md#four-household-acceptance-cases) cover the blank first visit, close seasonal choice and unpriced current plan. The [historical review](../audit/p8b.md) records the Free 4 correction experiment.

### Suggested days

These assumptions describe the [original guide](guide.js) at `e4d50ff`. For the current model see [national energy flows](../src/national/README.md#can-i-refill-or-export).

- **Demand** · Every plan serves 4 kWh from midnight to 4 am, 4 kWh from 11 am to 3 pm and 8 kWh from 4 to 8 pm. Winter adds 3.7 kW of heating from 11 am to 3 pm. The heating and evening load are editable. The import limit is 6 kW.
- **Solar** · Use a repeated day for each month, weighted by calendar days. Summer covers October through March (182 days) and winter April through September (183 days). Spread 60% of summer generation and 80% of winter generation evenly over 11 am to 3 pm. Split the rest equally over 8–11 am and 3–4 pm in summer, or 9–11 am in winter. This rough timing shapes the free charging opportunity. The city data only provides daily totals.
- **Storage** · Solar serves the house first. Cover later evening demand and then overnight demand from surplus solar, eligible free imports, then cheaper paid top-ups if enabled. The illustrative controller leaves midday shortfalls to the grid. It assumes repeating conditions and the same stored energy at the start and end, with no net draw from yesterday. It can plan ahead for each monthly example. It does not forecast changing weather. Protect up to 2 kWh by default and allow 95% efficiency each way.
- **Charging** · Use free hours after the house, subject to connection and inverter headroom. Stop at 24 kWh combined for Free 4. Set and forget uses no paid battery charging. Otherwise allow a 4–6 am top-up where worthwhile. On the two Free 4 versions with cheaper shoulder prices, test a 10–11 am and 3–4 pm refill. On Dodo test 10 am–noon and 3–4 pm. On AGL Battery Rewards test 10 am–3 pm. Each refill uses available headroom after home use. No paid or free grid energy is resold.
- **Exports** · Only shift spare solar for a higher evening price that covers foregone direct credits. Use otherwise constrained surplus first. Never force battery sales under Set and forget. Direct solar exports still apply. Both the export and inverter examples default to 10 kW. Change them independently.
- **Pricing** · Use local hours, an illustrative 10% GST uplift on archived purchases and supply (only the separate AGL Battery Rewards quote already includes GST), and no uplift on export prices. If selected, the inclusive ZEROHERO 10¢ credit applies to the first 15 kWh at 6–9 pm, then 2¢. Separately assume the $1 reward on 85% of days with no modelled imports during that interval. Rates, eligibility, benefit interactions and equipment permissions are conditional. Annual examples exclude fees beyond supply, switching costs, wear and special events.

### Monthly solar guide

The [eight capital city estimates](solar-kwh-per-kw-day.csv) give average daily generation in kWh per kW of panels for each month. Multiply by panel capacity once. For Adelaide with 10 kW, that gives roughly 63 kWh/day in January and 20 in June. Use the same generation for every plan and strategy. These are illustrative city estimates. They cannot tell us how much solar arrives during a particular free hour or what a roof will produce on a cloudy day.

Use [Energy.gov.au's typical daily output by city](https://www.energy.gov.au/solar/get-know-solar-technology/solar-panels) as the annual baseline. Scale it by each month's average daily horizontal solar exposure divided by the full period's daily average. This assumes generation varies in proportion to available sunlight. Roof direction, shading, inverter clipping and local weather can change the result. The old page embedded only Adelaide. Current files carry local monthly values or an explicit gap.

Solar exposure comes from the [NASA POWER Project](https://power.larc.nasa.gov/docs/acknowledgements/) at NASA Langley Research Center. The [hourly point API](https://power.larc.nasa.gov/docs/services/api/temporal/hourly/) supplied all-sky horizontal radiation (`ALLSKY_SFC_SW_DWN`, Wh/m², UTC). Group hour midpoints by local standard month, 2016–2025 inclusive. Average over all calendar days, including leap days, and round the final factors to two decimals. The eight points (latitude, longitude) are Adelaide (-34.93, 138.60), Brisbane (-27.47, 153.03), Canberra (-35.28, 149.13), Darwin (-12.46, 130.84), Hobart (-42.88, 147.33), Melbourne (-37.81, 144.96), Perth (-31.95, 115.86), Sydney (-33.87, 151.21).

### Hourly solar guide

The [offline profiles](../src/national/sunlight.ts) use the hourly sunlight from those same eight points. Each of the twelve local months has 24 shares. Multiply the daily panel estimate by each share divided by 10,000, then apply the inverter limit. The profile approximates typical timing for a city. It does not forecast individual weather, panel orientation or shade.

The [generator](../audit/national/sunlight.mjs) reads NASA POWER UTC hours covering 31 December 2015 through 31 December 2025. Run `mise exec -- node audit/national/sunlight.mjs DIRECTORY` with the original Adelaide response as `hourly.json` and the others named by city, e.g. `Sydney.json`. Check coordinates, units and continuous coverage. Place each half of the observed hour in its local clock hour to handle the half-hour offsets. Use local daylight saving as observed from 2016 through 2025, including all 3,653 days. Transition months average the two clock settings. Round cumulative shares so each day sums to one. No raw files or external calls are needed to run the app.

For 10 kW in Adelaide, January averages 63.1 kWh before clipping. About 2.56 kWh arrives from 18–19. With a 2 kW load, 2 kWh goes to the home and 0.56 kWh remains for storage or direct export. With room in a battery, it can offset later demand or fund an eligible later sale. June has about 0.54 kWh from 16–17. Other cities can have quite different shoulders. A [site](../src/national/regions.ts) names its representative city explicitly. Sharing a time zone alone tells us little about local generation.

### Expanded Adelaide selection

**Coverage** · The local comparison contains 19 archived revisions and one AGL quote across eight retailers. The 26 December 2026 SA Power Networks study found 624 in-date records at 5000. These eleven plans are worked cases from that larger set and the supplementary quote. None has confirmed household eligibility or an approved bill.

#### P8a.3c household action review

The review at `ca793ea` compared both import filters across strategies. The [original curation](curation.js) kept Happy Hour only with an evening sale and 4Free with a sale or useful free imports. For a battery alone, retain AGL and Origin when their paid refills help. With solar, their peak periods also distinguish them. When both flat plans match without exports, show Future X first. With exports, contrast 3¢ and 0¢. Keep AGL Standing accessible. No weekend routine, VPP event or genuinely low fixed charge fills the remaining gaps. See [counts by strategy](../test/plan-comparison.md#suggestions-by-strategy).

#### Evidence and assumptions

The [pilot calculations](../src/home/README.md#worked-recurring-comparisons) explain the clocks, tier assumptions, limits and prices. Preserve the [intentional differences](../test/plan-comparison.md#differences-to-retain). The page prices SolarMax locally and leaves Dodo’s missing controlled allowance unresolved. Flow’s 35.581818¢ estimate assumes 5 kW solar and 12.5 kWh storage. Actual imports depend on monthly adjustments against five-minute wholesale prices. Never prefill it as a fixed rate.

The nine additions below use AUD/day before uplift. In each pair the second adds controlled load except Happy Hour, where imports become single rate.

| Plan | Archive ID including source suffix | Supply AUD/day |
| --- | --- | ---: |
| Solar Sharer | DOD1110329SRE1@EME, DOD1212809SRE1@EME | 1.636829 |
| FOUR4FREE | GLO1221670MRE1@EME, GLO1221671MRE1@EME | 1.80 |
| ZEROHERO with controlled load | GLO1127667MRE2@EME | 1.85 |
| Happy Hour | FP11199048MRE2@EME, FP11199047MRE2@EME | 2.275208 |
| 4Free | FP11199378MRE1@EME | 2.27520775 |
| Standing Offer | AGL15385SRE34@EME | 1.636828 |

### AGL and Origin evening exports

The [AGL Battery Rewards](https://www.agl.com.au/residential/energy/compare-plans/battery-rewards-plan) example comes from the owner’s GST-inclusive postcode 5000 SA Power Networks quote. The SA retailer page confirmed 26¢ total at 17–21 and 1¢ otherwise. Request the Basic Plan Information Document to confirm address rates. No street address, gas product, benchmark, controlled circuit or regulator ID enters the quote. Keep household scheduling separate from VPP enrolment. See the [midnight peak calculation](../src/home/README.md#agl-battery-rewards).

The three [Origin Battery Earner](https://www.originenergy.com.au/solar/battery-plans/origin-battery-earner/) records collected on 26 December began 27 October 2026. Before uplift, supply is $1.673/day, peak 53.6¢ and other imports 30¢. The [SA export window](https://www.originenergy.com.au/solar/battery-plans/) pays 27¢ at 17–21 and the records give 2¢ otherwise. See [exact circuits and peak overlap](../src/home/README.md#origin-battery-earner).

### P8a.3a Free 4 worked case

The [winter reversal](../test/plan-comparison.md#why-the-winter-choice-changes) explains why the first suggestion follows the preset. With Unsure prefer general supply. Within a circuit compare annual costs before rounding, then supported winter general use. If neither is available, show the version for review. Controlled circuits cannot win a whole-home year. Keep the same exact choice across costs, timeline, bars, savings and chart.

**Portable evidence for the exercise** · All four records in the 26 December 2026 regional collection use endpoint `ovo-energy`, SA Power Networks, postcode 5000, Type 4, local hours and a start date of 1 October 2026. Supply below is in source AUD per day before the guide's illustrative uplift. All update times are on 30 September 2026 UTC.

| Exact ID | Updated UTC | General usage outside 11 am–3 pm | Controlled load | Supply |
| --- | --- | --- | --- | ---: |
| OVO704473MRE26@EME | 14:07:51.065 | One paid rate | No | 1.8823 |
| OVO704474MRE26@EME | 14:07:45.942 | One paid rate | Yes | 1.882 |
| OVO704475MRE26@EME | 14:07:42.209 | Shoulder, overnight and peak | No | 1.8823 |
| OVO704476MRE26@EME | 14:07:42.394 | Shoulder, overnight and peak | Yes | 1.8817 |

- Daily general usage in source AUD/kWh is zero from 11 am to 3 pm. The one-rate versions charge 0.381 outside. The others charge 0.2959 from midnight to 6 am, 0.1549 from 10–11 am and 3–4 pm, and 0.5111 from 6–10 am and 4 pm to midnight. Keep the [24 kWh fair-use assumption](../audit/sapn/README.md#free-4) explicit. The structured zero tiers omit the volume.
- The archived controlled-load and retailer feed-in entries end on 30 June 2024, before the offers began. Do not price the separate circuit from these entries or assume free access for it. Label any general-use-only comparison.
- **Manual override example** · All four archived records contain a retailer credit of 1¢/kWh excluding GST. At review, Energy Made Easy also displayed that rate for each exact postcode 5000 listing, [704473](https://www.energymadeeasy.gov.au/plan?id=OVO704473MRE26&postcode=5000), [704474](https://www.energymadeeasy.gov.au/plan?id=OVO704474MRE26&postcode=5000), [704475](https://www.energymadeeasy.gov.au/plan?id=OVO704475MRE26&postcode=5000) and [704476](https://www.energymadeeasy.gov.au/plan?id=OVO704476MRE26&postcode=5000). The conflict concerns whether the credit applies to these revisions. Re-entering the same number alone leaves the stale end date in place.
- Under the [backend decision](../DECISIONS.md#evidence-and-corrections), a manual correction establishing that the credit applies would make 1¢/kWh authoritative for the specified revisions. The date conflict would remain in the private history. Government feed-in eligibility, controlled load, fair use and permission to resell stored energy remain independent. The current prototype still models the credit conditionally for 704475 alone.
