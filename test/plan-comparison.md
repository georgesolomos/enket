# Household journeys and regression checks

Use this inventory when replacing the [prototype](../design/household.html). The [design guide](../design/README.md) explains why the controls exist. These historical prices belong to specific examples. The [national sample](../audit/national/editions.md#regional-measures) supports no yearly amounts.

Run `mise exec -- npm run test:plan-comparison` after [Chromium setup](../README.md#setup-and-checks). Search [the script](plan-comparison.mjs) for the scenario name printed on failure. These are checkpoints in one ordered run. [Reset and failure diagnostics](../TESTING.md#how-the-plan-comparison-check-works) explain what survives between them.

## Four household acceptance cases

For each `Journey` in [the page check](plan-comparison.mjs), reset to blank. Enter only 5000 and both ownership answers at 390 × 844 and 1434 × 844 with reduced motion. Leave sizes blank, Time of use, Unsure and Balanced where applicable. Expect 10 kW solar and 32 kWh usable where owned. Skip current and show no savings.

| Home | Prototype action and expectation | National fixture check and P12b interaction still needed |
| --- | --- | --- |
| Both | Fit the first action on screen. Star Battery Rewards and SolarMax, scroll to Shortlist, pin ZEROHERO. Maximise earnings changes the annual leader. Set and forget removes the crossover. Pin Happy Hour to lose savings. Controlled load Yes hides charts. | [MANAGED](helpers/australian-journeys.ts) needs confirmation and holds its cost. Keep the pin first, explain control, seasonal trade-offs and a held saving on phone and desktop. |
| Battery only | Switch Free 4 from Balanced to Set and forget. [Winter](#why-the-winter-choice-changes) changes the version. AGL access remains unknown. No resale or crossover. | [FREE](helpers/australian-journeys.ts) allocates 18.8 kWh to the house and 5.2 kWh to charging in winter. Show buy and charge tracks, the timer and why a veto matters. |
| Solar only | SolarMax exports 52.34 kWh in summer and 9.7 in winter. The page suggests 704475. [Correcting the credit](#p9-household-api-mapping) changes the choice. | [Zero export](helpers/australian-gaps.ts) changes a $637.82 saving to $40.15 extra. Keep buy and direct sales visible without battery controls. |
| Neither | Free 4 covers 4 kWh in summer and 18.8 in winter. Only purchases appear. | [FREE](helpers/australian-journeys.ts) shows 18.8 kWh winter house use with zero refill. Show supply and import exposure without charging or selling controls. |

[Node](integration/home/australia.test.ts) and [Chromium](australia.mjs) exercise all four on synthetic network files. Replace each page case with independent national values and isolated interactions. Retain the reason for differences. See [P12b acceptance](../ROADMAP.md#p12b-production-frontend).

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

[Kept choices and stars](../src/home/README.md#keeping-a-version-and-shortlisting) survive the battery-only reversal when supplied on each call. [Filter tests](../src/home/filters.test.ts) cover a conflicting circuit, restoration and an empty shortlist. [Replacement bytes](integration/home/reference.test.ts) do not inherit a star. The prototype still checks the click sequence that decides when starring also keeps a version.

[Listed free hours](../src/home/README.md#listed-free-hours) narrow the [four visits](integration/home/first-visit.test.ts) to **6, 4, 4 and 4 plans** (12, 9, 9 and 9 versions) even with grid charging declined. All four homes can inspect Free 4, FOUR4FREE, SolarMax and Dodo. Both systems also match ZEROHERO and Flow 4Free. A [shortlisted quote](integration/home/filters.test.ts) outside the filter keeps its star and savings against the pinned Origin version.

[Evening boost](../src/home/README.md#evening-boost) leaves **7 plans across 11 versions** with both systems, even with stored sales declined. [Single rate](integration/home/filters.test.ts) narrows that to one Happy Hour version. The [other three homes](integration/home/first-visit.test.ts) clear the hidden filter and retain **6, 5 and 4 plans**. The same tests combine free hours, evening boost and the shortlist without losing the Free 4 pin or kept sibling.

[No VPP](../src/home/README.md#no-vpp) keeps **9 plans across 17 versions** with both systems, including both ZEROHERO circuits and the separate quote. [The other three visits](integration/home/first-visit.test.ts) clear the hidden filter. The two managed subscriptions stay outside recurring matches. [Synthetic VPP mentions](integration/home/filters.test.ts) put the pin and saved alternatives outside the matches while preserving the exact reference, savings, kept choice and stars.

#### Selection and explanation review

- [All 16 combinations](integration/home/recommendations.test.ts) reproduce the [prototype action matrix](../design/README.md#why-these-plans-appear-by-default), including the omitted plans. The [worker](browser.mjs) repeats the matrix. [Focused tests](../src/home/actions.test.ts) distinguish an unknown action from an unused one, enforce two suggestions per retailer and twelve overall, and retain exact choices. All matches and Shortlist recover idle plans even when no suggestion remains.
- [Picks and ordering](../src/home/ordering.test.ts) compare the same complete rows for all three periods. The current key leads ties. Held rows still sort by supported amounts. [Changing the sort](integration/home/recommendations.test.ts) leaves recommendations, picks, membership and export comparisons unchanged.
- [Export comparisons](integration/home/crossover.test.ts) protect the shortlist, 1.60 kWh at 5 kW against ZEROHERO, no switch at 10 kW against ZEROHERO, missing prices and the shifted timer. [Focused tests](../src/home/crossover.test.ts) protect tier crossings, identical costs, two changes of lead and a partially priced range.
- The [consumer guide](../src/home/README.md#explaining-the-comparison) maps returned keys to prices, actions and caveats. A client can describe these four decisions without repricing a tariff. Keep page checks for navigation, star and variant click history, search, focus, keyboard, layout and chart interaction. The pilot lacks production bands and arbitrary settings. The [national request](../src/national/request.ts) supports demand, reserve and export limits.

#### Differences to retain

The page assumes one conditional Free 4 credit. The shared API holds stale credits unless corrected. The test correction is hypothetical. [Dodo](../src/home/README.md#dodo-solar-sharer) also uses a reviewed minimum where the page still holds the winter split. Dodo and Future X expiry checks can withhold annual amounts. These differences affect comparison membership. A retained version outside the filters stays available for inspection without adding an automatic suggestion for a different, idle sibling. Exact ties remain visible. The page can choose another pair automatically. The API holds an unavailable explicit pair, can truncate a curve at uncertain evidence and can withhold a comparison when the two clocks yield different physical limits. The API reports positive surplus at calculation precision even below the page’s 0.01 kWh display threshold.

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

**P9** reproduces this in [browser-free household tests](integration/home/free4.test.ts), including the unrounded costs, unknown permission, vetoes and circuit holds. [Worker parity](browser.mjs) checks the same household results in Chromium. **P12b** should show the change in version, reason, price and chart when a household changes strategy. The example grants no access to a tariff.

## First comparison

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

Find the first-column names in [the ordered script](plan-comparison.mjs). The middle columns distinguish the original expected result from independent engine checks or gaps. The last column is outstanding production work.

| Scenario | Prototype expectation | Existing check or difference | Preserve in P12b |
| --- | --- | --- | --- |
| Load the offline comparison · First visit and coverage | Adelaide monthly values match the CSV. Missing or malformed postcode, unsupported 0800 and unanswered equipment questions stop entry. HTTP(S) attempts and page errors fail the run. | Compare [routes](helpers/australian-journeys.ts). National 0800 has a fixture. | Example works without a reference. Change restores 0800. Reset clears answers. |
| Default shortlist and energy limits | Both systems. SolarMax −$1.01 summer, 3.06 kWh winter refill. October energy balances. Dark days share free limits. Smaller inverter and export limit cap sales at 11 and 4.5 kWh. A weak premium cannot cover losses. | [SolarMax](integration/home/solarmax.test.ts) also tests AEST, the page prices local hours only. | Show allowance labels and accessible terms for caps, fair use and rewards. |
| Sizes, lookup and strategy savings | Any, keep 704475, pin ZEROHERO. Balanced sells 8.25 kWh and saves $281 on SolarMax. Maximise sells 16.5. Set and forget avoids paid top-ups and forced sales. | [First visits](integration/home/first-visit.test.ts) check pins. [National limits](helpers/australian-gaps.ts) are editable. | Invalid capacity hides the verdict. Blank restores defaults. Partial name search, details, reference and chart recost together. |
| Annual reversal and summer crossover | Same pair at 4 kW. ZEROHERO vs Free 4 changes from $762 vs $749 to $719 vs $748 on Balanced. Full list favours FOUR4FREE by $58 vs current. At 5 kW SolarMax leads below 1.6 kWh, ZEROHERO above. At 10 kW SolarMax leads throughout. | [Crossovers](integration/home/crossover.test.ts) hold an unsupported explicit pair. | Shortlist isolates the pair. Arrow and pointer change sides. Winter explains no spare solar. |
| Operating choices and reserve · Filters and shortlist | Disabling sales, grid charging or incentives survives strategy changes. Toggle the daily reward separately. A 32 kWh reserve leaves no spare energy. | [Vetoes](integration/home/zerohero.test.ts) and [national access](../src/national/access.ts) separate eligibility. | Show why the chart disappears. Free and No VPP filters keep current pinned. Remove it, clear filters and recover from an empty shortlist. |
| Exact lookup and manual rates | Reject wrong brand, incomplete ID or wrong suffix. Blank export price holds exporting days only. Dark winter still costs $10.24. Explicit zero permits comparison. | [Exact identity](integration/home/reference.test.ts) covers catalogue keys. Manual editing stays on the page. | Cancel preserves current. Prefill compatible values only. Render a custom title literally and recost after rate edits. |
| Optional sizes and assumption edits · Equipment changes and incompatible references | 6.6 kW and 9.5 kWh, then 24 kWh and 40% summer share gives 3.56 kWh offered. Solar alone cannot use ZEROHERO. Neither pays $5.80 on the manual example, then $4.60 after editing usage. | [Worker settings](../src/national/request.ts) lack an arbitrary sale share or custom tariff. | Retain edits through example, back, collapse and change. Hide irrelevant controls, ignore disabled values and explain incompatible references. |
| Free 4 choice and stars · Free 4 current plan · Free 4 pinned comparator | No controlled load. Lookup finds all four exact IDs despite filters. Against 704473, Balanced saves $308/year on 704475. Circuit references lack whole-home savings. | [Filters](integration/home/filters.test.ts) cover key retention. Click history stays on the page. | Keyboard choice, star, automatic suggestion and reference remain independent through strategy and filter conflicts. Restore the chosen revision when filters allow. |
| Free 4 missing exports and circuit holds | Both systems, keep 704473 at 4 kW. Unknown export leaves a $2.09 winter day but no annual cost. Only 704475 has a conditional credit here. | [Correction](integration/home/free4.test.ts) changes all four or none here. | Exclude incomplete plans from crossover. Explain review and empty filter results. |
| AGL quote and charging hours · Origin versions and peak hours · Evening filters and pinned revisions | Both systems. AGL quote already includes GST. Dark day allows 11.2 kWh of cheap charging. Origin has 6 kWh of peak demand. At 8.25 kWh sales earn 26¢ vs 27¢ per kWh. | [AGL](integration/home/agl-rewards.test.ts) counts 9 peak kWh. [Origin](integration/home/origin.test.ts) checks inverter limits. | Inspect aligned prices, one-match folding and keyboard focus. Filter, star, find quote by name and exact circuit by ID. Keep circuit usage unresolved. |
| Adelaide selection and exact IDs · Dodo limits and standing offer | Eight retailers, 19 archived versions plus quote. Nine additional IDs. Dodo noon start leaves 3.9 kWh charging. Missing allowance holds dark days even without charging. Sunny day survives. Standing Offer charges all 30.8 kWh. | [Dodo](integration/home/dodo.test.ts) applies a reviewed minimum. [Standing](integration/home/agl-standing.test.ts) checks equal annual blocks. | Show scope, dates and eligibility caveat. Dodo drops out of crossover at 11 kW and returns at 10. |
| FOUR4FREE export versions · Payment discount reversal · One-off credit scope | First 30 kWh at 10¢ then 6¢ or 8¢ then 5¢. Discount supply and usage by 3%, 2% or 0% before exports. At 4.4 kW paying on time flips ZEROHERO to FOUR4FREE by $9. | [Discounts](integration/home/four4free.test.ts) test all four combinations, both tails and the excluded note. | Focus discounts by keyboard. Keep edits until reset. A temporary $200 note stays on one version and leaves cost and verdict unchanged. |
| ZEROHERO without VPP membership | Both standard versions survive No VPP. Sign-up checkbox, inverter connection, excluded event credit, daily reward and evening incentive are distinct. | [Optional control](integration/home/zerohero.test.ts) differs from [managed](integration/home/subscription.test.ts). | Explain conditions on either circuit and remove the incentive from the timeline when disabled. |
| Flow export tiers and unpriced imports | Maximise sells 15 + 1.5 kWh for possible $5.40 Happy Hour or $3.08 4Free credit. Wholesale imports keep net cost unknown. | [Flow](integration/home/flow.test.ts) keeps $3.075 before rounding. [Caps](../src/home/adjusted.test.ts) vary independently. | Show hourly and daily limits, single-rate imports with timed exports and no invented rates in the editor. Preserve stars and unpriced current. |
| Sort without changing the comparison | Name, retailer, annual and seasonal orders preserve the comparison. Current stays first even if unpriced. Missing alternatives come last. | [Pilot ties](../src/home/ordering.test.ts) and [national picks](../src/national/compare.test.ts) have distinct rules. | Re-sort on strategy change, align bars and retain order through shortlist and circuit filters. |
| Useful actions with both systems · Useful actions without solar | Set and forget removes Happy Hour from suggestions. No export, sales, charging or heating changes useful actions. Synthetic retailer cap keeps 2 of 11. Without solar, paid refills distinguish AGL and Origin. | [Pilot suggestions](integration/home/recommendations.test.ts) use caps. National rows remain individual. | All matches recovers hidden options even at zero suggestions. Honour kept versions, stars and outside-filter explanations. |
| Expanded comparison layout | ZEROHERO pinned, 15 options open. Widths 1280, 1024, 791, 768, 390 and 320 px. | Page geometry only. [Production checks](../audit/findings.md#remaining-work-for-p12b) require independent contexts. | Entry, editor, actions and bands fit. Timeline aligns, ticks clear, labels stay legible within the 1 px tolerance. Assumptions open between rows and charts. |
| Split and empty networks | Last, split 5000 in memory. Switching networks invalidates savings against the old reference. Empty network has no pick. | [Network choice](../src/home/regions.test.ts) and [national routes](helpers/australian-journeys.ts) use files instead of page edits. | Explain the mismatch and let the household remove current and switch networks. |

## Coverage gaps and separate checks

- [Catalogue tests](integration/ingest/catalogue.test.ts) cover correction scope, overlapping decisions, replacement bytes, withdrawal and unaffected Future X. Keep the [isolated probe](../audit/p8b.mjs) separate.
- [Radian](integration/home/radian.test.ts), [daily charging](integration/home/daily.test.ts) and [EVMax](integration/home/evmax.test.ts) test specific days beyond the page.
- Browser examples sometimes call the guide itself. Use independent expectations for missing versus zero, both sides of thresholds, clock conflicts, permissions and partial seasons. Keep code coverage separate from market coverage.
- One ordered page run stops on failure. Reset cannot prove isolation. [P12b](../ROADMAP.md#p12b-production-frontend) still needs independent and parallel runs, keyboard and screen reader checks, visual regressions, private file recovery and offline edits. Geometry cannot prove comprehension or a 15-second shortlist.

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

The [split postcode check](../src/home/regions.test.ts) needs a network choice at 2250 even though only Ausgrid has a file. Exact keys change between 2000 and 2250. A move from SA to NSW retains the old reference as unavailable, excludes saved keys and holds the explicit export pair. Returning to SA recovers the same $296.27 quote saving and 10.29 kWh summer switch. The [worker](browser.mjs) repeats the visits offline, including the move, return and Victorian veto. Choosing a network on screen and measuring comprehension remain frontend and usability work.

The [offline refresh](regional-refresh.mjs) uses a synthetic Ausgrid standing timer at 2250. Starting at 11 am instead of noon allows 3.9 instead of 2.6 kWh. Battery access remains unknown. A correctly hashed refresh with a missing unit fails. The same worker can still decline charging on the older, now stale release and retain the 14.1 kWh house share. A subsequent release withdraws the saved key. Lookup finds a newer revision under the same ID while the reference reports `missing-revision` and the old star remains unavailable. An invented postcode changes from unsupported to a known network without plans. The Ausgrid file and household result stay identical. For an open-ended synthetic revision the same worker carries the 24 kWh June example across local midnight. A failed July refresh leaves current kWh held. A separately reviewed fictional 30 kWh successor changes the current shared allowance only. The old observation stays stale and permission remains unknown.

The [Adelaide refresh](adelaide-refresh.mjs) runs in that same [regional worker](region-worker.mjs), separately from the frozen pilot and trace exercises. With both systems, compare a synthetic SolarMax revision against the quote, using ZEROHERO as the current plan. The quote leads by $1.89 a year. A rehashed 10¢ supply substitution fails and the earlier stale file still accepts a free-hours edit. A reviewed synthetic 20¢ daily reduction plus the illustrative 10% uplift changes annual savings by $80.30. Select the new key explicitly to see it win. The summer crossover moves from 10.29 to 11.71 kWh. Neither stars nor kept versions move to it automatically. Move to Sydney and return before withdrawing the synthetic offers. The separate battery-only visit gives 3.9 kWh under the new conditional daily tier.
