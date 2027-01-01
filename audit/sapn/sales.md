# SA Power Networks · Sale timing and competing uses of solar

[26 December 2026 study](study.md) · Adelaide 5000 · [Replay and scope](study.md#reproduce-the-study)

Compare direct and stored exports separately. A linked refill can free solar for one sale only.

## EASYEV sale timing

**Sell at 4 pm if the kWh is already spare.** [Both market revisions](#evidence-for-the-nine-revisions) list 2¢/kWh from 16:00 through 22:59 every day, Adelaide local time. On 12 January and 12 June 2027, 1 kWh directly earns 2¢ and 0.9025 kWh at 20:30 earns 1.805¢. This [household example](../../src/home/dated.md#globird-easyev) needs no price before 16:00. Keep the 960 missing minutes separate from the listed 23:00–23:59 zero. Both P1Y bands omit dates and volumes. Assume the listed rate for this sale within the revision. The [noon sensitivity](#when-to-sell-spare-solar) remains audit-only.

**Checked 28 December 2026** · The [Energy Made Easy feed](https://www.aer.gov.au/energy-product-reference-data) GloBird v1 listing page and both v3 details matched the 26 December capture byte for byte. Both listings and details cover postcode 5000, SA Power Networks, residential market electricity from 30 November 2026 at 00:00 UTC with no listed end. Both list variable rates and Type 4 only.

| Exact ID | Updated UTC, 29 November 2026 | Circuit |
| --- | --- | --- |
| [GLO1221660MRE1@EME](https://www.energymadeeasy.gov.au/plan?id=GLO1221660MRE1&postcode=5000) | 14:05:28.705 | Time of use |
| [GLO1221661MRE1@EME](https://www.energymadeeasy.gov.au/plan?id=GLO1221661MRE1&postcode=5000) | 14:05:28.708 | Time of use plus one separate P1M single rate at $0.26/kWh |

[GloBird](https://www.globirdenergy.com.au/energy-saver/easy-ev/) requires residential access and ownership or regular use of an EV. Both EME contracts require an eligible smart meter and EV charging at the property in `terms`, with no eligibility array. Check both, any fees and export permissions. The listed 8¢ import incentive excludes controlled load. It gives no export price, allowance or battery access.

**Upkeep** · About 40 seconds for source review and roughly 2½ minutes for implementation and verification, excluding handover and commit. Reused the [two private detail reviews](surplus.ts), [sale arithmetic](../../src/home/surplus.ts), vetoes and hardware limits. Added one [projection](../../src/ingest/easyev.ts), strict worker schema, local schedule and checks on the existing surplus route and an invalid worker case. Each circuit needed an exact pin, [reduced input](../../test/fixtures/offers/easyev.ts) and review, selection and [independent expectations](../../test/integration/offers/easyev.test.ts). The second adds a circuit choice with the same action. Recheck the full details and retailer eligibility on refresh. Changed terms stop admission. The [expanded replay](study.mjs) checks all three sale references against the independent schedule audit.

## Linked sale reviews

**Checked 28 December 2026** · The [EME feed](https://www.aer.gov.au/energy-product-reference-data) v1 page 1 for AGL and Origin (1,000 and 950 page sizes) and all five v3 details matched the 26 December capture byte for byte. Each [exact review](combined.ts) covers residential market electricity on SA Power Networks including 5000, Type 4 and 4a, local time and no listed end. All starts below are midnight UTC. Retain the [original study](#free-charging-or-keeping-solar-for-evening-exports) separately from the [household implementation](../../src/home/dated.md#keeping-or-selling-morning-solar).

| ID before @EME | Updated UTC on start date | Start | Separate circuit |
| --- | --- | --- | --- |
| AGL1175228MRE2 | 04:45:24.881 | 9 Dec 2026 | None |
| AGL1175233MRE2 | 04:45:16.513 | 9 Dec 2026 | Three timed blocks |
| AGL1175234MRE3 | 04:45:16.263 | 9 Dec 2026 | Single rate |
| ORI1202136MRE1 | 05:24:00.017 | 2 Oct 2026 | None |
| ORI1202137MRE2 | 02:10:50.030 | 27 Oct 2026 | Single rate |

**AGL** · [SA guidance](https://www.agl.com.au/discover/home/renters-guide-to-free-elec) separates noon–3 pm in SA from 11 am–2 pm elsewhere. All three schedules and incentives agree on noon. The [product page](https://www.agl.com.au/residential/energy/compare-plans/three-free-plan?cide=dis-C1006139) still illustrates 11 am–2 pm including for battery charging. Neither page identifies the general revision, so preserve [its existing hold](../../src/offer.ts). The controlled references use the listed 24 kWh P1D conditionally. Leave the separate circuit idle and unpriced. One second span in each of two timed blocks lacks its own day list. No circuit schedule follows. Both all-week P1Y export bands run 1 October 2026 through 31 December 9999. Check qualifying solar equipment and the [SA per-phase limit](https://www.agl.com.au/content/dam/digital/agl/documents/terms-and-conditions/energy/agl-solar-feed-in-terms-nsw-qld-sa-010726.pdf#page=4) separately from any household kW setting.

**Origin** · Rechecked the [28 kWh allowance](solar-sharer.md#zero-tiers-without-a-listed-volume), the [retailer’s charging and export guidance](https://www.originenergy.com.au/solar/battery-plans/origin-battery-charge/) and [SA terms](https://www.originenergy.com.au/terms-and-conditions/origin-battery-charge-terms-and-conditions/). The undated P1Y feed lists 11¢ at 18:00–21:00. Its wording averages the peak limit over the bill. The generic standard rate after 10 kWh resolves neither the 2¢ versus 3¢ discrepancy nor the actual excess price. Keep both readings and the 3¢ excess hypothesis. Confirm eligibility without solar. Check all three OTHER restrictions and separate export scheduling on refresh.

**Upkeep** · About a minute checking sources, then roughly three minutes implementing and verifying the shared decision, excluding documentation and commit. Added one [market projection](../../src/ingest/linked.ts), a strict schema with two price patterns, a shared dated response, two worker rejection cases and replay comparisons. Reused the June allocation and one-kWh arithmetic. Each revision required one scope and circuit entry, a full-detail pin from the independent register, a [reduced input](../../test/fixtures/offers/linked.ts) and review, selection and [independent expectations](../../test/integration/offers/linked.test.ts). Recheck the exact details, retailer hours, eligibility, export prices and allowance wording after refresh. Product guidance leaves all site rights unknown.

## Flow sale reviews

**What is the next export worth on an existing plan?** [The household comparison](../../src/home/recurring.md#flow-sale-comparisons) tests three balances on 12 January and 12 June 2027. After the first 15 kWh of qualifying exports per day, Happy Hour and Plus both give 9.025¢ for 0.9025 kWh. The higher Plus price matters only while a balance remains. These eight examples preserve the earlier exclusions. No linked charging or import price follows.

**Checked 28 December 2026** · The [Energy Made Easy feed](https://www.aer.gov.au/energy-product-reference-data) Flow Power v1 page 1 and eight v3 details matched the 26 December archive byte for byte. Each is residential market electricity on SAPN including 5000, with no controlled load. All end at 00:00 UTC on 31 July 2027. Starts below are midnight UTC. Use the complete IDs, updates and digests in the [six export reviews](surplus.ts) and [two combined reviews](combined.ts).

| Offer | Single rate before @EME | Time of use before @EME | Start | Pilot exclusion |
| --- | --- | --- | --- | --- |
| Happy Hour | FP11199031MRE2 | FP11199034MRE2 | 25 Nov 2026 | Type 0 |
| Happy Hour EV | FP11199061MRE2 | FP11199062MRE2 | 25 Nov 2026 | Market exposure |
| Happy Hour Plus | FP11215332MRE1 | FP11215331MRE1 | 4 Nov 2026 | Type 0 |
| 4Free | — | FP11199364MRE1 | 1 Oct 2026 | Type 0 |
| 4Free EV | — | FP11199377MRE1 | 1 Oct 2026 | Market exposure |

**Enrolment and metering** · Rechecked the [SA index](https://flowpower.com.au/residential/pricing/sa-energy-fact-sheets/), both [exact Plus sheets](#evidence-for-the-nine-revisions) and [trial terms](https://flowpower.com.au/residential/battery-happy-hour/). Keep the closure on both ordinary Happy Hour variants. The Plus sheets include smart meters despite Type 0. Retain the historical exclusion. Both future examples assume joining by 31 December 2026 and scheduling stored solar yourself. Check the two-way network tariff and any charges. The generic pricing model does not settle the exact purchase price. The [EV review](revisions.md#flow-access-review) applies independently to all three Type 4 listings with adjusted purchases.

**Two overlapping prices** · All eight list P1D on the first 15 kWh, zero outside the evening window and a second price during the same four hours. The ordinary non-EV Happy Hour and Plus pairs list P1Y on the second and outside bands. The other four list P1D throughout. Use the reviewed successive prices for this sale only. The [4Free guidance](https://flowpower.com.au/residential/flow-power-4free/) describes separate hourly credits without carry. Neither listed zero import tier is verified for a linked refill. Recheck all eight details, eligibility, enrolment, balances and trial terms after refresh.

**Upkeep** · About 50 seconds on live sources and archive review and about three minutes implementing and verifying, excluding documentation and commit. Added one [projection](../../src/ingest/flow-sale.ts), strict worker validation, a [dated sale result](../../src/home/flow-sale.ts), two worker rejection cases and a four-home expanded replay. Shared existing EV checks, 4Free limits, storage vetoes and one-kWh arithmetic. Each revision needed one [scope and product record](../../src/home/access.ts), one [reduced input and pin](../../test/fixtures/offers/flow.ts), an existing independent archive review, selection and [independent expectations](../../test/integration/offers/flow-sale.test.ts). No recurring price changes.

## Free charging or keeping solar for evening exports

**Can free charging release a morning solar kWh for sale without leaving the home short?** On 12 June 2027 in Adelaide, four of the seven unmatched records with both features support that conditional comparison. With half the panels, only the two Origin versions do. With a smaller battery, selling directly can still work when waiting cannot.

Use the [June heating day](../../src/home/midday.ts), 10 kW solar, 32 kWh usable, a protected 2 kWh, 6 kW import limit and 10 kW inverter and export limit. Start at reserve. The home uses 4.7 kW from 11:00 to 15:00. Keep 8 kWh for 16:00–20:00 and 4 kWh for midnight–04:00. At 95% efficiency each way the battery needs 12 ÷ 0.95² ≈ 13.2964 kWh of AC input for those loads. The house takes its share of the free general-use tier first. Assume separate controlled-load charges and no paid top-up.

| Alternative for the same day | Morning solar for later home use | Free grid charging for later home use | Solar exported |
| --- | ---: | ---: | --- |
| Keep all solar for the home | 3.9 kWh | 9.3964 kWh | None |
| Sell directly | 2.9 kWh | 10.3964 kWh | 1 kWh during 09:00–11:00 |
| Keep that kWh for the evening | 2.9 kWh | 10.3964 kWh | 0.9025 kWh during 20:30–21:00 |

The last route stores one additional solar kWh at the charger. No grid energy is sold. All three routes leave the same reserve after the night. This is a marginal test of scheduling and energy origin, independent of the usual preset sale fraction. It assumes the inverter can schedule the actions and the retailer accepts the origin accounting. Confirm grid charging, export limits, metering, eligibility and direct and stored-solar rights separately. A mixed battery alone cannot prove origin. No credits here include wear or establish a bill.

- **5 kW solar, 32 kWh usable** · The morning produces 1.95 kWh. After heating, 3.25 kW of grid capacity remains. Three hours allow 9.75 kWh. Even keeping all the solar leaves 1.44075 kWh of later use uncovered. Four hours allow 13 kWh, enough for the 12.3464 kWh refill after diverting one kWh. On Origin the house and battery then share 11 + 12.3464 kWh of the 28 kWh allowance.
- **10 kW solar, 15 kWh usable** · Direct sale needs 2 + 12 ÷ 0.95 ≈ 14.632 kWh of capacity. Waiting requires another 0.95 kWh stored before discharge. Preserve reserve and consider direct sale only. A zero direct rate gives no extra credit for taking the additional grid kWh.

### What changes the credit

Assume the kWh is already spare if the charging example is held. These are alternative credits for that one kWh. Compare the evening credit after losses with the forgone morning credit. Use the remaining qualifying export balance after all other sales, including any eligible direct solar. An unknown balance leaves a set of scenarios.

| Earlier qualifying sales | Morning credit | Evening credit | Change from waiting |
| --- | ---: | ---: | ---: |
| AGL Three for Free, quoted rate for this sale only | 0¢ | 13.5375¢ | +13.5375¢ |
| Origin Battery Charge, 1 kWh of peak allowance left | 2¢ or 3¢ | 9.9275¢ | +7.9275¢ or +6.9275¢ |
| Origin, 0.5 kWh left | 2¢ or 3¢ | 6.7075¢ | +4.7075¢ or +3.7075¢ |
| Origin, exhausted | 2¢ or 3¢ | 2.7075¢ | +0.7075¢ or −0.2925¢ |
| Flow 4Free, unused 15 kWh tier | 0¢ | 18.05¢ | +18.05¢ |
| Flow, 14.5 kWh sold | 0¢ | 12.0125¢ | +12.0125¢ |
| Flow, 15 kWh sold | 0¢ | 4.5125¢ | +4.5125¢ |

### Evidence for the seven revisions

Checked 27 December 2026 against the seven public Energy Made Easy listings below at the study postcode. The [adapter](combined.ts) requires the archived SA Power Networks residential market revision, endpoint, update time and digest. The [schedule check](surplus.ts) uses local time, inclusive source ends, the previous day's overnight band and the full June date. Keep the original fields and holds.

- **AGL Three for Free** · [AGL1175228MRE2](https://www.energymadeeasy.gov.au/plan?id=AGL1175228MRE2&postcode=5000), [AGL1175233MRE2](https://www.energymadeeasy.gov.au/plan?id=AGL1175233MRE2&postcode=5000) and [AGL1175234MRE3](https://www.energymadeeasy.gov.au/plan?id=AGL1175234MRE3&postcode=5000). All list noon–15:00, 24 kWh daily and 15¢/kWh at 17:00–21:00. [AGL's SA guidance](https://www.agl.com.au/discover/home/renters-guide-to-free-elec) supports noon while the [product page](https://www.agl.com.au/residential/energy/compare-plans/three-free-plan?cide=dis-C1006139) shows 11:00–14:00. Preserve the [existing hold](solar-sharer.md#consecutive-winter-days-on-agl) on the first revision. The other two use noon conditionally. Check the [SA feed-in terms, section 1](https://www.agl.com.au/content/dam/digital/agl/documents/terms-and-conditions/energy/agl-solar-feed-in-terms-nsw-qld-sa-010726.pdf#page=4) including the qualifying generator and 10 kVA per phase inverter or export limit. An example in kW cannot establish compliance.
- **Origin Battery Charge** · [ORI1202136MRE1](https://www.energymadeeasy.gov.au/plan?id=ORI1202136MRE1&postcode=5000) and [ORI1202137MRE2](https://www.energymadeeasy.gov.au/plan?id=ORI1202137MRE2&postcode=5000). Use the [reviewed 11:00–15:00 import allowance](solar-sharer.md#zero-tiers-without-a-listed-volume). [Origin](https://www.originenergy.com.au/solar/battery-plans/origin-battery-charge/) describes 11¢/kWh from 18:00–21:00 and a standard rate after 10 kWh. The exact listings average 10 kWh per day over the bill. Assume a remaining **billing-period** balance without a midnight reset. Both show 2¢ outside in the rate field but 3¢ for outside and excess in the description. Use 3¢ for excess only as a hypothesis. Once the peak balance runs out, the disputed direct rate reverses the choice. Verify both rates and the balance before scheduling. [Battery exports](https://www.originenergy.com.au/terms-and-conditions/origin-battery-charge-terms-and-conditions/) need their own setup even if automatic charging is enabled.
- **Flow 4Free** · [FP11199364MRE1](https://www.energymadeeasy.gov.au/plan?id=FP11199364MRE1&postcode=5000) retains the Type 0 meter exclusion and unresolved imports. [FP11199377MRE1](https://www.energymadeeasy.gov.au/plan?id=FP11199377MRE1&postcode=5000) requires an EV, solar, battery and smart meter. Its adjusted imports trigger the pilot market veto. Both zero tiers need verification. [Flow](https://flowpower.com.au/residential/flow-power-4free/) describes separate 8 kWh hourly credits from 11:00–15:00, no carry and a 32 kWh total. Keep purchases unpriced. For 17:30–21:30 use the first 15 kWh at 20¢/kWh then 5¢, with zero outside. The overlapping bands share one daily tier. The [SA index](https://flowpower.com.au/residential/pricing/sa-energy-fact-sheets/) links other IDs. No meter correction or sign-up conclusion follows.

The [evidence tests](../../test/integration/audit/combined.test.ts), [household tests](../../src/home/midday.test.ts) and worker cover the alternative flows and credits. Inspect `combined.samples` for the two solar sizes and smaller battery and `combined.exportOnly` for the independent price cases. Five of these seven records already appear under `resets` or `volume`. The two Flow exclusions remain outside the charging examples. The seven complete the **16 unmatched timed exports** alongside the [nine below](#when-to-sell-spare-solar). No additional catalogue entries, permissions or priced bills.

## When to sell spare solar

**At 4 pm in Adelaide, the answer changes with the clock.** With one spare kWh in the half hour starting at 16:00, the listed CovaU clock puts a January sale outside the 2¢ period. A June sale already earns 2¢. GloBird's 2¢ period includes that half hour on both days. A solar-only household needs actual surplus during the paying hours. Check late afternoon generation after household demand. The [standard example days](../../design/prototype.md#suggested-days) have no solar after 16:00, so this is a separate test for a home with later production.

**What would a battery change?** Compare selling that one AC kWh directly with exporting 0.9025 kWh at 20:30 after 95% efficiency each way. Assume room in the battery, sufficient inverter and connection capacity, household needs and reserve already covered, and both routes eligible for the quoted rates for this amount only. No grid refill. The difference is the change in feed-in credit before wear or any additional costs. It says nothing about the value of displacing household purchases or the total bill. If the battery cannot sell, only the direct column matters.

| Offer and number of revisions | Paying hours in Adelaide, end exclusive | Direct at 16:00 | Stored at 20:30 | Change from waiting |
| --- | --- | ---: | ---: | ---: |
| EVMax (1), January | 16:30–23:30 | 0¢ | 1.805¢ | +1.805¢ |
| Same EVMax, June | 15:30–22:30 | 2¢ | 1.805¢ | −0.195¢ |
| EASYEV (2) | 16:00–23:00 | 2¢ | 1.805¢ | −0.195¢ |
| Happy Hour (2) and Battery + Solar + EV (2), first tier available | 17:30–21:30 | 0¢ | 31.5875¢ | +31.5875¢ |
| Happy Hour Plus (2), first tier available | 17:30–21:30 | 0¢ | 36.1¢ | +36.1¢ |
| Same six Flow versions after 15 kWh of qualifying exports | 17:30–21:30 | 0¢ | 9.025¢ | +9.025¢ |

**Earlier exports can use the higher rate.** At 14.5 kWh already sold inside the window, only 0.5 kWh remains in the first tier. The other 0.4025 kWh earns 10¢/kWh. The resulting credit is 21.525¢ on Happy Hour or 24.025¢ on Plus. After 15 kWh the difference between the two rates disappears. Count each qualifying kWh once, including direct solar if it qualifies. A different balance, origin restriction or unconfirmed order can change the answer.

### Evidence for the nine revisions

Checked 27 December 2026. The links below are the exact Energy Made Easy listings viewed for postcode 5000. The [private adapter](surplus.ts) pins the archived SA Power Networks market revisions by endpoint, full ID including `@EME`, update time and response digest. It checks the inclusive end minute, all seven days, previous-day carry, absolute dates and Adelaide conversion on 12 January and 12 June 2027. The same CovaU detail is the sole export-only case among the [earlier thirteen](coverage.md). The seven other unmatched timed exports have zero import tiers too, comprising three AGL, two Origin and two Flow records. They stay outside these nine.

- **[CovaU EVMax](https://www.energymadeeasy.gov.au/plan?id=COV1117615MRE3&postcode=5000)** · COV1117615MRE3. Both P1D bands run from 1 July 2026 through 30 June 2030. The offer starts in October 2026. The clock field says AEST. [CovaU](https://www.covau.com.au/ev-plans/) and the listing describe 4–11 pm and zero otherwise. Confirm the meter clock before setting a timer. If 4 pm means local time, the January result becomes the June result. Check smart metering. The EV charging allowance supplies no export volume.
- **GloBird EASYEV** · [GLO1221660MRE1](https://www.energymadeeasy.gov.au/plan?id=GLO1221660MRE1&postcode=5000) and [GLO1221661MRE1 with controlled load](https://www.energymadeeasy.gov.au/plan?id=GLO1221661MRE1&postcode=5000). The undated P1Y zero band covers only 23:00–23:59. Preserve the 960 missing minutes. Both EME listings explicitly describe 0¢ at all other times. Use that wording only for the separate noon example, which gives a conditional 1.805¢ gain from waiting. The 16:00 comparison needs no gap assumption. Check the smart meter and [EV access](https://www.globirdenergy.com.au/energy-saver/easy-ev/) including charging at home. Separate controlled-load consumption remains outside the example.
- **Flow Happy Hour** · [FP11199031MRE2 single](https://www.energymadeeasy.gov.au/plan?id=FP11199031MRE2&postcode=5000) and [FP11199034MRE2 time of use](https://www.energymadeeasy.gov.au/plan?id=FP11199034MRE2&postcode=5000). The P7 Type 4 pilot excludes both against Type 0. Imports remain unresolved. The [retailer index](https://flowpower.com.au/residential/pricing/sa-energy-fact-sheets/) marks Happy Hour closed to new customers and links earlier revisions. Keep the archived examples for comparison only.
- **Flow Happy Hour Battery + Solar + EV** · [FP11199061MRE2 single](https://www.energymadeeasy.gov.au/plan?id=FP11199061MRE2&postcode=5000) and [FP11199062MRE2 time of use](https://www.energymadeeasy.gov.au/plan?id=FP11199062MRE2&postcode=5000). Also closed to new customers. Require all three systems and a smart meter. A solar-only household cannot use these versions. The P7 owner vetoes market exposure. Both explicitly adjust imports.
- **Flow Happy Hour Plus** · [FP11215332MRE1 single](https://www.energymadeeasy.gov.au/plan?id=FP11215332MRE1&postcode=5000) and [FP11215331MRE1 time of use](https://www.energymadeeasy.gov.au/plan?id=FP11215331MRE1&postcode=5000). The matching [single](https://flowpower.com.au/residential/wp-content/uploads/Flow_Power_SA_SA_Power_Networks_Home_Happy_Hour_Plus_Generally_Available_Single_Rate_FP11215332MRE1.pdf) and [time-of-use](https://flowpower.com.au/residential/wp-content/uploads/Flow_Power_SA_SA_Power_Networks_Home_Happy_Hour_Plus_Generally_Available_TOU_FP11215331MRE1.pdf) fact sheets include smart meters despite Type 0 in both records. Keep the historical meter exclusions reproducible and check access separately. [Flow's trial terms](https://flowpower.com.au/residential/battery-happy-hour/) describe owner-scheduled stored solar, adjusted purchases, a possible two-way network tariff and joining by 31 December 2026. The January and June examples assume earlier enrolment. The July 2027 listed end does not guarantee sign-up until then.

All six Flow records have 240 minutes of overlapping prices. The descriptions support successive rates, first 15 kWh at 35¢ or 40¢, then 10¢, with zero outside. The first block says P1D. The EV pair has P1D throughout. The other four have P1Y on the balance and outside bands. Preserve those periods and test a daily first tier only. Keep the [worked sales rule](../../src/home/sales.ts) and its stricter catalogue checks unchanged. No direct or stored permission, meter correction, whole-plan price or dispatch follows from these examples.

The [portable tests](../../test/integration/audit/surplus.test.ts) compare [surplusKWh](../../src/home/surplus.ts) against the incremental credit from two calls to `eveningSale` and check missing prices, elapsed dates and revision changes. In the private JSON, inspect `surplus`, `exportBands`, `pilotExclusions` and `pilotVetoes` together. All six excluded Flow records remain visible. Both EASYEV records and EVMax still need confirmation.
