# SA Power Networks · Winter heating and seasonal timers

[26 December 2026 study](study.md) · Adelaide 5000 · [Replay and scope](study.md#reproduce-the-study)

A timer change can leave more room after heating. Keep the physical limit visible when contradictory terms prevent pricing.

## Winter charging after heating

**A household can run out of connection capacity long before it uses a 24 kWh tier.** With a battery alone, heating at 4.7 kW on a 6 kW connection leaves 1.3 kW for charging. Over three hours that gives **3.9 kWh in and 3.51975 kWh back** at 95% efficiency each way. The house takes 14.1 kWh. Even charging continuously leaves 6 kWh of the tier unreachable. A longer weekend window can leave less for the battery because the house uses the entire smaller tier.

The [private replay](midday.ts) asks a separate question about 40 of the 73 records without a recurring household example in the frozen study. It uses the [shared June calculation](../../src/home/midday.ts) and [portable checks](../../test/integration/audit/midday.test.ts). These results sit under `midday` in the study output. They add no catalogue entries, P7 studies, permissions, approvals, prices or bills.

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

The following audit tests the listed hours as a hypothesis across eight revisions. See the [SRE2 review](#engie-sre2-hours-review) before relying on any hours. The household comparison withholds the free split.

**A battery-only home could get 6.81 kWh back later by following the four-hour window, or 3.52 kWh with one fixed Adelaide timer.** With 10 kW of solar, the shorter timer can cover the whole useful refill in June and July. In May and August it misses the only useful half-hour. These are independent examples on the [same household assumptions](#which-limit-matters). They assume a fresh general-use allowance, household imports first and permission still unknown.

### When to change the timer

All eight [seasonal records](seasonal.ts) use fixed AEST. Their seasons start on the first of the month. Adelaide changes clocks on different dates. Start the year at **11:30–15:30 local**. The [portable tests](../../test/integration/audit/seasonal.test.ts) check UTC instants and Adelaide hours on both sides of each change. Times here exclude the end.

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
- The study JSON keeps these twelve dates per record under `seasonal`, separate from `midday`. All eight support the physical and conditional examples. Together the midday and seasonal checks cover 48 of the 64 unmatched import records physically and 44 conditionally. No additions to the exact household, P7, permission or bill counts. The [national sample](../discovery/national.md#next-comparison-decision) contains no exact seasonal pair.

### ENGIE SRE2 hours review

**Can the extra half-hour after heating be counted as free?** Leave it unpriced. Even the fixed timer begins outside the regulated period. Ask ENGIE which clock it bills on these exact references, whether the four-hour tier applies in addition to the local protection and how any earlier imports count towards the daily cap.

**Evidence review** · 28 December 2026, about two minutes including the initial projection probe. Both residential standing electricity listings matched every corresponding field in their pinned 26 December details, including SA Power Networks and 5000. The live [Energy Made Easy product data](https://www.aer.gov.au/energy-product-reference-data) at endpoint `engie` matched both list v1 entries after parsing and detail v3 responses byte for byte. Both start at `2026-07-02T00:00:00.000Z` with no listed end.

| Exact reference | Updated UTC | Separate controlled load |
| --- | --- | --- |
| ENG1118352SRE2@EME | 2026-07-01 23:13:19.116 | None listed |
| ENG1118351SRE2@EME | 2026-07-01 23:13:19.027 | Three undated time-of-use blocks |

Both list Types 4, 4a, 5 and 6. The explicit eligibility condition requires a remotely read smart meter. Confirm it even if the meter type appears in the list. The same-name ENG1118353SRE1 and ENG1118354SRE1 start 1 July and list only Types 4 and 4a. The four SOHO revisions add a home-business restriction. None of those six inherits this review.

Only the pricing model and separate blocks differ between the SRE2 contracts. The separate circuit lists peak, off-peak and Solar Sponge, each P1D with no start or end date. Solar Sponge lists 0.1267 AUD/kWh at 09:00–17:00 AEST. Leave that circuit out of the general-use comparison. Each general season has a single daily supply charge of 1.6368 AUD and four all-week bands. The zero bands list 24 KWH at 0.00 then 0.1787 AUD/kWh, P1D, 11:00–14:59 October–April and 12:00–15:59 May–September. The descriptions and billing terms agree on AEST. Neither contract lists an incentive explaining the extra time.

**Why the hold remains**

- [ENGIE’s Solar Sharer guide](https://engie.com.au/help-centre/understanding-the-solar-sharer-offer) identifies its regulated residential offer, smart meter and daily 24 kWh cap. It describes at least three hours but also says standard rates apply outside three hours. It does not identify these exact revisions or explain how it would bill the fourth hour.
- The [Code and determination](solar-sharer.md#regulated-solar-sharer-evidence) protect the first 24 kWh in the **12:00–15:00 local** period on a covered SAPN offer through 30 June 2027. The [joint compliance bulletin](https://www.aer.gov.au/system/files/2026-05/ACCC_AER%20joint%20compliance%20bulletin_%20Electricity%20Retail%20Code%20v2_1.pdf#page=7) confirms the clock. On 4–30 April the listed tier ends at 14:30, missing the last half-hour. When the listed hours surround 12:00–15:00, counting pre-noon use against a single 24 kWh balance could leave less than the protected quantity available at noon.
- Keep that regional minimum visible separately. The name, standing class and longer listing leave the conflict unresolved. Do not merge the hours, stack allowances, treat the excess rate as a price for disputed time or extend the determination into July. The [overnight hold](#evidence-and-limits) also remains. Recheck the complete listings, details, tariff terms and determination on refresh.

**Engineering** · At `11a24fa` both failed the single daily endpoint check. One new [dated timer comparison](../../src/home/dated.md#engie-seasonal-timers) now covers two references. It reuses the clock conversion and monthly charging calculation, separating the regional reference from verified membership. The [private builder](../../src/ingest/timer.ts) and [worker validation](../../src/home/catalogue.ts) check the two-season schedule and exact revision scope. The [portable pair](../../test/fixtures/offers/timer.ts) and [expanded replay](study.mjs) have separate full-detail review pins. The replay checks both solar timer options against the audit on all twelve dates, omitting its hypothetical allocation. [Independent household expectations](../../test/integration/offers/timer.test.ts) cover both clock changes, tariff changes, circuit choice and the charging veto. No new indicative split, permission or price. About two minutes through the initial expanded replay and a further two through tests and review, excluding handover and commit.

### ENGIE home business and meter variants

**Which timer can I use if I work from home?** Confirm the tariff and customer class first. [ENGIE’s guide](https://engie.com.au/help-centre/understanding-the-solar-sharer-offer) excludes business customers. The four SOHO listings are residential with an additional OTHER requirement restricting them to home businesses. Neither source settles whether a particular home business qualifies. Show both checks and withhold the split. The six added references give the same [physical limits](../../src/home/dated.md#engie-seasonal-timers) as the original pair.

**Checked 28 December 2026** · The [Energy Made Easy feed](https://www.aer.gov.au/energy-product-reference-data) ENGIE v1 page 3 and six v3 details matched the capture byte for byte. All six list residential standing electricity on SAPN including 5000 with a smart meter required. Dates below are UTC in 2026. Starts are at midnight with no listed end. The controlled version in each pair has three timed blocks separate from general use.

| General ID and update before @EME | Controlled ID and update | Start | Meters | Home business only |
| --- | --- | --- | --- | --- |
| ENG1118353SRE1 · 30 Jun 14:07:36.481 | ENG1118354SRE1 · 30 Jun 14:07:35.487 | 1 Jul | 4, 4a | No |
| ENG1118355SRE3 · 21 Sep 06:29:48.236 | ENG1118356SRE3 · 21 Sep 06:29:48.046 | 21 Sep | 4, 4a, 5, 6 | Yes |
| ENG1118357SRE2 · 21 Sep 06:29:48.338 | ENG1118358SRE2 · 21 Sep 06:29:48.340 | 21 Sep | 4, 4a | Yes |

Both descriptions, terms, seasons, P1D blocks and prices match the [prior schedule](#engie-sre2-hours-review). ENGIE still describes standard rates outside three hours. The [AER determination](solar-sharer.md#regulated-solar-sharer-evidence) fixes the SAPN reference at noon–3 pm local through 30 June 2027. No reconciliation of the four AEST hours, cap, battery access or overnight joins was found. Keep the regional reference independent and recheck on refresh.

**Upkeep** · About 30 seconds checking sources and roughly 80 seconds through verification, excluding documentation and commit. One extension to the [private access check](../../src/ingest/timer.ts), meter and SOHO validation, an optional restriction in the response and one invalid worker case. Each addition required exact dates, meters, circuit and access, [reduced data](../../test/fixtures/offers/timer.ts), both review pins, replay selection and [independent expectations](../../test/integration/offers/timer.test.ts). No new routing, clock conversion or charging arithmetic. [Expanded replay](study.mjs) checks all 96 dates across eight references.
