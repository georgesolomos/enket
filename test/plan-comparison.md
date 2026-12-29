# Household journeys and regression checks

Use the [national site](../site/README.md) and [independent checks](../TESTING.md#how-the-plan-comparison-check-works). The [original design reference](../design/household.html) from `e4d50ff` and the corrected pilot used different examples. Historical prices below explain those differences. The [reviewed national sample](../audit/national/editions.md#regional-measures) supports no yearly amounts.

## Four household acceptance cases

[Desktop and phone](site/journeys.spec.ts) each start in a new context at 1434 × 844 and 390 × 844 with reduced motion. Enter only 5000 and both ownership answers. Sizes default to 10 kW solar and 32 kWh usable where owned. Start on Any, Unsure and Balanced where applicable. Without a pin there is no saving.

| Household | Synthetic national decision |
| --- | --- |
| Both | EXPORT leads the year. REWARD costs $101.15 less in winter. Star both and pin MANAGED. Control needs confirmation and savings are unavailable. Maximise raises the REWARD summer sale from 10.81 to 21.63 kWh. Set and forget removes it. |
| Battery only | FREE leaves 5.2 kWh for charging after 18.8 kWh of house use at 11–15. Decline charging and keep the household allocation. |
| Solar only | EXPORT saves $586.09 against BASE. At zero export it costs $40.15 more. Direct sales remain inspectable without storage controls. |
| Neither | FREE covers 4 kWh in summer and 18.8 in winter. Inspect the $1 supply and 40¢ peak rate before GST. Only purchases appear. |

[Worker parity](australia.mjs) exercises the full replies separately from these interactions.

### P9 household API mapping

The [mixed household tests](integration/home/first-visit.test.ts) call [compareHome](../src/home/compare.ts) with all 92 archived revisions, the test-only Free 4 correction and the separate AGL quote. At the fixture instant each visit starts with 5000 and ownership alone. Check `assumptions`, the independent `free4` suggestion, `quote` access and null `reference`. Then choose an [exact key](../src/home/README.md#exact-current-plan-and-savings). The [worker](browser.mjs) repeats all four paths. Prototype counts above describe curated rows. The engine exposes every in-date version.

Counts are **suggestions / annual comparisons** in the prototype, then the corrected pilot. Dodo’s credit ends during the year, reducing annual counts for both solar homes.

| Home · page → pilot | What the shared API verifies | Explanation available to the household |
| --- | --- | --- |
| Both · 9 / 7 → 9 / 6 | Pin GLO1127666MRE2@EME and shortlist the quote and SolarMax. On Maximise earnings, Battery Rewards saves $296.27/year and COV1117616MRE3@EME saves $294.38. That $1.89 margin is close. Balanced reverses the lead. [Seasonal comparisons](integration/home/agl-rewards.test.ts) favour the quote in summer and SolarMax in winter on Maximise earnings. With FP11199048MRE2@EME current, $5.40 of possible credit leaves savings held. | The pin stays first. [Summer](integration/home/crossover.test.ts) switches at 10.29 kWh offered. Set and forget and declined sales have separate holds. Controlled load Yes gives no whole-home picks or chart. |
| Battery only · 6 / 4 in both | Pin OVO704473MRE26@EME. Switching to OVO704475MRE26@EME saves $307.96/year on Balanced, then costs $18.08 more on Set and forget. The suggested winter day changes from $3.45 to $5.13. Unconfirmed AGL access holds savings on the quote. [No grid resale](integration/home/agl-rewards.test.ts). | Set and forget drops AGL and Origin paid refills from suggestions. Four remain from six matches. Buy only. No spare solar source for resale. |
| Solar only · 5 / 5 → 5 / 4 | No battery strategy. SolarMax exports 52.34 and 9.70 kWh directly. Against 704475, 704473 saves $281.2106/year with the test correction. [Withdrawing it](integration/home/reference.test.ts) holds the reference. | Buy and sell tracks. Direct solar appears in the summer explanation. No stored sale comparison. |
| Neither · 4 / 4 in both | No strategy or solar sales. Free 4 covers 4 and 18.8 kWh of house use. The same 12 kWh outside free hours favours 704473 by $281.2106/year without needing a credit. | Buy only. Winter highlights the house share of free hours. No stored sale comparison. |

[Identity tests](integration/home/reference.test.ts) protect exact suffixes, retailer mismatches, replacement bytes, expiry, unsupported postcodes, ties and pre-rounding subtraction. Controlled load Yes withholds savings even when the general-use pin has an annual estimate. Dated examples, managed subscriptions, circuit holds and excluded versions stay inspectable.

[Import and circuit tests](integration/home/filters.test.ts) exercise [per-version matches](../src/home/README.md#import-and-circuit-filters), reasons for omissions, both Happy Hour import types, the unquoted AGL circuit, independent pins and empty results. With Time of use and Unsure, the four homes above start with **17, 13, 12 and 9 matching versions** respectively, including the quote where relevant. The [first-visit tests](integration/home/first-visit.test.ts) keep all 71 dated examples and both unsupported subscriptions outside that pool.

[Kept choices and stars](../src/home/README.md#keeping-a-version-and-shortlisting) survive the battery-only reversal when supplied on each call. [Filter tests](../src/home/filters.test.ts) cover a conflicting circuit, restoration and an empty shortlist. [Replacement bytes](integration/home/reference.test.ts) do not inherit a star. The original page coupled some clicks. The site keeps starring and retaining independent.

[Listed free hours](../src/home/README.md#listed-free-hours) narrow the [four visits](integration/home/first-visit.test.ts) to **6, 4, 4 and 4 plans** (12, 9, 9 and 9 versions) even with grid charging declined. All four homes can inspect Free 4, FOUR4FREE, SolarMax and Dodo. Both systems also match ZEROHERO and Flow 4Free. A [shortlisted quote](integration/home/filters.test.ts) outside the filter keeps its star and savings against the pinned Origin version.

[Evening boost](../src/home/README.md#evening-boost) leaves **7 plans across 11 versions** with both systems, even with stored sales declined. [Single rate](integration/home/filters.test.ts) narrows that to one Happy Hour version. The [other three homes](integration/home/first-visit.test.ts) clear the hidden filter and retain **6, 5 and 4 plans**. The same tests combine free hours, evening boost and the shortlist without losing the Free 4 pin or kept sibling.

[No VPP](../src/home/README.md#no-vpp) keeps **9 plans across 17 versions** with both systems, including both ZEROHERO circuits and the separate quote. [The other three visits](integration/home/first-visit.test.ts) clear the hidden filter. The two managed subscriptions stay outside recurring matches. [Synthetic VPP mentions](integration/home/filters.test.ts) put the pin and saved alternatives outside the matches while preserving the exact reference, savings, kept choice and stars.

#### Selection and explanation review

- [All 16 combinations](integration/home/recommendations.test.ts) reproduce the [prototype action matrix](../design/README.md#why-these-plans-appear-by-default), including the omitted plans. The [worker](browser.mjs) repeats the matrix. [Focused tests](../src/home/actions.test.ts) distinguish an unknown action from an unused one, enforce two suggestions per retailer and twelve overall, and retain exact choices. All matches and Shortlist recover idle plans even when no suggestion remains.
- [Picks and ordering](../src/home/ordering.test.ts) compare the same complete rows for all three periods. The current key leads ties. Held rows still sort by supported amounts. [Changing the sort](integration/home/recommendations.test.ts) leaves recommendations, picks, membership and export comparisons unchanged.
- [Export comparisons](integration/home/crossover.test.ts) protect the shortlist, 1.60 kWh at 5 kW against ZEROHERO, no switch at 10 kW against ZEROHERO, missing prices and the shifted timer. [Focused tests](../src/home/crossover.test.ts) protect tier crossings, identical costs, two changes of lead and a partially priced range.
- The [consumer guide](../src/home/README.md#explaining-the-comparison) maps returned keys to prices, actions and caveats. A client can describe these four decisions without repricing a tariff. The [replacement checks](#other-scenario-groups) exercise navigation, search, focus, keyboard, layout and charts. The pilot lacks production bands and arbitrary settings. The [national request](../src/national/request.ts) supports demand, reserve and export limits.

#### Differences to retain

The original page assumed one conditional Free 4 credit. The shared API holds stale credits unless corrected. The test correction is hypothetical. [Dodo](../src/home/README.md#dodo-solar-sharer) also uses a reviewed minimum where the page still holds the winter split. Dodo and Future X expiry checks can withhold annual amounts. These differences affect comparison membership. A retained version outside the filters stays available for inspection without adding an automatic suggestion for a different, idle sibling. Exact ties remain visible. The page can choose another pair automatically. The API holds an unavailable explicit pair, can truncate a curve at uncertain evidence and can withhold a comparison when the two clocks yield different physical limits. The API reports positive surplus at calculation precision even below the page’s 0.01 kWh display threshold.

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

**P9** reproduces this in [browser-free household tests](integration/home/free4.test.ts), including the unrounded costs, unknown permission, vetoes and circuit holds. [Worker parity](browser.mjs) checks the same household results in Chromium. The [national winter reversal](site/choices.spec.ts) uses a single 29.59¢ overnight price and buys only enough to cover the 3.307 kWh peak shortfall. This gives $4.57 instead of $3.45. Set and forget still reverses the lead at $5.23 vs $5.13. Both the leading row and the winter bars change. The example grants no access to a tariff.

## First comparison

Historical walkthrough at `e4d50ff`. For the current comparison use the [site examples](../site/README.md#try-a-decision).

Choose **5000**, **Yes** and **Yes** or try the Adelaide example. Leave 10 kW solar and 32 kWh usable storage. Choose **Any** under Usage rates for Future X. In **Compare versions** keep Free 4’s cheaper top-ups without controlled load (OVO704475MRE26@EME). Choose **Add my current plan → GloBird → Use ZEROHERO** without controlled load (GLO1127666MRE2@EME). With Balanced, the [pilot offers](../audit/sapn/README.md), [AGL and Origin](../design/README.md#agl-and-origin-evening-exports) and [additional Adelaide cases](../design/README.md#expanded-adelaide-selection) give these indicative results at the suggested settings.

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

### Suggestions by strategy

With 5000, blank sizes, Unsure and no pin, compare suggested plans with all matches. [Pilot tests](integration/home/recommendations.test.ts) repeat the [prototype selection](../design/README.md#p8a3c-household-action-review). The default nine include six free windows and seven timed exports. Any shows eleven plans with nine annual estimates. Single rate gives both flat plans and the single-rate Happy Hour variant. Exclude the pin and outside-filter choices from counts.

| Home | Strategy | Time of use | Any |
| --- | --- | --- | --- |
| Solar and battery | Balanced or Maximise earnings | 9 of 9 | 11 of 11 |
| Solar and battery | Set and forget | 8 of 9 | 10 of 11 |
| Battery only | Balanced or Maximise earnings | 6 of 6 | 7 of 8 |
| Battery only | Set and forget | 4 of 6 | 5 of 8 |
| Solar only | Direct use and export | 5 of 5 | 7 of 7 |
| Neither | Household use | 4 of 4 | 5 of 6 |

## Other scenario groups

The ordered page script at `e4d50ff` mixed independent expectations, DOM interactions and calls back into its own calculations. These replacements use trusted synthetic files and independent answers. Preserve the [pilot comparisons](#p9-household-api-mapping) separately for specific historical rates.

| Historical scenarios | National coverage and intentional changes |
| --- | --- |
| Offline load, entry, equipment and sizes | [Entry checks](site/choices.spec.ts) require the three answers, reject invalid sizes, ignore hidden inputs and protect reserve. [Local files](site/offline.spec.ts) cover edits and imports. Solar yield arrives in the network file, with no embedded CSV or city fallback. |
| Split, empty and unsupported areas | [Routes](site/routes.spec.ts) cover town confirmation, split supplies, 0800 now supported, moves, expiry and withdrawal. [Worker visits](helpers/australian-journeys.ts) cover the full candidate list. |
| Default energy limits, operating choices and reserve | [Energy and sale rules](../src/national/README.md#can-i-refill-or-export), [choices](site/choices.spec.ts) and [curves](site/curve.spec.ts) cover power limits, reserve, share edits, owner vetoes and lost surplus. |
| Annual reversal, summer crossover, sort and chart | [Four visits](site/journeys.spec.ts) reverse the direct credit decision. [Tied range](site/curve.spec.ts) uses keyboard and pointer on the interval from 1 to 2 kWh. [Sort and winter reversal](site/choices.spec.ts) preserve exact ordering and aligned prices. |
| Lookup, manual rates, current plan, comparator, versions and stars | [Choice tests](site/choices.spec.ts) check partial names, exact suffixes, cancellation, household text, missing vs zero and independent pins. [Prefill](site/curve.spec.ts) excludes incompatible rates. The national engine has individual keys, no sibling substitution or automatic star-to-keep coupling. |
| Free 4 winter, circuit, missing exports and correction | [Winter switch](#why-the-winter-choice-changes), [reference holds](../src/national/compare.test.ts) and [catalogue corrections](integration/ingest/catalogue.test.ts). No assumption of one valid credit or control over a separate hot water circuit. |
| AGL quote, Origin hours, Adelaide selection, Dodo limits and standing prices | Retain historical terms only in [pilot tests](#p9-household-api-mapping). [Local allowances](../src/national/timer.test.ts), [purchases](../src/national/purchases.test.ts) and [timeline](../src/national/timeline.test.ts) exercise the national equivalents including clock conversion, limits and excess prices. |
| FOUR4FREE tiers, payment reversal and one-off notes | [Choice checks](site/choices.spec.ts) recost recurring discounts and rewards. [Annual answers](integration/home/annual.test.ts) cover amounts. No one-off field or injected catalogue note. |
| ZEROHERO optional control, Flow unpriced purchases, free hours and evening filters | [Access](../src/national/access.test.ts), [sale tiers](../src/national/sales.test.ts), [adjusted purchases](helpers/australian-gaps.ts) and [layout](site/layout.spec.ts) keep conflicts, tail rates, caps and unknowns visible. A timed sale is no guarantee of a premium. |
| Useful actions with or without solar, filtering and grouping | [National rows](../src/national/compare.ts) show each version including daily and unpriced options. Any avoids losing isolated hours or uncertain units. No retailer cap, action curation or folded variants. [Shortlist](site/choices.spec.ts) restores saved alternatives. |
| Expanded layout and focus | [Accessibility and widths](site/layout.spec.ts) cover entry, expanded bands, settings, lookup, focus and removal. Exact labels accompany the visual changes. |

## Coverage gaps and separate checks

[Private observation](../ROADMAP.md#p12c-private-preview-and-usability) still needs household comprehension, timing and changes after feedback. Simulated phones and accessibility-tree assertions cannot establish usability. The reviewed national data remains on hold.

### Regional household mapping

These checks use historical `regional-5` files. Keep them separate from national worker assertions.

[Four visits across four networks](integration/home/regions.test.ts) open the [sample files](fixtures/regions.ts) locally. The Adelaide result retains all 92 revisions, the separate quote, starred shortlist, correction experiment, picks and savings. The other files give dated general-use decisions only. Keep their rows visible even with no recurring suggestions. Use [the regional facts](../audit/discovery/regional.md) to explain why.

| Home | Ausgrid 2000 | AusNet 3075 | Energex 4000 |
| --- | --- | --- | --- |
| Solar and battery | 9.1364 kWh refill | 10.3164 kWh refill | Solar surplus prevents simultaneous refill |
| Battery only | 3.9 kWh refill | 3.9 kWh refill | 3.9 kWh refill |
| Solar only | 1.62 kWh house | 5.16 kWh house | No midday grid demand |
| Neither | 14.1 kWh house | 14.1 kWh house | 14.1 kWh house |

These are conditional first-tier quantities on 12 June 2027, using the reviewed standing period, 4.7 kW load and the nearest illustrated capital city. No battery means no refill. Declining charging keeps the house share. The second AusNet row is a disputed market claim. Its original price, missing unit and hardware limit remain inspectable with no free split.

The [split postcode check](../src/home/regions.test.ts) needs a network choice at 2250 even though only Ausgrid has a file. Exact keys change between 2000 and 2250. A move from SA to NSW retains the old reference as unavailable, excludes saved keys and holds the explicit export pair. Returning to SA recovers the same $296.27 quote saving and 10.29 kWh summer switch. The [worker](browser.mjs) repeats the visits offline, including the move, return and Victorian veto. The [site checks](site/routes.spec.ts) exercise network selection. Comprehension still needs observation.

The [offline refresh](regional-refresh.mjs) uses a synthetic Ausgrid standing timer at 2250. Starting at 11 am instead of noon allows 3.9 instead of 2.6 kWh. Battery access remains unknown. A correctly hashed refresh with a missing unit fails. The same worker can still decline charging on the older, now stale release and retain the 14.1 kWh house share. A subsequent release withdraws the saved key. Lookup finds a newer revision under the same ID while the reference reports `missing-revision` and the old star remains unavailable. An invented postcode changes from unsupported to a known network without plans. The Ausgrid file and household result stay identical. For an open-ended synthetic revision the same worker carries the 24 kWh June example across local midnight. A failed July refresh leaves current kWh held. A separately reviewed fictional 30 kWh successor changes the current shared allowance only. The old observation stays stale and permission remains unknown.

The [Adelaide refresh](adelaide-refresh.mjs) runs in that same [regional worker](region-worker.mjs), separately from the frozen pilot and trace exercises. With both systems, compare a synthetic SolarMax revision against the quote, using ZEROHERO as the current plan. The quote leads by $1.89 a year. A rehashed 10¢ supply substitution fails and the earlier stale file still accepts a free-hours edit. A reviewed synthetic 20¢ daily reduction plus the illustrative 10% uplift changes annual savings by $80.30. Select the new key explicitly to see it win. The summer crossover moves from 10.29 to 11.71 kWh. Neither stars nor kept versions move to it automatically. Move to Sydney and return before withdrawing the synthetic offers. The separate battery-only visit gives 3.9 kWh under the new conditional daily tier.
