# SA Power Networks coverage on 26 December 2026

**A household can compare summer costs on both Dodo Solar Sharer versions, but only one gives a winter cost.** In the [Balanced example](../../src/home/README.md#dodo-solar-sharer), the sunny day costs $1.41 on either version because the home never needs the noon tier. In winter the general-use version gives $2.26 per day. The controlled-load version leaves the allowance and excess price unclear. Counting visible windows alone would miss that difference.

## Reproduce the study

Run from the repository root. The [tests](../../test/study.test.ts) and [Chromium worker check](../../test/browser.mjs) use portable fixtures. The [offline replay](study.mjs) requires the original private `.enket/p8a3/capture.json` and its object store. Keep detailed JSON local.

```sh
mise exec -- node --test test/midday.test.ts test/seasonal.test.ts test/study.test.ts test/regional.test.ts
mise exec -- npm run test:browser
mise exec -- node audit/sapn/study.mjs
mise exec -- node audit/sapn/study.mjs --json
```

The [loader](study.ts) checks the pinned manifest digest and reads only the accepted list pages and their SA Power Networks residential electricity details. It verifies object hashes and reconciles each detail with its listing. Rejected pagination attempts stay outside the sample. The original [private verification and report commands](../../PROGRESS.md#offline-commands) provide an independent check.

Count once per endpoint and full plan ID. All **681** details included postcode 5000 and SA Power Networks with no postcode exclusion. At the collection start, `2026-12-26T05:17:18.132Z`, **57** had ended, including eight with windows. The [date check](study.ts) includes the start, excludes the end and accepts an absent end. Missing starts, malformed dates and reversed intervals stay outside the in-date count. The JSON accounts for each omitted record.

| Evidence | All details | Within listed dates |
| --- | ---: | ---: |
| Records | 681 | 624 |
| Timed zero import tier | 84 | 76 |
| Timed export | 27 | 27 |
| Both | 13 | 13 |
| Either | 98 | 90 |

Of 345 in-date time-of-use records, 86 have a window. The remaining four window records are Flow Power single-rate versions with timed exports. A single import price can still leave a reason to shift sales. A timed export can pay zero. A zero import tier can be capped or conditional. These historical figures measure recognised features before any household screen. They say nothing about current availability.

## What could a home compare?

The measures overlap. Hardware, conditional splits, household examples, permissions and bills answer separate questions. A record counts once per measure, even with several bands or clocks.

| Measure | Of 624 in date | Of 90 with windows |
| --- | ---: | ---: |
| Exact P7 study | 3 | 3 |
| Independent hardware bound | 3 | 3 |
| Conditional volume split | 2 | 2 |
| Exact P9 household example | 19 | 17 |
| Indicative summer net | 12 | 10 |
| Indicative winter net | 11 | 9 |
| Indicative annual net | 5 | 4 |
| Confirmed battery action permissions | 0 | 0 |
| Priced trace bills | 0 | 0 |

**P7** uses the [pilot home](pilot.ts) with 8 kW solar, 13.5 kWh usable and a Type 4 meter. Among the 90, 78 need confirmation and 12 are excluded by metering or market exposure. The [independent heating and export questions](windows.ts) apply only to the three pinned responses. The trace receives no billing terms.

**P9** uses [compareHome](../../src/home/README.md) with Balanced, 10 kW solar, 32 kWh usable and no corrections. The study start supplies the test catalogue time and the decision instant. Exact membership requires the [worked selection](../../test/archived-fixture.ts), matching geography, endpoint, ID, revision timestamp and response digest from the pinned manifest. The replay checks the resulting amounts and holds against the portable examples. All nineteen still need eligibility confirmation. The first comparison leaves permissions unknown. In particular, Flow's sales remain visible here even though the P7 home declines market exposure.

| Worked versions with windows | What the household can see |
| --- | --- |
| SolarMax, ZEROHERO, FOUR4FREE and Origin Battery Earner, one general-use version each | Both seasonal nets and an annual estimate, subject to the [household assumptions](../../src/home/README.md). |
| ZEROHERO and FOUR4FREE with controlled load, plus two Origin circuits | General-use days only. Separate circuit consumption is missing from the annual comparison. |
| Two Dodo Solar Sharer versions | Both show summer. Only general use shows winter. Retailer credit dates end within the example year. |
| Four OVO Free 4 versions | Conditional charging with a 24 kWh example. Stale retailer credit dates hold the seasonal and annual nets. |
| Flow 4Free and two Happy Hour versions | Conditional sales survive adjusted imports. Net costs stay unpriced. |

The other two examples have flat usage and no recognised window. AGL Standing Offer supplies seasonal and annual estimates. Future X Anytime supplies seasonal nets and ends within the example year. The [AGL Battery Rewards quote](../../src/home/README.md#agl-battery-rewards) has no archived revision and contributes to none of these counts.

**73 window records have no matching household example.** Of these, 57 have only a timed zero tier, nine only timed exports and seven both. The [same shape check](../discovery/population.ts) as the earlier study finds 38 daily 24 kWh noon tiers and two weekend 15 kWh tiers. Another 24 have other import or combined patterns. Matching schedules cannot settle circuit scope, clocks, allowance resets, excess prices or battery rights. The JSON retains these records, their bands and the pilot screen even when the household result is null.

The [13/71 historical replay](coverage.md) keeps its original discovery population and decision instant. The two samples overlap. Never add their counts or interpret the difference as growth in the market.

## Winter charging after heating

**A household can run out of connection capacity long before it uses a 24 kWh tier.** With a battery alone, heating at 4.7 kW on a 6 kW connection leaves 1.3 kW for charging. Over three hours that gives **3.9 kWh in and 3.51975 kWh back** at 95% efficiency each way. The house takes 14.1 kWh. Even charging continuously leaves 6 kWh of the tier unreachable. A longer weekend window can leave less for the battery because the house uses the entire smaller tier.

The [private replay](midday.ts) asks a separate question about 40 of the 73 records without an exact household example. It uses the [shared June calculation](../../src/home/midday.ts) and [portable checks](../../test/midday.test.ts). These results sit under `midday` in the study output. They add no catalogue entries, P7 studies, permissions, approvals, prices or bills.

| Evidence on the captured revision | Daily noon | Weekend |
| --- | ---: | ---: |
| Records with a single listed zero tier, P1D and explicit KWH | 38 | 2 |
| Structured LOCAL / fixed AEST | 32 / 6 | 2 / 0 |
| General only / separate controlled load listed | 20 / 18 | 1 / 1 |
| Inclusive end produces continuous Saturday and Monday schedules | 38 | 2 |
| Positive second price with explicit KWH and no further volume | 38 | 2 |
| Daily quantity mentioned in band or incentive wording | 18 | 2 |
| Primary or general usage, or controlled-load exclusion, mentioned in incentive | 12 | 2 |
| Conflicting incentive hours | 4 | 0 |
| Physical example at the structured hours | 38 | 2 |
| Conditional split with household use first | 34 | 2 |
| Zero tier on Monday | 38 | 0 |

**Hours.** Use Saturday 12 June and Monday 14 June 2027, within the revisions' listed dates. The EME source ends at 14:59 or 15:59. Including the final minute joins the adjacent bands without a gap or overlap. The structured daily window is noon–3 pm local or **11:30 am–2:30 pm Adelaide time** under fixed AEST in June. Each leaves an hour of the 11 am–3 pm load outside. Fixed AEST leaves half an hour on each side. Two AEST records mention possible local adjustment. Eight LOCAL records qualify daylight saving by meter type. These notes still need checking before setting a timer. Both weekend windows run 10 am–4 pm local on Saturday and Sunday only.

**How much evidence supports the volume?** All 38 show a 24 kWh first tier. Six repeat a daily quantity in the band description and eight in a primary-load incentive with reasonable-use wording. Four more have incentives with incompatible hours, two starting at 11 am and two at 11 pm. Keep the structured physical question for these four and withhold the split. The other twenty have no matching daily quantity in the checked text. The two weekend records describe 15 kWh per day on general usage. These are narrow checks of the pinned sample. Silence cannot confirm the reset, circuit or battery rights. The second prices remain separate decimal strings in the local output. No price is applied to a volume.

### Which limit matters?

The [P9 monthly day](../../src/home/day.ts) uses 32 kWh usable, 2 kWh reserve, a 10 kW inverter and 12 kWh of later demand. Take grid energy for home use only. Test the first tier as a fresh daily allowance shared across all general usage in the window. Reserve the house's share before considering a refill. A separate controlled load is outside the example. Keep the owner preference at `ask` and permission unknown. The figures below apply only where the split is shown.

| June day · AC kWh | House in window | House outside window | Physical grid input ceiling | Useful first-tier charging | House above tier |
| --- | ---: | ---: | ---: | ---: | ---: |
| Daily, battery only, 1 kW | 3 | 1 | 15 | 13.2964 | 0 |
| Daily, battery only, 4.7 kW | 14.1 | 4.7 | 3.9 | 3.9 | 0 |
| Daily, 10 kW solar, 4.7 kW | 2.4 | 0.8 | 15.6 | 9.3964 | 0 |
| Weekend, battery only, 1 kW | 4 | 0 | 31.5789 | 11 | 0 |
| Weekend, battery only, 4.7 kW | 18.8 | 0 | 17.2 | 0 | 3.8 |
| Weekend, 10 kW solar, 4.7 kW | 3.2 | 0 | 26.8 | 9.3964 | 0 |

- **Battery alone.** At **3.75 kW** for four hours the home uses all 15 kWh on Saturday. Just below that threshold each 0.01 kW reduction releases 0.04 kWh for the battery. Charging earlier could move heating into the second price. It cannot create more first-tier energy. At 1 kW the weekend window has 32 kWh of connection room, but only 30 ÷ 0.95 kWh fits above reserve and only 11 kWh is left in the first tier.
- **With solar.** June production of 19.5 kWh gives 3.9 kW during each heating hour. The home imports 0.8 kW and puts 3.9 kWh of other solar into storage. Each window can cover the remaining 12 ÷ 0.95² − 3.9 ≈ **9.3964 kWh**. Less sun can reverse that result. The example keeps the hour with morning surplus clear of simultaneous grid charging.
- **Conditions.** The ceiling allows for inverter use, connection headroom and storage room after the planned solar charge. Useful input also respects later demand and a charging veto. No paid top-up, chronological allocation, outage promise or saving is inferred. For these two shapes the [national sample](../discovery/national.md#next-comparison-decision) supplies no matching record on another network.

## Seasonal AEST charging

**A battery-only home could get 6.81 kWh back later by following the four-hour window, or 3.52 kWh with one fixed Adelaide timer.** With 10 kW of solar, the shorter timer can cover the whole useful refill in June and July. In May and August it misses the only useful half-hour. These are independent examples on the [same household assumptions](#which-limit-matters). They assume a fresh general-use allowance, household imports first and permission still unknown.

### When to change the timer

All eight [seasonal records](seasonal.ts) use fixed AEST. Their seasons start on the first of the month. Adelaide changes clocks on different dates. Start the year at **11:30–15:30 local**. The [portable tests](../../test/seasonal.test.ts) check UTC instants and Adelaide hours on both sides of each change. Times here exclude the end.

| 2027 dates | Active AEST window | Adelaide timer | Heating outside |
| --- | --- | --- | --- |
| 1 January–3 April | 11:00–15:00 | 11:30–15:30 | 11:00–11:30 |
| 4–30 April | 11:00–15:00 | 10:30–14:30 | 14:30–15:00 |
| 1 May–30 September | 12:00–16:00 | 11:30–15:30 | 11:00–11:30 |
| 1–2 October | 11:00–15:00 | 10:30–14:30 | 14:30–15:00 |
| 3 October–31 December | 11:00–15:00 | 11:30–15:30 | 11:00–11:30 |

A fixed **11:30–14:30** timer fits both windows. Leaving a four-hour local timer unchanged would put one hour outside the listed zero tier when the window moves. The example avoids those purchases. It holds the 11:00–15:00 load at 4.7 kW even on the summer test dates to isolate the timing effect. The lighter case uses 1 kW. Neither is a forecast.

### How much can the battery use?

With no solar, **16.45 kWh** of heating falls inside either window and **2.35 kWh** outside. At the 6 kW connection limit, the charger can take 1.3 kW for 3½ hours and 6 kW for the remaining half-hour. That gives **7.55 kWh** of input and uses the last of the 24 kWh tier. With the shorter timer the house still takes 16.45 kWh from the tier, leaving 3.65 kWh unused after charging. At 1 kW of demand the later 12 kWh load limits useful input to about 13.2964 kWh with either full window.

| 4.7 kW load · AC kWh per example day | Follow window | Fixed three hours | Delivered from grid refill, adjusted / fixed |
| --- | ---: | ---: | ---: |
| Battery only | 7.55 | 3.9 | 6.813875 / 3.51975 |
| With solar, May or August | 3 | 0 | 2.7075 / 0 |
| With solar, June | 9.3964 | 9.3964 | 8.48025 / 8.48025 |
| With solar, July | 8.9964 | 8.9964 | 8.11925 / 8.11925 |
| With solar, April or September | 0 | 0 | 0 / 0 |

The [monthly calculation](../../src/home/midday.ts) uses 95% efficiency each way. It reserves surplus solar for later demand and avoids grid charging while there is surplus generation. In May and August only **15:00–15:30** remains for the grid refill. In June, solar supplies 3.9 kW during heating and provides another 3.9 kWh for storage. The home imports 2.8 kWh in the window and 0.4 kWh outside. Three hours already allow 15.6 kWh of grid input against a need of just 12 ÷ 0.95² − 3.9 ≈ 9.3964 kWh. Less sun or different load timing could change the value of adjusting the timer.

### Evidence and limits

- The eight ENGIE revisions are a subset of the 24 other import or combined records. They remain in that denominator. All eight require a smart meter and four specify home business customers only. Four list a separate controlled load. The calculation covers general use only. Eligibility needs confirmation on all eight.
- The two all-week first tiers each list 24 KWH and P1D. **Only the active season contributes.** Both descriptions and the terms support the AEST reading with inclusive EME end minutes. Neither the descriptions nor an incentive independently establishes a daily reset or battery access. Each second rate has an explicit KWH unit and no further volume. The replay preserves its decimal string without pricing any imports.
- **Overnight hold.** Under the [P3 starting-day convention](../../src/billing/schedule.ts), the October–April 23:00–05:59 band carries into 1 May, overlapping the new rate for six hours. On 1 October there is no carry from September, leaving a six-hour gap. Both start at midnight AEST. Check the retailer's rollover rule before pricing either day. The adjacent daytime bands join across 10:00–17:00 AEST on every sampled date.
- The study JSON keeps these twelve dates per record under `seasonal`, separate from `midday`. All eight support the physical and conditional examples. Together the independent checks now cover 48 of the 64 unmatched import records physically and 44 conditionally. No additions to the exact household, P7, permission or bill counts. The [national sample](../discovery/national.md#next-comparison-decision) contains no exact seasonal pair.
