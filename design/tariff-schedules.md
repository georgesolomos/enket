# Time-of-use tariff schedules

**Household question** · Can I enter the hours on my bill and compare two plans with different peak, charging or export times against the same home?

## Implementation and evidence

Enket compares the same illustrative home across plans. The aim is to help someone shortlist plans and understand which timer matters. Use the [example day](../src/national/README.md#dated-tariff-schedules), [catalogue and file contract](../ARCHITECTURE.md#scheduled-regional-terms-and-bill-files) and [editor guide](eucalyptus.md#household-rates) for current behaviour. The original brief below records the starting point at `2c6189b`.

- **Move the price, keep the load.** The [2 kW example](../src/national/schedule.test.ts) switches from B to A. In the [annual comparison](../src/national/compare.test.ts) that same change puts A $73 ahead, including identical usage outside the evening. A bill with the same prices ties A and remains outside the rankings.
- **Choose the lower-cost refill on every plan.** The [independent ledger](../test/helpers/year-ledger.ts) originally assumed a paid refill only before dawn. In the eight battery-only Timed examples, 10¢ midday electricity replaces 20¢ purchases. With an explicit 6 kW import limit, summer has room for all 8 ÷ 0.9025 kWh. Winter allows 5.2 kWh and the morning timer supplies the balance. The difference is 10¢ × (182 × 8 ÷ 0.9025 + 183 × 5.2), or $256.49 per year. At $1 daily supply the cost goes from $1,720.93 to $1,464.44. Leaving the connection limit blank now lets the 10 kW inverter refill at midday in both seasons. This saves another $67.06 per year, bringing this example to $1,397.39. Both changes exceed the $50 investigation threshold and follow from the charging assumptions. Under matched assumptions the [81 exact annual estimates](../test/integration/home/annual.test.ts) agree with the independent calculation. No annual order, tie or winner changed.
- **Keep a night together.** Seasonal means run from 04:00 to 04:00. Calendar-midnight grouping moved $0.37444 of difference between the two seasons in the winter example because one overnight draw crossed a season boundary. Grouping it with the previous evening preserves the exact summer tie. The actual price, allowance and elapsed time still follow the contract clock. Timed leads winter at $4.57 with both timers. Removing paid top-ups puts Steady ahead at $5.13 against $5.23.
- **Keep the guide simple.** Use GST-inclusive prices. A flat plan needs no rows. One optional allowance resets when each period starts and the house uses it first. No implied excess rate or stored-sale rights. Full reviews support seasons and fixed AEST. Household entry is local with every day, weekday and weekend choices, no seasonal dates or stored-sale offer. The dated examples show a weekday and a weekend per season. Break-even curves stay held for general schedules. The fixed-tier examples retain their curves.

## What the household should see

Keep the [current-plan lookup](README.md#current-plan-lookup). Selecting an exact catalogue version keeps its reviewed terms. For **Enter or edit rates**, start with the plan name, daily supply charge, default Buy price and, for solar homes, default Sell credit. Offer **Add time period** separately on each track. Each row has From, Until, Rate and Days, initially Every day. Allow editing and removal. Show the next day explicitly for overnight periods.

An illustrative bill might look like this. Prices below are cents per kWh. Enter 30¢ as `30` in [Storybook](eucalyptus.md#household-rates) or `0.30` in the [national preview](../site/README.md#try-a-decision).

| Direction | All other times | Exceptions |
| --- | --- | --- |
| Buy | 30¢ | 15¢ from midnight to 6 am daily, 0¢ from 11 am to 2 pm daily for the first 24 kWh then 30¢, 55¢ from 4 to 9 pm weekdays |
| Sell | 5¢ | 25¢ from 6 to 9 pm daily for eligible exports |

Preview the selected day using the [coloured Buy and Sell timeline](eucalyptus.md#price-legend-and-time-axis) and an exact text alternative. Let someone compare a weekday with a weekend. Wednesday at 7 pm shows 55¢ to buy and 25¢ to sell. Saturday at 7 pm shows 30¢ and 25¢. At 9 pm both revert to their defaults. The display alone confers no right to sell stored energy.

Keep bill entry optional. The first visit still needs only a postcode and the two ownership answers. Keep units visible and the dialog usable by keyboard and touch. Show an incomplete or conflicting row where it occurs. Keep the last valid reference until the user applies a valid edit. Preserve cancellation, clearing, re-editing and the distinction between household rates and offers to join.

## Why the change reaches the engine

The following table and delivery plan describe the original brief, before implementation.

| At the baseline | Implication |
| --- | --- |
| [Manual request](../src/national/request.ts) and [pricing](../src/national/manual.ts) accept a positive ordinary rate, optional positive evening rate and one optional direct credit. The [Svelte editor](../site/ui/HouseholdRateEditor.svelte) uses this schema. | The only evening override is 16:00–20:00. Arbitrary hours and zero-price Buy periods have no manual representation. |
| [Recurring terms](../src/national/terms.ts), [day balance](../src/national/day.ts) and [purchases](../src/national/purchases.ts) assume particular loads, a possible 11:00 or noon start ending at 15:00, and two hours of paid refill capacity. [Sales](../src/national/sales.ts) use spare stored solar and a tiered 18:00–21:00 opportunity. | The [timeline](../src/national/timeline.ts) places overnight use at 00:00–04:00, paid refills at 04:00–06:00 and evening load at 16:00–20:00. Moving the labels alone leaves costs and battery limits wrong. |
| [Recurring costs](../src/national/recurring.ts) weight a representative day per month across 365 dates. [Break-even](../src/national/crossover.ts) relies on those samples and sale tiers. | Weekday rules need actual calendar counts. New sale windows can change feasible output and the points where a different plan leads. |
| [Storybook](../showcase/prepare.ts) uses synthetic replies. The [full solar price clock](../showcase/rates.ts) adds fictional hours. [Production](../site/app.ts) uses the national worker and [its own editor](../site/reference.ts). | A complete-looking clock provides no evidence for missing retailer prices. Carry changes through both consumers without shipping the prototype or Storybook. |

## Proposed rules

- Require an explicit default Buy rate for a household schedule. Keep daily supply separate. The default is the price outside matching periods. A blank Sell default means unknown. An explicit zero credit is known. Withhold only amounts that depend on an unknown rate. Never infer a retailer default from a sampled price, a gap, a plan name or a similar version.
- Resolve each direction independently on the contract clock. Use whole-minute boundaries, start inclusive and end exclusive. Permit touching intervals. Reject equal endpoints, malformed times and overlapping exceptions on the same applicable dates, even at equal prices. Resolve the default last. Never use row order as precedence.
- Support every day, weekdays and weekends. Carry Friday 22:00–06:00 into Saturday using Friday’s applicability. Detect a Saturday 05:00 conflict. Preserve seasonal bounds across New Year. Keep contract time, supply-local display time and effective dates distinct, including fixed AEST, skipped and repeated hours. Avoid host time zone assumptions.
- Keep price, allowance, reset time, eligible energy and excess price separate. Charge the house against a shared free allowance first. Apply the default after a cap **inside** a period only when the terms explicitly say it applies. Distinguish explicitly uncapped from unknown. Never grant a fresh allowance when splitting a period for display.
- Preserve decimal precision, GST treatment, discounts and rewards. Keep direct solar, eligible stored solar and grid charging distinct. Respect vetoes, reserve and equipment limits. Follow the [owner’s guidance on specific checks](../DECISIONS.md#frontend-and-identity). A generic permission warning does not belong on every free window.

## Delivery order and acceptance

### 1. Establish the baseline and resolve a schedule

Capture existing annual answers, withheld reasons, timers, picks and reference differences before changing pricing. Start with failing synthetic cases for the examples below. Review [rate matching](../src/rates.ts), [clock spans](../src/billing/clock.ts), [local dates](../src/calendar.ts) and the overnight carry in [billing schedules](../src/billing/schedule.ts). Reuse compatible primitives within the [national bundle boundary](../test/bundle.ts). The billing compiler has additional dependencies and different handling of gaps.

Define a shared TypeScript resolver under `src/national/` for manual and reviewed inputs. Produce dated intervals with direction, price or reason, source rule and any applicable tier. Keep the price schedule separate from chosen battery actions. Test boundaries, carry, days, seasons, daylight saving, unknowns, caps, and invariance to row order. Reject invalid manual edits before fetching. Preserve inspectable partial evidence.

### 2. Price the same home under different clocks

Define the household demand and solar profile independently of the tariff. Split energy at changes in load, generation, tariff, calendar and battery action. Document how energy within existing blocks is allocated. The [current repeating day](../src/national/README.md#recurring-purchases-and-sales) is an approximation. In summer, the afternoon solar and evening load budgets overlap from 16:00 to 17:00. Resolve that overlap explicitly before treating them as simultaneous physical flows.

Account for elapsed time, charge before discharge, both 95% efficiencies, inverter sharing, connection limits, curtailed solar, displaced exports, reserve and comparable opening and closing charge. Reprice optional refills and stored sales at their actual times. Avoid double counting energy across midnight. Weight the actual 365 local dates, grouping equivalent days only where results agree. Preserve exact arithmetic and explain any change to an existing ranking. Test an independent ledger before enabling new annual claims.

### 3. Carry schedules through the contracts

- Map [reviewed revisions](../src/national/regions.ts) and household references separately. Existing `regional-6` / `household-1` fields describe selected hours. Preserve the old answers where supported and keep other hours unknown. Version incompatible changes explicitly, including the [builder](../src/national/build.ts), validation and recovery. Never transfer approval to a new projection. Keep dated, strategy and isolated shift examples in their [own comparison groups](../ARCHITECTURE.md#each-offer-answers-the-question-its-evidence-supports).
- Preserve the [worker contract](../ARCHITECTURE.md#national-household-contract), exact keys and supply identity. Update [filters](../src/national/access.ts), [selection](../src/national/compare.ts), [annual gaps](../src/national/difference.ts), timelines and break-even together. If a curve lacks support, explain that independently of any valid annual result. A household estimate remains outside rankings.
- Version [home and result files](../site/files.ts) for new schedules. Restore an old manual reference from either version 1 file as ordinary Buy plus an optional daily 16:00–20:00 override and a separate direct credit. Retain exact catalogue keys for saved selections. Preserve blanks and confirmed zeroes. Reject conflicting old and new fields, bad units and unsafe data without replacing current settings. Recalculate locally from inputs. Keep prices entered by the household, times, names and other household data out of network requests, URLs and logs.

### 4. Connect the editor and prove the decision

Extend [CurrentPlan](../site/ui/CurrentPlan.svelte), [prefill and validation](../site/ui/household.ts), [fields](../site/ui/RateField.svelte) and [summary](../site/ui/HouseholdRateSummary.svelte). Only prefill terms the editor can reproduce. Use the resolver for the preview and worker pricing. Update [charging instructions](../site/ui/charging.ts), [story mapping](../showcase/routines.ts), [site copy](../site/words.ts) and [reference controls](../site/reference.ts) to follow actual periods. Review [build isolation](../site/build.ts). Keep Storybook focused on individual states. Verify real worker interactions in the site.

**Independent synthetic checks**

| Change one input | Expected consequence |
| --- | --- |
| Import 2 kW from 16:00 to 20:00 with no battery and no other usage that day. Both plans default to 30¢/kWh. Compare usage costs only, with identical supply charges. A charges 60¢ and B 40¢ from 16:00 to 20:00. Move only A’s peak to 19:00–23:00. | B wins initially, $3.20 against $4.80. A then wins, with 6 kWh at 30¢ and 2 kWh at 60¢ totalling $3.00. Moving the tariff must leave demand in place. |
| Battery only, ample capacity, 6 kW connection, 4.7 kW winter load, 24 kWh shared free allowance. Shorten 11:00–15:00 to noon–15:00. | Available charging input falls from 5.2 to 3.9 kWh at 1.3 kW. Price the first hour’s 4.7 kWh separately. Keep the [disputed timer](../src/national/README.md#why-can-i-see-a-timer-or-daily-price-but-no-yearly-saving) as a separate unpriced case. |
| Export 2 kWh outside a priced Sell period. Change the default from unknown to zero, then 5¢. | The dependent credit goes from withheld to $0 to $0.10. A day with no exports needs no credit. |

**Verification** · Use Node 26 via `mise exec --`. Follow [required checks](../TESTING.md#running-the-checks), [eight host zones](../TESTING.md#time), [annual validation](../TESTING.md#annual-prices-and-local-bands) and [worker recovery](../TESTING.md#worker-recovery). Run `check`, `test:coverage`, `review:readability`, `test:browser`, `build`, the bundle test, `test:site` and `test:showcase` as applicable. Preserve the [four first visits](../test/plan-comparison.md#four-household-acceptance-cases), 10 kW solar and 32 kWh battery example, winter reversal, offline edits and file round trips. Check keyboard, touch, text alternatives, axe, 320 px and doubled text. Compare worker time and bundle size with baseline. Investigate every changed choice and discrepancies against the [annual modelling target](../DECISIONS.md#approximate-yearly-costs).

## Decisions and stopping point

The first modelling choice is how to distribute demand through time. Start with explicit, reproducible example profiles and validate the effect of moving a price boundary. If the new model would change accepted household assumptions or decisions, bring that evidence to the owner before replacing them. Review one UX decision at a time, starting with cents versus dollars for entry. Keep decimal AUD in the engine. Stage advanced seasonal and tier controls separately if needed, with unsupported cases disclosed.

Use synthetic offers for development. No private archive is required to begin. Follow [private replay guidance](../TESTING.md#private-replays) for affected evidence paths and record any missing inputs. Keep [distribution holds](../ROADMAP.md#effort-and-open-decisions), the original prototype and frozen historical studies intact. Stop after schedule verification and handover. Resume savings components separately. Exclude new real offers, retailer-specific settlement, a whole-site rewrite, P12c, publication, deployment and push.
