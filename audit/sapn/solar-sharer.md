# SA Power Networks · Solar Sharer allowances and resets

[26 December 2026 study](study.md) · Adelaide 5000 · [Replay and scope](study.md#reproduce-the-study)

Verify [membership and dates](#regulated-solar-sharer-evidence) before applying a daily minimum. Preserve better verified retailer benefits and separate controlled circuits.

## Worked Dodo Solar Sharer revisions

**Both Dodo Solar Sharer versions give an indicative $2.26 winter day for general use.** In the [Balanced example](../../src/home/recurring.md#dodo-solar-sharer), a 6 kW connection can draw at most 18 kWh in the free period. The [verified minimum](#regulated-solar-sharer-evidence) covers that even where the listing omits a volume. The separate controlled-load circuit still needs its own consumption estimate. Both versions give $1.41 on the sunny day.

Checked 27 December 2026. The current [Energy Made Easy product data](https://www.aer.gov.au/energy-product-reference-data) for endpoint `dodo` matched both 26 December list entries field for field and both detail responses byte for byte. Use list version 1 and detail version 3 with the full IDs below. The [private replay](study.mjs) pins the response digests independently of the [portable examples](../../test/fixtures/offers/dodo.ts). Keep the original responses private.

| SA Power Networks residential standing offer | Updated UTC | Effective from UTC, no listed end | General-use noon tier, before uplift |
| --- | --- | --- | --- |
| DOD1110329SRE1@EME | 2026-06-30T14:07:35.996Z | 2026-07-01T00:00:00Z | 24 kWh daily, then $0.178756/kWh |
| DOD1212809SRE1@EME | 2026-10-20T02:44:24.439Z | 2026-10-20T00:00:00Z | Zero rate, volume and excess price absent |

Both contracts identify standing terms, Type 4 or 4a metering and a specific Solar Sharer free period in the general-use rate description. Each has a daily local schedule covering 12:00 through 14:59 inclusive. [Dodo's standing prices](https://www.dodo.com/price_var) effective 1 July 2026 confirm the SAPN Solar Sharer hours, daily 24 kWh threshold, opt-in requirement and continued controlled-load charges. Supply and the three paid general-use rates on each revision agree with the GST-inclusive table after the illustrative uplift and rounding. [Dodo's residential index](https://www.dodo.com/energy/price-fact-sheet-search?postcode=5000&customerType=res) links only the first base ID. The second revision has its own EME contract and a separate distributor-timed circuit at $0.20227/kWh before uplift from 1 July 2026 through 30 June 2027. Its offer starts in October.

Apply the [Code and AER determination](#regulated-solar-sharer-evidence) to general use on each verified revision. The [private builder](../../src/home/pilot.md#private-build) requires listing agreement and checks the class, network, pricing model and circuit. The [adapter](../../src/ingest/dodo.ts) then checks the reviewed digest. A changed capture needs a new review. The worker receives the decision separately from the listed quantity and excess price. In the replay, compare `household.solarSharer` with `freeImport` and `importBands`. The controlled version retains both nulls. Its first Wh of household use beyond the guarantee holds the day. Neither the other version's excess price nor the adjacent Solar Sponge band resolves it.

The [household tests](../../test/integration/offers/dodo.test.ts) use the Adelaide decision date for both seasonal examples. The minimum expires after 30 June 2027. Only the first revision has an independent listed tier. Fees, opt-in, smart meter configuration, network tariff, charging rights and retailer credit eligibility still need checking. The 1¢ direct solar credit has its own end date of 30 June 2027. No whole-home controlled-load annual amount, battery permission or trace bill follows.

## Consecutive winter days on AGL

**Yesterday’s use leaves today’s 24 kWh intact on AGL Solar Sharer.** The household and battery share the same general-use allowance from noon to 3 pm each day in Adelaide. On the two June heating days, a battery-only home can put 3.9 kWh into the charger each day and get about 7.04 kWh back in total.

### Regulated Solar Sharer evidence

Checked 27 December 2026. The owner accepted the daily allowance for the three South Australian AGL Solar Sharer standing offers below.

- [Electricity Retail Code, sections 11A and 18](https://www.legislation.gov.au/F2019L00530/2026-08-08/2026-08-08/text/original/epub/OEBPS/document_1/document_1.html) protects the first 24 kWh during each day's free period for the regulated offer. The [ACCC and AER bulletin, pages 6–7](https://www.aer.gov.au/system/files/2026-05/ACCC_AER%20joint%20compliance%20bulletin_%20Electricity%20Retail%20Code%20v2_1.pdf#page=7) explains that a retailer may also waive charges above this quantity. A minimum alone supplies no excess rate.
- The [AER 2026–27 determination, table 10.1](https://www.aer.gov.au/system/files/2026-05/AER%20-%20Final%20determination%20-%20Default%20market%20offer%202026%E2%80%9327.pdf#page=102) sets **12:00–15:00** for SA Power Networks and **11:00–14:00** for Ausgrid, Endeavour Energy, Essential Energy and Energex. Use local wall time at the premises throughout daylight saving. The [shared rule](../../src/home/solar-sharer.ts) covers 1 July 2026 through 30 June 2027. Check the next determination before extending it.
- [AGL's Solar Sharer terms and FAQ](https://www.agl.com.au/residential/energy/solar-sharer-offer?cidi=AGL-B1004591) confirm the daily quantity, SA hours, controlled-load exclusion and charges above 24 kWh. AGL distinguishes this regulated standing offer from Three for Free, its separate market offer.
- All three archived Solar Sharer incentives describe a daily limit. Their structured import fields explicitly contain P1Y. The [CDR time-of-use schema](https://consumerdatastandardsaustralia.github.io/standards/#energyplantariffperiodv2) also defaults an absent period to P1Y. We do not know how the discrepancy arose. Keep the captured value for audit. The earlier experiment with a balance shared between days survives only as a synthetic regression test.

The [reviewed list](solar-sharer.ts) binds these three AGL residential electricity standing offers to endpoint, ID, update time, response digest and network. It uses the verified local archive. A changed revision needs a new match. The [comparison](resets.ts) checks both local days and preserves the source conflict separately from the effective rule. A matching title, noon rate or standing status alone establishes no membership.

### Which records support a daily reset?

All six archived revisions list a zero first tier of 24 kWh from **12:00 through 14:59 LOCAL** every day. The [offline check](resets.ts) confirms that including the last minute joins all general-use bands on Saturday 12 and Sunday 13 June 2027. Both complete Adelaide days fall inside the listed revision dates. The two families differ in the period attached to the import tier.

| Archived AGL plan | General use only | With single-rate controlled load | With timed controlled load | Import period | Excess AUD/kWh |
| --- | --- | --- | --- | --- | ---: |
| Three for Free | AGL1175228MRE2 | AGL1175234MRE3 | AGL1175233MRE2 | P1D | 0.1787 |
| Solar Sharer Offer | AGL1123054SRE3 | AGL1175154SRE3 | AGL1175153SRE3 | P1Y | 0.178756 |

IDs omit the common `@EME` suffix. Each family has one version with no separate circuit, one with a single controlled-load block and one with three timed blocks. All six list Type 4 or 4a metering and need confirmation of the network tariff. The examples assume general use only, with no separate load drawing on connection headroom. The second import rate has an explicit KWH unit and no further volume. No price is applied.

- **Three for Free** has matching daily wording and P1D. The incentive keeps controlled-load charges separate. The [original product-page review](../sample.md) found 11:00–14:00 against the listed noon start on **AGL1175228MRE2**. Keep that revision's [hours hold](../../src/offer.ts) and show only the physical question there. The other two get a conditional daily split. The earlier review does not establish a timer for either.
- **Solar Sharer Offer** renews the 24 kWh allowance daily on all three revisions. The incentive rounds the excess rate to 17.88¢. Preserve the full decimal alongside the original period.
- **Exports** remain separate. All three Three for Free versions list 15¢/kWh from 17:00 to 21:00 and zero outside, with dates from 1 October 2026 through 31 December 9999. Keep the two entries and their own P1Y fields. Their interaction and eligibility for stored energy need checking. Solar Sharer lists a flat zero on the general-use version. Its other two versions have no captured export band. Missing export evidence cannot supply a zero rate. The supplementary Battery Rewards quote plays no part.

### What can the household use each day?

Use the [same June assumptions](charging.md#which-limit-matters) on both days. Heating runs at 4.7 kW from 11:00 to 15:00. Reserve the house's in-window imports before charging. The allowance counts full AC grid input before losses. Outside-window imports and solar charging consume none of it. The example assumes no paid refill or battery sale. Permission remains unknown.

| Home | Heating imports in window per day | Grid refill on Saturday | Grid refill on Sunday | Unused per day | Delivered later from both grid refills |
| --- | ---: | ---: | ---: | ---: | ---: |
| Battery only | 14.1 | 3.9 | 3.9 | 6 | 7.0395 |
| With 10 kW solar | 2.4 | 9.3964 | 9.3964 | 12.2036 | 16.9605 |

All quantities are AC kWh. Without solar the 6 kW connection limits charging to 1.3 kW after heating. With solar, 3.9 kWh of other generation goes into the battery each day. The remaining useful grid refill is 12 ÷ 0.95² − 3.9 ≈ 9.3964 kWh. The household uses that energy in the evening and overnight. Each new window starts with 24 kWh regardless of yesterday’s use.

The study's `resets` section has six physical examples and five daily splits. Three source discrepancies are resolved by the regulated rule. One Three for Free revision retains the hours hold. The [study checks](../../test/integration/audit/resets.test.ts) and [household tests](../../src/home/midday.test.ts) cover scope drift, missing evidence, charging vetoes and exact arithmetic. Before the [missing-volume review](#zero-tiers-without-a-listed-volume), 54 of 64 unmatched imports had physical examples and 49 had conditional splits. Conflicting hours hold the split on five records. The earlier [national archive](../discovery/national.md) has only seven matching single noon tiers, all P1D without timed exports. No changes to P7, exact household coverage, permissions or bills.

## Zero tiers without a listed volume

**An extra hour can matter more than an extra 4 kWh of allowance.** With 5 kW of solar on the June heating day, starting at 11 am lets the household cover all 12 kWh of later demand. Starting at noon leaves about 1.44 kWh to find elsewhere, even with 6 kWh of the daily allowance unused. With 10 kW of solar either window covers the refill. The earlier start still covers another 0.8 kWh of heating imports.

### Which revisions are regulated?

Checked 27 December 2026 against the private 26 December listings and details. **Three of seven** are residential Solar Sharer standing offers. The [AER describes the opt-in standing class](https://www.aer.gov.au/industry/retail/default-market-offer). The [Code and determination](#regulated-solar-sharer-evidence) establish the daily minimum and SA local hours for 2026–27. Both retailers confirm 24 kWh daily. The four market offers have their own terms.

| SA Power Networks revision at EME | Effective from (UTC date) | Class | Separate controlled load listed | General-use evidence |
| --- | --- | --- | --- | --- |
| OVO1110158SRE3 | 1 July 2026 | Solar Sharer standing | No | 24 kWh daily, noon–15:00 |
| OVO1110157SRE3 | 1 July 2026 | Solar Sharer standing | Yes, dates expired | 24 kWh daily, noon–15:00 |
| ORI1139976SRE4 | 1 October 2026 | Solar Sharer standing | No | 24 kWh daily, noon–15:00 |
| ORI1202136MRE1 | 2 October 2026 | Battery Charge market | No | 28 kWh daily, 11:00–15:00 |
| ORI1202137MRE2 | 27 October 2026 | Battery Charge market | Yes | 28 kWh daily, 11:00–15:00 |
| ENG1230062MRE1 | 16 December 2026 | Battery Set & Forget Extra market | No | Monthly allowance, retailer control |
| ENG1230061MRE1 | 16 December 2026 | Battery Set & Forget Extra market | Yes, timed | Monthly allowance, retailer control |

All seven lack a listed end date. The [standing reviews](solar-sharer.ts) and [market reviews](volume.ts) use [one exact match](revision.ts) including endpoint, full ID with `@EME`, timestamp, digest, offer class and geography. Public product pages corroborate the terms. The archive fixes the version. Changed bytes need a new review. The [replay](study.mjs) retains each original zero rate, null volume, period, clock and circuit count. The separate `volume` result reports the decision. The seven exclude the worked Dodo and Free 4 versions.

- **OVO** · [OVO pricing](https://www.ovoenergy.com.au/pricing) identifies both standing versions, linking to [general](https://www.energymadeeasy.gov.au/plan?id=OVO1110158SRE) and [CL1](https://www.energymadeeasy.gov.au/plan?id=OVO1110157SRE) by base ID. The [Solar Sharer FAQ](https://helpdesk.ovoenergy.com.au/HelpCentre/s/article/What-is-Solar-Sharer-20260930) confirms the smart meter requirement, SA hours and daily quantity. Both P1D bands omit an excess price. OVO warns of potential charges above the allowance. Leave the rate unknown. The nearby Solar Sponge rate and the regulatory ceiling cannot supply it. CL1 ends on 30 June 2024 in the capture. Keep that circuit outside the example and check the meter even though the listings include Type 5.
- **Origin Standing** · The captured terms identify a regulated contract, daily quantity, separate supply and controlled-load charges, and Solar Soak for excess. [Origin's SA schedule](https://www.originenergy.com.au/electricity-gas/plans/origin-standing-solar-sharer/) confirms the local clock, cap and smart meter requirement. The unique Solar Soak band gives **0.17875 AUD/kWh** in the source. Preserve P1Y on the zero band without treating it as a shared annual quantity.
- **Origin Battery Charge** · Both captured contracts describe a fresh daily allowance despite the P1Y band. [Origin confirms the four hours, 28 kWh and overnight excess basis](https://www.originenergy.com.au/solar/battery-plans/origin-battery-charge/). The single off-peak band named Overnight lists **0.4627273 AUD/kWh**. Supply and controlled load remain separate. Check smart metering, eligible network tariff, net-metered solar and government feed-in status. Scheduling and [tariff changes](https://www.originenergy.com.au/terms-and-conditions/origin-battery-charge-terms-and-conditions/) matter. Retain the separate 18:00–21:00 export evidence. Both captures mention averaging the 10 kWh daily peak limit over the billing period. Their 3¢ outside wording conflicts with the 2¢ structured rate. No export earnings follow from this import study.
- **ENGIE** · Three zero bands cover the full AEST day on each version. [ENGIE describes a weekly subscription](https://engie.com.au/residential/energy-efficiency/set-and-forget) with monthly grid use and carry-forward. [Special conditions 2, 4 and 6](https://engie.com.au/set-and-forget-special-conditions) require VPP registration and retailer control, count VPP grid charging, specify a 20% fair-use buffer and clear carry-forward at the anniversary. Check the applicable subscription, balance, equipment, connectivity, export capability and reserve with the household. The listing, product page and special conditions give different inverter ranges. Leave eligibility open. No independent daily timer or split follows from the zero bands. The pilot screen describes the archived fields alone.

### What does the earlier hour buy?

Use [the same 6 kW connection and 32 kWh battery](charging.md#which-limit-matters) on 12 June 2027 with 4.7 kW heating. Both examples have solar because Battery Charge specifies net metering. Check a complete tariff day with inclusive EME ends, including the previous day's carry for an overnight band. Use local time for the five daily windows. Reserve general-use house imports first. Assume a configurable charger for this comparison only. Permission, consent, meter eligibility and any separate circuit remain unresolved.

| Solar | Daily window | Heating inside / outside | Physical grid refill ceiling | Useful grid refill | Delivered later from grid refill |
| --- | --- | ---: | ---: | ---: | ---: |
| 10 kW | Noon–15:00 | 2.4 / 0.8 | 15.6 | 9.3964 | 8.48025 |
| 10 kW | 11:00–15:00 | 3.2 / 0 | 20.8 | 9.3964 | 8.48025 |
| 5 kW | Noon–15:00 | 8.25 / 2.75 | 9.75 | 9.75 | 8.799375 |
| 5 kW | 11:00–15:00 | 11 / 0 | 13 | 11.3464 | 10.240125 |

All energy is AC kWh. At 5 kW solar, 1.95 kW of generation reduces heating imports to 2.75 kW, leaving 3.25 kW for the charger. Another 1.95 kWh goes into storage from solar outside the heating hours. The useful grid target is 12 ÷ 0.95² − 1.95 ≈ 11.3464 kWh. Three hours fall short. Four suffice. Even a 24 kWh tier would cover the four-hour example. No excess price is applied.

[Portable tests](../../test/integration/audit/volume.test.ts) cover the new decisions. Before the [Amber check](study.md#amber-solar-sharer-and-winter-charging), **59** of **64** unmatched imports had independent physical examples and **54** had conditional splits. Five have conflicting hours, two require a managed monthly comparison and the other three (Amber and two Flow Power) retain pilot exclusions. All seven reviewed here still need confirmation. No new catalogue versions, confirmed permissions or bills.
